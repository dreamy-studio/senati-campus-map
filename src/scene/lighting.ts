import { PALETTE } from '../city/palette'

export const SCENE_LIGHTING = {
  hemisphereSky: PALETTE.horizon,
  hemisphereGround: PALETTE.asphalt,
  hemisphereIntensity: 1,
  sunColor: PALETTE.sun,
  sunIntensity: 0.55,
  fogNear: 1200,
  fogFar: 3000,
} as const
