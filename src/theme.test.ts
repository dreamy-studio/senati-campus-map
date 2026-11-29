import { THEME } from './theme'

it('uses KL Dusk UI chrome tokens', () => {
  expect(THEME).toEqual({
    bg: '#30354e',
    panel: 'rgba(48, 53, 78, 0.9)',
    panelBorder: '#6d6a78',
    text: '#f2f3f7',
    muted: '#b8becb',
    accent: '#f0c070',
  })
})
