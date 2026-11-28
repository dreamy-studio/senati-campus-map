import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

it('uses soft, palette-derived lighting for the larger flat map', () => {
  expect(SCENE_LIGHTING).toEqual({
    hemisphereSky: PALETTE.horizon,
    hemisphereGround: PALETTE.asphalt,
    hemisphereIntensity: 1,
    sunColor: PALETTE.sun,
    sunIntensity: 0.55,
    fogNear: 1200,
    fogFar: 3000,
  })
})
