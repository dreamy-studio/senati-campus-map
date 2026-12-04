import { MAP } from '../city/map'
import type { Vec3 } from '../city/types'

/** World-unit span from Central Park to the fade's outer edge. */
export const FADE_WORLD_RADIUS = MAP.fadeRadius
/** Fraction of the radius that stays fully opaque. */
export const FADE_INNER = MAP.fadeInner
/** World-unit span from Central Park where labels finish fading out. */
export const LABEL_FADE_RADIUS = MAP.fadeRadius * 1.5

/** Opacity multiplier for a label at `distance` from the fade centre. */
export function fadeFactor(distance: number, radius: number): number {
  if (!Number.isFinite(distance) || !Number.isFinite(radius) || radius <= 0) return 0
  if (distance <= radius * FADE_INNER) return 1
  if (distance >= radius) return 0
  return 1 - (distance / radius - FADE_INNER) / (1 - FADE_INNER)
}

/** Opacity multiplier for a label at `position` in world space. */
export function labelFadeFactor(position: Vec3): number {
  const distance = Math.hypot(position[0] - MAP.park.x, position[2] - MAP.park.z)
  return fadeFactor(distance, LABEL_FADE_RADIUS)
}
