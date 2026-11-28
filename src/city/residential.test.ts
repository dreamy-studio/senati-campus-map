import { buildHouses, RESIDENTIAL_BANDS } from './residential'

it('is deterministic for a seed', () => {
  expect(buildHouses(20261128)).toEqual(buildHouses(20261128))
  expect(buildHouses(1)).not.toEqual(buildHouses(2))
})

it('keeps every house inside a band and builds 150-320 of them', () => {
  const houses = buildHouses()
  expect(houses.length).toBeGreaterThanOrEqual(150)
  expect(houses.length).toBeLessThanOrEqual(320)
  for (const house of houses) {
    const inside = RESIDENTIAL_BANDS.some(
      (band) =>
        house.x - house.width / 2 >= band.x - band.width / 2 &&
        house.x + house.width / 2 <= band.x + band.width / 2 &&
        house.z - house.depth / 2 >= band.z - band.depth / 2 &&
        house.z + house.depth / 2 <= band.z + band.depth / 2,
    )
    expect(inside).toBe(true)
  }
})

it('never overlaps two houses', () => {
  const houses = buildHouses()
  for (let i = 0; i < houses.length; i += 1) {
    for (let j = i + 1; j < houses.length; j += 1) {
      const a = houses[i]
      const b = houses[j]
      const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) / 2
      const overlapZ = Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})
