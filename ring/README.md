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
| `?screens` | Do not play; show the five screens' placement (see below). Add `&tour` to go round each screen in turn (a tap goes to the next). `?screens=<0-5>&hold=<seconds>` stops on one view. |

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
| 15 | 39.8 | The figure gets off the flag (the mount in reverse), lands by the pole, turns and runs to the right. It is the drawn body; side on it is a little thinner front to back. |
| 16 | about 44 | As it leaves the right of the screen the camera goes after it round the planet and settles with it in the middle. It then runs for good, at a step a beat (110 a minute). The pole is left behind and does not come back. |
| 20–25 | 49.4 | A ring of phones and three televisions come out of the air round its head (`T_RINGS`, over `RINGS_IN` seconds), then come on (`T_ON`): columns of white light travel round them, and they bounce to the beat. |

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

- `RIG` holds its sizes, read off the central crop so that at rest it matches the drawn figure.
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
- At a step a beat (110 a minute) it is a jog: a foot is on the ground for `RUN.stance` (0.43) of the stride
  and in the air only briefly. A longer time in the air at that tempo made it drift and look stiff.
- The shapes follow published descriptions of running: a foot on the ground for about a third of the
  stride, the knee bent about 25 degrees on landing, straight at push-off and folded to 90 or more in the
  swing, the hip from behind the body to about 55 degrees in front.
- Each arm is driven by the opposite leg: its angle follows that thigh's angle degree for degree
  (`RUN.arm`, `RUN.elbow`), so arms and legs cannot drift apart.
- The body keeps its drawn sizes (`RIG`). `RUN.side` makes it thinner front to back as it turns side on
  (`uSide`, `limbRod()` in the shader); seen from the front nothing changes.
- Once the camera has gone `CHASE.poleGone` round, the pole, by then out of sight, is taken away, so it
  does not come round again.
- The camera is `uRoll` in `sight()`: the eye walked round the globe's middle. In `render`, the chase block
  finds where on the globe the middle and the right edge of the screen are, when the runner reaches the
  edge, and from then lets the camera's lag die away (`CHASE.catch`), starting from rest.
- While the camera travels the clouds slide back (`CHASE.sky`).

## The world

- `GLOBE` is the sphere (far bigger than the screen), `SUN` and `SUN_END` where the light starts and ends,
  `TILT_UP` / `TILT_OVER` how far the camera moves, `LAST` the settings of the last scene.

## The screens A to E (not in the piece), and the rings (in it)

`Screens.psd` is a sheet of five screens, A to E, with a small sketch of where they go round the figure.
Each is rebuilt as an object of this world: frames, cables and arms are the same dark liquid as the figure,
with the same particle halo; a face that is not switched on is the static seen dimly through dark glass,
and one that is on is bright static.

| | What it is | Where |
| --- | --- | --- |
| A | A thin-framed monitor hung by five cables, one of them coiled. Drawn from behind. | Left, in front of B, its back to us |
| B | Wide, thin-framed, bowed toward the figure, hung by a pair of cables near each end. | Left, behind A |
| C | A wall of five panels by five on a frame held off its back by rungs. It stands clear of the ground on five posts with feet, longer toward its ends where the ground curves away. | Behind the figure |
| D | The phone, the size of a phone beside the figure, on a jointed arm reaching up and away. | By the figure's head |
| E | The same monitor as A, seen from the front, hanging askew. | Right |

