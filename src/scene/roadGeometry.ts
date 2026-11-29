import type { Road, Vec2 } from '../city/types'

export interface MeshData {
  positions: number[]
  indices: number[]
}

export interface RoadLayers {
  casing: MeshData
  surface: MeshData
  dashes: MeshData
  ticks: MeshData
}

const LOCAL_SURFACE_WIDTH = 14
const ARTERIAL_MARK = { pitch: 9, length: 4.5, width: 0.45 }
const LOCAL_MARK = { pitch: 14, length: 2, width: 0.35 }
const CROSSING_OFFSETS = [-5.25, -1.75, 1.75, 5.25]
const BAR_THICKNESS = 0.8
const BAR_LENGTH_RATIO = 0.8
const PERPENDICULAR_TOLERANCE = Math.sin((20 * Math.PI) / 180)

function emptyMesh(): MeshData {
  return { positions: [], indices: [] }
}

function addQuad(mesh: MeshData, a: Vec2, b: Vec2, c: Vec2, d: Vec2, y: number): void {
  const start = mesh.positions.length / 3
  for (const [x, z] of [a, b, c, d]) {
    mesh.positions.push(x, y, z)
  }
  mesh.indices.push(start, start + 1, start + 2, start, start + 2, start + 3)
}

function tangentAt(points: readonly Vec2[], index: number): Vec2 {
  const previous = points[Math.max(0, index - 1)]
  const next = points[Math.min(points.length - 1, index + 1)]
  const dx = next[0] - previous[0]
  const dz = next[1] - previous[1]
  const length = Math.hypot(dx, dz)
  return length > 0 ? [dx / length, dz / length] : [1, 0]
}

function quadAt(
  mesh: MeshData,
  center: Vec2,
  tangent: Vec2,
  alongLength: number,
  acrossWidth: number,
  y: number,
): void {
  const halfAlong = alongLength / 2
  const halfAcross = acrossWidth / 2
  const px = -tangent[1] * halfAcross
  const pz = tangent[0] * halfAcross
  const tx = tangent[0] * halfAlong
  const tz = tangent[1] * halfAlong
  addQuad(
    mesh,
    [center[0] - tx - px, center[1] - tz - pz],
    [center[0] + tx - px, center[1] + tz - pz],
    [center[0] + tx + px, center[1] + tz + pz],
    [center[0] - tx + px, center[1] - tz + pz],
    y,
  )
}

/** A sampled road ribbon: two shared vertices per centre-line point. */
export function ribbonMesh(road: Road, width: number, y: number): MeshData {
  const mesh = emptyMesh()
  const half = width / 2

  road.points.forEach(([x, z], index) => {
    const tangent = tangentAt(road.points, index)
    const px = -tangent[1] * half
    const pz = tangent[0] * half
    mesh.positions.push(x + px, y, z + pz, x - px, y, z - pz)
  })

  for (let index = 0; index < road.points.length - 1; index += 1) {
    const a = index * 2
    const b = a + 2
    mesh.indices.push(a, b, b + 1, a, b + 1, a + 1)
  }
  return mesh
}

function segmentIntersection(
  a: Vec2,
  b: Vec2,
  c: Vec2,
  d: Vec2,
): { point: Vec2; dot: number } | null {
  const rx = b[0] - a[0]
  const rz = b[1] - a[1]
  const sx = d[0] - c[0]
  const sz = d[1] - c[1]
  const denominator = rx * sz - rz * sx
  if (Math.abs(denominator) < 1e-6) return null

  const qx = c[0] - a[0]
  const qz = c[1] - a[1]
  const t = (qx * sz - qz * sx) / denominator
  const u = (qx * rz - qz * rx) / denominator
  if (t < 0 || t > 1 || u < 0 || u > 1) return null

  const rLength = Math.hypot(rx, rz)
  const sLength = Math.hypot(sx, sz)
  if (rLength === 0 || sLength === 0) return null
  return {
    point: [a[0] + t * rx, a[1] + t * rz],
    dot: (rx * sx + rz * sz) / (rLength * sLength),
  }
}

/** Clean arterial–arterial crossings where the centre lines meet near perpendicular. */
export function crossingPoints(roads: readonly Road[]): Vec2[] {
  const arterials = roads.filter((road) => road.kind === 'arterial')
  const crossings: Vec2[] = []

  for (let i = 0; i < arterials.length; i += 1) {
    for (let j = i + 1; j < arterials.length; j += 1) {
      const a = arterials[i]
      const b = arterials[j]
      for (let m = 0; m < a.points.length - 1; m += 1) {
        for (let n = 0; n < b.points.length - 1; n += 1) {
          const hit = segmentIntersection(
            a.points[m],
            a.points[m + 1],
            b.points[n],
            b.points[n + 1],
          )
          if (!hit || Math.abs(hit.dot) > PERPENDICULAR_TOLERANCE) continue
          if (crossings.some((point) =>
            Math.hypot(point[0] - hit.point[0], point[1] - hit.point[1]) < 1)) continue
          crossings.push(hit.point)
        }
      }
    }
  }
  return crossings
}

