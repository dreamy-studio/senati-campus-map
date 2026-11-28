export interface LabelRect {
  id: string
  x: number
  y: number
  width: number
  height: number
  priority: number
}

export interface PlacedLabel extends LabelRect {
  offsetY: number
  visible: boolean
}

interface Bounds {
  left: number
  right: number
  top: number
  bottom: number
}

const NUDGE_OFFSETS = [0, -24, -48] as const
const DEFAULT_GAP = 4

function expanded(rect: LabelRect, offsetY: number, halfGap: number): Bounds {
  return {
    left: rect.x - halfGap,
    right: rect.x + rect.width + halfGap,
    top: rect.y + offsetY - halfGap,
    bottom: rect.y + offsetY + rect.height + halfGap,
  }
}

function overlaps(a: Bounds, b: Bounds): boolean {
  return a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
}

export function declutter(rects: LabelRect[], gap = DEFAULT_GAP): PlacedLabel[] {
  const halfGap = gap / 2
  const occupied: Bounds[] = []
  const placed: PlacedLabel[] = []

  for (const rect of [...rects].sort((a, b) => a.priority - b.priority)) {
    let result: PlacedLabel = { ...rect, offsetY: 0, visible: false }

    for (const offsetY of NUDGE_OFFSETS) {
      const bounds = expanded(rect, offsetY, halfGap)
      if (occupied.some((other) => overlaps(bounds, other))) continue

      result = { ...rect, offsetY, visible: true }
      occupied.push(bounds)
      break
    }

    placed.push(result)
  }

  return placed
}
