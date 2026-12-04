/**
 * Single source of truth for the authored map extent and the derived camera
 * safe inset.
 *
 * The grid is trimmed on the east–west axis to the fade's world reach, removing
 * the wings that were never visible; the north–south rows are kept so the city
 * recedes past the top of the viewport instead of exposing a hard cut.
 */
export const MAP = {
  minCol: -5,
  maxCol: 9,
  minRow: -13,
  maxRow: 3,
  blockWidth: 90,
  blockDepth: 70,
  streetWidth: 18,
  firstBlockX: -261,
  firstBlockZ: -167,
  /** Central Park, the fade anchor. Matches `blockRect(2, 1)`. */
  park: { x: 0, z: -44 },
  /** World-unit span from the park to the fade's outer edge. */
  fadeRadius: 780,
  /** Fraction of the fade radius that stays fully opaque. */
  fadeInner: 0.62,
  /**
   * Safe camera-target inset. `x` keeps the target inside the trimmed town,
   * `zMin` holds the northern skyline just above the viewport top at the
   * default framing, and `zMax` lets the view settle on the ocean.
   */
  target: { x: 420, zMin: -340, zMax: 300 },
} as const
