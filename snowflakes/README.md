# Snowflakes

Snowflakes, from a hand-drawn sheet, that react with each other. A snowflake is a stack of drawn
layers. Energy makes it grow layers; when it sheds them, the shed layers land nearby
as a new snowflake and most of the energy comes back as heat, which can set the
neighbours off. Energy only ever drains, so small random bursts keep feeding it and
it never repeats or settles.

Open `index.html` in a browser. Nothing to install or build.

| Input | What it does |
|---|---|
| Click / tap | Send energy in at that point |
| `M` or **State map** | Show every state, the energy it stores, and every transition |
| `R` or **Restart** | Empty the vessel and start again |
| `Space` | Pause |
| `+` / `-` | Smaller, more numerous snowflakes / larger, fewer ones |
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
- **Bursts.** A burst picks among fourteen random spots, weighted by the cube of
  how many snowflakes are within 0.9 spacings (counting no more than three), and is
  up to three times stronger on a crowd. So energy lands on structures rather than
  open ground, and a small structure draws it as readily as a large one.
- **Portions, not the whole screen.** Fast leak, clustered bursts, spent potential
  and crystals that starve keep the reaction to separate structures. In 15-minute
  runs there were three to eight at a time, the largest between about 25 and 150
  snowflakes depending on the run, with roughly 40% of the vessel within reach of a
  snowflake and never more than 54%.
- **Hardening.** A snowflake at rest sets harder the more solid it is: fully in a
  crystal, or holding many layers, it takes about 30 s. The harder set, the less
  it reacts. Fully set it is rock: for 15 to 45 s it does not grow, shed,
  evaporate or kindle, and its grain stops buzzing. Then it crumbles back to an
  ordinary snowflake and is slow to set again. About a fifth are rock at a time.
- **Size.** A snowflake's size is its own scale times `0.4 + 0.15` per layer. Most
  scales are near 0.7 to 1; about one in ten is over 2, and the largest are 2.6.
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

1. The whole screen is green static: the colour of the Burst, the low state every
   run starts from (`ORIGIN` in `sim.js`).
2. Over about five seconds small snowflakes of that one state appear at scattered
   spots, each at its own size and angle. There is no grid and they may overlap.
   Once placed, a snowflake does not move.
3. A spark of 90 q lands in the centre. From then on bursts of 4 to 48 q keep
   landing, mostly on whatever structures already exist.
4. The opening scatter thins out: snowflakes that get no energy evaporate. Where
   two sit close they kindle a third, then more, into small tightly packed
   structures that crystallise and pulse. Each spreads more slowly as it grows;
   structures starve and break up, and new ones begin elsewhere. All eleven states
   turn up and the mix keeps shifting.

Everything is drawn in WebGL2.

The static is the voter-model churn from the `interplanetary` repo, run on the GPU
so every screen pixel is its own grain: each frame a pixel may copy a random pixel
nearby, or be re-seeded from the nearest snowflake's layers (the starting colour on
empty ground). Seeds run from a deepened version of the layer's colour through
lighter pastels to white, never darker, and paler where the heat is, so energy can
be seen moving.

The snowflakes are the static's own grain, lifted out of the haze (the brief's
metallic finish was dropped in favour of this). Their grains come from the same
range as the background's: the colour, pastels, white. What changes across a
snowflake is only how many grains are there and how solid they are. Along the centre
of a stroke, furthest from any edge, every pixel is a grain and every grain is the
solid colour; towards the edge they thin out and pale until they are the background
again. Before a drawing is used it is also weathered (blurred, eaten into by noise,
a thin scatter of specks around it), and each snowflake breaks that into its own
triangular facets. A snowflake tints only the ground directly under its centre, so
there is no pool of its colour around it.

The light is not laid over the picture. Each layer's opacity is treated as a height
map, and a slope that faces the light catches a faint glint; flat ground and the
bare static catch nothing. The light comes through rippling water (six slow plane
waves tilt its direction from place to place), so the glints wander rather than
sweep. Layers come and go through a soft edge that travels outwards or inwards.
Crystals are not outlined; they show only as the static around them pulsing paler.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `shapes.js` | The five layers as exact geometry |
| `sheet.html` | The nine figures of the sheet, formalised |
| `chemistry.js` | States, energies, transitions, rates |
| `sim.js` | The vessel: heat, growing, shedding, kindling, crystals, bursts |
| `render.js` | WebGL2: static and the snowflakes made of it; and the state map |
| `main.js` | Timeline and input |
| `layers.js`, `layers/` | The five hand-drawn cut-outs (generated) |
| `tools/extract_layers.py` | Regenerates the layers from the sheet |
| `tests/sim.test.js` | `node --test snowflakes/tests/*.test.js` |
| `history/` | A page that steps through each version made so far, running live. `steps.json` lists them; run `tools/build_history.py` to export the versions from git, then open `history/index.html` |
| `source/Snowflake_1.png` | The original sheet |
| `source/Snowflake_1_formalised.png` | The same sheet, formalised |
