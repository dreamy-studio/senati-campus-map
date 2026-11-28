// src/scene/pick.test.ts
import { pickLandmark } from './pick'

it('returns the nearest hit that carries a landmark id', () => {
  expect(
    pickLandmark([
      { object: { userData: {} } },
      { object: { userData: { landmarkId: 'hospital' } } },
      { object: { userData: { landmarkId: 'park' } } },
    ]),
  ).toBe('hospital')
})

it('returns null when nothing carries an id', () => {
  expect(pickLandmark([{ object: { userData: {} } }])).toBeNull()
  expect(pickLandmark([])).toBeNull()
})
