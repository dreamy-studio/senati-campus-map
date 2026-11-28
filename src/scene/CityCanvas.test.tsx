// src/scene/CityCanvas.test.tsx
import { render } from '@testing-library/react'
import { CityCanvas } from './CityCanvas'
import { useAppStore } from '../store'

it('reports an error when WebGL is unavailable', () => {
  useAppStore.setState({ sceneStatus: 'loading', sceneError: null })
  const spy = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  render(<CityCanvas />)
  expect(useAppStore.getState().sceneStatus).toBe('error')
  spy.mockRestore()
})
