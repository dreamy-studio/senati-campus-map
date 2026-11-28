import { render, screen } from '@testing-library/react'
import { Labels } from '../scene/Labels'

it('keeps every landmark name in the DOM', () => {
  render(<Labels />)
  for (const name of [
    'Hospital', 'Pharmacy', 'Police Station', 'School', 'Public Library',
    'Supermarket', 'Shopping Mall', 'Cinema', 'Bus Station', 'Sports Center',
    'Restaurant', 'Bakery', 'Central Park',
  ]) {
    expect(screen.getByText(name)).toBeInTheDocument()
  }
  expect(screen.getByText('Residential Area')).toBeInTheDocument()
})
