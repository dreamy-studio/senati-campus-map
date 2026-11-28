import { buildCity } from './layout'
import { mulberry32 } from './random'
import type { CityModel, Rect } from './types'
import { zoneForBlock } from './zoning'

export interface House {
  x: number
  z: number
  width: number
  depth: number
  height: number
  rotation: number
}

const DEFAULT_SEED = 20261128
const BLOCK_INSET = 5
const LOT_GAP = 3
const MAX_WIDTH = 14
const MAX_DEPTH = 12
const MAX_JITTER = 2

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function lotAt(interior: Rect, column: number, row: number): Rect {
  const lotWidth = interior.width / 2
  const lotDepth = interior.depth / 2
  return {
    x: interior.x - interior.width / 2 + (column + 0.5) * lotWidth,
    z: interior.z - interior.depth / 2 + (row + 0.5) * lotDepth,
    width: lotWidth - LOT_GAP,
    depth: lotDepth - LOT_GAP,
  }
}

/** Four seeded low-rise houses in every residential-zone block. */
export function buildHouses(seed: number = DEFAULT_SEED): House[] {
  const city: CityModel = buildCity()
  const random = mulberry32(seed)
  const houses: House[] = []

  for (const block of city.blocks) {
    if (zoneForBlock(block, city) !== 'residential') continue

    const interior: Rect = {
      x: block.rect.x,
      z: block.rect.z,
      width: block.rect.width - BLOCK_INSET * 2,
      depth: block.rect.depth - BLOCK_INSET * 2,
    }

    for (let row = 0; row < 2; row += 1) {
      for (let column = 0; column < 2; column += 1) {
        const lot = lotAt(interior, column, row)
        const width = 10 + random() * (MAX_WIDTH - 10)
        const depth = 8 + random() * (MAX_DEPTH - 8)
        const height = 5 + random() * 4
        const rotation = random() < 0.5 ? 0 : Math.PI / 2
        const halfX = rotation === 0 ? width / 2 : depth / 2
        const halfZ = rotation === 0 ? depth / 2 : width / 2
        const limitX = lot.width / 2 - halfX
        const limitZ = lot.depth / 2 - halfZ

        houses.push({
          x: clamp(lot.x + (random() * 2 - 1) * MAX_JITTER, lot.x - limitX, lot.x + limitX),
          z: clamp(lot.z + (random() * 2 - 1) * MAX_JITTER, lot.z - limitZ, lot.z + limitZ),
          width,
          depth,
          height,
          rotation,
        })
      }
    }
  }

  return houses
}
