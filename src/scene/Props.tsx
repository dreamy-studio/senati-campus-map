import { useLayoutEffect, useRef } from 'react'
import {
  BoxGeometry,
  BufferGeometry,
  ConeGeometry,
  CylinderGeometry,
  IcosahedronGeometry,
  Object3D,
  Vector3,
  type InstancedMesh,
} from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { buildStreetProps, buildTrees, type Tree } from '../city/props'
import { PROP_TONES } from './propTones'

const trees = buildTrees()
const streetProps = buildStreetProps()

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

// Shared, code-generated geometry: no models, textures or per-frame allocation.
const PALM_TRUNK = new CylinderGeometry(0.3, 0.48, 7, 6)
const FROND = new ConeGeometry(1.7, 5, 4)
const TREE_TRUNK = new CylinderGeometry(0.32, 0.45, 4.2, 6)
const TREE_CANOPY = new IcosahedronGeometry(3.2, 1)
const JACARANDA_TRUNK = new CylinderGeometry(0.34, 0.5, 4.5, 6)
const JACARANDA_CANOPY = new IcosahedronGeometry(3.6, 1)
const LAMP_POLE = new CylinderGeometry(0.13, 0.18, 7, 6)
const LAMP_HEAD = new BoxGeometry(1.2, 0.35, 0.5)

const BENCH = merge([
  new BoxGeometry(2.6, 0.22, 0.9).translate(0, 1.05, 0),
  new BoxGeometry(0.18, 1, 0.8).translate(-1.05, 0.5, 0),
  new BoxGeometry(0.18, 1, 0.8).translate(1.05, 0.5, 0),
])

type Placer = (dummy: Object3D, index: number) => void

const UP = new Vector3(0, 1, 0)
const DIRECTION = new Vector3()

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

interface StaticInstancesProps {
  count: number
  geometry: BufferGeometry
  color?: string
  place: Placer
}

/** One instanced mesh per prop type; instance matrices are written once. */
function StaticInstances({
  count,
  geometry,
  color,
  place,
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
      dispose={null}
    >
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}

/** All non-landmark scenery: trees, lamps and benches. The scene is static. */
export function Props() {
  return (
    <>
      <StaticInstances
        count={palms.length}
        geometry={PALM_TRUNK}
        color={PROP_TONES.palmTrunk}
        place={placePalmTrunk}
      />
      <StaticInstances
        count={palms.length * FRONDS_PER_PALM}
        geometry={FROND}
        color={PROP_TONES.frond}
        place={placeFrond}
      />
      <StaticInstances
        count={streetTrees.length}
        geometry={TREE_TRUNK}
        color={PROP_TONES.treeTrunk}
        place={placeTreeTrunk}
      />
      <StaticInstances
        count={streetTrees.length}
        geometry={TREE_CANOPY}
        color={PROP_TONES.treeCanopy}
        place={placeTreeCanopy}
      />
      <StaticInstances
        count={jacarandas.length}
        geometry={JACARANDA_TRUNK}
        color={PROP_TONES.jacarandaTrunk}
        place={placeJacarandaTrunk}
      />
      <StaticInstances
        count={jacarandas.length}
        geometry={JACARANDA_CANOPY}
        color={PROP_TONES.jacarandaCanopy}
        place={placeJacarandaCanopy}
      />
      <StaticInstances
        count={streetProps.lamps.length}
        geometry={LAMP_POLE}
        color={PROP_TONES.lampPole}
        place={placeLampPole}
      />
      <StaticInstances
        count={streetProps.lamps.length}
        geometry={LAMP_HEAD}
        color={PROP_TONES.lampHead}
        place={placeLampHead}
      />
      <StaticInstances
        count={streetProps.benches.length}
        geometry={BENCH}
        color={PROP_TONES.bench}
        place={placeBench}
      />
    </>
  )
}
