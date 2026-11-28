import type { FabricBuilding, FabricBuildingKind } from '../city/fabric'
import { PALETTE } from '../city/palette'

export const FABRIC_TONES: Record<FabricBuildingKind, string> = {
  low: PALETTE.wallShade,
  mid: PALETTE.wall,
  tower: PALETTE.glass,
}

export type FabricGroups = Record<FabricBuildingKind, FabricBuilding[]>

export function groupFabricByKind(buildings: readonly FabricBuilding[]): FabricGroups {
  const groups: FabricGroups = { low: [], mid: [], tower: [] }
  for (const building of buildings) groups[building.kind].push(building)
  return groups
}

export function fabricRoofUnits(buildings: readonly FabricBuilding[]): FabricBuilding[] {
  return buildings.filter((building) => building.kind !== 'low')
}
