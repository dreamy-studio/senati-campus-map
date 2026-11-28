import { buildFabric } from './fabric'
import { buildCity } from './layout'
import type { Rect } from './types'
import { zoneForBlock } from './zoning'

const city = buildCity()
const mixedBlocks = city.blocks.filter((block) => zoneForBlock(block, city) === 'mixed')

function key(block: { col: number; row: number }): string {
  return `${block.col},${block.row}`
}

function containingBlock(item: { x: number; z: number }) {
  const block = city.blocks.find(
    ({ rect }) =>
      Math.abs(item.x - rect.x) < rect.width / 2
      && Math.abs(item.z - rect.z) < rect.depth / 2,
  )
  if (!block) throw new Error(`No block contains ${item.x},${item.z}`)
  return block
}

function fitsInside(item: Rect, rect: Rect): boolean {
  return item.x - item.width / 2 >= rect.x - rect.width / 2
    && item.x + item.width / 2 <= rect.x + rect.width / 2
    && item.z - item.depth / 2 >= rect.z - rect.depth / 2
    && item.z + item.depth / 2 <= rect.z + rect.depth / 2
}

function overlaps(a: Rect, b: Rect): boolean {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2
    && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
}

it('is deterministic for a seed', () => {
  expect(buildFabric(20261128)).toEqual(buildFabric(20261128))
  expect(buildFabric(1)).not.toEqual(buildFabric(2))
})

it('fills mixed blocks only', () => {
  const fabric = buildFabric()

  for (const item of [...fabric.buildings, ...fabric.greens]) {
    expect(zoneForBlock(containingBlock(item), city)).toBe('mixed')
  }
})

it('keeps fabric inside its block and clear of landmarks, park and field', () => {
  const fabric = buildFabric()

  for (const building of fabric.buildings) {
    const block = containingBlock(building)
    expect(fitsInside(building, block.rect)).toBe(true)

    for (const special of [...city.landmarks.map((landmark) => landmark.footprint), city.park, city.field]) {
      expect(overlaps(building, special)).toBe(false)
    }
  }
})

it('never overlaps two fabric buildings', () => {
  const buildings = buildFabric().buildings
  for (let i = 0; i < buildings.length; i += 1) {
    for (let j = i + 1; j < buildings.length; j += 1) {
      expect(overlaps(buildings[i], buildings[j])).toBe(false)
    }
  }
})

it('puts exactly one pocket green in every mixed block', () => {
  const counts = new Map<string, number>()
  for (const green of buildFabric().greens) {
    const blockKey = key(containingBlock(green))
    counts.set(blockKey, (counts.get(blockKey) ?? 0) + 1)
    expect(fitsInside(green, containingBlock(green).rect)).toBe(true)
  }

  expect([...counts.values()].every((count) => count === 1)).toBe(true)
  for (const block of mixedBlocks) {
    expect(counts.get(key(block))).toBe(1)
  }
})

it('varies lot layouts, heights and building classes', () => {
  const buildings = buildFabric().buildings
  const kinds = [...new Set(buildings.map((building) => building.kind))].sort()
  const heights = new Set(buildings.map((building) => Math.round(building.height)))

  expect(kinds).toEqual(['low', 'mid', 'tower'])
  expect(heights.size).toBeGreaterThanOrEqual(3)

  for (const building of buildings) {
    if (building.kind === 'low') {
      expect(building.height).toBeGreaterThanOrEqual(6)
      expect(building.height).toBeLessThanOrEqual(14)
    } else if (building.kind === 'mid') {
      expect(building.height).toBeGreaterThanOrEqual(12)
      expect(building.height).toBeLessThanOrEqual(26)
    } else {
      expect(building.height).toBeGreaterThanOrEqual(24)
      expect(building.height).toBeLessThanOrEqual(44)
    }
  }
})
