import { useLayoutEffect, useRef } from 'react'
import type { InstancedMesh } from 'three'
import { Object3D } from 'three'
import { buildFabric, type FabricBuilding } from '../city/fabric'
import { PALETTE } from '../city/palette'

const FABRIC = buildFabric()
const BUILDINGS = FABRIC.buildings
const ROOF_UNITS = BUILDINGS.filter((building) => building.height >= 10)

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
  dummy.scale.set(building.width, building.height, building.depth)
}

const placeRoof: Placer = (dummy, building) => {
  dummy.position.set(building.x, building.height + 0.2, building.z)
  dummy.scale.set(building.width * 0.98, 0.4, building.depth * 0.98)
}

const placeRoofUnit: Placer = (dummy, building) => {
  dummy.position.set(
    building.x + building.width * 0.18,
    building.height + 1.4,
    building.z - building.depth * 0.18,
  )
  dummy.scale.set(building.width * 0.28, 2, building.depth * 0.28)
}

/** Static, instanced infill buildings for the map's empty blocks. */
export function Fabric() {
  const bodiesRef = useRef<InstancedMesh>(null)
  const roofsRef = useRef<InstancedMesh>(null)
  const unitsRef = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    writeMatrices(bodiesRef.current, BUILDINGS, placeBody)
    writeMatrices(roofsRef.current, BUILDINGS, placeRoof)
    writeMatrices(unitsRef.current, ROOF_UNITS, placeRoofUnit)
  }, [])

  return (
    <>
      <instancedMesh
        ref={bodiesRef}
        args={[undefined, undefined, BUILDINGS.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={PALETTE.wall} />
      </instancedMesh>

      <instancedMesh
        ref={roofsRef}
        args={[undefined, undefined, BUILDINGS.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={PALETTE.flatRoof} />
      </instancedMesh>

      <instancedMesh
        ref={unitsRef}
        args={[undefined, undefined, ROOF_UNITS.length]}
        castShadow
        receiveShadow
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={PALETTE.wallShade} />
      </instancedMesh>
    </>
  )
}
