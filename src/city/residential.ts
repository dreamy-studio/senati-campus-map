import type { Rect } from './types'

export interface House {
  x: number
  z: number
  width: number
  depth: number
  height: number
  rotation: number
}

export const RESIDENTIAL_BANDS: Rect[] = [
  { x: 0, z: -252.5, width: 680, depth: 135 },
  { x: 329.5, z: -9, width: 101, depth: 352 },
  { x: -329.5, z: -9, width: 101, depth: 352 },
]

const DEFAULT_SEED = 20261128
const X_STEP = 28
const Z_STEP = 26
const MAX_FOOTPRINT = 14
const MAX_JITTER = 2

function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function positions(from: number, to: number, step: number): number[] {
  const result: number[] = []
  for (let value = from; value <= to; value += step) {
    result.push(value)
  }
  return result
}

function buildBandHouses(band: Rect, random: () => number): House[] {
  const minX = band.x - band.width / 2
  const maxX = band.x + band.width / 2
  const minZ = band.z - band.depth / 2
  const maxZ = band.z + band.depth / 2
  const xs = positions(minX + MAX_FOOTPRINT / 2, maxX - MAX_FOOTPRINT / 2, X_STEP)
  const zs = positions(minZ + MAX_FOOTPRINT / 2, maxZ - MAX_FOOTPRINT / 2, Z_STEP)

  const houses: House[] = []
  for (const z of zs) {
    for (const x of xs) {
      const width = 10 + random() * 4
      const depth = 8 + random() * 4
      const height = 5 + random() * 4
      const rotation = random() < 0.5 ? 0 : Math.PI / 2
      // Clamp with the larger dimension so both the declared and rotated
      // footprints stay inside the band.
      const half = MAX_FOOTPRINT / 2
      houses.push({
        x: clamp(x + (random() * 2 - 1) * MAX_JITTER, minX + half, maxX - half),
        z: clamp(z + (random() * 2 - 1) * MAX_JITTER, minZ + half, maxZ - half),
        width,
        depth,
        height,
        rotation,
      })
    }
  }
  return houses
}

export function buildHouses(seed: number = DEFAULT_SEED): House[] {
  const random = mulberry32(seed)
  return RESIDENTIAL_BANDS.flatMap((band) => buildBandHouses(band, random))
}
