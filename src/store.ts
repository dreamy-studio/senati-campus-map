import { create } from 'zustand'

export type SceneStatus = 'loading' | 'ready' | 'error'

interface AppState {
  sceneStatus: SceneStatus
  sceneError: string | null
  hoveredId: string | null
  setSceneStatus: (status: SceneStatus, error?: string | null) => void
  setHovered: (id: string | null) => void
}

export const useAppStore = create<AppState>((set) => ({
  sceneStatus: 'loading',
  sceneError: null,
  hoveredId: null,

  setSceneStatus: (sceneStatus, sceneError = null) =>
    set({
      sceneStatus,
      sceneError: sceneStatus === 'error' ? (sceneError || '3D view unavailable') : null,
    }),

  setHovered: (hoveredId) => set({ hoveredId }),
}))
