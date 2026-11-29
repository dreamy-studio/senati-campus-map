import { act, render } from '@testing-library/react'
import { CityFade } from './CityFade'
import { labelBridge } from './labelBridge'

const frames: FrameRequestCallback[] = []

beforeEach(() => {
  frames.length = 0
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.push(callback)
    return frames.length
  })
  vi.stubGlobal('cancelAnimationFrame', () => undefined)
})

afterEach(() => {
  vi.unstubAllGlobals()
  labelBridge.fade = null
})

function runFrame(): void {
  const pending = frames.splice(0)
  act(() => {
    for (const callback of pending) callback(0)
  })
}

it('writes the projected fade circle to CSS custom properties', () => {
  render(<CityFade />)
  const element = document.querySelector('.city-fade') as HTMLElement
  expect(element).toBeTruthy()

  act(() => {
    labelBridge.fade = { x: 640, y: 360, radius: 812 }
  })
  runFrame()

  expect(element.style.getPropertyValue('--fade-x')).toBe('640px')
  expect(element.style.getPropertyValue('--fade-y')).toBe('360px')
  expect(element.style.getPropertyValue('--fade-radius')).toBe('812px')
})

it('is pointer-transparent and sits below the labels', () => {
  const { container } = render(<CityFade />)
  expect(container.firstChild).toHaveClass('pointer-events-none', 'absolute', 'inset-0', 'z-10')
})
