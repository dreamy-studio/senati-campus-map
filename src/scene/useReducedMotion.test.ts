// src/scene/useReducedMotion.test.ts
import { renderHook } from '@testing-library/react'
import { usePrefersReducedMotion } from './useReducedMotion'

it('follows the reduced-motion media query', () => {
  const listeners: Array<() => void> = []
  window.matchMedia = vi.fn().mockReturnValue({
    matches: true,
    addEventListener: (_: string, cb: () => void) => listeners.push(cb),
    removeEventListener: vi.fn(),
  }) as never

  const { result } = renderHook(() => usePrefersReducedMotion())
  expect(result.current).toBe(true)
})
