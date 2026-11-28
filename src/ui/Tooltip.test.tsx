import { render, screen } from '@testing-library/react'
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
