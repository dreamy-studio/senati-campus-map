// src/App.test.tsx
vi.mock('./scene/CityCanvas', () => ({ CityCanvas: () => null }))
import { render, screen } from '@testing-library/react'
import App from './App'
import { useAppStore } from './store'
import { THEME } from './theme'

beforeEach(() => {
  useAppStore.setState({ sceneStatus: 'loading', sceneError: null, hoveredId: null })
})

it('renders a full-viewport, non-scrolling shell', () => {
  render(<App />)
  expect(screen.getByTestId('app-shell')).toHaveClass('h-dvh', 'overflow-hidden')
})

it('mounts the info panel rail', () => {
  render(<App />)
  expect(screen.getByTestId('panel-rail')).toBeInTheDocument()
})

it('shows the Carabayork title', () => {
  render(<App />)
  expect(screen.getByTestId('title-chip')).toHaveTextContent('Carabayork')
})

it('names the page for assistive tech', () => {
  render(<App />)
  expect(screen.getByRole('heading', { name: /carabayork/i })).toBeInTheDocument()
})

it('shows the loading overlay while the scene loads', () => {
  render(<App />)
  expect(screen.getByTestId('loading-overlay')).toHaveAttribute('aria-hidden', 'false')
})

it('shows the error overlay with Retry when the scene fails', () => {
  useAppStore.setState({ sceneStatus: 'error', sceneError: 'No WebGL' })
  render(<App />)
  expect(screen.getByTestId('error-overlay')).toHaveTextContent('No WebGL')
  expect(screen.getByRole('button', { name: /retry/i })).toBeInTheDocument()
})

it('uses readable text on the Retry button', () => {
  useAppStore.setState({ sceneStatus: 'error', sceneError: 'No WebGL' })
  render(<App />)
  expect(screen.getByRole('button', { name: /retry/i })).toHaveStyle({
    color: THEME.bg,
    backgroundColor: THEME.accent,
  })
})

it('uses KL Dusk chrome on the title chip', () => {
  render(<App />)
  const chip = screen.getByTestId('title-chip')
  expect(chip).toHaveClass('bg-[#30354e]/90')
  expect(chip.children[0]).toHaveClass('text-[#f2f3f7]')
  expect(chip.children[1]).toHaveClass('text-[#b8becb]')
})

it('uses KL Dusk chrome on the error overlay', () => {
  useAppStore.setState({ sceneStatus: 'error', sceneError: 'No WebGL' })
  render(<App />)
  const overlay = screen.getByTestId('error-overlay')
  const panel = screen.getByText('3D view unavailable').parentElement
  expect(overlay).toHaveClass('bg-[#30354e]/95')
  expect(panel).toHaveClass('border-[#6d6a78]', 'bg-[#30354e]')
  expect(screen.getByText('3D view unavailable')).toHaveClass('text-[#f2f3f7]')
  expect(screen.getByText('No WebGL')).toHaveClass('text-[#b8becb]')
})
