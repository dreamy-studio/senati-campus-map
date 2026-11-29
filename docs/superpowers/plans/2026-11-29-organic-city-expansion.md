# Organic City Expansion Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the small, hard-edged 13 × 9 grid with a larger deterministic city of shrink-jittered blocks, curved roads and a circular fade centred on Central Park, while keeping the KL Dusk look and all 13 landmarks.

**Architecture:** Pure city generators (`layout.ts`, `roads.ts`) produce blocks and curved road polylines from seed `20261128`. Four merged `BufferGeometry` ribbons render casing, surface, dashes and ticks; straight geometry stays on the existing instanced slabs. A DOM overlay at `z-10` fades the world into the dusk background using a screen circle published through `labelBridge`, and labels multiply their declutter opacity by the same factor.

**Tech Stack:** Vite 6 · React 19 · TypeScript 5.7 strict · Three.js 0.187 · R3F 9.8 · Zustand 5 · Vitest 3 + jsdom · Tailwind CSS 4. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-11-29-organic-city-expansion-design.md`

## Global Constraints

- Work directly on `main`; no worktree, no branch.
- Desktop only; no mobile/touch branches. The shell stays `h-dvh overflow-hidden` and the page never scrolls.
- Static hosting only: no API keys, environment variables, server functions, external assets, downloaded models, image textures, fonts beyond bundled Inter, or runtime fetches.
- Keep the KL Dusk `PALETTE` and landmark accents in `src/city/palette.ts` unchanged. Keep `NoToneMapping` (`flat`), neutral lights and `SCENE_LIGHTING` unchanged. No shadows, no post-processing, no `drei`.
- Keep the nine-value `LandmarkType` union and all 13 landmark names, positions, outlines, labels, hover raycasts and tooltip behaviour unchanged.
- Keep every camera value unchanged: target `(0, 0, -180)`, azimuth `0`, polar `42°`, distance `1050`, fov `45`; polar `8–60°`, distance `300–2000`, target `x ∈ [-900, 900]`, `z ∈ [-700, 300]`, `y = 0`.
- Deterministic layout: `mulberry32` seed `20261128`; no `Math.random()` and no `any` in new code.
- DPR capped at `[1, 2]`; per-frame work only in `CameraRig`, `Labels` and the new fade overlay. No React state per frame.
- The user-authored Playwright note at the end of `AGENTS.md` must remain unstaged and uncommitted.
- Verification gate: `pnpm typecheck && pnpm test && pnpm build`, plus the browser checks in Task 6.

## Review Focus

- **Worst-case jitter vs road clearance:** at the smallest widened gap a road ribbon must not cover a sidewalk. Task 1 asserts stored blocks never overlap; Task 2 asserts every sampled road point keeps ≥1 unit from every interior non-anchored block edge and at least the half-width from anchored and outermost boundary blocks; Task 3 checks ribbon edges against the block rectangle with 1 unit for interior non-anchored blocks and zero for anchored and outermost boundary blocks.
- **Southern coast:** row-3 blocks must stay north of `z = 167` and road ribbons must stay north of the promenade at `z = 185`. Task 1 asserts the block clamp; Task 2 asserts the straight southern road at `z = 176` and clipped vertical endpoints.
- **Hover through the fade:** the overlay must never intercept pointer events, and labels/tooltip must stay above it. Task 5 asserts `pointer-events-none` and `z-10`, with label `z-20` and tooltip `z-30` unchanged; existing hover/store tests stay green.
- **Labels inside the faded band:** a label must fade before it floats over a fully dissolved district while staying mounted. Task 5 asserts `fadeFactor(0.5, r) === 1`, `fadeFactor(r, r) === 0` and a monotonic decrease.
- **Full-scale determinism and instance count:** ~493 blocks with fabric and houses must stay deterministic and instanced. Task 4 asserts repeat builds are deeply equal and that every rotated building remains inside its block; Task 6 runs the full gate.

---

### Task 1: Expanded deterministic layout

**Files:**
- Modify: `src/city/types.ts` (`Block`)
- Modify: `src/city/layout.ts`
- Modify: `src/city/layout.test.ts`
- Modify: `docs/superpowers/specs/2026-11-29-organic-city-expansion-design.md` (already corrected; verify the shrink-only ranges match this task)

**Interfaces:**
- Consumes: `mulberry32` from `src/city/random.ts`, `Rect`/`Block`/`CityModel` from `src/city/types.ts`.
- Produces: `Block.rotation: number` (radians, `0` on anchored cells); `GRID` with `minCol: -12`, `maxCol: 16`, `minRow: -13`, `maxRow: 3`, `cols: 29`, `rows: 17`, unchanged `blockWidth: 90`, `blockDepth: 70`, `streetWidth: 18`; `blockRect()` unchanged.

- [ ] **Step 1: Write failing layout tests**

Replace the `13 by 9 grid` test in `src/city/layout.test.ts` with assertions that `GRID` equals the values above, `city.blocks` has 493 entries, `city.bounds` equals `{ x: 0, z: -572, width: 3150, depth: 1514 }`, `blockRect(0, 0)`, `blockRect(2, 1)` and `blockRect(4, 2)` are unchanged, and `promenade.width`/`beach.width` are `3150` while `ocean.width` is `3350`. Add tests that: every block rect lies inside `city.bounds`; no two block rects overlap; row-3 blocks have south edge `<= 167`; anchored cells (the 13 landmark cells plus `(2,1)` and `(4,2)`) have `rotation === 0` and unjittered rects; every other block has `rotation` in `[-0.05, 0.05]`, width in `[64.8, 81]` and depth in `[50.4, 63]`; all 13 landmark footprints still fit their blocks; `buildCity()` called twice is deeply equal.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run src/city/layout.test.ts`
Expected: FAIL on grid size, block count, bounds and missing `rotation`.

