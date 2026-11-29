# Organic City Expansion — Design

**Status:** proposed — awaiting approval
**Date:** 2026-11-29
**Supersedes for layout/scale only:** `docs/superpowers/specs/2026-11-29-kl-dusk-palette-design.md`. The KL Dusk palette, lighting and UI decisions remain in force.

## Intent and why

The KL Dusk palette reads well, but the city still looks like a small, hard-edged rectangular grid. The user wants the map to feel like a real place that keeps going: no visible boundary, streets that bend and meet at uneven angles, and more city present at the opening view. The centre of the composition is Central Park; the city should grow outward from it and dissolve into the dusk background before any edge can be seen.

## Goals

- Physically enlarge the authored city to roughly twice its current width and depth while keeping the opening camera unchanged.
- Replace the 24 full-length perpendicular roads with a deterministic network of curved, uneven streets.
- Make blocks irregular in size, position and orientation, with varied building forms inside them.
- Add a circular, screen-space fade centred on Central Park that hides the outer city and the ground-plane edge.
- Keep all 13 landmarks, their names, labels, outlines, hover and tooltip behaviour intact.
- Keep the south coast, promenade, beach and ocean as the fixed bottom edge of the world.

## Non-goals

- No new camera mode, pointer lock, first-person view or camera-value change.
- No new dependencies, external assets, runtime fetches, post-processing or shadows.
- No mobile or touch layout; the page still never scrolls.
- No change to the nine-value `LandmarkType` table or the KL Dusk palette tokens.
- No Voronoi/poisson-disc generator and no hand-authored repeated districts.

## Anti-goals

- A larger city that still shows a straight rectangular boundary at any default camera position.
- Roads that are merely a straight grid with cosmetic dashes; the street geometry itself must bend.
- Landmark or park footprints shifting, overlapping other blocks or losing their labels.
- A fade that covers UI chrome, tooltips, labels or the hover interaction.

## Constraints

- `buildCity()` and all generators stay pure and deterministic from the existing `mulberry32` seed `20261128`.
- TypeScript strict; no `any`; no WebGL in jsdom, so generators, geometry and fade maths get unit tests and the look gets a Playwright check.
- Static hosting, desktop only, `h-dvh overflow-hidden` shell, DPR capped at 2.
- `AGENTS.md` currently pins a 13 × 9 grid, 24 roads and 117 blocks. Those rules and the matching tests must be updated in the same change, never silently diverged from.
- The user-authored Playwright note at the end of `AGENTS.md` stays unstaged and uncommitted.

## Approaches considered

1. **Perturbed cells + curved roads (chosen).** Keep the logical block cells that zoning, landmarks and tests already use, but jitter each non-anchored block's centre, size and small rotation from the seed. Generate roads as curved centre lines through the gaps between those blocks and render them as sampled ribbons. Delivers an organic look while preserving landmark anchors and most downstream code. Trade-off: road slab helpers must be rewritten and careful overlap tests are needed.
2. **Seed-point cells.** Generate block polygons from deterministic seed points and derive roads from their boundaries. Most organic, but it rewrites zoning, fabric, houses, props and landmark handling with much higher regression risk. Rejected.
3. **Hand-authored districts.** Tile and rotate a few preset curved street patterns. Predictable and art-directed, but repetitive and data-heavy. Rejected.

For the fade, two options were considered. A world-space alpha shader on every material would be physically grounded but risks transparency sorting across instanced meshes. A screen-space DOM radial overlay anchored to the projected park is simpler, covers all 3D content uniformly and needs no material rewrite. The DOM overlay is the chosen approach.

## Decisions made with the user

- Scale means a physically larger city, not a closer camera.
- Street character is fully organic; the chosen implementation is perturbed cells with curved roads.
- Central Park and the 13 landmarks stay where they are. The coast stays at the south.
- The opening camera keeps its authored values: target `(0, 0, -180)`, azimuth `0`, polar `42°`, distance `1050`, fov `45`.

## Design

### Layout and scale

- Extend the logical grid from columns `-4..8`, rows `-5..3` to columns `-12..16`, rows `-13..3`. That gives 29 × 17 cells (493 blocks), roughly 2.2× the width and 1.9× the depth. The southern row limit stays at `3`, so the city still ends at the promenade and ocean.
- `blockRect()` keeps its existing formula for anchored cells, so Central Park, the football field and all 13 landmark cells remain at their current world coordinates.
- Non-anchored blocks get a deterministic jitter from `mulberry32` keyed by `(col, row)`: centre offset up to ±3 units, width/depth scale in `0.72..0.90`, and an internal lot-grid rotation in `-0.05..0.05` radians. **Correction during planning:** the originally proposed `0.90..1.10` range would let blocks grow into the 18-unit street gap and put asphalt over sidewalks. Shrink-only blocks widen the gaps to at least 21 units, leaving room for the road centre line to bend without crossing a block. A pure test asserts the stored axis-aligned rectangles do not overlap and that every road ribbon keeps at least 1 unit of clearance from every interior non-anchored block edge. Anchored landmark, park and field blocks keep full-width cells, and outermost boundary blocks have no outside corridor to reserve, so those ribbons meet the block edge at zero clearance. Rotation applies only to lots inside the block, never to the stored rectangle used by zoning, props and collision tests. Anchored blocks keep rotation `0`.
- Southern-edge blocks clamp their south edge to `167`, the north edge of the southernmost horizontal road (`z = 176`, half width `9`). Jitter may move them north but never past that line, so fabric, houses and props cannot sit on asphalt. The anchored Bus Station block still meets that road edge at zero clearance.
- The southernmost horizontal road (`row 4`) keeps a straight centre line: any lateral `z` bend would push its 18-unit ribbon into either the row-3 blocks or the promenade. It may still have uneven node spacing along `x`. All other roads bend normally. Vertical roads terminate exactly at `MAX_Z = 185`; Catmull-Rom end tangents are clamped so no ribbon overshoots into the promenade.
- `CITY_BOUNDS`, promenade width, beach width, ocean width and the ground plane in `City.tsx` are derived from the expanded bounds with a margin. The ground-plane rectangle must extend beyond the faded area; no corner of it may be visible at the default camera.

