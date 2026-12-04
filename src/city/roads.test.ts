import { buildCity } from './layout'
import { buildCurvedRoads, type RoadGrid } from './roads'

const GRID: RoadGrid = {
  minCol: -5,
  maxCol: 9,
  minRow: -13,
  maxRow: 3,
  firstBlockX: -261,
  firstBlockZ: -167,
  pitchX: 108,
  pitchZ: 88,
  streetWidth: 18,
}

const city = buildCity()
const roads = buildCurvedRoads(city.blocks, GRID, city.bounds, 176)

it('builds one curved road per gap with the existing hierarchy', () => {
  expect(roads).toHaveLength(34)
  expect(roads.filter((road) => road.id.startsWith('v-'))).toHaveLength(16)
  expect(roads.filter((road) => road.id.startsWith('h-'))).toHaveLength(18)
  expect(roads.filter((road) => road.kind === 'arterial')).toHaveLength(11)
  expect(roads.filter((road) => road.kind === 'local')).toHaveLength(23)
  expect(new Set(roads.map((road) => road.id)).size).toBe(34)
})

it('anchors the arterial cadence so trimming a wing never reclassifies a street', () => {
  const arterial = roads.filter((road) => road.kind === 'arterial').map((road) => road.id)
  expect(arterial).toEqual([
    'v--3', 'v-0', 'v-3', 'v-6', 'v-9',
    'h--13', 'h--10', 'h--7', 'h--4', 'h--1', 'h-2',
  ])
})

it('samples every road into enough points inside the city bounds', () => {
  const west = city.bounds.x - city.bounds.width / 2
  const east = city.bounds.x + city.bounds.width / 2
  const north = city.bounds.z - city.bounds.depth / 2
  const south = city.bounds.z + city.bounds.depth / 2

  for (const road of roads) {
    expect(road.points.length).toBeGreaterThanOrEqual(10)
    for (const [x, z] of road.points) {
      expect(x).toBeGreaterThanOrEqual(west)
      expect(x).toBeLessThanOrEqual(east)
      expect(z).toBeGreaterThanOrEqual(north)
      expect(z).toBeLessThanOrEqual(south)
    }
  }
})

it('bends the centre lines away from the straight grid', () => {
  let maxDeviation = 0
  for (const road of roads) {
    if (!road.id.startsWith('v-')) continue
    const col = Number(road.id.slice(2))
    const nominalX = GRID.firstBlockX + col * GRID.pitchX - GRID.streetWidth / 2
    for (const [x] of road.points) {
      maxDeviation = Math.max(maxDeviation, Math.abs(x - nominalX))
    }
  }
  expect(maxDeviation).toBeGreaterThan(4)
})

it('keeps the southern road straight and clips vertical roads at the promenade', () => {
  const southern = roads.find((road) => road.id === 'h-4')!
  expect(southern.points.every(([, z]) => z === 176)).toBe(true)

  for (const road of roads.filter((item) => item.id.startsWith('v-'))) {
    expect(road.points[road.points.length - 1][1]).toBe(185)
  }
})

it('keeps every road ribbon clear of the blocks', () => {
  const anchored = new Set([
    ...city.landmarks.map((landmark) => `${landmark.block.col},${landmark.block.row}`),
    '2,1',
    '4,2',
  ])
  const violations: string[] = []
  for (const road of roads) {
    for (const [x, z] of road.points) {
      for (const { col, row, rect } of city.blocks) {
        const clearance = anchored.has(`${col},${row}`)
          ? road.width / 2
          : road.width / 2 + 1
        const overlapsX = Math.abs(x - rect.x) < rect.width / 2 + clearance
        const overlapsZ = Math.abs(z - rect.z) < rect.depth / 2 + clearance
        if (overlapsX && overlapsZ) {
          violations.push(`${road.id} at (${x.toFixed(2)}, ${z.toFixed(2)}) vs (${col}, ${row})`)
        }
      }
    }
  }
  expect(violations.slice(0, 5)).toEqual([])
})
