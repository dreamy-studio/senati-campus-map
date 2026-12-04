import { MAP } from '../city/map'
import type { Vec3 } from '../city/types'

export interface OrbitState {
  target: { x: number; y: number; z: number }
  azimuth: number
  polar: number
  distance: number
}

export const CAMERA_LIMITS = {
  polar: { min: 8, max: 60 },
  distance: { min: 300, max: 1300 },
  // Derived from the authored map so the target never leaves the safe inset.
  target: {
    x: { min: -MAP.target.x, max: MAP.target.x },
    z: { min: MAP.target.zMin, max: MAP.target.zMax },
  },
} as const

const DEG = Math.PI / 180

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value))
}

function normalizeAzimuth(degrees: number): number {
  const wrapped = degrees % 360
  return wrapped < 0 ? wrapped + 360 : wrapped
}

export function initialCamera(): OrbitState {
  return {
    target: { x: 0, y: 0, z: -180 },
    azimuth: 0,
    polar: 42,
    distance: 1050,
  }
}

export function cameraPosition(state: OrbitState): Vec3 {
  const polar = state.polar * DEG
  const azimuth = state.azimuth * DEG
  const horizontal = state.distance * Math.sin(polar)
  return [
    state.target.x + horizontal * Math.sin(azimuth),
    state.target.y + state.distance * Math.cos(polar),
    state.target.z + horizontal * Math.cos(azimuth),
  ]
}

export function rotate(state: OrbitState, dxPx: number, dyPx: number): OrbitState {
  return {
    ...state,
    azimuth: normalizeAzimuth(state.azimuth - 0.4 * dxPx),
    polar: clamp(
      state.polar + 0.5 * dyPx,
      CAMERA_LIMITS.polar.min,
      CAMERA_LIMITS.polar.max,
    ),
  }
}

export function pan(
  state: OrbitState,
  dxPx: number,
  dyPx: number,
  viewportHeight: number,
  fovDeg: number,
): OrbitState {
  const k = (2 * state.distance * Math.tan((fovDeg * DEG) / 2)) / viewportHeight
  const azimuth = state.azimuth * DEG
  const rightX = Math.cos(azimuth)
  const rightZ = -Math.sin(azimuth)
  const forwardX = -Math.sin(azimuth)
  const forwardZ = -Math.cos(azimuth)
  return {
    ...state,
    target: {
      x: clamp(
        state.target.x - dxPx * k * rightX + dyPx * k * forwardX,
        CAMERA_LIMITS.target.x.min,
        CAMERA_LIMITS.target.x.max,
      ),
      y: 0,
      z: clamp(
        state.target.z - dxPx * k * rightZ + dyPx * k * forwardZ,
        CAMERA_LIMITS.target.z.min,
        CAMERA_LIMITS.target.z.max,
      ),
    },
  }
}

export function zoom(state: OrbitState, deltaY: number): OrbitState {
  return {
    ...state,
    distance: clamp(
      state.distance * Math.exp(deltaY * 0.001),
      CAMERA_LIMITS.distance.min,
      CAMERA_LIMITS.distance.max,
    ),
  }
}
