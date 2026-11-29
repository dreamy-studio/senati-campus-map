import { useEffect, useRef } from 'react'
import { labelBridge } from './labelBridge'

/** Pointer-transparent radial overlay that dissolves the city into the dusk sky. */
export function CityFade() {
  const elementRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    let frame = 0
    const update = () => {
      const element = elementRef.current
      const fade = labelBridge.fade
      if (element && fade) {
        element.style.setProperty('--fade-x', `${fade.x}px`)
        element.style.setProperty('--fade-y', `${fade.y}px`)
        element.style.setProperty('--fade-radius', `${fade.radius}px`)
      }
      frame = requestAnimationFrame(update)
    }
    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div
      ref={elementRef}
      className="city-fade pointer-events-none absolute inset-0 z-10"
      aria-hidden="true"
    />
  )
}
