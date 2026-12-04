import { buildCity } from './layout'
import { blockRandom } from './random'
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

function rotateLot(lot: Rect, block: { rect: Rect; rotation: number }): Rect {
  const dx = lot.x - block.rect.x
  const dz = lot.z - block.rect.z
  const cosine = Math.cos(block.rotation)
  const sine = Math.sin(block.rotation)
  return {
    ...lot,
    x: block.rect.x + dx * cosine - dz * sine,
    z: block.rect.z + dx * sine + dz * cosine,
  }
}

/** Four seeded low-rise houses in every residential-zone block. */
export function buildHouses(seed: number = DEFAULT_SEED, city: CityModel = buildCity()): House[] {
  const houses: House[] = []

  for (const block of city.blocks) {
    if (zoneForBlock(block, city) !== 'residential') continue

    const random = blockRandom(seed, block)
    const interior: Rect = {
      x: block.rect.x,
      z: block.rect.z,
      width: block.rect.width - BLOCK_INSET * 2,
      depth: block.rect.depth - BLOCK_INSET * 2,
    }

    for (let row = 0; row < 2; row += 1) {
      for (let column = 0; column < 2; column += 1) {
        const lot = rotateLot(lotAt(interior, column, row), block)
        const width = 10 + random() * (MAX_WIDTH - 10)
        const depth = 8 + random() * (MAX_DEPTH - 8)
        const height = 5 + random() * 4
        const orientation = random() < 0.5 ? 0 : Math.PI / 2
        const rotation = block.rotation + orientation
        const cosine = Math.abs(Math.cos(rotation))
        const sine = Math.abs(Math.sin(rotation))
        const halfX = (width * cosine + depth * sine) / 2
        const halfZ = (width * sine + depth * cosine) / 2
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
