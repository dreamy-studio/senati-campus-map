# Catppuccin Latte Light Theme — Design

**Status:** proposed — awaiting approval
**Date:** 2026-12-04
**Supersedes for palette, UI chrome, sky and lighting:**
`docs/superpowers/specs/2026-11-29-kl-dusk-palette-design.md` and the KL Dusk colour table in
`AGENTS.md`. The map extent, deterministic layout, landmarks, coast, camera and fade logic are
unchanged here; the fade itself is covered by
`docs/superpowers/specs/2026-12-04-world-space-fade-design.md`.

## Intent and why

The scene is a dark blue-violet "KL Dusk" night city. The user wants the map and all UI converted to
a light theme in **Catppuccin Latte**, with a **soft pastel architectural-model** look (direction A):
a near-white Latte sky, grey-blue roads and buildings, muted green ground and parks, pale blue
water, exact Latte accents for landmark fills and labels, and darker ink for thin outlines.

This is a single fixed theme, not a light/dark toggle. It also makes the world-space radial fade a
natural pale haze: geometry can dissolve into the Latte sky instead of a dark vignette.

## Goals

- Every colour the app paints comes from Catppuccin Latte or a documented tint of it.
- The map reads as a calm pastel model under flat, shadow-free light, not a saturated illustration.
- Landmark accents, labels, hover and tooltips stay clearly readable on a light background.
- Keep the existing geometry, layout, camera, landing-page behaviour and code-generated assets.

## Non-goals

- No layout, geometry, camera or fade-algorithm change. The fade gets its own spec.
- No dark-mode switch, theme picker or user setting.
- No new fonts, dependencies, images or runtime fetches.
- No 3D shadows, post-processing or tone mapping; the renderer stays flat.

## Constraints

- Desktop only; static hosting; the page never scrolls.
- `PALETTE` in `src/city/palette.ts` stays the single source of truth for scene colours.
- `THEME` in `src/theme.ts` stays the source for UI chrome.
- TypeScript strict; no `any`.
- The 13 landmarks, their names/types and the closed type table do not change.
- Contrast: body/UI text meets WCAG AA on its panel; accent colours are decorative where they are
  too light to be text.

## Approaches considered

- **A. Soft pastel model — chosen.** Neutral `base → crust` sky, `surface`/`overlay` greys for roads
  and buildings, muted green and blue tints for ground and water, exact Latte accents for landmark
  fills/labels and darker Latte-derived ink for thin outlines. Keeps the calm of the current scene
  and lets the pale fog read as haze.
- **B. Latte daylight — rejected.** Same accents, but a saturated pale-blue sky and full-strength
  Latte ocean and parks. More literal, but the large saturated areas compete with the landmark
  accents and lose the flat, quiet character the project already has.
- **C. Hybrid — rejected.** Neutral UI with a blue-leaning sea/sky is a compromise without a clear
  identity; A is the canonical Latte application and the simplest to keep coherent.

Also considered: exact Latte hex everywhere. Rejected for the large surfaces (ground, grass, sand,
sea, glass): a full-strength accent over an ocean-sized area is loud, and exact `sapphire` would make
the sea the most saturated area and share its colour with the `transport` landmark. Also rejected
exact accents for the thin always-on outlines: on pale surfaces several are below 3:1, so the map's
main cue would disappear. The decision is exact tokens for accents, UI and text, documented tints
for the five large surfaces, and a darker ink for thin line work.

## The Latte source tokens used

| Token | Hex | Token | Hex |
| --- | --- | --- | --- |
| `base` | `#eff1f5` | `crust` | `#dce0e8` |
| `surface0` | `#ccd0da` | `surface1` | `#bcc0cc` |
| `surface2` | `#acb0be` | `overlay0` | `#9ca0b0` |
| `overlay1` | `#8c8fa1` | `overlay2` | `#7c7f93` |
| `text` | `#4c4f69` | `subtext1` | `#5c5f77` |
| `blue` | `#1e66f5` | `sapphire` | `#209fb5` |
| `sky` | `#04a5e5` | `teal` | `#179299` |
| `green` | `#40a02b` | `yellow` | `#df8e1d` |
| `peach` | `#fe640b` | `red` | `#d20f39` |
| `pink` | `#ea76cb` | `mauve` | `#8839ef` |
| `lavender` | `#7287fd` | | |

