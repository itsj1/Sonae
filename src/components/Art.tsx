import type { Track } from '../lib/types'

/** Pochette carrée : recadre les vignettes YouTube (bandes noires 4:3) */
export function Art({ track, size, radius = 6 }: { track?: Track; size: number | string; radius?: number }) {
  return (
    <div className="art" style={{ width: size, aspectRatio: '1', borderRadius: radius }}>
      {track?.thumb ? <img src={track.thumb} alt="" loading="lazy" draggable={false} /> : <div className="art-empty">♪</div>}
    </div>
  )
}

/** Mosaïque 2×2 pour les playlists */
export function Mosaic({ tracks, size, radius = 6 }: { tracks: Track[]; size: number | string; radius?: number }) {
  if (tracks.length < 4) return <Art track={tracks[0]} size={size} radius={radius} />
  return (
    <div className="mosaic" style={{ width: size, aspectRatio: '1', borderRadius: radius }}>
      {tracks.slice(0, 4).map((t, i) => (
        <div key={i} className="art">
          <img src={t.thumb} alt="" loading="lazy" draggable={false} />
        </div>
      ))}
    </div>
  )
}
