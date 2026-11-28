# Dense Map Fabric Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fill Carabayork's empty blocks with deterministic building fabric, add pocket greens and trees, remove vehicles and beach props, and make the coast flat and static.

**Architecture:** A pure `src/city/fabric.ts` model fills the six empty blocks with a seeded `3 × 2` lot grid. `Fabric.tsx` renders instanced building bodies, roofs and rooftop units; `City.tsx` renders the green patches. Traffic and beach props are removed, and `Coast.tsx` becomes a static flat sea with a shoreline strip.

**Tech Stack:** Vite 6, React 19, TypeScript 5.7, Three.js 0.187, `@react-three/fiber` 9.8, Vitest 3.

**Spec:** `docs/superpowers/specs/2026-11-28-dense-map-fabric-design.md`

## Global Constraints

- Desktop only. Root is `h-dvh overflow-hidden`; the page never scrolls.
- Static hosting only. No API keys, environment variables or server functions.
- No external assets, Mapbox tiles, models, textures or runtime network calls.
- Deterministic layout. Fabric uses `mulberry32` with seed `20261128`.
- No new dependencies, post-processing or `drei`.
- TypeScript strict. No `any` in new code.
- Keep the 13 landmarks, labels, hover, camera maths and interaction model unchanged.
- `pnpm typecheck && pnpm test && pnpm build` must pass before completion.

## Review Focus

1. **Fabric overlap** — a building must never overlap a landmark, the park, the field or another building.
2. **Empty block** — each of the six empty blocks must end with five buildings and one green.
3. **Determinism** — the same seed must produce the same fabric on every reload.
4. **Dead game code** — removing traffic and beach props must not leave unused imports or broken exports.
5. **Static coast** — no shader, animation or reduced-motion branch may remain in the coast path; verify by reading `Coast.tsx` and with a manual WebGL check when available.

---

### Task 1: Fabric data model

**Files:**
- Create: `src/city/random.ts`
- Create: `src/city/fabric.ts`
- Create: `src/city/fabric.test.ts`
- Modify: `src/city/residential.ts`

**Interfaces:**
- Produces: `mulberry32(seed: number): () => number`.
- Produces: `FabricBuilding`, `GreenPatch`, `Fabric`, `buildFabric(seed?: number): Fabric`.
- `buildFabric()` fills every block with no landmark, no park and no field.

- [x] **Step 1: Write the failing fabric test**

Create `src/city/fabric.test.ts` with:

