# Dark GIS 3D visual refresh — Design

**Date:** 2026-11-28
**Status:** approved

## Intent

Carabayork already has the right town, landmarks, labels, camera and hover behaviour. The problem is
the visual language: the current bright sky, cream walls, terracotta roofs, cyan water and saturated
category accents read as a stylised game rather than a professional 3D map. The user wants the same
town presented like a dark Google Maps / GIS basemap with extruded buildings: restrained, neutral
and credible as a built environment.

This is a repaint, not a rewrite. Geometry, layout, landmark set, camera maths, pointer handling,
label decluttering, reduced-motion behaviour and the static-hosting constraints stay exactly as they
are.

## Goals

- **G1 — Dark neutral basemap.** The page background, fog and ground read as a near-black charcoal
  GIS canvas. Roads are slate, buildings are cool grey, water is dark teal, park and lawn are muted
  forest green.
- **G2 — Credible 3D massing.** Buildings keep their current extruded forms, parapets, windows and
  shadows, but use neutral wall, glass and roof tones instead of bright cream, sky-blue and
  terracotta.
- **G3 — Restrained landmark identity.** Always-on outlines and labels remain, but use a low-opacity
  neutral base with a small muted type bar. Hover is the only strong colour moment: the outline and
  label brighten to the landmark's type accent, the ground ring appears, and the top-centre tooltip
  shows the name and type.
- **G4 — Maps-like UI chrome.** Title chip, loading overlay, error overlay and tooltip use dark
  translucent panels, thin borders and light grey text, matching the basemap rather than a bright
  sky gradient.
- **G5 — No behavioural drift.** All 13 landmarks, the 5 × 4 grid, seeded houses, props, traffic,
  coast, camera controls and reduced-motion rules continue to work unchanged.

## Non-goals

- No new geometry, no new landmarks, no change to heights, footprints, roads or the coast ramp.
- No camera-mode switch, first-person view, pointer lock, click selection, legend or search.
- No mobile or touch work; the page remains desktop-only and never scrolls.
- No external assets, post-processing, `drei`, runtime fetches, API keys or server code.
- No new dependencies.

## Anti-goals

- A toy-like or gamish result: saturated violet/coral/amber/pink outlines, bright cyan water or a
  blue sky gradient.
- A purely monochrome architectural render where landmark types stop carrying any meaning.
- Bright white road markings or high-contrast labels that make the map feel like a diagram rather
  than a dark basemap.

## Constraints

- The stack and commands stay as recorded in `AGENTS.md`: Vite 6, React 19, TypeScript 5.7 strict,
  Tailwind 4, Three.js 0.187, `@react-three/fiber` 9.8, Zustand 5, Vitest 3.
- `src/city/palette.ts` remains the single source of truth for scene colour. `src/theme.ts` remains
  UI-chrome-only.
- All colour changes are authored in code. No image textures, fonts beyond bundled Inter, downloaded
  models or network calls.
- Determinism and no-per-frame-React-state rules still hold.
- This design supersedes the bright fixed palette and light-sky visual-language section of
  `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md` and the matching hard rule in
  `AGENTS.md`. Those docs must be updated as part of the work rather than silently diverged from.

## Approaches considered

1. **Dark GIS / Google Maps 3D (chosen).** Near-black ground, slate roads, cool grey-white building
   masses, muted green park and dark teal water. Colour is largely reserved for hover. This best
   matches the user's reference and keeps the town professional without losing landmark identity.
2. **Dark base with muted category accents.** The same neutral map, but always-on type-coloured
   outlines and label bars remain visible. Rejected: still reads as a category diagram rather than a
   basemap.
3. **Monochrome architectural.** White and grey masses on near-black. Rejected: clean, but landmark
   types stop carrying meaning and the result feels clinical.

The chosen approach still keeps a subdued type bar on every label; it is the smallest concession to
wayfinding and is not a bright always-on outline.

## Design decisions

### Palette

Replace the current values in `src/city/palette.ts` with this dark map palette:

| Token | Value | Use |
| --- | --- | --- |
| `skyTop` | `#0f141a` | CSS gradient top behind the transparent canvas |
| `horizon` | `#0a0e12` | CSS gradient bottom, hemisphere sky, fog |
| `fog` | `#0a0e12` | Scene fog colour |
| `sun` | `#e8eef5` | Neutral directional light, not warm |
| `asphalt` | `#1b2027` | Road surfaces |
| `sidewalk` | `#272e36` | Sidewalks and paved areas |
| `kerb` | `#333b44` | Kerbs and raised edges |
| `roadMarking` | `#8d99a6` | Dashed centre lines and crossings |
| `wall` | `#87929d` | Landmark and house wall faces |
| `wallShade` | `#5f6a75` | Shaded wall faces and building sides |
| `glass` | `#39434d` | Window grids and glazed bands |
| `flatRoof` | `#9aa5af` | Flat landmark roofs |
| `residentialRoof` | `#6b7480` | House roofs; replaces terracotta |
| `grass` | `#1b2a22` | Inland ground and verges |
| `parkLawn` | `#1e332a` | Central park lawn |
| `sand` | `#3b382f` | Beach |
| `waterShallow` | `#19404d` | Ocean shallow colour |
| `waterDeep` | `#102b35` | Ocean deep colour |
| `foam` | `#4a6a74` | Foam band |

