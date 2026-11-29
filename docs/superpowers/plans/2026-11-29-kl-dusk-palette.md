# KL Dusk Palette Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the near-black Carabayork render with the approved KL Dusk blue-violet night palette while preserving the existing city geometry, labels, hover and camera.

**Architecture:** The palette stays in `src/city/palette.ts`; lighting is decoupled from surface albedo in `src/scene/lighting.ts` and consumed by `src/scene/Lights.tsx`. UI chrome lives in `src/theme.ts`, `src/index.css` and `src/scene/Labels.tsx`. No scene geometry or interaction code changes.

**Tech Stack:** Vite 6 · React 19 · TypeScript 5.7 strict · Tailwind CSS 4 · Three.js 0.187 · `@react-three/fiber` 9.8 · Zustand 5 · Vitest 3 with Testing Library and jsdom · global `playwright cli` for browser verification.

**Spec:** `docs/superpowers/specs/2026-11-29-kl-dusk-palette-design.md`

## Global Constraints

- Use the exact KL Dusk values in the spec. No ad-hoc colours without updating the spec and tests.
- Keep `LandmarkType` closed at exactly nine values: education, health, safety, shopping, food, leisure, transport, sport and park.
- Keep the page desktop-only; shell root stays `h-dvh overflow-hidden` and the page never scrolls.
- Keep static hosting only: no API keys, environment variables, server functions, runtime fetches or external assets.
- Keep `buildCity()` deterministic with seed `20261128`; do not change layout, roads, blocks, fabric, houses or props.
- Keep one overview camera: no mode switch, first-person view or pointer lock.
- Keep shadows off: no `shadows` canvas flag, `castShadow` or `receiveShadow`.
- Do not add `drei`, post-processing, new dependencies or new major versions.
- Do not add `any` to new TypeScript code.
- Verification gate: `pnpm typecheck && pnpm test && pnpm build`.
- Manual WebGL checks must be run with global `playwright cli` against the live Vite server before being called complete.
- Preserve the user-authored `## Debug: Playwright Issue (2026-11-28)` section in `AGENTS.md` as an unstaged local note; never commit it.

## Files Touched

- `src/city/palette.ts` — scene and landmark colour source of truth.
- `src/city/palette.test.ts` — pins palette tokens and landmark accents.
- `src/scene/lighting.ts` — neutral lighting constants, fog range.
- `src/scene/lighting.test.ts` — pins lighting values.
- `src/theme.ts` — UI chrome tokens.
- `src/theme.test.ts` — pins UI chrome tokens.
- `src/index.css` — CSS page gradient.
- `src/scene/Labels.tsx` — hard-coded label pill and hover-ring colours.
- `src/ui/labels.test.tsx` — pins label colour classes and hover behaviour.
- `docs/superpowers/specs/2026-11-29-kl-dusk-palette-design.md` — records any screenshot tuning.
- `AGENTS.md` — updates palette table, current-state description and read-first list.
- `README.md` — updates visual-style description.

## Review Focus

- **Tone mapping compression:** albedo values can still render near-black after lighting; Task 4 samples the live screenshot and requires no dominant `rgb(0–10, 0–10, 0–15)` region and median brightness roughly 55–85/255.
- **Dark-light multiplication:** dark albedo must not be reused as light colour; Task 2 pins neutral hemisphere sky and cool bounce.
- **Closed landmark table:** a palette rewrite can accidentally add or rename a type; Task 1 asserts exactly nine keys and the approved accents.
- **Label contrast:** lifted road and building colours can wash out DOM labels; Task 3 pins the new pill classes and Task 4 checks labels visually.
- **Local-only AGENTS note:** staging the whole file can accidentally commit the user’s Playwright note; Task 4 verifies the unstaged diff after staging.

---

### Task 1: Replace the palette tokens

**Files:**
- Modify: `src/city/palette.ts`
- Test: `src/city/palette.test.ts`

**Interfaces:**
- Consumes: nothing.
- Produces: `PALETTE` with all KL Dusk tokens; `LANDMARK_TYPES` keyed by the same nine `LandmarkType` values.

