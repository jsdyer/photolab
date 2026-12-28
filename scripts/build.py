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
for slug in ("printproof", "illusionlab"):
    section = ROOT / "merged" / slug
    subprocess.run([sys.executable, str(section / "scripts/build.py")], check=True)
    shutil.copytree(section / "dist", target / slug)
print("Built Photo Lab, Print Proof and Illusion Lab.")
