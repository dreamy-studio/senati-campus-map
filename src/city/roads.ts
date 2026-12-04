import { CatmullRomCurve3, Vector3 } from 'three'
import type { Block, Rect, Road, Vec2 } from './types'

export interface RoadGrid {
  minCol: number
  maxCol: number
  minRow: number
  maxRow: number
  firstBlockX: number
  firstBlockZ: number
  pitchX: number
  pitchZ: number
  streetWidth: number
}

interface Node {
  x: number
  z: number
  clearance: number
}

const POINTS_PER_SPAN = 10
const MIN_CLEARANCE = 1

/**
 * Arterial cadence is anchored to the authored street grid rather than the
 * trimmed edge, so removing a wing never turns a street the player can still
 * see into a local road.
 */
const ARTERIAL_COL_ORIGIN = 0
const ARTERIAL_ROW_ORIGIN = 2

function blockAt(blocks: ReadonlyMap<string, Block>, col: number, row: number): Block | undefined {
  return blocks.get(`${col},${row}`)
}

function eastEdge(block: Block): number {
  return block.rect.x + block.rect.width / 2
}

function westEdge(block: Block): number {
  return block.rect.x - block.rect.width / 2
}

function southEdge(block: Block): number {
  return block.rect.z + block.rect.depth / 2
}

function northEdge(block: Block): number {
  return block.rect.z - block.rect.depth / 2
}

function verticalNode(
  blocks: ReadonlyMap<string, Block>,
  grid: RoadGrid,
  bounds: Rect,
  col: number,
  boundary: number,
): Node {
  const buffer = grid.streetWidth / 2 + MIN_CLEARANCE
  let lower = bounds.x - bounds.width / 2
  let upper = bounds.x + bounds.width / 2
  for (const row of [boundary - 1, boundary]) {
    const left = blockAt(blocks, col - 1, row)
    const right = blockAt(blocks, col, row)
    if (left) lower = Math.max(lower, eastEdge(left) + buffer)
    if (right) upper = Math.min(upper, westEdge(right) - buffer)
  }
  const overlap = lower > upper
  const width = Math.max(0, upper - lower)

  return {
    x: overlap ? (lower + upper) / 2 : lower + width / 2,
    z: grid.firstBlockZ + boundary * grid.pitchZ - grid.streetWidth / 2,
    clearance: overlap ? 0 : width / 2,
  }
}

function horizontalNode(
  blocks: ReadonlyMap<string, Block>,
  grid: RoadGrid,
  bounds: Rect,
  boundary: number,
  col: number,
): Node {
  const buffer = grid.streetWidth / 2 + MIN_CLEARANCE
  let lower = bounds.z - bounds.depth / 2
  let upper = bounds.z + bounds.depth / 2
  for (const column of [col - 1, col]) {
    const north = blockAt(blocks, column, boundary - 1)
    const south = blockAt(blocks, column, boundary)
    if (north) lower = Math.max(lower, southEdge(north) + buffer)
    if (south) upper = Math.min(upper, northEdge(south) - buffer)
  }
  const overlap = lower > upper
  const depth = Math.max(0, upper - lower)

  return {
    x: grid.firstBlockX + col * grid.pitchX - grid.streetWidth / 2,
    z: overlap ? (lower + upper) / 2 : lower + depth / 2,
    clearance: overlap ? 0 : depth / 2,
  }
}

function sample(nodes: readonly Node[], vertical: boolean): Vec2[] {
  const curve = new CatmullRomCurve3(
    nodes.map((node) => new Vector3(node.x, 0, node.z)),
    false,
    'catmullrom',
    0.5,
  )
  const spans = (nodes.length - 1) * POINTS_PER_SPAN
  return curve.getPoints(spans).map((point, index) => {
    const node = nodes[Math.min(nodes.length - 1, Math.round(index / POINTS_PER_SPAN))]
    const clearance = node.clearance
    if (vertical) {
      const x = Math.min(node.x + clearance, Math.max(node.x - clearance, point.x))
      return [x, point.z] as Vec2
    }
    const z = Math.min(node.z + clearance, Math.max(node.z - clearance, point.z))
    return [point.x, z] as Vec2
  })
}

