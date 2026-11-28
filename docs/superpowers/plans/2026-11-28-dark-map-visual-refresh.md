# Dark GIS 3D Visual Refresh Implementation Plan

**Verification (2026-11-28):** `pnpm typecheck && pnpm test && pnpm build` passed: TypeScript clean,
54 tests across 20 files passed, and the production build succeeded. Non-blocking warnings: the
Three.js CJS require deprecation during tests and Vite's >500 kB chunk-size notice. A fresh review
found four small gaps, all resolved: the `1.6 m` sign height was restored, the Retry button now uses
dark text on the accent for AA contrast, the hemisphere-ground spec now matches `PALETTE.asphalt`,
and the palette test now pins `community`. Manual WebGL checks remain pending because no real WebGL
browser was available: dark-map composition at
1280 × 800, 1440 × 900 and 1920 × 1080; legible masses, roads, park and water; quiet idle
outlines/labels with exactly one landmark brightening on hover; dark title/loading/error chrome;
and unchanged camera limits, reduced motion, resize and Retry behaviour.

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Repaint Carabayork from a bright stylised town into a restrained dark GIS / Google Maps 3D basemap without changing geometry, camera, interactions or data.

**Architecture:** Colour is centralised in `src/city/palette.ts` for the scene and `src/theme.ts` for UI chrome. Pure constant modules expose lighting and landmark-state values so the visual rules can be unit tested; scene and UI components consume those tokens instead of hard-coded colours.

**Tech Stack:** Vite 6, React 19, TypeScript 5.7 strict, Tailwind 4, Zustand 5, Three.js 0.187, `@react-three/fiber` 9.8, Vitest 3.

**Spec:** `docs/superpowers/specs/2026-11-28-dark-map-visual-design.md`

## Global Constraints

- Desktop only. Root is `h-dvh overflow-hidden`; the page never scrolls.
- Static hosting only: no API keys, environment variables or server functions.
- No external assets, downloads, runtime fetches, new dependencies, post-processing or `drei`.
- Geometry, 13 landmarks, seeded houses, props, traffic, coast ramp, camera maths and pointer handling do not change.
- `src/city/palette.ts` is the single source of truth for scene colour. `src/theme.ts` is UI chrome only.
- No `any` in new code; TypeScript stays strict.
- No per-frame React state writes.
- Dark palette exact values: `skyTop #0f141a`, `horizon #0a0e12`, `fog #0a0e12`, `sun #e8eef5`, `asphalt #1b2027`, `sidewalk #272e36`, `kerb #333b44`, `roadMarking #8d99a6`, `wall #87929d`, `wallShade #5f6a75`, `glass #39434d`, `flatRoof #9aa5af`, `residentialRoof #6b7480`, `grass #1b2a22`, `parkLawn #1e332a`, `sand #3b382f`, `waterShallow #19404d`, `waterDeep #102b35`, `foam #4a6a74`.
- Dark landmark accents exact values: `education #9aa7c7`, `health #d18f8b`, `safety #8f9bab`, `shopping #c8a66b`, `food #c58f6b`, `leisure #b989a4`, `transport #6eaaa7`, `sport #91a86f`, `park #6f9a7a`, `community #6f97b5`.
- UI chrome exact values: `bg #0a0e12`, `panel rgba(16, 21, 27, 0.9)`, `panelBorder #2a323b`, `text #dce4ec`, `muted #8d99a6`, `accent #6f97b5`.
- Before claiming done: `pnpm typecheck && pnpm test && pnpm build`, plus the manual browser checks in Task 5.

## Review Focus

1. **A bright legacy colour survives** — Task 1 pins every palette token and Task 5 greps source/docs for old bright literals and saturated type accents.
2. **Hover becomes unclear or too loud** — Task 3 pins idle/hover opacity and sign/ring values; Task 4 pins the label bar and highlight state.
3. **UI chrome stays light or blue** — Task 1 pins `THEME`; Task 4 pins tooltip type colour and dark panel styling.
4. **Sky, fog and lighting disagree** — Task 2 pins `SCENE_LIGHTING` to palette tokens and lower neutral intensity.
5. **Docs still mandate the old bright palette** — Task 5 replaces the visual-language section in the original spec, the `AGENTS.md` hard rule and README guidance, then greps for stale hex values.

---

### Task 1: Dark palette, UI tokens and page gradient

