# Catppuccin Latte Theme and World-Space Fade Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Convert Carabayork from the dark KL Dusk palette to the light Catppuccin Latte theme, then replace the camera-dependent DOM fade with a world-space radial fog anchored to Central Park.

**Architecture:** Two ordered phases. First swap `PALETTE`, `THEME`, lighting, UI chrome, page CSS and the landmark/prop tone reads to Latte values (adding a darker `ink` for thin 3D outlines). Then patch three.js's fog shader chunks so fog is computed per fragment from world XZ distance to the park, derive the fog range and label attenuation from `MAP`, and delete the screen-space fade overlay, `fadeCircle`, the label-bridge fade channel and the `.city-fade` rule.

**Tech Stack:** Vite 8 · React 19 · TypeScript 7 strict · Three.js 0.187 · `@react-three/fiber` 9.8 · Zustand 5 · Vitest 5 + Testing Library + jsdom.

**Specs:**
- `docs/superpowers/specs/2026-12-04-catppuccin-latte-design.md`
- `docs/superpowers/specs/2026-12-04-world-space-fade-design.md`

## Global Constraints

- Desktop only; no mobile, touch or coarse-pointer branches.
- The page never scrolls; the app shell stays `h-dvh overflow-hidden` and the canvas fills it.
- Static hosting only: no API keys, environment variables, server functions or runtime fetches.
- No external assets: every mesh and texture is authored in code.
- Deterministic layout; do not change `buildCity()`, the seeds or the block/road identities.
- No shadows, post-processing or tone mapping. `CityCanvas` keeps `flat` (`NoToneMapping`).
- TypeScript strict; no `any` in new code.
- `PALETTE` (`src/city/palette.ts`) is the source of truth for scene colours; `THEME` (`src/theme.ts`) for UI chrome.
- The landmark type table stays closed at nine values; do not add types.
- Scene fog colour is `#dce0e8`; page gradient is `#eff1f5 → #dce0e8`; UI accent is `#1e66f5`.
- Radial fade range: `fogNear = MAP.fadeRadius * MAP.fadeInner` (483.6), `fogFar = MAP.fadeRadius` (780). Label fade radius: `MAP.fadeRadius * 1.5` (1170).
- Camera zoom-out cap: `1300`. Initial camera is unchanged.
- **Do not commit anything.** The map-extent work is already uncommitted; leave every change in the working tree. Do not touch untracked `.codegraph/`, `.superpowers/`, `city.jpeg` or `data-for-panels`.
- Final gate for every task: `pnpm typecheck && pnpm test`; the whole plan ends with `pnpm build` too.

## Review Focus

- **A pale accent used for a thin idle outline** (`shopping` `#df8e1d`, `leisure` `#ea76cb`, `food` `#fe640b`) on a pale wall: the outline must stay visible. Pinned by the ink values in Task 1 and the ink selector in Task 3.
- **The 12 px tooltip type line** in an accent colour: yellow/peach/pink are below 4.5:1 on `base`. Pinned by the muted-text + accent-dot test in Task 2.
- **A large 1 × 1 quad** (ground, ocean, promenade) fogging out completely: the distance must be per fragment, not per vertex. Pinned by the fragment-shader test in Task 4.
- **The map corner at maximum zoom-out and low polar**: no rectangular edge or small fog island. Pinned by the 1300 cap (Task 5), removal of the DOM overlay (Task 6) and the browser sweep (Task 7).
- **Lamps, benches and tree canopies** disappearing into the sidewalk/grass tone. Pinned by `PROP_TONES` in Task 3.

---

## File Structure

**Create**
- `src/scene/worldFade.ts` — pure fog-chunk builder and one-shot `ShaderChunk` installer.
- `src/scene/worldFade.test.ts` — pins the four chunks and the idempotent install.
- `src/scene/propTones.ts` — pure prop colour map, so token choices are testable.
- `src/scene/propTones.test.ts` — asserts props stay off sidewalk/grass.
- `src/scene/landmarkVisuals.test.ts` — pins the idle-ink / hover-accent outline rule.

**Modify**
- `src/city/palette.ts`, `src/city/palette.test.ts`
- `src/scene/lighting.ts`, `src/scene/lighting.test.ts`
- `src/theme.ts`, `src/theme.test.ts`
- `src/index.css`, `index.html`
- `src/ui/TitleChip.tsx`, `src/ui/Tooltip.tsx`, `src/ui/ErrorOverlay.tsx`, `src/App.tsx`
- `src/App.test.tsx`, `src/ui/Tooltip.test.tsx`, `src/ui/labels.test.tsx`
- `src/scene/Landmarks.tsx`, `src/scene/landmarkVisuals.ts`, `src/scene/Labels.tsx`, `src/scene/Props.tsx`
- `src/scene/fade.ts`, `src/scene/fade.test.ts`
- `src/scene/labelBridge.ts`, `src/scene/CityCanvas.tsx`
- `src/scene/camera.ts`, `src/scene/camera.test.ts`
- `src/main.tsx`
- `AGENTS.md`, `README.md`

