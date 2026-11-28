import type { Block, CityModel, Landmark, LandmarkType, Rect, Road } from './types'

export const GRID = {
  cols: 5,
  rows: 4,
  blockWidth: 90,
  blockDepth: 70,
  streetWidth: 18,
} as const

export const CITY_BOUNDS: Rect = { x: 0, z: 0, width: 558, depth: 370 }

const FIRST_BLOCK_X = -261
const FIRST_BLOCK_Z = -167
const COLUMN_PITCH = GRID.blockWidth + GRID.streetWidth
const ROW_PITCH = GRID.blockDepth + GRID.streetWidth

const VERTICAL_STREET_CENTERS = [-270, -162, -54, 54, 162, 270]
const HORIZONTAL_STREET_CENTERS = [-176, -88, 0, 88, 176]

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

function buildBlocks(): Block[] {
  const blocks: Block[] = []
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      blocks.push({ col, row, rect: blockRect(col, row) })
    }
  }
  return blocks
}

function buildRoads(): Road[] {
  return [
    ...VERTICAL_STREET_CENTERS.map((center, index) => ({
      id: `z-${index}`,
      axis: 'z' as const,
      center,
      width: GRID.streetWidth,
      from: -CITY_BOUNDS.depth / 2,
      to: CITY_BOUNDS.depth / 2,
    })),
    ...HORIZONTAL_STREET_CENTERS.map((center, index) => ({
      id: `x-${index}`,
      axis: 'x' as const,
      center,
      width: GRID.streetWidth,
      from: -CITY_BOUNDS.width / 2,
      to: CITY_BOUNDS.width / 2,
    })),
  ]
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
    promenade: { x: 0, z: 195, width: 1200, depth: 20 },
    beach: { x: 0, z: 225, width: 1200, depth: 40 },
    ocean: { x: 0, z: 922.5, width: 1600, depth: 1355 },
    coast: {
      promenadeY: 0,
      beachY: -0.8,
      oceanY: -0.9,
      waterlineZ: 245,
      foamMinZ: 240,
      foamMaxZ: 250,
    },
    district: { text: 'Residential Area', anchor: [300, 18, -215] },
  }
}
