import { LANDMARK_TYPES, PALETTE } from './palette'

it('uses the dark map palette', () => {
  expect(PALETTE).toMatchObject({
    skyTop: '#0f141a',
    horizon: '#0a0e12',
    fog: '#0a0e12',
    sun: '#e8eef5',
    asphalt: '#1b2027',
    sidewalk: '#272e36',
    kerb: '#333b44',
    roadMarking: '#8d99a6',
    wall: '#87929d',
    wallShade: '#5f6a75',
    glass: '#39434d',
    flatRoof: '#9aa5af',
    residentialRoof: '#6b7480',
    grass: '#1b2a22',
    parkLawn: '#1e332a',
    sand: '#3b382f',
    waterShallow: '#19404d',
    waterDeep: '#102b35',
    foam: '#4a6a74',
  })
})

it('does not expose the old terracotta token', () => {
  expect(PALETTE).not.toHaveProperty('terracotta')
})

it('maps exactly nine landmark types to the dark accents', () => {
  expect(Object.keys(LANDMARK_TYPES)).toHaveLength(9)
  expect(LANDMARK_TYPES.education.color).toBe('#9aa7c7')
  expect(LANDMARK_TYPES.health.color).toBe('#d18f8b')
  expect(LANDMARK_TYPES.safety.color).toBe('#8f9bab')
  expect(LANDMARK_TYPES.shopping.color).toBe('#c8a66b')
  expect(LANDMARK_TYPES.food.color).toBe('#c58f6b')
  expect(LANDMARK_TYPES.leisure.color).toBe('#b989a4')
  expect(LANDMARK_TYPES.transport.color).toBe('#6eaaa7')
  expect(LANDMARK_TYPES.sport.color).toBe('#91a86f')
  expect(LANDMARK_TYPES.park.color).toBe('#6f9a7a')
  expect(PALETTE.community).toBe('#6f97b5')
})
