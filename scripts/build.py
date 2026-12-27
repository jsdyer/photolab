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
proof = ROOT / "merged/printproof"
subprocess.run([sys.executable, str(proof / "scripts/build.py")], check=True)
shutil.copytree(proof / "dist", target / "printproof")
print("Built Photo Lab and Print Proof.")
