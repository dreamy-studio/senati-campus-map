import { useState } from 'react'
import { CityCanvas } from './scene/CityCanvas'
import { CityFade } from './scene/CityFade'
import { Labels } from './scene/Labels'
import { useAppStore } from './store'
import { ErrorOverlay } from './ui/ErrorOverlay'
import { InfoPanel } from './ui/InfoPanel'
import { LoadingOverlay } from './ui/LoadingOverlay'
import { Tooltip } from './ui/Tooltip'
import { TownSignature } from './ui/TownSignature'

export default function App() {
  const [retryKey, setRetryKey] = useState(0)
  const setSceneStatus = useAppStore((state) => state.setSceneStatus)

  return (
    <div
      data-testid="app-shell"
      className="relative h-dvh overflow-hidden text-white"
    >
      <h1 className="sr-only">Carabayork — a fictional coastal town</h1>
      <main data-testid="scene-slot" className="absolute inset-0">
        <div className="h-full w-full" role="img" aria-label="Carabayork 3D city">
          <CityCanvas key={retryKey} />
        </div>
      </main>
      <CityFade />
      <Labels />
      <Tooltip />
      <InfoPanel />
      <TownSignature />
      <LoadingOverlay />
      <ErrorOverlay
        onRetry={() => {
          setSceneStatus('loading')
          setRetryKey((key) => key + 1)
        }}
      />
    </div>
  )
}
