/** Small deterministic PRNG used by generated city content. */
export function mulberry32(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Stable per-block stream, salted apart from the block-jitter stream, so
 * trimming a wing never reshuffles infill in the blocks that remain.
 */
export function blockRandom(seed: number, block: { col: number; row: number }): () => number {
  return mulberry32(seed ^ 0x9e3779b9 ^ ((block.col + 16) << 8) ^ (block.row + 16))
}
