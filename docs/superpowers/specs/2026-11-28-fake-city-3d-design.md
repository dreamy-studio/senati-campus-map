# Fake coastal city in 3D — Design

**Date:** 2026-11-28
**Status:** approved

## Intent

Replace the real SENATI campus map with a fictional coastal town rendered in Three.js, composed
after `city.jpeg`: a grid of streets with named landmark buildings, a central park with a fountain,
a palm-lined promenade, a beach, and the ocean. There is no data source. Every building, tree,
car and label is authored in this repo.

The visitor keeps the movement they have today — drag to pan, scroll to zoom, right-drag or
Ctrl-drag to rotate and tilt, with the inverted 0.4°/px rotation — and every landmark carries an
always-on outline and label. Hovering a landmark strengthens its outline and shows a name/type
tooltip. The category legend is gone.

The town is called **Carabayork**; the name appears in a small title chip. Rename freely.

## Goals

- **G1 — Fictional town.** A deterministic, hand-authored city model reproducing the image's
  composition: 13 named landmarks, central park, sports field, residential filler, promenade,
  beach and ocean. No OSM, no tiles, no network data.
- **G2 — Recognisable landmarks.** Hospital, Pharmacy, Police Station, School, Public Library,
  Supermarket, Shopping Mall, Cinema, Bus Station, Sports Center, Restaurant, Bakery, Central
  Park. Each has a distinct massing, a type accent colour and a name.
- **G3 — Always-on landmark outline and label.** Every landmark draws a thin outline in its type
  colour and a DOM label at all times. Hover brightens the outline, adds a ground ring and shows
  the tooltip.
- **G4 — Familiar camera.** Left-drag pans, wheel zooms, right-drag or Ctrl-drag rotates opposite
  to the usual direction at 0.4°/px and tilts vertically. Zoom and tilt are clamped; the target
  stays over the town.
- **G5 — One-screen presentation.** The scene fills the viewport, never scrolls, and has no
  legend, no mode switch, no click-to-select and no first-person mode.
- **G6 — Lightweight and static.** All geometry and textures are generated at runtime from code;
  no downloaded models, images or fonts beyond the existing Inter package. Static Vercel hosting.

## Non-goals

- No mobile or touch layout. No coarse-pointer branches.
- No real map data, no Overpass, no basemap, no tiles, no georeferencing.
- No pedestrian simulation, traffic AI, collisions, physics, day/night cycle, weather, audio or
  minimap.
- No click interaction, no selection state, no dialog, no search, no user text input.
- No external 3D assets (`.glb`, `.gltf`) or image textures.
- No post-processing stack (bloom, SSAO, outline pass). Outlines are geometry-based.
- No React Three Fiber `drei`. Only `three` and `@react-three/fiber`.
- No mobile Safari / WebGL1 fallback beyond the existing "WebGL unavailable" error overlay.

## Anti-goals

- A city that looks like random boxes on a plane, or whose layout drifts between reloads.
- Labels that detach from their buildings while orbiting, or that render behind the camera.
- Losing the town when panning or zooming; a camera that can go under the ground.
- A hover state that requires clicking or that highlights more than one landmark.
- Reintroducing MapLibre, GeoJSON, category toggles or the legend panel.
- Frame-rate collapse from per-frame React state or one draw call per prop.

## Constraints

- **Stack:** Vite 6, React 19.3, TypeScript 5.7, Tailwind 4, Zustand 5, Vitest 3, Three.js
  0.187, `@react-three/fiber` 9.8 (React 19 peer). Keep the existing build, test and deploy setup.
- **Units:** 1 unit = 1 metre. `x` east, `z` south, `y` up. The ocean lies to the south (+z).
- **Desktop only.** Root stays `h-dvh overflow-hidden`; the canvas fills it.
- **Static hosting.** No API keys, environment variables or server functions.
- **Determinism.** The layout is a pure function of code; residential variation uses a fixed seed.
- **Palette.** Retire the old category palette; the town palette below is the source of truth.

## Scene layout

### Grid

- Block module `90 × 70 m`; street corridor `18 m` (12 m roadway, 3 m sidewalk each side).
- 5 columns × 4 rows: grid spans `558 × 370 m`, centred on the origin.
  `x ∈ [-279, 279]`, `z ∈ [-185, 185]`.
