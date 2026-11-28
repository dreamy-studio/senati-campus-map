import { buildFabric } from './fabric'
import { blockRect, GRID } from './layout'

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

export interface Umbrella {
  x: number
  z: number
}

export interface Towel {
  x: number
  z: number
}

export interface Ball {
  x: number
  z: number
}

export interface StreetProps {
  lamps: Lamp[]
  benches: Bench[]
}

export interface BeachProps {
  umbrellas: Umbrella[]
  towels: Towel[]
  balls: Ball[]
}

const CORNER_SIGNS = [-1, 1] as const

function positions(from: number, to: number, step: number): number[] {
  const result: number[] = []
  for (let value = from; value <= to; value += step) {
    result.push(value)
  }
  return result
}

export function buildTrees(): Tree[] {
  const promenadePalms = positions(-600, 600, 24).map((x) => ({
    x,
    z: 195,
    variant: 'palm' as const,
  }))
  const roadPalms = positions(-600, 600, 48).flatMap((x) => [
    { x, z: 168, variant: 'palm' as const },
    { x, z: 184, variant: 'palm' as const },
  ])
  const jacarandas = Array.from({ length: 6 }, (_, i) => {
    const angle = (i * Math.PI) / 3
    return {
      x: 22 * Math.cos(angle),
      z: -44 + 22 * Math.sin(angle),
      variant: 'jacaranda' as const,
    }
  })
  const cornerTrees: Tree[] = []
  for (let row = 0; row < GRID.rows; row += 1) {
    for (let col = 0; col < GRID.cols; col += 1) {
      const { x, z, width, depth } = blockRect(col, row)
      const insetX = width / 2 - 6
      const insetZ = depth / 2 - 6
      for (const sx of CORNER_SIGNS) {
        for (const sz of CORNER_SIGNS) {
          cornerTrees.push({ x: x + sx * insetX, z: z + sz * insetZ, variant: 'street' })
        }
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
    lamps: positions(-600, 600, 30).map((x) => ({ x, z: 187 })),
    benches: positions(-600, 600, 60).map((x) => ({ x, z: 199 })),
  }
}

export function buildBeachProps(): BeachProps {
  const xs = positions(-576, 576, 36)
  const umbrellas: Umbrella[] = [
    ...xs.map((x) => ({ x, z: 222 })),
    ...xs.map((x) => ({ x: x + 18, z: 232 })),
  ]
  const towels: Towel[] = umbrellas.map(({ x, z }) => ({ x: x + 5, z: z + 2 }))
  const balls: Ball[] = [
    { x: -180, z: 214 },
    { x: 72, z: 236 },
    { x: 324, z: 228 },
  ]
  return { umbrellas, towels, balls }
}