function markMesh(
  roads: readonly Road[],
  kind: Road['kind'],
  settings: { pitch: number; length: number; width: number },
  y: number,
  crossings: readonly Vec2[],
): MeshData {
  const mesh = emptyMesh()
  for (const road of roads) {
    if (road.kind !== kind) continue
    const cumulative: number[] = [0]
    for (let index = 0; index < road.points.length - 1; index += 1) {
      const a = road.points[index]
      const b = road.points[index + 1]
      cumulative.push(cumulative[index] + Math.hypot(b[0] - a[0], b[1] - a[1]))
    }
    const total = cumulative[cumulative.length - 1]
    let segment = 0

    for (let distance = 0; distance <= total; distance += settings.pitch) {
      while (segment < cumulative.length - 2 && cumulative[segment + 1] < distance) segment += 1
      const span = cumulative[segment + 1] - cumulative[segment]
      const t = span > 0 ? (distance - cumulative[segment]) / span : 0
      const a = road.points[segment]
      const b = road.points[segment + 1]
      const center: Vec2 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]
      const skipRadius = 9 + settings.length / 2 + 1
      if (crossings.some((point) =>
        Math.hypot(point[0] - center[0], point[1] - center[1]) < skipRadius)) continue
      quadAt(mesh, center, tangentAt(road.points, segment), settings.length, settings.width, y)
    }
  }
  return mesh
}

/** Dashed centre lines; local roads use short ticks instead. */
export function dashMesh(roads: readonly Road[], kind: Road['kind'], y: number): MeshData {
  if (kind !== 'arterial') return emptyMesh()
  return markMesh(roads, 'arterial', ARTERIAL_MARK, y, crossingPoints(roads))
}

function nearestArterial(roads: readonly Road[], point: Vec2): Road | undefined {
  let closest: Road | undefined
  let best = Infinity
  for (const road of roads) {
    if (road.kind !== 'arterial') continue
    for (let index = 0; index < road.points.length - 1; index += 1) {
      const a = road.points[index]
      const b = road.points[index + 1]
      const dx = b[0] - a[0]
      const dz = b[1] - a[1]
      const lengthSquared = dx * dx + dz * dz
      if (lengthSquared === 0) continue
      const t = Math.max(0, Math.min(1,
        ((point[0] - a[0]) * dx + (point[1] - a[1]) * dz) / lengthSquared))
      const distance = Math.hypot(point[0] - a[0] - t * dx, point[1] - a[1] - t * dz)
      if (distance < best) {
        best = distance
        closest = road
      }
    }
  }
  return best <= 1 ? closest : undefined
}

function crossingBars(roads: readonly Road[], crossings: readonly Vec2[], y: number): MeshData {
  const mesh = emptyMesh()
  for (const crossing of crossings) {
    const road = nearestArterial(roads, crossing)
    if (!road) continue
    let segment = 0
    let best = Infinity
    road.points.forEach((point, index) => {
      const distance = Math.hypot(point[0] - crossing[0], point[1] - crossing[1])
      if (distance < best) {
        best = distance
        segment = index
      }
    })
    const tangent = tangentAt(road.points, segment)
    for (const offset of CROSSING_OFFSETS) {
      const center: Vec2 = [crossing[0] + tangent[0] * offset, crossing[1] + tangent[1] * offset]
      quadAt(mesh, center, tangent, BAR_THICKNESS, road.width * BAR_LENGTH_RATIO, y)
    }
  }
  return mesh
}

/** Concatenate meshes while keeping each mesh's indices local to its own vertices. */
export function mergeMeshes(meshes: readonly MeshData[]): MeshData {
  const merged = emptyMesh()
  let offset = 0
  for (const mesh of meshes) {
    merged.positions.push(...mesh.positions)
    for (const index of mesh.indices) merged.indices.push(index + offset)
    offset += mesh.positions.length / 3
  }
  return merged
}

/** Casing, surface, arterial dashes and local ticks with arterial zebra bars. */
export function buildRoadLayers(roads: readonly Road[]): RoadLayers {
  const crossings = crossingPoints(roads)
  return {
    casing: mergeMeshes(roads.map((road) => ribbonMesh(road, road.width, 0.005))),
    surface: mergeMeshes(roads.map((road) =>
      ribbonMesh(road, road.kind === 'arterial' ? road.width : LOCAL_SURFACE_WIDTH, 0.02))),
    dashes: dashMesh(roads, 'arterial', 0.04),
    ticks: mergeMeshes([
      markMesh(roads, 'local', LOCAL_MARK, 0.04, crossings),
      crossingBars(roads, crossings, 0.04),
    ]),
  }
}
