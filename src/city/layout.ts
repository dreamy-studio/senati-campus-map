import { mulberry32 } from './random'
import type { Block, CityModel, Landmark, LandmarkType, Rect, Road } from './types'

const MIN_COL = -12
const MAX_COL = 16
const MIN_ROW = -13
const MAX_ROW = 3

export const GRID = {
  minCol: MIN_COL,
  maxCol: MAX_COL,
  minRow: MIN_ROW,
  maxRow: MAX_ROW,
  cols: MAX_COL - MIN_COL + 1,
  rows: MAX_ROW - MIN_ROW + 1,
  blockWidth: 90,
  blockDepth: 70,
  streetWidth: 18,
} as const

const FIRST_BLOCK_X = -261
const FIRST_BLOCK_Z = -167
const COLUMN_PITCH = GRID.blockWidth + GRID.streetWidth
const ROW_PITCH = GRID.blockDepth + GRID.streetWidth
const HALF_STREET = GRID.streetWidth / 2

const MIN_X = FIRST_BLOCK_X + MIN_COL * COLUMN_PITCH - GRID.streetWidth
const MAX_X = FIRST_BLOCK_X + (MAX_COL + 1) * COLUMN_PITCH
const MIN_Z = FIRST_BLOCK_Z + MIN_ROW * ROW_PITCH - GRID.streetWidth
const MAX_Z = FIRST_BLOCK_Z + (MAX_ROW + 1) * ROW_PITCH

export const CITY_BOUNDS: Rect = {
  x: (MIN_X + MAX_X) / 2,
  z: (MIN_Z + MAX_Z) / 2,
  width: MAX_X - MIN_X,
  depth: MAX_Z - MIN_Z,
}

interface LandmarkSpec {
  id: string
  name: string
  type: LandmarkType
  col: number
  row: number
  width: number
  depth: number
  height: number
}

const LANDMARKS: readonly LandmarkSpec[] = [
  { id: 'school', name: 'School', type: 'education', col: 0, row: 0, width: 62, depth: 46, height: 12 },
  { id: 'library', name: 'Public Library', type: 'education', col: 1, row: 0, width: 44, depth: 32, height: 10 },
  { id: 'hospital', name: 'Hospital', type: 'health', col: 2, row: 0, width: 70, depth: 50, height: 20 },
  { id: 'pharmacy', name: 'Pharmacy', type: 'health', col: 3, row: 0, width: 34, depth: 26, height: 8 },
  { id: 'police', name: 'Police Station', type: 'safety', col: 4, row: 0, width: 50, depth: 36, height: 9 },
  { id: 'supermarket', name: 'Supermarket', type: 'shopping', col: 0, row: 1, width: 70, depth: 48, height: 11 },
  { id: 'park', name: 'Central Park', type: 'park', col: 2, row: 1, width: 90, depth: 70, height: 0 },
  { id: 'restaurant', name: 'Restaurant', type: 'food', col: 3, row: 1, width: 42, depth: 32, height: 8 },
  { id: 'bakery', name: 'Bakery', type: 'food', col: 4, row: 1, width: 36, depth: 28, height: 6 },
  { id: 'mall', name: 'Shopping Mall', type: 'shopping', col: 0, row: 2, width: 78, depth: 54, height: 15 },
  { id: 'cinema', name: 'Cinema', type: 'leisure', col: 1, row: 2, width: 46, depth: 36, height: 11 },
  { id: 'sports-center', name: 'Sports Center', type: 'sport', col: 3, row: 2, width: 58, depth: 42, height: 10 },
  { id: 'bus-station', name: 'Bus Station', type: 'transport', col: 1, row: 3, width: 70, depth: 30, height: 7 },
]

export function blockRect(col: number, row: number): Rect {
  return {
    x: FIRST_BLOCK_X + col * COLUMN_PITCH + GRID.blockWidth / 2,
    z: FIRST_BLOCK_Z + row * ROW_PITCH + GRID.blockDepth / 2,
    width: GRID.blockWidth,
    depth: GRID.blockDepth,
  }
}

const ANCHORED_CELLS = new Set([
  ...LANDMARKS.map((landmark) => `${landmark.col},${landmark.row}`),
  '2,1',
  '4,2',
])
const SOUTH_BLOCK_LIMIT = 167

function buildBlocks(): Block[] {
  const blocks: Block[] = []
  for (let row = MIN_ROW; row <= MAX_ROW; row += 1) {
    for (let col = MIN_COL; col <= MAX_COL; col += 1) {
      const base = blockRect(col, row)
      if (ANCHORED_CELLS.has(`${col},${row}`)) {
        blocks.push({ col, row, rect: base, rotation: 0 })
        continue
      }

      const random = mulberry32(20261128 ^ ((col + 16) << 8) ^ (row + 16))
      const dx = (random() * 2 - 1) * 3
      const dz = (random() * 2 - 1) * 3
      const width = base.width * (0.72 + random() * 0.18)
      const depth = base.depth * (0.72 + random() * 0.18)
      blocks.push({
        col,
        row,
        rect: {
          x: base.x + dx,
          z: Math.min(base.z + dz, SOUTH_BLOCK_LIMIT - depth / 2),
          width,
          depth,
        },
        rotation: (random() * 2 - 1) * 0.05,
      })
    }
  }
  return blocks
}

function roadKind(index: number): Road['kind'] {
  return index % 3 === 0 ? 'arterial' : 'local'
}

function buildRoads(): Road[] {
  const roads: Road[] = []

  for (let col = MIN_COL; col <= MAX_COL + 1; col += 1) {
    roads.push({
      id: `v-${col}`,
      axis: 'z',
      center: FIRST_BLOCK_X + col * COLUMN_PITCH - HALF_STREET,
      width: GRID.streetWidth,
      from: MIN_Z,
      to: MAX_Z,
      kind: roadKind(col - MIN_COL),
    })
  }

  for (let row = MIN_ROW; row <= MAX_ROW + 1; row += 1) {
    roads.push({
      id: `h-${row}`,
      axis: 'x',
      center: FIRST_BLOCK_Z + row * ROW_PITCH - HALF_STREET,
      width: GRID.streetWidth,
      from: MIN_X,
      to: MAX_X,
      kind: roadKind(row - MIN_ROW),
    })
  }

  return roads
}

function buildLandmarks(): Landmark[] {
  return LANDMARKS.map((spec) => {
    const { x, z } = blockRect(spec.col, spec.row)
    return {
      id: spec.id,
      name: spec.name,
      type: spec.type,
      block: { col: spec.col, row: spec.row },
      footprint: { x, z, width: spec.width, depth: spec.depth },
      height: spec.height,
      labelAnchor: spec.height > 0 ? [x, spec.height + 3, z] : [x, 6, z],
      outline: spec.height > 0 ? 'mass' : 'ground',
    }
  })
}

export function buildCity(): CityModel {
  return {
    bounds: { ...CITY_BOUNDS },
    blocks: buildBlocks(),
    roads: buildRoads(),
    landmarks: buildLandmarks(),
    park: blockRect(2, 1),
    field: blockRect(4, 2),
    promenade: { x: 0, z: 195, width: CITY_BOUNDS.width, depth: 20 },
    beach: { x: 0, z: 225, width: CITY_BOUNDS.width, depth: 40 },
    ocean: { x: 0, z: 922.5, width: CITY_BOUNDS.width + 200, depth: 1355 },
    coast: {
      promenadeY: 0,
      beachY: -0.8,
      oceanY: -0.9,
      waterlineZ: 245,
    },
    district: { text: 'Greater Carabayork', anchor: [480, 18, -520] },
  }
}
