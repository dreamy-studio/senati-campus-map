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
  expect(screen.getByText('Greater Carabayork')).toBeInTheDocument()
})

it('gives the type bar full-strength colour and a blue hover ring', () => {
  const { rerender } = render(<Labels />)
  const hospital = screen.getByText('Hospital')
  const bar = hospital.querySelector('span')
  expect(bar).toHaveStyle({
    backgroundColor: LANDMARK_TYPES.health.color,
    opacity: '1',
  })

  act(() => useAppStore.getState().setHovered('hospital'))
  rerender(<Labels />)
  expect(bar).toHaveStyle({ opacity: '1' })
  expect(hospital).toHaveClass('ring-[#1e66f5]/70')
})

it('uses Latte pill backgrounds', () => {
  const { container } = render(<Labels />)
  expect(container.querySelector('[data-label-id="hospital"]')).toHaveClass('bg-[#eff1f5]/90')
  expect(container.querySelector('[data-label-id="district"]')).toHaveClass('bg-[#e6e9ef]/90')
})
