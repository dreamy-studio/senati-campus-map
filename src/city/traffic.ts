import type { Vec2 } from './types'

export interface LaneLoop {
  id: string
  points: Vec2[]
  length: number
}

export interface Car {
  id: string
  loopId: string
  speed: number
  phase: number
}

export interface CarPose {
  x: number
  z: number
  heading: number
}

interface LaneSpec {
  id: string
  points: Vec2[]
  cars: number
}

const LANE_SPECS: readonly LaneSpec[] = [
  {
    id: 'ew-central',
    points: [
      [-340, 2.5],
      [340, 2.5],
      [340, -2.5],
      [-340, -2.5],
    ],
    cars: 4,
  },
  {
    id: 'ew-coast',
    points: [
      [-340, 178.5],
      [340, 178.5],
      [340, 173.5],
      [-340, 173.5],
    ],
    cars: 4,
  },
  {
    id: 'ns-west',
    points: [
      [-2.5, -340],
      [-2.5, 340],
      [2.5, 340],
      [2.5, -340],
    ],
    cars: 3,
  },
  {
    id: 'ns-east',
    points: [
      [-164.5, -340],
      [-164.5, 340],
      [-159.5, 340],
      [-159.5, -340],
    ],
    cars: 3,
  },
]

function closedLength(points: readonly Vec2[]): number {
  let total = 0
  for (let i = 0; i < points.length; i += 1) {
    const [ax, az] = points[i]
    const [bx, bz] = points[(i + 1) % points.length]
    total += Math.hypot(bx - ax, bz - az)
  }
  return total
}

function makeLane(spec: LaneSpec): LaneLoop {
  return {
    id: spec.id,
    points: spec.points.map(([x, z]): Vec2 => [x, z]),
    length: closedLength(spec.points),
  }
}

export function buildLanes(): LaneLoop[] {
  return LANE_SPECS.map(makeLane)
}

export function buildCars(): Car[] {
  const cars: Car[] = []
  let index = 0
  for (const spec of LANE_SPECS) {
    const lane = makeLane(spec)
    for (let i = 0; i < spec.cars; i += 1) {
      cars.push({
        id: `${spec.id}-${i}`,
        loopId: lane.id,
        speed: 6 + (index % 5),
        phase: (lane.length * i) / spec.cars,
      })
      index += 1
    }
  }
  return cars
}

export function carPose(car: Car, lanes: LaneLoop[], time: number): CarPose {
  const lane = lanes.find((candidate) => candidate.id === car.loopId)
  if (!lane) {
    throw new Error(`Unknown traffic loop: ${car.loopId}`)
  }

  let distance = (car.phase + car.speed * time) % lane.length
  if (distance < 0) {
    distance += lane.length
  }

  for (let i = 0; i < lane.points.length; i += 1) {
    const [ax, az] = lane.points[i]
    const [bx, bz] = lane.points[(i + 1) % lane.points.length]
    const segmentLength = Math.hypot(bx - ax, bz - az)
    if (distance <= segmentLength || i === lane.points.length - 1) {
      const t = segmentLength === 0 ? 0 : distance / segmentLength
      return {
        x: ax + (bx - ax) * t,
        z: az + (bz - az) * t,
        heading: Math.atan2(bz - az, bx - ax),
      }
    }
    distance -= segmentLength
  }

  throw new Error('Traffic loop has no points')
}
