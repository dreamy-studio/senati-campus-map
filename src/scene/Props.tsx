import { useFrame } from '@react-three/fiber'
import { useCallback, useLayoutEffect, useMemo, useRef } from 'react'
import {
  BoxGeometry,
  BufferGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Object3D,
  Vector3,
  type InstancedMesh,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { buildCity } from '../city/layout'
import { PALETTE } from '../city/palette'
import { buildBeachProps, buildStreetProps, buildTrees, type Tree } from '../city/props'
import { buildCars, buildLanes, carPose } from '../city/traffic'
import { usePrefersReducedMotion } from './useReducedMotion'

const city = buildCity()
const trees = buildTrees()
const streetProps = buildStreetProps()
const beachProps = buildBeachProps()
const cars = buildCars()

const palms: Tree[] = trees.filter((tree) => tree.variant === 'palm')
const streetTrees: Tree[] = trees.filter((tree) => tree.variant === 'street')
const jacarandas: Tree[] = trees.filter((tree) => tree.variant === 'jacaranda')
const FRONDS_PER_PALM = 5

function merge(parts: BufferGeometry[]): BufferGeometry {
  const result = mergeGeometries(parts)
  if (!result) throw new Error('Unable to merge prop geometry')
  for (const part of parts) part.dispose()
  return result
}

/** Bakes a palette colour into a geometry so merged parts keep their accents. */
function paint(geometry: BufferGeometry, color: string): BufferGeometry {
  const c = new Color(color)
  const count = geometry.getAttribute('position').count
  const values = new Float32Array(count * 3)
  for (let i = 0; i < count; i += 1) {
    values[i * 3] = c.r
    values[i * 3 + 1] = c.g
    values[i * 3 + 2] = c.b
  }
  geometry.setAttribute('color', new Float32BufferAttribute(values, 3))
  return geometry
}

// Shared, code-generated geometry: no models, textures or per-frame allocation.
const PALM_TRUNK = new CylinderGeometry(0.3, 0.48, 7, 6)
const FROND = new ConeGeometry(1.7, 5, 4)
const TREE_TRUNK = new CylinderGeometry(0.32, 0.45, 4.2, 6)
const TREE_CANOPY = new IcosahedronGeometry(3.2, 1)
const JACARANDA_TRUNK = new CylinderGeometry(0.34, 0.5, 4.5, 6)
const JACARANDA_CANOPY = new IcosahedronGeometry(3.6, 1)
const LAMP_POLE = new CylinderGeometry(0.13, 0.18, 7, 6)
const LAMP_HEAD = new BoxGeometry(1.2, 0.35, 0.5)
const UMBRELLA_POLE = new CylinderGeometry(0.08, 0.1, 3, 6)
const UMBRELLA_CANOPY = new ConeGeometry(2.2, 1.1, 8)
const TOWEL = new BoxGeometry(2.2, 0.08, 1.3)
const BALL = new IcosahedronGeometry(0.65, 1)

const BENCH = merge([
  new BoxGeometry(2.6, 0.22, 0.9).translate(0, 1.05, 0),
  new BoxGeometry(0.18, 1, 0.8).translate(-1.05, 0.5, 0),
  new BoxGeometry(0.18, 1, 0.8).translate(1.05, 0.5, 0),
])

// One merged low-poly car facing +x: body, cabin and four wheels.
const CAR = merge([
  paint(new BoxGeometry(4.4, 1.1, 2).translate(0, 1, 0), PALETTE.transport),
  paint(new BoxGeometry(2.3, 0.85, 1.7).translate(-0.25, 1.94, 0), PALETTE.glass),
  ...[-1.4, 1.4].flatMap((wx) =>
    [-1.02, 1.02].map((wz) =>
      paint(
        new CylinderGeometry(0.45, 0.45, 0.32, 8).rotateX(Math.PI / 2).translate(wx, 0.5, wz),
        PALETTE.asphalt,
      ),
    ),
  ),
])

const BEACH_START_Z = city.beach.z - city.beach.depth / 2
function beachY(z: number): number {
  const t = (z - BEACH_START_Z) / city.beach.depth
  return city.coast.promenadeY + (city.coast.beachY - city.coast.promenadeY) * t
}

type Placer = (dummy: Object3D, index: number) => void

const UP = new Vector3(0, 1, 0)
const DIRECTION = new Vector3()
const CAR_DUMMY = new Object3D()

const placePalmTrunk: Placer = (dummy, index) => {
  const palm = palms[index]
  dummy.position.set(palm.x, 3.5, palm.z)
}

const placeFrond: Placer = (dummy, index) => {
  const palm = palms[Math.floor(index / FRONDS_PER_PALM)]
  const angle = (index % FRONDS_PER_PALM) * ((Math.PI * 2) / FRONDS_PER_PALM)
  DIRECTION.set(Math.cos(angle), -0.18, Math.sin(angle)).normalize()
  dummy.position.set(
    palm.x + DIRECTION.x * 1.9,
    6.8 + DIRECTION.y * 1.9,
    palm.z + DIRECTION.z * 1.9,
  )
  dummy.quaternion.setFromUnitVectors(UP, DIRECTION)
}

const placeTreeTrunk: Placer = (dummy, index) => {
  const tree = streetTrees[index]
  dummy.position.set(tree.x, 2.1, tree.z)
}

const placeTreeCanopy: Placer = (dummy, index) => {
  const tree = streetTrees[index]
  dummy.position.set(tree.x, 5.3, tree.z)
}

const placeJacarandaTrunk: Placer = (dummy, index) => {
  const tree = jacarandas[index]
  dummy.position.set(tree.x, 2.25, tree.z)
}

const placeJacarandaCanopy: Placer = (dummy, index) => {
  const tree = jacarandas[index]
  dummy.position.set(tree.x, 5.6, tree.z)
}

const placeLampPole: Placer = (dummy, index) => {
  const lamp = streetProps.lamps[index]
  dummy.position.set(lamp.x, 3.5, lamp.z)
}

const placeLampHead: Placer = (dummy, index) => {
  const lamp = streetProps.lamps[index]
  dummy.position.set(lamp.x, 7.1, lamp.z)
}

const placeBench: Placer = (dummy, index) => {
  const bench = streetProps.benches[index]
  dummy.position.set(bench.x, 0.13, bench.z)
}

const placeUmbrellaPole: Placer = (dummy, index) => {
  const umbrella = beachProps.umbrellas[index]
  dummy.position.set(umbrella.x, beachY(umbrella.z) + 1.5, umbrella.z)
}

const placeUmbrellaCanopy: Placer = (dummy, index) => {
  const umbrella = beachProps.umbrellas[index]
  dummy.position.set(umbrella.x, beachY(umbrella.z) + 3.1, umbrella.z)
}

const placeTowel: Placer = (dummy, index) => {
  const towel = beachProps.towels[index]
  dummy.position.set(towel.x, beachY(towel.z) + 0.07, towel.z)
}

const placeBall: Placer = (dummy, index) => {
  const ball = beachProps.balls[index]
  dummy.position.set(ball.x, beachY(ball.z) + 0.65, ball.z)
}

interface StaticInstancesProps {
  count: number
  geometry: BufferGeometry
  color?: string
  place: Placer
  castShadow?: boolean
  receiveShadow?: boolean
}

/** One instanced mesh per prop type; instance matrices are written once. */
function StaticInstances({
  count,
  geometry,
  color,
  place,
  castShadow,
  receiveShadow,
}: StaticInstancesProps) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = ref.current
    if (!mesh) return
    const dummy = new Object3D()
    for (let index = 0; index < count; index += 1) {
      dummy.position.set(0, 0, 0)
      dummy.rotation.set(0, 0, 0)
      dummy.scale.set(1, 1, 1)
      place(dummy, index)
      dummy.updateMatrix()
      mesh.setMatrixAt(index, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [count, place])

  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, count]}
      geometry={geometry}
      castShadow={castShadow}
      receiveShadow={receiveShadow}
      dispose={null}
    >
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}

