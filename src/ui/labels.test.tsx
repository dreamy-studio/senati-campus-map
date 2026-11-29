import { act, render, screen } from '@testing-library/react'
import { Matrix4, PerspectiveCamera } from 'three'
import { LANDMARK_TYPES } from '../city/palette'
import { cameraPosition, initialCamera } from '../scene/camera'
import { Labels } from '../scene/Labels'
import { labelAnchors, labelBridge } from '../scene/labelBridge'
import { projectAnchor } from '../scene/projection'
import { useAppStore } from '../store'

beforeEach(() => useAppStore.setState({ hoveredId: null }))

it('keeps every landmark name in the DOM', () => {
  render(<Labels />)
  for (const name of [
    'Hospital', 'Pharmacy', 'Police Station', 'School', 'Public Library',
    'Supermarket', 'Shopping Mall', 'Cinema', 'Bus Station', 'Sports Center',
    'Restaurant', 'Bakery', 'Central Park',
  ]) {
    expect(screen.getByText(name)).toBeInTheDocument()
  }
  expect(screen.getByText('Greater Carabayork')).toBeInTheDocument()
})

it('uses a muted type bar that brightens on hover', () => {
  const { rerender } = render(<Labels />)
  const hospital = screen.getByText('Hospital')
  const bar = hospital.querySelector('span')
  expect(bar).toHaveStyle({
    backgroundColor: LANDMARK_TYPES.health.color,
    opacity: '0.45',
  })

  act(() => useAppStore.getState().setHovered('hospital'))
  rerender(<Labels />)
  expect(bar).toHaveStyle({ opacity: '1' })
  expect(hospital).toHaveClass('ring-[#f0c070]/70')
})

it('uses KL Dusk pill backgrounds', () => {
  const { container } = render(<Labels />)
  expect(container.querySelector('[data-label-id="hospital"]')).toHaveClass('bg-[#30354e]/90')
  expect(container.querySelector('[data-label-id="district"]')).toHaveClass('bg-[#3d5052]/90')
})

describe('fade attenuation', () => {
  const frames: FrameRequestCallback[] = []

  beforeEach(() => {
    frames.length = 0
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', () => undefined)
    useAppStore.setState({ hoveredId: null })
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    labelBridge.camera = null
    labelBridge.fade = null
  })

  function runFrame(): void {
    const pending = frames.splice(0)
    act(() => {
      for (const callback of pending) callback(0)
    })
  }

  it('attenuates labels through the fade band while keeping them mounted', () => {
    const orbit = initialCamera()
    const camera = new PerspectiveCamera(45, 1440 / 900, 1, 5000)
    const [x, y, z] = cameraPosition(orbit)
    camera.position.set(x, y, z)
    camera.lookAt(orbit.target.x, orbit.target.y, orbit.target.z)
    camera.updateMatrixWorld()
    const viewProjection = new Matrix4()
      .multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    const anchor = labelAnchors.find((item) => item.id === 'hospital')!
    const point = projectAnchor(anchor.position, viewProjection, 1440, 900)
    expect(point.visible).toBe(true)

    labelBridge.camera = camera
    labelBridge.width = 1440
    labelBridge.height = 900
    labelBridge.fade = { x: point.x, y: point.y, radius: 100 }

    render(<Labels />)
    runFrame()
    const hospital = screen.getByText('Hospital')
    expect(hospital).toHaveStyle({ opacity: '1' })
    expect(hospital).toHaveStyle({ visibility: 'visible' })

    act(() => {
      labelBridge.fade = { x: point.x + 80, y: point.y, radius: 100 }
    })
    runFrame()
    const faded = Number((hospital as HTMLElement).style.opacity)
    expect(faded).toBeGreaterThan(0)
    expect(faded).toBeLessThan(1)
    expect(screen.getByText('Hospital')).toBeInTheDocument()
    expect(hospital).toHaveStyle({ visibility: 'visible' })
  })
})
