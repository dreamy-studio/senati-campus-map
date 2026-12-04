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
