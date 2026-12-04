import { PALETTE } from '../city/palette'
import { PROP_TONES } from './propTones'

it('keeps props off the sidewalk and grass tones', () => {
  expect(PROP_TONES).toEqual({
    palmTrunk: PALETTE.residentialRoof,
    frond: PALETTE.parkLawn,
    treeTrunk: PALETTE.residentialRoof,
    treeCanopy: PALETTE.parkLawn,
    jacarandaTrunk: PALETTE.residentialRoof,
    jacarandaCanopy: PALETTE.education,
    lampPole: PALETTE.kerb,
    lampHead: PALETTE.sun,
    bench: PALETTE.kerb,
  })
  expect(PROP_TONES.lampPole).not.toBe(PALETTE.sidewalk)
  expect(PROP_TONES.frond).not.toBe(PALETTE.grass)
})
