import { useLayoutEffect, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { Object3D } from 'three'
import { buildFabric, type FabricBuilding } from '../city/fabric'
import { PALETTE } from '../city/palette'
import {
  FABRIC_TONES,
  fabricRoofUnits,
  groupFabricPartsByKind,
  type FabricPart,
} from './fabricGroups'

const FABRIC = buildFabric()
const PART_GROUPS = groupFabricPartsByKind(FABRIC.buildings)
const ALL_PARTS = [...PART_GROUPS.low, ...PART_GROUPS.mid, ...PART_GROUPS.tower]
const ROOF_UNITS = fabricRoofUnits(FABRIC.buildings)

type PartPlacer = (dummy: Object3D, part: FabricPart) => void
type BuildingPlacer = (dummy: Object3D, building: FabricBuilding) => void

function writeMatrices<T>(
  mesh: InstancedMesh | null,
  items: readonly T[],
  place: (dummy: Object3D, item: T) => void,
): void {
  if (!mesh) return
  const dummy = new Object3D()
  items.forEach((item, index) => {
    place(dummy, item)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
  })
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
}

const placeBody: PartPlacer = (dummy, part) => {
  dummy.position.set(part.x, part.y, part.z)
  dummy.rotation.set(0, part.rotation, 0)
  dummy.scale.set(part.width, part.height, part.depth)
}

const placeRoof: PartPlacer = (dummy, part) => {
  dummy.position.set(part.x, part.y + part.height / 2 + 0.2, part.z)
  dummy.rotation.set(0, part.rotation, 0)
  dummy.scale.set(part.width * 0.98, 0.4, part.depth * 0.98)
}

const placeRoofUnit: BuildingPlacer = (dummy, building) => {
  const cosine = Math.cos(building.rotation)
  const sine = Math.sin(building.rotation)
  const offsetX = building.width * 0.18
  const offsetZ = -building.depth * 0.18
  dummy.position.set(
    building.x + offsetX * cosine - offsetZ * sine,
    building.height + 1.4,
    building.z + offsetX * sine + offsetZ * cosine,
  )
  dummy.rotation.set(0, building.rotation, 0)
  dummy.scale.set(building.width * 0.28, 2, building.depth * 0.28)
}

function BuildingInstances<T>({
  items,
  color,
  place,
}: {
  items: readonly T[]
  color: string
  place: (dummy: Object3D, item: T) => void
}) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    writeMatrices(ref.current, items, place)
  }, [items, place])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, items.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}

/** Static, instanced infill buildings for the mixed blocks of the wider city. */
export function Fabric() {
  return (
    <>
      <BuildingInstances items={PART_GROUPS.low} color={FABRIC_TONES.low} place={placeBody} />
      <BuildingInstances items={PART_GROUPS.mid} color={FABRIC_TONES.mid} place={placeBody} />
      <BuildingInstances items={PART_GROUPS.tower} color={FABRIC_TONES.tower} place={placeBody} />
      <BuildingInstances items={ALL_PARTS} color={PALETTE.flatRoof} place={placeRoof} />
      <BuildingInstances items={ROOF_UNITS} color={PALETTE.wallShade} place={placeRoofUnit} />
    </>
  )
}
