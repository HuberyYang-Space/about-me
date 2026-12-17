"""在站点自己的 A/B 目录切换静态产物，失败时恢复原版本。"""
import fcntl
import os
import re
import shutil
import sys
import tempfile
import urllib.request
from pathlib import Path


sites = {
    "html": ("/www/about-me-releases", 'class="info_card"'),
    "react": ("/www/about-me-react-releases", 'id="root"'),
    "vue3": ("/www/about-me-vue3-releases", 'id="app"'),
}


def verify(site, app):
    html = (site / "index.html").read_text()
    if sites[app][1] not in html or not (site / "licenses/Anton-OFL.txt").stat().st_size:
        raise ValueError("首页或字体许可异常")
    assets = site / "assets"
    sources = [site / "index.html", *assets.glob("*.css"), *assets.glob("*.js")]
    refs = {assets / name for src in sources for name in re.findall(r"/assets/([\w.-]+)", src.read_text())}
    if not {".css", ".js", ".png", ".webp", ".woff2"} <= {p.suffix for p in refs}:
        raise ValueError("首页资源引用不完整")
    if not all(p.is_file() and p.stat().st_size for p in refs):
        raise ValueError("静态资源缺失或为空")


def inventory(site):
    return {p.relative_to(site): p.read_bytes() for p in site.rglob("*") if p.is_file()}


def check_public(site, app):
    url = f"https://{app}.huberyyang.site/"
    with urllib.request.urlopen(url, timeout=10) as response:
        if response.geturl() != url or response.read() != (site / "index.html").read_bytes():
            raise OSError(f"公网首页与发布内容不一致 {app}")


def switch(root, work, slot):
    link = work / "next"
    link.symlink_to(slot.name)
    os.replace(link, root / "current")


def activate(root, app, dist):
    verify(dist, app)
    link = root / "current"
    with (root / "release.lock").open("a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if any(root.glob(".switch-*")):
            raise ValueError("有未完成的切换，请先检查站点")
        active = os.readlink(link) if link.is_symlink() else None
        a, b = root / "a", root / "b"
        if a.is_symlink() or b.is_symlink() or active not in (None, "a", "b"):
            raise ValueError("站点目录异常")
        if active and not (link / "site/index.html").is_file():
            raise ValueError("在用首页缺失，不能覆盖备用版本")
        if not active and (link.exists() or a.exists() or b.exists()):
            raise ValueError("无法确定在用版本")
        # 全量发布时保留未变化站点的上一版。
        if active and inventory(dist) == inventory(link / "site"):
            check_public(dist, app)
            return
        target = b if active == "a" else a
        # 恢复过程本身失败时必须保留 previous 和中断标记。
        work = Path(tempfile.mkdtemp(prefix=".switch-", dir=root))
        candidate, previous = work / "candidate", work / "previous"
        had_target = target.exists()
        try:
            shutil.copytree(dist, candidate / "site")
            if had_target:
                target.rename(previous)
            candidate.rename(target)
            switch(root, work, target)
            check_public(target / "site", app)
        except BaseException:
            if link.is_symlink() and os.readlink(link) == target.name:
                if active:
                    switch(root, work, root / active)
                else:
                    link.unlink()
            if target.exists() and (previous.exists() or not had_target):
                target.rename(work / "failed")
            if previous.exists():
                previous.rename(target)
            shutil.rmtree(work)
            raise
        shutil.rmtree(work)
        print(f"{app} 首页验收通过，current -> {target.name}")


def main():
    target = sys.argv[1]
    for app in sites if target == "all" else [target]:
        activate(Path(sites[app][0]), app, Path("apps") / app / "dist")


if __name__ == "__main__":
    main()
