#!/usr/bin/env python3
"""Cut the reels out of a screen recording of a three-across grid of them.

    python3 tools/extract_reels.py /path/to/recording.mp4

Reads two frames a second (needs ffmpeg), finds the grid in each, and keeps
every distinct tile that is not an unloaded grey placeholder. Writes:

  reels.js       the IMAGES most colourful tiles as one picture (a data URI),
                 for the mosh feature to cut reels in from
  gradients.js   a colour scheme for EVERY tile, added as gradients `reel 1`,
                 `reel 2`, ... (most colourful first): its five main colours,
                 darkest to lightest, each as wide as its share of the tile

The recording itself is not kept in the repository.
"""
import base64, glob, io, json, pathlib, subprocess, sys, tempfile
import numpy as np
from PIL import Image

HERE = pathlib.Path(__file__).resolve().parent.parent
PERIOD = 263.4                                  # one row of the grid, px, in a 588-px-wide recording
COLUMNS = [(1, 194), (198, 390), (394, 586)]    # the three tiles across
IMAGES, COLS, TILE = 120, 12, (128, 160)        # how many tiles go in the picture, how many across, and each one's size


def placeholder(t):
    return t.std() < 9 or (t.reshape(-1, 3).max(axis=1) < 70).mean() > 0.93


def tiles_of(frames):
    found = []                                   # (how colourful, small copy for comparing, the tile)
    for f in frames:
        a = np.asarray(Image.open(f).convert('RGB')).astype(np.float32)
        g = a.mean(axis=2)
        inner = np.concatenate([g[:, x0 + 8:x1 - 8] for x0, x1 in COLUMNS], axis=1)
        d = np.abs(np.diff(inner, axis=0)).mean(axis=1)            # how sharply each row differs from the next
        d = np.maximum.reduce([np.roll(d, s) for s in (-2, -1, 0, 1, 2)])
        best, at = -1, 0
        for o in np.arange(0, PERIOD, 1.0):
            ys = [int(round(o + k * PERIOD)) for k in range(6) if 80 < o + k * PERIOD < 1150]
            if len(ys) < 3: continue
            score = min(d[y] for y in ys)                          # every line of the grid must be there
            if score > best: best, at = score, o
        if best < 3.0 * np.median(d) or best < 12: continue        # no clean grid: mid-swipe, or another screen
        for y in (at + k * PERIOD for k in range(-1, 6)):
            y0, y1 = int(round(y)) + 3, int(round(y + PERIOD)) - 2
            if y0 < 82 or y1 > 1150: continue                      # under the phone's status bar or its navigation bar
            for x0, x1 in COLUMNS:
                t = a[y0 + 4:y1 - 34, x0 + 4:x1 - 4]               # leave off the view count along the bottom
                if placeholder(t): continue
                small = np.asarray(Image.fromarray(t.astype(np.uint8)).resize((8, 10), Image.BILINEAR)).astype(np.float32).ravel()
                if any(np.abs(other[1] - small).mean() < 16 for other in found): continue      # seen already
                hi, lo = t.max(axis=2), t.min(axis=2)
                found.append((float(((hi - lo) * (hi > 60)).mean()), small, t.astype(np.uint8)))
    found.sort(key=lambda t: -t[0])
    return [t[2] for t in found]


def scheme(tile, rng):
    """Its five main colours, darkest to lightest, each as wide as its share of the tile."""
    px = np.asarray(Image.fromarray(tile).resize((40, 50), Image.BILINEAR)).reshape(-1, 3).astype(np.float32)
    centres = px[rng.choice(len(px), 5, replace=False)].copy()
    for _ in range(12):
        label = ((px[:, None, :] - centres[None]) ** 2).sum(-1).argmin(1)
        for c in range(5):
            if (label == c).any(): centres[c] = px[label == c].mean(0)
    share = np.bincount(label, minlength=5) / len(px)
    keep = [c for c in range(5) if share[c] >= 0.04]
    keep.sort(key=lambda c: centres[c] @ np.array([0.299, 0.587, 0.114]))
    total, at, stops = sum(share[c] for c in keep), 0.0, []
    for c in keep:
        w = share[c] / total
        stops.append({'position': round(at + w / 2, 3), 'color': [int(round(v)) for v in centres[c]]})
        at += w
    stops[0]['position'], stops[-1]['position'] = 0, 1
    return stops


def main(video):
    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', video, '-vf', 'fps=2', '-q:v', '2', f'{tmp}/%04d.jpg'], check=True)
        tiles = tiles_of(sorted(glob.glob(f'{tmp}/*.jpg')))
    print(len(tiles), 'distinct reels')
    rng = np.random.default_rng(7)

    # gradients.js: drop any earlier `reel N`, add one per tile
    path = HERE / 'gradients.js'
    text = path.read_text()
    start = text.index('const GRADIENTS = ')
    current = [g for g in json.loads(text[start + len('const GRADIENTS = '):].rstrip().rstrip(';')) if not g['name'].startswith('reel ')]
    for k, t in enumerate(tiles):
        current.append({'name': f'reel {k + 1}', 'stops': scheme(t, rng)})
    path.write_text(text[:start] + 'const GRADIENTS = ' + json.dumps(current, indent=1) + ';\n')

    # reels.js: the most colourful ones as one picture
    shown = tiles[:IMAGES]
    rows = (len(shown) + COLS - 1) // COLS
    sheet = Image.new('RGB', (COLS * TILE[0], rows * TILE[1]))
    for k, t in enumerate(shown):
        sheet.paste(Image.fromarray(t).resize(TILE, Image.LANCZOS), ((k % COLS) * TILE[0], (k // COLS) * TILE[1]))
    data = io.BytesIO()
    sheet.save(data, 'JPEG', quality=72)
    (HERE / 'reels.js').write_text(
        "'use strict';\n// The reels the mosh feature cuts in: the " + str(len(shown)) + " most colourful tiles of a screen recording of a grid of\n"
        "// reels, as one picture, `cols` across, each `tile` px. Reel k (from 0) is the tile `reel k+1` in gradients.js\n"
        "// took its colours from. Made by tools/extract_reels.py.\n"
        f"const REELS = {{ count: {len(shown)}, cols: {COLS}, rows: {rows}, tile: [{TILE[0]}, {TILE[1]}],\n"
        "  src: 'data:image/jpeg;base64," + base64.b64encode(data.getvalue()).decode() + "' };\n")
    print('reels.js', (HERE / 'reels.js').stat().st_size // 1024, 'KB;', len(current), 'gradients in gradients.js')


if __name__ == '__main__':
    main(sys.argv[1])
