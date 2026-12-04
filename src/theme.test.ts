import { THEME } from './theme'

it('uses Catppuccin Latte UI chrome tokens', () => {
  expect(THEME).toEqual({
    bg: '#eff1f5',
    panel: 'rgba(239, 241, 245, 0.9)',
    panelBorder: '#acb0be',
    text: '#4c4f69',
    muted: '#5c5f77',
    accent: '#1e66f5',
  })
})
