import type { Block, CityModel, Rect } from './types'

export type BlockZone = 'civic' | 'park' | 'residential' | 'mixed'

const CORE_MAX_COL = 4
const CORE_MAX_ROW = 3

function overlaps(a: Rect, b: Rect): boolean {
  return Math.abs(a.x - b.x) < (a.width + b.width) / 2
    && Math.abs(a.z - b.z) < (a.depth + b.depth) / 2
}

/** Blocks outside the hand-authored 5 × 4 core, including the side wings on the last core row. */
export function isOuterBlock(block: Pick<Block, 'col' | 'row'>): boolean {
  return block.col < 0
    || block.col > CORE_MAX_COL
    || block.row < 0
    || block.row > CORE_MAX_ROW
}

function isResidentialPocket(block: Pick<Block, 'col' | 'row'>): boolean {
  return Math.abs(block.col * 2 + block.row * 3) % 7 < 2
}

export function zoneForBlock(block: Block, city: CityModel): BlockZone {
  if (overlaps(block.rect, city.park) || overlaps(block.rect, city.field)) {
    return 'park'
  }

  if (city.landmarks.some(
    (landmark) => landmark.block.col === block.col && landmark.block.row === block.row,
  )) {
    return 'civic'
  }

  if (isOuterBlock(block) && isResidentialPocket(block)) {
    return 'residential'
  }

  return 'mixed'
}
