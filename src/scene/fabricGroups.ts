import type { FabricBuilding, FabricBuildingKind } from '../city/fabric'
import { PALETTE } from '../city/palette'

export const FABRIC_TONES: Record<FabricBuildingKind, string> = {
  low: PALETTE.wallShade,
  mid: PALETTE.wall,
  tower: PALETTE.glass,
}

export interface FabricPart {
  x: number
  y: number
  z: number
  width: number
  height: number
  depth: number
  rotation: number
  kind: FabricBuildingKind
}

export type FabricGroups = Record<FabricBuildingKind, FabricBuilding[]>
export type FabricPartGroups = Record<FabricBuildingKind, FabricPart[]>

function offsetPart(
  building: FabricBuilding,
  dx: number,
  dz: number,
  width: number,
  height: number,
  depth: number,
  y: number = height / 2,
): FabricPart {
  const cosine = Math.cos(building.rotation)
  const sine = Math.sin(building.rotation)
  return {
    x: building.x + dx * cosine - dz * sine,
    y,
    z: building.z + dx * sine + dz * cosine,
    width,
    height,
    depth,
    rotation: building.rotation,
    kind: building.kind,
  }
}

/** Decomposes a building footprint into instanced box parts. */
export function buildingParts(building: FabricBuilding): FabricPart[] {
  const { width, height, depth } = building
  if (building.footprint === 'l-shape') {
    return [
      offsetPart(building, 0, -depth * 0.275, width, height, depth * 0.45),
      offsetPart(building, -width * 0.275, 0, width * 0.45, height * 0.92, depth),
    ]
  }
  if (building.footprint === 'stepped') {
    const podiumH = height * 0.45
    const shaftH = height * 0.55
    return [
      offsetPart(building, 0, 0, width, podiumH, depth, podiumH / 2),
      offsetPart(
        building,
        width * 0.1,
        -depth * 0.1,
        width * 0.62,
        shaftH,
        depth * 0.62,
        podiumH + shaftH / 2,
      ),
    ]
  }
  if (building.footprint === 'u-shape') {
    return [
      offsetPart(building, 0, -depth * 0.32, width, height, depth * 0.36),
      offsetPart(building, -width * 0.33, 0, width * 0.34, height * 0.94, depth),
      offsetPart(building, width * 0.33, 0, width * 0.34, height * 0.94, depth),
    ]
  }
  return [offsetPart(building, 0, 0, width, height, depth)]
}

export function groupFabricByKind(buildings: readonly FabricBuilding[]): FabricGroups {
  const groups: FabricGroups = { low: [], mid: [], tower: [] }
  for (const building of buildings) groups[building.kind].push(building)
  return groups
}

export function groupFabricPartsByKind(buildings: readonly FabricBuilding[]): FabricPartGroups {
  const groups: FabricPartGroups = { low: [], mid: [], tower: [] }
  for (const building of buildings) {
    for (const part of buildingParts(building)) {
      groups[part.kind].push(part)
    }
  }
  return groups
}

export function fabricRoofUnits(buildings: readonly FabricBuilding[]): FabricBuilding[] {
  return buildings.filter((building) => building.kind !== 'low')
}