**Files:**
- Modify: `src/city/palette.ts`
- Modify: `src/theme.ts`
- Modify: `src/index.css`
- Modify: `src/scene/Props.tsx`
- Create: `src/city/palette.test.ts`
- Create: `src/theme.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `PALETTE` with all Global Constraints tokens and `residentialRoof`, with no `terracotta` key. `THEME` with the exact dark UI values. `LANDMARK_TYPES` unchanged in shape and labels, with colours sourced from the new accents.

- [x] **Step 1: Write the failing palette and theme tests**

```ts
// src/city/palette.test.ts
import { LANDMARK_TYPES, PALETTE } from './palette'

it('uses the dark map palette', () => {
  expect(PALETTE).toMatchObject({
    skyTop: '#0f141a',
    horizon: '#0a0e12',
    fog: '#0a0e12',
    sun: '#e8eef5',
    asphalt: '#1b2027',
    sidewalk: '#272e36',
    kerb: '#333b44',
    roadMarking: '#8d99a6',
    wall: '#87929d',
    wallShade: '#5f6a75',
    glass: '#39434d',
    flatRoof: '#9aa5af',
    residentialRoof: '#6b7480',
    grass: '#1b2a22',
    parkLawn: '#1e332a',
    sand: '#3b382f',
    waterShallow: '#19404d',
    waterDeep: '#102b35',
    foam: '#4a6a74',
  })
})

it('does not expose the old terracotta token', () => {
  expect(PALETTE).not.toHaveProperty('terracotta')
})

it('maps exactly nine landmark types to the dark accents', () => {
  expect(Object.keys(LANDMARK_TYPES)).toHaveLength(9)
  expect(LANDMARK_TYPES.education.color).toBe('#9aa7c7')
  expect(LANDMARK_TYPES.health.color).toBe('#d18f8b')
  expect(LANDMARK_TYPES.safety.color).toBe('#8f9bab')
  expect(LANDMARK_TYPES.shopping.color).toBe('#c8a66b')
  expect(LANDMARK_TYPES.food.color).toBe('#c58f6b')
  expect(LANDMARK_TYPES.leisure.color).toBe('#b989a4')
  expect(LANDMARK_TYPES.transport.color).toBe('#6eaaa7')
  expect(LANDMARK_TYPES.sport.color).toBe('#91a86f')
  expect(LANDMARK_TYPES.park.color).toBe('#6f9a7a')
})
```

```ts
// src/theme.test.ts
import { THEME } from './theme'

it('uses dark UI chrome tokens', () => {
  expect(THEME).toEqual({
    bg: '#0a0e12',
    panel: 'rgba(16, 21, 27, 0.9)',
    panelBorder: '#2a323b',
    text: '#dce4ec',
    muted: '#8d99a6',
    accent: '#6f97b5',
  })
})
```

- [x] **Step 2: Run the targeted tests to confirm they fail**

Run: `pnpm exec vitest run src/city/palette.test.ts src/theme.test.ts`
Expected: FAIL on the expected palette/theme values.

- [x] **Step 3: Replace the palette and theme values**

In `src/city/palette.ts`, replace every value with the Global Constraints values, rename `terracotta` to `residentialRoof`, and keep `LANDMARK_TYPES` labels unchanged while pointing each `color` at the new accent token.

In `src/theme.ts`, set the exact dark UI values from Global Constraints.

In `src/index.css`, set `background-color: #0a0e12`, `background-image: linear-gradient(#0f141a 0%, #0a0e12 100%)` and `color: #dce4ec`; leave the reduced-motion and reduced-transparency rules unchanged.

In `src/scene/Props.tsx`, replace each `PALETTE.terracotta` reference with `PALETTE.residentialRoof`. Do not change prop placement or counts.

- [x] **Step 4: Run the targeted tests and typecheck**

Run: `pnpm exec vitest run src/city/palette.test.ts src/theme.test.ts && pnpm typecheck`
Expected: PASS and no TypeScript errors.

- [x] **Step 5: Commit**

```bash
git add src/city/palette.ts src/theme.ts src/index.css src/scene/Props.tsx src/city/palette.test.ts src/theme.test.ts
git commit -m "feat: apply dark map palette and UI tokens"
```

---

### Task 2: Neutral lighting constants

**Files:**
- Create: `src/scene/lighting.ts`
- Create: `src/scene/lighting.test.ts`
- Modify: `src/scene/Lights.tsx`

