import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.release import activate as release


class ReleaseCases:
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.live = self.root / "current"
        self.dist = self.root / "dist"
        self.dist.mkdir()
        (self.dist / "licenses").mkdir()
        (self.dist / "licenses/Anton-OFL.txt").write_text("OFL")
        (self.dist / "assets").mkdir()
        for ext in ["css", "js", "webp", "png", "woff2"]:
            (self.dist / f"assets/file.{ext}").write_text("file")
        probe = patch.object(release, "check_public")
        self.check = probe.start()
        self.addCleanup(probe.stop)
        self.publish("old")
        self.check.reset_mock()

    def publish(self, name):
        links = " ".join(f"/assets/{p.name}" for p in (self.dist / "assets").iterdir())
        (self.dist / "index.html").write_text(f'<div {release.sites[self.app][1]}>{name}</div>{links}')
        release.activate(self.root, self.app, self.dist)

    def assert_live(self, slot, name):
        self.assertEqual(os.readlink(self.live), slot)
        self.assertIn(f">{name}<", (self.live / "site/index.html").read_text())
        self.assertFalse(list(self.root.glob(".switch-*")))

    def test_rotation(self):
        self.assert_live("a", "old")
        self.publish("new")
        self.assert_live("b", "new")
        self.publish("third")
        self.assert_live("a", "third")
        self.assertIn(">new<", (self.root / "b/site/index.html").read_text())

    def test_identical_keeps_previous(self):
        self.publish("new")
        self.check.reset_mock()
        self.publish("new")
        self.check.assert_called_once_with(self.dist, self.app)
        self.check.side_effect = OSError("public")
        with self.assertRaisesRegex(OSError, "public"):
            self.publish("new")
        self.assert_live("b", "new")
        self.assertIn(">old<", (self.root / "a/site/index.html").read_text())

    def test_reject_slot_symlink(self):
        (self.root / "b").symlink_to(self.root / "a")
        with self.assertRaises(ValueError):
            self.publish("new")
        self.check.assert_not_called()
        self.assert_live("a", "old")

    def test_public_failure(self):
        self.publish("new")
        self.check.side_effect = OSError("public")
        with self.assertRaisesRegex(OSError, "public"):
            self.publish("third")
        self.assert_live("b", "new")
        self.assertIn(">old<", (self.root / "a/site/index.html").read_text())

    def test_failed_recovery_preserves_both_good_versions(self):
        self.publish("new")
        self.check.side_effect = OSError("public")
        replace = os.replace

        def fail_restore(src, dest):
            if os.readlink(src) == "b":
                raise OSError("restore")
            replace(src, dest)

        with patch.object(release.os, "replace", side_effect=fail_restore):
            with self.assertRaisesRegex(OSError, "restore"):
                self.publish("third")
        self.assertIn(">new<", (self.root / "b/site/index.html").read_text())
        backups = list(self.root.glob(".switch-*/previous/site/index.html"))
        self.assertEqual(len(backups), 1)
        self.assertIn(">old<", backups[0].read_text())
        with self.assertRaisesRegex(ValueError, "未完成"):
            self.publish("retry")

    def test_missing_asset(self):
        (self.dist / "assets/file.webp").unlink()
        with self.assertRaises((FileNotFoundError, ValueError)):
            release.activate(self.root, self.app, self.dist)
        self.check.assert_not_called()
        self.assert_live("a", "old")

    def test_broken_current(self):
        (self.live / "site/index.html").unlink()
        with self.assertRaises(ValueError):
            self.publish("new")
        self.assertEqual(os.readlink(self.live), "a")

    def test_interrupted(self):
        (self.root / ".switch-leftover").mkdir()
        with self.assertRaisesRegex(ValueError, "未完成"):
            self.publish("new")
        self.assertEqual(os.readlink(self.live), "a")

    def test_cancel_and_retry(self):
        with patch.object(release.os, "replace", side_effect=KeyboardInterrupt):
            with self.assertRaises(KeyboardInterrupt):
                self.publish("new")
        self.assert_live("a", "old")
        self.publish("new")
        self.assert_live("b", "new")


class HtmlTest(ReleaseCases, unittest.TestCase):
    app = "html"


class ReactTest(ReleaseCases, unittest.TestCase):
    app = "react"


class VueTest(ReleaseCases, unittest.TestCase):
    app = "vue3"
