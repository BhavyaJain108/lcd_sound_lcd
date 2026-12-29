# Snowflakes

Snowflakes, from a hand-drawn sheet, that react with each other. A snowflake is a stack of drawn
layers. Energy makes it grow layers; when it sheds them, the shed layers land nearby
as a new snowflake and most of the energy comes back as heat, which can set the
neighbours off. Energy only ever drains, so small random bursts keep feeding it and
it never repeats or settles.

The view is zoomed far out: a snowflake is a speck a few pixels across, and there are
thousands on screen. A quarter of the surface is rock, large ragged masses packed
solid with snowflakes, with the reaction running through them; the rest is open
green water. The surface is nine screens in size (three across and three down, as the page opens) and wraps round, and the screen is
a camera floating slowly over it. You jump in with it all already there.

Open `index.html` in a browser. Nothing to install or build.

| Input | What it does |
|---|---|
| Click / tap | Send energy in at that point |
| Arrow keys | Move while held (two at once for diagonals); the float then carries on that way |
| `F` | Hold still / float on |
| `L` or **Features** | List the features of the world: switch each on or off, or move it earlier or later |
| `M` or **State map** | Show every state, the energy it stores, and every transition |
| `R` or **Restart** | Start again: a fresh reaction, already under way, somewhere else |
| `Space` | Pause |
| Scroll wheel / pinch | Zoom, about the cursor or the fingers. It starts in the middle of its range: right out shows 2.6 times as much across (nearly the whole surface), right in is four times closer than the start |
| `+` / `-` | Zoom in / out, about the middle of the screen |
| `D` | Switch between the formalised drawings and the hand-drawn originals |
| `H` | Hide the text |

## The brief

`source/Snowflake_1.png` carries handwritten notes in black ink on a transparent
background, so they vanish on a dark viewer. Transcribed:

> **Instructions (in no particular order)**
>
> 1. Come up with a few series of progression from one state of the snowflake to the
>    other. State A ⇌ State B. Transition is how the next layer comes in. Appearing
>    from the center outwards is a positive transition. Disappearing from out to in is
>    a negative transition. Each transition either consumes or gives off some energy
>    that the surrounding states can use to transition. Maybe look at some reaction
>    that occurs in chemistry to model this change. (Nuclear fission?)
> 2. You should have a map of every state with transition energies to other states.
> 3. The screen should start off filled with low states and then a bunch of energy is
>    sent in to the center of the screen.
> 4. This should start off a chain reaction.
> 5. Give all states a metallic finish. Give each particle an equidistant square to
>    act in.
> 6. The surrounding pixels should have a similar buzzy effect that I developed in the
>    interplanetary criminal repository in a similar color to what the state currently
>    is.
> 7. From the simplest to most complex state minimum time taken can be 3 seconds.
> 8. Define the chemistry better in terms of rest states, activation energy, etc.

## Layers and states

The sheet has nine drawings. Five are atoms; the other four are those atoms stacked
concentrically at the same scale. `tools/extract_layers.py` cuts out the five atoms
onto a common canvas, and stacking the cut-outs reproduces the four composites.

| Layer | Drawing |
|---|---|
| `corona` | ring of eight yellow stars |
| `burst` | dark green burst |
| `lattice` | light green octagon with tufts |
| `web` | purple web |
| `star` | lilac eight-armed star |

`shapes.js` redraws each of the five as exact geometry: one motif repeated eight
times around the centre, fixed line weights, the same reach as the original. These
formalised layers are what the page shows by default. `sheet.html` lays all nine
figures out as on the original sheet, and `source/Snowflake_1_formalised.png` is
that page saved as an image.

A state is a stack of layers. The green pair (burst + lattice) and the purple pair
(web + star) only ever travel together once formed, which gives eleven states. The
five single layers are the low states.

| State | Layers | Rest energy E |
|---|---|---|
| Burst | burst | 0.0 |
| Lattice | lattice | 0.0 |
| Corona | corona | 0.5 |
| Web | web | 0.0 |
| Star | star | 0.0 |
| Evergreen | burst + lattice | 2.5 |
| Amethyst | web + star | 2.5 |
| Meadow | corona + burst + lattice | 5.0 |
| Orchid | burst + lattice + web + star | 5.5 |
| Dusk | corona + web + star | 5.0 |
| Snowflake | corona + burst + lattice + web + star | 8.0 |

## The chemistry

Complexity is stored energy. A single layer is the ground; every layer on top is
energy the snowflake took out of its surroundings and now holds. Nothing stays
complex without being fed.

- **Rest energy E** is what a state stores, in arbitrary units (q).
- **Heat** is free energy in the vessel. It spreads, and 28% of it leaks away
  every second, so energy stays close to where it landed. Temperature is local heat density over `HEAT_CAPACITY`.
- **Activation energy Ea** is the hill between two neighbouring states. A resting
  snowflake gets over it at the Arrhenius rate `ATTEMPT_HZ * exp(-Ea / temperature)`.
- **Growing** (positive, centre outwards) must also find the energy the step stores
  in the heat around it, and takes it. It is up to three times likelier where heat
  is dense.
