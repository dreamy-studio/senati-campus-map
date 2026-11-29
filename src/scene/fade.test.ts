import { Matrix4, PerspectiveCamera } from 'three'
import { cameraPosition, initialCamera } from './camera'
import {
  FADE_INNER,
  FADE_MAX_RADIUS,
  FADE_MIN_RADIUS,
  fadeCircle,
  fadeFactor,
} from './fade'

const WIDTH = 1440
const HEIGHT = 900

function viewProjectionFor(targetX = 0): Matrix4 {
  const orbit = initialCamera()
  orbit.target.x = targetX
  const camera = new PerspectiveCamera(45, WIDTH / HEIGHT, 1, 5000)
  const [x, y, z] = cameraPosition(orbit)
  camera.position.set(x, y, z)
  camera.lookAt(orbit.target.x, orbit.target.y, orbit.target.z)
  camera.updateMatrixWorld()
  return new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
}

const viewProjection = viewProjectionFor()

it('projects the park centre into the viewport with a clamped radius', () => {
  const circle = fadeCircle([0, 0, -44], viewProjection, WIDTH, HEIGHT)

  expect(Number.isFinite(circle.x)).toBe(true)
  expect(Number.isFinite(circle.y)).toBe(true)
  expect(Number.isFinite(circle.radius)).toBe(true)
  expect(circle.x).toBeGreaterThan(0)
  expect(circle.x).toBeLessThan(WIDTH)
  expect(circle.y).toBeGreaterThan(0)
  expect(circle.y).toBeLessThan(HEIGHT)
  expect(circle.radius).toBeGreaterThanOrEqual(FADE_MIN_RADIUS)
  expect(circle.radius).toBeLessThanOrEqual(FADE_MAX_RADIUS)
  expect(circle.radius).toBeLessThan(FADE_MAX_RADIUS)
})

it('moves the fade centre when the camera target moves', () => {
  const first = fadeCircle([0, 0, -44], viewProjection, WIDTH, HEIGHT)
  const shifted = fadeCircle([0, 0, -44], viewProjectionFor(200), WIDTH, HEIGHT)
  expect(Math.abs(shifted.x - first.x)).toBeGreaterThan(10)
})

it('falls back to the maximum radius when the edge point is behind the camera', () => {
  const camera = new PerspectiveCamera(45, WIDTH / HEIGHT, 1, 5000)
  const behind = new Matrix4().multiplyMatrices(
    camera.projectionMatrix,
    new Matrix4().makeTranslation(0, 0, 2000),
  )
  expect(fadeCircle([0, 0, -44], behind, WIDTH, HEIGHT).radius).toBe(FADE_MAX_RADIUS)
})

it('keeps the fade core opaque and decreases monotonically through the band', () => {
  expect(fadeFactor(0, 500)).toBe(1)
  expect(fadeFactor(0.5, 500)).toBe(1)
  expect(fadeFactor(500 * FADE_INNER, 500)).toBe(1)
  expect(fadeFactor(500, 500)).toBe(0)
  expect(fadeFactor(600, 500)).toBe(0)

  const factors = [310, 350, 400, 450, 500].map((distance) => fadeFactor(distance, 500))
  for (let i = 1; i < factors.length; i += 1) {
    expect(factors[i]).toBeLessThan(factors[i - 1])
  }
})

it('returns zero for non-finite fade inputs', () => {
  expect(fadeFactor(Number.NaN, 500)).toBe(0)
  expect(fadeFactor(100, Number.NaN)).toBe(0)
  expect(fadeFactor(100, 0)).toBe(0)
})
