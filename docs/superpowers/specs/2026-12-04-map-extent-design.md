# Map Extent — Design

**Status:** implemented
**Date:** 2026-12-04
**Supersedes for map extent, fade limits and camera inset only:**
`docs/superpowers/specs/2026-11-29-organic-city-expansion-design.md`. The KL Dusk palette, lighting,
landmark, coast and camera-feel decisions remain in force.

## Intent and why

The authored city was 3150 units wide, but the screen-space fade only reaches about 780 world units
from Central Park. Most of the east and west wings were therefore invisible, while the camera could
still pan across them. The user asked for a better architecture: **the map should define its own
limits instead of the camera wandering over geometry that can never be seen.**

The goal is not a smaller town. It is the smallest authored map whose retained geometry matches what
the fade already shows, with the camera clamp derived from that map.

## Shape: a north–south strip, not a disc

A literal world disc of radius 780 is **not** look-preserving. The fade is a *screen* circle sized by
the projected `+x` rim, so the north rows compress toward the horizon and stay inside the clear core.
Cutting the map to a world disc would drop a hard skyline edge into view.

The retained shape is therefore:

- **Trim columns** east–west to the fade's world reach.
- **Keep every row** so the northern skyline still recedes past the top of the viewport.

## Final extent

| | Before | After |
| --- | --- | --- |
| Grid | 29 × 17 | **15 × 17** (cols −5…9, rows −13…3) |
| Blocks | 493 | **255** |
| Roads | 48 (30 v / 18 h) | **34** (16 v / 18 h) |
| Bounds | 3150 × 1514, centre `(0, −572)` | **1638 × 1514**, centre `(0, −572)` |
| Promenade / beach | 3150 wide | **1638** |
| Ocean | 3350 wide | **1838** |
| Fade | world radius 780, inner 0.62 | **unchanged** |
| Camera target | x ±900, z −700…300 | **x ±420, z −340…300** |

The bounds edge is `±819`, one street beyond the fade radius, so the outermost streets sit inside
the fade at the park's latitude. The north edge stays at `z = −1329`; at the default framing it
projects above the viewport top.

## Source of truth

`src/city/map.ts` owns the map descriptor:

```ts
export const MAP = {
  minCol: -5, maxCol: 9, minRow: -13, maxRow: 3,
  blockWidth: 90, blockDepth: 70, streetWidth: 18,
  firstBlockX: -261, firstBlockZ: -167,
  park: { x: 0, z: -44 },
  fadeRadius: 780, fadeInner: 0.62,
  target: { x: 420, zMin: -340, zMax: 300 },
} as const
```

- `layout.ts` derives `GRID`, `CITY_BOUNDS` and `ROAD_GRID` from it.
- `fade.ts` derives `FADE_WORLD_RADIUS` and `FADE_INNER` from it.
- `camera.ts` derives `CAMERA_LIMITS.target` from `MAP.target`.
- `City.tsx`, `Coast.tsx`, `roadSlabs.ts` and the props already derive their widths from
  `buildCity()`, so the promenade, beach, ocean, ground plane and southern road follow automatically.

## Trimming must not reshuffle the town

Two generators leaked global state and had to be fixed so a trim only removes geometry, never
changes what remains:

1. **Per-block infill.** `buildFabric()` and `buildHouses()` used one global `mulberry32` sequence
   over `city.blocks`. Removing a column shifted every later draw, reshuffling every building in the
   retained town. Both now draw from `blockRandom(seed, block)`, keyed by `col`/`row` and salted
   apart from the block-jitter stream.
2. **Arterial cadence.** Road `kind` was `(index − minCol) % 3`, so trimming a wing reclassified
   streets that were still visible. The cadence is anchored to the authored grid
   (`ARTERIAL_COL_ORIGIN`, `ARTERIAL_ROW_ORIGIN`) instead.

Both behaviours have regression tests that build the same map with columns removed and assert the
retained items are identical.

## Camera inset

`x ±420` keeps the target inside the trimmed town. `zMin −340` holds the north skyline just above the
default viewport top; the old `−700` let the north edge show when panning. `zMax 300` lets the view
settle on the ocean. Zoom and polar ranges are unchanged.

## Accepted trade-off

At extreme combinations — minimum polar with the target panned to a far corner, or steep tilt at the
north corners — the trimmed side can still be glimpsed. The old wings hid those states, but they were
also the invisible geometry this change removes. At the default framing and normal pan/zoom the trim
is not perceptible: rendering the full 29-column grid with the same per-block infill differs from the
15-column map by 0.156% mean pixels, with no 200 × 200 region above 0.8%.

## Non-goals

- No change to the palette, lighting, shadows, landmarks, labels, hover or coast behaviour.
- No new camera modes, no change to zoom or polar limits, no elliptical/world-space fade.
- No external assets, runtime fetches or post-processing.
- Historical specs and plans stay untouched as records.