- Column boundaries: streets at `-279…-261`, `-171…-153`, `-63…-45`, `45…63`, `153…171`,
  `261…279`. Blocks at `-261…-171`, `-153…-63`, `-45…45`, `63…153`, `171…261`.
- Row boundaries: streets at `-185…-167`, `-97…-79`, `-9…9`, `79…97`, `167…185`. Blocks at
  `-167…-97`, `-79…-9`, `9…79`, `97…167`.
- The `-9…9` east–west street is the central avenue; the `167…185` street is the coastal road.

### Landmark placement

| Row | Col 0 | Col 1 | Col 2 | Col 3 | Col 4 |
| --- | --- | --- | --- | --- | --- |
| 0 (north) | School | Public Library | Hospital | Pharmacy | Police Station |
| 1 | Supermarket | residential | Central Park | Restaurant | Bakery |
| 2 | Shopping Mall | Cinema | parking / trees | Sports Center | football field |
| 3 (south) | parking | Bus Station | residential | residential | residential |

- Footprints are rectangles inset 8–15 m from block edges, 30–80 m wide, 24–55 m deep, leaving
  forecourts. Hospital and Mall may use an L-shape (two boxes); everything else is one mass.
- Heights: School 12 m, Library 10 m, Hospital 20 m, Pharmacy 8 m, Police 9 m, Supermarket 11 m,
  Mall 15 m, Cinema 11 m, Sports Center 10 m, Bus Station 7 m, Restaurant 8 m, Bakery 6 m.
- Central Park fills its block: lawn, cross paths, circular fountain (6 m basin), benches,
  jacarandas and palms. The football field fills its block: turf, white markings, two goals.
- Bus Station includes a canopy and two parked buses facing the coastal road.
- Residential Area is a non-interactive district label over the low houses north and east of the
  grid, styled as a dark green sign with white text, as in the image.
- A landmark has `height > 0` and a building mass, or `height = 0` and a ground footprint
  (Central Park). Ground landmarks draw their outline as a closed line at `y = 0.05` around the
  block, float their label at `y = 6`, and are hovered through an invisible footprint plane at
  `y = 0.02` that carries the landmark id. The football field is scenery: no outline, label or
  hover target.

### Coast

- Ground is `y = 0` everywhere inland. The promenade `z 185…205` stays at `y = 0`.
- The beach `z 205…245` slopes linearly from `y = 0` at the promenade edge to `y = -0.8` at the
  waterline, so the shoreline is a smooth ramp, never a step.
- Ocean is a plane at `y = -0.9`, `x ∈ [-800, 800]`, `z ∈ [245, 1600]`, with a shallow/deep
  gradient and an animated foam band between `z 240…250`. The shore ramp hides the plane's north
  edge; fog and the plane's extent hide the rest.
- Beach props: umbrellas, towels and a few beach balls between `z 215…238`, all instanced.

### Beyond the grid

- The inland ground plane spans `x ∈ [-1000, 1000]`, `z ∈ [-1000, 245]` at `y = 0`, grass-coloured,
  so orbiting away from the sea still shows land, not a void. Fog fades it out well before the
  edge.
- Seeded low-rise residential bands, all inside the ground plane:
  north `x ∈ [-340, 340]`, `z ∈ [-320, -185]`; east `x ∈ [279, 380]`, `z ∈ [-185, 167]`;
  west `x ∈ [-380, -279]`, `z ∈ [-185, 167]`.
- Each band has a 6 m service lane along its inner edge and grass between plots. The east band
  stops at the coastal road (`z = 167`) and never reaches the beach. No houses are placed north
  of `z = -320` or beyond `|x| = 380`.

### Traffic

- Deterministic, clock-driven, no interaction between vehicles: no traffic AI.
- Four two-lane loops: two east–west streets (`z = 0` central avenue and `z = 176` coastal road)
  and two north–south streets (`x = 0` and `x = -162`). Cars keep to the right-hand lane.
- 14 cars, fixed speeds `6…10 m/s` and phase offsets, distributed across the loops; positions are
  a pure function of elapsed time, loop length, speed and phase (`carPose`), so a reload always
  reproduces the same traffic.
- The two buses at the Bus Station are static; no bus moves.

## Visual language

