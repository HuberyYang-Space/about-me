"""在同一文件系统内准备静态站点版本，最后一次性切换 current。"""
import argparse
import fcntl
import hashlib
import os
import re
import tarfile
import tempfile
from pathlib import Path


def version(tag):
    if not re.fullmatch(r"[1-9][0-9]*-[1-9][0-9]*", tag):
        raise ValueError("无效的发布编号")
    return tuple(map(int, tag.split("-")))


def unpack(archive, stage):
    with tarfile.open(archive, "r:gz") as package:
        for member in package:
            name = Path(member.name)
            if member.isdir() and str(name) in (".", "assets", "licenses"):
                continue
            if not member.isfile() or not re.fullmatch(
                r"index\.html|licenses/Anton-OFL\.txt|assets/[\w.-]+", str(name)
            ):
                raise ValueError(f"不支持的发布文件 {name}")
            dest = stage / name
            dest.parent.mkdir(exist_ok=True)
            with package.extractfile(member) as source, dest.open("xb") as target:
                target.write(source.read())


def verify(site):
    html = (site / "index.html").read_text()
    if 'id="app"' not in html or not (site / "licenses/Anton-OFL.txt").stat().st_size:
        raise ValueError("首页或字体许可异常")
    assets = site / "assets"
    sources = [site / "index.html", *assets.glob("*.css"), *assets.glob("*.js")]
    refs = set()
    for source in sources:
        refs.update(re.findall(r"/assets/([\w.-]+)", source.read_text()))
    for suffix in (".css", ".js", ".png", ".webp", ".woff2"):
        if not any(name.endswith(suffix) for name in refs):
            raise ValueError(f"缺少资源引用 {suffix}")
    for name in refs:
        if not (assets / name).stat().st_size:
            raise ValueError(f"资源为空 {name}")


def activate(root, tag, archive=None, checksum=None):
    number = version(tag)
    releases = root / "releases"
    shared = root / "assets"
    releases.mkdir(exist_ok=True)
    shared.mkdir(exist_ok=True)
    site = releases / tag
    with (root / "release.lock").open("a") as lock, tempfile.TemporaryDirectory(dir=root) as tmp:
        fcntl.flock(lock, fcntl.LOCK_EX)
        stage = Path(tmp) / "site"
        if archive is not None:
            if hashlib.sha256(archive.read_bytes()).hexdigest() != checksum:
                raise ValueError("发布包校验失败")
            if any(version(p.name) > number for p in releases.iterdir()):
                raise ValueError("拒绝过期的发布任务")
            stage.mkdir()
            unpack(archive, stage)
            verify(stage)
            if site.exists():
                # 中断重试只能使用相同内容，禁止覆盖已有版本。
                if inventory(stage) != inventory(site):
                    raise ValueError("同一编号的发布内容不同")
            else:
                stage.rename(site)

        verify(site)
        # 共享目录只追加指纹文件，旧页面与回滚后的页面均可继续请求原资源。
        for file in (site / "assets").iterdir():
            dest = shared / file.name
            if dest.exists():
                if dest.read_bytes() != file.read_bytes():
                    raise ValueError(f"资源指纹冲突 {file.name}")
            else:
                os.link(file, dest)
        link = Path(tmp) / "current"
        link.symlink_to(site.resolve())
        os.replace(link, root / "current")


def inventory(site):
    return {p.relative_to(site): p.read_bytes() for p in site.rglob("*") if p.is_file()}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("root", type=Path)
    parser.add_argument("tag")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--rollback", action="store_true")
    mode.add_argument("--publish", nargs=2, metavar=("ARCHIVE", "SHA256"))
    args = parser.parse_args()
    if args.rollback:
        activate(args.root, args.tag)
    else:
        archive_path, digest = args.publish
        activate(args.root, args.tag, Path(archive_path), digest)
