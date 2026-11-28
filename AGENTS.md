# AGENTS.md

Project guidance for AI agents and contributors. Read this before touching code.

## What this is

**Carabayork** is a one-screen 3D landing page for a fictional coastal town. A hand-authored,
deterministic city is rendered with React Three Fiber: a 5 × 4 street grid with 13 named
landmarks, a central park, a football field, seeded residential bands, deterministic fabric in the
six empty blocks, a promenade, a beach and a flat ocean. Landmarks carry always-on outlines and DOM
labels; hovering brightens one outline, adds a ground ring and shows a top-centre name/type tooltip.

**Current state:** the rewrite is complete — all 13 landmarks, DOM labels, hover, houses, props,
fabric, coast and water are implemented and unit tested. The scene is static apart from camera
interaction: there is no traffic, no beach play equipment and no water animation.

## Read first

- `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md` — design source of truth.
- `docs/superpowers/plans/2026-11-28-fake-city-3d.md` — implementation plan and task record.

If a change contradicts the spec, stop and raise it rather than silently diverging.

## Stack

Vite 6 · React 19 · TypeScript 5.7 (strict) · Tailwind CSS 4 · Three.js 0.187 ·
`@react-three/fiber` 9.8 · Zustand 5 · Vitest 3 with Testing Library and jsdom · Inter Variable
font. Static hosting on Vercel.

These are the versions declared by `package.json`. Do not add `drei`, a post-processing stack or
new major versions just to match older docs. No lint config; `tsc --noEmit` is the type gate.

## Commands

```bash
pnpm install   # install dependencies
pnpm dev       # local dev server
pnpm test      # Vitest suite (jsdom)
pnpm typecheck # tsc --noEmit
pnpm build     # tsc -b && vite build → dist/
pnpm preview   # serve the production bundle locally
```

There is no `pnpm data` command: there is no data source to refresh.

## Hard rules

- **Desktop only.** No mobile or touch layout work, no coarse-pointer branches.
- **The page never scrolls.** Shell root stays `h-dvh overflow-hidden`; the canvas fills it.
- **Static hosting only.** No API keys, environment variables or server functions.
- **No external assets.** No downloaded 3D models, image textures, fonts beyond the bundled Inter
  package, tiles or runtime network calls. Every mesh and texture is authored in code.
- **Deterministic layout.** `buildCity()` and the props table are fixed; residential houses and
  block fabric use `mulberry32` with seed `20261128`.
- **Closed landmark type table.** `LandmarkType` in `src/city/types.ts` has exactly nine values:
  education, health, safety, shopping, food, leisure, transport, sport and park. Labels and accent
  colours live in `src/city/palette.ts`. Do not invent ad-hoc types or categories.
- **Fixed dark palette.** `PALETTE` in `src/city/palette.ts` is the source of truth. Scene colours
  follow the approved dark GIS design:

  | Token | Value | Token | Value |
  | --- | --- | --- | --- |
  | `skyTop` | `#0f141a` | `horizon` | `#0a0e12` |
  | `fog` | `#0a0e12` | `sun` | `#e8eef5` |
  | `asphalt` | `#1b2027` | `sidewalk` | `#272e36` |
  | `kerb` | `#333b44` | `roadMarking` | `#8d99a6` |
  | `wall` | `#87929d` | `wallShade` | `#5f6a75` |
  | `glass` | `#39434d` | `flatRoof` | `#9aa5af` |
  | `residentialRoof` | `#6b7480` | `grass` | `#1b2a22` |
  | `parkLawn` | `#1e332a` | `sand` | `#3b382f` |
  | `waterShallow` | `#19404d` | `waterDeep` | `#102b35` |
  | `foam` | `#4a6a74` | | |

  Landmark accents: education `#9aa7c7`, health `#d18f8b`, safety `#8f9bab`, shopping `#c8a66b`,
  food `#c58f6b`, leisure `#b989a4`, transport `#6eaaa7`, sport `#91a86f`, park `#6f9a7a`,
  community `#6f97b5`. UI chrome tokens are in `src/theme.ts`.
- **One camera: the overview.** No mode switch, first-person view or pointer lock. The sky is the
  CSS gradient behind a transparent canvas; no skybox geometry.
- **Camera values.** Initial target `(0, 0, 0)`, azimuth `0`, polar `42°`, distance `600`,
  `fov 45`; polar `8–60°`, distance `140–900`, target `x ∈ [-320, 320]`, `z ∈ [-260, 320]`,
  `y = 0`. Left-drag pans, wheel multiplies distance by `exp(deltaY · 0.001)`, right-drag or
  Ctrl-drag rotates at `-0.4°/px` horizontally (inverted) and `+0.5°/px` vertically. Damping is
  applied in `CameraRig.tsx`; math and clamps live in `camera.ts`.
- **Always-on landmark outlines and labels.** No legend, no click-to-select, no selection dialog,
  no search and no user text input. All names come from `buildCity()` and render as React text.
- **TypeScript strict.** No `any` in new code.

## Architecture

