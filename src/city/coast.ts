import { buildCity } from './layout'

const city = buildCity()

const BEACH_START_Z = city.beach.z - city.beach.depth / 2
const BEACH_END_Z = city.coast.waterlineZ
const BEACH_LENGTH = BEACH_END_Z - BEACH_START_Z

/** Ground height across the shore: flat promenade, linear sand ramp, flat seabed. */
export function shoreY(z: number): number {
  if (z <= BEACH_START_Z) return city.coast.promenadeY
  if (z >= BEACH_END_Z) return city.coast.beachY
  const progress = (z - BEACH_START_Z) / BEACH_LENGTH
  return city.coast.promenadeY + (city.coast.beachY - city.coast.promenadeY) * progress
}
