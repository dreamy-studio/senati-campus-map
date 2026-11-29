import { buildCity } from '../city/layout'
import { LANDMARK_TYPES } from '../city/palette'
import { useAppStore } from '../store'

const landmarks = buildCity().landmarks

export function Tooltip() {
  const hoveredId = useAppStore((state) => state.hoveredId)
  const landmark = hoveredId ? landmarks.find((item) => item.id === hoveredId) : undefined
  const type = landmark ? LANDMARK_TYPES[landmark.type] : null

  return (
    <div
      data-testid="tooltip"
      aria-live="polite"
      className="pointer-events-none fixed left-1/2 top-4 z-30 -translate-x-1/2"
    >
      {landmark && type && (
        <div className="w-fit min-w-[10rem] max-w-[24rem] rounded-lg border border-[#6d6a78] bg-[#30354e]/90 px-4 py-2.5 text-center text-[#f2f3f7] shadow-xl reduce-blur">
          <div className="text-base font-semibold leading-tight">{landmark.name}</div>
          <div className="mt-0.5 text-xs font-medium" style={{ color: type.color }}>
            {type.label}
          </div>
        </div>
      )}
    </div>
  )
}