- **Shedding** (negative, outside in) is a decay. The layers that leave land nearby
  as a snowflake of their own if there is room, keeping whatever energy that state
  stores. Of the rest, 85% returns as heat and 15% is lost.
- **Triggering.** The heat a shedding snowflake gives back is usually too little for
  a neighbour to grow on, but enough to tip a charged neighbour over its own hill.
  So charged patches collapse in chains, and cold patches soak energy up.
- **Unprompted decay.** Stored energy also sheds on its own, with no heat needed, at
  a rate proportional to how much is held: about once every 20 s for a full
  snowflake.
- **Why energy only drains.** Each grow-and-shed cycle returns 85% of what it took,
  free heat leaks, and stored energy decays. The only way in is from outside.
- **Endings.** Once the first spark has landed, a single layer evaporates after
  about 10 s unless it belongs to a crystal that still has energy.
- **Kindling.** Two snowflakes within 0.62 spacings can kindle a third, which lands
  0.44 from each of them, a tight triangle. A pair at full potential does this about
  once a second. Afterwards each parent keeps 45% of its potential, and the
  newcomer starts with 62% of their average, so the three together hold less than
  the two did. Potential comes back at 0.2% a second. A structure therefore packs
  tightly, keeps spawning at its edge, and spreads more slowly the larger it gets.
- **Newcomers.** About one snowflake a second simply appears, on ground at least
  1.6 spacings from anything else. Alone it evaporates; when two land close
  together they kindle, and a new structure starts.
- **Crystals.** A snowflake with two or more others within 0.8 spacings starts to
  crystallise, and with five it is fully locked. Between pulses each member banks
  half the heat around it per second; on the pulse, which sweeps across the vessel
  every 2.4 s, it gives the bank back. Banked heat does not spread, but a tenth of
  it drains away each second, so a crystal has to keep being fed. With nothing
  banked and no heat around, its members evaporate like any other single layer and
  the crystal breaks up.
- **Bursts.** A burst picks among fourteen random spots in its own neighbourhood
  (24 by 14 spacings, about one screen), weighted by the cube of
  how many snowflakes are within 0.9 spacings (counting no more than three), and is
  up to three times stronger on a crowd. So energy lands on structures rather than
  open ground, and a small structure draws it as readily as a large one.
- **Portions, not the whole screen.** Fast leak, clustered bursts, spent potential
  and crystals that starve keep the reaction to separate structures. In 15-minute
  runs of a vessel one screen in size there were three to eight at a time, the
  largest between about 25 and 150 snowflakes depending on the run, with roughly 40%
  of the vessel within reach of a snowflake and never more than 54%.
- **No edges.** The vessel wraps round, left onto right and top onto bottom.
  Neighbours, heat, shed layers and kindling all reach across the seam, so a camera
  can float over it for ever.
- **Terrain.** A vessel can be made uneven
  (`Sim.create(width, height, seed, true)`, or an object overriding any of
  `Sim.TERRAIN`). By default: Two smooth noise fields that wrap with
  the vessel decide it. *Fertility*: a little over half the surface is fertile and
  the rest is open water, where the opening scatter does not land, nothing appears
  on its own and bursts are about 25 times less likely to fall; structures can still
  spread into it from the edge. *Scale*: every distance a snowflake uses (its size,
  how close a pair must be to kindle, how tightly a triangle packs, how far shed
  layers are thrown, how near counts as a neighbour) is multiplied by the scale
  where it was born, from 0.75 to 2.1. Half the surface is below 0.92 and a tenth
  above 1.7. Fertile ground gets one and a half times the bursts an even vessel would
  (`LIVELY`). In 25-minute runs at burst levels just below and just above that, the
  surface levelled off at about 1,600 and 2,000 snowflakes, in twenty or so
  structures of three to a few hundred.
- **Rock.** The page's terrain is different again (`SURFACE` in `main.js`): three
  quarters open water, patches about 34 spacings wide with ragged edges, scale from
  1.2 to 2.1 spread more evenly, and two more settings. `packed`: there is no
  opening; the fertile ground starts solid with snowflakes of every state, as close
  as kindling packs them (0.44 spacings times the scale), crystallised, each with a
  little heat, most of their potential to kindle already spent. States come in
  patches, because a snowflake usually copies one already beside it. `hold`: on
  fertile ground a crystal keeps its members even when starved, so rock does not
  wear away; off it the usual rule applies, so what grows out into the water still
  needs feeding. Fertile ground gets four times the bursts (`lively`). In a
  ten-minute run of a surface that size the rock went from 6,900 snowflakes to
  11,300 and was levelling off, about a tenth of them changing at any moment;
  without `hold` and at the earlier burst level a packed surface lost three quarters
  of its snowflakes in five minutes.
- **One at a time.** Each snowflake looks at what it might do about ten times a
  second, a different share of them every tick, and counts its neighbours every 0.4
  seconds; kindling asks first whether it would happen even with every neighbour
  ready, and only then looks the neighbours up. With 9,000 snowflakes one step of
  the page's vessel took 2.6 ms where it was measured, thirty times a second.
