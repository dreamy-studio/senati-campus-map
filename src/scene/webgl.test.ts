// src/scene/webgl.test.ts
import { webglAvailable } from './webgl'

it('reports unavailable when no context can be created', () => {
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  expect(webglAvailable()).toBe(false)
  spy.mockRestore()
})

it('reports available when a context can be created', () => {
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never)
  expect(webglAvailable()).toBe(true)
  spy.mockRestore()
})
