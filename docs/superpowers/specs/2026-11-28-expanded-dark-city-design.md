# Expanded dark city — Design

**Date:** 2026-11-28
**Status:** implemented

## Intent

Carabayork now reads as a competent small-town map, but it is still a 5 × 4 block core wrapped in
three residential bands. The user wants a professional, dense basemap: a standard readable dark
theme, a city that continues past the core on every side, many more buildings of varied size, and
road hierarchy that reads like a map. The 3D masses should stay, but the visual language should be
flat and cartographic rather than a shaded game scene.

## Goals

- **G1 — Standard dark palette.** Replace the very dark, low-contrast palette with the muted dark
  basemap family the earlier 2D map used: charcoal land, blue-grey roads, dark teal water, restrained
  green and brighter landmark accents.
- **G2 — Full city extent.** Expand the block grid to 13 columns × 9 rows around the existing 5 × 4
  landmark core. Every side of the core continues into streets and buildings; the coast remains the
  southern edge.
- **G3 — Density and variety.** Fill non-special blocks with deterministic mixed fabric that varies
  lot layout, footprint and height. Distribute low-rise residential blocks through the wider city
  instead of fencing the core with three bands.
- **G4 — Map-style roads.** Add road classes, casings and intersection markings so the grid reads as
  a street network rather than plain grey strips.
- **G5 — Flat 3D look.** Remove shadow maps and shadow flags. Keep subtle lighting so extruded
  masses still read in 3D, but let colour and outline carry the map.
- **G6 — Preserve the contract.** Keep the 13 named landmarks, DOM labels, hover ring and tooltip,
  deterministic layout, desktop-only shell, static hosting and no external assets.

## Non-goals

- No Mapbox API, tiles, token, runtime fetch or new dependency.
- No new landmark type, renamed landmark, click-to-select, search, legend or text input.
- No mobile/touch work, post-processing, `drei` or external models/textures.
- No traffic, water animation, beach play equipment or other game-like motion.

## Approaches considered

**A. Densify only the existing core — rejected.** Cheap, but the map would still look bounded by the
residential perimeter.

**B. Expand the grid and camera, redistribute zones — chosen.** Keep the 13 landmark coordinates
fixed, add outer blocks around them, widen the camera and ground, and mix residential pockets into
the wider fabric. This gives the requested city-wide extent without losing the hand-authored places.

**C. Procedural city from scratch — rejected.** It would discard the named landmark structure and
make the result less deterministic and harder to verify.

## Design

### Grid and bounds

`GRID` becomes a bounded integer grid centred on the existing landmark blocks:

- `minCol = -4`, `maxCol = 8` (13 columns).
- `minRow = -5`, `maxRow = 3` (9 rows).
- Block pitch stays `108 m × 88 m` (90 × 70 m blocks plus 18 m streets).
- `blockRect(col, row)` keeps its current formula for col/row `0…4/0…3`, so all 13 landmarks stay
  exactly where they are.
- `CITY_BOUNDS` becomes `{ x: 0, z: -220, width: 1422, depth: 810 }`, matching street extents from
  `x = ±711` and `z = -625…185`. The promenade still begins at `z = 185`.

`buildBlocks()` iterates from `minCol/minRow` to `maxCol/maxRow`. `buildRoads()` emits one road for
each grid boundary, including the outer edge, with `from`/`to` spanning the new bounds.

### Road hierarchy

`Road` gains `kind: 'arterial' | 'local'`. Every third boundary is arterial; the rest are local.
All roads keep an 18 m right-of-way so the block geometry and coast alignment remain unchanged.

`City.tsx` renders:

- a dark casing slab for every road;
- a lighter asphalt surface, full width for arterials and 14 m for local streets;
- dashed centre lines on arterials and short lane ticks on local streets;
- pale crossing bars where two arterial roads meet.

All road pieces stay instanced and static.

### Zones

A pure `zoneForBlock(block, city)` helper returns:

- `civic` for landmark blocks;
- `park` for the Central Park and football-field blocks;
- `residential` for a deterministic subset of outer blocks;
- `mixed` for the core's empty blocks and the remaining outer blocks.

The residential predicate uses a fixed arithmetic pattern on `col` and `row`, so pockets appear on
the north, south, east and west sides without forming a perimeter wall.

### Fabric and houses

`buildFabric()` fills `mixed` blocks only. Each block chooses a 2 × 2, 3 × 2 or 3 × 3 lot grid,
reserves one lot as a pocket green, and fills the rest with buildings. Footprints use 70–90% of
each lot. Heights vary by class:

- low: 6–14 m;
- mid: 12–26 m;
- tower: 24–44 m, rare and mostly in outer blocks.

`FabricBuilding` gains a `kind` field so `Fabric.tsx` can render three restrained body tones. Roofs
and rooftop units remain instanced.

`buildHouses()` fills `residential` blocks with four seeded low-rise houses per block. The old
`RESIDENTIAL_BANDS` constant is removed. Houses keep their hip roofs and deterministic rotation, but
now appear as pockets throughout the city.

### Palette

`PALETTE` is lifted to a standard dark basemap family:

- background/fog `#12151b`, top gradient `#171d24`;
- land `#171d22`, roads `#2b3340`, casing `#10151b`;
- sidewalks `#202831`, kerbs `#3b4553`, markings `#8492a3`;
- buildings `#4a5664`, `#39434f` and `#33404d`;
- grass `#18211d`, park `#20302a`, sand `#514a3d`;
- water `#193142` and `#102333`, shoreline `#35536a`.

Landmark accents become closer to the earlier 2D category colours (sky blue, coral, amber, violet,
teal and green). `THEME` and `src/index.css` follow the same background and text tokens.

### Lighting and camera

- Remove `shadows` from `<Canvas>`, all `castShadow`/`receiveShadow` flags and all directional-light
  shadow settings.
- Keep hemisphere plus directional light with softer intensities and no shadow map.
- Move fog to `1200…3000 m` for the larger view.
- Initial camera: target `(0, 0, -180)`, distance `1050`, polar `42°`, fov `45°`.
- Limits: distance `300…2000`, target `x ±900`, `z -700…300`; polar and rotation rules unchanged.

### Verification

Pure tests cover palette, theme, lighting, grid/bounds, roads, zones, fabric, houses, camera and
coast. Render/shadow removal is verified by typecheck/build plus source review; visual composition,
road legibility and hover remain manual WebGL checks when a browser is available.

## Constraints

- Desktop only; page never scrolls.
- Static hosting only; no keys, env vars or server functions.
- Deterministic seed `20261128` everywhere.
- TypeScript strict; no `any` in new code.
- `pnpm typecheck && pnpm test && pnpm build` must pass before completion.
