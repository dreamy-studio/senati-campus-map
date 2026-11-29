import { buildCity, blockRect, GRID } from './layout'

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

it('spans a 13 by 9 grid with 24 roads around the unchanged core', () => {
  const city = buildCity()
  expect(GRID).toMatchObject({
    minCol: -4,
    maxCol: 8,
    minRow: -5,
    maxRow: 3,
    cols: 13,
    rows: 9,
    blockWidth: 90,
    blockDepth: 70,
    streetWidth: 18,
  })
  expect(city.blocks).toHaveLength(117)
  expect(city.bounds).toEqual({ x: 0, z: -220, width: 1422, depth: 810 })
  expect(city.roads).toHaveLength(24)
  expect(city.roads.filter((r) => r.axis === 'z').map((r) => r.center)).toEqual([
    -702, -594, -486, -378, -270, -162, -54, 54, 162, 270, 378, 486, 594, 702,
  ])
  expect(city.roads.filter((r) => r.axis === 'x').map((r) => r.center)).toEqual([
    -616, -528, -440, -352, -264, -176, -88, 0, 88, 176,
  ])
  expect(blockRect(0, 0)).toEqual({ x: -216, z: -132, width: 90, depth: 70 })
  expect(blockRect(-4, -5)).toEqual({ x: -648, z: -572, width: 90, depth: 70 })
  expect(blockRect(8, 3)).toEqual({ x: 648, z: 132, width: 90, depth: 70 })
})

it('classes every third street as arterial and keeps roads inside the bounds', () => {
  const city = buildCity()
  expect(city.roads.filter((r) => r.kind === 'arterial')).toHaveLength(9)
  expect(city.roads.filter((r) => r.kind === 'local')).toHaveLength(15)

  const extents = city.roads.flatMap((road) => {
    const half = road.width / 2
    return road.axis === 'z'
      ? [{ min: road.center - half, max: road.center + half }]
      : [{ min: road.from, max: road.to }]
  })
  expect(Math.min(...extents.map((extent) => extent.min))).toBe(-711)
  expect(Math.max(...extents.map((extent) => extent.max))).toBe(711)

  const horizontal = city.roads.filter((road) => road.axis === 'x')
  expect(Math.min(...horizontal.map((road) => road.center - road.width / 2))).toBe(-625)
  expect(Math.max(...horizontal.map((road) => road.center + road.width / 2))).toBe(185)
})

it('lays out the park, field, coast and district label', () => {
  const city = buildCity()
  expect(city.park).toEqual({ x: 0, z: -44, width: 90, depth: 70 })
  expect(city.field).toEqual({ x: 216, z: 44, width: 90, depth: 70 })
  expect(city.promenade).toEqual({ x: 0, z: 195, width: 1422, depth: 20 })
  expect(city.beach).toEqual({ x: 0, z: 225, width: 1422, depth: 40 })
  expect(city.ocean).toEqual({ x: 0, z: 922.5, width: 1600, depth: 1355 })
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
