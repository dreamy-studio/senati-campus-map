import { buildCity } from '../city/layout'
import type { Road } from '../city/types'
import { straightRoadSlabs } from './roadSlabs'

const southern: Road = buildCity().roads.find((road) => road.id === 'h-4')!

it('lays a full-width casing and a class-specific surface on a straight road', () => {
  const { casing, surface } = straightRoadSlabs(southern)

  expect(casing.position).toEqual([0, 0.005, 176])
  expect(casing.scale).toEqual([1638, 0.02, 18])
  expect(surface.position).toEqual([0, 0.02, 176])
  expect(surface.scale).toEqual([1638, 0.02, 14])
  expect(surface.position[1]).toBeGreaterThan(casing.position[1])
})

it('gives an arterial straight road the full surface width', () => {
  const arterial: Road = {
    id: 'arterial',
    points: [[0, -500], [0, 500]],
    width: 18,
    kind: 'arterial',
  }
  const { casing, surface } = straightRoadSlabs(arterial)

  expect(casing.scale).toEqual([18, 0.02, 1000])
  expect(surface.scale).toEqual([18, 0.02, 1000])
  expect(casing.position).toEqual([0, 0.005, 0])
})
