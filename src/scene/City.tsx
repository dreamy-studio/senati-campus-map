import { useLayoutEffect, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { Object3D } from 'three'
import { buildFabric } from '../city/fabric'
import { buildCity } from '../city/layout'
import { PALETTE } from '../city/palette'
import type { Road } from '../city/types'

interface Slab {
  position: readonly [x: number, y: number, z: number]
  scale: readonly [width: number, height: number, depth: number]
}

interface InstancedSlabsProps {
  slabs: readonly Slab[]
  color: string
  castShadow?: boolean
  receiveShadow?: boolean
}

function InstancedSlabs({ slabs, color, castShadow, receiveShadow = true }: InstancedSlabsProps) {
  const meshRef = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new Object3D()
    slabs.forEach((slab, index) => {
      dummy.position.set(...slab.position)
      dummy.scale.set(...slab.scale)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [slabs])

  return (
    <instancedMesh
      ref={meshRef}
      args={[undefined, undefined, slabs.length]}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}

const city = buildCity()

const FABRIC_GREENS: readonly Slab[] = buildFabric().greens.map((green) => ({
  position: [green.x, 0.13, green.z],
  scale: [green.width, 0.02, green.depth],
}))

const SIDEWALKS: readonly Slab[] = city.blocks.map(({ rect }) => ({
  position: [rect.x, 0.06, rect.z],
  scale: [rect.width, 0.12, rect.depth],
}))

const ROADS: readonly Slab[] = city.roads.map((road) => ({
  position: road.axis === 'z'
    ? [road.center, 0.01, (road.from + road.to) / 2]
    : [(road.from + road.to) / 2, 0.01, road.center],
  scale: road.axis === 'z'
    ? [road.width, 0.02, road.to - road.from]
    : [road.to - road.from, 0.02, road.width],
}))

// The residential bands start at z = -185 and |x| = 279; each lane hugs that inner edge.
const SERVICE_LANES: readonly Slab[] = [
  { position: [0, 0.01, -188], scale: [680, 0.02, 6] },
  { position: [282, 0.01, -9], scale: [6, 0.02, 352] },
  { position: [-282, 0.01, -9], scale: [6, 0.02, 352] },
]

const DASH_PITCH = 8
const DASH_LENGTH = 4
const DASH_WIDTH = 0.4

function dashedMarkings(roads: readonly Road[]): readonly Slab[] {
  const slabs: Slab[] = []
  for (const road of roads) {
    const crossings = roads.filter((other) => other.axis !== road.axis)
    for (let along = road.from + DASH_PITCH / 2; along < road.to; along += DASH_PITCH) {
      const insideIntersection = crossings.some(
        (other) => Math.abs(along - other.center) < other.width / 2 + DASH_LENGTH / 2,
      )
      if (insideIntersection) continue
      slabs.push(road.axis === 'z'
        ? { position: [road.center, 0.03, along], scale: [DASH_WIDTH, 0.01, DASH_LENGTH] }
        : { position: [along, 0.03, road.center], scale: [DASH_LENGTH, 0.01, DASH_WIDTH] })
    }
  }
  return slabs
}

const MARKINGS = dashedMarkings(city.roads)

const PARK_PATHS: readonly Slab[] = [
  { position: [city.park.x, 0.14, city.park.z], scale: [city.park.width, 0.02, 4] },
  { position: [city.park.x, 0.14, city.park.z], scale: [4, 0.02, city.park.depth] },
]

const PITCH_WIDTH = 78
const PITCH_DEPTH = 58
const LINE = 0.4
const HALF_PITCH_WIDTH = PITCH_WIDTH / 2
const HALF_PITCH_DEPTH = PITCH_DEPTH / 2

const FIELD_LINES: readonly Slab[] = [
  { position: [city.field.x, 0.15, city.field.z - HALF_PITCH_DEPTH], scale: [PITCH_WIDTH + LINE, 0.02, LINE] },
  { position: [city.field.x, 0.15, city.field.z + HALF_PITCH_DEPTH], scale: [PITCH_WIDTH + LINE, 0.02, LINE] },
  { position: [city.field.x - HALF_PITCH_WIDTH, 0.15, city.field.z], scale: [LINE, 0.02, PITCH_DEPTH + LINE] },
  { position: [city.field.x + HALF_PITCH_WIDTH, 0.15, city.field.z], scale: [LINE, 0.02, PITCH_DEPTH + LINE] },
  { position: [city.field.x, 0.15, city.field.z], scale: [LINE, 0.02, PITCH_DEPTH] },
]

const GOAL_WIDTH = 8
const GOAL_HEIGHT = 3
const POST = 0.3

const GOAL_BARS: readonly Slab[] = [-1, 1].flatMap((side) => {
  const x = city.field.x + side * HALF_PITCH_WIDTH
  return [
    { position: [x, GOAL_HEIGHT / 2, city.field.z - GOAL_WIDTH / 2] as const, scale: [POST, GOAL_HEIGHT, POST] as const },
    { position: [x, GOAL_HEIGHT / 2, city.field.z + GOAL_WIDTH / 2] as const, scale: [POST, GOAL_HEIGHT, POST] as const },
    { position: [x, GOAL_HEIGHT, city.field.z] as const, scale: [POST, POST, GOAL_WIDTH + POST] as const },
  ]
})

export function City() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -377.5]} receiveShadow>
        <planeGeometry args={[2000, 1245]} />
        <meshStandardMaterial color={PALETTE.grass} />
      </mesh>

      <InstancedSlabs slabs={ROADS} color={PALETTE.asphalt} />
      <InstancedSlabs slabs={SERVICE_LANES} color={PALETTE.asphalt} />
      <InstancedSlabs slabs={MARKINGS} color={PALETTE.roadMarking} />
      <InstancedSlabs slabs={SIDEWALKS} color={PALETTE.sidewalk} />
      <InstancedSlabs slabs={FABRIC_GREENS} color={PALETTE.parkLawn} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[city.park.x, 0.13, city.park.z]} receiveShadow>
        <planeGeometry args={[city.park.width, city.park.depth]} />
        <meshStandardMaterial color={PALETTE.parkLawn} />
      </mesh>
      <InstancedSlabs slabs={PARK_PATHS} color={PALETTE.sidewalk} />
      <mesh position={[city.park.x, 0.33, city.park.z]} castShadow receiveShadow>
        <cylinderGeometry args={[6, 6, 0.4, 48]} />
        <meshStandardMaterial color={PALETTE.kerb} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[city.park.x, 0.54, city.park.z]}>
        <circleGeometry args={[5.4, 48]} />
        <meshStandardMaterial color={PALETTE.waterShallow} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[city.field.x, 0.13, city.field.z]} receiveShadow>
        <planeGeometry args={[city.field.width, city.field.depth]} />
        <meshStandardMaterial color={PALETTE.parkLawn} />
      </mesh>
      <InstancedSlabs slabs={FIELD_LINES} color={PALETTE.roadMarking} />
      <InstancedSlabs slabs={GOAL_BARS} color={PALETTE.roadMarking} castShadow />
    </>
  )
}
