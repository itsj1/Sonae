export interface Track {
  /** Identifiant de la vidéo YouTube */
  id: string
  title: string
  artist: string
  thumb: string
}

export interface Playlist {
  id: string
  name: string
  trackIds: string[]
  createdAt: number
  updatedAt: number
  /** Dernière écoute, pour la section « Récentes » */
  playedAt?: number
}