/** Clock-driven traffic: matrices are mutated in useFrame, never React state. */
function Traffic() {
  const reducedMotion = usePrefersReducedMotion()
  const lanes = useMemo(() => buildLanes(), [])
  const ref = useRef<InstancedMesh>(null)
  const stillWritten = useRef(false)

  const writeCars = useCallback(
    (time: number) => {
      const mesh = ref.current
      if (!mesh) return
      cars.forEach((car, index) => {
        const pose = carPose(car, lanes, time)
        CAR_DUMMY.position.set(pose.x, 0, pose.z)
        CAR_DUMMY.rotation.set(0, -pose.heading, 0)
        CAR_DUMMY.updateMatrix()
        mesh.setMatrixAt(index, CAR_DUMMY.matrix)
      })
      mesh.instanceMatrix.needsUpdate = true
    },
    [lanes],
  )

  useLayoutEffect(() => {
    stillWritten.current = false
    writeCars(0)
    if (reducedMotion) stillWritten.current = true
  }, [writeCars, reducedMotion])

  useFrame((state) => {
    if (reducedMotion) {
      if (stillWritten.current) return
      writeCars(0)
      stillWritten.current = true
      return
    }
    writeCars(state.clock.getElapsedTime())
  })

  return (
    <instancedMesh
      ref={ref}
      args={[undefined, undefined, cars.length]}
      geometry={CAR}
      castShadow
      receiveShadow
      frustumCulled={false}
      dispose={null}
    >
      <meshStandardMaterial vertexColors />
    </instancedMesh>
  )
}

