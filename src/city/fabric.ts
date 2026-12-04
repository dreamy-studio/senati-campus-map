import { buildCity } from './layout'
import { blockRandom } from './random'
import type { CityModel, Rect } from './types'
import { isOuterBlock, zoneForBlock } from './zoning'

export type FabricBuildingKind = 'low' | 'mid' | 'tower'

export interface FabricBuilding extends Rect {
  rotation: number
  height: number
  kind: FabricBuildingKind
}

export type GreenPatch = Rect & { rotation: number }

export interface Fabric {
  buildings: FabricBuilding[]
  greens: GreenPatch[]
}

const DEFAULT_SEED = 20261128
const BLOCK_INSET = 5
const LOT_GAP = 3
const MIN_FILL = 0.7
const MAX_FILL = 0.9

interface LotGrid {
  columns: number
  rows: number
}

function gridFor(roll: number): LotGrid {
  if (roll < 0.34) return { columns: 2, rows: 2 }
  if (roll < 0.67) return { columns: 3, rows: 2 }
  return { columns: 3, rows: 3 }
}

function kindFor(roll: number, outer: boolean): FabricBuildingKind {
  const towerChance = outer ? 0.12 : 0.03
  const midChance = outer ? 0.32 : 0.38
  if (roll < towerChance) return 'tower'
  if (roll < towerChance + midChance) return 'mid'
  return 'low'
}

function heightFor(kind: FabricBuildingKind, random: () => number): number {
  if (kind === 'tower') return 24 + random() * 20
  if (kind === 'mid') return 12 + random() * 14
  return 6 + random() * 8
}

function lotAt(interior: Rect, grid: LotGrid, column: number, row: number): Rect {
  const lotWidth = interior.width / grid.columns
  const lotDepth = interior.depth / grid.rows
  return {
    x: interior.x - interior.width / 2 + (column + 0.5) * lotWidth,
    z: interior.z - interior.depth / 2 + (row + 0.5) * lotDepth,
    width: lotWidth - LOT_GAP,
    depth: lotDepth - LOT_GAP,
  }
}

function rotateLot(lot: Rect, block: { rect: Rect; rotation: number }): Rect & { rotation: number } {
  const dx = lot.x - block.rect.x
  const dz = lot.z - block.rect.z
  const cosine = Math.cos(block.rotation)
  const sine = Math.sin(block.rotation)
  return {
    ...lot,
    x: block.rect.x + dx * cosine - dz * sine,
    z: block.rect.z + dx * sine + dz * cosine,
    rotation: block.rotation,
  }
}

/** Deterministic infill for the mixed blocks of the wider city. */
export function buildFabric(seed: number = DEFAULT_SEED, city: CityModel = buildCity()): Fabric {
  const buildings: FabricBuilding[] = []
  const greens: GreenPatch[] = []

  for (const block of city.blocks) {
    if (zoneForBlock(block, city) !== 'mixed') continue

    const random = blockRandom(seed, block)
    const interior: Rect = {
      x: block.rect.x,
      z: block.rect.z,
      width: block.rect.width - BLOCK_INSET * 2,
      depth: block.rect.depth - BLOCK_INSET * 2,
    }
    const grid = gridFor(random())
    const greenLot = Math.floor(random() * grid.columns * grid.rows)
    let lotIndex = 0

    for (let row = 0; row < grid.rows; row += 1) {
      for (let column = 0; column < grid.columns; column += 1) {
        const lot = rotateLot(lotAt(interior, grid, column, row), block)
        if (lotIndex === greenLot) {
          greens.push(lot)
          lotIndex += 1
          continue
        }
        lotIndex += 1

        const fill = MIN_FILL + random() * (MAX_FILL - MIN_FILL)
        const kind = kindFor(random(), isOuterBlock(block))
        buildings.push({
          x: lot.x,
          z: lot.z,
          width: lot.width * fill,
          depth: lot.depth * fill,
          rotation: lot.rotation,
          height: heightFor(kind, random),
          kind,
        })
      }
    }
  }

  return { buildings, greens }
}