**Interfaces:**
- Consumes: `PALETTE` from `src/city/palette.ts`.
- Produces: `SCENE_LIGHTING` with `hemisphereSky`, `hemisphereGround`, `hemisphereIntensity`, `sunColor`, `sunIntensity`, `fogNear` and `fogFar`.

- [x] **Step 1: Write the failing lighting test**

```ts
// src/scene/lighting.test.ts
import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

it('uses neutral, palette-derived lighting', () => {
  expect(SCENE_LIGHTING).toEqual({
    hemisphereSky: PALETTE.horizon,
    hemisphereGround: PALETTE.asphalt,
    hemisphereIntensity: 0.8,
    sunColor: PALETTE.sun,
    sunIntensity: 1.1,
    fogNear: 700,
    fogFar: 1800,
  })
})
```

- [x] **Step 2: Run the targeted test to confirm it fails**

Run: `pnpm exec vitest run src/scene/lighting.test.ts`
Expected: FAIL because `./lighting` does not exist.

- [x] **Step 3: Implement the lighting module and use it in `Lights.tsx`**

Create `src/scene/lighting.ts` exporting `SCENE_LIGHTING` exactly as asserted.

Modify `src/scene/Lights.tsx` so `<hemisphereLight args={[SCENE_LIGHTING.hemisphereSky, SCENE_LIGHTING.hemisphereGround, SCENE_LIGHTING.hemisphereIntensity]} />`, the directional light uses `SCENE_LIGHTING.sunColor` and `SCENE_LIGHTING.sunIntensity`, and `<fog>` uses `PALETTE.fog` with `SCENE_LIGHTING.fogNear` and `SCENE_LIGHTING.fogFar`. Keep position, shadow map size, shadow bounds and `castShadow` unchanged.

- [x] **Step 4: Audit scene colour literals**

Run: `grep -R -n -E '#[0-9a-fA-F]{3,8}|rgba?\(' src/scene`

Expected: no matches. If any literal appears, replace it with the matching `PALETTE` token before continuing. Do not edit shader strings for colour, since they already read palette-driven uniforms.

- [x] **Step 5: Run the targeted test and typecheck**

Run: `pnpm exec vitest run src/scene/lighting.test.ts && pnpm typecheck`
Expected: PASS and no TypeScript errors.

- [x] **Step 6: Commit**

```bash
git add src/scene/lighting.ts src/scene/lighting.test.ts src/scene/Lights.tsx
git commit -m "feat: use neutral dark-map lighting"
```

---

### Task 3: Landmark outline, signage and hover states

**Files:**
- Create: `src/scene/landmarkVisuals.ts`
- Create: `src/scene/landmarkVisuals.test.ts`
- Modify: `src/scene/Landmarks.tsx`

**Interfaces:**
- Consumes: `LANDMARK_TYPES` from `src/city/palette.ts`.
- Produces: `LANDMARK_VISUALS` with `idleOutlineOpacity`, `hoverOutlineOpacity`, `signHeight` and `ringOpacity`.

- [x] **Step 1: Write the failing landmark-state test**

```ts
// src/scene/landmarkVisuals.test.ts
import { LANDMARK_VISUALS } from './landmarkVisuals'

it('keeps always-on outlines quiet and hover prominent', () => {
  expect(LANDMARK_VISUALS).toEqual({
    idleOutlineOpacity: 0.35,
    hoverOutlineOpacity: 1,
    signHeight: 1.6,
    ringOpacity: 0.9,
  })
  expect(LANDMARK_VISUALS.hoverOutlineOpacity).toBeGreaterThan(
    LANDMARK_VISUALS.idleOutlineOpacity,
  )
})
```

- [x] **Step 2: Run the targeted test to confirm it fails**

Run: `pnpm exec vitest run src/scene/landmarkVisuals.test.ts`
Expected: FAIL because `./landmarkVisuals` does not exist.

- [x] **Step 3: Implement and wire the constants**

Create `src/scene/landmarkVisuals.ts` exporting `LANDMARK_VISUALS` exactly as asserted. Keep
`signHeight` at the original `1.6` m: the approved design forbids geometry/height changes, so the
visual refresh only changes the sign's colour treatment.

