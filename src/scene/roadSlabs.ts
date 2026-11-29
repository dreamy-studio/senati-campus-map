import type { Road } from '../city/types'

export interface RoadSlab {
  position: readonly [x: number, y: number, z: number]
  scale: readonly [width: number, height: number, depth: number]
  rotation?: number
}

const CASING_Y = 0.005
const SURFACE_Y = 0.02
const SLAB_HEIGHT = 0.02
const LOCAL_SURFACE_WIDTH = 14

export interface StraightRoadSlabs {
  casing: RoadSlab
  surface: RoadSlab
}

/** Straight slabs for the one road that must not bend near the promenade. */
export function straightRoadSlabs(road: Road): StraightRoadSlabs {
  const start = road.points[0]
  const end = road.points[road.points.length - 1]
  const vertical = Math.abs(end[0] - start[0]) < Math.abs(end[1] - start[1])
  const along = vertical
    ? (start[1] + end[1]) / 2
    : (start[0] + end[0]) / 2
  const length = vertical
    ? Math.abs(end[1] - start[1])
    : Math.abs(end[0] - start[0])
  const cross = vertical ? start[0] : start[1]
  const surfaceWidth = road.kind === 'arterial' ? road.width : LOCAL_SURFACE_WIDTH

  return {
    casing: vertical
      ? { position: [cross, CASING_Y, along], scale: [road.width, SLAB_HEIGHT, length] }
      : { position: [along, CASING_Y, cross], scale: [length, SLAB_HEIGHT, road.width] },
    surface: vertical
      ? { position: [cross, SURFACE_Y, along], scale: [surfaceWidth, SLAB_HEIGHT, length] }
      : { position: [along, SURFACE_Y, cross], scale: [length, SLAB_HEIGHT, surfaceWidth] },
  }
}
