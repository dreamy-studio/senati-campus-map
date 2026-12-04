import { LANDMARK_TYPES, PALETTE } from './palette'

it('uses the Catppuccin Latte palette', () => {
  expect(PALETTE).toMatchObject({
    skyTop: '#eff1f5',
    horizon: '#dce0e8',
    fog: '#dce0e8',
    sun: '#eff1f5',
    asphalt: '#9ca0b0',
    casing: '#7c7f93',
    sidewalk: '#bcc0cc',
    kerb: '#7c7f93',
    roadMarking: '#eff1f5',
    wall: '#ccd0da',
    wallShade: '#bcc0cc',
    glass: '#a7d4df',
    flatRoof: '#acb0be',
    residentialRoof: '#b2a5d3',
    grass: '#c9dfc9',
    parkLawn: '#b2d5ae',
    sand: '#ead3b4',
    waterShallow: '#7acbed',
    waterDeep: '#73c0cf',
    foam: '#eff1f5',
  })
})

it('does not expose the old terracotta token', () => {
  expect(PALETTE).not.toHaveProperty('terracotta')
})

it('keeps the documented community accent available', () => {
  expect(PALETTE.community).toBe('#7287fd')
})

it('maps exactly nine landmark types to Latte accents and ink', () => {
  expect(Object.keys(LANDMARK_TYPES)).toHaveLength(9)
  expect(LANDMARK_TYPES).toMatchObject({
    education: { color: '#1e66f5', ink: '#3e5693' },
    health: { color: '#d20f39', ink: '#743c5b' },
    safety: { color: '#8839ef', ink: '#5e4891' },
    shopping: { color: '#df8e1d', ink: '#786252' },
    food: { color: '#fe640b', ink: '#81554d' },
    leisure: { color: '#ea76cb', ink: '#7b5b86' },
    transport: { color: '#209fb5', ink: '#3f6780' },
    sport: { color: '#179299', ink: '#3c6377' },
    park: { color: '#40a02b', ink: '#486756' },
  })
})