- **Palette** (`src/city/palette.ts`):
  sky top `#5aa9e6`, horizon `#d8ecf8`; fog `#d8ecf8`; sun `#fff3da`;
  asphalt `#3c4149`, sidewalk `#cfc9bd`, kerb `#e5e0d5`, road marking `#f4f1e8`;
  wall `#f2ede2`, wall shade `#e2d9c8`, glass `#7fb6d9`, flat roof `#d9d3c6`,
  terracotta `#c26b4d`, grass `#6fae5a`, park lawn `#5aa05a`, sand `#e8d2a6`,
  water shallow `#39b7c4`, water deep `#1f7f9c`, foam `#f3fbfc`.
- **Type accents:** education violet `#9b7ede`, health coral `#ef6f6c`, safety slate `#6b7a8f`,
  shopping amber `#f2b134`, food orange `#f08a3c`, leisure pink `#e56b9f`, transport teal
  `#2ec4b6`, sport lime `#8bc34a`, park green `#5aa05a`, community sky `#5aa9e6`.
- **Sky:** CSS gradient behind a transparent canvas (`#5aa9e6` → `#d8ecf8`), fog matching the
  horizon. No skybox geometry.
- **Light:** hemisphere (sky `#d8ecf8`, ground `#e8d2a6`, 0.6) plus warm directional sun from
  `(220, 380, 160)` with soft shadows (2048 map, orthographic bounds ±420).
- **Buildings:** light cream masses, glass-blue window grids from a shared procedural canvas
  texture, flat roofs with parapets and rooftop units, type-coloured signage band on the street
  facade. Residential: small boxes with terracotta hip roofs.
- **Ground:** flat-shaded asphalt, sidewalks, dashed centre lines, zebra crossings, kerbs.
- **Labels:** dark pill (`#12151b`/90, white text, 12 px semibold) with a 3 px type-coloured left
  bar, floating 2–3 m above the roof. The district label is a green sign. Labels are DOM nodes
  projected each frame; they never block pointer events.

## Camera and interaction

- **Camera state:** `{ target, azimuth, polar, distance }`. Position =
  `target + distance · (sin polar · sin azimuth, cos polar, sin polar · cos azimuth)`.
  Initial `target (0, 0, 0)`, `azimuth 0` (looking north from the sea), `polar 42°`,
  `distance 600`; `fov 45`, `near 1`, `far 3000`.
- **Clamps:** `distance 140…900`; `polar 8°…60°`; `target.x ∈ [-320, 320]`,
  `target.z ∈ [-260, 320]`, `target.y = 0`.
- **Left drag:** pan on the ground plane, speed `2·distance·tan(fov/2)/viewportHeight` metres per
  pixel; drag moves the town with the cursor. Target clamps after each move.
- **Right drag or Ctrl + left drag:** azimuth `-0.4°/px` horizontally (opposite to the usual
  direction), polar `+0.5°/px` vertically (drag down tilts toward the horizon), clamped. Native
  drag on other buttons is suppressed; the context menu is prevented while dragging.
- **Wheel:** `distance *= exp(deltaY · 0.001)`, clamped; no page scroll.
- **Damping:** light (≈0.12 per frame) so rotation and pan feel smooth without lag.
- **Hover:** pointer raycast against landmark meshes only, at most once per frame. Hover sets
  `hoveredId`; outline opacity goes 0.55 → 1, a type-coloured ring appears at the footprint on
  the ground, the label chip highlights, and the tooltip appears top-centre. Cursor becomes
  `pointer`. Leaving clears all of it.
- **Tooltip:** same placement and styling as today — fixed top-centre, dark translucent panel,
  name on top, type underneath in the type colour. No click.
- **Label decluttering:** labels are placed in a fixed priority order (landmarks first, park and
  field last; district label lowest). Each frame, a label whose screen rectangle overlaps a
  higher-priority label is first nudged up in 24 px steps (at most two), then faded to
  `opacity: 0` if it still collides. The DOM node always stays mounted and readable, so every
  landmark name remains present as text; only its paint is suppressed at far zoom. A pure
  `declutter(rects)` helper owns the rule and is unit-tested.

## Architecture

