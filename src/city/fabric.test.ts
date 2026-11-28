import { buildFabric } from './fabric'
import { blockRect, buildCity } from './layout'

const EMPTY_BLOCKS = [
  { col: 1, row: 1 },
  { col: 2, row: 2 },
  { col: 0, row: 3 },
  { col: 2, row: 3 },
  { col: 3, row: 3 },
  { col: 4, row: 3 },
] as const

it('is deterministic for a seed', () => {
  expect(buildFabric(20261128)).toEqual(buildFabric(20261128))
  expect(buildFabric(1)).not.toEqual(buildFabric(2))
})

it('fills each empty block with five buildings and one green', () => {
  const fabric = buildFabric()
  expect(fabric.buildings).toHaveLength(30)
  expect(fabric.greens).toHaveLength(6)

  for (const { col, row } of EMPTY_BLOCKS) {
    const block = blockRect(col, row)
    const inside = (item: { x: number; z: number }) =>
      Math.abs(item.x - block.x) < block.width / 2 &&
      Math.abs(item.z - block.z) < block.depth / 2
    expect(fabric.buildings.filter(inside)).toHaveLength(5)
    expect(fabric.greens.filter(inside)).toHaveLength(1)
  }
})

it('keeps fabric inside blocks and clear of landmarks', () => {
  const city = buildCity()
  const fabric = buildFabric()

  for (const building of fabric.buildings) {
    expect(building.width).toBeGreaterThan(0)
    expect(building.depth).toBeGreaterThan(0)
    expect(building.height).toBeGreaterThanOrEqual(6)
    expect(building.height).toBeLessThanOrEqual(14)

    expect(city.blocks.some(({ rect }) =>
      building.x - building.width / 2 >= rect.x - rect.width / 2 &&
      building.x + building.width / 2 <= rect.x + rect.width / 2 &&
      building.z - building.depth / 2 >= rect.z - rect.depth / 2 &&
      building.z + building.depth / 2 <= rect.z + rect.depth / 2,
    )).toBe(true)

    for (const landmark of city.landmarks) {
      const f = landmark.footprint
      const overlapX = Math.abs(building.x - f.x) < (building.width + f.width) / 2
      const overlapZ = Math.abs(building.z - f.z) < (building.depth + f.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})

it('never overlaps two fabric buildings', () => {
  const buildings = buildFabric().buildings
  for (let i = 0; i < buildings.length; i += 1) {
    for (let j = i + 1; j < buildings.length; j += 1) {
      const a = buildings[i]
      const b = buildings[j]
      const overlapX = Math.abs(a.x - b.x) < (a.width + b.width) / 2
      const overlapZ = Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})

it('keeps every green inside a block and clear of buildings', () => {
  const city = buildCity()
  const { buildings, greens } = buildFabric()

  for (const green of greens) {
    expect(city.blocks.some(({ rect }) =>
      green.x - green.width / 2 >= rect.x - rect.width / 2 &&
      green.x + green.width / 2 <= rect.x + rect.width / 2 &&
      green.z - green.depth / 2 >= rect.z - rect.depth / 2 &&
      green.z + green.depth / 2 <= rect.z + rect.depth / 2,
    )).toBe(true)

    for (const building of buildings) {
      const overlapX = Math.abs(green.x - building.x) < (green.width + building.width) / 2
      const overlapZ = Math.abs(green.z - building.z) < (green.depth + building.depth) / 2
      expect(overlapX && overlapZ).toBe(false)
    }
  }
})
