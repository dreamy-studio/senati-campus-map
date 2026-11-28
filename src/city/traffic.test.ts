import { buildCars, buildLanes, carPose } from './traffic'

it('builds four closed loops and fourteen cars', () => {
  const lanes = buildLanes()
  expect(lanes).toHaveLength(4)
  expect(lanes.every((l) => l.points.length === 4 && l.length > 0)).toBe(true)
  expect(buildCars()).toHaveLength(14)
})

it('gives every car a speed in 6-10 m/s and a phase inside its loop', () => {
  const lanes = buildLanes()
  for (const car of buildCars()) {
    const loop = lanes.find((l) => l.id === car.loopId)!
    expect(car.speed).toBeGreaterThanOrEqual(6)
    expect(car.speed).toBeLessThanOrEqual(10)
    expect(car.phase).toBeGreaterThanOrEqual(0)
    expect(car.phase).toBeLessThan(loop.length)
  }
})

it('returns a deterministic pose and wraps after one loop', () => {
  const lanes = buildLanes()
  const car = { ...buildCars()[0], speed: lanes[0].length, phase: 0 }
  const start = carPose(car, lanes, 0)
  expect(carPose(car, lanes, 0)).toEqual(start)
  expect(carPose(car, lanes, 1)).toEqual(start)
  expect(Number.isFinite(start.heading)).toBe(true)
})

it('keeps eastbound cars on the south lane of the central avenue', () => {
  const central = buildLanes().find((l) => l.id === 'ew-central')!
  expect(central.points[0]).toEqual([-340, 2.5])
  expect(central.points[1]).toEqual([340, 2.5])
})
