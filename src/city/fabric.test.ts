import { buildFabric } from './fabric'
import { buildCity } from './layout'
import type { Rect } from './types'
import { zoneForBlock } from './zoning'

const city = buildCity()
const mixedBlocks = city.blocks.filter((block) => zoneForBlock(block, city) === 'mixed')

type Rotated = Rect & { rotation: number }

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

function bounds(item: Rect & { rotation?: number }): Rect {
  const cosine = Math.abs(Math.cos(item.rotation ?? 0))
  const sine = Math.abs(Math.sin(item.rotation ?? 0))
  return {
    x: item.x,
    z: item.z,
    width: item.width * cosine + item.depth * sine,
    depth: item.width * sine + item.depth * cosine,
  }
}

function fitsInside(item: Rect & { rotation?: number }, rect: Rect): boolean {
  const box = bounds(item)
  return box.x - box.width / 2 >= rect.x - rect.width / 2
    && box.x + box.width / 2 <= rect.x + rect.width / 2
    && box.z - box.depth / 2 >= rect.z - rect.depth / 2
    && box.z + box.depth / 2 <= rect.z + rect.depth / 2
}

function overlaps(a: Rotated, b: Rotated): boolean {
  const first = bounds(a)
  const second = bounds(b)
  return Math.abs(first.x - second.x) < (first.width + second.width) / 2
    && Math.abs(first.z - second.z) < (first.depth + second.depth) / 2
}

it('is deterministic for a seed', () => {
  const first = buildFabric(20261128)
  expect(first).toEqual(buildFabric(20261128))
  expect(buildFabric(1)).not.toEqual(buildFabric(2))
  expect([...first.buildings, ...first.greens].every((item) => Number.isFinite(item.rotation))).toBe(true)
})

it('keeps each block\u2019s infill independent of blocks trimmed from the map', () => {
  const full = buildFabric()
  const kept = city.blocks.filter((block) => block.col >= 0)
  const trimmed = buildFabric(20261128, { ...city, blocks: kept })
  const keptKeys = new Set(kept.map(key))
  const inKeptBlock = (item: { x: number; z: number }) => keptKeys.has(key(containingBlock(item)))

  expect(trimmed).toEqual({
    buildings: full.buildings.filter(inKeptBlock),
    greens: full.greens.filter(inKeptBlock),
  })
})

it('fills mixed blocks only', () => {
  const fabric = buildFabric()

  for (const item of [...fabric.buildings, ...fabric.greens]) {
    expect(zoneForBlock(containingBlock(item), city)).toBe('mixed')
  }
})

it('rotates every lot with its source block', () => {
  const fabric = buildFabric()
  for (const green of fabric.greens) {
    const block = containingBlock(green)
    expect(green.rotation).toBe(block.rotation)
    expect(Math.abs(green.x - block.rect.x)).toBeLessThan(block.rect.width / 2)
    expect(Math.abs(green.z - block.rect.z)).toBeLessThan(block.rect.depth / 2)
  }
  for (const building of fabric.buildings) {
    const block = containingBlock(building)
    expect(Math.abs(building.rotation - block.rotation)).toBeLessThanOrEqual(0.060001)
    expect(Math.abs(building.x - block.rect.x)).toBeLessThan(block.rect.width / 2)
    expect(Math.abs(building.z - block.rect.z)).toBeLessThan(block.rect.depth / 2)
  }
})

it('keeps fabric inside its block and clear of landmarks, park and field', () => {
  const fabric = buildFabric()

  for (const building of fabric.buildings) {
    const block = containingBlock(building)
    expect(fitsInside(building, block.rect)).toBe(true)

    for (const special of [...city.landmarks.map((landmark) => landmark.footprint), city.park, city.field]) {
      expect(overlaps(building, { ...special, rotation: 0 })).toBe(false)
    }
  }
  for (const green of fabric.greens) {
    expect(fitsInside(green, containingBlock(green).rect)).toBe(true)
  }
})

it('never overlaps two fabric buildings in the same block', () => {
  const byBlock = new Map<string, Rotated[]>()
  for (const building of buildFabric().buildings) {
    const blockKey = key(containingBlock(building))
    const group = byBlock.get(blockKey) ?? []
    group.push(building)
    byBlock.set(blockKey, group)
  }

  for (const group of byBlock.values()) {
    for (let i = 0; i < group.length; i += 1) {
      for (let j = i + 1; j < group.length; j += 1) {
        expect(overlaps(group[i], group[j])).toBe(false)
      }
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
