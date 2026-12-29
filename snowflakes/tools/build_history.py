#!/usr/bin/env python3
"""
Build the step-by-step viewer in snowflakes/history/.

history/steps.json lists the versions to show: the commit each one is, and what
was asked for and what changed. This script exports the page as it stood at
each of those commits into history/versions/NN/, so history/index.html can
show any of them running in a frame. The exported copies are not committed;
they are in git already.

Step 0 has no commit: it is the original sheet, shown on grey so that the
handwriting on it can be read. A step with a "page" shows that page (one of the
demos) instead of the main one. Each step's time is its commit's.

Run from anywhere:  python3 snowflakes/tools/build_history.py
"""

import json
import shutil
import subprocess
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent      # snowflakes/
REPO = ROOT.parent
OUT = ROOT / "history"

SHEET_PAGE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>The original sheet</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
  :root { color-scheme: dark; --paper: #8a8a8a; }
  html, body { margin: 0; height: 100%; background: var(--paper); }
  body { display: grid; place-items: center; overflow: auto; }
  img { display: block; max-width: 100%; max-height: 100%; }
</style>
</head>
<body>
<img src="sheet.png" alt="The original sheet: nine hand-drawn snowflake figures in green, purple and yellow, with handwritten instructions at the top left.">
</body>
</html>
"""


def git(*args):
    return subprocess.run(["git", "-C", str(REPO), *args], check=True, capture_output=True).stdout


def main():
    steps = json.loads((OUT / "steps.json").read_text())
    versions = OUT / "versions"
    if versions.exists():
        shutil.rmtree(versions)

    for n, step in enumerate(steps):
        dest = versions / f"{n:02d}"
        dest.mkdir(parents=True)
        if step["commit"] is None:
            (dest / "index.html").write_text(SHEET_PAGE)
            shutil.copy(ROOT / "source" / "Snowflake_1.png", dest / "sheet.png")
            continue
        step["time"] = git("log", "-1", "--format=%ad", "--date=format:%-d %b %H:%M", step["commit"]).decode().strip()
        names = git("ls-tree", "-r", "--name-only", f"{step['commit']}:snowflakes").decode().split("\n")
        # a step may show one of the demo pages instead of the main one: then it needs that demo's folder
        # and the few scripts of the main page that the demo borrows
        demo = step["page"].rsplit("/", 1)[0] + "/" if "page" in step else None
        for name in names:
            # the page and its scripts, in whatever folders the page keeps them (features/ and the like),
            # but not the tests, the tools or this viewer; the cut-out layers are the same in every
            # version, so they are shared
            if not name.endswith((".html", ".js")) or name in ("layers.js", "sheet.html"):
                continue
            if demo:
                if not name.startswith(demo) and name not in ("shapes.js", "chemistry.js", "sim.js"):
                    continue
            elif name.split("/")[0] in ("tests", "tools", "history", "source", "layers", "demos"):
                continue
            text = git("show", f"{step['commit']}:snowflakes/{name}").decode()
            if name == "index.html":
                text = text.replace('<script src="layers.js"></script>', '<script src="../../layers.js"></script>')
            elif name == "render.js":
                text = text.replace("script.src = 'layers.js';", "script.src = '../../layers.js';")       # (fetched only when asked for)
            elif demo and name.endswith("index.html"):
                text = text.replace('src="../../layers.js"', 'src="../../../../layers.js"')
            (dest / name).parent.mkdir(parents=True, exist_ok=True)
            (dest / name).write_text(text)
        print(f"{n:02d}  {step['commit']}  {step['title']}")

    shutil.copy(ROOT / "layers.js", OUT / "layers.js")
    (OUT / "steps.js").write_text(
        "// Generated from steps.json by tools/build_history.py — edit steps.json instead.\n"
        f"const STEPS = {json.dumps(steps, indent=1, ensure_ascii=False)};\n"
    )
    print(f"wrote {len(steps)} steps to {OUT}")


if __name__ == "__main__":
    main()
