import { MAP } from '../city/map'
import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

it('uses Latte lighting so the pastel palette reaches the screen', () => {
  expect(SCENE_LIGHTING).toEqual({
    hemisphereSky: '#eff1f5',
    hemisphereGround: '#bcc0cc',
    hemisphereIntensity: 1.47,
    sunColor: PALETTE.sun,
    sunIntensity: 0.96,
    fogNear: MAP.fadeRadius * MAP.fadeInner,
    fogFar: MAP.fadeRadius,
  })
})
