import { Vector3, type Matrix4 } from 'three'
import type { Vec3 } from '../city/types'

export interface ScreenPoint {
  x: number
  y: number
  visible: boolean
}

export function projectAnchor(
  anchor: Vec3,
  viewProjection: Matrix4,
  width: number,
  height: number,
): ScreenPoint {
  const ndc = new Vector3(anchor[0], anchor[1], anchor[2]).applyMatrix4(viewProjection)
  return {
    x: ((ndc.x + 1) / 2) * width,
    y: ((1 - ndc.y) / 2) * height,
    visible:
      ndc.z >= -1 &&
      ndc.z <= 1 &&
      Math.abs(ndc.x) <= 1 &&
      Math.abs(ndc.y) <= 1,
  }
}