`mantle` (`#e6e9ef`) is used for the district-label pill. Tints below are an sRGB weighted mix of
the two tokens, rounded to a hex triplet; the resulting hex is the fixed value.

## Scene palette (`PALETTE`)

| Token | New value | Role | Source |
| --- | --- | --- | --- |
| `skyTop` | `#eff1f5` | page/sky top | `base` |
| `horizon` | `#dce0e8` | page/sky bottom | `crust` |
| `fog` | `#dce0e8` | radial fade target | `crust` |
| `sun` | `#eff1f5` | directional-light colour and lamp heads | `base` |
| `asphalt` | `#9ca0b0` | road surface | `overlay0` |
| `casing` | `#7c7f93` | road edge/outline | `overlay2` |
| `sidewalk` | `#bcc0cc` | sidewalks and park paths | `surface1` |
| `kerb` | `#7c7f93` | kerbs, rails, fountain ring, lamp poles, benches | `overlay2` |
| `roadMarking` | `#eff1f5` | lane dashes, field lines, goals | `base` |
| `wall` | `#ccd0da` | mid fabric and house bodies | `surface0` |
| `wallShade` | `#bcc0cc` | low fabric, roof units, street furniture, facade ground | `surface1` |
| `glass` | `#a7d4df` | tower bodies and facade windows | `sapphire` 35% / `base` 65% |
| `flatRoof` | `#acb0be` | flat roofs | `surface2` |
| `residentialRoof` | `#b2a5d3` | hip roofs and tree trunks | `mauve` 20% / `surface1` 80% |
| `grass` | `#c9dfc9` | ground plane | `green` 22% / `base` 78% |
| `parkLawn` | `#b2d5ae` | park, field, pocket greens, palm fronds, street-tree canopies | `green` 35% / `base` 65% |
| `sand` | `#ead3b4` | beach | `yellow` 30% / `base` 70% |
| `waterShallow` | `#7acbed` | park fountain | `sky` 50% / `base` 50% |
| `waterDeep` | `#73c0cf` | ocean | `sapphire` 60% / `base` 40% |
| `foam` | `#eff1f5` | shoreline strip | `base` |
| `education` | `#1e66f5` | landmark accent and jacaranda canopies | `blue` |
| `health` | `#d20f39` | landmark accent | `red` |
| `safety` | `#8839ef` | landmark accent | `mauve` |
| `shopping` | `#df8e1d` | landmark accent | `yellow` |
| `food` | `#fe640b` | landmark accent | `peach` |
| `leisure` | `#ea76cb` | landmark accent | `pink` |
| `transport` | `#209fb5` | landmark accent | `sapphire` |
| `sport` | `#179299` | landmark accent | `teal` |
| `park` | `#40a02b` | landmark accent | `green` |
| `community` | `#7287fd` | reserved accent (district/other) | `lavender` |

The ocean is deliberately a tint, not exact `sapphire`: exact would be the largest saturated area in
the scene and would share its colour with the `transport` accent.

`textures.ts` and `fabricGroups.ts` read these tokens directly, so the procedural facade and the
low/mid/tower tones update without code changes. The facade becomes a `surface1` wall with
`#a7d4df` windows and `surface0` sills; the low/mid/tower bodies become `surface1`, `surface0` and
`#a7d4df`. Verify the facade still reads as separate windows at label distance.

`Props.tsx` reuses scene tokens, and two of those reads collide with their background on a light
palette: lamp poles and benches use `wallShade`, the same colour as the `surface1` sidewalk, and palm
fronds/street-tree canopies use `grass`, the same colour as the ground. Retarget those two reads to
`kerb` (`#7c7f93`) and `parkLawn` (`#b2d5ae`). Trunks stay `residentialRoof`, jacaranda canopies stay
`education`, lamp heads stay `sun`. Token selection only; no geometry changes.

### 3D outline ink

The exact accent works for solid fills — the 3D sign, the hover ring, the label stripe, the tooltip
dot — but not for the thin always-on outline. Several accents are only 2.3–3.3:1 on the pale
surfaces, and the idle outline is currently drawn at 0.35 opacity, so the map's main cue would
disappear. Each type therefore gets an `ink` for thin line work: a **30% accent / 70% `text`**
(`#4c4f69`) mix.

