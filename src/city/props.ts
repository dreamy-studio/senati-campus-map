import { buildFabric } from './fabric'
import { buildCity } from './layout'

export type TreeVariant = 'palm' | 'jacaranda' | 'street'

export interface Tree {
  x: number
  z: number
  variant: TreeVariant
}

export interface Lamp {
  x: number
  z: number
}

export interface Bench {
  x: number
  z: number
}

export interface StreetProps {
  lamps: Lamp[]
  benches: Bench[]
}

const CORNER_SIGNS = [-1, 1] as const
const CITY = buildCity()
const PROMENADE = CITY.promenade

function promenadePositions(step: number): number[] {
  return positions(PROMENADE.x - PROMENADE.width / 2, PROMENADE.x + PROMENADE.width / 2, step)
}

function positions(from: number, to: number, step: number): number[] {
  const result: number[] = []
  for (let value = from; value <= to; value += step) {
    result.push(value)
  }
  return result
}

export function buildTrees(): Tree[] {
  const promenadePalms = promenadePositions(24).map((x) => ({
    x,
    z: PROMENADE.z,
    variant: 'palm' as const,
  }))
  const roadPalms = promenadePositions(48).flatMap((x) => [
    { x, z: PROMENADE.z - PROMENADE.depth * 1.35, variant: 'palm' as const },
    { x, z: PROMENADE.z - PROMENADE.depth * 0.55, variant: 'palm' as const },
  ])
  const jacarandas = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3
    return {
      x: CITY.park.x + 22 * Math.cos(angle),
      z: CITY.park.z + 22 * Math.sin(angle),
      variant: 'jacaranda' as const,
    }
  })
  const cornerTrees: Tree[] = []
  for (const { rect } of CITY.blocks) {
    const insetX = rect.width / 2 - 6
    const insetZ = rect.depth / 2 - 6
    for (const sx of CORNER_SIGNS) {
      for (const sz of CORNER_SIGNS) {
        cornerTrees.push({
          x: rect.x + sx * insetX,
          z: rect.z + sz * insetZ,
          variant: 'street',
        })
      }
    }
  }
  const pocketTrees = buildFabric().greens.flatMap((green) => [
    { x: green.x - green.width * 0.22, z: green.z, variant: 'street' as const },
    { x: green.x + green.width * 0.22, z: green.z, variant: 'street' as const },
  ])
  return [...promenadePalms, ...roadPalms, ...jacarandas, ...cornerTrees, ...pocketTrees]
}

export function buildStreetProps(): StreetProps {
  return {
    lamps: promenadePositions(30).map((x) => ({ x, z: PROMENADE.z - 8 })),
    benches: promenadePositions(60).map((x) => ({ x, z: PROMENADE.z + 4 })),
  }
}