- [ ] **Step 3: Implement the expanded layout**

In `src/city/types.ts` add `rotation: number` to `Block`. In `src/city/layout.ts` change the four grid bounds to the values above; keep `FIRST_BLOCK_X = -261`, `FIRST_BLOCK_Z = -167`, `COLUMN_PITCH = 108`, `ROW_PITCH = 88` and `blockRect()` untouched so anchored coordinates do not move. Add a `Set<string>` of anchored cells built from `LANDMARKS` plus `(2,1)` and `(4,2)`. In `buildBlocks()`, for anchored cells use `blockRect(col, row)` and `rotation: 0`; otherwise seed `mulberry32(20261128 ^ ((col + 16) << 8) ^ (row + 16))` and use, in this order, `dx = (random() * 2 - 1) * 3`, `dz = (random() * 2 - 1) * 3`, `width = 90 * (0.72 + random() * 0.18)`, `depth = 70 * (0.72 + random() * 0.18)`, `rotation = (random() * 2 - 1) * 0.05`; set `z = Math.min(base.z + dz, 167 - depth / 2)`. Leave `buildRoads()` as the existing straight generator for now. Set `promenade.width = CITY_BOUNDS.width`, `beach.width = CITY_BOUNDS.width`, `ocean.width = CITY_BOUNDS.width + 200`.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `pnpm exec vitest run src/city/layout.test.ts && pnpm typecheck`
Expected: PASS; typecheck clean.

- [ ] **Step 5: Commit**

```bash
git add src/city/types.ts src/city/layout.ts src/city/layout.test.ts docs/superpowers/specs/2026-11-29-organic-city-expansion-design.md
git commit -m "feat(city): expand grid and jitter blocks deterministically"
```

### Task 2: Curved road network

**Files:**
- Modify: `src/city/types.ts` (`Road`)
- Modify: `src/city/layout.ts` (`buildRoads`)
- Create: `src/city/roads.ts`, `src/city/roads.test.ts`
- Modify: `src/city/layout.test.ts`, `src/scene/roadSlabs.ts`, `src/scene/roadSlabs.test.ts`

**Interfaces:**
- Consumes: `Block`, `Rect`, `Vec2` and the expanded `GRID` constants.
- Produces: `Road = { id: string; points: readonly Vec2[]; width: number; kind: 'arterial' | 'local' }`; `buildCurvedRoads(blocks: readonly Block[], grid: RoadGrid, bounds: Rect, southRoadZ: number): Road[]` where `RoadGrid = { minCol, maxCol, minRow, maxRow, firstBlockX, firstBlockZ, pitchX, pitchZ, streetWidth }`; `ROAD_GRID: RoadGrid` exported from `src/city/layout.ts`; `straightRoadSlabs(road: Road): { casing: RoadSlab; surface: RoadSlab }`.

