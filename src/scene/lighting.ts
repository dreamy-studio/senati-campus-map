import { PALETTE } from '../city/palette'

export const SCENE_LIGHTING = {
  hemisphereSky: '#f4f4f8',
  hemisphereGround: '#b9bdcb',
  hemisphereIntensity: 1,
  sunColor: PALETTE.sun,
  sunIntensity: 0.65,
  fogNear: 1200,
  fogFar: 3000,
} as const
