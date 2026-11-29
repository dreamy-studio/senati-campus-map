import { render } from '@testing-library/react'
import { CityCanvas } from './CityCanvas'
import { useAppStore } from '../store'

type CanvasProps = {
  flat?: boolean
  dpr?: unknown
  gl?: unknown
  camera?: unknown
}

const captured = vi.hoisted(() => ({ props: null as CanvasProps | null }))

vi.mock('@react-three/fiber', () => ({
  Canvas: (props: CanvasProps) => {
    captured.props = props
    return <canvas data-testid="canvas" />
  },
  useFrame: () => undefined,
  useThree: () => undefined,
}))

it('reports an error when WebGL is unavailable', () => {
  useAppStore.setState({ sceneStatus: 'loading', sceneError: null })
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  render(<CityCanvas />)
  expect(useAppStore.getState().sceneStatus).toBe('error')
  spy.mockRestore()
})

it('disables filmic tone mapping so KL Dusk colours stay mid-dark', () => {
  useAppStore.setState({ sceneStatus: 'loading', sceneError: null })
  captured.props = null
  const spy = vi
    .spyOn(HTMLCanvasElement.prototype, 'getContext')
    .mockReturnValue({} as WebGLRenderingContext)

  render(<CityCanvas />)

  expect(captured.props).toMatchObject({ flat: true })
  spy.mockRestore()
})
