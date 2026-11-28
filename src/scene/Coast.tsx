import { useLayoutEffect, useRef } from 'react'
import { BufferAttribute, Object3D, PlaneGeometry } from 'three'
import type { BufferGeometry, InstancedMesh } from 'three'
import { shoreY } from '../city/coast'
import { buildCity } from '../city/layout'
import { PALETTE } from '../city/palette'

const city = buildCity()
const PROMENADE = city.promenade
const BEACH = city.beach
const OCEAN = city.ocean
const COAST = city.coast

const PROMENADE_SURFACE_Y = COAST.promenadeY + 0.01
const RAIL_Z = PROMENADE.z + PROMENADE.depth / 2
const RAIL_HEIGHT = 1.1
const RAIL_THICKNESS = 0.12
const RAIL_DEPTH = 0.16
const RAIL_LEVELS = [0.4, 0.95] as const
const POST_SPACING = 6
const POST_SIZE = 0.14
const SHORELINE_DEPTH = 1.2
const POST_POSITIONS = Array.from(
  { length: Math.round(PROMENADE.width / POST_SPACING) + 1 },
  (_, index) => PROMENADE.x - PROMENADE.width / 2 + index * POST_SPACING,
)
const RAIL_DUMMY = new Object3D()

function buildBeachGeometry(): BufferGeometry {
  const geometry = new PlaneGeometry(BEACH.width, BEACH.depth, 32, 8)
  geometry.rotateX(-Math.PI / 2)
  geometry.translate(BEACH.x, 0, BEACH.z)
  const position = geometry.getAttribute('position') as BufferAttribute
  for (let index = 0; index < position.count; index += 1) {
    position.setY(index, shoreY(position.getZ(index)))
  }
  position.needsUpdate = true
  geometry.computeVertexNormals()
  return geometry
}

const BEACH_GEOMETRY = buildBeachGeometry()

const OCEAN_GEOMETRY = new PlaneGeometry(OCEAN.width, OCEAN.depth)
OCEAN_GEOMETRY.rotateX(-Math.PI / 2)

function Railing() {
  const postsRef = useRef<InstancedMesh>(null)

  useLayoutEffect(() => {
    const mesh = postsRef.current
    if (!mesh) return
    POST_POSITIONS.forEach((x, index) => {
      RAIL_DUMMY.position.set(x, PROMENADE_SURFACE_Y + RAIL_HEIGHT / 2, RAIL_Z)
      RAIL_DUMMY.updateMatrix()
      mesh.setMatrixAt(index, RAIL_DUMMY.matrix)
    })
    mesh.instanceMatrix.needsUpdate = true
    mesh.computeBoundingSphere()
  }, [])

  return (
    <group>
      <instancedMesh ref={postsRef} args={[undefined, undefined, POST_POSITIONS.length]} castShadow>
        <boxGeometry args={[POST_SIZE, RAIL_HEIGHT, POST_SIZE]} />
        <meshStandardMaterial color={PALETTE.kerb} />
      </instancedMesh>
      {RAIL_LEVELS.map((level) => (
        <mesh
          key={level}
          position={[PROMENADE.x, PROMENADE_SURFACE_Y + level, RAIL_Z]}
          castShadow
        >
          <boxGeometry args={[PROMENADE.width, RAIL_THICKNESS, RAIL_DEPTH]} />
          <meshStandardMaterial color={PALETTE.kerb} />
        </mesh>
      ))}
    </group>
  )
}

function Ocean() {
  return (
    <>
      <mesh geometry={OCEAN_GEOMETRY} position={[OCEAN.x, COAST.oceanY, OCEAN.z]} receiveShadow>
        <meshStandardMaterial color={PALETTE.waterDeep} />
      </mesh>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[OCEAN.x, COAST.oceanY + 0.02, COAST.waterlineZ + SHORELINE_DEPTH / 2]}
        receiveShadow
      >
        <planeGeometry args={[OCEAN.width, SHORELINE_DEPTH]} />
        <meshStandardMaterial color={PALETTE.foam} />
      </mesh>
    </>
  )
}

/** The promenade, railing, sand ramp and flat ocean along the southern edge of town. */
export function Coast() {
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[PROMENADE.x, PROMENADE_SURFACE_Y, PROMENADE.z]} receiveShadow>
        <planeGeometry args={[PROMENADE.width, PROMENADE.depth]} />
        <meshStandardMaterial color={PALETTE.sidewalk} />
      </mesh>
      <Railing />
      <mesh geometry={BEACH_GEOMETRY} receiveShadow>
        <meshStandardMaterial color={PALETTE.sand} />
      </mesh>
      <Ocean />
    </>
  )
}
