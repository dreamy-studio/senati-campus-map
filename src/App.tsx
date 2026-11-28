import { ErrorOverlay } from './ui/ErrorOverlay'
import { LoadingOverlay } from './ui/LoadingOverlay'
import { TitleChip } from './ui/TitleChip'

export default function App() {
  return (
    <div
      data-testid="app-shell"
      className="relative h-dvh overflow-hidden text-white"
    >
      <h1 className="sr-only">Carabayork — a fictional coastal town</h1>
      <TitleChip />
      <main data-testid="scene-slot" />
      <LoadingOverlay />
      <ErrorOverlay />
    </div>
  )
}
