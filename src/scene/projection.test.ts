import { Matrix4, PerspectiveCamera } from 'three'
import { projectAnchor } from './projection'

function viewProjection() {
  const camera = new PerspectiveCamera(45, 16 / 9, 1, 3000)
  camera.position.set(0, 500, 500)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  return new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
}

it('maps the look-at point to the screen centre', () => {
  const point = projectAnchor([0, 0, 0], viewProjection(), 1600, 900)
  expect(point.x).toBeCloseTo(800, 4)
  expect(point.y).toBeCloseTo(450, 4)
  expect(point.visible).toBe(true)
})

it('hides anchors behind the camera and off-screen anchors', () => {
  const vp = viewProjection()
  expect(projectAnchor([0, 500, 2000], vp, 1600, 900).visible).toBe(false)
  expect(projectAnchor([5000, 0, 0], vp, 1600, 900).visible).toBe(false)
})
