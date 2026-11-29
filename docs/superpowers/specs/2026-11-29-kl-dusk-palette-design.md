# KL Dusk palette design

**Status:** approved and implemented

## Context

The expanded dark basemap renders almost black in a real browser. Playwright inspection at 1440 × 900 showed dominant canvas pixels at `rgb(1,2,3)` and `rgb(2,3,6)`, while hiding the canvas revealed the intended CSS gradient (`rgb(22,28,35)` → `rgb(18,21,27)`). There are no console errors.

Root cause: dark surface colours are used as `MeshStandardMaterial` albedo **and** as hemisphere/fog light colours. Three.js converts these to linear space and multiplies them, collapsing the render to near-black. A temporary neutral-light diagnostic raised the same geometry to `rgb(50,59,72)` and was reverted.

The user supplied this reference for the target look:

<https://cdn.prod.website-files.com/609ed46055e27a02ffc0749b/6840797b3572e4c2b4b0e0c0_Kuala%20Lumpur_night_mktg%20approved_May%202025.png>

Sampled reference statistics:

- dominant surfaces: `#30354e`, `#4c4654`, `#585c5f`, `#3f4053`, `#3d5052`
- bright neutral/detail: `#8d938f`
- median brightness about 66/255, 95th percentile about 111/255
- sparse saturated accents: amber `#f0c070`, green `#90d080`, violet `#9070e0`, blue `#405070`

The chosen direction is **KL Dusk**: a blue-violet night palette with muted plum/slate surfaces and restrained bright accents.

## Goals

- Replace the current near-black scene with the reference’s mid-dark blue-violet night look.
- Decouple lighting from surface albedo so palette colours reach the screen.
- Keep the 13 landmarks, DOM labels, hover, overview camera and deterministic layout unchanged.
- Keep the page desktop-only, static, shadow-free and free of external assets or dependencies.

## Non-goals

- No new geometry, roads, buildings, props or animation.
- No Mapbox API, tiles, token, network calls, `drei`, post-processing or shadow maps.
- No change to landmark names, count, types or model shapes.
- No exact reproduction of the marketing image; only its colour language.

## Palette

Replace `PALETTE` in `src/city/palette.ts` with these values. The landmark type union stays exactly nine values.

| Token | Current | KL Dusk | Role |
| --- | --- | --- | --- |
| `skyTop` | `#171d24` | `#4a4656` | CSS gradient top, plum haze |
| `horizon` | `#12151b` | `#30354e` | CSS gradient bottom and fog colour |
| `fog` | `#12151b` | `#30354e` | Atmospheric blue-violet fade |
| `sun` | `#e8edf5` | `#f4f4f8` | Near-white directional light |
| `asphalt` | `#2b3340` | `#4c4654` | Plum road surface |
| `casing` | `#10151b` | `#22263a` | Dark road edge |
| `sidewalk` | `#202831` | `#585c5f` | Cool slate paving |
| `kerb` | `#3b4553` | `#8d938f` | Pale stone edge |
| `roadMarking` | `#8492a3` | `#c8ccc8` | Off-white dashes and crossings |
| `wall` | `#4a5664` | `#585c5f` | Mid slate facade |
| `wallShade` | `#39434f` | `#3f4053` | Violet shaded facade |
| `glass` | `#33404d` | `#3d5052` | Muted blue-green glazing |
| `flatRoof` | `#5b6674` | `#8d938f` | Light roof planes |
| `residentialRoof` | `#46515e` | `#6f6a78` | Medium plum-grey roofs |
| `grass` | `#18211d` | `#30354e` | City ground plane |
| `parkLawn` | `#20302a` | `#3d5052` | Park and pocket greens |
| `sand` | `#514a3d` | `#6c6255` | Warm muted beach |
| `waterShallow` | `#193142` | `#39556b` | Shore water |
| `waterDeep` | `#102333` | `#243b52` | Open water |
| `foam` | `#35536a` | `#6f9bb1` | Shoreline strip |

Landmark accents shift toward the reference’s sparse brights while remaining distinct by type:

| Type | Current | KL Dusk |
| --- | --- | --- |
| education | `#5aa9e6` | `#5a8dd6` |
| health | `#ef6f6c` | `#e2554a` |
| safety | `#9b7ede` | `#9070e0` |
| shopping | `#f2b134` | `#f0c070` |
| food | `#f08c5b` | `#e69a58` |
| leisure | `#e56b9f` | `#d76ea8` |
| transport | `#2ec4b6` | `#49c2b2` |
| sport | `#8bc34a` | `#90d080` |
| park | `#63b67d` | `#74c28a` |
| community | `#7aa7c7` | `#8fa6c4` |

## Lighting

Update `SCENE_LIGHTING` in `src/scene/lighting.ts`:

- `hemisphereSky`: neutral near-white `#f4f4f8`, not `PALETTE.horizon`
- `hemisphereGround`: moderate cool bounce `#b9bdcb`, not `PALETTE.asphalt`
- `hemisphereIntensity`: `1.47`
- `sunColor`: `PALETTE.sun`
- `sunIntensity`: `0.96`
- `fogNear`: keep `1200`
- `fogFar`: keep `3000`

Keep the transparent canvas and CSS gradient behind it. Set `flat` on `<Canvas>` so Three.js uses `NoToneMapping` instead of R3F’s default ACES filmic curve. Do not add `scene.background`, shadows or post-processing. These lighting changes are mandatory: without them the new albedo values still multiply/compress down toward black.

## UI chrome

Update `THEME` in `src/theme.ts`, `body` in `src/index.css`, and the hard-coded Tailwind colours in `src/scene/Labels.tsx`:

- `bg`: `#30354e`
- `panel`: `rgba(48, 53, 78, 0.9)`
- `panelBorder`: `#6d6a78`
- `text`: `#f2f3f7`
- `muted`: `#b8becb`
- `accent`: `#f0c070`
- label pill background: `#30354e/90`
- non-landmark label background: `#3d5052/90`
- hover ring: `#f0c070/70`

These changes keep DOM labels legible against the lifted basemap.

## Verification

1. Update the palette, lighting, theme and label colour tests to pin the new values.
2. Run `pnpm typecheck && pnpm test && pnpm build`.
3. In the running Vite server, use global `playwright cli` at 1440 × 900 to:
   - capture a screenshot and sample dominant pixels;
   - confirm no large region remains `rgb(0–10, 0–10, 0–15)`;
   - target median brightness roughly 55–85/255 and visible blue-violet/plum/slate clusters;
   - confirm the 13 labels, hover highlight, road hierarchy, coast and camera controls still work.
4. Because tone mapping can compress albedo, tune the target values only if the screenshot does not land in the sampled range; record any deviation from the table above in the implementation plan.

Manual browser checks count as complete only when performed with the global Playwright CLI against the live server.

## Implemented browser result

Measured at 1440 × 900 after implementation:

- median brightness: **63.3/255** (target 55–85)
- 95th percentile: **118.0/255**
- dominant colours: `rgb(72,75,79)`, `rgb(62,58,70)`, `rgb(41,45,66)`, `rgb(115,120,119)`

These clusters match the reference’s slate, plum and blue-violet ranges. To reach them, the renderer uses `flat` (`NoToneMapping`) and neutral light intensities were raised to `1.47` hemisphere and `0.96` sun; the palette albedo tokens remain the approved KL Dusk values above. The 13 labels, amber hover ring, tooltip, road hierarchy and coast were verified with the global Playwright CLI. No console errors appeared.