**Delete**
- `src/scene/CityFade.tsx`
- `src/scene/CityFade.test.tsx`

---

### Task 1: Latte scene palette, landmark ink and lighting

**Files:**
- Modify: `src/city/palette.ts`, `src/city/palette.test.ts`
- Modify: `src/scene/lighting.ts`, `src/scene/lighting.test.ts`
- Test: `src/city/palette.test.ts`, `src/scene/lighting.test.ts`

**Interfaces:**
- Produces: `PALETTE` with every token set to the Latte value asserted below.
- Produces: `LANDMARK_TYPES: Record<LandmarkType, { label: string; color: string; ink: string }>`.
- Produces: `SCENE_LIGHTING.hemisphereSky = '#eff1f5'`, `hemisphereGround = '#bcc0cc'`, `sunColor = PALETTE.sun`; fog values stay `1200`/`3000` until Task 5.
- `community` stays in `PALETTE` (`#7287fd`) but has no `LANDMARK_TYPES` entry because it is not a `LandmarkType`.

- [ ] **Step 1: Replace the palette and lighting tests**

`src/city/palette.test.ts`:

```ts
import { LANDMARK_TYPES, PALETTE } from './palette'

it('uses the Catppuccin Latte palette', () => {
  expect(PALETTE).toMatchObject({
    skyTop: '#eff1f5',
    horizon: '#dce0e8',
    fog: '#dce0e8',
    sun: '#eff1f5',
    asphalt: '#9ca0b0',
    casing: '#7c7f93',
    sidewalk: '#bcc0cc',
    kerb: '#7c7f93',
    roadMarking: '#eff1f5',
    wall: '#ccd0da',
    wallShade: '#bcc0cc',
    glass: '#a7d4df',
    flatRoof: '#acb0be',
    residentialRoof: '#b2a5d3',
    grass: '#c9dfc9',
    parkLawn: '#b2d5ae',
    sand: '#ead3b4',
    waterShallow: '#7acbed',
    waterDeep: '#73c0cf',
    foam: '#eff1f5',
  })
})

it('does not expose the old terracotta token', () => {
  expect(PALETTE).not.toHaveProperty('terracotta')
})

it('keeps the documented community accent available', () => {
  expect(PALETTE.community).toBe('#7287fd')
})

it('maps exactly nine landmark types to Latte accents and ink', () => {
  expect(Object.keys(LANDMARK_TYPES)).toHaveLength(9)
  expect(LANDMARK_TYPES).toMatchObject({
    education: { color: '#1e66f5', ink: '#3e5693' },
    health: { color: '#d20f39', ink: '#743c5b' },
    safety: { color: '#8839ef', ink: '#5e4891' },
    shopping: { color: '#df8e1d', ink: '#786252' },
    food: { color: '#fe640b', ink: '#81554d' },
    leisure: { color: '#ea76cb', ink: '#7b5b86' },
    transport: { color: '#209fb5', ink: '#3f6780' },
    sport: { color: '#179299', ink: '#3c6377' },
    park: { color: '#40a02b', ink: '#486756' },
  })
})
```

`src/scene/lighting.test.ts`:

```ts
import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

it('uses Latte lighting so the pastel palette reaches the screen', () => {
  expect(SCENE_LIGHTING).toEqual({
    hemisphereSky: '#eff1f5',
    hemisphereGround: '#bcc0cc',
    hemisphereIntensity: 1.47,
    sunColor: PALETTE.sun,
    sunIntensity: 0.96,
    fogNear: 1200,
    fogFar: 3000,
  })
})
```

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `pnpm test src/city/palette.test.ts src/scene/lighting.test.ts`
Expected: FAIL on the old KL Dusk hexes.

- [ ] **Step 3: Implement the palette and lighting tokens**

- Replace every value in `PALETTE` with the hex asserted in the test; keep the existing key order.
- Extend the `LANDMARK_TYPES` value type to `{ label: string; color: string; ink: string }`, then add `ink` to each of the nine entries using the value asserted in the test; keep each `color` pointing at its `PALETTE` token.
- `textures.ts` and `fabricGroups.ts` need no edit; they read `PALETTE`. The facade becomes a `surface1` wall with `#a7d4df` windows and `surface0` sills; check it still reads as separate windows in the Task 7 sweep.
- In `SCENE_LIGHTING`, set `hemisphereSky: '#eff1f5'` and `hemisphereGround: '#bcc0cc'`; keep `sunColor: PALETTE.sun` and both intensities. Do not change `fogNear`/`fogFar` yet.