- [x] **Step 1: Write the failing palette test**

Replace the current assertions in `src/city/palette.test.ts` with the approved values:

```ts
it('uses the KL Dusk night palette', () => {
  expect(PALETTE).toMatchObject({
    skyTop: '#4a4656',
    horizon: '#30354e',
    fog: '#30354e',
    sun: '#f4f4f8',
    asphalt: '#4c4654',
    casing: '#22263a',
    sidewalk: '#585c5f',
    kerb: '#8d938f',
    roadMarking: '#c8ccc8',
    wall: '#585c5f',
    wallShade: '#3f4053',
    glass: '#3d5052',
    flatRoof: '#8d938f',
    residentialRoof: '#6f6a78',
    grass: '#30354e',
    parkLawn: '#3d5052',
    sand: '#6c6255',
    waterShallow: '#39556b',
    waterDeep: '#243b52',
    foam: '#6f9bb1',
  })
})

it('keeps the documented community accent available', () => {
  expect(PALETTE.community).toBe('#8fa6c4')
})

it('maps exactly nine landmark types to KL Dusk accents', () => {
  expect(Object.keys(LANDMARK_TYPES)).toHaveLength(9)
  expect(LANDMARK_TYPES).toMatchObject({
    education: { color: '#5a8dd6' },
    health: { color: '#e2554a' },
    safety: { color: '#9070e0' },
    shopping: { color: '#f0c070' },
    food: { color: '#e69a58' },
    leisure: { color: '#d76ea8' },
    transport: { color: '#49c2b2' },
    sport: { color: '#90d080' },
    park: { color: '#74c28a' },
  })
})
```

Keep the existing “does not expose the old terracotta token” assertion.

- [x] **Step 2: Run the test to verify it fails**

Run: `pnpm vitest run src/city/palette.test.ts`

Expected: FAIL because the current palette still has the standard dark-basemap values.

- [x] **Step 3: Implement the palette in `src/city/palette.ts`**

Set every `PALETTE` token and the nine `LANDMARK_TYPES` accent colours to the values in Step 1. Do not add tokens, types or imports.

- [x] **Step 4: Run the test to verify it passes**

Run: `pnpm vitest run src/city/palette.test.ts`

Expected: PASS with 4 tests.

- [x] **Step 5: Commit**

```bash
git add src/city/palette.ts src/city/palette.test.ts
git commit -m "feat(palette): adopt KL Dusk night colours"
```

---

### Task 2: Decouple lighting from surface albedo

**Files:**
- Modify: `src/scene/lighting.ts`
- Test: `src/scene/lighting.test.ts`

**Interfaces:**
- Consumes: `PALETTE.sun` for the directional colour; `PALETTE.fog` is consumed by `Lights.tsx` and unchanged.
- Produces: `SCENE_LIGHTING` with neutral hemisphere values and the approved intensities.

- [x] **Step 1: Write the failing lighting test**

Replace `src/scene/lighting.test.ts` with:

```ts
import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

it('uses neutral lighting so KL Dusk albedo reaches the screen', () => {
  expect(SCENE_LIGHTING).toEqual({
    hemisphereSky: '#f4f4f8',
    hemisphereGround: '#b9bdcb',
    hemisphereIntensity: 1.47,
    sunColor: PALETTE.sun,
    sunIntensity: 0.96,
    fogNear: 1200,
    fogFar: 3000,
  })
})
```

Final values: Task 4 raised `hemisphereIntensity` from its initial `1` to `1.47` and `sunIntensity` from `0.65` to `0.96` after live screenshot sampling showed ACES tone mapping and neutral-light gain still compressed the albedo. The committed test and `src/scene/lighting.ts` use these final values.

- [x] **Step 2: Run the test to verify it fails**

Run: `pnpm vitest run src/scene/lighting.test.ts`

Expected: FAIL because lighting still derives from `PALETTE.horizon` and `PALETTE.asphalt` with intensity `0.55`.

- [x] **Step 3: Implement neutral lighting in `src/scene/lighting.ts`**

