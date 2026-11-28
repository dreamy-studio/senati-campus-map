import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { useAppStore } from '../store'
import { CameraRig } from './CameraRig'
import { City } from './City'
import { Coast } from './Coast'
import { Fabric } from './Fabric'
import { labelAnchors, labelBridge } from './labelBridge'
import { Landmarks } from './Landmarks'
import { Lights } from './Lights'
import { Props } from './Props'
import { Residential } from './Residential'
import { webglAvailable } from './webgl'

/** Publishes the live camera and canvas size to the DOM label layer. */
function SceneBridge() {
  const camera = useThree((state) => state.camera)
  const width = useThree((state) => state.size.width)
  const height = useThree((state) => state.size.height)

  useFrame(() => {
    labelBridge.anchors = labelAnchors
    labelBridge.camera = camera
    labelBridge.width = width
    labelBridge.height = height
  })

  useEffect(() => () => {
    labelBridge.camera = null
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
      shadows
      dpr={[1, 2]}
      gl={{ alpha: true, antialias: true }}
      camera={{ fov: 45, near: 1, far: 3000, position: [0, 446, 402] }}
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
