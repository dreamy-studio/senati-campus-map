import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import type { InstancedMesh } from 'three'
import {
  BufferGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Object3D,
  Shape,
} from 'three'
import { buildFabric } from '../city/fabric'
import { buildCity } from '../city/layout'
import { PALETTE } from '../city/palette'
import { buildRoadLayers, type MeshData } from './roadGeometry'
import { straightRoadSlabs, type RoadSlab } from './roadSlabs'

interface InstancedSlabsProps {
  slabs: readonly RoadSlab[]
  color: string
  chamfered?: boolean
}

function createChamferedUnitGeometry(): ExtrudeGeometry {
  const half = 0.5
  const cut = 0.08
  const shape = new Shape()
  shape.moveTo(-half + cut, -half)
  shape.lineTo(half - cut, -half)
  shape.lineTo(half, -half + cut)
  shape.lineTo(half, half - cut)
  shape.lineTo(half - cut, half)
  shape.lineTo(-half + cut, half)
  shape.lineTo(-half, half - cut)
  shape.lineTo(-half, -half + cut)
  shape.closePath()

  const geometry = new ExtrudeGeometry(shape, { depth: 1, bevelEnabled: false })
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(0, -0.5, 0)
  return geometry
}

function InstancedSlabs({ slabs, color, chamfered = false }: InstancedSlabsProps) {
  const meshRef = useRef<InstancedMesh>(null)
  const chamferedGeometry = useMemo(
    () => (chamfered ? createChamferedUnitGeometry() : null),
    [chamfered],
  )

  useEffect(() => () => chamferedGeometry?.dispose(), [chamferedGeometry])

  useLayoutEffect(() => {
    const mesh = meshRef.current
    if (!mesh) return
    const dummy = new Object3D()
    slabs.forEach((slab, index) => {
      dummy.position.set(...slab.position)
      dummy.rotation.set(0, slab.rotation ?? 0, 0)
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
      geometry={chamferedGeometry ?? undefined}
    >
      {!chamferedGeometry && <boxGeometry args={[1, 1, 1]} />}
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}

const city = buildCity()

const FABRIC_GREENS: readonly RoadSlab[] = buildFabric().greens.map((green) => ({
  position: [green.x, 0.13, green.z],
  scale: [green.width, 0.02, green.depth],
  rotation: green.rotation,
}))

const SIDEWALKS: readonly RoadSlab[] = city.blocks.map(({ rect }) => ({
  position: [rect.x, 0.06, rect.z],
  scale: [rect.width, 0.12, rect.depth],
}))

const CURVED_ROADS = city.roads.filter((road) => road.id !== 'h-4')
const SOUTHERN_ROAD = city.roads.find((road) => road.id === 'h-4')!
const SOUTHERN_SLABS = straightRoadSlabs(SOUTHERN_ROAD)
const STRAIGHT_CASINGS: readonly RoadSlab[] = [SOUTHERN_SLABS.casing]
const STRAIGHT_SURFACES: readonly RoadSlab[] = [SOUTHERN_SLABS.surface]

const GROUND_NORTH = city.bounds.z - city.bounds.depth / 2 - 400
const GROUND_SOUTH = city.coast.waterlineZ + 2
const GROUND_WIDTH = city.bounds.width + 800
const GROUND_DEPTH = GROUND_SOUTH - GROUND_NORTH
const GROUND_Z = (GROUND_NORTH + GROUND_SOUTH) / 2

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

function RibbonMesh({ mesh, color }: { mesh: MeshData; color: string }) {
  const geometry = useMemo(() => {
    const buffer = new BufferGeometry()
    buffer.setAttribute('position', new Float32BufferAttribute(mesh.positions, 3))
    buffer.setIndex(mesh.indices)
    buffer.computeBoundingSphere()
    return buffer
  }, [mesh])

  useEffect(() => () => geometry.dispose(), [geometry])

  return (
    <mesh geometry={geometry}>
      <meshBasicMaterial color={color} side={DoubleSide} />
    </mesh>
  )
}

function RoadRibbons() {
  const layers = useMemo(() => buildRoadLayers(CURVED_ROADS), [])
  return (
    <>
      <RibbonMesh mesh={layers.casing} color={PALETTE.casing} />
      <RibbonMesh mesh={layers.surface} color={PALETTE.asphalt} />
      <RibbonMesh mesh={layers.dashes} color={PALETTE.roadMarking} />
      <RibbonMesh mesh={layers.ticks} color={PALETTE.roadMarking} />
    </>
  )
}

export function City() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, GROUND_Z]}>
        <planeGeometry args={[GROUND_WIDTH, GROUND_DEPTH]} />
        <meshStandardMaterial color={PALETTE.grass} />
      </mesh>

      <InstancedSlabs slabs={STRAIGHT_CASINGS} color={PALETTE.casing} />
      <InstancedSlabs slabs={STRAIGHT_SURFACES} color={PALETTE.asphalt} />
      <RoadRibbons />
      <InstancedSlabs slabs={SIDEWALKS} color={PALETTE.sidewalk} chamfered />
      <InstancedSlabs slabs={FABRIC_GREENS} color={PALETTE.parkLawn} chamfered />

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
