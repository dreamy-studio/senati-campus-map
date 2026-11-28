import { useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import {
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  EdgesGeometry,
  Vector3,
} from 'three'
import { buildCity } from '../city/layout'
import { LANDMARK_TYPES, PALETTE } from '../city/palette'
import type { Landmark } from '../city/types'
import { useAppStore } from '../store'
import { LANDMARK_VISUALS } from './landmarkVisuals'
import { pickLandmark } from './pick'
import { facadeTexture } from './textures'

const city = buildCity()

const ROOF_THICKNESS = 0.6
const SIGN_DEPTH = 0.25
const PARK_OUTLINE_Y = 0.05
const RING_Y = 0.2

interface HoverHandlers {
  onPointerOver: (event: ThreeEvent<PointerEvent>) => void
  onPointerMove: (event: ThreeEvent<PointerEvent>) => void
  onPointerOut: (event: ThreeEvent<PointerEvent>) => void
}

/** Handlers for one landmark; store writes happen only when the id changes. */
function useHoverHandlers(): (id: string) => HoverHandlers {
  const setHovered = useAppStore((state) => state.setHovered)

  return useMemo(() => {
    const update = (id: string | null) => {
      if (useAppStore.getState().hoveredId !== id) setHovered(id)
    }

    return (id: string): HoverHandlers => ({
      onPointerOver(event) {
        event.stopPropagation()
        update(id)
      },
      onPointerMove(event) {
        event.stopPropagation()
        update(pickLandmark(event.intersections) ?? id)
      },
      onPointerOut() {
        if (useAppStore.getState().hoveredId === id) update(null)
      },
    })
  }, [setHovered])
}

function HoverRing({
  landmark,
  handlers,
}: {
  landmark: Landmark
  handlers: HoverHandlers
}) {
  const { x, z, width, depth } = landmark.footprint
  const inner = Math.max(width, depth) / 2 + 2

  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[x, RING_Y, z]}
      userData={{ landmarkId: landmark.id }}
      {...handlers}
    >
      <ringGeometry args={[inner, inner + 1.2, 64]} />
      <meshBasicMaterial
        color={LANDMARK_TYPES[landmark.type].color}
        transparent
        opacity={LANDMARK_VISUALS.ringOpacity}
        side={DoubleSide}
        depthWrite={false}
      />
    </mesh>
  )
}

function MassLandmark({
  landmark,
  texture,
  hovered,
  handlers,
}: {
  landmark: Landmark
  texture: CanvasTexture
  hovered: boolean
  handlers: HoverHandlers
}) {
  const { x, z, width, depth } = landmark.footprint
  const { height, type } = landmark
  const color = LANDMARK_TYPES[type].color
  const userData = useMemo(() => ({ landmarkId: landmark.id }), [landmark.id])

  const edges = useMemo(() => {
    const box = new BoxGeometry(width, height, depth)
    const geometry = new EdgesGeometry(box)
    box.dispose()
    return geometry
  }, [width, height, depth])

  useEffect(() => () => edges.dispose(), [edges])

  return (
    <>
      <mesh
        position={[x, height / 2, z]}
        userData={userData}
        castShadow
        receiveShadow
        {...handlers}
      >
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={texture} />
      </mesh>

      <mesh
        position={[x, height + ROOF_THICKNESS / 2, z]}
        userData={userData}
        castShadow
        receiveShadow
        {...handlers}
      >
        <boxGeometry args={[width + 1, ROOF_THICKNESS, depth + 1]} />
        <meshStandardMaterial color={PALETTE.flatRoof} />
      </mesh>

      <mesh
        position={[x, height - 2.4, z + depth / 2 + SIGN_DEPTH / 2]}
        userData={userData}
        {...handlers}
      >
        <boxGeometry args={[width * 0.7, LANDMARK_VISUALS.signHeight, SIGN_DEPTH]} />
        <meshStandardMaterial color={color} />
      </mesh>

      {landmark.id === 'bus-station' && (
        <mesh
          position={[x, 4.5, z + depth / 2 + 5]}
          userData={userData}
          castShadow
          receiveShadow
          {...handlers}
        >
          <boxGeometry args={[width, 0.4, 10]} />
          <meshStandardMaterial color={PALETTE.flatRoof} />
        </mesh>
      )}

      <lineSegments
        geometry={edges}
        position={[x, height / 2, z]}
        userData={userData}
      >
        <lineBasicMaterial
          color={color}
          transparent
          opacity={
            hovered
              ? LANDMARK_VISUALS.hoverOutlineOpacity
              : LANDMARK_VISUALS.idleOutlineOpacity
          }
        />
      </lineSegments>

      {hovered && <HoverRing landmark={landmark} handlers={handlers} />}
    </>
  )
}