In `src/scene/Landmarks.tsx`:
- replace `OUTLINE_OPACITY` with `LANDMARK_VISUALS.idleOutlineOpacity` for non-hovered outlines;
- keep hovered outlines at `LANDMARK_VISUALS.hoverOutlineOpacity`;
- replace `SIGN_HEIGHT` with `LANDMARK_VISUALS.signHeight`, leaving sign width and depth unchanged;
- set `HoverRing` opacity to `LANDMARK_VISUALS.ringOpacity`;
- keep `LANDMARK_TYPES[type].color` as the source of outline, sign and ring colour, and keep hover rendering limited to the single hovered landmark.

- [x] **Step 4: Run the targeted test and typecheck**

Run: `pnpm exec vitest run src/scene/landmarkVisuals.test.ts && pnpm typecheck`
Expected: PASS and no TypeScript errors.

- [x] **Step 5: Commit**

```bash
git add src/scene/landmarkVisuals.ts src/scene/landmarkVisuals.test.ts src/scene/Landmarks.tsx
git commit -m "feat: quiet landmark outlines until hover"
```

---

### Task 4: Dark labels and UI chrome

**Files:**
- Modify: `src/scene/Labels.tsx`
- Modify: `src/ui/Tooltip.tsx`
- Modify: `src/ui/TitleChip.tsx`
- Modify: `src/ui/LoadingOverlay.tsx`
- Modify: `src/ui/ErrorOverlay.tsx`
- Modify: `src/ui/labels.test.tsx`
- Modify: `src/ui/Tooltip.test.tsx`

**Interfaces:**
- Consumes: `THEME`, `LANDMARK_TYPES`, `LANDMARK_VISUALS.hoverOutlineOpacity`.
- Produces: dark label chips, hover highlight, tooltip, title chip, loading overlay and error overlay with unchanged text and accessibility behaviour.

- [x] **Step 1: Write the failing UI tests**

```tsx
// src/ui/labels.test.tsx — add to the existing file
import { LANDMARK_TYPES } from '../city/palette'
import { useAppStore } from '../store'

beforeEach(() => useAppStore.setState({ hoveredId: null }))

it('uses a muted type bar that brightens on hover', () => {
  const { rerender } = render(<Labels />)
  const hospital = screen.getByText('Hospital')
  const bar = hospital.querySelector('span')
  expect(bar).toHaveStyle({
    backgroundColor: LANDMARK_TYPES.health.color,
    opacity: '0.45',
  })

  useAppStore.getState().setHovered('hospital')
  rerender(<Labels />)
  expect(bar).toHaveStyle({ opacity: '1' })
  expect(hospital).toHaveClass('ring-[#6f97b5]/70')
})
```

```tsx
// src/ui/Tooltip.test.tsx — add to the existing file
import { LANDMARK_TYPES } from '../city/palette'

it('shows the type in its dark accent colour', () => {
  useAppStore.getState().setHovered('hospital')
  render(<Tooltip />)
  const type = screen.getByText('Health')
  expect(type).toHaveStyle({ color: LANDMARK_TYPES.health.color })
  expect(screen.getByTestId('tooltip').firstChild).toHaveClass('border-[#2a323b]')
})
```

- [x] **Step 2: Run the targeted tests to confirm they fail**

Run: `pnpm exec vitest run src/ui/labels.test.tsx src/ui/Tooltip.test.tsx`
Expected: FAIL on the new style assertions.

- [x] **Step 3: Apply the dark chrome styling**

In `src/scene/Labels.tsx`:
- landmark pills use `bg-[#10151b]/90 py-1 pl-[11px] pr-2 text-[#dce4ec]`;
- the district pill uses `bg-[#1e332a]/90 px-3 py-1 text-[#dce4ec]`;
- the hovered pill uses `ring-2 ring-[#6f97b5]/70`;
- the accent bar keeps `backgroundColor: LANDMARK_TYPES[type].color` and sets `opacity: hovered ? LANDMARK_VISUALS.hoverOutlineOpacity : 0.45`;
- projection, declutter, opacity/visibility writes and all node text remain unchanged.

In `src/ui/Tooltip.tsx`, set the panel to `border-[#2a323b] bg-[#10151b]/90`, the name to `text-[#dce4ec]`, and keep the type colour from `LANDMARK_TYPES[type].color`.

In `src/ui/TitleChip.tsx`, set the pill to `bg-[#10151b]/90`, title to `text-[#dce4ec]` and subtitle to `text-[#8d99a6]`.

