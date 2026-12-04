import { useEffect, useRef, useState } from 'react'
import {
  PANEL_BY_ID,
  PANEL_PAGES,
  type PanelId,
  type PanelPage,
} from './panelContent'

function PanelIcon({ id }: { id: PanelId }) {
  if (id === 'conversation') {
    return (
      <svg
        className="h-5 w-5"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
        aria-hidden="true"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth="2"
          d="M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 0 1-4.255-.949L3 20l1.395-3.72A7.94 7.94 0 0 1 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
        />
      </svg>
    )
  }

  return (
    <svg
      className="h-5 w-5"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"
      />
    </svg>
  )
}

function CloseIcon() {
  return (
    <svg
      className="h-4 w-4"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
        d="M6 18 18 6M6 6l12 12"
      />
    </svg>
  )
}

function PanelBody({ page }: { page: PanelPage }) {
  if (page.kind === 'bullets') {
    return (
      <ul className="list-disc space-y-2.5 pl-4 text-sm leading-relaxed text-[#f2f3f7]/90 marker:text-[#f0c070]">
        {page.items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )
  }

  return (
    <div className="space-y-4 text-sm leading-relaxed text-[#f2f3f7]/90">
      {page.turns.map((turn, index) => (
        <p key={`${turn.speaker}-${index}`}>
          <span className="font-semibold text-[#f0c070]">{turn.speaker}:</span> {turn.text}
        </p>
      ))}
    </div>
  )
}

export function InfoPanel() {
  const [openId, setOpenId] = useState<PanelId | null>(null)
  const railButtons = useRef<Record<PanelId, HTMLButtonElement | null>>({
    conversation: null,
    'city-facts': null,
  })
  const page = openId ? PANEL_BY_ID[openId] : null

  const focusToggle = (id: PanelId) => railButtons.current[id]?.focus()

  const close = (id: PanelId) => {
    setOpenId(null)
    focusToggle(id)
  }

  const toggle = (id: PanelId) =>
    setOpenId((current) => (current === id ? null : id))

  useEffect(() => {
    if (!openId) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpenId(null)
      focusToggle(openId)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [openId])

  return (
    <>
      <div
        data-testid="panel-rail"
        role="group"
        aria-label="City information"
        className="fixed left-4 top-1/2 z-40 flex -translate-y-1/2 flex-col gap-2 rounded-full border border-[#6d6a78] bg-[#30354e]/90 p-1.5 shadow-xl reduce-blur"
      >
        {PANEL_PAGES.map((item) => {
          const isOpen = openId === item.id
          return (
            <button
              key={item.id}
              type="button"
              data-testid={`panel-toggle-${item.id}`}
              aria-label={item.label}
              aria-expanded={isOpen}
              ref={(node) => {
                railButtons.current[item.id] = node
              }}
              onClick={() => toggle(item.id)}
              className={`flex h-11 w-11 items-center justify-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#f0c070]/70 ${
                isOpen
                  ? 'bg-[#f0c070] text-[#30354e]'
                  : 'text-[#b8becb] hover:bg-white/10 hover:text-[#f2f3f7]'
              }`}
            >
              <PanelIcon id={item.id} />
            </button>
          )
        })}
      </div>

      {page && (
        <aside
          data-testid="info-panel"
          aria-label={page.title}
          className="panel-in fixed left-20 top-1/2 z-40 flex h-[70dvh] max-h-[40rem] w-96 -translate-y-1/2 flex-col overflow-hidden rounded-xl border border-[#6d6a78] bg-[#30354e]/95 shadow-2xl reduce-blur"
        >
          <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#6d6a78]/60 px-5 py-3.5">
            <h2 className="text-sm font-semibold tracking-wide text-[#f2f3f7]">
              {page.title}
            </h2>
            <button
              type="button"
              data-testid="panel-close"
              aria-label="Close panel"
              onClick={() => close(page.id)}
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#b8becb] transition-colors hover:bg-white/10 hover:text-[#f2f3f7] focus:outline-none focus:ring-2 focus:ring-[#f0c070]/70"
            >
              <CloseIcon />
            </button>
          </header>
          <div
            data-testid="panel-body"
            className="min-h-0 flex-1 overflow-y-auto px-5 py-4"
          >
            <PanelBody page={page} />
          </div>
        </aside>
      )}
    </>
  )
}
