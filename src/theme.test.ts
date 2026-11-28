import { THEME } from './theme'

it('uses dark UI chrome tokens', () => {
  expect(THEME).toEqual({
    bg: '#12151b',
    panel: 'rgba(18, 21, 27, 0.9)',
    panelBorder: '#39434f',
    text: '#e8edf3',
    muted: '#93a0b0',
    accent: '#5aa9e6',
  })
})
