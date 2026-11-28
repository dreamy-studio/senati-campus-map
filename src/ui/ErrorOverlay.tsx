import type { CSSProperties } from 'react'
import { useAppStore } from '../store'
import { THEME } from '../theme'

interface ErrorOverlayProps {
  onRetry?: () => void
}

export function ErrorOverlay({ onRetry }: ErrorOverlayProps) {
  const sceneStatus = useAppStore((state) => state.sceneStatus)
  const sceneError = useAppStore((state) => state.sceneError)
  const setSceneStatus = useAppStore((state) => state.setSceneStatus)

  if (sceneStatus !== 'error') return null

  const retry = onRetry ?? (() => setSceneStatus('loading'))
  const buttonStyle = {
    backgroundColor: THEME.accent,
    color: THEME.bg,
    '--tw-ring-color': THEME.accent,
    '--tw-ring-offset-color': THEME.bg,
  } as CSSProperties

  return (
    <div
      data-testid="error-overlay"
      className="absolute inset-0 z-50 flex items-center justify-center bg-[#0a0e12]/95 p-6 reduce-blur"
      role="alert"
    >
      <div className="w-full max-w-md rounded-xl border border-[#2a323b] bg-[#10151b] p-6 text-center shadow-2xl">
        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-full bg-white/5 text-[#dce4ec]">
          <svg
            className="h-6 w-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            aria-hidden="true"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="2"
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
        </div>

        <h2 className="mb-1.5 text-lg font-semibold text-[#dce4ec]">3D view unavailable</h2>
        <p className="mb-6 text-sm text-[#8d99a6]">
          {sceneError || 'Your browser could not start the 3D view.'}
        </p>

        <button
          type="button"
          onClick={retry}
          style={buttonStyle}
          className="inline-flex items-center justify-center rounded-lg px-4 py-2 text-xs font-semibold tracking-wide shadow-md transition-[filter] hover:brightness-110 focus:outline-none focus:ring-2 focus:ring-offset-2"
        >
          Retry
        </button>
      </div>
    </div>
  )
}
