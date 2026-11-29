import { buildFabric } from './fabric'
import { buildCity } from './layout'
import { buildStreetProps, buildTrees } from './props'

it('lines the promenade with palms and puts jacarandas in the park', () => {
  const trees = buildTrees()
  expect(trees.filter((t) => t.variant === 'palm').length).toBeGreaterThanOrEqual(40)
  expect(trees.filter((t) => t.variant === 'jacaranda').length).toBeGreaterThanOrEqual(4)
  const promenade = buildCity().promenade
  expect(trees.every((t) =>
    t.x >= promenade.x - promenade.width / 2
    && t.x <= promenade.x + promenade.width / 2,
  )).toBe(true)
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