/** The two parked buses at the station never move. */
function Buses() {
  const station = city.landmarks.find((landmark) => landmark.id === 'bus-station')
  if (!station) return null
  const { x, z, depth } = station.footprint
  const busZ = z + depth / 2 + 6

  return (
    <>
      {[-16, 16].map((offset) => (
        <group key={offset} position={[x + offset, 0, busZ]}>
          <mesh position={[0, 1.7, 0]} castShadow receiveShadow>
            <boxGeometry args={[2.8, 2.6, 9]} />
            <meshStandardMaterial color={PALETTE.transport} />
          </mesh>
          <mesh position={[0, 2.4, 0]} castShadow>
            <boxGeometry args={[2.86, 0.8, 6.4]} />
            <meshStandardMaterial color={PALETTE.glass} />
          </mesh>
          {[-2.9, 2.9].flatMap((wheelZ) =>
            [-1.45, 1.45].map((wheelX) => (
              <mesh
                key={`${wheelX}:${wheelZ}`}
                position={[wheelX, 0.5, wheelZ]}
                rotation={[0, 0, Math.PI / 2]}
                castShadow
              >
                <cylinderGeometry args={[0.5, 0.5, 0.3, 8]} />
                <meshStandardMaterial color={PALETTE.asphalt} />
              </mesh>
            )),
          )}
        </group>
      ))}
    </>
  )
}

/** All non-landmark scenery owned by this task. */
export function Props() {
  return (
    <>
      <StaticInstances
        count={palms.length}
        geometry={PALM_TRUNK}
        color={PALETTE.residentialRoof}
        place={placePalmTrunk}
        castShadow
      />
      <StaticInstances
        count={palms.length * FRONDS_PER_PALM}
        geometry={FROND}
        color={PALETTE.grass}
        place={placeFrond}
        castShadow
      />
      <StaticInstances
        count={streetTrees.length}
        geometry={TREE_TRUNK}
        color={PALETTE.residentialRoof}
        place={placeTreeTrunk}
        castShadow
      />
      <StaticInstances
        count={streetTrees.length}
        geometry={TREE_CANOPY}
        color={PALETTE.grass}
        place={placeTreeCanopy}
        castShadow
      />
      <StaticInstances
        count={jacarandas.length}
        geometry={JACARANDA_TRUNK}
        color={PALETTE.residentialRoof}
        place={placeJacarandaTrunk}
        castShadow
      />
      <StaticInstances
        count={jacarandas.length}
        geometry={JACARANDA_CANOPY}
        color={PALETTE.education}
        place={placeJacarandaCanopy}
        castShadow
      />
      <StaticInstances
        count={streetProps.lamps.length}
        geometry={LAMP_POLE}
        color={PALETTE.wallShade}
        place={placeLampPole}
        castShadow
      />
      <StaticInstances
        count={streetProps.lamps.length}
        geometry={LAMP_HEAD}
        color={PALETTE.sun}
        place={placeLampHead}
        castShadow
      />
      <StaticInstances
        count={streetProps.benches.length}
        geometry={BENCH}
        color={PALETTE.wallShade}
        place={placeBench}
        castShadow
      />
      <StaticInstances
        count={beachProps.umbrellas.length}
        geometry={UMBRELLA_POLE}
        color={PALETTE.wall}
        place={placeUmbrellaPole}
        castShadow
      />
      <StaticInstances
        count={beachProps.umbrellas.length}
        geometry={UMBRELLA_CANOPY}
        color={PALETTE.health}
        place={placeUmbrellaCanopy}
        castShadow
      />
      <StaticInstances
        count={beachProps.towels.length}
        geometry={TOWEL}
        color={PALETTE.community}
        place={placeTowel}
        castShadow
      />
      <StaticInstances
        count={beachProps.balls.length}
        geometry={BALL}
        color={PALETTE.food}
        place={placeBall}
        castShadow
      />
      <Traffic />
      <Buses />
    </>
  )
}