- **Pace.** The page runs the vessel's clock one and a half times faster than ours (`PACE` in `main.js`), gives fertile ground nine times the bursts (`lively`), and at first let a fifth of the would-be newcomers on open water appear (`border: 0.8`, since put back to 0.93: see Travelling rock). Against the earlier settings (`lively: 4`, `border: 0.93`, no `PACE`) that is about six times as many layers grown and shed a second (about 2,600 against 430 over the whole surface), a third of the snowflakes changing at any moment where it was a tenth, and a fringe of some 1,900 snowflakes out on the water where there were about 220. The figures below are for the earlier settings.
- **Travelling rock.** The page's terrain sets three more things, so that the rocks travel over the sea floor. `travel`: the fertile ground itself drifts, its broad shape at 0.4 spacings a second one way and its finer shape and ragged edge more slowly other ways, so a patch gains ground on some sides and gives it up on others at different rates and changes shape as it goes. `sprout`: on fertile ground with room, right beside snowflakes already there, a new low one appears, so a rock takes the ground arriving ahead of it, packed as closely as the rest. `erode`: a snowflake left behind on open water goes within about eight seconds, whatever its state. `border` is back at 0.93, so growth keeps to the rock. In a four-minute run the ground travelled about 150 spacings; the rock stayed 99% filled, with about 7,500 snowflakes on it and about 2,300 trailing behind on the water. The terraces of the ground are laid out again a strip at a time, every four seconds in all, so they follow.
- **Borders.** The page's terrain also sets `border: 0.93`: of the snowflakes that would appear out on open water (shed layers landing, a third kindled beside a pair, one left by a burst), 93% never do. So the rock fills in and reacts but keeps its outline. In a two-minute run the snowflakes off the rock fell from 339 to 243 while those on it rose from 7,400 to 9,200.
- **Skipping ahead.** `Sim.warm(sim, seconds)` runs the opening and then that many
  seconds of reaction in fifth-of-a-second steps instead of sixtieths. Several bursts
  can land in one step and heat spreads in several passes, so a long step stays
  close to the real thing, though it lags it: across twelve one-screen runs, four
  minutes skipped in fifth-of-a-second steps left 43 to 52 snowflakes on average
  against about 61 watched. The page skips only 20 seconds, to let the packed rock
  settle.
- **Size.** A snowflake's size is its own variation (0.7 to 1.3) times
  `0.4 + 0.15` per layer, so a single layer is about half the size of a full one.
- One layer takes 0.75 s to come in or go out, so the shortest route from any single
  layer to the full snowflake (four layers) takes exactly 3 s.

| Positive transition | Layers in | Ea | Stores | Barrier to grow | Barrier to shed | Shedding gives back | Seconds |
|---|---|---|---|---|---|---|---|
| Burst → Evergreen | lattice | 1.0 | 2.5 | 1.0 | 1.0 | 2.13 | 0.75 |
| Lattice → Evergreen | burst | 1.2 | 2.5 | 1.2 | 1.2 | 2.13 | 0.75 |
| Web → Amethyst | star | 1.1 | 2.5 | 1.1 | 1.1 | 2.13 | 0.75 |
| Star → Amethyst | web | 1.4 | 2.5 | 1.4 | 1.4 | 2.13 | 0.75 |
| Corona → Meadow | burst + lattice | 1.5 | 4.5 | 1.5 | 1.5 | 3.82 | 1.50 |
| Corona → Dusk | web + star | 1.8 | 4.5 | 1.8 | 1.8 | 3.82 | 1.50 |
| Evergreen → Meadow | corona | 1.2 | 2.5 | 1.2 | 1.2 | 2.13 | 0.75 |
| Evergreen → Orchid | web + star | 1.6 | 3.0 | 1.6 | 1.6 | 2.55 | 1.50 |
| Amethyst → Orchid | burst + lattice | 1.5 | 3.0 | 1.5 | 1.5 | 2.55 | 1.50 |
| Amethyst → Dusk | corona | 1.3 | 2.5 | 1.3 | 1.3 | 2.13 | 0.75 |
| Meadow → Snowflake | web + star | 1.4 | 3.0 | 1.4 | 1.4 | 2.55 | 1.50 |
| Orchid → Snowflake | corona | 1.0 | 2.5 | 1.0 | 1.0 | 2.13 | 0.75 |
| Dusk → Snowflake | burst + lattice | 1.3 | 3.0 | 1.3 | 1.3 | 2.55 | 1.50 |

Both tables are printed from the code by `node chemistry.js`. Change the numbers in
`chemistry.js` and paste the output back here.

Named series of progression:

- **Evergreen**: Burst → Evergreen → Meadow → Snowflake
- **Amethyst**: Star → Amethyst → Dusk → Snowflake
- **Corona**: Corona → Meadow → Snowflake
- **Twin**: Lattice → Evergreen → Orchid → Snowflake
- **Nightfall**: Web → Amethyst → Orchid → Snowflake

## What you see

1. You jump in over the most crowded of a dozen random stretches, with a large
   spark under the camera. One spacing is about a fifty-sixth of the screen's
   shorter side, so the screen shows about 100 by 56 spacings and several thousand
   snowflakes, the largest about 40 px across on a 810 px-high screen and most
   under 15.
