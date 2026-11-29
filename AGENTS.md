# AGENTS.md

Project guidance for AI agents and contributors. Read this before touching code.

## What this is

**Carabayork** is a one-screen 3D landing page for a fictional coastal town. A hand-authored,
deterministic city is rendered with React Three Fiber: a 13 × 9 street grid with 117 blocks, 24
map-style roads and 13 named landmarks. Pure zoning distributes mixed fabric and residential
pockets across the whole city; a central park, football field, promenade, beach and flat ocean stay
in place. Landmarks carry always-on outlines and DOM labels; hovering brightens one outline, adds a
ground ring and shows a top-centre name/type tooltip.

**Current state:** the KL Dusk night-palette rewrite is complete — all 13 landmarks, road hierarchy,
zoning, varied fabric, houses, props, coast and water are implemented and unit tested. The renderer
uses `NoToneMapping` with raised neutral lights so the blue-violet palette reaches the screen; it
remains flat and shadow-free. The scene is static apart from camera interaction: there is no traffic,
no beach play equipment and no water animation.

## Read first

- `docs/superpowers/specs/2026-11-29-kl-dusk-palette-design.md` — current design source of truth.
- `docs/superpowers/plans/2026-11-29-kl-dusk-palette.md` — current implementation plan and task record.
- `docs/superpowers/specs/2026-11-28-expanded-dark-city-design.md` — previous expanded-city design, kept as history.
- `docs/superpowers/plans/2026-11-28-expanded-dark-city.md` — previous expanded-city plan, kept as history.
- `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md` — original rewrite spec, kept as history.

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
- **Fixed KL Dusk palette.** `PALETTE` in `src/city/palette.ts` is the source of truth. Scene colours
  follow the approved blue-violet night design:

  | Token | Value | Token | Value |
  | --- | --- | --- | --- |
  | `skyTop` | `#4a4656` | `horizon` | `#30354e` |
  | `fog` | `#30354e` | `sun` | `#f4f4f8` |
  | `asphalt` | `#4c4654` | `casing` | `#22263a` |
  | `sidewalk` | `#585c5f` | `kerb` | `#8d938f` |
  | `roadMarking` | `#c8ccc8` | `wall` | `#585c5f` |
  | `wallShade` | `#3f4053` | `glass` | `#3d5052` |
  | `flatRoof` | `#8d938f` | `residentialRoof` | `#6f6a78` |
  | `grass` | `#30354e` | `parkLawn` | `#3d5052` |
  | `sand` | `#6c6255` | `waterShallow` | `#39556b` |
  | `waterDeep` | `#243b52` | `foam` | `#6f9bb1` |

  Landmark accents: education `#5a8dd6`, health `#e2554a`, safety `#9070e0`, shopping `#f0c070`,
  food `#e69a58`, leisure `#d76ea8`, transport `#49c2b2`, sport `#90d080`, park `#74c28a`,
  community `#8fa6c4`. UI chrome tokens are in `src/theme.ts`.
- **No shadows.** The canvas has no `shadows` flag and no mesh uses `castShadow` or
  `receiveShadow`. `CityCanvas.tsx` sets `flat` for `NoToneMapping`; `Lights.tsx` uses neutral
  hemisphere light and one directional light, with intensities and fog range owned by
  `SCENE_LIGHTING` in `src/scene/lighting.ts`.
- **One camera: the overview.** No mode switch, first-person view or pointer lock. The sky is the
  CSS gradient behind a transparent canvas; no skybox geometry.
- **Camera values.** Initial target `(0, 0, -180)`, azimuth `0`, polar `42°`, distance `1050`,
  `fov 45`; polar `8–60°`, distance `300–2000`, target `x ∈ [-900, 900]`, `z ∈ [-700, 300]`,
  `y = 0`. Left-drag pans, wheel multiplies distance by `exp(deltaY · 0.001)`, right-drag or
  Ctrl-drag rotates at `-0.4°/px` horizontally (inverted) and `+0.5°/px` vertically. Damping is
  applied in `CameraRig.tsx`; math and clamps live in `camera.ts`.
- **Always-on landmark outlines and labels.** No legend, no click-to-select, no selection dialog,
  no search and no user text input. All names come from `buildCity()` and render as React text.
- **TypeScript strict.** No `any` in new code.

## Architecture