- [ ] **Step 1: Write failing tests for the curved generator**

In `src/city/roads.test.ts`, build the city and call `buildCurvedRoads(city.blocks, ROAD_GRID, city.bounds, 176)`. Assert 48 roads (30 vertical, 18 horizontal), 16 arterial and 32 local, each `points.length >= 10`, every point inside `city.bounds`, every `id` unique, `road.kind === 'arterial' === (index % 3 === 0)`, the southernmost horizontal road has identical `z === 176` at every point, vertical roads end at `z = 185`, and at least one road has lateral deviation greater than 4 units from the straight nominal line. Add a clearance test: for every sampled point of every road, no `Block.rect` expanded by `road.width / 2 + 1` contains it for interior non-anchored blocks, and no `Block.rect` expanded by `road.width / 2` contains it for anchored landmark, park and field cells or the outermost boundary rows and columns. In `src/city/layout.test.ts` replace the 24-road assertions with `city.roads` having 48 polyline roads and update the bounds assertions to use point extents instead of `axis`/`center`/`from`/`to`.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run src/city/roads.test.ts src/city/layout.test.ts`
Expected: FAIL because `Road` has no `points` and `buildCurvedRoads` does not exist.

- [ ] **Step 3: Implement the curved road model**

Change `Road` in `src/city/types.ts` to the polyline shape above. In `src/city/roads.ts` export `RoadGrid` and `buildCurvedRoads`. Index blocks by `col,row` in a `Map`. For vertical gap `col` from `minCol` to `maxCol + 1`, build one node per row boundary `row = minRow - 1 .. maxRow + 1`: nominal `z = firstBlockZ + row * pitchZ - streetWidth / 2`; node `x` is the mean of the adjacent block edges (east edge of `(col,row)`/`(col,row+1)` and west edge of `(col+1,row)`/`(col+1,row+1)`, using whichever of the four blocks exist); pin the first and last nodes to `bounds.z - bounds.depth / 2` and `bounds.z + bounds.depth / 2` with the nominal `x`. Build horizontal roads the same way, with node `x = firstBlockX + col * pitchX - streetWidth / 2`, node `z` from the neighbouring row-gap edges, and the southernmost road (`row = maxRow + 1`) pinned to `southRoadZ`. Resample each node list with `CatmullRomCurve3` (`Vector3(x, 0, z)`) into 10 points per span, map to `Vec2`, and clamp all coordinates to `bounds` with a 1-unit margin. In `src/city/layout.ts`, export `ROAD_GRID: RoadGrid` built from its constants, call `buildCurvedRoads(city.blocks, ROAD_GRID, bounds, 176)` and remove the old `roadKind`/`buildRoads`. In `src/scene/roadSlabs.ts` keep `RoadSlab` and replace the Road-based asphalt helpers with `straightRoadSlabs`: return a casing slab at `y = 0.005` of width `road.width` and a surface slab at `y = 0.02` of width `18` for arterial or `14` for local, spanning the two endpoint `x` values (or `z` values for a vertical road). Update `src/scene/roadSlabs.test.ts` to test that helper; the park/pitch `RoadSlab` constants in `City.tsx` stay as they are.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `pnpm exec vitest run src/city/roads.test.ts src/city/layout.test.ts src/scene/roadSlabs.test.ts`
Expected: PASS. Then `pnpm typecheck` will still fail at `City.tsx` (fixed in Task 3) — that is expected.

- [ ] **Step 5: Commit**

```bash
git add src/city/types.ts src/city/layout.ts src/city/layout.test.ts src/city/roads.ts src/city/roads.test.ts src/scene/roadSlabs.ts src/scene/roadSlabs.test.ts
git commit -m "feat(city): generate curved road centrelines from jittered blocks"
```

### Task 3: Ribbon rendering and enlarged ground

**Files:**
- Create: `src/scene/roadGeometry.ts`, `src/scene/roadGeometry.test.ts`
- Modify: `src/scene/City.tsx`

**Interfaces:**
- Consumes: `Road` from `src/city/types.ts`, `straightRoadSlabs` from `roadSlabs.ts`, `buildCity()` and `PALETTE`.
- Produces: `MeshData = { positions: number[]; indices: number[] }`; `ribbonMesh(road: Road, width: number, y: number): MeshData`; `dashMesh(roads: readonly Road[], kind: Road['kind'], y: number): MeshData`; `crossingPoints(roads: readonly Road[]): readonly Vec2[]`; `mergeMeshes(meshes: readonly MeshData[]): MeshData`; `buildRoadLayers(roads: readonly Road[]): { casing: MeshData; surface: MeshData; dashes: MeshData; ticks: MeshData }`.

- [ ] **Step 1: Write failing ribbon tests**

In `src/scene/roadGeometry.test.ts`, call `buildRoadLayers(buildCity().roads)` and assert: all four meshes have non-empty `positions` with length divisible by 3 and indices divisible by 3; all `y` values in each layer are exactly `0.005`, `0.02` or `0.04` as appropriate; there are no `NaN` values; casing and surface vertex counts equal `2 × road point count` summed over roads; `dashMesh` emits more geometry than an empty result for arterial roads and none when given only local roads; `crossingPoints` finds at least one point where an arterial pair meets; a zebra bar is emitted only for arterial–arterial pairs at angles within `±20°` of perpendicular; and every ribbon vertex stays outside each block rectangle by 1 unit for interior non-anchored blocks and by zero for anchored and outermost boundary blocks.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run src/scene/roadGeometry.test.ts`
Expected: FAIL because `src/scene/roadGeometry.ts` does not exist.