| Path | Responsibility |
| --- | --- |
| `src/city/types.ts` | `Vec2`, `Landmark`, `Block`, `Road`, `Prop`, `CityModel` types. |
| `src/city/palette.ts` | Palette, type accents, type labels. |
| `src/city/layout.ts` | Pure grid, block, landmark and prop layout; `buildCity(): CityModel`. |
| `src/city/residential.ts` | Seeded low-rise filler generator. |
| `src/city/traffic.ts` | Lane loops, car speeds/phases, pure `carPose(t)`. |
| `src/scene/CityCanvas.tsx` | WebGL check, `<Canvas>`, lights, fog, ready/error status. |
| `src/scene/City.tsx` | Ground, roads, markings, blocks, park, field. |
| `src/scene/Landmarks.tsx` | Landmark masses, signage, always-on outlines, hover raycast. |
| `src/scene/Residential.tsx` | Instanced houses and roofs. |
| `src/scene/Coast.tsx` | Promenade, beach, umbrellas, water plane, foam. |
| `src/scene/Props.tsx` | Instanced palms, trees, cars, lamps, benches, buses. |
| `src/scene/Labels.tsx` | DOM label layer, per-frame projection. |
| `src/scene/labelLayout.ts` | Pure priority + collision decluttering for labels. |
| `src/scene/CameraRig.tsx` | Pointer/wheel handlers, damping, camera writes. |
| `src/scene/camera.ts` | Pure orbit math: rotate, pan, zoom, clamp. |
| `src/scene/projection.ts` | Pure world→screen projection with visibility test. |
| `src/scene/textures.ts` | Procedural facade canvas texture. |
| `src/ui/Tooltip.tsx` | Hover tooltip (replaces `PlacePanel`). |
| `src/ui/TitleChip.tsx` | "Carabayork" title chip, top-left. |
| `src/ui/LoadingOverlay.tsx` | Loading state. |
| `src/ui/ErrorOverlay.tsx` | WebGL/renderer failure with retry. |
| `src/store.ts` | `sceneStatus`, `sceneError`, `hoveredId`. |

Deleted: `src/map/`, `src/camera/`, `src/places/`, `src/data/`, `src/categories.ts`,
`src/geojson.d.ts`, `src/ui/LegendPanel.tsx`, `src/ui/PlacePanel.tsx`, `scripts/`, old tests,
`PLAN.md`, and the old SENATI specs (they remain in git history). `AGENTS.md` and `README.md` are
rewritten for the new project.

## Performance

- Instanced meshes for palms, street trees, jacarandas, houses, roofs, cars, umbrellas, towels,
  lamps and benches.
- Merged geometries for road surfaces, sidewalks, markings and crossings.
- One shared facade texture and one water shader; no per-frame material creation.
- Shadows only from landmarks, trees, houses and cars onto the ground; shadow map 2048.
- DPR capped at 2; target 60 fps at 1440×900 on integrated graphics.
- No React state writes per frame: hover writes only on change; label transforms and car matrices
  are mutated directly in the render loop.

## Tests

Pure logic runs in jsdom; WebGL rendering is verified by hand.

- `layout.test.ts`: 13 unique landmarks with expected names/types; every footprint inside its
  block and inside city bounds; no footprint overlaps; park, field, promenade, beach and ocean
  present; roads span the grid; district label anchored outside the grid; the ground landmark
  (Central Park) has `height = 0` and an outline descriptor, and all 13 have one.
- `residential.test.ts`: same seed → identical houses; all houses inside their bands; no
  overlaps; counts within expected range.
- `traffic.test.ts`: `carPose` is deterministic, wraps at loop length, keeps to the right lane,
  and every car's speed is inside `6…10 m/s`; the two buses are static.
- `labelLayout.test.ts`: declutter keeps priority, removes overlaps, nudges at most twice, fades
  instead of dropping, and returns every label (paint may be hidden, the node is retained).
- `camera.test.ts`: rotation delta sign and 0.4°/px magnitude; polar and distance clamps; pan
  clamps at all four bounds; wheel zoom monotonic and clamped; azimuth wraps.
- `projection.test.ts`: centre anchor maps to screen centre; behind-camera anchors report
  hidden; off-screen anchors report hidden; scale halves when distance doubles.
- `store.test.ts`: hover set/clear, status transitions, error message retention.
- `Tooltip.test.tsx`: hidden with no hover; name above type; type colour applied.
- `App.test.tsx`: shell, title chip, loading/error overlay; with WebGL unavailable the error
  overlay shows and the canvas is not mounted.
- `a11y.test.tsx`: every landmark name is present as text in the label layer; tooltip is
  `aria-live="polite"`; the canvas has an accessible name; no interactive element requires a
  pointer only.

