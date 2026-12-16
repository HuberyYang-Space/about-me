import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.release.activate import check_public, sites, verify


class IsolationTest(unittest.TestCase):
    def test_site_scope(self):
        for app in sites:
            tmp = tempfile.TemporaryDirectory()
            self.addCleanup(tmp.cleanup)
            site = Path(tmp.name)
            (site / 'assets').mkdir()
            (site / 'licenses').mkdir()
            (site / 'licenses/Anton-OFL.txt').write_text('OFL')
            links = []
            for ext in ['css', 'js', 'png', 'webp', 'woff2']:
                asset = f'assets/file.{ext}'
                (site / asset).write_text('file')
                links.append('/' + asset)
            (site / 'index.html').write_text(f'<div {sites[app][1]}></div>' + ' '.join(links))
            verify(site, app)
            for other in set(sites) - {app}:
                with self.assertRaises(ValueError):
                    verify(site, other)

    @patch("urllib.request.urlopen")
    def test_only_checks_homepage(self, request):
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp)
            (site / "index.html").write_bytes(b"new")
            (site / "other").write_bytes(b"asset")
            response = request.return_value.__enter__.return_value
            response.geturl.return_value = "https://html.huberyyang.site/"
            response.read.return_value = b"new"
            check_public(site, "html")
            request.assert_called_once()
            response.read.return_value = b"old"
            with self.assertRaises(OSError):
                check_public(site, "html")