- [ ] **Step 3: Implement ribbon geometry and wire the scene**

In `src/scene/roadGeometry.ts`, sample each road into quads: at each point take the local tangent from neighbouring points, offset by `±width / 2` along the perpendicular in the x/z plane, write two vertices at the layer's `y`, and index consecutive pairs as two triangles. `dashMesh` draws arterial centre dashes with pitch `9`, length `4.5`, width `0.45`; local ticks use pitch `14`, length `2`, width `0.35` through the shared internal marker helper. Both skip spans within `other.width / 2 + length / 2 + 1` of a crossing point. Emit zebra bars from `crossingPoints` using offsets `[-5.25, -1.75, 1.75, 5.25]`, bar width `0.8` and length ratio `0.8`, only for arterial–arterial pairs within `±20°` of perpendicular. `mergeMeshes` concatenates positions and offsets indices. In `src/scene/City.tsx`, derive the ground plane from `city.bounds` and `city.coast`: `north = bounds.z - bounds.depth / 2 - 400`, `south = coast.waterlineZ + 2`, `width = bounds.width + 800`, centre `[0, -0.02, (north + south) / 2]`. Replace the five Road-based `InstancedSlabs` with a `RoadRibbons` component that uses `useMemo(() => buildRoadLayers(city.roads.filter((road) => road.id !== 'h-4')), [])`, wraps each `MeshData` in a `BufferGeometry` with `Float32BufferAttribute` and index, and renders four `<mesh>` elements with `PALETTE.casing`, `PALETTE.asphalt`, `PALETTE.roadMarking` and `PALETTE.roadMarking` at the existing layer order. Keep `InstancedSlabs` for sidewalks, fabric greens, park paths, field lines and goals, and add the southernmost straight road via `straightRoadSlabs`.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `pnpm exec vitest run src/scene/roadGeometry.test.ts src/scene/CityCanvas.test.tsx && pnpm typecheck`
Expected: PASS, typecheck clean.

- [ ] **Step 5: Commit**

```bash
git add src/scene/roadGeometry.ts src/scene/roadGeometry.test.ts src/scene/City.tsx
git commit -m "feat(scene): render curved roads as merged ribbons"
```

### Task 4: Rotated fabric and houses

**Files:**
- Modify: `src/city/fabric.ts`, `src/city/residential.ts`, `src/city/fabric.test.ts`, `src/city/residential.test.ts`
- Modify: `src/scene/Fabric.tsx`, `src/scene/City.tsx`

