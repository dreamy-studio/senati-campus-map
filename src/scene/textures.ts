import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three'
import { PALETTE } from '../city/palette'

const SIZE = 128
const CELL = SIZE / 4
const WINDOW_WIDTH = 16
const WINDOW_HEIGHT = 20
const SILL_HEIGHT = 3

/** One procedural facade tile; callers clone it to set per-building repeat. */
export function facadeTexture(): CanvasTexture {
  const canvas = document.createElement('canvas')
  canvas.width = SIZE
  canvas.height = SIZE
  const context = canvas.getContext('2d')

  if (context) {
    context.fillStyle = PALETTE.wallShade
    context.fillRect(0, 0, SIZE, SIZE)

    for (let row = 0; row < 4; row += 1) {
      for (let col = 0; col < 4; col += 1) {
        const x = col * CELL + (CELL - WINDOW_WIDTH) / 2
        const y = row * CELL + (CELL - WINDOW_HEIGHT) / 2
        context.fillStyle = PALETTE.glass
        context.fillRect(x, y, WINDOW_WIDTH, WINDOW_HEIGHT)
        // The lighter cream sill sits under each window.
        context.fillStyle = PALETTE.wall
        context.fillRect(x - 2, y + WINDOW_HEIGHT, WINDOW_WIDTH + 4, SILL_HEIGHT)
      }
    }
  }

  const texture = new CanvasTexture(canvas)
  texture.wrapS = RepeatWrapping
  texture.wrapT = RepeatWrapping
  texture.colorSpace = SRGBColorSpace
  texture.needsUpdate = true
  return texture
}
