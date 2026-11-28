# Carabayork

A single-screen 3D landing page for **Carabayork**, a fictional coastal town. The scene fills the
viewport: a hand-authored 5 × 4 street grid, a central park with a fountain, a football field,
low-rise residential bands, deterministic fabric in the six empty blocks, a palm-lined promenade, a
sloping beach and a flat ocean.

There is no map data source. Every building, road, tree, shoreline and label is authored in this
repository or generated in code at runtime; nothing is fetched at page load.

## Visual style

Carabayork is presented as a dark GIS-style 3D basemap: near-black ground and fog, slate roads,
cool grey buildings, muted park green and dark teal water. Landmark outlines and label bars use
restrained accents, and hover is the only strong colour moment. The CSS gradient, UI chrome,
loading overlay and error overlay follow the same dark palette.

The city reads as built-up fabric rather than isolated monuments: every block without a landmark,
the park or the field holds five low-rise buildings and a pocket green, so the grid never shows
empty grey ground. Generic buildings use flat roofs and restrained tones, while the always-on
outlines, labels and hover highlights keep the 13 landmarks legible. The coast is static: a
promenade, a sloping beach and one flat ocean plane with a thin shoreline strip. Nothing in the
scene moves except the camera.

## Landmarks

Thirteen landmarks sit in the grid. Each has an always-on muted type-coloured outline and a DOM
label. Hovering one brightens its outline, adds a ground ring and shows a name/type tooltip at the
top centre. There is no click interaction and no legend.

- **North row:** School, Public Library, Hospital, Pharmacy, Police Station
- **Second row:** Supermarket, Central Park, Restaurant, Bakery
- **Third row:** Shopping Mall, Cinema, Sports Center
- **Coastal row:** Bus Station

Also in the scene: a **Residential Area** district sign, a scenery football field (no outline or
hover target), and deterministic low-rise fabric filling the six blocks without a landmark.

## Controls

| Input | Action |
| --- | --- |
| Left-drag | Pan the camera target across the ground |
| Wheel | Zoom between distance 140 and 900 |
| Right-drag or Ctrl + left-drag | Rotate horizontally at −0.4°/px (inverted) and tilt vertically at +0.5°/px |

The polar angle is clamped to 8–60°, and the target stays within `x ∈ [-320, 320]`,
`z ∈ [-260, 320]`. The initial view is target `(0, 0, 0)`, azimuth `0`, polar `42°`, distance
`600`. The page never scrolls. The scene is static apart from camera interaction.

## Tech stack

- **Framework:** Vite 6 · React 19 · TypeScript 5.7 (strict)
- **3D:** Three.js 0.187 · `@react-three/fiber` 9.8 — no `drei`, no post-processing
- **Styling:** Tailwind CSS 4 · Inter Variable font
- **State:** Zustand 5 (scene status and hover only)
- **Testing:** Vitest 3 · Testing Library · jsdom
- **Deployment:** static site on Vercel; no API keys, environment variables or server functions

## Commands

```bash
pnpm install     # install dependencies
pnpm dev         # local development server
pnpm test        # run the Vitest suite
pnpm typecheck   # tsc --noEmit
pnpm build       # production bundle in dist/
pnpm preview     # serve the production bundle locally
```

There is no data-fetch command: the town is defined in source code. Run
`pnpm typecheck && pnpm test && pnpm build` before calling a change done.

## Structure