- [ ] **Step 4: Run the tests to confirm they pass**

Run: `pnpm test src/city/palette.test.ts src/scene/lighting.test.ts`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

---

### Task 2: Light UI chrome, page background and favicon

**Files:**
- Modify: `src/theme.ts`, `src/theme.test.ts`
- Modify: `src/index.css`, `index.html`
- Modify: `src/ui/TitleChip.tsx`, `src/ui/Tooltip.tsx`, `src/ui/ErrorOverlay.tsx`, `src/App.tsx`
- Test: `src/App.test.tsx`, `src/ui/Tooltip.test.tsx`

**Interfaces:**
- Consumes: `THEME` (Task 1 has no dependency on it, but the new tokens are used here).
- Produces: `THEME = { bg: '#eff1f5', panel: 'rgba(239, 241, 245, 0.9)', panelBorder: '#acb0be', text: '#4c4f69', muted: '#5c5f77', accent: '#1e66f5' }`.
- Produces: `data-testid="tooltip-type-dot"` on the tooltip's accent dot.

- [ ] **Step 1: Replace the UI tests**

`src/theme.test.ts`:

```ts
import { THEME } from './theme'

it('uses Catppuccin Latte UI chrome tokens', () => {
  expect(THEME).toEqual({
    bg: '#eff1f5',
    panel: 'rgba(239, 241, 245, 0.9)',
    panelBorder: '#acb0be',
    text: '#4c4f69',
    muted: '#5c5f77',
    accent: '#1e66f5',
  })
})
```

In `src/App.test.tsx`, replace the Retry style test and the last two chrome tests with:

```ts
it('uses readable text on the Retry button', () => {
  useAppStore.setState({ sceneStatus: 'error', sceneError: 'No WebGL' })
  render(<App />)
  expect(screen.getByRole('button', { name: /retry/i })).toHaveStyle({
    color: '#fff',
    backgroundColor: THEME.accent,
  })
})

it('uses Latte chrome on the title chip', () => {
  render(<App />)
  const chip = screen.getByTestId('title-chip')
  expect(chip).toHaveClass('bg-[#eff1f5]/90')
  expect(chip.children[0]).toHaveClass('text-[#4c4f69]')
  expect(chip.children[1]).toHaveClass('text-[#5c5f77]')
})

it('uses Latte chrome on the error overlay', () => {
  useAppStore.setState({ sceneStatus: 'error', sceneError: 'No WebGL' })
  render(<App />)
  const overlay = screen.getByTestId('error-overlay')
  const panel = screen.getByText('3D view unavailable').parentElement
  expect(overlay).toHaveClass('bg-[#eff1f5]/95')
  expect(panel).toHaveClass('border-[#acb0be]', 'bg-[#eff1f5]')
  expect(screen.getByText('3D view unavailable')).toHaveClass('text-[#4c4f69]')
  expect(screen.getByText('No WebGL')).toHaveClass('text-[#5c5f77]')
})
```

In `src/ui/Tooltip.test.tsx`, replace the last test with:

```ts
it('shows the type in muted text with an accent dot', () => {
  useAppStore.getState().setHovered('hospital')
  render(<Tooltip />)
  const type = screen.getByText('Health')
  expect(type).toHaveClass('text-[#5c5f77]')
  expect(screen.getByTestId('tooltip-type-dot')).toHaveStyle({
    backgroundColor: LANDMARK_TYPES.health.color,
  })
  expect(screen.getByTestId('tooltip').firstChild).toHaveClass(
    'border-[#acb0be]',
    'bg-[#eff1f5]/90',
    'text-[#4c4f69]',
  )
})
```

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `pnpm test src/theme.test.ts src/App.test.tsx src/ui/Tooltip.test.tsx`
Expected: FAIL on the old chrome hexes and the missing dot test id.

- [ ] **Step 3: Implement the light chrome**

- `src/theme.ts`: set the six tokens to the values asserted in `theme.test.ts`.
- `src/index.css`: body `background-color: #eff1f5`, `background-image: linear-gradient(#eff1f5 0%, #dce0e8 100%)`, `color: #4c4f69`. Change the temporary `.city-fade` endpoint to `#dce0e8` (Task 6 deletes the rule).
- `src/ui/TitleChip.tsx`: `bg-[#30354e]/90` → `bg-[#eff1f5]/90`; title `text-[#f2f3f7]` → `text-[#4c4f69]`; subtitle `text-[#b8becb]` → `text-[#5c5f77]`.
- `src/ui/Tooltip.tsx`: panel `border-[#6d6a78]` → `border-[#acb0be]`, `bg-[#30354e]/90` → `bg-[#eff1f5]/90`, `text-[#f2f3f7]` → `text-[#4c4f69]`. Replace the type line with muted text plus a 6 px dot:

