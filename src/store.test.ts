// src/store.test.ts
import { useAppStore } from './store'

it('moves from loading to ready and clears the error', () => {
  useAppStore.setState({ sceneStatus: 'loading', sceneError: 'stale' })
  useAppStore.getState().setSceneStatus('ready')
  expect(useAppStore.getState().sceneStatus).toBe('ready')
  expect(useAppStore.getState().sceneError).toBeNull()
})

it('records an error message and keeps it', () => {
  useAppStore.getState().setSceneStatus('error', 'No WebGL')
  expect(useAppStore.getState().sceneStatus).toBe('error')
  expect(useAppStore.getState().sceneError).toBe('No WebGL')
})

it('tracks one hovered landmark and clears it', () => {
  useAppStore.getState().setHovered('hospital')
  expect(useAppStore.getState().hoveredId).toBe('hospital')
  useAppStore.getState().setHovered(null)
  expect(useAppStore.getState().hoveredId).toBeNull()
})
