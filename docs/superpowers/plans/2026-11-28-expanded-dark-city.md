# Expanded Dark City Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn Carabayork into a larger, denser, flatter dark 3D basemap while preserving the 13
named landmarks, labels, hover and deterministic layout.

**Architecture:** The grid expands to 13 × 9 blocks around the unchanged 5 × 4 landmark core. A pure
zoning helper splits civic, park, residential and mixed blocks. `fabric.ts` and `residential.ts` fill
their respective zones deterministically; `City.tsx`, `Fabric.tsx`, `Residential.tsx` and `Props.tsx`
render the expanded static geometry with instanced meshes. Shadows are removed from the canvas,
lights and meshes.

**Spec:** `docs/superpowers/specs/2026-11-28-expanded-dark-city-design.md`

**Status:** complete — implementation and verification gate passed.

## Global constraints

- Desktop only; root stays `h-dvh overflow-hidden`.
- Static hosting only; no API keys, env vars, tiles, models or runtime fetches.
- No new dependencies, `drei`, post-processing or external assets.
- Deterministic seed `20261128`.
- TypeScript strict; no `any` in new code.
- Keep 13 landmarks, their names, DOM labels, hover ring and tooltip.
- `pnpm typecheck && pnpm test && pnpm build` must pass before completion.

## Review focus

1. Landmark blocks, park and field must never receive fabric or houses.
2. Residential and fabric zones must be disjoint and spread around all four sides of the core.
3. Road casings, surfaces, markings and crossings must stay inside the expanded grid bounds.
4. No `castShadow`, `receiveShadow`, `shadows` prop or `castShadow` on the light may remain.
5. Initial camera must show the expanded city without changing pan/rotate/zoom math.

---

### Task 1: Standard dark palette, flat lighting, no shadows

**Files:**
- Modify: `src/city/palette.ts`, `src/city/palette.test.ts`
- Modify: `src/theme.ts`, `src/theme.test.ts`
- Modify: `src/index.css`
- Modify: `src/scene/lighting.ts`, `src/scene/lighting.test.ts`
- Modify: `src/scene/Lights.tsx`, `src/scene/CityCanvas.tsx`
- Modify: `src/scene/City.tsx`, `src/scene/Fabric.tsx`, `src/scene/Residential.tsx`, `src/scene/Props.tsx`, `src/scene/Coast.tsx`, `src/scene/Landmarks.tsx`

**Interfaces:**
- `PALETTE` keeps its token names and gains no ad-hoc landmark type.
- `SCENE_LIGHTING` removes shadow settings and uses softer intensities plus the new fog range.

- [x] **Step 1: Write failing palette and theme tests**

Update `src/city/palette.test.ts` to assert the approved values from the design: `horizon`/`fog`
`#12151b`, `asphalt` `#2b3340`, `sidewalk` `#202831`, `wall` `#4a5664`, `grass` `#18211d`,
`waterDeep` `#102333`, and the new landmark accents. Update `src/theme.test.ts` for
`bg: '#12151b'`, `panelBorder: '#39434f'`, `text: '#e8edf3'`, `muted: '#93a0b0'`.

- [x] **Step 2: Run the focused tests and confirm they fail**

```bash
pnpm vitest run src/city/palette.test.ts src/theme.test.ts
```

- [x] **Step 3: Update palette, theme and CSS**

Apply the design values. Keep the closed nine-value `LANDMARK_TYPES` table and all token names.
Update `src/index.css` to the `#171d24 → #12151b` gradient and new text colour.

- [x] **Step 4: Update lighting test and implementation**

Set `hemisphereIntensity: 1.0`, `sunIntensity: 0.55`, `fogNear: 1200`, `fogFar: 3000`, and derive
hemisphere colours from the new palette. Remove all shadow props from `Lights.tsx`.

- [x] **Step 5: Remove shadow flags from every scene mesh**

Remove `shadows` from `<Canvas>` and every `castShadow`/`receiveShadow` JSX prop in the scene files.
Do not change geometry or interaction.

