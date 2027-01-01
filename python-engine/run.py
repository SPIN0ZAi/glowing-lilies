#!/usr/bin/env python3
"""
Native Python Runner Engine for Glowing Lilies & Koinox Artwork Scripts.
Runs original pygame / moderngl / numpy Python scripts natively on desktop,
or exports 60fps MP4 loops via --video.

Usage:
  python python-engine/run.py path/to/script.py
  python python-engine/run.py path/to/script.py --snap 6.8 --out snaps
  python python-engine/run.py path/to/script.py --video output.mp4
"""
import argparse
import os
import subprocess
import sys


def main():
    parser = argparse.ArgumentParser(description="Native Python Engine for pygame/moderngl art scripts")
    parser.add_argument("script", help="Path to the Python artwork script (e.g. koi_pond.py, two_worlds.py)")
    args, passthrough = parser.parse_known_args()

    script_path = os.path.abspath(args.script)
    if not os.path.isfile(script_path):
        print(f"[python-engine] Error: script not found: {script_path}", file=sys.stderr)
        sys.exit(1)

    script_dir = os.path.dirname(script_path)
    cmd = [sys.executable, script_path] + passthrough
    print(f"[python-engine] Launching natively: {' '.join(cmd)}")
    proc = subprocess.run(cmd, cwd=script_dir)
    sys.exit(proc.returncode)


if __name__ == "__main__":
    main()