In `src/ui/LoadingOverlay.tsx`, keep `THEME.bg` and `THEME.accent`, and set the spinner border and text to `THEME.muted`.

In `src/ui/ErrorOverlay.tsx`, set the backdrop to `bg-[#0a0e12]/95`, the panel to `border-[#2a323b] bg-[#10151b]`, the icon to `bg-white/5 text-[#dce4ec]`, and the Retry button to `THEME.accent` with `THEME.bg` focus-ring offset. Keep `role="alert"`, the error text and the Retry callback unchanged.

- [x] **Step 4: Run the targeted tests and typecheck**

Run: `pnpm exec vitest run src/ui/labels.test.tsx src/ui/Tooltip.test.tsx src/App.test.tsx && pnpm typecheck`
Expected: PASS and no TypeScript errors.

- [x] **Step 5: Commit**

```bash
git add src/scene/Labels.tsx src/ui/Tooltip.tsx src/ui/TitleChip.tsx src/ui/LoadingOverlay.tsx src/ui/ErrorOverlay.tsx src/ui/labels.test.tsx src/ui/Tooltip.test.tsx
git commit -m "feat: darken labels and UI chrome"
```

---

### Task 5: Documentation and final verification

**Files:**
- Modify: `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md`
- Modify: `AGENTS.md`
- Modify: `README.md`
- Modify: `docs/superpowers/plans/2026-11-28-fake-city-3d.md`
- Modify: `docs/superpowers/plans/2026-11-28-dark-map-visual-refresh.md`

**Interfaces:**
- Consumes: the approved dark design at `docs/superpowers/specs/2026-11-28-dark-map-visual-design.md`.
- Produces: docs that describe the dark palette as the current source of truth, all plan checkboxes marked complete, and a recorded verification result.

- [x] **Step 1: Update the original spec and project guidance**

In `docs/superpowers/specs/2026-11-28-fake-city-3d-design.md`, replace the `## Visual language` palette/type-accent/sky/light/buildings/labels bullets with a short section pointing to the approved dark design and restating that it supersedes the old bright palette. Leave layout, camera, interaction, architecture, performance and test sections unchanged.

In `AGENTS.md`, replace the bright fixed-palette hard rule with the dark palette table from the approved design, and change the `docs/superpowers/` row to name both `specs/` and `plans/`. Keep every other hard rule intact.

In `README.md`, update any visual description and file-responsibility wording so it no longer promises a bright sky, cream walls, terracotta roofs or bright type accents.

In `docs/superpowers/plans/2026-11-28-fake-city-3d.md`, add one status line noting that the visual refresh supersedes its bright palette section.

- [x] **Step 2: Check for stale guidance colours**

Run: `grep -R -n --exclude=2026-11-28-dark-map-visual-refresh.md '#5aa9e6\|#d8ecf8\|#f2ede2\|#e2d9c8\|#c26b4d\|#6fae5a\|#e8d2a6\|#39b7c4\|#1f7f9c\|#f3fbfc' AGENTS.md README.md docs/superpowers`

Expected: no matches outside this plan's own grep instruction and historical git history. If a match appears, update that line before continuing.

- [x] **Step 3: Run the full verification gate**

Run: `pnpm typecheck && pnpm test && pnpm build`
Expected: typecheck clean, all tests passing, production build clean. Record the test count and any non-blocking warnings.

- [x] **Step 4: Record manual browser checks**

In this plan, replace each unchecked task box with `[x]` and add a note under the plan header with the verification result. Confirm or mark as pending:
- composition at 1280 × 800, 1440 × 900 and 1920 × 1080 reads as a dark map, not a bright game scene;
- building masses, roads, park and water remain legible against the dark ground;
- always-on labels/outlines are quiet, and hovering exactly one landmark brightens outline, ring and tooltip;
- title chip, loading overlay and error overlay match the dark chrome;
- camera limits, reduced motion, resize and Retry still behave as before.

If no real WebGL browser is available, report these checks as pending rather than passed.

- [x] **Step 5: Commit**

```bash
git add docs/superpowers/specs/2026-11-28-fake-city-3d-design.md AGENTS.md README.md docs/superpowers/plans/2026-11-28-fake-city-3d.md docs/superpowers/plans/2026-11-28-dark-map-visual-refresh.md
git commit -m "docs: record dark map visual refresh"
```