### Roads

- `Road` changes from an axis-aligned `{ axis, center, from, to }` record to a polyline `{ id, points: readonly Vec2[], width, kind }`. Straight park paths and pitch lines stay as `RoadSlab`s.
- A pure road generator walks the horizontal and vertical gaps between logical cells. Each node is the midpoint between the neighbouring jittered block edges, so the centre line bends with the blocks; a Catmull-Rom sample (Three.js, already a dependency) turns it into 8–12 points per span. Every third road remains `arterial`, preserving the existing hierarchy without a straight centre line. The southernmost horizontal road keeps a straight centre line at `z = 176` because its ribbon touches both row-3 blocks and the promenade.
- Curved city roads render as **merged `BufferGeometry` ribbons**, not as sampled instanced boxes. Pure helpers in `src/scene/roadGeometry.ts` sample each centre line at a fixed arc-length step, offset by half width along the local normal, and return typed position/index arrays for casing, surface, arterial dashes and local ticks. A thin `.tsx` layer wraps those arrays in `BufferGeometry` with the existing materials and the same `y` layering (`0.005`, `0.02`, `0.04`). One mesh per layer keeps the draw-call count at four regardless of city size.
- `src/scene/roadSlabs.ts` and its instanced-box path are **kept for straight geometry only**: park paths, pitch lines and the straight southernmost road. Its tests stay; new tests cover the ribbon helpers.
- Markings follow arc length and skip intersections within the existing clearance. Zebra bars are drawn only where two arterial centre lines cross at an angle within `±20°` of perpendicular, oriented to the crossing tangent; irregular crossings without a clean angle get no bars.
- Roads remain palette-driven: casing, asphalt and road marking colours are unchanged.

### Blocks, fabric and props

- `Block` gains a `rotation` field used **only** to rotate fabric lots and houses inside the block. `Block.rect` stays axis-aligned and remains the sole source for zoning, props, collision tests and the overlap assertion. Corner trees, lamps and benches keep using that axis-aligned rectangle. Anchored blocks have rotation `0`.
- Fabric keeps its seeded 2 × 2 / 3 × 2 / 3 × 3 lot grids, green pocket and low/mid/tower mix, but reads the jittered block size and rotation. Houses keep four per residential pocket with their existing clamps, adjusted for rotated lots.
- Zoning keeps its current priority order; `isOuterBlock` now covers the much larger outside region. The park, field and landmark cells are excluded from fabric and houses as today.
- Instance counts grow, so all existing instanced meshes stay; no per-object draw calls are introduced.

### Circular fade

- A new `CityFade` DOM element sits at `z-10`: above the canvas, below labels (`z-20`), tooltip (`z-30`) and title chip (`z-40`). It is `pointer-events-none` and never captures hover.
- A small pure helper computes, from the live camera and viewport, the screen centre from Central Park's world anchor and a radius derived from a fixed world radius with clamps for very close and very far zoom. The existing `labelBridge` is extended with the park anchor; a `requestAnimationFrame` loop writes CSS custom properties (`--fade-x`, `--fade-y`, `--fade-radius`) without React state.
- The overlay uses a radial gradient from fully transparent at the centre through a soft band to the horizon colour `#30354e` at the edge. It must hide the outer blocks and the ground-plane edge, not tint the centre.
- Landmark labels multiply their existing declutter opacity by the same fade factor so a label never floats over a fully faded region. All names stay mounted in the DOM.

### Interaction and camera

- Pointer/wheel behaviour, damping, clamps and all camera constants stay unchanged.
- Hover raycasts and the tooltip stay unchanged; the fade overlay is pointer-transparent.
- The district sign may move with the expanded city if needed, but its text and label behaviour stay.

### Documentation and tests

- New spec and implementation plan under `docs/superpowers/`. Update `AGENTS.md` and `README.md` to describe the organic city, expanded bounds and fade; keep the KL Dusk palette table and the local Playwright note handling.
- Unit tests cover deterministic layout, jitter bounds and overlap, curved road geometry and markings, rotated fabric/house placement no-overlap, and fade centre/radius maths. Existing palette, camera, projection, declutter, pick and store tests stay green.
- Browser verification with the global Playwright CLI at 1440 × 900: no straight map edge visible, streets visibly curve, the city fills the frame, the fade is centred on Central Park, all 13 labels and hover work, page does not scroll, no console errors.

## Left to builder

- Exact jitter constants and arc-length sampling resolution within the ranges above.
- Exact CSS gradient stops and world-radius clamp values, tuned against Playwright screenshots.
- Whether the district sign anchor needs adjustment after the bounds expand.
- File names and task splitting in the implementation plan.

## Acceptance checks

1. `pnpm typecheck && pnpm test && pnpm build` passes.
2. Playwright screenshot shows no hard rectangular map edge and clear curved streets at the default camera.
3. All 13 labels, amber hover ring and tooltip still work; no console errors.
4. The user-authored Playwright note in `AGENTS.md` remains unstaged.