| Type | Accent | Ink | Ink on `surface1` |
| --- | --- | --- | --- |
| education | `#1e66f5` | `#3e5693` | 3.91:1 |
| health | `#d20f39` | `#743c5b` | 4.55:1 |
| safety | `#8839ef` | `#5e4891` | 4.11:1 |
| shopping | `#df8e1d` | `#786252` | 3.15:1 |
| food | `#fe640b` | `#81554d` | 3.46:1 |
| leisure | `#ea76cb` | `#7b5b86` | 3.14:1 |
| transport | `#209fb5` | `#3f6780` | 3.34:1 |
| sport | `#179299` | `#3c6377` | 3.56:1 |
| park | `#40a02b` | `#486756` | 3.45:1 |
| community | `#7287fd` | `#576095` | 3.29:1 |

Usage:

- **Idle 3D outline and park outline:** ink at full opacity (was 0.35 accent). The 1 px line stays
  light but clears 3:1 on every common surface.
- **Hovered outline:** switches to the exact accent at full opacity, so hover reads as a colour pop
  as well as the ground ring.
- **3D sign, hover ring, label stripe, tooltip dot:** exact accent. These are solid or large marks;
  the colour is a cue, not text. The label stripe moves from 0.45 to full opacity.
- **Text never uses an accent:** label names, tooltip names and UI copy use `text`/`subtext1`.

`LANDMARK_TYPES` gains an `ink` field; `landmarkVisuals.ts` sets both outline opacities to 1.0;
`Landmarks.tsx` chooses ink when idle and the accent on hover; `Labels.tsx` drops the 0.45 stripe
opacity. This is my call.

## UI chrome (`THEME` and components)

| Token | New value | Role |
| --- | --- | --- |
| `bg` | `#eff1f5` | full-screen overlays (`base`) |
| `panel` | `rgba(239, 241, 245, 0.9)` | chip/tooltip panels (`base` 90%) |
| `panelBorder` | `#acb0be` | panel borders (`surface2`) |
| `text` | `#4c4f69` | primary text (`text`) |
| `muted` | `#5c5f77` | secondary text (`subtext1`, 5.53:1 on base) |
| `accent` | `#1e66f5` | spinner, focus, retry button (`blue`) |

Component rules:

- **Title chip and tooltip:** `base`/90 panel, `surface2` border, `text` primary, `subtext1`
  secondary. Soften `shadow-lg`/`shadow-xl` to the light equivalent (`shadow-md`/`shadow-lg`) if
  they read heavy.
- **Landmark labels:** `base`/95 pill with `text` text and the exact landmark accent as the 3 px
  left stripe at full opacity. Hover ring is `THEME.accent` at 70% (`blue`), replacing the old gold.
- **District label:** `mantle`/95 pill with `text` text; no accent stripe.
- **Tooltip type line:** `subtext1` text preceded by a 6 px dot in the type accent. The type accent
  is **not** used as text: `yellow` (2.31:1), `peach` (2.64:1), `pink` (2.34:1), `sapphire`
  (2.78:1), `green` (2.96:1) and `teal` (3.31:1) are below 4.5:1 on `base`, and the type label is
  12 px. The dot keeps the colour cue; the text stays readable. This is my call.
- **Loading overlay:** `THEME.bg`, spinner `THEME.muted`/`THEME.accent`, text `THEME.muted`.
- **Error overlay:** `base`/95 backdrop, `base` panel with `surface2` border, `text` heading,
  `subtext1` body, icon circle `surface0`; retry button `THEME.accent` with **white** text (`#fff`,
  5.53:1; `base` text would be 4.34:1). Replace the old `bg-white/5` icon circle.
- **App shell:** the `text-white` class becomes `text` (`#4c4f69`) or is removed; only the sr-only
  heading is affected.
- Repeated chrome colours move to `THEME` where practical. Tailwind arbitrary classes that need an
  opacity or ring modifier may keep the literal Latte hex, pinned to this table. Tests should assert
  the stable token/class rather than duplicate a hex in three places.

## Page background and favicon

