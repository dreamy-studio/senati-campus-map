import { PALETTE } from '../city/palette'
import { SCENE_LIGHTING } from './lighting'

export function Lights() {
  return (
    <>
      <hemisphereLight
        args={[
          SCENE_LIGHTING.hemisphereSky,
          SCENE_LIGHTING.hemisphereGround,
          SCENE_LIGHTING.hemisphereIntensity,
        ]}
      />
      <directionalLight
        color={SCENE_LIGHTING.sunColor}
        intensity={SCENE_LIGHTING.sunIntensity}
        position={[220, 380, 160]}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-420}
        shadow-camera-right={420}
        shadow-camera-top={420}
        shadow-camera-bottom={-420}
        shadow-camera-near={1}
        shadow-camera-far={1200}
      />
      <fog attach="fog" args={[PALETTE.fog, SCENE_LIGHTING.fogNear, SCENE_LIGHTING.fogFar]} />
    </>
  )
}