| Path | Responsibility |
| --- | --- |
| `src/city/types.ts` | `Landmark`, `Block`, `Road`, `CityModel` and coast types; closed landmark type union. |
| `src/city/palette.ts` | Dark map palette, landmark type labels and accent colours. |
| `src/city/layout.ts` | Pure grid, roads and 13 landmark specs; `buildCity()`. |
| `src/city/residential.ts` | Seeded (`20261128`) low-rise house generator. |
| `src/city/fabric.ts` | Seeded fabric buildings and pocket greens for the six empty blocks. |
| `src/city/random.ts` | Shared `mulberry32(seed)` PRNG used by houses and fabric. |
| `src/city/props.ts` | Deterministic palms, trees, lamps and benches. |
| `src/city/coast.ts` | Pure promenade → beach → seabed ramp height (`shoreY`). |
| `src/scene/CityCanvas.tsx` | WebGL check, `<Canvas>` setup, scene tree and ready status. |
| `src/scene/City.tsx` | Ground, roads, markings, sidewalks, pocket greens, park, fountain and football field. |
| `src/scene/Fabric.tsx` | Instanced fabric building bodies, flat roofs and rooftop units. |
| `src/scene/Landmarks.tsx` | Landmark masses, signage, outlines, hover raycast and ring. |
| `src/scene/landmarkVisuals.ts` | Outline, sign and ring opacity constants. |
| `src/scene/Residential.tsx` | Instanced houses and hip roofs. |
| `src/scene/Props.tsx` | Instanced palms, trees, lamps and benches. |
| `src/scene/Coast.tsx` | Promenade, railing, sand ramp and a flat ocean with a shoreline strip. |
| `src/scene/Lights.tsx` | Hemisphere light, neutral shadow-casting sun and fog. |
| `src/scene/lighting.ts` | Palette-derived neutral light and fog constants. |
| `src/scene/Labels.tsx` | DOM label layer projected from the live camera. |
| `src/scene/labelBridge.ts` | Imperative camera/size bridge between the render loop and labels. |
| `src/scene/labelLayout.ts` | Pure priority-based label decluttering. |
| `src/scene/CameraRig.tsx` | Pointer/wheel handlers and damped camera writes. |
| `src/scene/camera.ts` | Pure orbit math: rotate, pan, zoom, clamp. |
| `src/scene/projection.ts` | Pure world → screen projection with visibility test. |
| `src/scene/pick.ts` | Pure nearest-landmark selection from raycast hits. |
| `src/scene/webgl.ts` | WebGL availability probe. |
| `src/scene/textures.ts` | Procedural canvas facade texture. |
| `src/ui/` | Title chip, tooltip, loading overlay, error overlay with retry. |
| `src/App.tsx` | Full-viewport shell (`h-dvh overflow-hidden`) and overlay composition. |
| `src/store.ts` | Zustand store: `sceneStatus`, `sceneError`, `hoveredId`. |
| `src/theme.ts`, `src/index.css` | Dark UI tokens, CSS page gradient and reduced-motion rules. |
| `docs/superpowers/` | Design spec in `specs/` and implementation plan in `plans/`. |

Pure logic lives in `src/city` and the `.ts` helpers under `src/scene` so it can be unit tested in
jsdom. WebGL rendering is verified by hand in a browser.

## No external data or assets

- No OpenStreetMap, Overpass, GeoJSON, basemap or tiles; no georeferencing.
- No API keys, environment variables, runtime network calls or server functions.
- No downloaded 3D models, image textures or fonts beyond the bundled Inter package. The facade
  texture is drawn on a canvas at runtime; all meshes are code-generated primitives.
- The layout is deterministic: a reload reproduces the same town, houses, fabric, props and coast.

## Manual browser checks

These require a real browser with WebGL (jsdom cannot run them). At 1280 × 800, 1440 × 900 and
1920 × 1080:

1. The initial view reads as a dark map: ocean and beach at the bottom, park in the centre and
   legible landmarks against the dark ground; the page never scrolls.
2. Left-drag pans, wheel zoom reaches both clamps, right/Ctrl-drag rotates inverted, and vertical
   drag tilts up to the polar limit.
3. All 13 landmarks show outlines and labels; hover brightens one and shows ring and tooltip;
   leaving clears it.
4. Labels stay pinned, hide behind the camera and declutter at maximum zoom-out; all names remain
   in the DOM.
5. Pocket greens, trees and flat coast tones read clearly; shadows land; nothing moves except the
   camera; no console errors.
6. Resize keeps the town framed, and Retry works after forcing the error state.

## Deploying

Static Vite site: framework preset **Vite**, build command `pnpm build`, output directory `dist`,
install command `pnpm install`. No secrets or server functions are needed.