- `index.css`: `background-color: #eff1f5`; gradient `#eff1f5 → #dce0e8`; body `color: #4c4f69`.
- If the palette lands before the fade removal, `.city-fade`'s endpoint becomes `#dce0e8`; the fade
  spec then deletes the rule and `CityFade`. Do not leave a dark `#30354e` anywhere.
- `index.html` favicon: fill `#1e66f5`, letter white. This is the only file outside `src` with a
  colour.

## Lighting and fog

- `SCENE_LIGHTING.hemisphereSky` → `#eff1f5`; `hemisphereGround` → `#bcc0cc`; `sunColor` stays
  `PALETTE.sun` (`#eff1f5`).
- Keep the current intensities (1.47 / 0.96) as the starting point. The darker palette was raised
  to compensate for low albedo; light albedos will render brighter under the same light. Tune down
  only if surfaces clip, and only in the browser sweep. No shadows, no tone mapping, `flat` stays.
- Fog colour is `PALETTE.fog` (`#dce0e8`). The world-space fade spec replaces the camera-distance
  `fogNear`/`fogFar` with map-derived radii; do not tune the fade here.

## Contrast checks (sRGB, relative luminance)

| Pair | Ratio | Use |
| --- | --- | --- |
| `text` on `base` | 7.06:1 | body/UI text |
| `subtext1` on `base` | 5.53:1 | muted UI text |
| `text` on `surface0` | 5.17:1 | label/tooltip on a grey pill |
| `text` on `mantle` | 6.57:1 | district label |
| white on `blue` | 5.53:1 | retry button |
| `base` on `blue` | 4.34:1 | below AA for 12 px — not used |
| ink on `surface1` | 3.14–4.55:1 | thin always-on outlines |
| exact accent on `base` | 2.31–4.80:1 | decorative fills only, never text |

## Affected areas

- `src/city/palette.ts` and `src/city/palette.test.ts` — new table and expectations.
- `src/theme.ts` and `src/theme.test.ts` — new UI tokens.
- `src/index.css` — body background/text; temporary `.city-fade` endpoint, then removal.
- `index.html` — favicon colour.
- `src/scene/lighting.ts` and `src/scene/lighting.test.ts` — light colours.
- `src/ui/TitleChip.tsx`, `src/ui/Tooltip.tsx`, `src/ui/LoadingOverlay.tsx`,
  `src/ui/ErrorOverlay.tsx`, `src/scene/Labels.tsx`, `src/App.tsx` — light chrome and readable type.
- Tests that pin UI classes/hex: `src/App.test.tsx`, `src/ui/Tooltip.test.tsx`,
  `src/ui/labels.test.tsx` (and `src/scene/CityFade.test.tsx` if it still exists when this lands).
- `src/scene/Landmarks.tsx` — idle outline and park outline use ink; hover outline, ring and sign use
  the exact accent.
- `src/scene/landmarkVisuals.ts` — both outline opacities become 1.0.
- `src/scene/Labels.tsx` — label stripe goes to full opacity.
- `src/scene/Props.tsx` — retarget lamp poles/benches and palm/street-tree canopies as above.
- Docs: replace the fixed-palette table and rule in `AGENTS.md`; update palette/renderer notes in
  `README.md`. Keep the historical KL Dusk spec/plan as history.
- No change needed in `City.tsx`, `Coast.tsx`, `Fabric.tsx`, `Residential.tsx`, `textures.ts` or
  `fabricGroups.ts` — they read `PALETTE`. Verify them visually.

## What is left to the builder

- Confirm the tint hexes by eye in the browser; the table is the target, not a formula to re-derive.
- Confirm the ink outlines and the tinted ocean in the browser. If full-opacity ink reads too heavy,
  lower the outline opacity and re-check the 3:1 floor rather than lightening the ink.
- Tune hemisphere/sun intensity and UI shadow weight after the screenshot sweep; keep the scene
  flat and shadow-free.
- Choose whether the chip/tooltip/overlays use `THEME` inline styles or literal Latte classes; keep
  it consistent and keep the values pinned to this table.
- Run the browser sweep at 1440 × 900, 1280 × 800 and 1920 × 1080 after the world-space fade lands,
  covering the camera extremes, and confirm no dark surface, seam or unreadable accent remains.
- Update `AGENTS.md` and `README.md` so the documented palette matches the code.
