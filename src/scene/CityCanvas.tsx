import { Canvas } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import { useAppStore } from '../store'
import { CameraRig } from './CameraRig'
import { City } from './City'
import { Landmarks } from './Landmarks'
import { Lights } from './Lights'
import { webglAvailable } from './webgl'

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
      <City />
      <Landmarks />
    </Canvas>
  )
}