2. Rock: masses from a few snowflakes to most of a screen across, mottled in
   patches of the layers' colours, with ragged edges and islets off them. The water
   between is green static: the colour of the Burst (`ORIGIN` in `sim.js`).
3. The reaction runs through the rock: bursts of 4 to 48 q keep landing on it,
   snowflakes grow layers and shed them, patches change colour, crystals pulse paler
   in sweeps, and the light through the water plays over it. At its edges
   snowflakes are kindled out into the water and evaporate back.
4. The camera floats at two spacings a second (`DRIFT` in `features/float.js`) on a course
   that sways gently either side of its heading. A snowflake does not move on the
   surface; it crosses the screen only because the camera floats. The surface wraps
   round, so sooner or later you pass the same rock again, changed.

Layers are stacked in tiers, and each tier throws a shadow. Every snowflake's lowest
layer lies on the surface, its next stands one tier up, and so on; all of one tier
is drawn before any of the next. Before a tier is drawn, each of its layers darkens
a share of the grains under its own blurred outline, shifted down and to the right
by 0.1 spacings per tier (the light comes from the upper left). So a shadow falls on
the water, on lower layers of the same snowflake and on lower neighbours, never on
anything at its own height or above, and a snowflake of many layers stands out of
the screen over the ones around it. Shadows that overlap multiply (`features/shadows.js`).

The ground has depth too, though it is the same green at every depth. Most of it is
the floor: the lowest, most stable level, flat and unmarked. Across the fifth of the
surface nearest the rock it rises to the rock in steps, and on the floor beyond
about one spot in twenty drops into a pit one to three levels deep. The steps are
shaped by snowflakes that are never seen: each layer of one raises (or, in a pit,
lowers) the ground under its blurred outline by one level. They are drawn into a
height buffer each frame, and only the edges between levels show. Where the height
changes, a share of the grains are coloured by which way the slope faces: pale if it
faces the light from the upper left, dark if it faces away. So what you see is
contours around the rock and a scatter of pits, and three kinds of level: pits and
floor, the terraces, and the rock standing on them with its shadows. The ground
never changes; it is laid out once per surface (`TERRACES`, `PITS`, `EDGE_*` in
`features/ground.js`).

Zooming stays on the same surface, and the point under the cursor stays put. The
static is stretched or shrunk with everything else and its churn makes the grain
fine again within a moment. The camera floats at the same pace across the screen
at any zoom, and a click's energy covers about the same patch of screen.

Everything is drawn in WebGL2. The static is kept per screen pixel, so each frame it
is slid by however many whole pixels the surface moved under the camera, and the
strip coming into view is seeded fresh.

The static is the voter-model churn from the `interplanetary` repo, run on the GPU
so every screen pixel is its own grain: each frame a pixel may copy a random pixel
nearby, or be re-seeded from the nearest snowflake's layers (the starting colour on
empty ground). Seeds run from a deepened version of the layer's colour through
lighter pastels to white, never darker, and paler where the heat is, so energy can
be seen moving.

The snowflakes are made of the same grain as the static rather than drawn over it
(the brief's metallic finish was dropped in favour of this). Before a drawing is
used it is weathered: the strokes are blurred into a soft body well under full
strength, that body is eaten into by clumpy and gritty noise, and a wide halo around
it is sown with loose specks that thin outwards. Each snowflake then breaks that
into its own triangular facets. Every screen pixel inside one is a grain of its
layer's colour, deeper than the static's, re-rolled every few frames. What shows is
a small, jagged, rock-like clump forming out of the static and dissolving back.

The light is sunlight through rippling water. The surface is six slow plane waves;
where it bends neighbouring rays together, bright threads form and drift across.
They show only where they cross a snowflake; the bare static does not catch them.
The same ripple tilts the direction the light comes from, so the paler side of each
clump shifts gently rather than sweeping. Layers
come and go through a soft edge that travels outwards or inwards. Crystals are not
outlined; they show only as the static around them pulsing paler.

## Speed

Nearly all of a frame's work is done by the graphics card, per pixel, so what
it costs is how many pixels are filled and how much each one has to work out.

- **Sharpness.** By default every screen pixel is its own grain. When the page
  runs below 24 frames a second for four seconds it steps down to 80% of the
  screen's resolution, then 65%: a softer picture, and down to under half of
  the work. `Q` steps through the levels by hand (and then it stays where you
  put it).
- **The ground** is worked out at a third of the screen's resolution (it is
  soft anyway), and it is laid out in 12 x 8 blocks of which only those in
  view are drawn.
- **Blooms.** The screen is cut into 48 px tiles, each with a list of the
  blooms that can reach it (at most 12, oil first). A pixel looks only at its
  tile's list, not at all 48 blooms.
- **Noise** in the shaders is one look into a small texture of random values,
  and what oil needs to know about a spot is worked out once for the pixel,
  not once for every bloom.
- **Snowflakes.** Each layer's quad covers only as far as its drawing reaches
  at that moment, and a pixel of it that turns out to be empty stops at once.