```tsx
<div className="mt-0.5 text-xs font-medium text-[#5c5f77]">
  <span
    data-testid="tooltip-type-dot"
    aria-hidden="true"
    className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
    style={{ backgroundColor: type.color }}
  />
  {type.label}
</div>
```

- `src/ui/ErrorOverlay.tsx`: backdrop `bg-[#30354e]/95` → `bg-[#eff1f5]/95`; panel `border-[#6d6a78] bg-[#30354e]` → `border-[#acb0be] bg-[#eff1f5]`; icon circle `bg-white/5 text-[#f2f3f7]` → `bg-[#ccd0da] text-[#4c4f69]`; heading `text-[#f2f3f7]` → `text-[#4c4f69]`; body `text-[#b8becb]` → `text-[#5c5f77]`; button `color: THEME.bg` → `color: '#fff'`.
- `src/App.tsx`: remove `text-white` from the shell class (body colour handles text).
- `index.html`: change the favicon fill from `%235aa9e6` to `%231e66f5`; leave the white letter.
- `src/ui/LoadingOverlay.tsx`: no edit; it already reads `THEME`, so the new tokens apply.

- [ ] **Step 4: Run the tests to confirm they pass**

Run: `pnpm test src/theme.test.ts src/App.test.tsx src/ui/Tooltip.test.tsx`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

---

### Task 3: Landmark ink outlines, light labels and prop tones

**Files:**
- Modify: `src/scene/landmarkVisuals.ts`
- Modify: `src/scene/Landmarks.tsx`
- Modify: `src/scene/Labels.tsx`
- Modify: `src/scene/Props.tsx`
- Create: `src/scene/propTones.ts`, `src/scene/propTones.test.ts`, `src/scene/landmarkVisuals.test.ts`
- Test: `src/ui/labels.test.tsx`, `src/scene/propTones.test.ts`, `src/scene/landmarkVisuals.test.ts`

**Interfaces:**
- Consumes: `LANDMARK_TYPES[type].ink` from Task 1.
- Produces: `PROP_TONES` with the keys and values asserted below.
- Produces: `outlineColor(type: LandmarkType, hovered: boolean): string` from `landmarkVisuals.ts`.
- `LANDMARK_VISUALS.idleOutlineOpacity` becomes `1`.

- [ ] **Step 1: Replace the label and prop tests**

In `src/ui/labels.test.tsx`, replace the second and third tests with:

```ts
it('gives the type bar full-strength colour and a blue hover ring', () => {
  const { rerender } = render(<Labels />)
  const hospital = screen.getByText('Hospital')
  const bar = hospital.querySelector('span')
  expect(bar).toHaveStyle({
    backgroundColor: LANDMARK_TYPES.health.color,
    opacity: '1',
  })

  act(() => useAppStore.getState().setHovered('hospital'))
  rerender(<Labels />)
  expect(bar).toHaveStyle({ opacity: '1' })
  expect(hospital).toHaveClass('ring-[#1e66f5]/70')
})

it('uses Latte pill backgrounds', () => {
  const { container } = render(<Labels />)
  expect(container.querySelector('[data-label-id="hospital"]')).toHaveClass('bg-[#eff1f5]/90')
  expect(container.querySelector('[data-label-id="district"]')).toHaveClass('bg-[#e6e9ef]/90')
})
```

`src/scene/landmarkVisuals.test.ts`:

```ts
import { LANDMARK_TYPES } from '../city/palette'
import { outlineColor } from './landmarkVisuals'

it('uses ink when idle and the exact accent on hover', () => {
  expect(outlineColor('shopping', false)).toBe(LANDMARK_TYPES.shopping.ink)
  expect(outlineColor('shopping', true)).toBe(LANDMARK_TYPES.shopping.color)
})
```

`src/scene/propTones.test.ts`:

```ts
import { PALETTE } from '../city/palette'
import { PROP_TONES } from './propTones'

it('keeps props off the sidewalk and grass tones', () => {
  expect(PROP_TONES).toEqual({
    palmTrunk: PALETTE.residentialRoof,
    frond: PALETTE.parkLawn,
    treeTrunk: PALETTE.residentialRoof,
    treeCanopy: PALETTE.parkLawn,
    jacarandaTrunk: PALETTE.residentialRoof,
    jacarandaCanopy: PALETTE.education,
    lampPole: PALETTE.kerb,
    lampHead: PALETTE.sun,
    bench: PALETTE.kerb,
  })
  expect(PROP_TONES.lampPole).not.toBe(PALETTE.sidewalk)
  expect(PROP_TONES.frond).not.toBe(PALETTE.grass)
})
```

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `pnpm test src/ui/labels.test.tsx src/scene/propTones.test.ts src/scene/landmarkVisuals.test.ts`
Expected: FAIL — old label classes/opacities and missing `propTones`/`outlineColor`.

