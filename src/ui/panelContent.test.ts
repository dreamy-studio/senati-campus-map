import { PANEL_BY_ID, PANEL_PAGES } from './panelContent'

it('defines the two panels in rail order', () => {
  expect(PANEL_PAGES.map((page) => page.id)).toEqual(['conversation', 'city-facts'])
  expect(PANEL_PAGES.map((page) => page.label)).toEqual(['Conversation', 'City facts'])
})

it('stores six conversation turns with the three speakers in order', () => {
  const page = PANEL_BY_ID.conversation
  expect(page.kind).toBe('conversation')
  if (page.kind !== 'conversation') throw new Error('conversation page missing')

  expect(page.turns).toHaveLength(6)
  expect(page.turns.map((turn) => turn.speaker)).toEqual([
    'Alonso',
    'Josselyn',
    'Kira',
    'Alonso',
    'Josselyn',
    'Kira',
  ])
  expect(page.turns[0].text).toContain('A beautiful place to live.')
})

it('stores the eight city facts in order', () => {
  const page = PANEL_BY_ID['city-facts']
  expect(page.kind).toBe('bullets')
  if (page.kind !== 'bullets') throw new Error('city facts page missing')

  expect(page.items).toHaveLength(8)
  expect(page.items[0]).toBe('My city is modern, green and safe.')
  expect(page.items[7]).toBe('People can relax on the beach across from the sports center.')
})
