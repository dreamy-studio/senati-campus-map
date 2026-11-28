import { LANDMARK_VISUALS } from './landmarkVisuals'

it('keeps always-on outlines quiet and hover prominent', () => {
  expect(LANDMARK_VISUALS).toEqual({
    idleOutlineOpacity: 0.35,
    hoverOutlineOpacity: 1,
    signHeight: 0.6,
    ringOpacity: 0.9,
  })
  expect(LANDMARK_VISUALS.hoverOutlineOpacity).toBeGreaterThan(
    LANDMARK_VISUALS.idleOutlineOpacity,
  )
})
