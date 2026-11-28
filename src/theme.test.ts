import { THEME } from './theme'

it('uses dark UI chrome tokens', () => {
  expect(THEME).toEqual({
    bg: '#0a0e12',
    panel: 'rgba(16, 21, 27, 0.9)',
    panelBorder: '#2a323b',
    text: '#dce4ec',
    muted: '#8d99a6',
    accent: '#6f97b5',
  })
})
