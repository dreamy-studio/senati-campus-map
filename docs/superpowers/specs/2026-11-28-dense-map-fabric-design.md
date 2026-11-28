# Dense map fabric — Design

**Date:** 2026-11-28
**Status:** approved

## Intent

Carabayork still reads as a sparse game scene rather than a professional map. The grid has only
13 landmarks, six blocks are empty, and the remaining space is mostly roads, scattered houses and
props. Moving cars, beach umbrellas and an animated ocean shader make it feel playful rather than
credible.

This refresh turns the town into a dense, static map-style city. It fills the six empty blocks with
deterministic building fabric, adds small green pockets and street trees, removes vehicles and beach
play props, and replaces the animated ocean with a flat, map-like coast. The 13 landmarks, labels,
hover behaviour, camera maths and interaction model stay unchanged.

## Goals

- **G1 — Dense built fabric.** Every block that is not the park or the football field contains a
  building: landmarks in their own blocks, fabric in the six empty blocks.
- **G2 — Map-like hierarchy.** Landmarks remain the named, outlined places. Generic buildings are
  shorter, flatter and more repetitive, so the map reads as a city rather than a collection of
  isolated monuments.
- **G3 — Green structure.** Pocket greens, grass patches and street trees sit inside and around
  blocks without becoming large empty lawns.
- **G4 — Static coast.** The beach and sea are flat fills with distinct tones. A thin shoreline line
  separates them. There is no wave animation, foam shader or reduced-motion branch.
- **G5 — No game elements.** Remove moving cars, parked buses, beach umbrellas, towels and balls.
  The scene is static apart from camera interaction.
- **G6 — Preserve the map contract.** The 13 landmarks, labels, hover ring, tooltip, camera limits,
  desktop-only layout, deterministic layout and static hosting rules are unchanged.

## Non-goals

- No Mapbox API, tiles, token or runtime network request.
- No new dependencies, external models, image textures, post-processing or `drei`.
- No new landmark types or renamed landmarks.
- No mobile or touch layout.
- No click-to-select, search, legend or user text input.

## Anti-goals

- A map that still has empty grey blocks.
- Generic buildings that overpower or hide the named landmarks.
- Traffic or water motion that makes the page feel like a game.
- Random layout that changes on reload.

## Constraints

- Desktop only; the page never scrolls.
- Static hosting only; no API keys or environment variables.
- Every mesh and colour is authored in code.
- Deterministic output: fabric uses `mulberry32` with seed `20261128`.
- TypeScript strict; no `any` in new code.
- `pnpm typecheck && pnpm test && pnpm build` must pass before completion.

## Approaches considered

**A. Dense block fabric — chosen.** Fill blocks with a seeded grid of small and mid-rise buildings,
reserve some lots for pocket greens, and add infill around smaller landmarks. This directly fixes
the empty map, keeps the 13 landmarks legible and stays within the existing hand-authored scene.

**B. Continuous perimeter blocks.** Buildings form street walls around courtyards. This is denser
and more European, but hides landmarks, complicates the block grid and feels less like a map.

**C. Land-use basemap.** Large flat land-use polygons with simple extruded buildings. This is the
cleanest Mapbox-like look, but adds less 3D structure than the user asked for.

A was chosen because it adds the most visible density without changing the town's structure or the
existing interaction model.

## Design

### Fabric data

Create `src/city/fabric.ts` with:

```ts
export interface FabricBuilding {
  x: number
  z: number
  width: number
  depth: number
  height: number
}

export interface GreenPatch {
  x: number
  z: number
  width: number
  depth: number
}

export interface Fabric {
  buildings: FabricBuilding[]
  greens: GreenPatch[]
}

export function buildFabric(seed?: number): Fabric
```

`buildFabric` is pure and deterministic. It uses the shared `mulberry32` helper from
`src/city/random.ts`, which `residential.ts` also consumes.

### Lot algorithm

For each city block:

- Skip any block that contains a landmark, the Central Park block and the football-field block.
- Inset the remaining empty block by `6 m` to leave a sidewalk edge.
- Divide the interior into a `3 × 2` grid of lots with a `3 m` gap between lots.
- Reserve the top-centre lot as a pocket green.
- Turn the other five lots into buildings.
- A building occupies `72–86%` of its lot in each axis and is `6–14 m` tall. It is axis-aligned.
- Every building and green stays inside its block.

This fills each of the six empty blocks with five buildings and one green, without touching the
landmark blocks or the field.

### Scene rendering

- Add `src/scene/Fabric.tsx` with instanced bodies (`PALETTE.wall`), flat roof caps
  (`PALETTE.flatRoof`) and rooftop units (`PALETTE.wallShade`) for buildings at least `10 m` tall.
- Render green patches in `City.tsx` as flat slabs at `y = 0.13` using `PALETTE.parkLawn`.
- Extend `buildTrees()` with two street trees per green patch.
- Add `<Fabric />` to `CityCanvas` after `<City />`.

No per-frame work is added. All matrices are written once in `useLayoutEffect`.

### Remove game elements

- Delete `src/city/traffic.ts` and its test.
- Remove `Traffic`, `Buses`, the car geometry and all traffic imports from `Props.tsx`.
- Remove beach umbrellas, towels and balls from `src/city/props.ts`, `Props.tsx` and tests.
- Remove `src/scene/useReducedMotion.ts` and its test once no scene code consumes it. The CSS
  `prefers-reduced-motion` rule stays for UI transitions.

### Static coast

- Keep the promenade, railing and subtle sand ramp.
- Replace the ocean shader with one flat `PlaneGeometry` using `PALETTE.waterDeep`.
- Add a `1.2 m` flat shoreline strip at the waterline using `PALETTE.foam`.
- Remove `foamMinZ` and `foamMaxZ` from the `Coast` type and `buildCity()`.
- Remove the ocean animation, shader uniforms and reduced-motion branch.

### Documentation

Update `AGENTS.md`, `README.md` and the original fake-city spec to describe the dense fabric, static
coast and removed traffic. Add a status line to the original plan pointing to this design.

## Verification

- Unit tests cover fabric determinism, block coverage, bounds, non-overlap with landmarks and
  other buildings, and green placement.
- Props tests cover trees in pocket greens and the removed beach props.
- Layout tests reflect the reduced coast data.
- Full gate: `pnpm typecheck && pnpm test && pnpm build`.
- Manual WebGL checks remain pending unless a real WebGL browser is available: dense composition,
  landmark legibility, flat coast tones, no moving objects, unchanged camera and hover.
