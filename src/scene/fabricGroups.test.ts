import { buildFabric } from '../city/fabric'
import { FABRIC_TONES, fabricRoofUnits, groupFabricByKind } from './fabricGroups'

const buildings = buildFabric().buildings

it('groups every fabric building into exactly one body-tone array', () => {
  const groups = groupFabricByKind(buildings)
  const grouped = [...groups.low, ...groups.mid, ...groups.tower]

  expect(grouped).toHaveLength(buildings.length)
  expect(new Set(grouped)).toEqual(new Set(buildings))
  expect(groups.low.every((building) => building.kind === 'low')).toBe(true)
  expect(groups.mid.every((building) => building.kind === 'mid')).toBe(true)
  expect(groups.tower.every((building) => building.kind === 'tower')).toBe(true)
})

it('maps the three building classes to distinct restrained tones', () => {
  expect(Object.values(FABRIC_TONES)).toHaveLength(3)
  expect(new Set(Object.values(FABRIC_TONES)).size).toBe(3)
  expect(FABRIC_TONES.low).not.toBe(FABRIC_TONES.mid)
  expect(FABRIC_TONES.mid).not.toBe(FABRIC_TONES.tower)
})

it('adds rooftop units only to mid-rise and tower buildings', () => {
  const units = fabricRoofUnits(buildings)
  expect(units.length).toBeGreaterThan(0)
  expect(units.every((building) => building.kind !== 'low')).toBe(true)
  expect(units).toHaveLength(buildings.filter((building) => building.kind !== 'low').length)
})