- [ ] **Step 3: Implement ink outlines, Latte pills and prop tones**

- `src/scene/landmarkVisuals.ts`: set `idleOutlineOpacity: 1`; import `LANDMARK_TYPES` and the `LandmarkType` type; export:

```ts
export function outlineColor(type: LandmarkType, hovered: boolean): string {
  const entry = LANDMARK_TYPES[type]
  return hovered ? entry.color : entry.ink
}
```

- `src/scene/Landmarks.tsx`:
  - `MassLandmark`: keep `const color = LANDMARK_TYPES[type].color` for the sign and ring. For the `<lineSegments>` outline, use `outlineColor(type, hovered)`.
  - `ParkLandmark`: use `outlineColor(landmark.type, hovered)` for the `<lineLoop>` outline; the hover ring keeps the accent.
  - Sign, roof, bus canopy and all geometry stay as they are.
- `src/scene/Labels.tsx`: landmark pill `bg-[#30354e]/90 … text-[#f2f3f7]` → `bg-[#eff1f5]/90 … text-[#4c4f69]`; district pill `bg-[#3d5052]/90 … text-[#f2f3f7]` → `bg-[#e6e9ef]/90 … text-[#4c4f69]`; hover ring `ring-[#f0c070]/70` → `ring-[#1e66f5]/70`; stripe `opacity: highlighted ? LANDMARK_VISUALS.hoverOutlineOpacity : 0.45` → `opacity: 1`, then remove the now-unused `LANDMARK_VISUALS` import.
- `src/scene/propTones.ts`:

```ts
import { PALETTE } from '../city/palette'

export const PROP_TONES = {
  palmTrunk: PALETTE.residentialRoof,
  frond: PALETTE.parkLawn,
  treeTrunk: PALETTE.residentialRoof,
  treeCanopy: PALETTE.parkLawn,
  jacarandaTrunk: PALETTE.residentialRoof,
  jacarandaCanopy: PALETTE.education,
  lampPole: PALETTE.kerb,
  lampHead: PALETTE.sun,
  bench: PALETTE.kerb,
} as const
```

- `src/scene/Props.tsx`: replace the nine `color={PALETTE.*}` props with `color={PROP_TONES.*}` using the same roles; remove the now-unused `PALETTE` import.

- [ ] **Step 4: Run the tests to confirm they pass**

Run: `pnpm test src/ui/labels.test.tsx src/scene/propTones.test.ts src/scene/landmarkVisuals.test.ts`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

---

### Task 4: World-space fog shader module

**Files:**
- Create: `src/scene/worldFade.ts`, `src/scene/worldFade.test.ts`
- Modify: `src/main.tsx`
- Test: `src/scene/worldFade.test.ts`

**Interfaces:**
- Produces:

```ts
export interface WorldFadeChunks {
  parsVertex: string
  vertex: string
  parsFragment: string
  fragment: string
}

export function worldFadeChunks(park: { x: number; z: number }): WorldFadeChunks
export function installWorldFade(): void
```

- `installWorldFade()` patches `ShaderChunk.fog_pars_vertex`, `fog_vertex`, `fog_pars_fragment` and `fog_fragment` once, using `MAP.park`.

- [ ] **Step 1: Write the failing shader tests**

`src/scene/worldFade.test.ts`:

