# Ring

A self-playing piece that ends with a figure running round a small world, the camera chasing it. Built from one sketch,
`ring.png`, and two pages of handwritten instructions. No dependencies: one HTML file, plain WebGL2.

Open `index.html` in a browser. It needs `figures.js` beside it and nothing else.

| Input | What it does |
| --- | --- |
| Space, right arrow, Enter | During the opening: skip to the end of it. |
| Tap, click, drag, scroll | Nothing. |
| R | Replay from the start. |
| `?loop` | Start over by itself after the last scene. |
| `?t=<seconds>` | Freeze at that moment (the static keeps moving). |

## Files

| File | What it is |
| --- | --- |
| `index.html` | Everything: timeline, shaders, drawing, input. The comment at the top lists the sixteen steps of the piece. |
| `figures.js` | Generated. The nine figures cropped from `ring.png` as data URIs, with where each sits in the drawing. |
| `crop_figures.py` | Makes `figures.js` and `figures/*.png` from `ring.png` (needs Pillow and NumPy). Rerun it if the drawing changes. |
| `figures/*.png` | The same nine crops as files, to look at. The page does not load them. |
| `ring.png` | The source sketch. |

## What happens, in order

Times are in seconds from the start and come from the constants at the top of `index.html`
(`DUR`, then the "second page" block, then `schedule()`).

| # | From about | What |
| --- | --- | --- |
| 1–2 | 0 | Black. The central figure rises out of the ground with a glass reflection. The static fades in slowly (`FADE_IN`). The dark final tone takes the head first and runs down as it rises. |
| 3 | 3.2 | The reflection ripples away. |
| 4 | 4.5 | One spin, slow to fast. |
| 5 | 6.7 | The ring of eight figures shoots out, staying clear of the centre. |
| 6–7 | 7.3 | Ring and centre turn once together and settle into a steady turn. The PREMIUM PROPAGANDA lockup fades in. |
| 8–9 | 12.9 | Ring bodies dissolve; the heads tighten their circle, are caught one by one over the central head, and sink into it. |
| 10 | 19.2 | The central figure becomes able to move: arms drop, legs part. |
| 11 | 22.0 | A pole rises. The static condenses into a globe far bigger than the screen; the rest goes white. Shadows appear. |
| 12 | 23.6 | The figure takes the pole, swings up level at its top and waves in and out of the screen. The camera rises to look down and the sun crosses over. |
| 13 | 29.0 | The shadow glows white as the rest goes black, bursts toward the viewer, and everything fades to white. |
| 14 | 33.2 | The planet, pole and flag come back, lower, with a breeze and clouds. |
| 15 | 39.8 | The figure gets off the flag (the mount in reverse), thinning into a lean runner on the way down, lands by the pole, turns and runs to the right. |
| 16 | about 43 | As it leaves the right of the screen the camera goes after it round the planet and settles with it in the middle. It then runs for good. The pole is left behind and does not come back. |

The moments after step 8 are not fixed numbers: when each head is caught depends on where it sits in the
drawing, so `schedule()` works out everything after that once the crops are measured.

## How a frame is drawn

Each frame goes through these passes, all in `render(t)`:

1. **The static** (`CHURN_FRAG`). A full-screen field of pixels; each frame about a third of them take the
   value of a random pixel nearby. Two copies are swapped back and forth. In the last scene, sky pixels are
   also steered toward a slow drifting pattern, which is what makes the clouds.
2. **The figure layer.** Everything solid is drawn into its own buffer, not onto the screen. Red holds the
   light it gives back, alpha how much of the pixel it covers, green and blue mark what carries a halo.
   - `BODY`: the central figure while it is a revolved shape (the outline of the central crop, measured row
     by row in `measureFigure` and turned into a lathe), and its reflection.
   - `CROP`: the eight ring figures, which are the crops themselves with a shallow relief made by blurring
     their ink (`reliefTexture`). The head is found as the smaller blob of ink (`findHead`).
   - `FIGURE`: once the heads are absorbed, the central figure and the pole. These are not meshes: each pixel's line of sight is walked until it meets one smooth surface
     blended round the rig's bones (`RIG_SDF`).
