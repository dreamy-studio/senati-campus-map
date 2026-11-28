import type { Road } from '../city/types'

export interface RoadSlab {
  position: readonly [x: number, y: number, z: number]
  scale: readonly [width: number, height: number, depth: number]
}

const CASING_Y = 0.005
const SURFACE_Y = 0.02
const MARKING_Y = 0.04
const SLAB_HEIGHT = 0.02
const MARKING_HEIGHT = 0.01
const LOCAL_SURFACE_WIDTH = 14

const ARTERIAL_DASH_PITCH = 9
const ARTERIAL_DASH_LENGTH = 4.5
const ARTERIAL_DASH_WIDTH = 0.45
const LOCAL_TICK_PITCH = 14
const LOCAL_TICK_LENGTH = 2
const LOCAL_TICK_WIDTH = 0.35
const INTERSECTION_CLEARANCE = 1

const CROSSING_OFFSETS = [-5.25, -1.75, 1.75, 5.25] as const
const CROSSING_BAR_WIDTH = 0.8
const CROSSING_BAR_LENGTH_RATIO = 0.8

function roadSlab(
  road: Road,
  crossWidth: number,
  alongLength: number,
  y: number,
  height: number,
  along = (road.from + road.to) / 2,
): RoadSlab {
  return road.axis === 'z'
    ? {
      position: [road.center, y, along],
      scale: [crossWidth, height, alongLength],
    }
    : {
      position: [along, y, road.center],
      scale: [alongLength, height, crossWidth],
    }
}

export function roadCasings(roads: readonly Road[]): readonly RoadSlab[] {
  return roads.map((road) => roadSlab(road, road.width, road.to - road.from, CASING_Y, SLAB_HEIGHT))
}

export function roadSurfaces(roads: readonly Road[]): readonly RoadSlab[] {
  return roads.map((road) => roadSlab(
    road,
    road.kind === 'arterial' ? road.width : LOCAL_SURFACE_WIDTH,
    road.to - road.from,
    SURFACE_Y,
    SLAB_HEIGHT,
  ))
}

function markings(
  roads: readonly Road[],
  kind: Road['kind'],
  pitch: number,
  length: number,
  width: number,
): readonly RoadSlab[] {
  const slabs: RoadSlab[] = []

  for (const road of roads) {
    if (road.kind !== kind) continue
    const crossings = roads.filter((other) => other.axis !== road.axis)

    for (let along = road.from + pitch / 2; along < road.to; along += pitch) {
      const insideIntersection = crossings.some(
        (other) => Math.abs(along - other.center)
          < other.width / 2 + length / 2 + INTERSECTION_CLEARANCE,
      )
      if (insideIntersection) continue
      slabs.push(roadSlab(road, width, length, MARKING_Y, MARKING_HEIGHT, along))
    }
  }

  return slabs
}

export function arterialDashes(roads: readonly Road[]): readonly RoadSlab[] {
  return markings(roads, 'arterial', ARTERIAL_DASH_PITCH, ARTERIAL_DASH_LENGTH, ARTERIAL_DASH_WIDTH)
}

export function localTicks(roads: readonly Road[]): readonly RoadSlab[] {
  return markings(roads, 'local', LOCAL_TICK_PITCH, LOCAL_TICK_LENGTH, LOCAL_TICK_WIDTH)
}

/** Four parallel zebra bars across each arterial crossing. */
export function arterialCrossings(roads: readonly Road[]): readonly RoadSlab[] {
  const vertical = roads.filter((road) => road.axis === 'z' && road.kind === 'arterial')
  const horizontal = roads.filter((road) => road.axis === 'x' && road.kind === 'arterial')
  const slabs: RoadSlab[] = []

  for (const down of vertical) {
    for (const across of horizontal) {
      for (const offset of CROSSING_OFFSETS) {
        slabs.push({
          position: [down.center + offset, MARKING_Y, across.center],
          scale: [CROSSING_BAR_WIDTH, MARKING_HEIGHT, across.width * CROSSING_BAR_LENGTH_RATIO],
        })
      }
    }
  }

  return slabs
}
