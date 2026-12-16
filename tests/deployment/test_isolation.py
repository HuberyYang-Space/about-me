import unittest
import tempfile
from pathlib import Path
from scripts.release.activate import sites, verify, release_tag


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

    def test_tag(self):
        self.assertGreater(release_tag(1, 1)[0], 43)
        self.assertGreater(release_tag(2, 1), release_tag(1, 30))
        self.assertGreater(release_tag(1, 2), release_tag(1, 1))
        with self.assertRaises(ValueError):
            release_tag(0, 1)
