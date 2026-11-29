import { useEffect, useRef } from 'react'
import { Matrix4 } from 'three'
import { LANDMARK_TYPES } from '../city/palette'
import { useAppStore } from '../store'
import { fadeFactor } from './fade'
import { LANDMARK_VISUALS } from './landmarkVisuals'
import { labelBridge } from './labelBridge'
import type { LabelRect } from './labelLayout'
import { declutter } from './labelLayout'
import { projectAnchor, type ScreenPoint } from './projection'

const LABEL_HEIGHT = 24
const CHAR_WIDTH = 7
const SIDE_PADDING = 20

function labelWidth(name: string): number {
  return Math.ceil(name.length * CHAR_WIDTH) + SIDE_PADDING
}

/** DOM labels projected from the live camera; no React state is written per frame. */
export function Labels() {
  const hoveredId = useAppStore((state) => state.hoveredId)
  const nodes = useRef(new Map<string, HTMLDivElement>())

  useEffect(() => {
    const viewProjection = new Matrix4()
    let frame = 0

    const update = () => {
      const { anchors, camera, width, height, fade } = labelBridge
      if (camera && width > 0 && height > 0) {
        camera.updateMatrixWorld()
        viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)

        const points = new Map<string, ScreenPoint>()
        const rects: LabelRect[] = []

        for (const anchor of anchors) {
          if (!nodes.current.has(anchor.id)) continue
          const point = projectAnchor(anchor.position, viewProjection, width, height)
          points.set(anchor.id, point)
          if (!point.visible) continue

          // `y` is the pill's top edge; the anchor sits at its bottom centre.
          const rectWidth = labelWidth(anchor.name)
          rects.push({
            id: anchor.id,
            x: point.x - rectWidth / 2,
            y: point.y - LABEL_HEIGHT,
            width: rectWidth,
            height: LABEL_HEIGHT,
            priority: anchor.priority,
          })
        }

        const placedById = new Map(declutter(rects).map((placed) => [placed.id, placed]))
        for (const anchor of anchors) {
          const node = nodes.current.get(anchor.id)
          const point = points.get(anchor.id)
          if (!node || !point) continue

          const placed = placedById.get(anchor.id)
          node.style.transform =
            `translate(${point.x}px, ${point.y + (placed?.offsetY ?? 0)}px) translate(-50%, -100%)`
          const attenuation = fade
            ? fadeFactor(Math.hypot(point.x - fade.x, point.y - fade.y), fade.radius)
            : 1
          node.style.opacity = point.visible && placed?.visible ? String(attenuation) : '0'
          // Decluttered labels stay readable to assistive tech via opacity alone.
          node.style.visibility = point.visible ? 'visible' : 'hidden'
        }
      }

      frame = requestAnimationFrame(update)
    }

    frame = requestAnimationFrame(update)
    return () => cancelAnimationFrame(frame)
  }, [])

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden">
      {labelBridge.anchors.map((anchor) => {
        const accent = anchor.type ? LANDMARK_TYPES[anchor.type].color : null
        const highlighted = anchor.id === hoveredId
        const base = accent
          ? 'bg-[#30354e]/90 py-1 pl-[11px] pr-2 text-[#f2f3f7]'
          : 'bg-[#3d5052]/90 px-3 py-1 text-[#f2f3f7]'

        return (
          <div
            key={anchor.id}
            ref={(element) => {
              if (element) nodes.current.set(anchor.id, element)
              else nodes.current.delete(anchor.id)
            }}
            data-label-id={anchor.id}
            className={`absolute left-0 top-0 whitespace-nowrap rounded-md text-[12px] font-semibold leading-4 shadow-md ${base} ${
              highlighted ? 'ring-2 ring-[#f0c070]/70' : ''
            }`}
            style={{ opacity: 0 }}
          >
            {accent && (
              <span
                className="absolute inset-y-0 left-0 w-[3px] rounded-l-md"
                style={{
                  backgroundColor: accent,
                  opacity: highlighted
                    ? LANDMARK_VISUALS.hoverOutlineOpacity
                    : 0.45,
                }}
              />
            )}
            {anchor.name}
          </div>
        )
      })}
    </div>
  )
}