- [x] **Step 6: Run the focused tests**

```bash
pnpm vitest run src/city/palette.test.ts src/theme.test.ts src/scene/lighting.test.ts
```

---

### Task 2: Expanded grid, road hierarchy and camera

**Files:**
- Modify: `src/city/types.ts`, `src/city/layout.ts`, `src/city/layout.test.ts`
- Modify: `src/scene/camera.ts`, `src/scene/camera.test.ts`
- Modify: `src/scene/CityCanvas.tsx`

**Interfaces:**
- `Road.kind: 'arterial' | 'local'`.
- `GRID` contains `minCol`, `maxCol`, `minRow`, `maxRow`, `cols`, `rows`, block sizes, street width
  and road class widths.
- `buildCity()` returns 117 blocks and 23 roads over `{ x: 0, z: -220, width: 1422, depth: 810 }`.

- [x] **Step 1: Write failing layout tests**

Update `src/city/layout.test.ts` to assert the 13 landmark footprints are unchanged, 117 blocks,
23 roads, the new bounds, arterial/local road kinds, and street extents `x = ±711`, `z = -625…185`.

- [x] **Step 2: Write failing camera tests**

Update `src/scene/camera.test.ts` for initial target `(0, 0, -180)`, distance `1050`, zoom range
`300…2000`, target limits `x ±900` and `z -700…300`. Keep rotate/pan formulas unchanged.

- [x] **Step 3: Run focused tests and confirm they fail**

```bash
pnpm vitest run src/city/layout.test.ts src/scene/camera.test.ts
```

- [x] **Step 4: Implement expanded grid**

Change `GRID` to 13 × 9 with `minCol = -4`, `maxCol = 8`, `minRow = -5`, `maxRow = 3`. Keep
`FIRST_BLOCK_X = -261`, `FIRST_BLOCK_Z = -167` and `blockRect()` unchanged. Compute `CITY_BOUNDS`
from the outer street extents. Iterate block and road generation over inclusive min/max ranges.

- [x] **Step 5: Implement road classes**

Add `kind` to `Road`; mark every third boundary arterial from the north/west edge. Keep `width: 18`
for every road so coast alignment stays exact.

- [x] **Step 6: Implement camera changes**

Update `initialCamera()` and `CAMERA_LIMITS` only. Update `CityCanvas` camera `far` to `5000`.

- [x] **Step 7: Run focused tests**

```bash
pnpm vitest run src/city/layout.test.ts src/scene/camera.test.ts
```

---

### Task 3: Zones, varied fabric and distributed houses

**Files:**
- Create: `src/city/zoning.ts`, `src/city/zoning.test.ts`
- Modify: `src/city/fabric.ts`, `src/city/fabric.test.ts`
- Modify: `src/city/residential.ts`, `src/city/residential.test.ts`
- Modify: `src/city/props.test.ts`

**Interfaces:**
- `BlockZone = 'civic' | 'park' | 'residential' | 'mixed'`.
- `zoneForBlock(block: Block, city: CityModel): BlockZone`.
- `FabricBuilding.kind: 'low' | 'mid' | 'tower'`.
- `buildFabric(seed?)` fills mixed blocks only; `buildHouses(seed?)` fills residential blocks only.

- [x] **Step 1: Write failing zoning tests**

Create `src/city/zoning.test.ts`: landmark blocks are `civic`, park/field are `park`, core empty
blocks are `mixed`, and residential pockets exist on the north, south, east and west of the core.
Fabric and house generators must not claim the same block.

- [x] **Step 2: Write failing fabric tests**

Update `src/city/fabric.test.ts` to assert determinism, all buildings inside mixed blocks, no
landmark/park/field overlap, no building-to-building overlap, at least one pocket green per mixed
block, at least three distinct heights, and at least one building of each `kind`.

- [x] **Step 3: Write failing residential tests**

