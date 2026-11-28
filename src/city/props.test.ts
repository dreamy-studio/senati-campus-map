import { buildFabric } from './fabric'
import { buildBeachProps, buildStreetProps, buildTrees } from './props'

it('lines the promenade with palms and puts jacarandas in the park', () => {
  const trees = buildTrees()
  expect(trees.filter((t) => t.variant === 'palm').length).toBeGreaterThanOrEqual(40)
  expect(trees.filter((t) => t.variant === 'jacaranda').length).toBeGreaterThanOrEqual(4)
  expect(trees.every((t) => t.x >= -600 && t.x <= 600)).toBe(true)
})

it('places lamps and benches along the promenade', () => {
  const { lamps, benches } = buildStreetProps()
  expect(lamps.length).toBeGreaterThanOrEqual(10)
  expect(benches.length).toBeGreaterThanOrEqual(6)
  expect([...lamps, ...benches].every((p) => p.z >= 185 && p.z <= 205)).toBe(true)
})

it('plants trees in every pocket green', () => {
  const trees = buildTrees()
  for (const green of buildFabric().greens) {
    expect(trees.some((tree) =>
      tree.variant === 'street' &&
      Math.abs(tree.x - green.x) <= green.width / 2 &&
      Math.abs(tree.z - green.z) <= green.depth / 2,
    )).toBe(true)
  }
})

it('places umbrellas, towels and balls on the beach', () => {
  const { umbrellas, towels, balls } = buildBeachProps()
  expect(umbrellas.length).toBeGreaterThanOrEqual(8)
  expect(towels.length).toBeGreaterThanOrEqual(8)
  expect(balls.length).toBeGreaterThanOrEqual(2)
  expect([...umbrellas, ...towels, ...balls].every((p) => p.z >= 205 && p.z <= 245)).toBe(true)
})
