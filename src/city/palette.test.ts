import { LANDMARK_TYPES, PALETTE } from './palette'

it('uses the KL Dusk night palette', () => {
  expect(PALETTE).toMatchObject({
    skyTop: '#4a4656',
    horizon: '#30354e',
    fog: '#30354e',
    sun: '#f4f4f8',
    asphalt: '#4c4654',
    casing: '#22263a',
    sidewalk: '#585c5f',
    kerb: '#8d938f',
    roadMarking: '#c8ccc8',
    wall: '#585c5f',
    wallShade: '#3f4053',
    glass: '#3d5052',
    flatRoof: '#8d938f',
    residentialRoof: '#6f6a78',
    grass: '#30354e',
    parkLawn: '#3d5052',
    sand: '#6c6255',
    waterShallow: '#39556b',
    waterDeep: '#243b52',
    foam: '#6f9bb1',
  })
})

it('does not expose the old terracotta token', () => {
  expect(PALETTE).not.toHaveProperty('terracotta')
})

it('keeps the documented community accent available', () => {
  expect(PALETTE.community).toBe('#8fa6c4')
})

it('maps exactly nine landmark types to KL Dusk accents', () => {
  expect(Object.keys(LANDMARK_TYPES)).toHaveLength(9)
  expect(LANDMARK_TYPES).toMatchObject({
    education: { color: '#5a8dd6' },
    health: { color: '#e2554a' },
    safety: { color: '#9070e0' },
    shopping: { color: '#f0c070' },
    food: { color: '#e69a58' },
    leisure: { color: '#d76ea8' },
    transport: { color: '#49c2b2' },
    sport: { color: '#90d080' },
    park: { color: '#74c28a' },
  })
})
