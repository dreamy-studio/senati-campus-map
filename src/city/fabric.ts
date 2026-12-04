import { buildCity } from './layout'
import { blockRandom } from './random'
import type { CityModel, Rect } from './types'
import { isOuterBlock, zoneForBlock } from './zoning'

export type FabricBuildingKind = 'low' | 'mid' | 'tower'
export type FabricFootprint = 'box' | 'l-shape' | 'stepped' | 'u-shape'

export interface FabricBuilding extends Rect {
  rotation: number
  height: number
  kind: FabricBuildingKind
  footprint: FabricFootprint
}

export type GreenPatch = Rect & { rotation: number }

export interface Fabric {
  buildings: FabricBuilding[]
  greens: GreenPatch[]
}

const DEFAULT_SEED = 20261128
const BLOCK_INSET = 5
const LOT_GAP = 3
const MIN_FILL = 0.68
const MAX_FILL = 0.88
const MIN_LOT_SPAN = 18
const MAX_SPLIT_DEPTH = 3

function kindFor(roll: number, outer: boolean): FabricBuildingKind {
  const towerChance = outer ? 0.12 : 0.03
  const midChance = outer ? 0.32 : 0.38
  if (roll < towerChance) return 'tower'
  if (roll < towerChance + midChance) return 'mid'
  return 'low'
}

function footprintFor(kind: FabricBuildingKind, roll: number): FabricFootprint {
  if (kind === 'tower') return roll < 0.65 ? 'stepped' : 'box'
  if (kind === 'mid') {
    if (roll < 0.4) return 'l-shape'
    if (roll < 0.72) return 'stepped'
    return 'box'
  }
  if (roll < 0.35) return 'l-shape'
  if (roll < 0.58) return 'u-shape'
  return 'box'
}

function heightFor(kind: FabricBuildingKind, random: () => number): number {
  if (kind === 'tower') return 24 + random() * 20
  if (kind === 'mid') return 12 + random() * 14
  return 6 + random() * 8
}

/** Recursively splits `rect` along its longer axis into irregular lots. */
function splitLots(rect: Rect, depth: number, random: () => number): Rect[] {
  const canSplitWidth = rect.width >= MIN_LOT_SPAN * 2 + LOT_GAP
  const canSplitDepth = rect.depth >= MIN_LOT_SPAN * 2 + LOT_GAP
  if (depth >= MAX_SPLIT_DEPTH || (!canSplitWidth && !canSplitDepth)) {
    return [rect]
  }
  if (depth >= 2 && random() < 0.22) {
    return [rect]
  }

  const splitHorizontal = canSplitWidth && (!canSplitDepth || rect.width >= rect.depth)
  const ratio = 0.38 + random() * 0.24

  if (splitHorizontal) {
    const leftWidth = rect.width * ratio - LOT_GAP / 2
    const rightWidth = rect.width * (1 - ratio) - LOT_GAP / 2
    const left: Rect = {
      x: rect.x - rect.width / 2 + leftWidth / 2,
      z: rect.z,
      width: leftWidth,
      depth: rect.depth,
    }
    const right: Rect = {
      x: rect.x + rect.width / 2 - rightWidth / 2,
      z: rect.z,
      width: rightWidth,
      depth: rect.depth,
    }
    return [...splitLots(left, depth + 1, random), ...splitLots(right, depth + 1, random)]
  }

  const topDepth = rect.depth * ratio - LOT_GAP / 2
  const bottomDepth = rect.depth * (1 - ratio) - LOT_GAP / 2
  const top: Rect = {
    x: rect.x,
    z: rect.z - rect.depth / 2 + topDepth / 2,
    width: rect.width,
    depth: topDepth,
  }
  const bottom: Rect = {
    x: rect.x,
    z: rect.z + rect.depth / 2 - bottomDepth / 2,
    width: rect.width,
    depth: bottomDepth,
  }
  return [...splitLots(top, depth + 1, random), ...splitLots(bottom, depth + 1, random)]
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
    const lots = splitLots(interior, 0, random)
    const greenLot = Math.floor(random() * lots.length)

    lots.forEach((rawLot, lotIndex) => {
      const lot = rotateLot(rawLot, block)
      if (lotIndex === greenLot) {
        greens.push(lot)
        return
      }

      const fillX = MIN_FILL + random() * (MAX_FILL - MIN_FILL)
      const fillZ = MIN_FILL + random() * (MAX_FILL - MIN_FILL)
      const kind = kindFor(random(), isOuterBlock(block))
      const footprint = footprintFor(kind, random())
      const microRotation = (random() - 0.5) * 0.12

      buildings.push({
        x: lot.x,
        z: lot.z,
        width: lot.width * fillX,
        depth: lot.depth * fillZ,
        rotation: lot.rotation + microRotation,
        height: heightFor(kind, random),
        kind,
        footprint,
      })
    })
  }

  return { buildings, greens }
}