- Only C stands on the planet. The others hang, but their cables (and D's arm) do not come from far
  above: they thin away, grain by grain, into the blur a little over the device (`HANG`, `gVeil`).
- Each is upright to the planet where it is: its own up, and so its cables, lie along the line out from the
  planet's middle through it, so on this small planet they lean apart.
- Every screen is turned to face the figure. The turn is worked out from where the screen is, so moving one
  keeps it aimed; `off` turns one away from that. A is nearer the viewer than the figure, so its back is to us.
- They are placed in a frame of their own, the stage (`uStage`, `uStageAt`; `stageAt()` in the script), so
  the whole set can be put down round the figure wherever it is. `SCREENS` gives each one's place in it:
  `x` to the figure's right, `z` toward the viewer, `at` how high.
- Their shapes are the `screenA()` to `screenE()` functions generated in `SCREEN_SDF`; each returns the
  distance to its solid parts and to its face. They join `scene()` only when `uScreens` is on, so the piece
  itself does not pay for them. A face is told apart in the figure layer by carrying no halo mark.
- `?screens` (or `window.RING_STUDY = 'screens'` before the script) shows them: `studyView()` picks the
  camera, `studyLabels()` the letters.
- Switched on (`uPower`, 0 to 1; in the study each view waits `LAMP.wait` seconds and then they come on):
  - a face is dark, black glass wherever no light is behind it, on or off (not a grey sheen, which read as
    a mirror); where a column is behind it, it is bright snow that changes every frame, with a definite edge;
  - a lit face glares: its light spills over what is round it
    (`LAMP.glare`; the spread is made in the halo pass, `BLUR_FRAG`, from the faces alone);
  - the day dims a little: half of the sun's light on the ground goes (`LAMP.dusk`) and the sky dims by a
    fifth (`LAMP.sky`) but stays light;
  - each screen is a lamp (`lamp()` in the final pass, `uLamp`, `uLampFace`). Its light on the ground
    depends on how far off it is and how squarely it faces the spot; `glow` in `SCREENS` sets how much
    reaches the figure's feet. Only the figure stands in a lamp's way, so each lamp throws one shadow of
    it (`LAMP.shadow` sets how dark), and the shadows fan out, darker where they cross. The figure's
    one shadow from the sun fades out as they come on;
  - the figure's body is wet and dark, so it shows the lit screens: a soft light on the side facing each,
    and a brighter reflection of it where the surface turns the right way (`LAMP.gleam`, in the figure pass);
  - the screens themselves throw no shadows, on or off: the sun's shadows are of the figure and the pole only;
  - the planet is so small that its ground soon turns away from a lamp; `LAMP.wrap` lets the light a
    good way round the curve anyway, or the pool would be only a patch at the figure's feet.
- The light goes round (`LAMP.beam`). The screens are treated as windows onto one ring of screen round the
  figure. Columns of light travel round that ring, spaced evenly (`sides`: 2 puts one opposite the other;
  each can be a short chain, `lights` and `gap`). A point of a face is bright only while a column is at
  that point's place on the ring (worked out per pixel in the figure pass, `uBeam`), so a column is seen
  crossing each screen and passing from one to the next. Each screen's light on the ground, its shadow of
  the figure and its gleam on the body rise and fall as a column passes it, so they go round too.
- World and sky answer the screens. `blaze` in `render()` is how much of all the screens is alight: at 1
  the sun's light on the ground is down by `LAMP.dusk` and the sky by `LAMP.sky`; at 0 it is full day.
  With two opposite columns there is always some screen alight, so it swings between dark (a column on the
  wall) and half-light (the columns at the sides), twice a turn.
- **Flashing.** `rate` is turns a second; with two columns everything happens twice a turn, so at 1.2 the
  whole picture goes darker and lighter 2.4 times a second, which is close to the limit. Flashes of a large part of the
  picture faster than about three a second can trigger seizures in people with photosensitive epilepsy,
  so going much faster is a risk to take knowingly; a warning before it plays would be wise. A visitor
  whose device asks for reduced motion gets `calm` turns a second instead.
- **The ring of phones** (`SHOWING = 'phones'`, the current choice; `'screens'` brings A to E back).
  Twelve phones float in a ring round the figure's head with nothing holding them, each facing in
  (`PHONES`: how many, how far out, their size, the ring's slow drift). The ring eases after the head
  instead of jolting with each step (`ease`), and all its phones bounce together (see the beat, below). They are one
  phone repeated round the ring (`phoneRing()`), and the ring's middle is the head joint, so it goes where
  the head goes. The columns of light go round this ring as they did round the screens. For the ground
  light, the shadows and the gleam, five lamps spaced round the ring stand for the phones. Because the
  ring is closed there is always light behind some phone, so the world's darkening is steady, and it is
  scaled down (`PHONES.dims`) since phones are small lights.
- **The televisions** (`TVS`). Three of the monitor that is A and E, floating outside the ring of phones
  and almost level with it (`out`, `up`), each turned and tipped so that its face looks straight at the
  middle of the figure's head (`slope`, worked out from those two). One is behind the figure and two are in
  front to either side to begin with (`first`), and they drift round slower than the phones (`spin`). When one
  comes between the viewer and the figure it thins: on half its pixels, new ones every frame, the figure
  shows through (`EARTH.over`; the figure pass looks on past it to the body). The same goes for a phone. `tvRing()` is one television
  repeated round. They ride and hover with the phones. They are the lamps now: the phones are too small to
  light the ground.
- **What they are made of.** The bodies of the televisions and phones (and of A to E) are the planet's
  ground, not the figure's dark liquid: the same screen-wide static, lit by how the surface faces the
  light, a little darker than the ground (`EARTH`). In the figure layer such a body carries the ring-sized
  halo mark and its red is the light falling on it; the final pass turns that into static.
  They buzz (`EARTH.buzz`: most of each pixel is raw noise, new every frame) and are not quite solid
  (`EARTH.through`: a share of their pixels, different every frame, show what is behind), so they read as
  almost part of the air. Their corners and edges are square, not rounded.
- **Televisions are mostly not there** (`EARTH.tv`). On most of a television's pixels, new ones every
  frame, the figure pass looks on past it (`gSkip` takes the televisions out for that pixel) to whatever is
  behind: a phone, the figure, or nothing, in which case the sky shows. So the phones are seen through the
  televisions. A phone thins only where it is in front of the figure (`EARTH.over`).
- **The beat** (`BEAT`, 110 a minute). The televisions bounce on it: `bounce()` (and `bounceAt()` in the
  shader) is one smooth swell, lowest on the beat itself and up again by the half-beat (`sharp` makes the
  dip quicker). The phones do the same half a beat after, so they dip in between, and by less (`drop`).
  They do not all go at once: each phone follows the one before it round the ring by `after[0]` of a beat,
  and each television by `after[1]`, so a bounce runs round in quick succession. The figure runs to the
  beat: `RUN.rate` is half of it, so one foot comes down every beat (in the screens study the first
  footfall is put on beat 0). The rings no longer hover slowly; the bounce replaces that.
- **The figure turns fuzzy and back** (`FUZZ`). Once the rings are on, its body goes slowly from dark
  liquid to the same buzzing, not-quite-solid static as the televisions and phones, and slowly back, once
  every `every` seconds (`uFuzz` in the final pass, on pixels carrying the figure's halo mark).
- **The light shows through.** The travelling light is full white. It is worked out for any point of a
  television or phone, not only its screen (`beamAt()`), so a body shows it too (`EARTH.back`): a lit
  television seen from behind glows, and where one overlaps the figure the part with the light behind it
  stays solid instead of thinning. Screens are fuzzy as the bodies are: black with specks of noise where no
  light is (`EARTH.dark`), and a share of their pixels show what is behind.
- **In the piece.** The rings of phones and televisions are in the main piece from `T_RINGS`. There the
  stage is set down wherever the runner is (`stageAt(runAngle(t))`), the rings fade in grain by grain
  (`uAppear`), then come on (`T_ON`). Time, not the wall clock, drives their drift, the light and the
  beat there, and a beat is a footfall (`beats` is twice the runner's stride phase), so the bounce and
  the feet cannot drift apart. The five screens A to E are still only in the `?screens` study (with
  `SHOWING = 'screens'`).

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
| The figure's proportions or poses | `RIG`, `POSES`; `RUN.side` for its thickness seen side on |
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

## The poem's typeface (`type.html`, `type.js`)

A separate page from the animation: a specimen of the typeface the poem will be
set in: white on plain black.

- `type.js` holds the letters and `TYPE.set(canvas, text, options)`, which lays
  text out on a 2D canvas. Every capital is a solid block told apart only by what
  is cut out of it. Grid of 6: box 60 x 48, stems 24, counters 12, slits 6.
- Two shapes: `block` (every cut square) and `cut` (slanted cuts on the letters
  that have diagonals). Two proportions: `tall` (48 wide, 60 high) and `short`
  (60 wide, 48 high).
- `type.html` shows the whole poem, a stanza to a sentence, each stanza one
  packed block with no typing or swelling into place. The lines are broken by
  hand in `POEM`, where width and sense both allow, each with its own height
  (the reasons are in the comment there). Each line is stretched to
  the full width at its own height. Every letter is a balloon cut by the
  screen: its corners stay put (`TYPE.outline` gives the edges between them) and
  each edge bows out into an arc 40% longer (`SWELL.grow`). Edges never pass
  through each other: where two meet a solid black line stays between them, thin
  inside a word and thicker between words (`SWELL.seam`).
- The words fight for the room (`FIGHT`): each has a push that rises and falls
  on its own slow beat; a word's width is its share of the pushes in its line
  and a line's height its share among the lines, so the block's size never
  changes. The whole field is worked out afresh for every drawing, and the
  canvas is drawn coarser if the device cannot keep up.
- The border carries a wave (`WAVE`): a sine worked out only at points a step
  apart and joined by straight lines, with random heights. It does not travel:
  each point swells and sinks in place at its own rate. It is held to nothing at
  the corners, two surfaces pressed together share one wave, and the open outer
  border is grainy. The page shows the wave on its own above the block.
- The poem's lines, sizes, wave and drawing are in `poem.js` (`POEMS`), shared by
  `type.html` and `index.html`.
- Common words are set small (`~word` in `POEM`, or `one/two` for two stacked
  in the room of one) and stand low in their line; the letters of the line
  above that stand over one come down into the room it leaves, and that whole
  line shifts sideways so they sit exactly over it. Which letters those are is
  settled once, with nothing pushing, so nothing jumps as the words fight.
- In the animation (step 27) the poem is in the sky behind the runner, a
  stanza at a time: the whole of it comes through grain by grain, is held,
  goes the same way, then the next. So that it reads at that size on a light
  sky, it is set there with the letters at their drawn shapes, hardly swollen,
  and the gaps between them open and dark (`SKYPOEM.look`, passed to
  `POEMS.setup`), and set plainly from its own lines (`SKYLINES`): every
  letter one size, words tight, lines standing in the middle, only PREMIUM /
  PROPAGANDA larger
  (`SKYPOEM` in `index.html`). `skyPoem()` has `poem.js` work each stanza out
  and draw it once, ahead of its turn and a step a frame, and keeps it as a
  picture for the last pass (nothing of it is worked out again while it is up,
  so it costs the animation no frames); `poemAt()` in the shader treats the
  sky that shows, from the top of the screen to the planet's edge, as a tube's
  glass, and places the stanza on part of it (`SKYPOEM.wide`, `mid`) at its own
  shape, so it is pulled by the glass without filling it: largest near the
  middle, drawn in and bent toward the edges. Its outer border, and
  only that, crackles (`SKYPOEM.crackle`, `zap()` in the shader): pulled out
  along a jagged wave struck afresh many times a second; the text inside stays
  steady and its words tight. Letters are white, with a shadow on the sky, and black
  behind a television or a phone. The runner turns to static and goes thin as
  it arrives (`FUZZ.ghost`).
- Step 28, the tide (`tide` in `render()`, `uTide`): how brightly the screens
  show to the viewer just now, from each television's light and whether it
  faces us (`LAMP.tide`). World and sky dim with it (`ebb`), the sky poem's
  words turn from light to dark as it rises (and are filled with the same
  static as the rest), and the border's crackle is pulled furthest at its
  height and struck in step with the lights' turning
  (`SKYPOEM.crackle.strikes`, `least`). `LAMP.spill` is how far a lit screen's
  glare reaches beyond it. The whole picture therefore swings with the lights,
  about 2.4 times a second at `LAMP.beam.rate` 1.2: see the note on flashing.
- Step 29, the order (`schedule()`, `SETTLE`): the pole comes last. After the
  arms drop the globe forms on its own (`T_SET`), the camera goes up
  (`T_TILT`), the last scene's look comes on gradually (`T_LAST`, `lastness`:
  planet lower, clouds) and the figure runs (`T_RUN`). Rings, screens and the
  poem follow, the poem once through (`T_SAID`). Then the screens go dark, the
  rings dissolve, the figure comes back whole and stops (`T_STOP`; `runGone()`
  slows it the way it set off), and the pole, flag, glowing shadow, burst and
  return play (`T_POLE` to `T_BACK`), ending on the flag in the breeze. Once
  stopped, the figure is the standing rig again in its original place and the
  camera's turn is counted from there (`rebase` in `render()`): nothing else
  tells one place on the planet from another. Space/Enter now skips to just
  before the run.
