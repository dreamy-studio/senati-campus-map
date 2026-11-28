import { useFrame } from '@react-three/fiber'
import { useLayoutEffect, useRef } from 'react'
import { BufferAttribute, Color, Object3D, PlaneGeometry, UniformsLib, UniformsUtils } from 'three'
import type { BufferGeometry, InstancedMesh, ShaderMaterial } from 'three'
import { shoreY } from '../city/coast'
import { buildCity } from '../city/layout'
import { PALETTE } from '../city/palette'
import { usePrefersReducedMotion } from './useReducedMotion'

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

const OCEAN_GEOMETRY = new PlaneGeometry(OCEAN.width, OCEAN.depth, 96, 96)
OCEAN_GEOMETRY.rotateX(-Math.PI / 2)

const OCEAN_UNIFORMS = UniformsUtils.merge([
  UniformsLib.fog,
  {
    uTime: { value: 0 },
    uShallow: { value: new Color(PALETTE.waterShallow) },
    uDeep: { value: new Color(PALETTE.waterDeep) },
    uFoam: { value: new Color(PALETTE.foam) },
    uShoreZ: { value: COAST.waterlineZ },
    uFoamMinZ: { value: COAST.foamMinZ },
    uFoamMaxZ: { value: COAST.foamMaxZ },
  },
])

const OCEAN_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPosition;
  #include <fog_pars_vertex>

  void main() {
    vec3 displaced = position;
    displaced.y += 0.12 * sin(position.x * 0.08 + uTime) * cos(position.z * 0.06 + uTime);
    vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
    vWorldPosition = worldPosition.xyz;
    vec4 mvPosition = modelViewMatrix * vec4(displaced, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }
`

const OCEAN_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uShallow;
  uniform vec3 uDeep;
  uniform vec3 uFoam;
  uniform float uShoreZ;
  uniform float uFoamMinZ;
  uniform float uFoamMaxZ;
  varying vec3 vWorldPosition;
  #include <fog_pars_fragment>

  float hash(vec2 cell) {
    return fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float softNoise(vec2 point) {
    vec2 cell = floor(point);
    vec2 f = fract(point);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(cell), hash(cell + vec2(1.0, 0.0)), f.x),
      mix(hash(cell + vec2(0.0, 1.0)), hash(cell + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    float distanceFromShore = clamp((vWorldPosition.z - uShoreZ) / 480.0, 0.0, 1.0);
    vec3 water = mix(uShallow, uDeep, sqrt(distanceFromShore));

    // World-space foam: the ocean mesh is centred at z = 922.5, so its local z is not shore z.
    float edgeNoise = softNoise(vec2(vWorldPosition.x * 0.06, uTime * 0.35));
    float wobble = (edgeNoise - 0.5) * 4.0;
    float bandStart = uFoamMinZ + wobble;
    float bandEnd = uFoamMaxZ + wobble;
    float foam = smoothstep(bandStart, bandStart + 2.0, vWorldPosition.z)
      * (1.0 - smoothstep(bandEnd - 2.0, bandEnd, vWorldPosition.z));

    gl_FragColor = vec4(mix(water, uFoam, foam), 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }
`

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
  const reducedMotion = usePrefersReducedMotion()
  const materialRef = useRef<ShaderMaterial>(null)

  useFrame((_state, delta) => {
    if (reducedMotion) return
    const material = materialRef.current
    if (!material) return
    material.uniforms.uTime.value += Math.min(delta, 0.1)
  })

  return (
    <mesh geometry={OCEAN_GEOMETRY} position={[OCEAN.x, COAST.oceanY, OCEAN.z]}>
      <shaderMaterial
        ref={materialRef}
        vertexShader={OCEAN_VERTEX_SHADER}
        fragmentShader={OCEAN_FRAGMENT_SHADER}
        uniforms={OCEAN_UNIFORMS}
        fog
      />
    </mesh>
  )
}

/** The promenade, sand ramp and animated ocean along the southern edge of town. */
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
