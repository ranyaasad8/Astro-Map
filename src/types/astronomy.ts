export interface Star {
  id: string
  name: string | null

  ra: number
  dec: number

  magnitude: number
  absoluteMagnitude: number | null

  hip?: number | null
  hr?: number | null

  designation?: string | null

  constellation?: string | null
}

export interface Constellation {
  id: string
  name: string
  abbreviation: string

  starIds: string[]

  connections: [string, string][]

  boundarySource: string
}