```ts
import { ShaderChunk } from 'three'
import { installWorldFade, worldFadeChunks } from './worldFade'

it('builds chunks that measure world XZ distance from the park', () => {
  const chunks = worldFadeChunks({ x: 0, z: -44 })
  expect(chunks.parsVertex).toContain('varying vec3 vWorldFogPosition;')
  expect(chunks.vertex).toContain('vWorldFogPosition')
  expect(chunks.vertex).toContain('#ifdef USE_INSTANCING')
  expect(chunks.parsFragment).toContain('varying vec3 vWorldFogPosition;')
  expect(chunks.parsFragment).toContain('uniform float fogNear;')
  expect(chunks.parsFragment).toContain('uniform float fogFar;')
  expect(chunks.fragment).toContain('vec2(0.0, -44.0)')
  expect(chunks.fragment).toContain('length(vWorldFogPosition.xz')
  expect(chunks.fragment).toContain('clamp(')
  expect(chunks.fragment).not.toContain('smoothstep')
})

it('embeds any park position', () => {
  expect(worldFadeChunks({ x: 12.5, z: 30 }).fragment).toContain('vec2(12.5, 30.0)')
})

it('patches all four fog chunks once', () => {
  const stock = {
    parsVertex: ShaderChunk.fog_pars_vertex,
    vertex: ShaderChunk.fog_vertex,
    parsFragment: ShaderChunk.fog_pars_fragment,
    fragment: ShaderChunk.fog_fragment,
  }

  installWorldFade()
  expect(ShaderChunk.fog_pars_vertex).not.toBe(stock.parsVertex)
  expect(ShaderChunk.fog_vertex).not.toBe(stock.vertex)
  expect(ShaderChunk.fog_pars_fragment).not.toBe(stock.parsFragment)
  expect(ShaderChunk.fog_fragment).not.toBe(stock.fragment)
  expect(ShaderChunk.fog_vertex).toContain('vWorldFogPosition')

  const patched = { ...ShaderChunk }
  installWorldFade()
  expect(ShaderChunk.fog_pars_vertex).toBe(patched.fog_pars_vertex)
  expect(ShaderChunk.fog_vertex).toBe(patched.fog_vertex)
  expect(ShaderChunk.fog_pars_fragment).toBe(patched.fog_pars_fragment)
  expect(ShaderChunk.fog_fragment).toBe(patched.fog_fragment)
})
```

- [ ] **Step 2: Run the test to confirm it fails**

Run: `pnpm test src/scene/worldFade.test.ts`
Expected: FAIL — `worldFade.ts` does not exist.

- [ ] **Step 3: Implement `worldFade.ts` and install it**

`src/scene/worldFade.ts`:

- Import `ShaderChunk` from `three` and `MAP` from `../city/map`.
- `worldFadeChunks(park)` returns the four strings:
  - `parsVertex`: declares `varying vec3 vWorldFogPosition;` under `#ifdef USE_FOG`.
  - `vertex`: under `#ifdef USE_FOG`, computes the world position from `transformed`; when `USE_INSTANCING` is defined multiply by `instanceMatrix` first, then `modelMatrix`; writes `.xyz` to `vWorldFogPosition`.
  - `parsFragment`: declares `varying vec3 vWorldFogPosition;`, `uniform vec3 fogColor;`, `uniform float fogNear;`, `uniform float fogFar;` under `#ifdef USE_FOG`.
  - `fragment`: under `#ifdef USE_FOG`, `float fogDistance = length(vWorldFogPosition.xz - vec2(<park.x>, <park.z>));`, then `float fogFactor = clamp((fogDistance - fogNear) / (fogFar - fogNear), 0.0, 1.0);`, then `gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);`. Format the park with one decimal place so `{ x: 0, z: -44 }` becomes `vec2(0.0, -44.0)`.
- `installWorldFade()` uses a module-level `installed` flag; on first call it assigns the four chunks to `ShaderChunk.*` using `worldFadeChunks(MAP.park)`.
- `src/main.tsx`: import `installWorldFade` and call it once at module scope, before `createRoot(...).render(...)`.
- Confirm under `pnpm dev` that a reload still shows the radial fade. If a later hot update drops it, the install guard is being bypassed; fix that before moving on rather than re-patching per render.

- [ ] **Step 4: Run the test to confirm it passes**

Run: `pnpm test src/scene/worldFade.test.ts`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

---

### Task 5: Map-derived fog range and tighter zoom-out cap

**Files:**
- Modify: `src/scene/lighting.ts`, `src/scene/lighting.test.ts`
- Modify: `src/scene/camera.ts`, `src/scene/camera.test.ts`

**Interfaces:**
- Consumes: `MAP.fadeRadius`, `MAP.fadeInner`.
- Produces: `SCENE_LIGHTING.fogNear = MAP.fadeRadius * MAP.fadeInner`, `fogFar = MAP.fadeRadius`.
- Produces: `CAMERA_LIMITS.distance.max = 1300`.

- [ ] **Step 1: Update the lighting and camera tests**

In `src/scene/lighting.test.ts`, add `import { MAP } from '../city/map'` and change the two fog lines of the `toEqual` object to:

```ts
    fogNear: MAP.fadeRadius * MAP.fadeInner,
    fogFar: MAP.fadeRadius,
```

In `src/scene/camera.test.ts`, change the last zoom assertion to:

```ts
  expect(zoom(initialCamera(), 10000).distance).toBe(1300)
```

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `pnpm test src/scene/lighting.test.ts src/scene/camera.test.ts`
Expected: FAIL — fog is still 1200/3000 and zoom still caps at 2000.

