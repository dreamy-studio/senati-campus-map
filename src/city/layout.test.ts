import { buildCity, blockRect, GRID, ROAD_GRID } from './layout'

const EXPECTED = [
  ['school', 'School', 'education', 12],
  ['library', 'Public Library', 'education', 10],
  ['hospital', 'Hospital', 'health', 20],
  ['pharmacy', 'Pharmacy', 'health', 8],
  ['police', 'Police Station', 'safety', 9],
  ['supermarket', 'Supermarket', 'shopping', 11],
  ['park', 'Central Park', 'park', 0],
  ['restaurant', 'Restaurant', 'food', 8],
  ['bakery', 'Bakery', 'food', 6],
  ['mall', 'Shopping Mall', 'shopping', 15],
  ['cinema', 'Cinema', 'leisure', 11],
  ['sports-center', 'Sports Center', 'sport', 10],
  ['bus-station', 'Bus Station', 'transport', 7],
]

it('builds 13 unique landmarks in the specified order', () => {
  const city = buildCity()
  expect(city.landmarks).toHaveLength(13)
  expect(city.landmarks.map((l) => [l.id, l.name, l.type, l.height])).toEqual(EXPECTED)
})

it('keeps every footprint inside its block and inside the city bounds', () => {
  const city = buildCity()
  for (const landmark of city.landmarks) {
    const block = city.blocks.find(
      (b) => b.col === landmark.block.col && b.row === landmark.block.row,
    )!
    const f = landmark.footprint
    expect(f.x - f.width / 2).toBeGreaterThanOrEqual(block.rect.x - block.rect.width / 2)
    expect(f.x + f.width / 2).toBeLessThanOrEqual(block.rect.x + block.rect.width / 2)
    expect(f.z - f.depth / 2).toBeGreaterThanOrEqual(block.rect.z - block.rect.depth / 2)
    expect(f.z + f.depth / 2).toBeLessThanOrEqual(block.rect.z + block.rect.depth / 2)
    expect(f.x - f.width / 2).toBeGreaterThanOrEqual(city.bounds.x - city.bounds.width / 2)
    expect(f.x + f.width / 2).toBeLessThanOrEqual(city.bounds.x + city.bounds.width / 2)
  }
})

