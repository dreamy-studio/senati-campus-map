# World-Space Fade — Design

**Status:** proposed — awaiting approval
**Date:** 2026-12-04
**Supersedes for the fade and camera zoom only:**
`docs/superpowers/specs/2026-12-04-map-extent-design.md` (circular fade and camera inset) and the
fade goal in `docs/superpowers/specs/2026-11-29-organic-city-expansion-design.md`. The Catppuccin
Latte palette and lighting (`2026-12-04-catppuccin-latte-design.md`), landmarks, coast, map extent
and deterministic layout remain in force.

## Intent and why

The fade is computed from the camera: every frame `SceneBridge` projects Central Park through the
live camera to get a screen-space centre and pixel radius, and `CityFade` paints a DOM radial
gradient from transparent to the palette's fog colour (`#30354e` before the Latte conversion,
`#dce0e8` after). Because that radius is in screen pixels, some camera
placements — a far-corner pan with a low tilt — put the trimmed map edge inside the clear core, so
the hard cut becomes visible.

The user wants the fade to live in the map, not in the camera, so no camera placement can expose the
edge. Chosen direction is **B: a fixed world-space radial fog anchored to Central Park, plus a
tighter zoom-out cap** so the round fog boundary never reads as a small island.

## Goals

- Geometry fades by world distance from Central Park, independent of camera. The authored map edge
  can never be seen, at any allowed target, polar, azimuth or distance.
- The default framing keeps the same fade geometry: same park anchor and 780 outer / `0.62` inner
  radius. The fog colour follows `PALETTE.fog` (Latte `crust`, `#dce0e8`).
- Reduce how far the camera can zoom out.
- Keep every landmark label readable, including the district sign.

## Non-goals

- No post-processing stack, no new dependency, no external assets.
- No palette or lighting change here; the Latte theme spec owns those and this spec only consumes
  `PALETTE.fog`. No change to shadows, landmarks, hover, coast, label layout or the 15 × 17 map.
- Not a true image blur. This is the radial fog the user refers to.
- No per-frame React state and no new per-frame work.

## How it works today

- The canvas is transparent; the CSS body paints the sky gradient. After the Latte conversion that is
  `#eff1f5` → `#dce0e8`; before it, `#4a4656` → `#30354e`.
- `Lights` adds a camera-distance `THREE.Fog` (near 1200, far 3000) in `PALETTE.fog`.
- `fade.ts::fadeCircle` projects the park and the world `+x` point at radius 780 to screen and returns
  a centre plus a clamped pixel radius (260–1600).
- `CityFade` writes those values to CSS custom properties; `.city-fade` draws
  `radial-gradient(circle R at x y, transparent 62%, PALETTE.fog 100%)`.
- `Labels` multiplies each label's opacity by `fadeFactor(screenDistance, screenRadius)`.

## Chosen approach — radial fog in world space

Reuse three's fog pipeline, but replace the **view-depth** it normally uses with **world XZ distance
from the park**. Every fog-enabled material — standard, basic and line, instanced or not — then fades
radially.

The distance must be computed **per fragment**, not per vertex. Several large meshes have vertices
only at their corners (the ground and ocean are single 1 × 1 quads; the promenade, rail bars and the
straight southern road are wide boxes). A per-vertex distance would interpolate between far corners
and fog those meshes out entirely, even under the park. Passing the world XZ position as a varying
and taking the distance in the fragment shader is correct and needs no mesh subdivision, so
`City.tsx`, `Coast.tsx` and `roadSlabs.ts` stay untouched.

The ramp stays **linear** — `clamp((distance - fogNear) / (fogFar - fogNear), 0, 1)` — to match the
removed CSS gradient and `fadeFactor`, rather than the stock `smoothstep`.

- New `src/scene/worldFade.ts`:
  - `worldFadeChunks(park)` returns the four replacement strings for `fog_pars_vertex`,
    `fog_vertex`, `fog_pars_fragment` and `fog_fragment`. The vertex side computes the world position
    (honouring `USE_INSTANCING`) into a new `varying vec3 vWorldFogPosition`; the fragment side takes
    the XZ distance from the park and applies the linear ramp to `gl_FragColor`.
  - `installWorldFade()` patches `THREE.ShaderChunk` once, guarded so repeat imports are harmless,
    using `MAP.park`.
  - Export the pure chunk builder so its contents can be unit tested.
