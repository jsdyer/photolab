"""Guard the published subpath, source tree and counter against host-only builds."""
from pathlib import Path
import subprocess
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]


class SectionTests(unittest.TestCase):
    def test_section(self):
        source = ROOT / "merged/thatone"
        subprocess.run([sys.executable, "-m", "unittest", "discover", "-s", "tests"],
                       cwd=source, check=True)
        subprocess.run([sys.executable, "scripts/build.py"], cwd=ROOT, check=True)
        public = ROOT / "dist/thatone"
        home = (public.parent / "index.html").read_text()
        self.assertIn('href="./thatone/"', home)
        page = (public / "index.html").read_text()
        self.assertIn('href="https://coolcode.ca/photolab/thatone/"', page)
        self.assertIn("github.com/jsdyer/photolab/tree/main/merged/thatone", page)
        self.assertEqual(page.count("/assets/tool-metrics.js"), 1)
        self.assertIn('data-tool-id="thatone"', page)
        self.assertIn('id="parent-tool" href="/photolab/"', page)
        subprocess.run(["node", "--test", *[str(f) for f in (source / "tests").glob("*.test.mjs")]],
                       cwd=source, check=True)
        for asset in (source / "web").rglob("*"):
            if asset.is_file() and asset.suffix != ".html":
                self.assertEqual((public / asset.relative_to(source / "web")).read_bytes(),
                                 asset.read_bytes(), asset.name)

        self.assertIn('href="https://coolcode.ca/photolab/printproof/"', page)
        self.assertTrue((source / "relay/wrangler.jsonc").is_file())