- **Start-up.** The hand-drawn cut-outs (`layers.js`, two thirds of a megabyte)
  are fetched only when `D` first asks for them.

In a browser with no graphics card at all, 1440 x 810, with twenty blooms
going, a frame took about 1.5 seconds before these and about 0.6 after. That
says nothing about the frame rate on a real machine, only about the share of
work removed.

## Lately

- **Far less grain, far more detail.** One number sets how grainy everything
  is (`GRAININESS` in `render.js`, 0 to 1; it was in effect 1 and is now
  0.22). At 1 a thing either colours a pixel or does not, by the pixel's own
  random number, and every grain picks its own shade; towards 0 a thing shows
  by its share of the pixel, in one shade. It applies to the snowflakes, the
  static, the ground's edges and tones, and the shadows. The snowflakes'
  outlines are also drawn sharper (`BLUR`), so their shapes read. And the
  automatic drop in resolution is gentler (to 80%, then 65%) and is stretched
  smoothly, not in blocks.

- **Colour everywhere.** Blooms now start anywhere in view, on rock or on bare
  floor (`features/blooms.js`), up to 96 at once, and broader the further out
  the zoom, so the whole view is always within reach of one. On bare floor
  only the ground and the sea take the colour.
- **The colour knows the depth.** On the ground it pools: the deeper a level,
  the more of its grains take a bloom's colour, hardly any over the peaks, and
  it runs on past the bloom's reach down into the deep (`POOL` in
  `features/ground.js`). The stain in the static does the same (`SEA.level`,
  `pools`, `peaks` in `render.js`).
- **Snowflakes stand out by height** (`STAND` in `render.js`): the higher a
  layer's tier, and the higher the ground its snowflake stands on, the more
  solid it is and the more of its grains keep their full colour. Each layer
  also has a soft shadow close in all round it, darker the higher it stands
  (`RIM` in `features/shadows.js`).

- **Higher peaks, a much deeper floor, and a tone for each level.** One spot
  of the floor can now go twelve levels down (`DEEP.levels`) and a mound or a
  terrace nine or ten up (`HIGH`); neighbours overlap, so it goes further
  still. Hollows narrow as they go down and peaks as they go up. A level now
  has a tone (`TONE` in `features/ground.js`): the deeper, the more of its
  grains are black and the fainter its lit edges; the higher, the more are
  silver. Zoomed out, the lit edges and the silver fade to 30%, so the floor
  stays dark from far off. Towers of snowflakes stand higher too (`REACH` in
  `features/shadows.js`: 0.55 spacings a tier).

- **Nothing sits over the picture** but three buttons: the hint and status
  bars are gone, and so are the fish, the currents, the sound and the colour
  panel.
- **The sea floor is deep and shifts like sand.** It is still made of the
  unseen snowflakes' outlines, but now nearly all the open floor goes down
  (`DEEP` in `features/ground.js`): more of it and deeper the further from any
  rock, ten levels and more where neighbours overlap, with a few mounds. And
  while a layer of it lives it slides downwind (`SLIDE`), then starts again
  where it began, so the whole relief creeps one way, each piece at its own
  pace. Rounds are shorter too (`GROWS`, `BEAT`).
- **The rock travels nearly twice as fast** (`travel` in `main.js`: 0.75
  spacings a second), taking new ground and giving it up accordingly. In a
  four-minute run it stayed about 96% filled.

- **Nothing flashes on a beat.** A crystallised snowflake's stored heat shows
  as a steady glow (`STEADY_GLOW`), not a flash on each pulse, and a beam's
  colours run one into the next with no flash as each arrives. The pulses
  themselves still happen in the vessel.
- **The ground shifts like sand.** Where the rock travels, what the ground
  should be changes. It never changes at once: each spot starts at a moment
  of its own (up to `STAGGER` seconds later) and its layers swell up from the
  middle or sink away over `SHIFT` seconds (`features/ground.js`).
- **Towers stand three times as tall:** a layer's shadow falls 0.3 spacings
  for each tier it stands above the surface (`REACH` in `features/shadows.js`).

## Colours

There is one colourway, in `palette.js`: a floor of very dark silver, and
snowflakes in that same silver carried on up, from graphite to near white, with
no colour of their own. The colour is what the blooms bring: corals burst in
the colour schemes of 271 reels.
(There is no panel to pick colours any more, and nothing is kept between visits.)

A dark, grey floor is drawn as metal (`FLOOR` in `render.js`): far fewer of its
grains go pale, so it stays dark; a slow sheen moves over it in broad bands, in
which grains catch the light; the ground's lit edges are bright silver; and a
bloom's stain on it is a dark tint of its colours.

The gradients are in `gradients.js`; only those named `reel 1` to `reel 271`
are used (each a reel's five main colours, darkest to lightest, each as wide as
its share of the tile; `tools/extract_reels.py <recording>` makes them). The
others in that file are from earlier colourways.

