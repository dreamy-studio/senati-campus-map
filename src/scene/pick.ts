/** The part of a raycast hit we need: hits are ordered nearest first. */
export interface LandmarkHit {
  object: { userData: Record<string, unknown> }
}

/** Returns the id of the nearest hit that belongs to a landmark, if any. */
export function pickLandmark(hits: readonly LandmarkHit[]): string | null {
  for (const hit of hits) {
    const id = hit.object.userData.landmarkId
    if (typeof id === 'string' && id.length > 0) return id
  }
  return null
}