function pinEndpoints(points: readonly Vec2[], first: Vec2, last: Vec2): Vec2[] {
  const result = [...points]
  result[0] = first
  result[result.length - 1] = last
  return result
}

function clampToBounds(points: readonly Vec2[], bounds: Rect): Vec2[] {
  const west = bounds.x - bounds.width / 2 + MIN_CLEARANCE
  const east = bounds.x + bounds.width / 2 - MIN_CLEARANCE
  const north = bounds.z - bounds.depth / 2 + MIN_CLEARANCE
  const south = bounds.z + bounds.depth / 2 - MIN_CLEARANCE
  return points.map(([x, z]) => [
    Math.min(east, Math.max(west, x)),
    Math.min(south, Math.max(north, z)),
  ] as Vec2)
}

/** Curved roads through the gaps between the jittered blocks. */
export function buildCurvedRoads(
  blocks: readonly Block[],
  grid: RoadGrid,
  bounds: Rect,
  southRoadZ: number,
): Road[] {
  const byCell = new Map(blocks.map((block) => [`${block.col},${block.row}`, block]))
  const west = bounds.x - bounds.width / 2
  const east = bounds.x + bounds.width / 2
  const north = bounds.z - bounds.depth / 2
  const south = bounds.z + bounds.depth / 2
  const roads: Road[] = []

  for (let col = grid.minCol; col <= grid.maxCol + 1; col += 1) {
    const nodes: Node[] = []
    for (let boundary = grid.minRow; boundary <= grid.maxRow + 1; boundary += 1) {
      nodes.push(verticalNode(byCell, grid, bounds, col, boundary))
    }
    nodes[0] = {
      ...nodes[0],
      x: grid.firstBlockX + col * grid.pitchX - grid.streetWidth / 2,
      z: north,
      clearance: 0,
    }
    nodes[nodes.length - 1] = {
      ...nodes[nodes.length - 1],
      x: grid.firstBlockX + col * grid.pitchX - grid.streetWidth / 2,
      z: south,
      clearance: 0,
    }
    const startX = grid.firstBlockX + col * grid.pitchX - grid.streetWidth / 2
    roads.push({
      id: `v-${col}`,
      points: pinEndpoints(
        clampToBounds(sample(nodes, true), bounds),
        [startX, north],
        [startX, south],
      ),
      width: grid.streetWidth,
      kind: (col - ARTERIAL_COL_ORIGIN) % 3 === 0 ? 'arterial' : 'local',
    })
  }

  for (let boundary = grid.minRow; boundary <= grid.maxRow + 1; boundary += 1) {
    const nodes: Node[] = []
    for (let col = grid.minCol; col <= grid.maxCol + 1; col += 1) {
      nodes.push(horizontalNode(byCell, grid, bounds, boundary, col))
    }
    nodes[0] = { ...nodes[0], x: west, z: nodes[0].z, clearance: 0 }
    nodes[nodes.length - 1] = {
      ...nodes[nodes.length - 1],
      x: east,
      z: nodes[nodes.length - 1].z,
      clearance: 0,
    }
    if (boundary === grid.maxRow + 1) {
      for (const node of nodes) {
        node.z = southRoadZ
        node.clearance = 0
      }
    }
    roads.push({
      id: `h-${boundary}`,
      points: pinEndpoints(
        clampToBounds(sample(nodes, false), bounds),
        [west, nodes[0].z],
        [east, nodes[nodes.length - 1].z],
      ),
      width: grid.streetWidth,
      kind: (boundary - ARTERIAL_ROW_ORIGIN) % 3 === 0 ? 'arterial' : 'local',
    })
  }

  return roads
}
