import { render, screen } from '@testing-library/react'
import { LANDMARK_TYPES } from '../city/palette'
import { Tooltip } from './Tooltip'
import { useAppStore } from '../store'

beforeEach(() => useAppStore.setState({ hoveredId: null }))

it('shows the name above the type for the hovered landmark', () => {
  useAppStore.getState().setHovered('hospital')
  render(<Tooltip />)
  const panel = screen.getByTestId('tooltip')
  expect(panel).toHaveTextContent('Hospital')
  expect(panel).toHaveTextContent('Health')
  expect(panel).toHaveAttribute('aria-live', 'polite')
})

it('renders nothing when no landmark is hovered', () => {
  render(<Tooltip />)
  expect(screen.getByTestId('tooltip').textContent).toBe('')
})

it('shows the type in its dark accent colour', () => {
  useAppStore.getState().setHovered('hospital')
  render(<Tooltip />)
  const type = screen.getByText('Health')
  expect(type).toHaveStyle({ color: LANDMARK_TYPES.health.color })
  expect(screen.getByTestId('tooltip').firstChild).toHaveClass(
    'border-[#6d6a78]',
    'bg-[#30354e]/90',
    'text-[#f2f3f7]',
  )
})
