export type Vec2 = readonly [x: number, z: number]
export type Vec3 = readonly [x: number, y: number, z: number]
export type LandmarkType =
  | 'education'
  | 'health'
  | 'safety'
  | 'shopping'
  | 'food'
  | 'leisure'
  | 'transport'
  | 'sport'
  | 'park'

export interface Rect {
  x: number
  z: number
  width: number
  depth: number
}

export interface Block {
  col: number
  row: number
  rect: Rect
  rotation: number
}

export interface Road {
  id: string
  axis: 'x' | 'z'
  center: number
  width: number
  from: number
  to: number
  kind: 'arterial' | 'local'
}

export interface Landmark {
  id: string
  name: string
  type: LandmarkType
  block: { col: number; row: number }
  footprint: Rect
  height: number
  labelAnchor: Vec3
  outline: 'mass' | 'ground'
}

export interface DistrictLabel {
  text: string
  anchor: Vec3
}

export interface Coast {
  promenadeY: number
  beachY: number
  oceanY: number
  waterlineZ: number
}

export interface CityModel {
  bounds: Rect
  blocks: Block[]
  roads: Road[]
  landmarks: Landmark[]
  park: Rect
  field: Rect
  promenade: Rect
  beach: Rect
  ocean: Rect
  coast: Coast
  district: DistrictLabel
}
