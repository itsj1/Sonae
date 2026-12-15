import { MoreHorizontal } from 'lucide-react'
import type { Track } from '../lib/types'
import { usePlayer } from '../lib/player'
import { useUI, type TrackContext } from '../lib/ui'
import { Art } from './Art'

export function Equalizer() {
  return (
    <span className="eq" aria-label="En cours">
      <i />
      <i />
      <i />
    </span>
  )
}

export function TrackRow({
  track,
  onPlay,
  ctx,
  right,
}: {
  track: Track
  onPlay: () => void
  ctx?: TrackContext
  right?: React.ReactNode
}) {
  const isCurrent = usePlayer((s) => s.queue[s.order[s.pos]]?.id === track.id)
  const playing = usePlayer((s) => s.status === 'playing')
  const openTrack = useUI((s) => s.openTrack)
  return (
    <div className={'row' + (isCurrent ? ' current' : '')}>
      <button className="row-main" onClick={onPlay}>
        <div className="row-art">
          <Art track={track} size={64} />
          {isCurrent && playing && (
            <div className="row-art-overlay">
              <Equalizer />
            </div>
          )}
        </div>
        <div className="row-text">
          <div className="row-title">{track.title}</div>
          <div className="row-sub">{track.artist}</div>
        </div>
      </button>
      {right ?? (
        <button className="icon-btn" aria-label="Options" onClick={() => openTrack(track, ctx)}>
          <MoreHorizontal size={22} />
        </button>
      )}
    </div>
  )
}
