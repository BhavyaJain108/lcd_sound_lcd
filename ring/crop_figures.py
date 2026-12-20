"""Crop the nine drawn figures out of ring.png.

Writes figures/<name>.png (one transparent crop per figure, pixels untouched)
and figures.js, which index.html loads: the same crops as data URIs plus where
each one sits in the drawing.

    python3 crop_figures.py
"""
import base64
import io
import json
import math
from collections import deque
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).parent
PAD = 4            # transparent border kept around each crop, px
CLEARANCE = 10     # ring figures stay at least this far from the central one, px

img = Image.open(HERE / "ring.png").convert("RGBA")
alpha = np.asarray(img)[..., 3]
ink = alpha > 128
height, width = ink.shape

# --- connected blobs of ink -------------------------------------------------
labels = np.zeros(ink.shape, np.int32)
blobs = []
for y, x in zip(*np.nonzero(ink)):
    if labels[y, x]:
        continue
    n = len(blobs) + 1
    labels[y, x] = n
    queue, pix = deque([(y, x)]), []
    while queue:
        cy, cx = queue.popleft()
        pix.append((cy, cx))
        for ny in (cy - 1, cy, cy + 1):
            for nx in (cx - 1, cx, cx + 1):
                if 0 <= ny < height and 0 <= nx < width and ink[ny, nx] and not labels[ny, nx]:
                    labels[ny, nx] = n
                    queue.append((ny, nx))
    pix = np.array(pix)
    blobs.append({"id": n, "area": len(pix), "c": pix.mean(0),
                  "box": (pix[:, 0].min(), pix[:, 1].min(), pix[:, 0].max() + 1, pix[:, 1].max() + 1)})

# bodies are the nine big blobs; each head is the round blob nearest a body
bodies = sorted(blobs, key=lambda b: -b["area"])[:9]
assert bodies[-1]["area"] > 10000, "expected nine figure bodies"
rest = [b for b in blobs if b not in bodies and b["area"] > 800]
figures = []
for body in bodies:
    head = min(rest, key=lambda b: np.hypot(*(b["c"] - body["c"])))
    assert np.hypot(*(head["c"] - body["c"])) < 200, "head not found next to body"
    ids = (body["id"], head["id"])
    mask = np.isin(labels, ids)
    ys, xs = np.nonzero(mask)
    figures.append({"ids": ids, "mask": mask, "c": np.array([ys.mean(), xs.mean()]),
                    "box": (ys.min(), xs.min(), ys.max() + 1, xs.max() + 1)})
assert len({i for f in figures for i in f["ids"]}) == 18, "a head was matched twice"

middle = np.mean([f["c"] for f in figures], axis=0)
center = min(figures, key=lambda f: np.hypot(*(f["c"] - middle)))
ring = [f for f in figures if f is not center]

# the ring turns about the middle of its own ink
ring_mask = np.any([f["mask"] for f in ring], axis=0)
ys, xs = np.nonzero(ring_mask)
oy, ox = ys.mean(), xs.mean()

for f in ring:
    dy, dx = f["c"][0] - oy, f["c"][1] - ox
    f["angle"] = math.degrees(math.atan2(dx, -dy)) % 360      # clockwise from 12 o'clock
    f["dir"] = (dx / math.hypot(dx, dy), dy / math.hypot(dx, dy))
ring.sort(key=lambda f: (f["angle"] + 22.5) % 360)
for f, name in zip(ring, ["n", "ne", "e", "se", "s", "sw", "w", "nw"]):
    f["name"] = name
center["name"] = "center"


def crop(f):
    y0, x0, y1, x1 = f["box"]
    y0, x0, y1, x1 = int(y0) - PAD, int(x0) - PAD, int(y1) + PAD, int(x1) + PAD
    others = ink[y0:y1, x0:x1] & ~f["mask"][y0:y1, x0:x1]
    assert not others.any(), "another shape intrudes on the crop of " + f["name"]
    f["crop"] = (x0, y0, x1, y1)
    return img.crop((x0, y0, x1, y1))


# --- how far in can the ring start without touching the central figure? ------
cy, cx = np.nonzero(center["mask"])
grown = np.zeros_like(ink)
for dy in range(-CLEARANCE, CLEARANCE + 1):
    for dx in range(-CLEARANCE, CLEARANCE + 1):
        if dy * dy + dx * dx <= CLEARANCE * CLEARANCE:
            grown[cy + dy, cx + dx] = True


def touches(shift):
    for f in ring:
        fy, fx = np.nonzero(f["mask"])
        fy = np.round(fy - f["dir"][1] * shift).astype(int)
        fx = np.round(fx - f["dir"][0] * shift).astype(int)
        if grown[fy, fx].any():
            return True
    return False


shift = 0
while not touches(shift + 1):
    shift += 1

# the ring also has to clear the central figure through a whole turn
ring_inner = np.hypot(ys - oy, xs - ox).min()
center_outer = np.hypot(cy - oy, cx - ox).max()
assert ring_inner - center_outer >= 1, "ring would sweep through the central figure"


def data_uri(im):
    buf = io.BytesIO()
    im.save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


(HERE / "figures").mkdir(exist_ok=True)
out = {"origin": [round(float(ox), 2), round(float(oy), 2)], "shootFrom": shift,
       "ringOuter": round(float(np.hypot(ys - oy, xs - ox).max()), 1), "ring": []}
for f in [center] + ring:
    im = crop(f)
    im.save(HERE / "figures" / (f["name"] + ".png"), optimize=True)
    x0, y0, x1, y1 = f["crop"]
    entry = {"name": f["name"], "src": data_uri(im), "w": x1 - x0, "h": y1 - y0,
             "x": round(float(x0 - ox), 2), "y": round(float(y0 - oy), 2)}       # crop corner, relative to the ring centre
    if f is center:
        out["center"] = entry
    else:
        entry["dir"] = [round(float(f["dir"][0]), 5), round(float(f["dir"][1]), 5)]
        out["ring"].append(entry)

(HERE / "figures.js").write_text(
    "// Generated by crop_figures.py from ring.png. Do not edit by hand.\n"
    "window.RING_FIGURES = " + json.dumps(out, indent=1) + ";\n")

print(f"ring centre ({ox:.1f}, {oy:.1f}); central figure centre ({center['c'][1]:.1f}, {center['c'][0]:.1f})")
print(f"ring can start {shift}px inside its final place; "
      f"turning clearance {ring_inner - center_outer:.1f}px")
for f in [center] + ring:
    print(f"  {f['name']:7s} crop {f['crop']}")
