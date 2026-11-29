import type { Camera } from 'three'
import { buildCity } from '../city/layout'
import type { LandmarkType, Vec3 } from '../city/types'
import type { FadeCircle } from './fade'

/** A DOM label's world anchor. `type` is null for the district sign. */
export interface LabelAnchor {
  id: string
  name: string
  type: LandmarkType | null
  position: Vec3
  priority: number
}

/** Imperative channel from the render loop to the DOM label layer. */
export interface LabelBridge {
  anchors: readonly LabelAnchor[]
  camera: Camera | null
  width: number
  height: number
  fade: FadeCircle | null
}

function buildAnchors(): LabelAnchor[] {
  const city = buildCity()
  const masses = city.landmarks.filter((landmark) => landmark.height > 0)
  const ground = city.landmarks.filter((landmark) => landmark.height === 0)

  const anchors: LabelAnchor[] = [...masses, ...ground].map((landmark, priority) => ({
    id: landmark.id,
    name: landmark.name,
    type: landmark.type,
    position: landmark.labelAnchor,
    priority,
  }))

  anchors.push({
    id: 'district',
    name: city.district.text,
    type: null,
    position: city.district.anchor,
    priority: anchors.length,
  })

  return anchors
}

export const labelAnchors: readonly LabelAnchor[] = buildAnchors()

export const labelBridge: LabelBridge = {
  anchors: labelAnchors,
  camera: null,
  width: 0,
  height: 0,
  fade: null,
}
