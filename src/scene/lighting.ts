import { MAP } from '../city/map'
import { PALETTE } from '../city/palette'

export const SCENE_LIGHTING = {
  hemisphereSky: '#eff1f5',
  hemisphereGround: '#bcc0cc',
  hemisphereIntensity: 1.47,
  sunColor: PALETTE.sun,
  sunIntensity: 0.96,
  fogNear: MAP.fadeRadius * MAP.fadeInner,
  fogFar: MAP.fadeRadius,
} as const