| Path | Responsibility |
| --- | --- |
| `src/city/types.ts` | `Vec2`, `Vec3`, `Rect`, `Landmark`, `Block`, `Road`, `Coast`, `CityModel`; closed type union. |
| `src/city/palette.ts` | Palette, landmark type labels and accent colours. Single source of truth for colour. |
| `src/city/layout.ts` | Pure grid, roads, 13 landmark specs and coast/district data; `buildCity()`. |
| `src/city/residential.ts` | Seeded `mulberry32` house generator for the three residential bands. |
| `src/city/fabric.ts` | Deterministic infill buildings and pocket greens for the six empty blocks; `buildFabric()`. |
| `src/city/random.ts` | Shared `mulberry32(seed)` PRNG used by houses and fabric. |
| `src/city/props.ts` | Deterministic palms, jacarandas, street trees, lamps and benches. |
| `src/city/coast.ts` | Pure `shoreY(z)` ramp: promenade `y = 0`, beach down to `-0.8`, seabed `-0.9`. |
| `src/scene/CityCanvas.tsx` | WebGL probe, `<Canvas>` (DPR `[1, 2]`, fov 45), scene tree and status. |
| `src/scene/City.tsx` | Ground plane, instanced roads, markings, sidewalks and pocket greens; park, fountain, field and goals. |
| `src/scene/Fabric.tsx` | Instanced fabric building bodies, flat roofs and rooftop units. |
| `src/scene/Landmarks.tsx` | Masses, signage, `EdgesGeometry` outlines, raycast hover and ground ring. |
| `src/scene/landmarkVisuals.ts` | Palette-independent outline, sign and ring opacity constants. |
| `src/scene/Residential.tsx` | Instanced house bodies and hip roofs. |
| `src/scene/Props.tsx` | Instanced palms, trees, lamps and benches. |
| `src/scene/Coast.tsx` | Promenade and railing, sloped sand plane and a flat ocean with a shoreline strip. |
| `src/scene/Lights.tsx` | Hemisphere light, neutral shadow-casting sun (2048 map), fog. |
| `src/scene/lighting.ts` | Palette-derived neutral light and fog constants. |
| `src/scene/Labels.tsx` | DOM label layer; per-frame projection, declutter and opacity writes. |
| `src/scene/labelBridge.ts` | Imperative channel carrying camera, viewport and anchors to labels. |
| `src/scene/labelLayout.ts` | Pure priority-sorted declutter: two 24 px nudges, then fade. |
| `src/scene/CameraRig.tsx` | Pointer/wheel handlers, damping and per-frame camera writes. |
| `src/scene/camera.ts` | Pure orbit math: `cameraPosition`, `rotate`, `pan`, `zoom`, clamps. |
| `src/scene/projection.ts` | Pure world → screen projection with a behind-camera visibility test. |
| `src/scene/pick.ts` | Pure nearest-landmark id from raycast intersections. |
| `src/scene/webgl.ts` | WebGL availability probe used before mounting `<Canvas>`. |
| `src/scene/textures.ts` | Procedural facade `CanvasTexture`, cloned per repeat. |
| `src/ui/TitleChip.tsx` | Non-interactive "Carabayork" chip, top-left. |
| `src/ui/Tooltip.tsx` | Top-centre name/type tooltip driven by `hoveredId`. |
| `src/ui/LoadingOverlay.tsx` | Loading state shown until `onCreated`. |
| `src/ui/ErrorOverlay.tsx` | WebGL/renderer failure message with a Retry callback. |
| `src/App.tsx` | Full-viewport shell and overlay composition. |
| `src/store.ts` | Zustand store: `sceneStatus`, `sceneError`, `hoveredId`. |
| `src/theme.ts`, `src/index.css` | Dark UI tokens, CSS page gradient, reduced-motion and reduced-transparency rules. |
| `docs/superpowers/` | Design spec in `specs/` and implementation plan in `plans/`. |

Pure logic lives in `src/city` and the `.ts` helpers under `src/scene` so it can be unit tested in
jsdom. Scene composition and interaction glue live in `.tsx` files.

## Gotchas

- **WebGL cannot run in jsdom.** Test the maths, reducers and components: layout, houses, fabric,
  props, coast ramp, camera, projection, declutter, pick and store. Verify rendering, camera feel
  and hover by hand in a real browser.
- **Labels are DOM nodes**, not 3D text. `SceneBridge` publishes the live camera and canvas size
  through `labelBridge`; `Labels.tsx` projects anchors in a `requestAnimationFrame` loop and mutates
  transforms directly. No React state is written per frame. Colliding labels nudge up twice, then
  fade via opacity while staying mounted, so every name remains in the DOM.
- **Hover is a raycast** against meshes whose `userData.landmarkId` matches a landmark. Store writes
  happen only when the id changes; the park uses an invisible footprint plane. `pickLandmark`
  selects the nearest tagged hit.
- **DPR is capped at 2** (`dpr={[1, 2]}`). Props are instanced; there is no post-processing and no
  `drei`. Keep per-frame work in `useFrame` with mutated matrices/uniforms, not React state.
- **The scene is static.** There is no traffic, no beach play equipment and no water animation;
  cars and buses were removed deliberately. `Props` and `Fabric` write instance matrices once in
  `useLayoutEffect`. Only `CameraRig` and `Labels` do per-frame work.
- **Fabric fills only empty blocks.** `buildFabric()` skips any block with a landmark plus the park
  and field blocks, then places a `3 × 2` lot grid with one pocket green. Never place fabric over a
  landmark footprint.
- **No WebGL means no canvas.** `webglAvailable()` gates `<Canvas>`; failure shows the error overlay,
  whose Retry resets status and remounts the canvas via a key in `App.tsx`.
- **The facade texture is generated in code** in `src/scene/textures.ts`; there are no image files.
  Do not add downloaded assets or runtime fetches.
- **Units:** 1 unit = 1 metre, `x` east, `z` south, `y` up; the ocean lies to the south (+z).

## Conventions

- Small, focused modules. One responsibility per file.
- Tailwind for layout; shared colour tokens in `src/city/palette.ts` and `src/theme.ts`.
- Conventional Commits.
- Before claiming a task is done: `pnpm typecheck && pnpm test && pnpm build`, plus the manual
  browser checks listed in `README.md` for that task. Report manual checks as pending when no real
  browser with WebGL is available.