3. **Halos** (`BLUR_FRAG`). The halo marks are blurred outward, the central one furthest.
4. **The final pass** (`SHOW_FRAG`). The static, lit as a globe once it has condensed; white sky with
   clouds outside it; shadows on the globe, found by walking from each point of the globe toward the sun;
   the figures as dark liquid; the particle halos; and the ending (glow, burst, white, return).

The lockup is ordinary HTML over the canvas.

## The moving figure

- `RIG` holds its sizes at the moment; until the run they are `RIG_DRAWN`, read off the central crop so that at rest it matches the drawn figure.
- `POSES` are the key poses; `TRACK` (built in `schedule()`) says when each is reached.
- `rigJoints(t)` returns fifteen joints. A hand on the pole never lets go: the shoulders are pulled in
  until it reaches. The wave and the later breeze are added there.
- The flag poses were worked out from the mechanics of the move, not traced from video.

## The run and the chase

- `runJoints(t)` takes over from `rigJoints(t)` at `T_RUN`. At that moment it gives `POSES.stand` exactly;
  the run is blended in over `RUN.upTo` seconds while the figure turns to face the way it goes.
- The legs are not keyed by angle. `footPath(p)` says where a foot is through the stride, in the hips'
  frame: straight back along the ground for `RUN.stance` of the stride (so a planted foot does not slide;
  `RUN_SPEED` follows from this), then round through the air by the points in `RUN.swing`. The knee is
  found from the hip and the foot. `hipHeight(p)` is lowest mid-step and highest in the air.
- The numbers follow published descriptions of running: a foot on the ground for about a third of the
  stride, the knee bent about 25 degrees on landing, straight at push-off and folded to 90 or more in the
  swing, the hip from behind the body to about 55 degrees in front.
- Each arm is driven by the opposite leg: its angle follows that thigh's angle degree for degree
  (`RUN.arm`, `RUN.elbow`), so arms and legs cannot drift apart.
- `RIG_DRAWN` holds the sizes that match the drawing and `RIG_RUN` the lean runner's; `setRig()` moves
  `RIG` from one to the other while the figure gets off the flag.
- Once the camera has gone `CHASE.poleGone` round, the pole, by then out of sight, is taken away, so it
  does not come round again.
- The camera is `uRoll` in `sight()`: the eye walked round the globe's middle. In `render`, the chase block
  finds where on the globe the middle and the right edge of the screen are, when the runner reaches the
  edge, and from then lets the camera's lag die away (`CHASE.catch`), starting from rest.
- While the camera travels the clouds slide back (`CHASE.sky`).

## The world

- `GLOBE` is the sphere (far bigger than the screen), `SUN` and `SUN_END` where the light starts and ends,
  `TILT_UP` / `TILT_OVER` how far the camera moves, `LAST` the settings of the last scene.

## The words

`POEM` in `index.html` holds the four sentences that used to come through in the sky over the flag. They
are not shown now; they are kept for a typeface that is still to be made. The earlier version, which drew
them as a mask in the clouds, is in the git history (commit "Ring: sky message spaced between words only").

## Where to change things

| To change | Look at |
| --- | --- |
| How long anything takes | `DUR`, the "second page" constants, `schedule()` |
| How dark or bright the static is | `DIM_LOW`, `DIM_HIGH` |
| How dark, glossy or smooth the figures are | `FIG_FLOOR`, `FIG_GAIN`, `LIQUID`, `ABSORB` |
| The particle halos | `GLOW_CENTER`, `GLOW_RING`, `GLOW_DENSITY` |
| The figure's proportions or poses | `RIG_DRAWN` (as drawn), `RIG_RUN` (the runner), `POSES` |
| The pole | `POLE` |
| The globe, sun, shadows, camera | `GLOBE`, `SUN`, `SUN_END`, `SHADOW`, `TILT_UP`, `TILT_OVER` |
| The last scene (height, clouds) | `LAST` |
| Getting off the flag | `BREEZE`, `OFF`, the last entries of `TRACK` |
| The run | `RUN`, `footPath()`, `hipHeight()`, `runJoints()` |
| The chase | `CHASE`, the chase block in `render()` |

## Checking it

It has only ever been checked as still frames from a headless browser (square and phone-sized), by
loading `index.html?t=<seconds>` and taking a screenshot. Nobody has confirmed how it plays on a real
phone beyond the owner's own viewing.