| Colour | What takes it |
|---|---|
| `water` | The open water and the ground under it |
| `burst`, `lattice`, `web`, `star`, `corona` | The five layers. What you pick is the deepest grain of the static round that layer; the snowflake's own grains are a darker shade of it, and both pale towards white |
| `lit`, `shade` | Grains on an edge of the ground that faces the light, or faces away |
| `shadow` | What a white grain becomes in the shadow under a layer |
| `spark` | The fringe and forks of an arc |

The state map's drawings derive their colours from these. The two pages in
`demos/` are frozen copies and keep the drawing's colours.

## What is in the world

Each of these is one file in `features/`, listed on screen with `L` or the Features
button, where it can be switched off or moved up and down the drawing order.

| Feature | Key | What it adds |
|---|---|---|
| `ground`, `edges` | | The height of the ground, and the lit and shaded edges between its levels. The ground evolves as the snowflakes do: each layer of it grows in from its centre outwards, stays, and is shed from the outside in, then grows again, on rounds of 22 to 80 seconds near the rock and 9 to 46 far from it. Ground off the floor is touched by the colours round it: each level takes one solid colour of a nearby bloom's scheme, stepping outwards |
| `shadows` | | The shadow each tier of snowflake layers throws on what is below |
| `water` | | The light through rippling water on the snowflakes |
| `float` | `F` | The camera's slow drift |
| `arcs` | `A` | When a burst lands on a crowd that is already very hot, a forked, flickering discharge of pale grain jumps 3 to 20 spacings of open water and carries half that patch's heat to the rock it lands on |
| `blooms` | `G` | Corals burst, and most of the rock in view is always bursting: several times a second the feature starts a bloom on any rock in view that is not within reach of one still on the coral (and where a burst of energy lands on a crowd, or where you click). Each blooms into a gradient for 15 to 45 seconds. Most (70%) are beams: solid colours of the scheme step outwards from the spot one ring of snowflakes at a time, each snowflake's layers taking a colour in turn, top layer first, and glowing as it arrives; when its time is up the dark steps outwards the same way. The rest are, half and half, a pour out of the biggest snowflake there, in waves, and oil creeping out from the same snowflake across its neighbours as a film, thinning out in patches the further it gets. The liquid runs along each snowflake's strokes, down its layers, and lies on the snowflakes; the sea round it is stained with the same gradient, fainter, in bands several times as broad with wavering, blurred edges. A bloom ends slowly: when its 20 to 30 seconds on the coral are up it runs off into the water (a pour sends no more waves and the last run on to the edge; oil drains off the higher layers and clears from the source outwards) while the stain in the sea deepens, creeps further out and dissolves over about half a minute more. Where blooms overlap, each is a mask laid over the others and their colours blend. Up to 48 at once, counting those dissolving. Part-way through, it may set off one more on a crowd near the limit of its reach (smaller, another gradient, with a little real heat), and that one may do the same once |
| `burst-rings` | `B` | Off by default: a faint mark where each burst lands. The worked example for writing a feature |

Each file's opening comment says exactly what it does and lists its tunable constants.

## Adding a feature

Everything in the picture beyond the static and the vessel is a *feature*: one
object, in one file under `features/`, registered with `World.add()`. To add one,
write the file and add one line to `index.html`, before `main.js`:

```html
<script src="features/my-thing.js"></script>
```

No other file needs editing. `features/burst-rings.js` is a complete example in
under fifty lines; copy it. Features show up in the on-screen list (`L`), where each can
be switched off or moved.

### The object

```js
World.add({
  id: 'my-thing',          // unique
  name: 'My thing',        // shown in the list
  on: true,                // starts switched on? (default true)
  stage: 'over',           // when draw() runs: 'ground', 'flakes' or 'over' (default 'over')
  order: 50,               // place within the stage; lower runs first (default 50)
  key: 'b',                // optional: a lowercase key that switches it on and off

  init(ctx) {},            // once, when drawing is ready: compile programs, make buffers
  bind(sim, ctx) {},       // for every new vessel, and again on Restart (same sim object then): lay out what belongs to it
  resize(ctx) {},          // after the screen changed size
  frame(dt, ctx) {},       // once a frame while not paused, before the vessel steps
  step(sim, dt, ctx) {},   // after every step of the vessel (30 a second, dt = 1/30)
  draw(ctx) {},            // every frame, in its stage (also while paused)
  tier(tier, ctx) {},      // just before each tier (0..4) of snowflake layers is drawn
});
```

Every hook is optional. `init`, `bind` and `resize` are called whether the feature
is on or off; the rest only while it is on. Keep per-frame work free of
allocations (make arrays once, in `init` or `bind`).

Keys already taken: `Space` `M` `R` `H` `F` `L` `D` `B` `+` `-` `Esc` and the arrows.

### Stages, in the order a frame is drawn

1. The static steps and is put on screen (not a feature).
2. `'ground'`: for things that lie on or in the surface, under the snowflakes.
   Built in: `ground` (order 10) adds terraces and pits to the height buffer;
   `edges` (order 60) shows the height buffer's edges. A feature with an order
   between them can add its own heights and get edges for free.
3. `'flakes'`: `snowflakes` (order 50) draws the snowflakes, tier by tier, calling
   every feature's `tier()` hook before each tier. `shadows` uses that hook.
   `water` (order 60) is only a switch for the light in the snowflakes' shader.
