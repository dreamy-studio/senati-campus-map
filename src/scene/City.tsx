import { useLayoutEffect, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { Object3D } from 'three'
import { buildFabric } from '../city/fabric'
import { buildCity } from '../city/layout'
import { PALETTE } from '../city/palette'
import {
  arterialCrossings,
  arterialDashes,
  localTicks,
  roadCasings,
  roadSurfaces,
  type RoadSlab,
} from './roadSlabs'

interface InstancedSlabsProps {
  slabs: readonly RoadSlab[]
  color: string
}

function InstancedSlabs({ slabs, color }: InstancedSlabsProps) {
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
    >
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}

const city = buildCity()

const FABRIC_GREENS: readonly RoadSlab[] = buildFabric().greens.map((green) => ({
  position: [green.x, 0.13, green.z],
  scale: [green.width, 0.02, green.depth],
}))

const SIDEWALKS: readonly RoadSlab[] = city.blocks.map(({ rect }) => ({
  position: [rect.x, 0.06, rect.z],
  scale: [rect.width, 0.12, rect.depth],
}))

const ROAD_CASINGS = roadCasings(city.roads)
const ROAD_SURFACES = roadSurfaces(city.roads)
const ARTERIAL_DASHES = arterialDashes(city.roads)
const LOCAL_TICKS = localTicks(city.roads)
const CROSSING_BARS = arterialCrossings(city.roads)

const PARK_PATHS: readonly RoadSlab[] = [
  { position: [city.park.x, 0.14, city.park.z], scale: [city.park.width, 0.02, 4] },
  { position: [city.park.x, 0.14, city.park.z], scale: [4, 0.02, city.park.depth] },
]

const PITCH_WIDTH = 78
const PITCH_DEPTH = 58
const LINE = 0.4
const HALF_PITCH_WIDTH = PITCH_WIDTH / 2
const HALF_PITCH_DEPTH = PITCH_DEPTH / 2

const FIELD_LINES: readonly RoadSlab[] = [
  { position: [city.field.x, 0.15, city.field.z - HALF_PITCH_DEPTH], scale: [PITCH_WIDTH + LINE, 0.02, LINE] },
  { position: [city.field.x, 0.15, city.field.z + HALF_PITCH_DEPTH], scale: [PITCH_WIDTH + LINE, 0.02, LINE] },
  { position: [city.field.x - HALF_PITCH_WIDTH, 0.15, city.field.z], scale: [LINE, 0.02, PITCH_DEPTH + LINE] },
  { position: [city.field.x + HALF_PITCH_WIDTH, 0.15, city.field.z], scale: [LINE, 0.02, PITCH_DEPTH + LINE] },
  { position: [city.field.x, 0.15, city.field.z], scale: [LINE, 0.02, PITCH_DEPTH] },
]

const GOAL_WIDTH = 8
const GOAL_HEIGHT = 3
const POST = 0.3

const GOAL_BARS: readonly RoadSlab[] = [-1, 1].flatMap((side) => {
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
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, -377.5]}>
        <planeGeometry args={[2000, 1245]} />
        <meshStandardMaterial color={PALETTE.grass} />
      </mesh>

      <InstancedSlabs slabs={ROAD_CASINGS} color={PALETTE.sidewalk} />
      <InstancedSlabs slabs={ROAD_SURFACES} color={PALETTE.asphalt} />
      <InstancedSlabs slabs={ARTERIAL_DASHES} color={PALETTE.roadMarking} />
      <InstancedSlabs slabs={LOCAL_TICKS} color={PALETTE.roadMarking} />
      <InstancedSlabs slabs={CROSSING_BARS} color={PALETTE.roadMarking} />
      <InstancedSlabs slabs={SIDEWALKS} color={PALETTE.sidewalk} />
      <InstancedSlabs slabs={FABRIC_GREENS} color={PALETTE.parkLawn} />

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[city.park.x, 0.13, city.park.z]}>
        <planeGeometry args={[city.park.width, city.park.depth]} />
        <meshStandardMaterial color={PALETTE.parkLawn} />
      </mesh>
      <InstancedSlabs slabs={PARK_PATHS} color={PALETTE.sidewalk} />
      <mesh position={[city.park.x, 0.33, city.park.z]}>
        <cylinderGeometry args={[6, 6, 0.4, 48]} />
        <meshStandardMaterial color={PALETTE.kerb} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[city.park.x, 0.54, city.park.z]}>
        <circleGeometry args={[5.4, 48]} />
        <meshStandardMaterial color={PALETTE.waterShallow} />
      </mesh>

      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[city.field.x, 0.13, city.field.z]}>
        <planeGeometry args={[city.field.width, city.field.depth]} />
        <meshStandardMaterial color={PALETTE.parkLawn} />
      </mesh>
      <InstancedSlabs slabs={FIELD_LINES} color={PALETTE.roadMarking} />
      <InstancedSlabs slabs={GOAL_BARS} color={PALETTE.roadMarking} />
    </>
  )
}
