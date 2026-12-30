"""Build the static Photo Lab workbench."""
from pathlib import Path
import shutil
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
target = ROOT / "dist"
if target.exists():
    shutil.rmtree(target)
shutil.copytree(ROOT / "web", target)
for slug in ("printproof", "illusionlab", "cameracabinet", "thatone"):
    section = ROOT / "merged" / slug
    subprocess.run([sys.executable, "scripts/build.py"], cwd=section, check=True)
    shutil.copytree(section / "dist", target / slug, ignore=shutil.ignore_patterns(".nojekyll"))
print("Built Photo Lab, Print Proof, Illusion Lab, Camera Cabinet and That One.")
