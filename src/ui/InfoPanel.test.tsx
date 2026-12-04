import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { InfoPanel } from './InfoPanel'

const conversationButton = () => screen.getByRole('button', { name: /^conversation$/i })
const factsButton = () => screen.getByRole('button', { name: /^city facts$/i })

it('shows both toggles and no panel at rest', () => {
  render(<InfoPanel />)

  expect(conversationButton()).toHaveAttribute('aria-expanded', 'false')
  expect(factsButton()).toHaveAttribute('aria-expanded', 'false')
  expect(screen.queryByTestId('info-panel')).not.toBeInTheDocument()
})

it('opens the conversation panel from its toggle', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)
  await user.click(conversationButton())

  const panel = screen.getByTestId('info-panel')
  expect(
    within(panel).getByRole('heading', { name: /a conversation about carabayork/i }),
  ).toBeInTheDocument()
  expect(within(panel).getAllByText('Alonso:')).toHaveLength(2)
  expect(within(panel).getByText(/Hello! Welcome to our city/)).toBeInTheDocument()
  expect(panel.querySelectorAll('p')).toHaveLength(6)
  expect(conversationButton()).toHaveAttribute('aria-expanded', 'true')
})

it('opens the city facts panel with eight bullet items', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)
  await user.click(factsButton())

  const panel = screen.getByTestId('info-panel')
  expect(
    within(panel).getByRole('heading', { name: /carabayork at a glance/i }),
  ).toBeInTheDocument()

  const items = within(panel).getAllByRole('listitem')
  expect(items).toHaveLength(8)
  expect(items[0]).toHaveTextContent('My city is modern, green and safe.')
  expect(factsButton()).toHaveAttribute('aria-expanded', 'true')
})

it('swaps panels when the other toggle is pressed', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)
  await user.click(conversationButton())
  await user.click(factsButton())

  expect(screen.queryByText(/Hello! Welcome to our city/)).not.toBeInTheDocument()
  expect(within(screen.getByTestId('info-panel')).getAllByRole('listitem')).toHaveLength(8)
  expect(conversationButton()).toHaveAttribute('aria-expanded', 'false')
  expect(factsButton()).toHaveAttribute('aria-expanded', 'true')
})

it('closes the panel when its own toggle is pressed again', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)
  await user.click(conversationButton())
  await user.click(conversationButton())

  expect(screen.queryByTestId('info-panel')).not.toBeInTheDocument()
  expect(conversationButton()).toHaveAttribute('aria-expanded', 'false')
})

it('closes the panel with its close button', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)
  await user.click(conversationButton())
  await user.click(screen.getByRole('button', { name: /close panel/i }))

  expect(screen.queryByTestId('info-panel')).not.toBeInTheDocument()
})

it('closes the panel on Escape and ignores Escape while closed', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)

  fireEvent.keyDown(window, { key: 'Escape' })
  expect(screen.queryByTestId('info-panel')).not.toBeInTheDocument()

  await user.click(factsButton())
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(screen.queryByTestId('info-panel')).not.toBeInTheDocument()
})

it('returns focus to the owning toggle when closed from inside', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)

  await user.click(conversationButton())
  await user.click(screen.getByRole('button', { name: /close panel/i }))
  expect(conversationButton()).toHaveFocus()

  await user.click(factsButton())
  fireEvent.keyDown(window, { key: 'Escape' })
  expect(factsButton()).toHaveFocus()
})

it('keeps the copy in a scrollable body with the enter animation', async () => {
  const user = userEvent.setup()
  render(<InfoPanel />)
  await user.click(conversationButton())

  const panel = screen.getByTestId('info-panel')
  expect(panel).toHaveClass('panel-in')
  expect(panel).toHaveAttribute('aria-label', 'A conversation about Carabayork')
  expect(screen.getByTestId('panel-body')).toHaveClass('overflow-y-auto')
})
