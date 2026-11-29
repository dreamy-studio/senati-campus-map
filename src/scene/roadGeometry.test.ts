import { buildCity, GRID } from '../city/layout'
import type { Road } from '../city/types'
import {
  buildRoadLayers,
  crossingPoints,
  dashMesh,
  mergeMeshes,
  type MeshData,
} from './roadGeometry'

const city = buildCity()
const roads = city.roads
const layers = buildRoadLayers(roads)

const arterialVertical: Road = {
  id: 'test-v',
  points: [[0, -100], [0, 100]],
  width: 18,
  kind: 'arterial',
}
const arterialHorizontal: Road = {
  id: 'test-h',
  points: [[-100, 0], [100, 0]],
  width: 18,
  kind: 'arterial',
}
const localVertical: Road = { ...arterialVertical, id: 'test-local-v', kind: 'local' }
const localHorizontal: Road = { ...arterialHorizontal, id: 'test-local-h', kind: 'local' }

function emptyMesh(): MeshData {
  return { positions: [], indices: [] }
}

it('builds four indexed geometry layers for the curved roads', () => {
  for (const [name, mesh] of Object.entries(layers)) {
    expect(mesh.positions.length, name).toBeGreaterThan(0)
    expect(mesh.positions.length % 3).toBe(0)
    expect(mesh.indices.length % 3).toBe(0)
    expect(mesh.positions.every(Number.isFinite)).toBe(true)
  }
})

it('places each layer at its own height', () => {
  const expected: Record<keyof typeof layers, number> = {
    casing: 0.005,
    surface: 0.02,
    dashes: 0.04,
    ticks: 0.04,
  }
  for (const [name, mesh] of Object.entries(layers)) {
    for (let i = 1; i < mesh.positions.length; i += 3) {
      expect(mesh.positions[i]).toBeCloseTo(expected[name as keyof typeof layers], 6)
    }
  }
})

it('emits two vertices per road point in the casing and surface', () => {
  const expectedVertices = roads.reduce((sum, road) => sum + road.points.length * 2, 0) * 3
  expect(layers.casing.positions).toHaveLength(expectedVertices)
  expect(layers.surface.positions).toHaveLength(expectedVertices)
})

it('draws centre dashes only on arterials', () => {
  expect(dashMesh([arterialVertical], 'arterial', 0.04).positions.length).toBeGreaterThan(0)
  expect(dashMesh([localVertical], 'local', 0.04).positions).toEqual([])
})

it('finds only clean arterial crossings', () => {
  expect(crossingPoints([arterialVertical, arterialHorizontal])).toHaveLength(1)
  expect(crossingPoints([arterialVertical, { ...arterialHorizontal, points: [[10, -100], [10, 100]] }])).toEqual([])
  expect(crossingPoints([arterialVertical, localHorizontal])).toEqual([])
  expect(crossingPoints([arterialVertical, { ...arterialHorizontal, points: [[-100, 10], [100, 12]] }]).length)
    .toBeGreaterThan(0)
})

it('emits zebra bars only where two arterials cross near perpendicular', () => {
  expect(buildRoadLayers([arterialVertical, arterialHorizontal]).ticks.positions.length).toBeGreaterThan(0)
  expect(buildRoadLayers([arterialVertical, { ...arterialHorizontal, points: [[10, -100], [10, 100]] }]).ticks.positions)
    .toEqual([])
})

it('offsets merged indices so separate meshes stay independent', () => {
  const a: MeshData = { positions: [0, 0, 0, 1, 0, 0, 0, 0, 1], indices: [0, 1, 2] }
  const b: MeshData = { positions: [2, 0, 0, 3, 0, 0, 2, 0, 1], indices: [0, 1, 2] }
  expect(mergeMeshes([a, emptyMesh(), b])).toEqual({
    positions: [0, 0, 0, 1, 0, 0, 0, 0, 1, 2, 0, 0, 3, 0, 0, 2, 0, 1],
    indices: [0, 1, 2, 3, 4, 5],
  })
})

it('keeps every ribbon vertex clear of the blocks', () => {
  const anchored = new Set([
    ...city.landmarks.map((landmark) => `${landmark.block.col},${landmark.block.row}`),
    '2,1',
    '4,2',
  ])
  const violations: string[] = []
  for (const name of ['casing', 'surface'] as const) {
    const mesh = layers[name]
    for (let i = 0; i < mesh.positions.length; i += 3) {
      const [x, , z] = mesh.positions.slice(i, i + 3)
      for (const { col, row, rect } of city.blocks) {
        const outer = col === GRID.minCol || col === GRID.maxCol
          || row === GRID.minRow || row === GRID.maxRow
        const clearance = anchored.has(`${col},${row}`) || outer ? 0 : 1
        const overlapsX = Math.abs(x - rect.x) < rect.width / 2 + clearance
        const overlapsZ = Math.abs(z - rect.z) < rect.depth / 2 + clearance
        if (overlapsX && overlapsZ) {
          violations.push(`${name} at (${x.toFixed(2)}, ${z.toFixed(2)}) vs (${col}, ${row})`)
        }
      }
    }
  }
  expect(violations.slice(0, 5)).toEqual([])
})
