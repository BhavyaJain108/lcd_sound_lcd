# Snowflakes

A grid of hand-drawn snowflakes that react with each other. Every square holds one
particle; a particle is a stack of drawn layers; energy moving between squares makes
particles gain or shed layers. One spark in the centre of the screen sets off a chain
reaction.

Open `index.html` in a browser. Nothing to install or build.

| Input | What it does |
|---|---|
| Click / tap | Send energy in at that point |
| `M` or **State map** | Show every state, its rest energy, and every transition |
| `R` or **Restart** | Empty the vessel and let new low states appear |
| `Space` | Pause |
| `L` | Toggle the automatic emptying between reactions |
| `+` / `-` | More, smaller squares / fewer, larger squares |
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

A state is a stack of layers. The green pair (burst + lattice) and the purple pair
(web + star) only ever travel together once formed, which gives eleven states. The
five single layers are the low states.

| State | Layers | Rest energy E |
|---|---|---|
| Burst | burst | 9.0 |
| Lattice | lattice | 9.0 |
| Corona | corona | 8.0 |
| Web | web | 10.0 |
| Star | star | 10.0 |
| Evergreen | burst + lattice | 5.5 |
| Amethyst | web + star | 6.0 |
| Meadow | corona + burst + lattice | 3.0 |
| Orchid | burst + lattice + web + star | 2.5 |
| Dusk | corona + web + star | 3.5 |
| Snowflake | corona + burst + lattice + web + star | 0.0 |

## The chemistry

The model is crystallisation of a supercooled liquid rather than fission: the low
states are metastable, each step towards the full snowflake releases latent heat, and
that heat pushes the neighbours over their own barriers.

- **Rest energy E** is the potential energy locked in a state, in arbitrary units
  (q). Low states sit high. The full snowflake is the ground state at 0.
- **Activation energy Ea** is the hill between two neighbouring states on the map.
- A **positive transition** adds layers, growing from the centre outwards, and gives
  off `E(before) - E(after)` into its square while the layers grow.
- A **negative transition** removes layers from the outside in. It must first find
  that same energy in its square, and its barrier is `Ea + energy given off`, so it
  only happens where it is hot.
- **Heat** is the free energy in a square. It spreads to the four neighbouring
  squares and slowly leaks away. Temperature is `heat / HEAT_CAPACITY`.
- A resting particle tries each of its transitions at the Arrhenius rate
  `ATTEMPT_HZ * exp(-barrier / temperature)`. A cold vessel never reacts on its own.
- One layer takes 0.75 s to come in or go out, so the shortest route from any single
  layer to the full snowflake (four layers) takes exactly 3 s. Real routes take
  longer because each step waits for its square to be warm enough.

| Positive transition | Layers in | Ea | Gives off | Reverse barrier | Seconds |
|---|---|---|---|---|---|
| Burst → Evergreen | lattice | 1.0 | 3.5 | 4.5 | 0.75 |
| Lattice → Evergreen | burst | 1.2 | 3.5 | 4.7 | 0.75 |
| Web → Amethyst | star | 1.1 | 4.0 | 5.1 | 0.75 |
| Star → Amethyst | web | 1.4 | 4.0 | 5.4 | 0.75 |
| Corona → Meadow | burst + lattice | 1.5 | 5.0 | 6.5 | 1.50 |
| Corona → Dusk | web + star | 1.8 | 4.5 | 6.3 | 1.50 |
| Evergreen → Meadow | corona | 1.2 | 2.5 | 3.7 | 0.75 |
| Evergreen → Orchid | web + star | 1.6 | 3.0 | 4.6 | 1.50 |
| Amethyst → Orchid | burst + lattice | 1.5 | 3.5 | 5.0 | 1.50 |
| Amethyst → Dusk | corona | 1.3 | 2.5 | 3.8 | 0.75 |
| Meadow → Snowflake | web + star | 1.4 | 3.0 | 4.4 | 1.50 |
| Orchid → Snowflake | corona | 1.0 | 2.5 | 3.5 | 0.75 |
| Dusk → Snowflake | burst + lattice | 1.3 | 3.5 | 4.8 | 1.50 |

Both tables are printed from the code by `node chemistry.js`. Change the numbers in
`chemistry.js` and paste the output back here.

Named series of progression:

- **Evergreen**: Burst → Evergreen → Meadow → Snowflake
- **Amethyst**: Star → Amethyst → Dusk → Snowflake
- **Corona**: Corona → Meadow → Snowflake
- **Twin**: Lattice → Evergreen → Orchid → Snowflake
- **Nightfall**: Web → Amethyst → Orchid → Snowflake

Which branch a particle takes is decided by the rates, so lower hills win more often
and hotter squares take the high roads too.

## What you see

1. The whole screen is one colour of static: an empty vessel.
2. Over about five seconds a random low state appears in every square, growing from
   its centre, and its colour spreads into the static around it.
3. A spark of 40 q lands in the centre.
4. The front spreads outwards. Behind it the vessel is hot, so particles flicker
   between neighbouring states for a while before settling as it cools.
5. Everything ends as the full snowflake. After seven still seconds an outside pump
   strips every particle away, edge of the screen first, the static returns to one
   colour, and the cycle repeats. Appearing and pumping are the two steps outside
   the chemistry: they move no heat and are not on the state map.

The static is the voter-model churn from the `interplanetary` repo, covering the
whole screen: each frame a pixel may copy a random pixel nearby. Each square also
re-seeds a few pixels in the colours of its current layers, brighter the hotter it
is. Which square a pixel listens to is smeared, so the squares have no visible
edges. Layers come and go through a soft edge that travels outwards or inwards; no
outline is drawn. The metal is baked from the drawings when the page loads: opacity
becomes a height map for bevelled edges, plus the turning highlight of
circular-brushed metal.

## Files

| File | Purpose |
|---|---|
| `index.html` | The page |
| `chemistry.js` | States, energies, transitions, rates |
| `sim.js` | The grid: appearing, heat flow, kinetics, spark, pump |
| `render.js` | Static field, metal, state map |
| `main.js` | Timeline and input |
| `layers.js`, `layers/` | The five cut-out layers (generated) |
| `tools/extract_layers.py` | Regenerates the layers from the sheet |
| `tests/sim.test.js` | `node --test snowflakes/tests/*.test.js` |
| `source/Snowflake_1.png` | The original sheet |
