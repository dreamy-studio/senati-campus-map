import { PALETTE } from '../city/palette'

export const SCENE_LIGHTING = {
  hemisphereSky: PALETTE.horizon,
  hemisphereGround: PALETTE.asphalt,
  hemisphereIntensity: 0.8,
  sunColor: PALETTE.sun,
  sunIntensity: 1.1,
  fogNear: 700,
  fogFar: 1800,
} as const
