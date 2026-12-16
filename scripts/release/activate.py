"""在同一文件系统内准备静态站点版本，最后一次性切换 current。"""
import argparse
import fcntl
import hashlib
import os
import re
import tarfile
import tempfile
import time
import urllib.request
from pathlib import Path


sites = {
    "html": ("/www/about-me-releases", 'class="info_card"'),
    "react": ("/www/about-me-react-releases", 'id="root"'),
    "vue3": ("/www/about-me-vue3-releases", 'id="app"'),
}


def release_tag(run, attempt):
    # 为旧三仓的运行编号保留独立区间，旧任务无法覆盖迁移后的版本。
    if min(run, attempt) < 1:
        raise ValueError("无效的工作流编号")
    return 1_000_000 + run, attempt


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


def verify(site, app):
    html = (site / "index.html").read_text()
    if sites[app][1] not in html or not (site / "licenses/Anton-OFL.txt").stat().st_size:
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


def inventory(site):
    return {p.relative_to(site): p.read_bytes() for p in site.rglob("*") if p.is_file()}


def check_public(site, app):
    for name, expected in inventory(site).items():
        if name.suffix == ".gz":
            continue
        path = "" if name == Path("index.html") else name.as_posix()
        url = f"https://{app}.huberyyang.site/" + path
        request = urllib.request.Request(url, headers={"Cache-Control": "no-cache"})
        for attempt in range(3):
            try:
                with urllib.request.urlopen(request, timeout=10) as response:
                    if response.geturl() != url or response.read() != expected:
                        raise OSError(f"公网资源不一致 {name}")
                break
            except OSError:
                if attempt == 2:
                    raise
                time.sleep(1)


def switch(root, work, slot):
    link = work / "next"
    link.symlink_to(slot.name)
    os.replace(link, root / "current")


def activate(root, tag, archive=None, checksum=None, *, app, commit):
    if app not in sites or not re.fullmatch(r"[0-9a-f]{40}", commit):
        raise ValueError("无效的应用或提交")
    number = version(tag)
    with (root / "release.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        # 非正常断电或强制终止可能使待验版本与上一版同时存在，先阻止后续覆盖。
        if any(root.glob(".switch-*")):
            raise ValueError("有未完成的切换，请核对在用版本和暂存目录")
        with tempfile.TemporaryDirectory(prefix=".switch-", dir=root) as tmp:
            work = Path(tmp)
            publish(root, work, tag, number, archive, checksum, app)
            # 只在验收成功后推进该站基线。手动回滚也记录当时的 main，避免普通文档更新重新发布。
            (work / "checked").write_text(commit)
            os.replace(work / "checked", root / "current/checked")


def publish(root, work, tag, number, archive, checksum, app):
    link = root / "current"
    active = os.readlink(link) if link.is_symlink() else None
    if active not in (None, "a", "b") or (link.exists() and active is None):
        raise ValueError("current 指向异常")
    slots = [root / "a", root / "b"]
    target = slots[1] if active == "a" else slots[0]
    tags = {}
    for slot in slots:
        if slot.is_symlink():
            raise ValueError("版本目录不允许软链接")
        if slot.exists():
            tags[slot.name] = version((slot / "tag").read_text())
            if not (slot / "site/index.html").is_file():
                raise ValueError("版本目录不完整")
    if (active and active not in tags) or (not active and tags):
        raise ValueError("无法确定在用版本")

    if archive is None:
        if not active or tags.get(target.name) != number:
            raise ValueError("回滚目标与上一版本不符")
    else:
        if hashlib.sha256(archive.read_bytes()).hexdigest() != checksum:
            raise ValueError("发布包校验失败")
        watermark = root / "latest"
        latest = version(watermark.read_text()) if watermark.exists() else (0, 0)
        if number < max([latest, *tags.values()]):
            raise ValueError("拒绝过期的发布任务")
        candidate = work / "candidate"
        site = candidate / "site"
        site.mkdir(parents=True)
        unpack(archive, site)
        verify(site, app)
        files = inventory(site)
        if active and files == inventory(link / "site"):
            check_public(link / "site", app)
            (work / "latest").write_text(tag)
            os.replace(work / "latest", watermark)
            print("公网内容一致，保留现有两个版本")
            return
        if number == latest or number in tags.values():
            raise ValueError("同一编号的发布内容不同或已回滚")
        (candidate / "tag").write_text(tag)

    previous = work / "previous"
    installed = False
    try:
        if archive is not None:
            if target.exists():
                target.rename(previous)
            candidate.rename(target)
            installed = True
        switch(root, work, target)
        check_public(target / "site", app)
    except BaseException:
        if link.is_symlink() and os.readlink(link) == target.name:
            if active:
                switch(root, work, root / active)
            else:
                link.unlink()
        if installed:
            target.rename(work / "failed")
        if previous.exists():
            previous.rename(target)
        if active:
            check_public(link / "site", app)
        raise
    print(f"公网验收通过，current -> {target.name} ({tag})")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("app", choices=sites)
    parser.add_argument("commit")
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--rollback", metavar="TAG")
    mode.add_argument("--publish", nargs=4, metavar=("RUN", "ATTEMPT", "ARCHIVE", "SHA256"))
    args = parser.parse_args()
    root = Path(sites[args.app][0])
    if args.rollback:
        activate(root, args.rollback, app=args.app, commit=args.commit)
    else:
        run, attempt, archive, digest = args.publish
        tag = "-".join(map(str, release_tag(int(run), int(attempt))))
        activate(root, tag, Path(archive), digest, app=args.app, commit=args.commit)
