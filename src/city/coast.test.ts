import { shoreY } from './coast'

it('holds the promenade flat, ramps the beach, then holds the seabed', () => {
  expect(shoreY(185)).toBe(0)
  expect(shoreY(205)).toBe(0)
  expect(shoreY(225)).toBeCloseTo(-0.4, 6)
  expect(shoreY(245)).toBe(-0.8)
  expect(shoreY(400)).toBe(-0.8)
})
