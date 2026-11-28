import { cameraPosition, initialCamera, pan, rotate, zoom } from './camera'

it('starts over the town looking north from the sea', () => {
  expect(initialCamera()).toEqual({
    target: { x: 0, y: 0, z: 0 },
    azimuth: 0,
    polar: 42,
    distance: 600,
  })
  const [x, y, z] = cameraPosition(initialCamera())
  expect(x).toBeCloseTo(0, 6)
  expect(y).toBeCloseTo(600 * Math.cos((42 * Math.PI) / 180), 6)
  expect(z).toBeCloseTo(600 * Math.sin((42 * Math.PI) / 180), 6)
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
  expect(zoom(initialCamera(), 0).distance).toBe(600)
  expect(zoom(initialCamera(), 100).distance).toBeCloseTo(663.1, 1)
  expect(zoom(initialCamera(), -10000).distance).toBe(140)
  expect(zoom(initialCamera(), 10000).distance).toBe(900)
})

it('pans with the cursor and clamps the target', () => {
  const panned = pan(initialCamera(), 100, 100, 1000, 45)
  expect(panned.target.x).toBeCloseTo(-49.7, 1)
  expect(panned.target.z).toBeCloseTo(-49.7, 1)
  const clamped = pan(initialCamera(), -100000, -100000, 1000, 45)
  expect(clamped.target.x).toBe(320)
  expect(clamped.target.z).toBe(320)
})
