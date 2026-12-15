import hashlib
import subprocess
import sys
import tarfile
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.release import activate


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.live = self.root / "current"
        self.old = self.bundle("old")
        self.new = self.bundle("new")
        activate(self.root, "1-1", *self.old)

    def bundle(self, name, missing=None, extra=None):
        site = self.root / name
        (site / "assets").mkdir(parents=True)
        (site / "licenses").mkdir()
        (site / "licenses/Anton-OFL.txt").write_text("OFL")
        (site / "index.html").write_text(
            f'<div id="app">{name}</div><script src="/assets/{name}.js"></script>'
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
        self.assertEqual(self.live.resolve(), self.root.resolve() / "releases" / tag)
        self.assertTrue((self.live / "index.html").is_file())
        self.assertEqual((self.root / "assets/old.webp").read_text(), "old.webp")

    def test_rollback(self):
        activate(self.root, "2-1", *self.new)
        self.check_live("2-1")
        activate(self.root, "1-1")
        self.check_live("1-1")
        self.assertTrue((self.root / "assets/new.webp").is_file())
        with self.assertRaises(ValueError):
            activate(self.root, "1-2", *self.old)
        self.check_live("1-1")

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
        procs = [
            subprocess.Popen(
                [sys.executable, "-B", "scripts/release.py", self.root, tag, "--publish", *self.new],
                stderr=subprocess.PIPE, text=True,
            )
            for tag in ("9-1", "10-1")
        ]
        for proc in procs:
            _, error = proc.communicate(timeout=10)
            if proc.returncode:
                self.assertIn("拒绝过期", error)
        self.check_live("10-1")
