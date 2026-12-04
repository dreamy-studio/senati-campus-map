import type { LandmarkType } from './types'

export const PALETTE = {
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
  education: '#1e66f5',
  health: '#d20f39',
  safety: '#8839ef',
  shopping: '#df8e1d',
  food: '#fe640b',
  leisure: '#ea76cb',
  transport: '#209fb5',
  sport: '#179299',
  park: '#40a02b',
  community: '#7287fd',
} as const

export const LANDMARK_TYPES: Record<
  LandmarkType,
  { label: string; color: string; ink: string }
> = {
  education: { label: 'Education', color: PALETTE.education, ink: '#3e5693' },
  health: { label: 'Health', color: PALETTE.health, ink: '#743c5b' },
  safety: { label: 'Safety', color: PALETTE.safety, ink: '#5e4891' },
  shopping: { label: 'Shopping', color: PALETTE.shopping, ink: '#786252' },
  food: { label: 'Food', color: PALETTE.food, ink: '#81554d' },
  leisure: { label: 'Leisure', color: PALETTE.leisure, ink: '#7b5b86' },
  transport: { label: 'Transport', color: PALETTE.transport, ink: '#3f6780' },
  sport: { label: 'Sport', color: PALETTE.sport, ink: '#3c6377' },
  park: { label: 'Park', color: PALETTE.park, ink: '#486756' },
}
