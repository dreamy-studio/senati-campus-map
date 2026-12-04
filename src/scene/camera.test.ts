import { MAP } from '../city/map'
import { CAMERA_LIMITS, cameraPosition, initialCamera, pan, rotate, zoom } from './camera'

it('starts over the expanded town looking north from the sea', () => {
  expect(initialCamera()).toEqual({
    target: { x: 0, y: 0, z: -180 },
    azimuth: 0,
    polar: 42,
    distance: 1050,
  })
  const [x, y, z] = cameraPosition(initialCamera())
  expect(x).toBeCloseTo(0, 6)
  expect(y).toBeCloseTo(1050 * Math.cos((42 * Math.PI) / 180), 6)
  expect(z).toBeCloseTo(-180 + 1050 * Math.sin((42 * Math.PI) / 180), 6)
})

it('rotates inverted at 0.4 degrees per pixel and tilts at 0.5', () => {
  // 356° is the normalized form of -4°: the sign is still inverted.
  expect(rotate(initialCamera(), 10, 0).azimuth).toBeCloseTo(356, 6)
  expect(rotate(initialCamera(), 0, 10).polar).toBeCloseTo(47, 6)
})

it('wraps azimuth into [0, 360)', () => {
  expect(rotate({ ...initialCamera(), azimuth: 359 }, -10, 0).azimuth).toBeCloseTo(3, 6)
  expect(rotate(initialCamera(), -1000, 0).azimuth).toBeCloseTo(40, 6)
  expect(rotate(initialCamera(), 1000, 0).azimuth).toBeCloseTo(320, 6)
})

it('clamps polar between 8 and 60 degrees', () => {
  expect(rotate(initialCamera(), 0, -1000).polar).toBe(8)
  expect(rotate(initialCamera(), 0, 1000).polar).toBe(60)
})

it('zooms with the wheel and clamps distance', () => {
  expect(zoom(initialCamera(), 0).distance).toBe(1050)
  expect(zoom(initialCamera(), 100).distance).toBeCloseTo(1160.43, 2)
  expect(zoom(initialCamera(), -10000).distance).toBe(300)
  expect(zoom(initialCamera(), 10000).distance).toBe(1300)
})

it('pans with the cursor and clamps the target to the map inset', () => {
  const panned = pan(initialCamera(), 100, 100, 1000, 45)
  expect(panned.target.x).toBeCloseTo(-87, 1)
  expect(panned.target.z).toBeCloseTo(-267, 1)
  const clamped = pan(initialCamera(), -100000, -100000, 1000, 45)
  expect(clamped.target.x).toBe(420)
  expect(clamped.target.z).toBe(300)
})

it('derives the target safe inset from the map descriptor', () => {
  expect(CAMERA_LIMITS.target.x.min).toBe(-MAP.target.x)
  expect(CAMERA_LIMITS.target.x.max).toBe(MAP.target.x)
  expect(CAMERA_LIMITS.target.z.min).toBe(MAP.target.zMin)
  expect(CAMERA_LIMITS.target.z.max).toBe(MAP.target.zMax)
})
