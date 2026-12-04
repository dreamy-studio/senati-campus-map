import { ShaderChunk } from 'three'
import { MAP } from '../city/map'

export interface WorldFadeChunks {
  parsVertex: string
  vertex: string
  parsFragment: string
  fragment: string
}

function format(value: number): string {
  return value.toFixed(1)
}

/**
 * Radial fog measured from Central Park in world space, not from the camera.
 * Replacing the stock fog chunks keeps every built-in material (and fog
 * uniforms) working while the fade stays pinned to the map.
 */
export function worldFadeChunks(park: { x: number; z: number }): WorldFadeChunks {
  return {
    parsVertex: /* glsl */ `
#ifdef USE_FOG

  varying vec3 vWorldFogPosition;

#endif
`,
    vertex: /* glsl */ `
#ifdef USE_FOG

  vec4 worldFogPosition = vec4(transformed, 1.0);

  #ifdef USE_BATCHING

    worldFogPosition = batchingMatrix * worldFogPosition;

  #endif

  #ifdef USE_INSTANCING

    worldFogPosition = instanceMatrix * worldFogPosition;

  #endif

  worldFogPosition = modelMatrix * worldFogPosition;
  vWorldFogPosition = worldFogPosition.xyz;

#endif
`,
    parsFragment: /* glsl */ `
#ifdef USE_FOG

  varying vec3 vWorldFogPosition;
  uniform vec3 fogColor;
  uniform float fogNear;
  uniform float fogFar;

  #ifdef FOG_EXP2

    uniform float fogDensity;

  #endif

#endif
`,
    fragment: /* glsl */ `
#ifdef USE_FOG

  float fogDistance = length(vWorldFogPosition.xz - vec2(${format(park.x)}, ${format(park.z)}));

  #ifdef FOG_EXP2

    float fogFactor = 1.0 - exp(- fogDensity * fogDensity * fogDistance * fogDistance);

  #else

    float fogFactor = clamp((fogDistance - fogNear) / (fogFar - fogNear), 0.0, 1.0);

  #endif

  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, fogFactor);

#endif
`,
  }
}

let installed = false

/** Patch three's fog chunks once, before the first material compiles. */
export function installWorldFade(): void {
  if (installed) return
  const chunks = worldFadeChunks(MAP.park)
  ShaderChunk.fog_pars_vertex = chunks.parsVertex
  ShaderChunk.fog_vertex = chunks.vertex
  ShaderChunk.fog_pars_fragment = chunks.parsFragment
  ShaderChunk.fog_fragment = chunks.fragment
  installed = true
}