**Interfaces:**
- Consumes: `Block.rotation`, `buildFabric()` (returns `{ buildings, greens }`), `buildHouses()`.
- Produces: `FabricBuilding` gains `rotation: number`; `GreenPatch = Rect & { rotation: number }`; `RoadSlab` gains optional `rotation?: number`; `House.rotation` becomes the sum of the block rotation and the existing `0`/`π/2` house orientation.

- [ ] **Step 1: Write failing placement tests**

In `src/city/fabric.test.ts`, assert `buildFabric()` called twice is deeply equal, every building has a finite `rotation`, and the centre of every rotated building and green patch lies inside its source block rect. In `src/city/residential.test.ts`, assert `buildHouses()` called twice is deeply equal, four houses per residential block, every house centre inside its block rect, and at least one house has a non-zero rotation that is not exactly `π/2`.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run src/city/fabric.test.ts src/city/residential.test.ts`
Expected: FAIL because `FabricBuilding` has no `rotation` and house positions are not block-rotated.

- [ ] **Step 3: Implement rotated lot placement**

In `src/city/fabric.ts`, add `rotation: block.rotation` to each building; rotate every lot centre (including the green lot) around `block.rect` centre by `block.rotation` using `x' = cx + dx cos - dz sin`, `z' = cz + dx sin + dz cos`; give each green patch the same `rotation`. In `src/city/residential.ts`, apply the same centre rotation to each house lot and set `house.rotation = block.rotation + (random() < 0.5 ? 0 : Math.PI / 2)`. In `src/scene/Fabric.tsx`, set `dummy.rotation.set(0, building.rotation, 0)` in all three placers. In `src/scene/City.tsx`, add optional `rotation` to `RoadSlab`, set `dummy.rotation.set(0, slab.rotation ?? 0, 0)` on every instance, map fabric greens with `rotation: green.rotation`, and leave all other slabs unrotated.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `pnpm exec vitest run src/city/fabric.test.ts src/city/residential.test.ts src/scene/fabricGroups.test.ts && pnpm typecheck`
Expected: PASS, typecheck clean.

- [ ] **Step 5: Commit**

```bash
git add src/city/fabric.ts src/city/residential.ts src/city/fabric.test.ts src/city/residential.test.ts src/scene/Fabric.tsx src/scene/City.tsx
git commit -m "feat(city): rotate fabric and house lots with their blocks"
```

### Task 5: Circular fade and label attenuation

**Files:**
- Create: `src/scene/fade.ts`, `src/scene/fade.test.ts`, `src/scene/CityFade.tsx`, `src/scene/CityFade.test.tsx`
- Modify: `src/scene/labelBridge.ts`, `src/scene/CityCanvas.tsx`, `src/scene/Labels.tsx`, `src/App.tsx`, `src/index.css`, `src/ui/labels.test.tsx`

**Interfaces:**
- Consumes: `projectAnchor()` from `src/scene/projection.ts`, `Camera`/`Matrix4`, `labelBridge`.
- Produces: `FadeCircle = { x: number; y: number; radius: number }`; constants `FADE_WORLD_RADIUS = 780`, `FADE_MIN_RADIUS = 260`, `FADE_MAX_RADIUS = 1600`, `FADE_INNER = 0.62`; `fadeCircle(park: Vec3, viewProjection: Matrix4, width: number, height: number): FadeCircle`; `fadeFactor(distance: number, radius: number): number`; `labelBridge.fade: FadeCircle | null`; component `CityFade()`.

- [ ] **Step 1: Write failing fade tests**

In `src/scene/fade.test.ts`, build a `PerspectiveCamera(45, 1440 / 900, 1, 5000)` at the initial camera position looking at the initial target, compute `viewProjection`, and call `fadeCircle([0, 0, -44], viewProjection, 1440, 900)`. Assert finite `x`, `y`, `radius`, that the centre is inside the viewport, that radius is clamped to `[260, 1600]`, that changing target `x` shifts the projected centre, and the `fadeFactor` assertions from Review Focus. In `src/scene/CityFade.test.tsx`, render `<CityFade />`, set `labelBridge.fade`, wait for a frame and assert the element's inline CSS custom properties `--fade-x`, `--fade-y` and `--fade-radius` are non-empty. Add a test that the element's class contains `pointer-events-none` and `z-10`.

- [ ] **Step 2: Run the tests and confirm they fail**

Run: `pnpm exec vitest run src/scene/fade.test.ts src/scene/CityFade.test.tsx`
Expected: FAIL because the new modules do not exist.

- [ ] **Step 3: Implement the overlay and label fade**

In `src/scene/fade.ts`, project the park anchor and a second point at `[park[0] + FADE_WORLD_RADIUS, park[1], park[2]]`, set `x`/`y` from the first, radius from their screen distance clamped to the constants; return a fallback radius of `FADE_MAX_RADIUS` when the edge point is not visible. `fadeFactor` returns `1` for `distance <= radius * FADE_INNER`, `1 - (distance / radius - FADE_INNER) / (1 - FADE_INNER)` inside the band, and `0` beyond `radius` (or `0` for non-finite inputs). Add `fade: FadeCircle | null` to `labelBridge` with default `null`. In `src/scene/CityCanvas.tsx`, compute `viewProjection` inside `SceneBridge`'s `useFrame` and publish `fadeCircle([city.park.x, 0, city.park.z], viewProjection, width, height)`. Create `src/scene/CityFade.tsx` with a `city-fade pointer-events-none absolute inset-0 z-10` div whose `requestAnimationFrame` loop reads `labelBridge.fade` and writes `--fade-x`, `--fade-y` and `--fade-radius` via `style.setProperty`; no React state. In `src/index.css` add `.city-fade { background: radial-gradient(circle var(--fade-radius, 900px) at var(--fade-x, 50%) var(--fade-y, 50%), transparent 62%, #30354e 100%); }`. In `src/App.tsx`, render `<CityFade />` after `</main>` and before `<Labels />`. In `src/scene/Labels.tsx`, multiply each node's opacity by `fadeFactor(hypot(point.x - fade.x, point.y - fade.y), fade.radius)` when `labelBridge.fade` is set; keep every node mounted and keep `visibility` driven only by projection.

- [ ] **Step 4: Run the tests and confirm they pass**

Run: `pnpm exec vitest run src/scene/fade.test.ts src/scene/CityFade.test.tsx src/ui/labels.test.tsx src/scene/CityCanvas.test.tsx && pnpm typecheck`
Expected: PASS, typecheck clean.

- [ ] **Step 5: Commit**

```bash
git add src/scene/fade.ts src/scene/fade.test.ts src/scene/CityFade.tsx src/scene/CityFade.test.tsx src/scene/labelBridge.ts src/scene/CityCanvas.tsx src/scene/Labels.tsx src/App.tsx src/index.css src/ui/labels.test.tsx
git commit -m "feat(scene): fade the city outward from Central Park"
```

### Task 6: Documentation, verification and browser check

**Files:**
- Modify: `AGENTS.md` (preserve the user-authored Playwright note; leave the file unstaged)
- Modify: `README.md`
- Create/modify: the plan record under `.superpowers/` if the running workflow uses one

**Interfaces:**
- Consumes: all of the above.
- Produces: documentation matching the shipped layout and a verified gate.

- [ ] **Step 1: Update project documentation**

In `AGENTS.md`, replace the 13 × 9 / 24 roads / 117 blocks descriptions with 29 × 17 / 49 curved roads / 493 blocks, add the circular fade and shrunken-jitter rules, and leave the KL Dusk palette table, camera values and the user's Playwright note intact. In `README.md`, update the manual checks with: no visible rectangular edge, curved streets, all 13 labels, hover tooltip, no scroll, no console errors. Do not stage `AGENTS.md`.

- [ ] **Step 2: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`
Expected: typecheck clean; all tests passing; build produces `dist/`.

- [ ] **Step 3: Run the browser check**

Run `pnpm dev` in the background, then use the global `playwright cli` at 1440 × 900 against `http://localhost:5173`. Capture `/tmp/opencode/organic-city.png`. Verify no hard rectangular edge, visible curved streets, a fade centred near Central Park, 13 labels, hover tooltip on a landmark, no page scroll, and no console errors.

- [ ] **Step 4: Commit verification changes**

```bash
git add README.md
git commit -m "docs: describe the expanded organic city"
```

Confirm `git status --short` still shows ` M AGENTS.md` with the user's Playwright note present and unstaged.
