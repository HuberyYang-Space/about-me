import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.release import activate as release
from scripts.release.activate import check_public, sites, verify


class IsolationTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        for app in sites:
            site = self.root / 'apps' / app / 'dist'
            (site / 'assets').mkdir(parents=True)
            (site / 'licenses').mkdir()
            (site / 'licenses/Anton-OFL.txt').write_text('OFL')
            links = []
            for ext in ['css', 'js', 'png', 'webp', 'woff2']:
                asset = f'assets/file.{ext}'
                (site / asset).write_text('file')
                links.append('/' + asset)
            (site / 'index.html').write_text(f'<div {sites[app][1]}></div>' + ' '.join(links))

    def test_site_scope(self):
        for app in sites:
            site = self.root / 'apps' / app / 'dist'
            verify(site, app)
            for other in set(sites) - {app}:
                with self.assertRaises(ValueError):
                    verify(site, other)

    @patch.object(release, 'check_public')
    def test_dispatch(self, check):
        # 让命令入口在临时站点上真正切换槽位，公网检查是唯一的外部依赖。
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(self.root)
        roots = {app: (app, marker) for app, (_, marker) in sites.items()}
        for app in roots:
            Path(app).mkdir()
        with patch.object(release, 'sites', roots):
            for app in ('html', 'react', 'vue3'):
                with patch.object(sys, 'argv', ['activate.py', app]):
                    release.main()
                check.assert_called_once_with(Path(app, 'a', 'site'), app)
                check.reset_mock()
                Path('apps', app, 'dist', 'assets', 'file.css').write_text('new')

            check.side_effect = [None, OSError('react')]
            with patch.object(sys, 'argv', ['activate.py', 'all']), self.assertRaisesRegex(OSError, 'react'):
                release.main()
            self.assertEqual([c.args[1] for c in check.call_args_list], ['html', 'react'])
            for app, slot in [('html', 'b'), ('react', 'a'), ('vue3', 'a')]:
                self.assertEqual(os.readlink(Path(app, 'current')), slot)

            check.reset_mock(side_effect=True)
            with patch.object(sys, 'argv', ['activate.py', 'all']):
                release.main()
            self.assertEqual([c.args[1] for c in check.call_args_list], ['html', 'react', 'vue3'])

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
            request.assert_called_once_with("https://html.huberyyang.site/", timeout=10)
            response.geturl.return_value = "https://react.huberyyang.site/"
            with self.assertRaises(OSError):
                check_public(site, "html")
            response.geturl.return_value = "https://html.huberyyang.site/"
            response.read.return_value = b"old"
            with self.assertRaises(OSError):
                check_public(site, "html")
