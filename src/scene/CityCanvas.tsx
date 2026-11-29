import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { Matrix4 } from 'three'
import { buildCity } from '../city/layout'
import { useAppStore } from '../store'
import { CameraRig } from './CameraRig'
import { City } from './City'
import { Coast } from './Coast'
import { fadeCircle } from './fade'
import { Fabric } from './Fabric'
import { labelAnchors, labelBridge } from './labelBridge'
import { Landmarks } from './Landmarks'
import { Lights } from './Lights'
import { Props } from './Props'
import { Residential } from './Residential'
import { webglAvailable } from './webgl'

const CITY = buildCity()

/** Publishes the live camera, canvas size and fade circle to the DOM layer. */
function SceneBridge() {
  const camera = useThree((state) => state.camera)
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)
  const viewProjection = useMemo(() => new Matrix4(), [])

  useFrame(() => {
    labelBridge.anchors = labelAnchors
    labelBridge.camera = camera
    labelBridge.width = width
    labelBridge.height = height

    camera.updateMatrixWorld()
    viewProjection.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
    labelBridge.fade = fadeCircle(
      [CITY.park.x, 0, CITY.park.z],
      viewProjection,
      width,
      height,
    )
  })

  useEffect(() => () => {
    labelBridge.camera = null
    labelBridge.fade = null
  }, [])

  return null
}

export function CityCanvas() {
  const available = useMemo(() => webglAvailable(), [])
  const setSceneStatus = useAppStore((state) => state.setSceneStatus)

  useEffect(() => {
    if (!available) setSceneStatus('error', 'WebGL is unavailable in this browser.')
  }, [available, setSceneStatus])

  if (!available) return null

  return (
    <Canvas
      flat
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ fov: 45, near: 1, far: 5000, position: [0, 780, 522] }}
      onCreated={() => setSceneStatus('ready')}
    >
      <Lights />
      <CameraRig />
      <SceneBridge />
      <City />
      <Fabric />
      <Landmarks />
      <Residential />
      <Props />
      <Coast />
    </Canvas>
  )
}
