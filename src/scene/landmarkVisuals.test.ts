import { LANDMARK_TYPES } from '../city/palette'
import { outlineColor } from './landmarkVisuals'

it('uses ink when idle and the exact accent on hover', () => {
  expect(outlineColor('shopping', false)).toBe(LANDMARK_TYPES.shopping.ink)
  expect(outlineColor('shopping', true)).toBe(LANDMARK_TYPES.shopping.color)
})