- Call `installWorldFade()` before the canvas compiles shaders (module import in `src/main.tsx`).
- Derive fog range from the map in `src/scene/lighting.ts`:
  `fogNear = MAP.fadeRadius * MAP.fadeInner` (≈ 483.6), `fogFar = MAP.fadeRadius` (780), colour
  `PALETTE.fog`. `Lights.tsx` already reads these values.
- Remove `fadeCircle`, `CityFade`, the `.city-fade` rule, `labelBridge.fade`, and the per-frame
  projection in `SceneBridge`.
- Labels fade by **world distance** with a label-specific radius of `MAP.fadeRadius * 1.5`
  (≈ 1170), so the district sign (676 from the park) and every landmark stay fully opaque. Reuse
  `fadeFactor`.
- Camera: `CAMERA_LIMITS.distance.max` from 2000 to **1300** (my call: +24% over the default 1050).
  Tuned after the screenshot sweep if the fog ring reads badly.

### Why the default view is unchanged

At the default framing the screen fade's clear core is 548 px of an 884 px radius — 62% of the
projected 780-unit radius — which is exactly the world inner radius 483.6. At the park's latitude a
world radial fog with the same inner/outer values lands on the same surfaces as today's screen fade.
The two only diverge as the camera moves away from default, which is the bug being fixed.

## Consequences and trade-offs

- The DOM overlay also painted the fog colour over the far sky. Removing it lets the CSS sky gradient
  show at the top corners again. Under Latte the gradient is `#eff1f5` → `#dce0e8` and the fog is
  `#dce0e8`, so the top of the sky is only slightly lighter than the fogged land; that soft
  atmospheric difference is intentional. Verify the horizon seam and, if needed, tune the body
  gradient or `PALETTE.fog` in the Latte spec — do not reintroduce camera-dependent masking.
- At the new 1300 max the view shows more fog ring than at the default; the cap is chosen so the
  boundary does not close into a small island.
- The camera-distance haze is replaced by the radial fade, so there is one fade. North rows beyond
  780 now fade; the skyline inside 780 still recedes past the top of the frame.

## Approaches considered

- **A. Fixed world fade, keep zoom max 2000.** Edges impossible, but zooming out exposes the round
  fog island.
- **B. Fixed world fade + tighter zoom-out cap.** ← chosen. Edges impossible; the cap keeps the
  composition.
- **C. Keep the screen fade and enlarge the map** so the edge always sits outside the clear core. No
  shader work, but the map grows back and the fade stays camera-conditioned.

## Constraints

- Desktop only; static hosting; no external assets; no shadows; TypeScript strict; the page never
  scrolls.
- Deterministic layout and `MAP` as the single source of truth for park anchor and fade radii.
- Shader patch installs once; no per-frame allocation or React state.

## Affected areas

- `src/scene/worldFade.ts` (new) and a `worldFade.test.ts` (all four shader chunks are replaced and
  the fragment ramp is linear).
- `src/main.tsx` — install the shader patch.
- `src/scene/lighting.ts` — radial fog near/far from `MAP`.
- `src/scene/fade.ts` — drop `fadeCircle`; keep `fadeFactor` and the radius constants; add the label
  radius.
- `src/scene/Labels.tsx` — world-distance fade.
- `src/scene/labelBridge.ts` — drop the `fade` field.
- `src/scene/CityCanvas.tsx` — drop projection and fade publishing.
- `src/scene/CityFade.tsx` + `src/App.tsx` — remove the overlay.
- `src/index.css` — remove `.city-fade`. The Latte spec owns the body gradient and `PALETTE.fog`;
  this spec removes the DOM overlay but does not recolour the sky.
- `src/scene/camera.ts` + `camera.test.ts` — new distance max.
- `src/scene/fade.test.ts`, `src/scene/CityFade.test.tsx`, `src/ui/labels.test.tsx` — update or
  replace.

## What is left to the builder

- Exact shader chunk wording and the idempotent install guard.
- Confirm the install call site runs before the first material compile under Vite HMR.
- Screenshot sweep at 1440 × 900, 1280 × 800 and 1920 × 1080 across polar 8–60, azimuth 0/±45/±90 and
  the target corners, to confirm no edge is visible and tune the 1300 cap. This sweep should run
  after both this spec and the Latte spec land, so the haze is judged against the final colours.
- Test scaffolding for the generated shader source.
