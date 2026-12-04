import { ShaderChunk } from 'three'
import { installWorldFade, worldFadeChunks } from './worldFade'

it('builds chunks that measure world XZ distance from the park', () => {
  const chunks = worldFadeChunks({ x: 0, z: -44 })
  expect(chunks.parsVertex).toContain('varying vec3 vWorldFogPosition;')
  expect(chunks.vertex).toContain('vWorldFogPosition')
  expect(chunks.vertex).toContain('#ifdef USE_INSTANCING')
  expect(chunks.parsFragment).toContain('varying vec3 vWorldFogPosition;')
  expect(chunks.parsFragment).toContain('uniform float fogNear;')
  expect(chunks.parsFragment).toContain('uniform float fogFar;')
  expect(chunks.fragment).toContain('vec2(0.0, -44.0)')
  expect(chunks.fragment).toContain('length(vWorldFogPosition.xz')
  expect(chunks.fragment).toContain('clamp(')
  expect(chunks.fragment).not.toContain('smoothstep')
})

it('embeds any park position', () => {
  expect(worldFadeChunks({ x: 12.5, z: 30 }).fragment).toContain('vec2(12.5, 30.0)')
})

it('patches all four fog chunks once', () => {
  const stock = {
    parsVertex: ShaderChunk.fog_pars_vertex,
    vertex: ShaderChunk.fog_vertex,
    parsFragment: ShaderChunk.fog_pars_fragment,
    fragment: ShaderChunk.fog_fragment,
  }

  installWorldFade()
  expect(ShaderChunk.fog_pars_vertex).not.toBe(stock.parsVertex)
  expect(ShaderChunk.fog_vertex).not.toBe(stock.vertex)
  expect(ShaderChunk.fog_pars_fragment).not.toBe(stock.parsFragment)
  expect(ShaderChunk.fog_fragment).not.toBe(stock.fragment)
  expect(ShaderChunk.fog_vertex).toContain('vWorldFogPosition')

  const patched = { ...ShaderChunk }
  installWorldFade()
  expect(ShaderChunk.fog_pars_vertex).toBe(patched.fog_pars_vertex)
  expect(ShaderChunk.fog_vertex).toBe(patched.fog_vertex)
  expect(ShaderChunk.fog_pars_fragment).toBe(patched.fog_pars_fragment)
  expect(ShaderChunk.fog_fragment).toBe(patched.fog_fragment)
})
