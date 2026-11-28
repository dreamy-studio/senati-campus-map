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
  const rotated = Math.abs(Math.sin(house.rotation)) > 0.5
  return {
    x: house.x,
    z: house.z,
    width: rotated ? house.depth : house.width,
    depth: rotated ? house.width : house.depth,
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

it('places exactly four houses in each residential block', () => {
  const houses = buildHouses()
  const counts = new Map<string, number>()

  expect(houses).toHaveLength(residentialBlocks.length * 4)

  for (const house of houses) {
    const block = containingBlock(house)
    expect(zoneForBlock(block, city)).toBe('residential')
    expect(fitsInside(house, block.rect)).toBe(true)
    const blockKey = key(block)
    counts.set(blockKey, (counts.get(blockKey) ?? 0) + 1)
  }

  for (const block of residentialBlocks) {
    expect(counts.get(key(block))).toBe(4)
  }
})

it('never overlaps two houses', () => {
  const houses = buildHouses()
  for (let i = 0; i < houses.length; i += 1) {
    for (let j = i + 1; j < houses.length; j += 1) {
      expect(overlaps(houses[i], houses[j])).toBe(false)
    }
  }
})

it('extends housing beyond the old five-by-four core', () => {
  expect(buildHouses().some((house) =>
    house.x < -261 || house.x > 261 || house.z < -167 || house.z > 167,
  )).toBe(true)
})
