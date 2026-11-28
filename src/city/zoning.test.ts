import { buildFabric } from './fabric'
import { buildCity } from './layout'
import { buildHouses } from './residential'
import { zoneForBlock } from './zoning'

const city = buildCity()

function blockAt(col: number, row: number) {
  const block = city.blocks.find((candidate) => candidate.col === col && candidate.row === row)
  if (!block) throw new Error(`Missing block ${col},${row}`)
  return block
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

function key(block: { col: number; row: number }): string {
  return `${block.col},${block.row}`
}

it('classifies landmark, park and field blocks before every other zone', () => {
  for (const landmark of city.landmarks) {
    const expected = landmark.type === 'park' ? 'park' : 'civic'
    expect(zoneForBlock(blockAt(landmark.block.col, landmark.block.row), city)).toBe(expected)
  }
  expect(zoneForBlock(blockAt(2, 1), city)).toBe('park')
  expect(zoneForBlock(blockAt(4, 2), city)).toBe('park')
})

it('keeps the empty core blocks mixed', () => {
  for (const [col, row] of [[1, 1], [2, 2], [0, 3], [2, 3]] as const) {
    expect(zoneForBlock(blockAt(col, row), city)).toBe('mixed')
  }
})

it('scatters residential pockets around all four sides of the core', () => {
  const residential = city.blocks.filter((block) => zoneForBlock(block, city) === 'residential')

  expect(residential.length).toBeGreaterThan(0)
  expect(residential.length).toBeLessThan(city.blocks.length / 3)
  expect(residential.some((block) => block.row < 0)).toBe(true)
  expect(residential.some((block) => block.row === 3 && (block.col < 0 || block.col > 4))).toBe(true)
  expect(residential.some((block) => block.col < 0)).toBe(true)
  expect(residential.some((block) => block.col > 4)).toBe(true)
})

it('assigns one zone per block and never lets fabric and houses claim the same block', () => {
  for (const block of city.blocks) {
    expect(['civic', 'park', 'residential', 'mixed']).toContain(zoneForBlock(block, city))
  }

  const fabricBlocks = new Set(buildFabric().buildings.map((building) => key(containingBlock(building))))
  const houseBlocks = new Set(buildHouses().map((house) => key(containingBlock(house))))

  expect([...fabricBlocks].some((block) => houseBlocks.has(block))).toBe(false)
  for (const block of fabricBlocks) {
    const [col, row] = block.split(',').map(Number)
    expect(zoneForBlock(blockAt(col, row), city)).toBe('mixed')
  }
  for (const block of houseBlocks) {
    const [col, row] = block.split(',').map(Number)
    expect(zoneForBlock(blockAt(col, row), city)).toBe('residential')
  }
})