```ts
import { buildFabric } from './fabric'
import { blockRect, buildCity } from './layout'

const EMPTY_BLOCKS = [
  { col: 1, row: 1 },
  { col: 2, row: 2 },
  { col: 0, row: 3 },
  { col: 2, row: 3 },
  { col: 3, row: 3 },
  { col: 4, row: 3 },
] as const

it('is deterministic for a seed', () => {
  expect(buildFabric(20261128)).toEqual(buildFabric(20261128))
  expect(buildFabric(1)).not.toEqual(buildFabric(2))
})

it('fills each empty block with five buildings and one green', () => {
  const fabric = buildFabric()
  expect(fabric.buildings).toHaveLength(30)
  expect(fabric.greens).toHaveLength(6)

  for (const { col, row } of EMPTY_BLOCKS) {
    const block = blockRect(col, row)
    const inside = (item: { x: number; z: number }) =>
      Math.abs(item.x - block.x) < block.width / 2 &&
      Math.abs(item.z - block.z) < block.depth / 2
    expect(fabric.buildings.filter(inside)).toHaveLength(5)
    expect(fabric.greens.filter(inside)).toHaveLength(1)
  }
})

it('keeps fabric inside blocks and clear of landmarks', () => {
  const city = buildCity()
  const fabric = buildFabric()

  for (const building of fabric.buildings) {
    expect(building.width).toBeGreaterThan(0)
    expect(building.depth).toBeGreaterThan(0)
    expect(building.height).toBeGreaterThanOrEqual(6)
    expect(building.height).toBeLessThanOrEqual(14)

    expect(city.blocks.some(({ rect }) =>
      building.x - building.width / 2 >= rect.x - rect.width / 2 &&
      building.x + building.width / 2 <= rect.x + rect.width / 2 &&
      building.z - building.depth / 2 >= rect.z - rect.depth / 2 &&
      building.z + building.depth / 2 <= rect.z + rect.depth / 2,
    )).toBe(true)

    for (const landmark of city.landmarks) {
      const f = landmark.footprint
      const overlapX = Math.abs(building.x - f.x) < (building.width + f.width) / 2
      const overlapZ = Math.abs(building.z - f.z) < (building.depth + f.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})

it('never overlaps two fabric buildings', () => {
  const buildings = buildFabric().buildings
  for (let i = 0; i < buildings.length; i += 1) {
    for (let j = i + 1; j < buildings.length; j += 1) {
      const a = buildings[i]
      const b = buildings[j]
      const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) / 2
      const overlapZ = Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})

it('keeps every green inside a block and clear of buildings', () => {
  const city = buildCity()
  const { buildings, greens } = buildFabric()

  for (const green of greens) {
    expect(city.blocks.some(({ rect }) =>
      green.x - green.width / 2 >= rect.x - rect.width / 2 &&
      green.x + green.width / 2 <= rect.x + rect.width / 2 &&
      green.z - green.depth / 2 >= rect.z - rect.depth / 2 &&
      green.z + green.depth / 2 <= rect.z + rect.depth / 2,
    )).toBe(true)

    for (const building of buildings) {
      const overlapX = Math.abs(green.x - building.x) < (green.width + building.width) / 2
      const overlapZ = Math.abs(green.z - building.z) < (green.depth + building.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})
```

- [x] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run src/city/fabric.test.ts`
Expected: FAIL — cannot resolve `./fabric`.

- [x] **Step 3: Implement the shared random helper and fabric model**

Move the existing `mulberry32` body from `src/city/residential.ts` into `src/city/random.ts` as:

```ts
export function mulberry32(seed: number): () => number
```

Import it in `residential.ts` and remove the local copy.

Create `src/city/fabric.ts` with the interfaces from the spec and:

```ts
export function buildFabric(seed: number = 20261128): Fabric
```

Use `buildCity()` and `blockRect` to identify blocks. Skip any block whose `col`/`row` matches a landmark block, plus `city.park` and `city.field`. For each remaining block, inset by `6`, split into `3` columns and `2` rows with a `3` gap, reserve the top-centre lot as a green, and place one building in each other lot. Use the shared random for width/depth (`72–86%` of the lot) and height (`6–14`).

- [x] **Step 4: Run the test to verify it passes**

Run: `pnpm exec vitest run src/city/fabric.test.ts src/city/residential.test.ts`
Expected: PASS.

- [x] **Step 5: Commit**

```bash
git add src/city/random.ts src/city/fabric.ts src/city/fabric.test.ts src/city/residential.ts
git commit -m "feat: add dense city fabric data"
```

---

### Task 2: Render fabric, greens and pocket trees

**Files:**
- Create: `src/scene/Fabric.tsx`
- Modify: `src/scene/City.tsx`
- Modify: `src/scene/CityCanvas.tsx`
- Modify: `src/city/props.ts`
- Modify: `src/city/props.test.ts`

**Interfaces:**
- Consumes: `buildFabric(): Fabric`.
- Produces: `<Fabric />`.
- `buildTrees()` adds two street trees per green patch.

- [x] **Step 1: Write the failing tree test**

Add to `src/city/props.test.ts`:

```ts
import { buildFabric } from './fabric'

it('plants trees in every pocket green', () => {
  const trees = buildTrees()
  for (const green of buildFabric().greens) {
    expect(trees.some((tree) =>
      tree.variant === 'street' &&
      Math.abs(tree.x - green.x) <= green.width / 2 &&
      Math.abs(tree.z - green.z) <= green.depth / 2,
    )).toBe(true)
  }
})
```

- [x] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run src/city/props.test.ts`
Expected: FAIL — no tree sits inside every green.

