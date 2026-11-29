import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

it('uses neutral lighting so KL Dusk albedo reaches the screen', () => {
  expect(SCENE_LIGHTING).toEqual({
    hemisphereSky: '#f4f4f8',
    hemisphereGround: '#b9bdcb',
    hemisphereIntensity: 1.47,
    sunColor: PALETTE.sun,
    sunIntensity: 0.96,
    fogNear: 1200,
    fogFar: 3000,
  })
})
