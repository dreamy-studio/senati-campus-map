import { PALETTE } from '../city/palette'

export function Lights() {
  return (
    <>
      <hemisphereLight args={[PALETTE.horizon, PALETTE.sand, 0.6]} />
      <directionalLight
        color={PALETTE.sun}
        intensity={1.6}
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
      <fog attach="fog" args={[PALETTE.fog, 700, 1800]} />
    </>
  )
}