- [ ] **Step 3: Implement the derived values**

- `src/scene/lighting.ts`: import `MAP`; set `fogNear: MAP.fadeRadius * MAP.fadeInner`, `fogFar: MAP.fadeRadius`; keep the colour imported through `Lights` (`PALETTE.fog`) and all light values unchanged.
- `src/scene/camera.ts`: `distance: { min: 300, max: 1300 }`.

- [ ] **Step 4: Run the tests to confirm they pass**

Run: `pnpm test src/scene/lighting.test.ts src/scene/camera.test.ts`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `pnpm typecheck`
Expected: no errors.

---

### Task 6: Remove the DOM fade and fade labels by world distance

**Files:**
- Modify: `src/scene/fade.ts`, `src/scene/fade.test.ts`
- Modify: `src/scene/Labels.tsx`, `src/scene/labelBridge.ts`, `src/scene/CityCanvas.tsx`
- Modify: `src/App.tsx`, `src/index.css`
- Delete: `src/scene/CityFade.tsx`, `src/scene/CityFade.test.tsx`
- Test: `src/scene/fade.test.ts`, `src/ui/labels.test.tsx`

**Interfaces:**
- Produces: `FADE_WORLD_RADIUS`, `FADE_INNER`, `LABEL_FADE_RADIUS = MAP.fadeRadius * 1.5`, `fadeFactor(distance, radius)` and `labelFadeFactor(position: Vec3): number`.
- Removes: `FadeCircle`, `FADE_MIN_RADIUS`, `FADE_MAX_RADIUS`, `fadeCircle`.
- `LabelBridge` loses its `fade` field.

- [ ] **Step 1: Replace the fade tests and clean the label test**

`src/scene/fade.test.ts`:

```ts
import { buildCity } from '../city/layout'
import { MAP } from '../city/map'
import {
  FADE_INNER,
  FADE_WORLD_RADIUS,
  LABEL_FADE_RADIUS,
  fadeFactor,
  labelFadeFactor,
} from './fade'

it('ties the world fade and label radius to the authored map', () => {
  expect(FADE_WORLD_RADIUS).toBe(MAP.fadeRadius)
  expect(FADE_INNER).toBe(MAP.fadeInner)
  expect(LABEL_FADE_RADIUS).toBe(MAP.fadeRadius * 1.5)
})

it('keeps the fade core opaque and decreases monotonically through the band', () => {
  expect(fadeFactor(0, 500)).toBe(1)
  expect(fadeFactor(0.5, 500)).toBe(1)
  expect(fadeFactor(500 * FADE_INNER, 500)).toBe(1)
  expect(fadeFactor(500, 500)).toBe(0)
  expect(fadeFactor(600, 500)).toBe(0)

  const factors = [310, 350, 400, 450, 500].map((distance) => fadeFactor(distance, 500))
  for (let i = 1; i < factors.length; i += 1) {
    expect(factors[i]).toBeLessThan(factors[i - 1])
  }
})

it('returns zero for non-finite fade inputs', () => {
  expect(fadeFactor(Number.NaN, 500)).toBe(0)
  expect(fadeFactor(100, Number.NaN)).toBe(0)
  expect(fadeFactor(100, 0)).toBe(0)
})

it('fades labels by world distance from Central Park', () => {
  expect(labelFadeFactor([MAP.park.x, 0, MAP.park.z])).toBe(1)
  expect(
    labelFadeFactor([MAP.park.x + LABEL_FADE_RADIUS * FADE_INNER, 0, MAP.park.z]),
  ).toBe(1)

  const mid = labelFadeFactor([MAP.park.x + LABEL_FADE_RADIUS * 0.8, 0, MAP.park.z])
  expect(mid).toBeGreaterThan(0)
  expect(mid).toBeLessThan(1)
  expect(labelFadeFactor([MAP.park.x + LABEL_FADE_RADIUS, 0, MAP.park.z])).toBe(0)
})

it('keeps the district sign fully opaque', () => {
  expect(labelFadeFactor(buildCity().district.anchor)).toBe(1)
})
```

In `src/ui/labels.test.tsx`, delete the whole `describe('fade attenuation', ...)` block and the imports it alone used (`Matrix4`, `PerspectiveCamera`, `cameraPosition`, `initialCamera`, `labelAnchors`, `labelBridge`, `projectAnchor`). Keep the `act` import for the hover test.

- [ ] **Step 2: Run the tests to confirm they fail**

Run: `pnpm test src/scene/fade.test.ts src/ui/labels.test.tsx`
Expected: FAIL — `labelFadeFactor` is missing and the label test still imports the fade channel.

- [ ] **Step 3: Implement the world-distance label fade and remove the overlay**