4. `'over'`: above everything. `float` (order 0) only uses `frame()`.

### In `draw(ctx)`

On entry the screen is the target, the viewport is the whole screen and blending
is enabled. Choose the blending yourself (`ctx.kit.blend`). You may leave any
program, texture, vertex array or blend function behind; if you draw into another
framebuffer, bind the screen again (`gl.bindFramebuffer(gl.FRAMEBUFFER, null)`)
before you return. Use texture unit 0 freely.

In `tier(tier, ctx)` the snowflakes' vertex array is bound and their layer texture
is on unit 0; draw that tier's quads with
`gl.drawArrays(gl.TRIANGLES, ctx.tier.first, ctx.tier.count)` and a program made
from `ctx.kit.FLAKE_VERT` (see `features/shadows.js`).

### `ctx`

One object, the same every time, kept up to date. Distances on the surface are in
*spacings*; the vessel is `sim.width` by `sim.height` spacings and wraps round.

| Field | What it is |
|---|---|
| `gl` | The WebGL2 context |
| `kit` | The drawing helpers below |
| `sim` | The vessel (see below) |
| `W`, `H` | The screen, CSS px |
| `dpr`, `fw`, `fh` | Device px per CSS px; the drawing buffer, device px |
| `unit`, `unitPx` | CSS px per spacing; device px per spacing (both change with the zoom) |
| `zoom` | 1 as the page opens; 1 / 2.6 zoomed right out, up to 4 zoomed right in |
| `seconds` | Seconds of running time (stops while paused) |
| `frame` | A counter that goes up each time the static steps (for grain) |
| `paused` | Whether the page is paused |
| `origin` | `[x, y]`: the screen's top-left corner on the surface, spacings. Not wrapped: it can be any size or negative |
| `view` | `[w, h]`: how many spacings the screen shows |
| `camera` | `{ x, y, heading, course, drift(dx, dy) }`: where the camera is (spacings, as `origin` but before snapping to pixels), the way it is heading and has been told to head (radians, 0 = right). In `frame()`, call `drift(dx, dy)` to ask it to move at that many spacings a second; it eases towards the sum of what all features ask |
| `light` | `[0.555, 0.832]`: the way shadows fall on screen (x right, y down). The light comes from the upper left |
| `layers` | The snowflake layers: a `TEXTURE_2D_ARRAY`, layer n = `Chem.LAYERS[n]` (corona, burst, lattice, web, star). a: weathered opacity, rg: surface normal, b: shade |
| `height` | `{ tex, fbo }`: the height of the ground as the screen shows it, screen-sized RGBA8, cleared every frame. Red: levels up from the floor; green: levels down; one level is `kit.LEVEL` (0.1). Add to it with `kit.blend('add')` |
| `tier` | `{ index, first, count }`, during a `tier()` hook |
| `toScreen(x, y, out?)` | Surface to screen (CSS px), by the copy of the vessel nearest the middle of the screen. Returns `[sx, sy]` (pass an array as `out` to avoid making one) |
| `toWorld(sx, sy, out?)` | Screen (CSS px) to surface, wrapped into the vessel |
| `eachCopy(fn)` | Calls `fn(originX, originY)` for each wrapped copy of the vessel on screen: a point `(x, y)` of that copy is at `((x - originX) * unit, (y - originY) * unit)` CSS px. `kit.quads` and `kit.grains` do this for you |

### `ctx.kit`

| Helper | What it does |
|---|---|
| `grains()` | The easy way to draw. Grains of colour in simple shapes, placed on the surface afresh each frame. Returns `{ clear(), add(x, y, half, kind, r, g, b, share, turn = 0), draw(ctx) }`. `x, y`: centre, spacings. `half`: half its width, spacings. `kind`: 0 a soft disc, 1 a ring, 2 + n the outline of snowflake layer n. `r g b`: colour, 0..1. `share`: the share of the shape's pixels that become grains, 0..1. `turn`: radians. Call `kit.blend(...)` before `draw` |
| `quads(frag, dynamic = false)` | Your own shader on quads placed on the surface by the GPU. An instance is `kit.QUAD_FLOATS` (10) floats: centre x, y (spacings); cos and sin of its turn; half its width (spacings); one number (`vKind`); four numbers (`vData`). Returns `{ fill(data, count?), use(), draw(ctx), uniforms, count }`. `fill` takes an array of those floats (or a `Float32Array` and how many quads of it to use). `use()` makes the program current and returns its uniform locations, to set your own. `draw` draws every quad in every wrapped copy on screen, and fills these uniforms if your shader declares them: `uFrame` (uint), `uLayers` (sampler2DArray, bound to `ctx.layers`), `uUnitPx` (float), `uLight` (vec2), `uTime` (float). Pass `dynamic = true` if you refill it every frame |
| `blend(how)` | `'replace'` (grains that cover what is under them), `'multiply'` (darken), `'add'` (sum; for the height buffer), `'mix'` (towards the colour drawn, by its alpha) |
| `program(vert, frag)` | Compile and link; returns `{ prog, uniforms }` with every uniform's location by name |
| `FULLSCREEN`, `fullscreen()` | A vertex shader for a triangle covering the screen, and the call that draws it |
| `GLSL.HEAD` | The first lines of a fragment shader (`#version 300 es` and precisions) |
| `GLSL.QUAD_IN` | Declares what a `quads` fragment shader receives: `vLocal` (vec2, -1..1 across the quad), `vTurn` (vec2), `vKind` (float), `vData` (vec4) |
| `GLSL.PCG` | `uvec3 pcg(uvec3)`: a hash |
| `GLSL.GRAIN` | `float grain(uint salt, uint every)`: 0..1, one value per screen pixel, re-rolled every `every` frames (a power of two). Needs `GLSL.PCG` before it; declares `uniform uint uFrame` |
| `FLAKE_VERT` | The snowflakes' vertex shader, for `tier()` hooks: varyings `vLocal`, `vTurn` (vec2), `vLayer`, `vEdge`, `vGlow`, `vSeed` (float), and `uniform vec2 uLift` (a shift in clip units) |
| `LEVEL`, `FLAKE_SIZE`, `SOFT`, `BLUR` | One level of ground in the height buffer (0.1); a snowflake's sprite width in spacings per unit of `sim.size` (1.08); the softness of a growing edge; the usual blur (texture LOD bias) of an outline |
| `RGB`, `DEEP` | Each layer's ink, and its deepened version the grains start from: `{ corona, burst, lattice, web, star }`, each `[r, g, b]` 0..255 |