- [x] **Step 3: Implement the trees and scene rendering**

In `src/city/props.ts`, import `buildFabric` and append two `street` trees per green, offset left and right by `green.width * 0.22`.

Create `src/scene/Fabric.tsx` with one `InstancedMesh` for bodies (`PALETTE.wall`), one for roof caps (`PALETTE.flatRoof`) and one for rooftop units (`PALETTE.wallShade`, only buildings at least `10 m` tall). Write matrices once in `useLayoutEffect`.

In `src/scene/City.tsx`, import `buildFabric`, map `greens` to `Slab`s at `y = 0.13`, and render them with `PALETTE.parkLawn`.

In `src/scene/CityCanvas.tsx`, import and render `<Fabric />` after `<City />`.

- [x] **Step 4: Run the tests to verify they pass**

Run: `pnpm exec vitest run src/city/props.test.ts src/city/fabric.test.ts && pnpm typecheck`
Expected: PASS and clean typecheck.

- [x] **Step 5: Commit**

```bash
git add src/scene/Fabric.tsx src/scene/City.tsx src/scene/CityCanvas.tsx src/city/props.ts src/city/props.test.ts
git commit -m "feat: render dense fabric and pocket greens"
```

---

### Task 3: Remove traffic and beach props

**Files:**
- Delete: `src/city/traffic.ts`
- Delete: `src/city/traffic.test.ts`
- Modify: `src/scene/Props.tsx`
- Modify: `src/city/props.ts`
- Modify: `src/city/props.test.ts`

**Interfaces:**
- Removes: `buildCars`, `buildLanes`, `carPose`, `Traffic`, `Buses`.
- Removes: `buildBeachProps`, `BeachProps`, `Umbrella`, `Towel`, `Ball`.
- Keeps: palms, street trees, jacarandas, lamps, benches.

- [x] **Step 1: Remove the dead tests**

Delete the beach-props test from `src/city/props.test.ts` and delete `src/city/traffic.test.ts`.

- [x] **Step 2: Remove the traffic and beach-prop implementations**

In `src/scene/Props.tsx`:

- Remove traffic, bus, beach-prop and car imports.
- Remove `beachProps`, `cars`, `CAR`, `beachY`, the umbrella/towel/ball placers and `CAR_DUMMY`.
- Remove `Traffic` and `Buses` and their JSX.
- Remove the beach-prop `StaticInstances` blocks.
- Keep the `StaticInstances` component and the tree/lamp/bench renderers.

In `src/city/props.ts`, remove `BeachProps`, `Umbrella`, `Towel`, `Ball` and `buildBeachProps`.

Delete `src/city/traffic.ts`.

- [x] **Step 3: Run the focused tests and typecheck**

Run: `pnpm exec vitest run src/city/props.test.ts src/city/fabric.test.ts && pnpm typecheck`
Expected: PASS and clean typecheck.

- [x] **Step 4: Commit**

```bash
git add src/scene/Props.tsx src/city/props.ts src/city/props.test.ts src/city/traffic.ts src/city/traffic.test.ts
git commit -m "refactor: remove cars and beach props"
```

---

### Task 4: Make the coast flat and static

**Files:**
- Modify: `src/scene/Coast.tsx`
- Modify: `src/city/types.ts`
- Modify: `src/city/layout.ts`
- Modify: `src/city/layout.test.ts`
- Delete: `src/scene/useReducedMotion.ts`
- Delete: `src/scene/useReducedMotion.test.ts`

**Interfaces:**
- Removes: `Coast.foamMinZ`, `Coast.foamMaxZ`.
- Produces: a static ocean plane using `PALETTE.waterDeep` and a shoreline strip using `PALETTE.foam`.
- Removes the last consumer of `usePrefersReducedMotion`.

- [x] **Step 1: Update the layout test**

In `src/city/layout.test.ts`, change the coast expectation to:

