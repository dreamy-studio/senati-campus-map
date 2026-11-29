import { LANDMARK_TYPES, PALETTE } from './palette'

it('uses the standard dark basemap palette', () => {
  expect(PALETTE).toMatchObject({
    skyTop: '#171d24',
    horizon: '#12151b',
    fog: '#12151b',
    sun: '#e8edf5',
    asphalt: '#2b3340',
    casing: '#10151b',
    sidewalk: '#202831',
    kerb: '#3b4553',
    roadMarking: '#8492a3',
    wall: '#4a5664',
    wallShade: '#39434f',
    glass: '#33404d',
    flatRoof: '#5b6674',
    residentialRoof: '#46515e',
    grass: '#18211d',
    parkLawn: '#20302a',
    sand: '#514a3d',
    waterShallow: '#193142',
    waterDeep: '#102333',
    foam: '#35536a',
  })
})

it('does not expose the old terracotta token', () => {
  expect(PALETTE).not.toHaveProperty('terracotta')
})

it('keeps the documented community accent available', () => {
  expect(PALETTE.community).toBe('#7aa7c7')
})

it('maps exactly nine landmark types to readable dark-map accents', () => {
  expect(Object.keys(LANDMARK_TYPES)).toHaveLength(9)
  expect(LANDMARK_TYPES.education.color).toBe('#5aa9e6')
  expect(LANDMARK_TYPES.health.color).toBe('#ef6f6c')
  expect(LANDMARK_TYPES.safety.color).toBe('#9b7ede')
  expect(LANDMARK_TYPES.shopping.color).toBe('#f2b134')
  expect(LANDMARK_TYPES.food.color).toBe('#f08c5b')
  expect(LANDMARK_TYPES.leisure.color).toBe('#e56b9f')
  expect(LANDMARK_TYPES.transport.color).toBe('#2ec4b6')
  expect(LANDMARK_TYPES.sport.color).toBe('#8bc34a')
  expect(LANDMARK_TYPES.park.color).toBe('#63b67d')
})
