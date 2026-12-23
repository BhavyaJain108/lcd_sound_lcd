# Snowflakes

Snowflakes, from a hand-drawn sheet, that react with each other. A snowflake is a stack of drawn
layers. Energy makes it grow layers; when it sheds them, the shed layers land nearby
as a new snowflake and most of the energy comes back as heat, which can set the
neighbours off. Energy only ever drains, so small random bursts keep feeding it and
it never repeats or settles.

The view is zoomed far out: a snowflake is a speck a few pixels across, and there are
thousands on screen. A quarter of the surface is rock, large ragged masses packed
solid with snowflakes, with the reaction running through them; the rest is open
green water. The surface is four screens in size and wraps round, and the screen is
a camera floating slowly over it. You jump in with it all already there.

Open `index.html` in a browser. Nothing to install or build.

| Input | What it does |
|---|---|
| Click / tap | Send energy in at that point |
| Arrow keys | Move while held (two at once for diagonals); the float then carries on that way |
| `F` | Hold still / float on |
| `M` or **State map** | Show every state, the energy it stores, and every transition |
| `R` or **Restart** | Start again: a fresh reaction, already under way, somewhere else |
| `Space` | Pause |
| Scroll wheel / pinch | Zoom, about the cursor or the fingers. Right out is where it starts; right in is four times closer |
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
4. The camera floats at two spacings a second (`DRIFT` in `main.js`) on a course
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
the screen over the ones around it. Shadows that overlap multiply (`SHADOW_*` in
`render.js`).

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
`render.js`).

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

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `shapes.js` | The five layers as exact geometry |
| `sheet.html` | The nine figures of the sheet, formalised |
| `chemistry.js` | States, energies, transitions, rates |
| `sim.js` | The vessel: heat, growing, shedding, kindling, crystals, bursts, terrain |
| `render.js` | WebGL2: static and the snowflakes made of it; and the state map |
| `main.js` | Timeline, the floating camera and input |
| `layers.js`, `layers/` | The five hand-drawn cut-outs (generated) |
| `tools/extract_layers.py` | Regenerates the layers from the sheet |
| `tests/sim.test.js` | `node --test snowflakes/tests/*.test.js` |
| `history/` | A page that steps through each version made so far, running live. `steps.json` lists them; run `tools/build_history.py` to export the versions from git, then open `history/index.html` |
| `source/Snowflake_1.png` | The original sheet |
| `source/Snowflake_1_formalised.png` | The same sheet, formalised |
