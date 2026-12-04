import { LANDMARK_TYPES } from '../city/palette'
import type { LandmarkType } from '../city/types'

export const LANDMARK_VISUALS = {
  idleOutlineOpacity: 1,
  hoverOutlineOpacity: 1,
  signHeight: 1.6,
  ringOpacity: 0.9,
} as const

export function outlineColor(type: LandmarkType, hovered: boolean): string {
  const entry = LANDMARK_TYPES[type]
  return hovered ? entry.color : entry.ink
}