Keep exactly nine landmark types. Use desaturated dark-theme accents for their always-on tint and
hover emphasis:

| Type | Accent |
| --- | --- |
| education | `#9aa7c7` |
| health | `#d18f8b` |
| safety | `#8f9bab` |
| shopping | `#c8a66b` |
| food | `#c58f6b` |
| leisure | `#b989a4` |
| transport | `#6eaaa7` |
| sport | `#91a86f` |
| park | `#6f9a7a` |
| community | `#6f97b5` |

`community` remains available for the district label but is not a new landmark type.

### Lighting and sky

- Replace the blue CSS gradient in `src/index.css` with `linear-gradient(#0f141a 0%, #0a0e12 100%)`.
- Keep the canvas transparent; no skybox geometry.
- Set fog to `#0a0e12` with the existing near/far distances.
- Use a neutral directional light (`#e8eef5`) at lower intensity than today and a hemisphere light
  pairing `#0a0e12` sky with `#1b2027` ground (`PALETTE.asphalt`). Keep shadows, but let them read as soft map shadows
  rather than warm sunlight.

### Landmarks, roads and ground

- Roads, sidewalks, kerbs and markings take their new values from `PALETTE`; no geometry changes.
- Landmark masses use `wall`/`wallShade` faces, `glass` window grids and `flatRoof` roofs. Signage
  bands stay, but use the muted type accent as a thin strip rather than a bright facade.
- Residential houses use `wall`/`wallShade` bodies and `residentialRoof` roofs.
- Ground landmarks such as Central Park keep their outline and invisible hover plane.
- The football field, park paths and fountain keep their geometry, using the muted field/lawn and
  neutral paving colours.

### Labels, hover and UI chrome

- Label chips become dark panels with light grey text and a small muted type bar. Their
  projection, priority, nudging and fade behaviour is unchanged.
- Always-on landmark outlines use the muted type accent at reduced opacity. Hover raises opacity to
  full, brightens the label bar and shows the ground ring and tooltip. No other landmark responds.
- `src/theme.ts` moves to dark UI tokens: panel around `#10151b`, border around `#2a323b`, primary
  text around `#dce4ec`, secondary text around `#8d99a6`, accent around `#6f97b5`.
- Tooltip, title chip, loading overlay and error overlay use those tokens. They remain in the same
  positions with the same text and accessibility behaviour.
- The ocean shader, coastal props and traffic keep their current animation and updated palette
  colours; no shader logic changes beyond uniform values.

## Touched areas

Expected implementation surface, to be confirmed during planning:

- `src/city/palette.ts` — new palette values and accent values.
- `src/index.css` — dark page gradient and text colour.
- `src/theme.ts` — dark UI chrome tokens.
- `src/scene/Lights.tsx` — neutral light and fog.
- `src/scene/Landmarks.tsx`, `src/scene/Labels.tsx` — outline, signage, ring and label styling.
- `src/ui/Tooltip.tsx`, `src/ui/TitleChip.tsx`, `src/ui/LoadingOverlay.tsx`, `src/ui/ErrorOverlay.tsx`
  — dark chrome.
- Scene components that currently hard-code bright colours instead of reading `PALETTE`, if any.
- Existing tests that assert palette values; add a focused palette test if needed.
- `AGENTS.md`, `README.md`, the original design spec and the implementation plan — document the new
  visual source of truth.

## Tests and verification

- Keep the existing verification gate: `pnpm typecheck && pnpm test && pnpm build`.
- Update assertions that depend on old colour values. Test only pure/value-level changes; WebGL
  appearance stays a manual browser check.
- Manual checks must be extended to confirm the dark look at 1280 × 800, 1440 × 900 and 1920 × 1080,
  plus hover contrast, label readability, water/park tone and the loading/error overlays. If no real
  WebGL browser is available, report these as pending rather than passed.

## What is left to the builder

- Identify every hard-coded bright colour in scene and UI code and replace it with the new tokens.
- Decide whether to rename `terracotta` to `residentialRoof` in code and docs; the design prefers the
  clearer name.
- Turn this design into an executable implementation plan and carry it out task by task.
