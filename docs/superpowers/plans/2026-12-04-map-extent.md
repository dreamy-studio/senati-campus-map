# Map Extent — Implementation Record

**Status:** complete
**Date:** 2026-12-04
**Spec:** `docs/superpowers/specs/2026-12-04-map-extent-design.md`

## Task record

### 1. Lock the extent in `MAP`

- Added `src/city/map.ts` with the column/row range, block metrics, park anchor, fade radius/inner
  and camera safe inset.
- `layout.ts` now sources `GRID`, `CITY_BOUNDS`, `ROAD_GRID` and the block origins from `MAP`.
- Added `src/city/map.test.ts` asserting the bounds sit at the fade's reach, the northern rows stay
  authored, and the camera inset stays inside the map.

### 2. Derive the fade and camera limits

- `fade.ts`: `FADE_WORLD_RADIUS = MAP.fadeRadius`, `FADE_INNER = MAP.fadeInner`; min/max radius and
  the public API are unchanged.
- `camera.ts`: `CAMERA_LIMITS.target` is now `MAP.target` (`x ±420`, `z −340…300`) instead of the
  hand-tuned `±900 / −700…300`.
- Tests cover the derived values and the new pan clamps.

### 3. Keep trimming from reshuffling the town

- Added `blockRandom(seed, block)` in `random.ts`.
- `buildFabric(seed, city = buildCity())` and `buildHouses(seed, city = buildCity())` now use one
  per-block stream, and accept an explicit city model for regression tests.
- Road arterial cadence is anchored to `ARTERIAL_COL_ORIGIN` / `ARTERIAL_ROW_ORIGIN` rather than the
  trimmed edge.
- Regression tests compare a full build with a column-trimmed build and require the retained items
  to be deeply equal.

### 4. Update expectations and docs

- `layout.test.ts`: 15 × 17, 255 blocks, bounds `{0, −572, 1638, 1514}`, 34 roads, 1638-wide
  promenade/beach, 1838-wide ocean, 15-block southern row.
- `roads.test.ts`: 16 vertical / 18 horizontal, 11 arterial / 23 local, anchored arterial list.
- `roadSlabs.test.ts`: southern casing/surface span 1638.
- `README.md` and `AGENTS.md`: new extent, road count, derived safe inset, map source of truth and
  the trim-independence rule.

## Verification

- `pnpm typecheck` — pass.
- `pnpm test` — 27 files, 108 tests, pass.
- `pnpm build` — pass; only the existing >500 kB chunk advisory.
- Browser (Chrome, 1440 × 900): default view, pan-to-clamp north and west,
  rotate and zoom — no console errors; default trim diff versus the full 29-column grid measured
  0.156% mean pixels.
- Manual look review remains for a human: extreme minimum-polar far-corner and steep-tilt north-corner
  states can still glimpse the trimmed side; see the spec's accepted trade-off.