## Manual checks

At 1280×800, 1440×900 and 1920×1080:

1. The initial view matches the image's composition: ocean and beach at the bottom, promenade,
   bus station on the coastal road, park in the centre, landmarks legible.
2. Left-drag pans, wheel zooms to both clamps, right-drag and Ctrl-drag rotate opposite at the
   current feel, vertical drag tilts and stops at the horizon limit.
3. Every landmark shows its outline and label; labels stay pinned while orbiting and disappear
   behind the camera; hover brightens one outline, shows the ring and the tooltip.
4. Labels do not overlap badly at the initial angle or at maximum zoom-out; no label is clipped
   by the viewport.
5. Cars move, water animates, shadows land on the ground; 60 fps and no console errors.
6. Resizing keeps the aspect ratio correct and the town framed; the page never scrolls.

## Approaches considered

1. **Hand-authored city data + React Three Fiber (chosen).** A typed layout module drives R3F
   meshes; custom camera and labels; procedural textures. Deterministic, editable as data,
   testable, keeps the repo's module style.
2. **Raw Three.js with an imperative `CityScene` class.** Fewer dependencies, total control, but
   label projection, hover, resize, disposal and the render loop are hand-rolled and slower to
   iterate. Fallback only if R3F causes trouble.
3. **Blender-authored glTF.** Highest fidelity, but uneditable layout, named-node plumbing for
   hover, an external authoring step and a large asset. Rejected.
4. **Seeded procedural town.** Rejected: cannot reproduce the image's specific named landmarks.

## Decisions (builder's calls recorded here)

- **No `drei`.** `three` + `@react-three/fiber` only. Labels are a custom DOM projection layer
  and the camera is custom, because OrbitControls cannot express the inverted 0.4°/px rotation
  with left-drag panning without fighting its internals.
- **Custom camera math** lives in `scene/camera.ts` and is unit-tested; the rig only translates
  pointer/wheel events into it.
- **Labels are DOM**, not 3D text: crisper, accessible, Tailwind-styled, and testable in jsdom.
- **Outlines are `EdgesGeometry` line segments** on each landmark mass, not a post-process.
- **Town name:** Carabayork. Title chip is small, top-left, and non-interactive.
- **The old fixed category palette is retired.** The town palette above replaces it; landmark
  types are a small closed table used only for accents and tooltip text, not a legend.
- **Residential filler is seeded**, not random: `mulberry32(seed)` with seed `20261128`.
- **Traffic is deterministic and clock-driven**, not simulated: fixed loops, speeds and phases;
  `carPose` is pure. The station buses never move.
- **Labels never leave the DOM.** Collisions are resolved by nudging, then opacity only, so
  every landmark name stays readable to assistive tech at any zoom.
- **The land continues on all four sides**: seeded bands north, east and west, grass out to
  `±1000 m`, with the east band stopping at the coastal road. No bare plane when orbiting.
- **The shoreline is a ramp**, not a step: promenade `y = 0`, beach down to `y = -0.8`, ocean at
  `y = -0.9`, foam band `z 240…250`.
- **Park is a ground landmark**: `height = 0`, block-level outline, label at `y = 6`, hover
  through an invisible footprint plane. The football field is scenery with no outline or label.
- **The tooltip and label layers share the store's `hoveredId`.** No new event bus.
- **Old docs are deleted from the working tree**, not archived in place; git history keeps them.
- **`package.json` name** becomes `carabayork`; the repository folder may keep its current name.

## What is left to the builder

- Exact massing of each landmark (setbacks, rooftop units, awnings, canopy), prop density and
  placement jitter, water/foam shader details, and the final light/shadow tuning.
- The precise pan/rotation sign conventions: implement the documented magnitudes, then verify
  the direction by hand against today's feel and adjust signs in one place (`camera.ts`).
- Choosing how many residential houses and cars fit the performance budget.
- Rewriting `AGENTS.md`, `README.md`, `index.html` metadata and `theme.ts` for the new product.
- Removing old dependencies (`maplibre-gl`, `@maplibre/maplibre-gl-style-spec`, `osmtogeojson`,
  `@mapbox/polylabel`) and adding `three`, `@react-three/fiber`, `@types/three`.
- All tests listed above, plus `pnpm typecheck && pnpm test && pnpm build` and the manual checks.
