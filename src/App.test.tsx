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
