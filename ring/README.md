# Ring

A self-playing opening that ends on a small world the visitor can turn. Built from one sketch,
`ring.png`, and two pages of handwritten instructions. No dependencies: one HTML file, plain WebGL2.

Open `index.html` in a browser. It needs `figures.js` beside it and nothing else.

| Input | What it does |
| --- | --- |
| Drag, swipe, scroll | After the opening: roll the world. The ground follows the finger sideways; a swipe up or down, or a wheel, rolls it too. Let go and it settles on the nearest spot. |
| Space, right arrow | During the opening: skip to the end of it. After it: step to the next spot (left arrow: the one before). |
| Tap, click | Nothing. |
| R | Replay from the start. |
| `?loop` | Start over by itself after the last scene. |
| `?t=<seconds>` | Freeze at that moment (the static keeps moving). Add `&spot=<n>` to see spot n, `&say=<seconds>` to see the sky message that far in. |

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
| 15 | after | The world can be dragged or scrolled round to the next spot. |
| 16 | after | Over the flag, a message comes through in the sky, one sentence at a time. It goes when the world turns and returns with the flag. |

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
   - `FIGURE`: once the heads are absorbed, the central figure, the pole and anything standing on the other
     spots. These are not meshes: each pixel's line of sight is walked until it meets one smooth surface
     blended round the rig's bones (`RIG_SDF`).
3. **Halos** (`BLUR_FRAG`). The halo marks are blurred outward, the central one furthest.
4. **The final pass** (`SHOW_FRAG`). The static, lit as a globe once it has condensed; white sky with
   clouds outside it; shadows on the globe, found by walking from each point of the globe toward the sun;
   the figures as dark liquid; the particle halos; and the ending (glow, burst, white, return).

The lockup, the spot name and the tap hint are ordinary HTML over the canvas.

## The moving figure

- `RIG` holds its sizes, read off the central crop so that at rest it matches the drawn figure.
- `POSES` are the key poses; `TRACK` (built in `schedule()`) says when each is reached.
- `rigJoints(t)` returns fifteen joints. A hand on the pole never lets go: the shoulders are pulled in
  until it reaches. The wave and the later breeze are added there.
- The flag poses were worked out from the mechanics of the move, not traced from video.

## The world and its spots

- `GLOBE` is the sphere (far bigger than the screen), `SUN` and `SUN_END` where the light starts and ends,
  `TILT_UP` / `TILT_OVER` how far the camera moves, `LAST` the settings of the last scene.
- `SPOTS` lists the places on the globe, evenly spaced round the way it rolls. Spot 0 is the flag. Each
  other spot has a `thing` (its shape, defined in `thing()` inside `RIG_SDF`), a `name`, a `note`, and an
  optional `href` that makes an ENTER button appear.
- A spot can also have `say`: a list of sentences that come through in the sky over it (spot 0 has one).
  The words are drawn once into a mask the size of the screen (`sayMask()`); inside a letter the sky takes
  the opposite of the cloud pattern there (`cloudAt()`, shared with the churn), so it stays in the sky's
  range. Every line is spaced out between its words to the same width. The mask also records when each sentence
  begins, so the sentences arrive in turn. `SAY` holds its size,
  spacing and timing.
- `roll` is how far round the world is. It is pulled by a spring toward `aim`, which drags, scrolls, taps
  and keys move; `rest()` picks the spot it settles on.
- Turning the world is done by walking the eye round the globe (`uRoll` in `sight()`), so the figure,
  the things and their shadows all follow without anything else changing.

**The four spots after the flag are stand-ins** (a ring, a cairn, a gate, a monolith, named 02 to 05).
To make a spot real, edit its entry in `SPOTS`. To add a new shape, add a branch to `thing()` and a name
to `THINGS`. Up to eight spots.

## Where to change things

| To change | Look at |
| --- | --- |
| How long anything takes | `DUR`, the "second page" constants, `schedule()` |
| How dark or bright the static is | `DIM_LOW`, `DIM_HIGH` |
| How dark, glossy or smooth the figures are | `FIG_FLOOR`, `FIG_GAIN`, `LIQUID`, `ABSORB` |
| The particle halos | `GLOW_CENTER`, `GLOW_RING`, `GLOW_DENSITY` |
| The figure's proportions or poses | `RIG`, `POSES` |
| The pole | `POLE` |
| The globe, sun, shadows, camera | `GLOBE`, `SUN`, `SUN_END`, `SHADOW`, `TILT_UP`, `TILT_OVER` |
| The last scene (height, clouds) | `LAST` |
| The spots | `SPOTS`, `thing()` |
| How dragging and scrolling feel | `SCROLL`, `stepTurn()`, the pointer and wheel handlers |
| The message in the sky (words, size, spacing, how solid) | `say` in `SPOTS`, `SAY`, `sayMask()` |

## Checking it

It has only ever been checked as still frames from a headless browser (square and phone-sized), by
loading `index.html?t=<seconds>` and taking a screenshot. Nobody has confirmed how it plays on a real
phone beyond the owner's own viewing.