Use the exact values from Step 1. Do not change `Lights.tsx`, add shadows, add a scene background or change fog range.

- [x] **Step 4: Run the test to verify it passes**

Run: `pnpm vitest run src/scene/lighting.test.ts`

Expected: PASS with 1 test.

- [x] **Step 5: Commit**

```bash
git add src/scene/lighting.ts src/scene/lighting.test.ts
git commit -m "fix(lighting): stop darkening KL Dusk surfaces"
```

---

### Task 3: Align UI chrome and labels

**Files:**
- Modify: `src/theme.ts`
- Modify: `src/theme.test.ts`
- Modify: `src/index.css`
- Modify: `src/scene/Labels.tsx`
- Test: `src/ui/labels.test.tsx`

**Interfaces:**
- Consumes: nothing new.
- Produces: `THEME` with KL Dusk tokens; label pill and hover-ring Tailwind classes.

- [x] **Step 1: Write the failing UI tests**

Replace `src/theme.test.ts` with:

```ts
import { THEME } from './theme'

it('uses KL Dusk UI chrome tokens', () => {
  expect(THEME).toEqual({
    bg: '#30354e',
    panel: 'rgba(48, 53, 78, 0.9)',
    panelBorder: '#6d6a78',
    text: '#f2f3f7',
    muted: '#b8becb',
    accent: '#f0c070',
  })
})
```

In `src/ui/labels.test.tsx`, change the hover expectation to `ring-[#f0c070]/70` and add:

```ts
it('uses KL Dusk pill backgrounds', () => {
  const { container } = render(<Labels />)
  expect(container.querySelector('[data-label-id="hospital"]')).toHaveClass('bg-[#30354e]/90')
  expect(container.querySelector('[data-label-id="district"]')).toHaveClass('bg-[#3d5052]/90')
})
```

- [x] **Step 2: Run the tests to verify they fail**

Run: `pnpm vitest run src/theme.test.ts src/ui/labels.test.tsx`

Expected: FAIL because the theme and label classes still use the old dark chrome.

- [x] **Step 3: Implement the UI changes**

Set `THEME` to the exact Step 1 values. In `src/index.css`, set `background-color` to `#30354e` and the gradient to `linear-gradient(#4a4656 0%, #30354e 100%)`; keep `color` as `#f2f3f7`. In `src/scene/Labels.tsx`, replace only the hard-coded colours:

- accent pill `bg-[#12151b]/90` → `bg-[#30354e]/90`
- district pill `bg-[#20302a]/90` → `bg-[#3d5052]/90`
- text `text-[#e8edf3]` → `text-[#f2f3f7]`
- hover ring `ring-[#5aa9e6]/70` → `ring-[#f0c070]/70`

Do not change label layout, projection, declutter or hover logic.

- [x] **Step 4: Run the tests to verify they pass**

Run: `pnpm vitest run src/theme.test.ts src/ui/labels.test.tsx`

Expected: PASS with 4 tests.

- [x] **Step 5: Commit**

```bash
git add src/theme.ts src/theme.test.ts src/index.css src/scene/Labels.tsx src/ui/labels.test.tsx
git commit -m "feat(ui): align chrome and labels with KL Dusk"
```

---

### Task 4: Verify and document the browser result

**Files:**
- Modify: `docs/superpowers/specs/2026-11-29-kl-dusk-palette-design.md`
- Modify: `AGENTS.md`
- Modify: `README.md`
- Test: full suite and live browser screenshot

**Interfaces:**
- Consumes: the completed palette, lighting and UI changes.
- Produces: updated documentation and a recorded browser verdict.

- [x] **Step 1: Capture the live screenshot**

If the Vite server is not already running, start it:

```bash
pnpm dev --host 0.0.0.0
```

Then run:

```bash
curl --retry 10 --retry-connrefused --retry-delay 1 -I http://127.0.0.1:5173
playwright cli open http://localhost:5173
playwright cli resize 1440 900
playwright cli screenshot --filename=/tmp/opencode/kl-dusk.png
```

Expected: HTTP 200 and a screenshot at 1440 × 900.