function ParkLandmark({
  landmark,
  hovered,
  handlers,
}: {
  landmark: Landmark
  hovered: boolean
  handlers: HoverHandlers
}) {
  const { x, z, width, depth } = landmark.footprint
  const color = LANDMARK_TYPES[landmark.type].color
  const userData = useMemo(() => ({ landmarkId: landmark.id }), [landmark.id])

  const outline = useMemo(() => {
    const halfWidth = width / 2
    const halfDepth = depth / 2
    return new BufferGeometry().setFromPoints([
      new Vector3(-halfWidth, 0, -halfDepth),
      new Vector3(halfWidth, 0, -halfDepth),
      new Vector3(halfWidth, 0, halfDepth),
      new Vector3(-halfWidth, 0, halfDepth),
    ])
  }, [width, depth])

  useEffect(() => () => outline.dispose(), [outline])

  return (
    <>
      <mesh
        rotation={[-Math.PI / 2, 0, 0]}
        position={[x, 0.02, z]}
        userData={userData}
        {...handlers}
      >
        <planeGeometry args={[width, depth]} />
        <meshBasicMaterial transparent opacity={0} side={DoubleSide} depthWrite={false} />
      </mesh>

      <lineLoop geometry={outline} position={[x, PARK_OUTLINE_Y, z]} userData={userData}>
        <lineBasicMaterial
          color={color}
          transparent
          opacity={
            hovered
              ? LANDMARK_VISUALS.hoverOutlineOpacity
              : LANDMARK_VISUALS.idleOutlineOpacity
          }
          depthTest={false}
        />
      </lineLoop>

      {hovered && <HoverRing landmark={landmark} handlers={handlers} />}
    </>
  )
}

/** All 13 landmarks: masses with facade textures, plus the park's hover footprint. */
export function Landmarks() {
  const hoveredId = useAppStore((state) => state.hoveredId)
  const gl = useThree((state) => state.gl)
  const handlersFor = useHoverHandlers()

  const textures = useMemo(() => {
    const source = facadeTexture()
    const byRepeat = new Map<string, CanvasTexture>()
    const byLandmark = new Map<string, CanvasTexture>()

    for (const landmark of city.landmarks) {
      if (landmark.height <= 0) continue
      const repeatX = landmark.footprint.width / 8
      const repeatY = landmark.height / 6
      const key = `${repeatX}:${repeatY}`
      let texture = byRepeat.get(key)
      if (!texture) {
        texture = source.clone()
        texture.repeat.set(repeatX, repeatY)
        texture.needsUpdate = true
        byRepeat.set(key, texture)
      }
      byLandmark.set(landmark.id, texture)
    }

    return { source, clones: [...byRepeat.values()], byLandmark }
  }, [])

  useEffect(() => {
    // StrictMode re-runs effects without recreating the memo; mark for re-upload.
    textures.source.needsUpdate = true
    for (const clone of textures.clones) clone.needsUpdate = true
    return () => {
      for (const clone of textures.clones) clone.dispose()
      textures.source.dispose()
    }
  }, [textures])

  useEffect(() => {
    gl.domElement.style.cursor = hoveredId ? 'pointer' : ''
    return () => {
      gl.domElement.style.cursor = ''
    }
  }, [gl, hoveredId])

  return (
    <>
      {city.landmarks.map((landmark) => {
        const handlers = handlersFor(landmark.id)
        const hovered = hoveredId === landmark.id
        if (landmark.height === 0) {
          return (
            <ParkLandmark
              key={landmark.id}
              landmark={landmark}
              hovered={hovered}
              handlers={handlers}
            />
          )
        }
        const texture = textures.byLandmark.get(landmark.id)
        if (!texture) return null
        return (
          <MassLandmark
            key={landmark.id}
            landmark={landmark}
            texture={texture}
            hovered={hovered}
            handlers={handlers}
          />
        )
      })}
    </>
  )
}