| Path | Responsibility |
| --- | --- |
| `src/city/types.ts` | `Vec2`, `Vec3`, `Rect`, `Landmark`, `Block`, `Road` with `kind`, `Coast`, `CityModel`; closed type union. |
| `src/city/palette.ts` | KL Dusk night palette, landmark type labels and accent colours. |
| `src/city/layout.ts` | Pure 13 × 9 grid, 24 classified roads, 13 landmark specs and coast/district data; `buildCity()`. |
| `src/city/zoning.ts` | Pure `zoneForBlock()`: civic, park, residential pockets and mixed blocks. |
| `src/city/residential.ts` | Seeded `mulberry32` generator: four houses per residential pocket. |
| `src/city/fabric.ts` | Deterministic mixed-block infill with varied lot grids, low/mid/tower kinds and pocket greens. |
| `src/city/random.ts` | Shared `mulberry32(seed)` PRNG used by houses and fabric. |
| `src/city/props.ts` | Deterministic palms, jacarandas, street trees, lamps and benches. |
| `src/city/coast.ts` | Pure `shoreY(z)` ramp: promenade `y = 0`, beach down to `-0.8`, seabed `-0.9`. |
| `src/scene/CityCanvas.tsx` | WebGL probe, `<Canvas>` (flat tone mapping, DPR `[1, 2]`, fov 45), scene tree and status. |
| `src/scene/City.tsx` | Ground plane, instanced road hierarchy, sidewalks and pocket greens; park, fountain, field and goals. |
| `src/scene/roadSlabs.ts` | Pure casing, surface, dash, tick and crossing-bar slab layout for map-style roads. |
| `src/scene/fabricGroups.ts` | Pure grouping of fabric buildings by kind and their restrained body tones. |
| `src/scene/Fabric.tsx` | Instanced low/mid/tower bodies, flat roofs and rooftop units. |
| `src/scene/Landmarks.tsx` | Masses, signage, `EdgesGeometry` outlines, raycast hover and ground ring. |
| `src/scene/landmarkVisuals.ts` | Palette-independent outline, sign and ring opacity constants. |
| `src/scene/Residential.tsx` | Instanced house bodies and hip roofs. |
| `src/scene/Props.tsx` | Instanced palms, trees, lamps and benches. |
| `src/scene/Coast.tsx` | Promenade and railing, sloped sand plane and a flat ocean with a shoreline strip. |
| `src/scene/Lights.tsx` | Neutral hemisphere light, clear directional sun and fog; no shadows. |
| `src/scene/lighting.ts` | Neutral light intensities and wide fog range. |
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

- **WebGL cannot run in jsdom.** Test the maths, reducers and components: layout, zoning, houses,
  fabric, road slabs, props, coast ramp, camera, projection, declutter, pick and store. Verify
  rendering, camera feel and hover by hand in a real browser.
- **Labels are DOM nodes**, not 3D text. `SceneBridge` publishes the live camera and canvas size
  through `labelBridge`; `Labels.tsx` projects anchors in a `requestAnimationFrame` loop and mutates
  transforms directly. No React state is written per frame. Colliding labels nudge up twice, then
  fade via opacity while staying mounted, so every name remains in the DOM.
- **Hover is a raycast** against meshes whose `userData.landmarkId` matches a landmark. Store writes
  happen only when the id changes; the park uses an invisible footprint plane. `pickLandmark`
  selects the nearest tagged hit.
- **DPR is capped at 2** (`dpr={[1, 2]}`). Props are instanced; there is no post-processing and no
  `drei`. Keep per-frame work in `useFrame` with mutated matrices/uniforms, not React state.
- **The scene is static and flat-lit.** There is no traffic, no beach play equipment, no water
  animation and no shadow map; cars and buses were removed deliberately. `Props` and `Fabric` write
  instance matrices once in `useLayoutEffect`. Only `CameraRig` and `Labels` do per-frame work.
- **Zoning keeps the generators apart.** `zoneForBlock()` gives park/field blocks priority, then
  landmark blocks, then deterministic residential pockets outside the 5 × 4 core; everything else is
  mixed. `buildFabric()` fills mixed blocks with a 2 × 2, 3 × 2 or 3 × 3 lot grid and one pocket
  green; `buildHouses()` puts four houses in each residential block. Never place either over a
  landmark footprint.
- **Roads are map-style slabs.** `roadSlabs.ts` produces casings, narrower local surfaces, arterial
  centre dashes, local ticks and zebra bars at arterial crossings. `City.tsx` renders one instanced
  mesh per slab type; do not reintroduce service lanes for the removed residential bands.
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