- [x] **Step 2: Verify the screenshot is not near-black**

Run:

```bash
python3 - <<'PY'
from PIL import Image
from collections import Counter
im = Image.open('/tmp/opencode/kl-dusk.png').convert('RGB')
pixels = list(im.getdata())
values = sorted(sum(p) / 3 for p in pixels)
print('median', round(values[len(values)//2], 1))
print('p95', round(values[int(len(values)*0.95)], 1))
for color, count in Counter(pixels).most_common(10):
    print(color, count)
PY
```

Expected: median roughly 55–85, no top-10 colour in the `rgb(0–10, 0–10, 0–15)` range, and visible blue-violet/plum/slate clusters near the reference values. If the result misses the range, the written instruction was to tune only surface albedo values, update `PALETTE`, `src/city/palette.test.ts` and the spec table together, then rerun this step. Do not revert to dark light colours.

Actual result: the first screenshot measured median 35.0. Root-cause investigation found R3F’s default ACES filmic curve and a further neutral-light gain loss, so the renderer set `flat` (`NoToneMapping`) and raised the neutral light intensities to `1.47` / `0.96`; the final screenshot measured median 63.3. The approved palette albedo tokens were left unchanged. Both rulings are recorded in `.superpowers/sdd/2026-11-29-kl-dusk-palette/progress.md` and the spec.

- [x] **Step 3: Verify the scene interactions in Playwright**

Run `playwright cli snapshot` and move the pointer over a landmark mass (not the DOM label, which is pointer-transparent). Confirm the 13 landmark names and district sign are present, the label ring is amber, the tooltip appears, the road hierarchy and coast are visible, and no console error appears.

Expected: all interactions work; only known non-fatal warnings may appear.

- [x] **Step 4: Update documentation**

In the spec, change `Status: proposed — awaiting approval` to `Status: approved and implemented`, and record the final measured median, p95 and dominant colours. In `AGENTS.md`, add the new spec to “Read first”, update the current-state sentence and replace the fixed dark palette table with the KL Dusk table from the spec. In `README.md`, replace the “Visual style” paragraph with a short KL Dusk description; keep the no-shadow and static-scene statements.

- [x] **Step 5: Run the full verification gate**

Run: `pnpm typecheck && pnpm test && pnpm build`

Expected: TypeScript clean, all tests pass, production build succeeds. The existing `>500 kB` chunk warning is acceptable.

- [x] **Step 6: Stage the AGENTS.md token-table change without the local note**

Before staging, preserve the exact trailing `## Debug: Playwright Issue (2026-11-28)` section, remove it temporarily from `AGENTS.md`, stage `AGENTS.md`, then restore it. Verify:

```bash
git diff -- AGENTS.md
```

Expected: the only unstaged `AGENTS.md` change is the user-authored Playwright note.

- [x] **Step 7: Commit documentation and final tuning**

```bash
git add docs/superpowers/specs/2026-11-29-kl-dusk-palette-design.md AGENTS.md README.md
git commit -m "docs: record the KL Dusk basemap result"
```

If Step 2 required albedo tuning, include `src/city/palette.ts` and `src/city/palette.test.ts` in the commit and use `fix(palette): tune KL Dusk browser rendering` instead.

- [x] **Step 8: Confirm the final git state**

Run: `git status --porcelain`

Expected: `AGENTS.md` is the only tracked modified file; untracked project-local items remain untouched.

---

## Post-review follow-up

The whole-branch review found two Minor gaps after all four tasks were complete:

1. `src/ui/TitleChip.tsx` and `src/ui/ErrorOverlay.tsx` still used pre-rewrite near-black classes while `README.md` described all UI chrome as KL Dusk. Both now use the KL Dusk panel, border and text tokens, pinned by new assertions in `src/App.test.tsx`.
2. This task record still showed the original Task 2 intensities and unchecked boxes. It now carries the final `1.47` / `0.96` values, checked boxes, and the Task 4 tuning ruling.

`README.md`’s `src/scene/lighting.ts` row was corrected to “Neutral light intensities and wide fog range”. No functional behaviour changed in the follow-up.
