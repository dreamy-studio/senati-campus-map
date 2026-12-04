import { buildCity } from './layout'
import { buildHouses } from './residential'
import type { House } from './residential'
import { zoneForBlock } from './zoning'

const city = buildCity()
const residentialBlocks = city.blocks.filter((block) => zoneForBlock(block, city) === 'residential')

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

function bounds(house: House) {
  const cosine = Math.abs(Math.cos(house.rotation))
  const sine = Math.abs(Math.sin(house.rotation))
  return {
    x: house.x,
    z: house.z,
    width: house.width * cosine + house.depth * sine,
    depth: house.width * sine + house.depth * cosine,
  }
}

function fitsInside(house: House, rect: { x: number; z: number; width: number; depth: number }) {
  const box = bounds(house)
  return box.x - box.width / 2 >= rect.x - rect.width / 2
    && box.x + box.width / 2 <= rect.x + rect.width / 2
    && box.z - box.depth / 2 >= rect.z - rect.depth / 2
    && box.z + box.depth / 2 <= rect.z + rect.depth / 2
}

function overlaps(a: House, b: House): boolean {
  const first = bounds(a)
  const second = bounds(b)
  return Math.abs(first.x - second.x) < (first.width + second.width) / 2
    && Math.abs(first.z - second.z) < (first.depth + second.depth) / 2
}

it('is deterministic for a seed', () => {
  expect(buildHouses(20261128)).toEqual(buildHouses(20261128))
  expect(buildHouses(1)).not.toEqual(buildHouses(2))
})

it('keeps each block\u2019s houses independent of blocks trimmed from the map', () => {
  const full = buildHouses()
  const kept = city.blocks.filter((block) => block.col >= 0)
  const trimmed = buildHouses(20261128, { ...city, blocks: kept })
  const keptKeys = new Set(kept.map(key))

  expect(trimmed).toEqual(full.filter((house) => keptKeys.has(key(containingBlock(house)))))
})

it('places exactly four rotated houses in each residential block', () => {
  const houses = buildHouses()
  const counts = new Map<string, number>()

  expect(houses).toHaveLength(residentialBlocks.length * 4)

  for (const house of houses) {
    const block = containingBlock(house)
    expect(zoneForBlock(block, city)).toBe('residential')
    expect(fitsInside(house, block.rect)).toBe(true)
    expect(house.rotation - block.rotation).toBeOneOf([0, Math.PI / 2])
    counts.set(key(block), (counts.get(key(block)) ?? 0) + 1)
  }

  for (const block of residentialBlocks) {
    expect(counts.get(key(block))).toBe(4)
  }
})

it('uses block jitter for at least one house rotation', () => {
  expect(buildHouses().some((house) =>
    house.rotation !== 0 && house.rotation !== Math.PI / 2,
  )).toBe(true)
})

it('never overlaps two houses in the same block', () => {
  const byBlock = new Map<string, House[]>()
  for (const house of buildHouses()) {
    const blockKey = key(containingBlock(house))
    const group = byBlock.get(blockKey) ?? []
    group.push(house)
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

it('extends housing beyond the old five-by-four core', () => {
  expect(buildHouses().some((house) =>
    house.x < -261 || house.x > 261 || house.z < -167 || house.z > 167,
  )).toBe(true)
})
