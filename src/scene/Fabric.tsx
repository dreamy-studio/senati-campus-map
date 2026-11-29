import { useLayoutEffect, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { Object3D } from 'three'
import { buildFabric, type FabricBuilding } from '../city/fabric'
import { PALETTE } from '../city/palette'
import {
  FABRIC_TONES,
  fabricRoofUnits,
  groupFabricByKind,
} from './fabricGroups'

const FABRIC = buildFabric()
const GROUPS = groupFabricByKind(FABRIC.buildings)
const ROOF_UNITS = fabricRoofUnits(FABRIC.buildings)

type Placer = (dummy: Object3D, building: FabricBuilding) => void

function writeMatrices(
  mesh: InstancedMesh | null,
  buildings: readonly FabricBuilding[],
  place: Placer,
): void {
  if (!mesh) return
  const dummy = new Object3D()
  buildings.forEach((building, index) => {
    place(dummy, building)
    dummy.updateMatrix()
    mesh.setMatrixAt(index, dummy.matrix)
  })
  mesh.instanceMatrix.needsUpdate = true
  mesh.computeBoundingSphere()
}

const placeBody: Placer = (dummy, building) => {
  dummy.position.set(building.x, building.height / 2, building.z)
  dummy.rotation.set(0, building.rotation, 0)
  dummy.scale.set(building.width, building.height, building.depth)
}

const placeRoof: Placer = (dummy, building) => {
  dummy.position.set(building.x, building.height + 0.2, building.z)
  dummy.rotation.set(0, building.rotation, 0)
  dummy.scale.set(building.width * 0.98, 0.4, building.depth * 0.98)
}

const placeRoofUnit: Placer = (dummy, building) => {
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

function BuildingInstances({
  buildings,
  color,
  place,
}: {
  buildings: readonly FabricBuilding[]
  color: string
  place: Placer
}) {
  const ref = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    writeMatrices(ref.current, buildings, place)
  }, [buildings, place])

  return (
    <instancedMesh ref={ref} args={[undefined, undefined, buildings.length]}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color={color} />
    </instancedMesh>
  )
}

/** Static, instanced infill buildings for the mixed blocks of the wider city. */
export function Fabric() {
  return (
    <>
      <BuildingInstances buildings={GROUPS.low} color={FABRIC_TONES.low} place={placeBody} />
      <BuildingInstances buildings={GROUPS.mid} color={FABRIC_TONES.mid} place={placeBody} />
      <BuildingInstances buildings={GROUPS.tower} color={FABRIC_TONES.tower} place={placeBody} />

      <BuildingInstances buildings={FABRIC.buildings} color={PALETTE.flatRoof} place={placeRoof} />
      <BuildingInstances buildings={ROOF_UNITS} color={PALETTE.wallShade} place={placeRoofUnit} />
    </>
  )
}
