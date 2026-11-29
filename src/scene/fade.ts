import { Vector3, type Matrix4 } from 'three'
import type { Vec3 } from '../city/types'
import { projectAnchor } from './projection'

export interface FadeCircle {
  x: number
  y: number
  radius: number
}

/** World-unit span from Central Park to the fade's outer edge. */
export const FADE_WORLD_RADIUS = 780
export const FADE_MIN_RADIUS = 260
export const FADE_MAX_RADIUS = 1600
/** Fraction of the radius that stays fully opaque. */
export const FADE_INNER = 0.62

function clampRadius(radius: number): number {
  return Math.min(FADE_MAX_RADIUS, Math.max(FADE_MIN_RADIUS, radius))
}

/**
 * Screen-space fade circle anchored to Central Park. The edge point may sit
 * outside the viewport; only points behind the camera force the fallback.
 */
export function fadeCircle(
  park: Vec3,
  viewProjection: Matrix4,
  width: number,
  height: number,
): FadeCircle {
  const center = projectAnchor(park, viewProjection, width, height)
  const edgeAnchor: Vec3 = [park[0] + FADE_WORLD_RADIUS, park[1], park[2]]
  const edge = projectAnchor(edgeAnchor, viewProjection, width, height)
  const ndc = new Vector3(...edgeAnchor).applyMatrix4(viewProjection)
  const usable = Number.isFinite(ndc.z)
    && ndc.z >= -1
    && ndc.z <= 1
    && Number.isFinite(edge.x)
    && Number.isFinite(edge.y)

  return {
    x: center.x,
    y: center.y,
    radius: usable
      ? clampRadius(Math.hypot(edge.x - center.x, edge.y - center.y))
      : FADE_MAX_RADIUS,
  }
}

/** Opacity multiplier for a label at `distance` from the fade centre. */
export function fadeFactor(distance: number, radius: number): number {
  if (!Number.isFinite(distance) || !Number.isFinite(radius) || radius <= 0) return 0
  if (distance <= radius * FADE_INNER) return 1
  if (distance >= radius) return 0
  return 1 - (distance / radius - FADE_INNER) / (1 - FADE_INNER)
}