it('never overlaps two footprints', () => {
  const city = buildCity()
  for (let i = 0; i < city.landmarks.length; i += 1) {
    for (let j = i + 1; j < city.landmarks.length; j += 1) {
      const a = city.landmarks[i].footprint
      const b = city.landmarks[j].footprint
      const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) / 2
      const overlapZ = Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})

it('spans a 29 by 17 grid around the unchanged core', () => {
  const city = buildCity()
  expect(GRID).toMatchObject({
    minCol: -12,
    maxCol: 16,
    minRow: -13,
    maxRow: 3,
    cols: 29,
    rows: 17,
    blockWidth: 90,
    blockDepth: 70,
    streetWidth: 18,
  })
  expect(city.blocks).toHaveLength(493)
  expect(city.bounds).toEqual({ x: 0, z: -572, width: 3150, depth: 1514 })
  expect(blockRect(0, 0)).toEqual({ x: -216, z: -132, width: 90, depth: 70 })
  expect(blockRect(2, 1)).toEqual({ x: 0, z: -44, width: 90, depth: 70 })
  expect(blockRect(4, 2)).toEqual({ x: 216, z: 44, width: 90, depth: 70 })
  expect(city.promenade.width).toBe(3150)
  expect(city.beach.width).toBe(3150)
  expect(city.ocean.width).toBe(3350)
})

it('publishes the road grid and builds polyline roads', () => {
  expect(ROAD_GRID).toEqual({
    minCol: -12,
    maxCol: 16,
    minRow: -13,
    maxRow: 3,
    firstBlockX: -261,
    firstBlockZ: -167,
    pitchX: 108,
    pitchZ: 88,
    streetWidth: 18,
  })
  expect(buildCity().roads).toHaveLength(48)
  expect(buildCity().roads.every((road) => Array.isArray(road.points))).toBe(true)
})

it('keeps every block inside the expanded bounds', () => {
  const city = buildCity()
  const west = city.bounds.x - city.bounds.width / 2
  const east = city.bounds.x + city.bounds.width / 2
  const north = city.bounds.z - city.bounds.depth / 2
  const south = city.bounds.z + city.bounds.depth / 2

  for (const { rect } of city.blocks) {
    expect(rect.x - rect.width / 2).toBeGreaterThanOrEqual(west)
    expect(rect.x + rect.width / 2).toBeLessThanOrEqual(east)
    expect(rect.z - rect.depth / 2).toBeGreaterThanOrEqual(north)
    expect(rect.z + rect.depth / 2).toBeLessThanOrEqual(south)
  }
})

it('never overlaps two block rectangles', () => {
  const blocks = buildCity().blocks
  for (let i = 0; i < blocks.length; i += 1) {
    for (let j = i + 1; j < blocks.length; j += 1) {
      const a = blocks[i].rect
      const b = blocks[j].rect
      const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) / 2
      const overlapZ = Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})

it('keeps southern blocks clear of the promenade road', () => {
  const southern = buildCity().blocks.filter((block) => block.row === 3)
  expect(southern).toHaveLength(29)
  for (const { rect } of southern) {
    expect(rect.z + rect.depth / 2).toBeLessThanOrEqual(167)
  }
})

it('jitter only non-anchored blocks and keep the landmark cells fixed', () => {
  const city = buildCity()
  const anchored = new Set(city.landmarks.map((landmark) => `${landmark.block.col},${landmark.block.row}`))
  anchored.add('2,1')
  anchored.add('4,2')

  for (const block of city.blocks) {
    const key = `${block.col},${block.row}`
    if (anchored.has(key)) {
      expect(block.rotation).toBe(0)
      expect(block.rect).toEqual(blockRect(block.col, block.row))
      continue
    }
    expect(block.rotation).toBeGreaterThanOrEqual(-0.05)
    expect(block.rotation).toBeLessThanOrEqual(0.05)
    expect(block.rect.width).toBeGreaterThanOrEqual(64.8 - 1e-9)
    expect(block.rect.width).toBeLessThanOrEqual(81 + 1e-9)
    expect(block.rect.depth).toBeGreaterThanOrEqual(50.4 - 1e-9)
    expect(block.rect.depth).toBeLessThanOrEqual(63 + 1e-9)
  }
})

it('builds the expanded city deterministically', () => {
  expect(buildCity()).toEqual(buildCity())
})

it('lays out the park, field, coast and district label', () => {
  const city = buildCity()
  expect(city.park).toEqual({ x: 0, z: -44, width: 90, depth: 70 })
  expect(city.field).toEqual({ x: 216, z: 44, width: 90, depth: 70 })
  expect(city.promenade).toEqual({ x: 0, z: 195, width: 3150, depth: 20 })
  expect(city.beach).toEqual({ x: 0, z: 225, width: 3150, depth: 40 })
  expect(city.ocean).toEqual({ x: 0, z: 922.5, width: 3350, depth: 1355 })
  expect(city.coast).toEqual({
    promenadeY: 0,
    beachY: -0.8,
    oceanY: -0.9,
    waterlineZ: 245,
  })
  expect(city.district).toEqual({ text: 'Greater Carabayork', anchor: [480, 18, -520] })
})

it('extends the promenade and beach across the full city width', () => {
  const city = buildCity()
  const west = city.bounds.x - city.bounds.width / 2
  const east = city.bounds.x + city.bounds.width / 2

  for (const strip of [city.promenade, city.beach]) {
    expect(strip.x - strip.width / 2).toBeLessThanOrEqual(west)
    expect(strip.x + strip.width / 2).toBeGreaterThanOrEqual(east)
  }
})

it('gives every landmark an outline and the park a ground footprint', () => {
  const city = buildCity()
  expect(city.landmarks.every((l) => l.outline === (l.height > 0 ? 'mass' : 'ground'))).toBe(true)
  const park = city.landmarks.find((l) => l.id === 'park')!
  expect(park.height).toBe(0)
  expect(park.labelAnchor).toEqual([0, 6, -44])
})
