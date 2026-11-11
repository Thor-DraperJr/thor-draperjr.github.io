"""Website-profile-only wake gate. No model call when the feedback inbox is empty."""
from pathlib import Path
import os
import subprocess
import sys

ROOT = Path(__file__).resolve().parent
EXPECTED_HOME = Path('/home/thor/.hermes/profiles/website')
home = Path(os.environ.get('HERMES_HOME', str(EXPECTED_HOME))).resolve()
if home != EXPECTED_HOME:
    raise SystemExit('Refusing to consume another profile\'s feedback.')
result = subprocess.run(
    [sys.executable, str(ROOT / 'server.py'), 'monitor', '--inbox', str(home / 'draft-review')],
    capture_output=True, text=True, timeout=20, check=True,
)
print(result.stdout.strip())
