import { useLayoutEffect, useRef } from 'react'
import { BufferGeometry, Float32BufferAttribute, Object3D, type InstancedMesh } from 'three'
import { PALETTE } from '../city/palette'
import { buildHouses } from '../city/residential'

const HOUSES = buildHouses()
const ROOF_HEIGHT = 2.4
const OVERHANG = 0.8

type Point = readonly [x: number, y: number, z: number]

/** A unit hip roof: ridge along local x, eaves at y = 0, peak at y = 1. */
function hipRoof(): BufferGeometry {
  const nw: Point = [-0.5, 0, -0.5]
  const ne: Point = [0.5, 0, -0.5]
  const se: Point = [0.5, 0, 0.5]
  const sw: Point = [-0.5, 0, 0.5]
  const west: Point = [-0.25, 1, 0]
  const east: Point = [0.25, 1, 0]

  // Wound counter-clockwise from outside so every slope faces outward;
  // computeVertexNormals gives flat facets.
  const triangles: Point[] = [
    nw, west, ne, nw, west, east, // north slope
    sw, se, west, se, east, west, // south slope
    nw, sw, west, ne, east, se, // hip ends
  ]

  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(triangles.flat(), 3))
  geometry.computeVertexNormals()
  return geometry
}

const ROOF = hipRoof()

/** Seeded low-rise filler: one instanced draw call for walls, one for roofs. */
export function Residential() {
  const bodiesRef = useRef<InstancedMesh>(null)
  const roofsRef = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const bodies = bodiesRef.current
    const roofs = roofsRef.current
    if (!bodies || !roofs) return

    const dummy = new Object3D()
    HOUSES.forEach((house, index) => {
      dummy.position.set(house.x, house.height / 2, house.z)
      dummy.rotation.set(0, house.rotation, 0)
      dummy.scale.set(house.width, house.height, house.depth)
      dummy.updateMatrix()
      bodies.setMatrixAt(index, dummy.matrix)

      dummy.position.set(house.x, house.height, house.z)
      dummy.scale.set(house.width + OVERHANG, ROOF_HEIGHT, house.depth + OVERHANG)
      dummy.updateMatrix()
      roofs.setMatrixAt(index, dummy.matrix)
    })
    bodies.instanceMatrix.needsUpdate = true
    roofs.instanceMatrix.needsUpdate = true
    bodies.computeBoundingSphere()
    roofs.computeBoundingSphere()
  }, [])

  return (
    <>
      <instancedMesh
        ref={bodiesRef}
        args={[undefined, undefined, HOUSES.length]}
        castShadow
        receiveShadow
        dispose={null}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color={PALETTE.wall} />
      </instancedMesh>

      <instancedMesh
        ref={roofsRef}
        args={[undefined, undefined, HOUSES.length]}
        geometry={ROOF}
        castShadow
        receiveShadow
        dispose={null}
      >
        <meshStandardMaterial color={PALETTE.residentialRoof} />
      </instancedMesh>
    </>
  )
}