- `src/scene/fade.ts`: keep only the `MAP`/`Vec3` imports, `FADE_WORLD_RADIUS`, `FADE_INNER`, `LABEL_FADE_RADIUS` and `fadeFactor`; add:

```ts
export function labelFadeFactor(position: Vec3): number {
  const distance = Math.hypot(position[0] - MAP.park.x, position[2] - MAP.park.z)
  return fadeFactor(distance, LABEL_FADE_RADIUS)
}
```

- `src/scene/Labels.tsx`: import `labelFadeFactor` instead of `fadeFactor`; remove `fade` from the `labelBridge` destructure; replace the screen-distance attenuation with `const attenuation = labelFadeFactor(anchor.position)`.
- `src/scene/labelBridge.ts`: remove the `FadeCircle` import, the `fade` field and its initializer.
- `src/scene/CityCanvas.tsx`: remove the `fadeCircle`/`Matrix4`/`buildCity` imports, the `CITY` constant, `viewProjection`, the projection block and the `labelBridge.fade` cleanup. `SceneBridge` publishes only `anchors`, `camera`, `width` and `height`; keep the camera cleanup.
- `src/App.tsx`: remove the `CityFade` import and `<CityFade />`.
- `src/index.css`: delete the `.city-fade` rule.
- Delete `src/scene/CityFade.tsx` and `src/scene/CityFade.test.tsx`.

- [ ] **Step 4: Run the tests to confirm they pass**

Run: `pnpm test src/scene/fade.test.ts src/ui/labels.test.tsx`
Expected: PASS.

- [ ] **Step 5: Run the whole suite and typecheck**

Run: `pnpm typecheck && pnpm test`
Expected: no errors, every test file passes.

---

### Task 7: Documentation and full verification

**Files:**
- Modify: `AGENTS.md`, `README.md`

**Interfaces:**
- Consumes: all final code from Tasks 1–6.

- [ ] **Step 1: Update `AGENTS.md`**

- Replace the "Fixed KL Dusk palette" heading, table and tokens with the Latte scene palette and the landmark ink table from the Latte spec; state that thin 3D outlines use `ink`, while signs, rings, label stripes and tooltip dots use the exact accent.
- Update the camera rule: distance `300–1300`.
- Replace the "Circular fade" rule with the world-space fog rule: per-fragment world-XZ distance from `MAP.park`, linear ramp from `MAP.fadeRadius * MAP.fadeInner` to `MAP.fadeRadius`, colour `PALETTE.fog`, labels via `labelFadeFactor`; no `CityFade`, no CSS fade rule.
- Add `src/scene/worldFade.ts` to the architecture table; update the `fade.ts`, `labelBridge.ts`, `CityCanvas.tsx`, `index.css` and `textures.ts` rows; remove the `CityFade.tsx` row.
- Update the gotchas: the fade is a one-time `ShaderChunk` patch, labels fade by world distance, and idle outlines use ink.
- Update the palette references in "What this is" from KL Dusk to Catppuccin Latte.

- [ ] **Step 2: Update `README.md`**

- "Visual style": replace KL Dusk with the Latte pastel model, exact accents and ink outlines.
- Fade paragraph: world-space radial fog, no DOM overlay, labels by world distance.
- Controls: wheel zoom `300–1300`.
- Structure table: add `worldFade.ts`; update `fade.ts`, `labelBridge.ts`, `theme.ts`/`index.css`; remove `CityFade.tsx`.
- Manual checks: the fade must not move with the camera or expose an edge; labels stay readable; no dark navy remains.

- [ ] **Step 3: Run the full gate**

Run: `pnpm typecheck && pnpm test && pnpm build`
Expected: typecheck clean, every test passes, Vite build succeeds.

- [ ] **Step 4: Browser sweep**

Run `pnpm dev` and check `http://localhost:5173` at 1440 × 900, 1280 × 800 and 1920 × 1080:

- Default view: pale Latte sky, pastel ground/park/sea, readable labels, no dark navy surface.
- Pan to each target corner, polar 8° and 60°, azimuth 0/±45/±90, and zoom all the way out: no map edge, no closed-in fog island.
- Hover every pale accent (`Shopping`, `Cinema`, `Restaurant`, `Bus Station`, `Central Park`): idle ink outline visible, hover accent and blue ring clear.
- Tooltip type line is muted text with a coloured dot; retry button is white on blue.
- Lamps, benches, palms and street trees read against their backgrounds.
- No console errors. If no real WebGL browser is available, report these checks as pending.

- [ ] **Step 5: Confirm nothing is committed**

Run: `git status --short`
Expected: modified/untracked files as expected; no new commits. Leave the working tree as is.
