import { buildCity } from './layout'
import { mulberry32 } from './random'
import type { Block, CityModel, Rect } from './types'

export interface FabricBuilding {
  x: number
  z: number
  width: number
  depth: number
  height: number
}

export interface GreenPatch {
  x: number
  z: number
  width: number
  depth: number
}

export interface Fabric {
  buildings: FabricBuilding[]
  greens: GreenPatch[]
}

const DEFAULT_SEED = 20261128
const BLOCK_INSET = 6
const LOT_GAP = 3
const COLUMNS = 3
const ROWS = 2
const MIN_FILL = 0.72
const MAX_FILL = 0.86
const MIN_HEIGHT = 6
const MAX_HEIGHT = 14

function overlaps(a: Rect, b: Rect): boolean {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2
    && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
}

function hasLandmark(block: Block, city: CityModel): boolean {
  return city.landmarks.some(
    (landmark) => landmark.block.col === block.col && landmark.block.row === block.row,
  )
}

function isParkOrField(block: Block, city: CityModel): boolean {
  return overlaps(block.rect, city.park) || overlaps(block.rect, city.field)
}

/** Deterministic infill for the blocks that have no landmark, park or field. */
export function buildFabric(seed: number = DEFAULT_SEED): Fabric {
  const city = buildCity()
  const random = mulberry32(seed)
  const buildings: FabricBuilding[] = []
  const greens: GreenPatch[] = []

  for (const block of city.blocks) {
    if (hasLandmark(block, city) || isParkOrField(block, city)) continue

    const interior = {
      x: block.rect.x,
      z: block.rect.z,
      width: block.rect.width - BLOCK_INSET * 2,
      depth: block.rect.depth - BLOCK_INSET * 2,
    }
    const lotWidth = interior.width / COLUMNS
    const lotDepth = interior.depth / ROWS

    for (let row = 0; row < ROWS; row += 1) {
      for (let column = 0; column < COLUMNS; column += 1) {
        const lot = {
          x: interior.x - interior.width / 2 + (column + 0.5) * lotWidth,
          z: interior.z - interior.depth / 2 + (row + 0.5) * lotDepth,
          width: lotWidth - LOT_GAP,
          depth: lotDepth - LOT_GAP,
        }

        if (row === 0 && column === 1) {
          greens.push(lot)
          continue
        }

        const fill = MIN_FILL + random() * (MAX_FILL - MIN_FILL)
        buildings.push({
          x: lot.x,
          z: lot.z,
          width: lot.width * fill,
          depth: lot.depth * fill,
          height: MIN_HEIGHT + random() * (MAX_HEIGHT - MIN_HEIGHT),
        })
      }
    }
  }

  return { buildings, greens }
}