```ts
expect(city.coast).toEqual({
  promenadeY: 0,
  beachY: -0.8,
  oceanY: -0.9,
  waterlineZ: 245,
})
```

- [x] **Step 2: Run the test to verify it fails**

Run: `pnpm exec vitest run src/city/layout.test.ts`
Expected: FAIL — the coast object still includes the foam bounds.

- [x] **Step 3: Implement the static coast**

In `src/city/types.ts`, remove `foamMinZ` and `foamMaxZ` from `Coast`.

In `src/city/layout.ts`, remove those two fields from `buildCity()`.

In `src/scene/Coast.tsx`:

- Remove `useFrame`, shader imports, shader uniforms and the ocean shader.
- Keep the promenade, railing and beach geometry.
- Render the ocean as one `PlaneGeometry(OCEAN.width, OCEAN.depth)` at `COAST.oceanY` with `PALETTE.waterDeep`.
- Add a `1.2 m` flat shoreline strip at `COAST.waterlineZ + 0.6`, `COAST.oceanY + 0.02`, using `PALETTE.foam`.
- Remove the reduced-motion import and the `Ocean` animation.
- Update the docstring to say “flat ocean”.

Delete `src/scene/useReducedMotion.ts` and `src/scene/useReducedMotion.test.ts` after confirming no imports remain.

- [x] **Step 4: Run the tests and typecheck**

Run: `pnpm exec vitest run src/city/layout.test.ts src/city/coast.test.ts && pnpm typecheck`
Expected: PASS and clean typecheck.

- [x] **Step 5: Commit**

```bash
git add src/scene/Coast.tsx src/city/types.ts src/city/layout.ts src/city/layout.test.ts src/scene/useReducedMotion.ts src/scene/useReducedMotion.test.ts
git commit -m "feat: make the coast flat and static"
```

---

### Task 5: Documentation and final verification

**Files:**
- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md`
- Modify: `docs/superpowers/plans/2026-11-28-fake-city-3d.md`
- Modify: `docs/superpowers/plans/2026-11-28-dense-map-fabric.md`

**Interfaces:**
- Consumes: the approved design and completed implementation.
- Produces: current docs and a recorded verification result.

- [x] **Step 1: Update project guidance**

In `AGENTS.md`:

- Replace “animated ocean” with “flat ocean”.
- Add `src/city/fabric.ts` and `src/scene/Fabric.tsx` to the architecture table.
- Remove `src/city/traffic.ts`.
- Describe `Coast.tsx` as a static flat coast.
- Remove the “reduced motion freezes cars and water” gotcha.
- Add a deterministic fabric gotcha and note that the scene is static apart from camera interaction.

In `README.md`:

- Describe the dense fabric and static coast.
- Remove traffic and beach props from the architecture table.
- Add the fabric modules.
- Update the manual checks.

In `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md`, update the traffic, coast, architecture, test and gotcha sections to match the dense static map.

Add a status line to `docs/superpowers/plans/2026-11-28-fake-city-3d.md` pointing to this plan.

- [x] **Step 2: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`
Expected: TypeScript clean, all tests pass, production build succeeds. Record the test count and any non-blocking warnings.

- [x] **Step 3: Mark the plan complete**

Change every `- [ ]` in this plan to `- [x]` and add a verification note with the exact test count and the manual WebGL checks still pending.

**Verification (2026-11-28):** `pnpm typecheck` clean; `pnpm test` → 19 files, 54 tests passed;
`pnpm build` succeeded. The only build warning is the existing >500 kB JS chunk notice. Manual
WebGL checks remain pending: dense composition, landmark legibility, flat coast tones, no moving
objects, unchanged camera and hover. No real WebGL browser was available in this environment.

- [x] **Step 4: Commit**

```bash
git add AGENTS.md README.md docs/superpowers/specs/2026-11-28-fake-city-3d-design.md docs/superpowers/plans/2026-11-28-fake-city-3d.md docs/superpowers/plans/2026-11-28-dense-map-fabric.md
git commit -m "docs: record dense map fabric"
```