The look everything shares: **one screen pixel is one grain**. Nothing is drawn
with smooth alpha. A shape is a share of pixels switched to a colour (`discard`
the rest), re-rolled every few frames so it buzzes. Colours run from the layers'
colours through pastels to white. The static's water is the green of `DEEP.burst`.

### The vessel

Read anything on `sim`; change it only through `Sim`'s functions.

- Size and terrain: `sim.width`, `sim.height`; `sim.fertile(x, y)` (0 open water
  to 1 rock ground); `sim.lie(x, y)` (0..1, the ground's rank: rock is where it
  is above `sim.terrain.water`); `sim.scaleAt(x, y)` (how large everything runs
  there, 1.2 to 2.1); `sim.time` (seconds of reaction).
- Snowflakes: slots `0 .. sim.high - 1`. Slot `i` holds one if `!sim.absent[i]`
  (or is appearing or vanishing if `sim.trans[i]`). `sim.x[i]`, `sim.y[i]`;
  `sim.size[i]` (relative size); `sim.state[i]` (index into `Chem.STATES`, each
  `{ id, name, layers: [names], mask, E }`); `sim.crystal[i]` (0..1);
  `sim.bank[i]` (heat it holds); `sim.turn[i]` (radians); `sim.scale[i]`.
- Heat: `sim.heat`, a `Float32Array` of `sim.gw` by `sim.gh` cells, each
  `Sim.CELL` (0.5) spacings; `Sim.temperature(sim, i)` at snowflake `i`.
- `sim.lastBurst`: `{ x, y, q, dense, at }`, a new object each time a burst lands.
- `Sim.inject(sim, x, y, q, radius)`: pour in `q` of heat (the opening spark is
  `Sim.SPARK` = 90, radius 1.4). `Sim.appear(sim, x, y, state, seconds, true)`:
  a snowflake appears (`state` from `Chem.byId`, e.g. `Chem.byId.star`).
  `Sim.crowd(sim, x, y, radius)`: how many snowflakes within `radius`.
  `Sim.gather(sim, x, y, radius)`: their slots (an array reused by the next call).

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `shapes.js` | The five layers as exact geometry |
| `sheet.html` | The nine figures of the sheet, formalised |
| `chemistry.js` | States, energies, transitions, rates |
| `sim.js` | The vessel: heat, growing, shedding, kindling, crystals, bursts, terrain |
| `world.js` | The list of features: what a feature is, and running, switching and ordering them |
| `render.js` | WebGL2: the static, the snowflakes made of it, the state map, and the kit and ctx features draw with |
| `features/ground.js` | Feature: the relief of the ground (terraces and pits into the height buffer; lit and shaded edges) |
| `features/shadows.js` | Feature: shadows under the snowflakes' layers |
| `features/float.js` | Feature: the camera floats |
| `features/burst-rings.js` | Example feature, off to start with: a ring where each burst lands |
| `main.js` | Start-up, the camera, zoom, input, and the list of features on screen |
| `tools/extract_reels.py` | Cuts the reels and their colour schemes out of a screen recording |
| `layers.js`, `layers/` | The five hand-drawn cut-outs (generated) |
| `tools/extract_layers.py` | Regenerates the layers from the sheet |
| `tests/sim.test.js` | `node --test snowflakes/tests/*.test.js` |
| `history/` | A page that steps through each version made so far, running live. `steps.json` lists them; run `tools/build_history.py` to export the versions from git, then open `history/index.html` |
| `source/Snowflake_1.png` | The original sheet |
| `source/Snowflake_1_formalised.png` | The same sheet, formalised |
