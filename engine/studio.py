"""Entrypoint shim so `python engine/studio.py ...` runs from repo root cleanly."""
import os
import sys

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
if ROOT not in sys.path:
    sys.path.insert(0, ROOT)

from engine.luminous_studio.cli import main

if __name__ == "__main__":
    raise SystemExit(main())
