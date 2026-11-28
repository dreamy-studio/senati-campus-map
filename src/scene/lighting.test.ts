import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

it('uses neutral, palette-derived lighting', () => {
  expect(SCENE_LIGHTING).toEqual({
    hemisphereSky: PALETTE.horizon,
    hemisphereGround: PALETTE.asphalt,
    hemisphereIntensity: 0.8,
    sunColor: PALETTE.sun,
    sunIntensity: 1.1,
    fogNear: 700,
    fogFar: 1800,
  })
})
