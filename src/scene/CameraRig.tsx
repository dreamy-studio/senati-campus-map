import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useRef } from 'react'
import { MathUtils, PerspectiveCamera } from 'three'
import {
  cameraPosition,
  initialCamera,
  pan,
  rotate,
  zoom,
  type OrbitState,
} from './camera'

const DAMP_LAMBDA = 12

interface Drag {
  pointerId: number
  x: number
  y: number
  rotate: boolean
}

function dampOrbit(display: OrbitState, target: OrbitState, delta: number): void {
  display.target.x = MathUtils.damp(display.target.x, target.target.x, DAMP_LAMBDA, delta)
  display.target.y = MathUtils.damp(display.target.y, target.target.y, DAMP_LAMBDA, delta)
  display.target.z = MathUtils.damp(display.target.z, target.target.z, DAMP_LAMBDA, delta)
  const wrappedTarget = display.azimuth + MathUtils.euclideanModulo(
    target.azimuth - display.azimuth + 180,
    360,
  ) - 180
  display.azimuth = MathUtils.euclideanModulo(
    MathUtils.damp(display.azimuth, wrappedTarget, DAMP_LAMBDA, delta),
    360,
  )
  display.polar = MathUtils.damp(display.polar, target.polar, DAMP_LAMBDA, delta)
  display.distance = MathUtils.damp(display.distance, target.distance, DAMP_LAMBDA, delta)
}

export function CameraRig() {
  const gl = useThree((state) => state.gl)
  const camera = useThree((state) => state.camera)
  const viewportHeight = useThree((state) => state.size.height)
  const target = useRef<OrbitState>(initialCamera())
  const display = useRef<OrbitState>(initialCamera())
  const drag = useRef<Drag | null>(null)

  useEffect(() => {
    const element = gl.domElement

    const onPointerDown = (event: PointerEvent) => {
      if (event.button !== 0 && event.button !== 2) return
      drag.current = {
        pointerId: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        rotate: event.button === 2 || event.ctrlKey,
      }
      element.setPointerCapture(event.pointerId)
      event.preventDefault()
    }

    const onPointerMove = (event: PointerEvent) => {
      const active = drag.current
      if (!active || active.pointerId !== event.pointerId) return
      const dx = event.clientX - active.x
      const dy = event.clientY - active.y
      const fov = camera instanceof PerspectiveCamera ? camera.fov : 45
      target.current = active.rotate
        ? rotate(target.current, dx, dy)
        : pan(target.current, dx, dy, viewportHeight, fov)
      active.x = event.clientX
      active.y = event.clientY
    }

    const onPointerUp = (event: PointerEvent) => {
      if (drag.current?.pointerId !== event.pointerId) return
      drag.current = null
      if (element.hasPointerCapture(event.pointerId)) {
        element.releasePointerCapture(event.pointerId)
      }
    }

    const onWheel = (event: WheelEvent) => {
      event.preventDefault()
      target.current = zoom(target.current, event.deltaY)
    }

    const onContextMenu = (event: MouseEvent) => event.preventDefault()

    element.addEventListener('pointerdown', onPointerDown)
    element.addEventListener('pointermove', onPointerMove)
    element.addEventListener('pointerup', onPointerUp)
    element.addEventListener('pointercancel', onPointerUp)
    element.addEventListener('wheel', onWheel, { passive: false })
    element.addEventListener('contextmenu', onContextMenu)

    return () => {
      element.removeEventListener('pointerdown', onPointerDown)
      element.removeEventListener('pointermove', onPointerMove)
      element.removeEventListener('pointerup', onPointerUp)
      element.removeEventListener('pointercancel', onPointerUp)
      element.removeEventListener('wheel', onWheel)
      element.removeEventListener('contextmenu', onContextMenu)
      drag.current = null
    }
  }, [camera, gl, viewportHeight])

  useFrame((_, delta) => {
    dampOrbit(display.current, target.current, delta)
    const [x, y, z] = cameraPosition(display.current)
    camera.position.set(x, y, z)
    camera.lookAt(display.current.target.x, display.current.target.y, display.current.target.z)
  })

  return null
}
