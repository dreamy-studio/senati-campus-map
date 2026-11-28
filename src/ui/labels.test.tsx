import { act, render, screen } from '@testing-library/react'
import { LANDMARK_TYPES } from '../city/palette'
import { Labels } from '../scene/Labels'
import { useAppStore } from '../store'

beforeEach(() => useAppStore.setState({ hoveredId: null }))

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

it('uses a muted type bar that brightens on hover', () => {
  const { rerender } = render(<Labels />)
  const hospital = screen.getByText('Hospital')
  const bar = hospital.querySelector('span')
  expect(bar).toHaveStyle({
    backgroundColor: LANDMARK_TYPES.health.color,
    opacity: '0.45',
  })

  act(() => useAppStore.getState().setHovered('hospital'))
  rerender(<Labels />)
  expect(bar).toHaveStyle({ opacity: '1' })
  expect(hospital).toHaveClass('ring-[#6f97b5]/70')
})
