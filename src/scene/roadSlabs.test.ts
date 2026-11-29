import { buildCity } from '../city/layout'
import type { Road } from '../city/types'
import {
  arterialCrossings,
  arterialDashes,
  localTicks,
  roadCasings,
  roadSurfaces,
  type RoadSlab,
} from './roadSlabs'

const city = buildCity()
const roads = city.roads
const verticalArterials = roads.filter((road) => road.axis === 'z' && road.kind === 'arterial')
const horizontalArterials = roads.filter((road) => road.axis === 'x' && road.kind === 'arterial')

function liesOn(slab: RoadSlab, road: Road): boolean {
  if (road.axis === 'z') {
    return slab.position[0] === road.center
      && slab.position[2] >= road.from
      && slab.position[2] <= road.to
  }
  return slab.position[2] === road.center
    && slab.position[0] >= road.from
    && slab.position[0] <= road.to
}

function extents(slab: RoadSlab) {
  return {
    minX: slab.position[0] - slab.scale[0] / 2,
    maxX: slab.position[0] + slab.scale[0] / 2,
    minZ: slab.position[2] - slab.scale[2] / 2,
    maxZ: slab.position[2] + slab.scale[2] / 2,
  }
}

function insideIntersection(slab: RoadSlab, roadsToCheck: readonly Road[]): boolean {
  return roadsToCheck.some((road) => {
    if (!liesOn(slab, road)) return false
    return roads.some(
      (cross) => cross.axis !== road.axis
        && (road.axis === 'z'
          ? Math.abs(slab.position[2] - cross.center) < cross.width / 2 + 2
          : Math.abs(slab.position[0] - cross.center) < cross.width / 2 + 2),
    )
  })
}

it('gives every road a full-width casing and a class-specific surface', () => {
  const casings = roadCasings(roads)
  const surfaces = roadSurfaces(roads)

  expect(casings).toHaveLength(roads.length)
  expect(surfaces).toHaveLength(roads.length)

  roads.forEach((road, index) => {
    const axisWidth = road.axis === 'z' ? casings[index].scale[0] : casings[index].scale[2]
    const surfaceWidth = road.axis === 'z' ? surfaces[index].scale[0] : surfaces[index].scale[2]
    expect(axisWidth).toBe(road.width)
    expect(surfaceWidth).toBe(road.kind === 'arterial' ? road.width : 14)
    expect(surfaces[index].position[1]).toBeGreaterThan(casings[index].position[1])
  })
})

it('draws centre dashes only on arterials and short ticks only on local roads', () => {
  const dashes = arterialDashes(roads)
  const ticks = localTicks(roads)
  const arterials = roads.filter((road) => road.kind === 'arterial')
  const locals = roads.filter((road) => road.kind === 'local')

  expect(dashes.length).toBeGreaterThan(0)
  expect(ticks.length).toBeGreaterThan(0)
  expect(dashes.every((slab) => arterials.some((road) => liesOn(slab, road)))).toBe(true)
  expect(ticks.every((slab) => locals.some((road) => liesOn(slab, road)))).toBe(true)
})

it('keeps markings clear of intersections', () => {
  for (const slab of [...arterialDashes(roads), ...localTicks(roads)]) {
    expect(insideIntersection(slab, roads)).toBe(false)
  }
})

it('keeps every road slab inside the expanded grid', () => {
  const slabs = [
    ...roadCasings(roads),
    ...roadSurfaces(roads),
    ...arterialDashes(roads),
    ...localTicks(roads),
    ...arterialCrossings(roads),
  ]

  for (const slab of slabs) {
    const { minX, maxX, minZ, maxZ } = extents(slab)
    expect(minX).toBeGreaterThanOrEqual(-711)
    expect(maxX).toBeLessThanOrEqual(711)
    expect(minZ).toBeGreaterThanOrEqual(-625)
    expect(maxZ).toBeLessThanOrEqual(185)
  }
})

it('puts four crossing bars at every arterial intersection', () => {
  const crossings = arterialCrossings(roads)

  expect(crossings).toHaveLength(verticalArterials.length * horizontalArterials.length * 4)
  expect(crossings.every((slab) => slab.scale[1] > 0)).toBe(true)
  for (const vertical of verticalArterials) {
    for (const horizontal of horizontalArterials) {
      const atIntersection = crossings.filter(
        (slab) => Math.abs(slab.position[0] - vertical.center) <= vertical.width
          && Math.abs(slab.position[2] - horizontal.center) <= horizontal.width,
      )
      expect(atIntersection).toHaveLength(4)
    }
  }
})
