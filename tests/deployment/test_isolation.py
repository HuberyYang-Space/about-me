import os
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from scripts.release import activate as release
from scripts.release.activate import check_public, sites, verify


class BuildTest(unittest.TestCase):
    def test_built_sites(self):
        for app in sites:
            with self.subTest(app=app):
                site = Path('apps', app, 'dist')
                verify(site, app)
                for other in set(sites) - {app}:
                    with self.assertRaises(ValueError):
                        verify(site, other)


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
            (site / 'assets/file.css').write_text('body {}')
            (site / 'index.html').write_text(f'<html data-site="{app}"><link href="/assets/file.css"></html>')

    def test_referenced_assets(self):
        site = self.root / 'apps/html/dist'
        verify(site, 'html')
        for ref, name in [
            ('url(/assets/font.woff2)', 'font.woff2'),
            ('import(`./lazy.js`)', 'lazy.js'),
            ('["assets/lazy.css"]', 'lazy.css'),
        ]:
            with self.subTest(ref=ref):
                (site / 'assets/main.js').write_text(ref)
                asset = site / 'assets' / name
                with self.assertRaises(ValueError):
                    verify(site, 'html')
                asset.touch()
                with self.assertRaises(ValueError):
                    verify(site, 'html')
                asset.write_bytes(b'content')
                verify(site, 'html')

    def test_manifest_icons(self):
        site = self.root / 'apps/html/dist'
        folder = site / 'assets/pwa-html-123456789abc'
        folder.mkdir()
        (site / 'index.html').write_text(
            '<html data-site="html"><link rel="manifest" href="/assets/pwa-html-123456789abc/manifest.webmanifest"></html>'
        )
        manifest = folder / 'manifest.webmanifest'
        manifest.write_text('{"icons":[{"src":"icon-192.png"},{"src":"maskable-512.png"}]}')
        (folder / 'icon-192.png').write_bytes(b'icon')
        icon = folder / 'maskable-512.png'
        for state in ('missing', 'empty'):
            if state == 'empty':
                icon.touch()
            with self.subTest(state=state), self.assertRaisesRegex(ValueError, 'maskable-512.png'):
                verify(site, 'html')
        icon.write_bytes(b'maskable')
        verify(site, 'html')
        manifest.write_text('{"icons":[{"src":"../file.css"}]}')
        with self.assertRaises(ValueError):
            verify(site, 'html')

    def test_nested_assets(self):
        site = self.root / 'apps/html/dist'
        chunks = site / 'assets/chunks'
        chunks.mkdir()
        (site / 'index.html').write_text('<html data-site="html"><script src="/assets/chunks/app.js"></script></html>')
        (chunks / 'app.js').write_text('import("./lazy.js")')
        with self.assertRaisesRegex(ValueError, 'chunks/lazy.js'):
            verify(site, 'html')
        (chunks / 'lazy.js').write_text('export {}')
        verify(site, 'html')
        with self.subTest('上级目录'):
            (chunks / 'lazy.js').write_text('import("../shared.js")')
            with self.assertRaisesRegex(ValueError, 'shared.js'):
                verify(site, 'html')
        (site / 'assets/shared.js').write_text('export {}')
        verify(site, 'html')
        (site / 'index.html').write_text('<html data-site="html"><script src="./assets/chunks/app.js"></script></html>')
        verify(site, 'html')
        (chunks / 'app.js').unlink()
        with self.assertRaisesRegex(ValueError, 'chunks/app.js'):
            verify(site, 'html')

    def test_missing_entry(self):
        site = self.root / 'apps/html/dist'
        (site / 'assets/file.css').write_text('url(/assets/file.css)')
        (site / 'index.html').write_text('<html data-site="html"></html>')
        with self.assertRaises(ValueError):
            verify(site, 'html')

    def test_only_root_identifies_site(self):
        site = self.root / 'apps/html/dist'
        (site / 'index.html').write_text('<html data-site="react"><div data-site="html"></div>/assets/file.css</html>')
        with self.assertRaises(ValueError):
            verify(site, 'html')

    @patch.object(release, 'check_public')
    def test_dispatch(self, check):
        # 让命令入口在临时站点上真正切换槽位，公网检查是唯一的外部依赖。
        self.addCleanup(os.chdir, Path.cwd())
        os.chdir(self.root)
        roots = {app: app for app in sites}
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
