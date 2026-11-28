import { declutter } from './labelLayout'

const base = { x: 0, y: 0, width: 100, height: 20 }
const rects = [
  { id: 'a', ...base, priority: 0 },
  { id: 'b', ...base, priority: 1 },
  { id: 'c', ...base, priority: 2 },
  { id: 'd', ...base, priority: 3 },
]

it('keeps priority, nudges up by 24px twice, then hides', () => {
  const placed = declutter(rects)
  expect(placed.map((p) => p.id)).toEqual(['a', 'b', 'c', 'd'])
  expect(placed[0]).toMatchObject({ offsetY: 0, visible: true })
  expect(placed[1]).toMatchObject({ offsetY: -24, visible: true })
  expect(placed[2]).toMatchObject({ offsetY: -48, visible: true })
  expect(placed[3]).toMatchObject({ offsetY: 0, visible: false })
})

it('returns every input, even hidden ones', () => {
  expect(declutter(rects)).toHaveLength(rects.length)
})

it('leaves already separated labels untouched', () => {
  const placed = declutter([
    { id: 'a', ...base, priority: 0 },
    { id: 'b', ...base, y: 100, priority: 1 },
  ])
  expect(placed[1]).toMatchObject({ offsetY: 0, visible: true })
})
