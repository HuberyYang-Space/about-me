import hashlib
import os
import signal
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import MagicMock, patch

from scripts.release import activate, check_public


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.live = self.root / "current"
        self.old = self.bundle("old")
        self.new = self.bundle("new")
        self.probe = patch("scripts.release.check_public", create=True)
        self.check = self.probe.start()
        self.addCleanup(self.probe.stop)
        activate(self.root, "1-1", *self.old)
        self.check.reset_mock()

    def bundle(self, name, missing=None, extra=None):
        site = self.root / name
        (site / "assets").mkdir(parents=True)
        (site / "licenses").mkdir()
        (site / "licenses/Anton-OFL.txt").write_text("OFL")
        (site / "index.html").write_text(
            f'<div class="info_card">{name}</div><script src="/assets/{name}.js"></script>'
            '<link href="/assets/icon.png"><link href="/assets/style.css">'
        )
        (site / "assets/style.css").write_text("url(/assets/font.woff2)")
        (site / f"assets/{name}.js").write_text(f'"/assets/{name}.webp"')
        for file in ["icon.png", "font.woff2", f"{name}.webp"]:
            if file != missing:
                (site / "assets" / file).write_text(file)
        package = self.root / f"{name}.tar.gz"
        with tarfile.open(package, "w:gz") as tar:
            tar.add(site, arcname=".")
            if extra:
                tar.add(site / "index.html", arcname=extra)
        return package, hashlib.sha256(package.read_bytes()).hexdigest()

    def check_live(self, tag):
        self.assertIn(self.live.resolve().name, ("a", "b"))
        self.assertEqual((self.live / "tag").read_text(), tag)
        self.assertTrue((self.live / "site/index.html").is_file())
        self.assertFalse(list(self.root.glob(".switch-*")))

    def test_interrupted(self):
        child = """
import os, signal, sys
from pathlib import Path
from scripts import release
release.check_public = lambda _: os.kill(os.getpid(), signal.SIGKILL)
release.activate(Path(sys.argv[1]), '2-1', Path(sys.argv[2]), sys.argv[3])
"""
        result = subprocess.run([sys.executable, "-B", "-c", child, self.root, *self.new])
        self.assertEqual(result.returncode, -signal.SIGKILL)
        self.assertEqual(os.readlink(self.live), "b")
        self.assertTrue((self.root / "a/site/index.html").is_file())
        with self.assertRaisesRegex(ValueError, "未完成的切换"):
            activate(self.root, "3-1", *self.bundle("third"))

    def test_public_content(self):
        site = self.live / "site"
        def request(req, **kwargs):
            response = MagicMock()
            data = response.__enter__.return_value
            data.geturl.return_value = req.full_url
            name = req.full_url.split(".site/")[1] or "index.html"
            data.read.return_value = (site / name).read_bytes()
            if name == "assets/old.webp":
                data.read.return_value = b"stale"
            return response

        with patch("urllib.request.urlopen", side_effect=request), patch("time.sleep") as delay:
            with self.assertRaisesRegex(OSError, "old.webp"):
                check_public(site)
            self.assertEqual(delay.call_count, 2)

    def test_same_tag_different_archive(self):
        activate(self.root, "4-1", *self.old)
        with self.assertRaises(ValueError):
            activate(self.root, "4-1", *self.new)
        self.check_live("1-1")

    def test_rotation(self):
        self.check_live("1-1")
        activate(self.root, "2-1", *self.new)
        self.check_live("2-1")
        self.assertEqual(self.live.resolve().name, "b")
        activate(self.root, "3-1", *self.bundle("third"))
        self.check_live("3-1")
        self.assertEqual(self.live.resolve().name, "a")
        self.assertEqual((self.root / "b/tag").read_text(), "2-1")
        self.assertFalse((self.root / "a/site/assets/old.webp").exists())
        self.assertFalse((self.root / "assets").exists())
        self.assertFalse((self.root / "releases").exists())

    def test_rollback(self):
        activate(self.root, "2-1", *self.new)
        activate(self.root, "1-1")
        self.check_live("1-1")
        self.assertTrue((self.root / "b/site/assets/new.webp").is_file())
        with self.assertRaises(ValueError):
            activate(self.root, "1-2", *self.old)
        self.check_live("1-1")

    def test_public_failure(self):
        activate(self.root, "2-1", *self.new)
        self.check.side_effect = [OSError("public"), None]
        with self.assertRaises(OSError):
            activate(self.root, "3-1", *self.bundle("third"))
        self.check_live("2-1")
        self.assertEqual((self.root / "a/tag").read_text(), "1-1")
        self.assertTrue((self.root / "a/site/assets/old.webp").exists())

    def test_identical(self):
        activate(self.root, "4-1", *self.old)
        self.check_live("1-1")
        self.check.assert_called_once()
        self.assertFalse((self.root / "b").exists())
        with self.assertRaises(ValueError):
            activate(self.root, "3-1", *self.new)

    def test_wrong_homepage(self):
        wrong = self.root / "wrong"
        (wrong / "assets").mkdir(parents=True)
        (wrong / "licenses").mkdir()
        (wrong / "index.html").write_text('<div id="app"></div>')
        (wrong / "licenses/Anton-OFL.txt").write_text("OFL")
        from scripts.release import verify
        with self.assertRaisesRegex(ValueError, "首页"):
            verify(wrong)

    def test_bad_input(self):
        broken, digest = self.new
        broken.write_bytes(b"broken")
        with self.assertRaises(ValueError):
            activate(self.root, "2-1", broken, digest)
        with self.assertRaises(tarfile.ReadError):
            activate(self.root, "2-1", broken, hashlib.sha256(b"broken").hexdigest())
        for case in [self.bundle("missing", "font.woff2"), self.bundle("path", extra="../escape")]:
            with self.assertRaises((FileNotFoundError, ValueError)):
                activate(self.root, "2-1", *case)
        self.check_live("1-1")

    def test_cancel_and_retry(self):
        with patch("scripts.release.os.replace", side_effect=KeyboardInterrupt):
            with self.assertRaises(KeyboardInterrupt):
                activate(self.root, "2-1", *self.new)
        self.check_live("1-1")
        activate(self.root, "2-1", *self.new)
        activate(self.root, "2-1", *self.new)
        with self.assertRaises(ValueError):
            activate(self.root, "2-1", *self.old)
        self.check_live("2-1")

    def test_concurrent(self):
        def publish(tag, package):
            try:
                activate(self.root, tag, *package)
            except ValueError as error:
                self.assertIn("拒绝过期", str(error))

        with ThreadPoolExecutor(max_workers=2) as pool:
            list(pool.map(publish, ["9-1", "10-1"], [self.new, self.bundle("third")]))
        self.check_live("10-1")
