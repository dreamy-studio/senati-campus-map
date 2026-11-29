# Carabayork

A single-screen 3D landing page for **Carabayork**, a fictional coastal town. The scene fills the
viewport: a hand-authored 13 × 9 street grid with 117 blocks and 24 map-style roads, 13 named
landmarks, a central park with a fountain, a football field, zoned residential pockets, varied
deterministic fabric, a palm-lined promenade, a sloping beach and a flat ocean.

There is no map data source. Every building, road, tree, shoreline and label is authored in this
repository or generated in code at runtime; nothing is fetched at page load.

## Visual style

Carabayork reads as a KL Dusk night basemap rendered with restrained 3D masses. The palette uses a
blue-violet background, plum road surfaces with darker casings, cool slate buildings, muted green
parks and deep blue water. Landmark outlines, label bars and the hover tooltip use brighter category
accents; amber highlights the hovered landmark. The CSS gradient, UI chrome, loading overlay and
error overlay follow the same palette, with `NoToneMapping` so the chosen colours reach the screen.

The built-up area continues past the original core on all sides. Landmark, park and field blocks are
fixed; the remaining blocks are classed as mixed fabric or deterministic residential pockets. Mixed
blocks choose a 2 × 2, 3 × 2 or 3 × 3 lot grid, keep one pocket green and fill the rest with low,
mid-rise or rare tower masses. Residential pockets get four low-rise houses each. All geometry is
instanced and static, and lighting is flat and shadow-free: there is no shadow map and no
`castShadow` or `receiveShadow` flag anywhere in the scene.

Roads are drawn as stacked slabs: a dark casing under every street, a lighter surface for each road,
arterial centre dashes, local lane ticks and pale crossing bars at arterial intersections. The coast
is static: a promenade, a sloping beach and one flat ocean plane with a thin shoreline strip. Nothing
in the scene moves except the camera.

## Landmarks

Thirteen landmarks sit in the original 5 × 4 core. Each has an always-on type-coloured outline and a
DOM label. Hovering one brightens its outline, adds a ground ring and shows a name/type tooltip at the
top centre. There is no click interaction and no legend.

- **North row:** School, Public Library, Hospital, Pharmacy, Police Station
- **Second row:** Supermarket, Central Park, Restaurant, Bakery
- **Third row:** Shopping Mall, Cinema, Sports Center
- **Coastal row:** Bus Station

Also in the scene: a **Greater Carabayork** district sign, a scenery football field (no outline or
hover target), and deterministic fabric and houses spreading through the wider grid.

## Controls

| Input | Action |
| --- | --- |
| Left-drag | Pan the camera target across the ground |
| Wheel | Zoom between distance 300 and 2000 |
| Right-drag or Ctrl + left-drag | Rotate horizontally at −0.4°/px (inverted) and tilt vertically at +0.5°/px |

The polar angle is clamped to 8–60°, and the target stays within `x ∈ [-900, 900]`,
`z ∈ [-700, 300]`. The initial view is target `(0, 0, -180)`, azimuth `0`, polar `42°`, distance
`1050`. The page never scrolls. The scene is static apart from camera interaction.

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
| `src/city/types.ts` | `Landmark`, `Block`, classified `Road`, `CityModel` and coast types; closed landmark type union. |
| `src/city/palette.ts` | KL Dusk night palette, landmark type labels and accent colours. |
| `src/city/layout.ts` | Pure 13 × 9 grid, 24 roads and 13 landmark specs; `buildCity()`. |
| `src/city/zoning.ts` | Pure `zoneForBlock()` for civic, park, residential and mixed blocks. |
| `src/city/residential.ts` | Seeded (`20261128`) four-house generator for residential pockets. |
| `src/city/fabric.ts` | Seeded varied-lot fabric buildings, low/mid/tower kinds and pocket greens. |
| `src/city/random.ts` | Shared `mulberry32(seed)` PRNG used by houses and fabric. |
| `src/city/props.ts` | Deterministic palms, trees, lamps and benches derived from city blocks and promenade. |
| `src/city/coast.ts` | Pure promenade → beach → seabed ramp height (`shoreY`). |
| `src/scene/CityCanvas.tsx` | WebGL check, `<Canvas>` setup, scene tree and ready status. |
| `src/scene/City.tsx` | Ground, road hierarchy, sidewalks, pocket greens, park, fountain and football field. |
| `src/scene/roadSlabs.ts` | Pure casing, surface, dash, tick and crossing-bar slab layout. |
| `src/scene/Fabric.tsx` | Instanced low/mid/tower bodies, flat roofs and rooftop units. |
| `src/scene/fabricGroups.ts` | Pure building-class grouping and restrained body tones. |
| `src/scene/Landmarks.tsx` | Landmark masses, signage, outlines, hover raycast and ring. |
| `src/scene/landmarkVisuals.ts` | Outline, sign and ring opacity constants. |
| `src/scene/Residential.tsx` | Instanced houses and hip roofs. |
| `src/scene/Props.tsx` | Instanced palms, trees, lamps and benches. |
| `src/scene/Coast.tsx` | Promenade, railing, sand ramp and a flat ocean with a shoreline strip. |
| `src/scene/Lights.tsx` | Neutral hemisphere light, clear directional sun and fog; no shadows. |
| `src/scene/lighting.ts` | Palette-derived light intensities and wide fog range. |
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
| `docs/superpowers/` | Design specs and implementation plans. |

Pure logic lives in `src/city` and the `.ts` helpers under `src/scene` so it can be unit tested in
jsdom. WebGL rendering is verified by hand in a browser.

## No external data or assets

- No OpenStreetMap, Overpass, GeoJSON, basemap or tiles; no georeferencing.
- No API keys, environment variables, runtime network calls or server functions.
- No downloaded 3D models, image textures or fonts beyond the bundled Inter package. The facade
  texture is drawn on a canvas at runtime; all meshes are code-generated primitives.
- The layout is deterministic: a reload reproduces the same city, zones, houses, fabric, props and
  coast.

## Manual browser checks

These require a real browser with WebGL (jsdom cannot run them). At 1280 × 800, 1440 × 900 and
1920 × 1080:

1. The initial view shows a dense city continuing past the old core on all sides, with ocean and
   beach at the bottom and the park in the centre; the page never scrolls.
2. Road hierarchy reads as map-like dark casings, lighter surfaces, dashes, ticks and arterial
   crossings.
3. All 13 landmarks show outlines and labels; hover brightens one and shows ring and tooltip;
   leaving clears it.
4. Labels stay pinned, hide behind the camera and declutter at maximum zoom-out; all names remain
   in the DOM.
5. Buildings read as flat 3D masses with no visible hard shadows; pocket greens, trees and flat
   coast tones read clearly, and nothing moves except the camera.
6. Left-drag pans, wheel zoom reaches both clamps, right/Ctrl-drag rotates inverted, and vertical
   drag tilts up to the polar limit over the larger extent.
7. Resize keeps the town framed, and Retry works after forcing the error state; no console errors.

## Deploying

Static Vite site: framework preset **Vite**, build command `pnpm build`, output directory `dist`,
install command `pnpm install`. No secrets or server functions are needed.
