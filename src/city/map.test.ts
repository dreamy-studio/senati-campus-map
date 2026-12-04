import { buildCity, CITY_BOUNDS, GRID } from './layout'
import { MAP } from './map'

it('trims the map width to the fade reach while keeping the northern skyline', () => {
  // The outer column edge must sit at or beyond the fade radius so the side
  // edges are always fully faded, but not so far that the trimmed wings return.
  expect(CITY_BOUNDS.width / 2).toBeGreaterThanOrEqual(MAP.fadeRadius)
  expect(CITY_BOUNDS.width / 2 - MAP.fadeRadius).toBeLessThan(GRID.blockWidth + GRID.streetWidth)
  // The north rows stay authored so the city recedes past the viewport top.
  expect(CITY_BOUNDS.z - CITY_BOUNDS.depth / 2).toBeLessThanOrEqual(-1300)
  expect(GRID.rows).toBe(17)
})

it('builds the authored town inside the fade width around the park', () => {
  const city = buildCity()
  const west = city.bounds.x - city.bounds.width / 2
  const east = city.bounds.x + city.bounds.width / 2
  expect(east - MAP.park.x).toBeGreaterThanOrEqual(MAP.fadeRadius)
  expect(MAP.park.x - west).toBeGreaterThanOrEqual(MAP.fadeRadius)
})

it('keeps the camera safe inset inside the authored map', () => {
  expect(MAP.target.x).toBeLessThan(CITY_BOUNDS.width / 2)
  expect(MAP.target.zMin).toBeGreaterThan(CITY_BOUNDS.z - CITY_BOUNDS.depth / 2)
  expect(MAP.target.zMin).toBeLessThan(MAP.target.zMax)
})