Replace band assertions with: determinism, every house inside a `residential` block, exactly four
houses per residential block, no house-to-house overlap, and houses present outside the old core.

- [x] **Step 4: Run focused tests and confirm they fail**

```bash
pnpm vitest run src/city/zoning.test.ts src/city/fabric.test.ts src/city/residential.test.ts
```

- [x] **Step 5: Implement zoning**

Add `src/city/zoning.ts` with a fixed arithmetic residential predicate for outer blocks. Landmark,
park and field checks take precedence. Remove `RESIDENTIAL_BANDS` from `residential.ts`.

- [x] **Step 6: Implement varied fabric**

Extend `FabricBuilding` with `kind`. Choose 2 × 2, 3 × 2 or 3 × 3 lots deterministically per mixed
block, reserve one lot as a green, and assign low/mid/tower heights per the design ranges. Keep all
geometry inside its block and use `mulberry32(seed)` only.

- [x] **Step 7: Implement distributed houses**

Generate four houses in a 2 × 2 lot grid per residential block. Clamp the rotated footprint inside
its lot so houses never overlap. Keep `mulberry32(seed)`.

- [x] **Step 8: Run focused tests**

```bash
pnpm vitest run src/city/zoning.test.ts src/city/fabric.test.ts src/city/residential.test.ts src/city/props.test.ts
```

---

### Task 4: Render the expanded city

**Files:**
- Modify: `src/scene/City.tsx`, `src/scene/Fabric.tsx`, `src/scene/Residential.tsx`, `src/scene/Props.tsx`

- [x] **Step 1: Add map-style road slabs in `City.tsx`**

Render casing slabs for all roads, narrower surfaces for local roads, arterial centre dashes, local
lane ticks and pale crossing bars at arterial intersections. Keep one instanced mesh per slab type.
Remove the old `SERVICE_LANES` special case if the new outer grid covers it; keep the park paths and
football markings.

- [x] **Step 2: Render fabric by kind in `Fabric.tsx`**

Group buildings into low/mid/tower arrays and render bodies with the three palette tones. Keep roofs
for every building and rooftop units for mid/tower buildings. All arrays remain module constants
computed once.

- [x] **Step 3: Keep house rendering but remove the bands assumption**

`Residential.tsx` continues to render `buildHouses()`; no rendering change beyond the already
removed shadow flags is required.

- [x] **Step 4: Scale props to the new grid**

`props.ts` must derive corner trees from all `city.blocks`, pocket trees from all fabric greens and
promenade palms/lamps/benches from the city promenade width. Keep counts instanced and static.

- [x] **Step 5: Verify no dead imports and run typecheck**

```bash
pnpm typecheck
```

---

### Task 5: Documentation and final gate

**Files:**
- Modify: `AGENTS.md`, `README.md`
- Modify: `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md`
- Create/modify: the expanded-city spec and plan records

- [x] **Step 1: Update project docs**

Describe the new grid, zones, road classes, palette, camera values and shadow-free lighting. Preserve
the user-authored Playwright debug note at the end of `AGENTS.md` and leave that note uncommitted.

- [x] **Step 2: Mark plan tasks complete**

Tick every task checkbox in this plan once its verification command passes.

- [x] **Step 3: Run the full gate**

```bash
pnpm typecheck && pnpm test && pnpm build
```

- [x] **Step 4: Review the diff**

Check that no landmark moved, no shadow flag remains, no new dependency was added and no runtime
network call or external asset appeared.

- [x] **Step 5: Commit implementation and docs**

Use Conventional Commits. Do not stage the user-authored Playwright note in `AGENTS.md`.

## Manual checks (pending until a WebGL browser is available)

- The initial view shows a dense city continuing past the old core on all sides.
- Road hierarchy reads as map-like casings, surfaces and crossings.
- The 13 landmark outlines and labels remain legible and hover works.
- Buildings read as flat 3D masses with no visible hard shadows.
- Camera pan, rotate and zoom feel correct over the larger extent.
