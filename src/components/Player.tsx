import { useEffect, useLayoutEffect, useRef } from 'react'
import {
  ChevronDown, Heart, ListMusic, ListPlus, MoreHorizontal, Pause, Play, Repeat, Repeat1, Shuffle, SkipBack, SkipForward, X,
} from 'lucide-react'
import { mountYouTube, usePlayer } from '../lib/player'
import { useStore } from '../lib/store'
import { useUI } from '../lib/ui'
import { Art } from './Art'
import { Sheet } from './Sheets'
import { Equalizer } from './TrackRow'

const fmt = (s: number) => {
  if (!isFinite(s) || s < 0) s = 0
  const m = Math.floor(s / 60)
  return `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`
}

/**
 * Le lecteur YouTube officiel est créé une seule fois (le déplacer dans le DOM le rechargerait).
 * Il reste en position fixe et se cale sur l'emplacement visible : grand dans « Lecture en cours »,
 * petit dans le mini-lecteur. La vidéo reste toujours visible, comme le demandent les règles YouTube.
 */
export function PlayerHost() {
  const host = useRef<HTMLDivElement>(null)
  const el = useRef<HTMLDivElement>(null)
  const expanded = usePlayer((s) => s.expanded)
  const active = usePlayer((s) => s.status !== 'idle')

  useEffect(() => {
    mountYouTube(el.current!)
  }, [])

  useLayoutEffect(() => {
    let raf = 0
    const until = performance.now() + 700
    const place = () => {
      const slot = document.querySelector<HTMLElement>(expanded ? '#slot-full' : '#slot-mini')
      const h = host.current!
      if (slot && active) {
        const r = slot.getBoundingClientRect()
        Object.assign(h.style, {
          transform: `translate(${r.left}px, ${r.top}px)`,
          width: r.width + 'px',
          height: r.height + 'px',
          borderRadius: getComputedStyle(slot).borderRadius,
          opacity: '1',
          pointerEvents: 'auto',
        })
      } else {
        Object.assign(h.style, { opacity: '0', pointerEvents: 'none' })
      }
      if (performance.now() < until) raf = requestAnimationFrame(place)
    }
    place()
    window.addEventListener('resize', place)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', place)
    }
  }, [expanded, active])

  return (
    <div ref={host} className={'yt-host' + (expanded ? ' full' : '')}>
      <div ref={el} />
    </div>
  )
}

export function MiniPlayer() {
  const p = usePlayer()
  const t = p.current()
  if (!t) return null
  const pct = p.duration ? (p.time / p.duration) * 100 : 0
  return (
    <div className="mini">
      <div className="mini-progress" style={{ width: pct + '%' }} />
      <div id="slot-mini" className="mini-video" />
      <button className="mini-text" onClick={() => p.setExpanded(true)}>
        <div className="row-title">{t.title}</div>
        <div className="row-sub">{p.status === 'tap' ? 'Touche la vidéo pour lancer' : t.artist}</div>
      </button>
      <button className="icon-btn" aria-label={p.status === 'playing' ? 'Pause' : 'Lecture'} onClick={p.toggle}>
        {p.status === 'playing' ? <Pause size={26} fill="currentColor" /> : <Play size={26} fill="currentColor" />}
      </button>
      <button className="icon-btn" aria-label="Suivant" onClick={() => p.next()}>
        <SkipForward size={24} fill="currentColor" />
      </button>
    </div>
  )
}

export function NowPlaying() {
  const p = usePlayer()
  const t = p.current()
  const fav = useStore((s) => (t ? s.favorites.some((f) => f.id === t.id) : false))
  const toggleFavorite = useStore((s) => s.toggleFavorite)
  const { openTrack, openAddTo } = useUI.getState()
  const open = p.expanded && !!t
  const sleeping = p.sleepAt || p.sleepEndOfTrack

  return (
    <div className={'np' + (open ? ' open' : '')} aria-hidden={!open}>
      {t && (
        <>
          <div className="np-bg" style={{ backgroundImage: `url(${t.thumb})` }} />
          <div className="np-inner">
            <div className="np-top">
              <button className="icon-btn" onClick={() => p.setExpanded(false)} aria-label="Réduire">
                <ChevronDown size={30} />
              </button>
              <div className="np-top-label">
                Lecture en cours
                {sleeping && <small>🌙 minuterie active</small>}
              </div>
              <button className="icon-btn" onClick={() => openTrack(t)} aria-label="Options">
                <MoreHorizontal size={26} />
              </button>
            </div>

            <div id="slot-full" className="np-video" />
            {p.status === 'tap' && <div className="np-hint">👆 Touche la vidéo une fois pour lancer la lecture (sécurité iPhone)</div>}

            <div className="np-meta">
              <div className="row-text">
                <div className="np-title">{t.title}</div>
                <div className="np-artist">{t.artist}</div>
              </div>
              <button className="icon-btn" onClick={() => openAddTo(t)} aria-label="Ajouter à une playlist">
                <ListPlus size={26} />
              </button>
              <button className={'icon-btn' + (fav ? ' accent' : '')} onClick={() => toggleFavorite(t)} aria-label="Favori">
                <Heart size={26} fill={fav ? 'currentColor' : 'none'} />
              </button>
            </div>

            <input
              className="np-seek"
              type="range"
              min={0}
              max={p.duration || 1}
              step={0.5}
              value={Math.min(p.time, p.duration || 1)}
              style={{ ['--pct' as string]: `${p.duration ? (p.time / p.duration) * 100 : 0}%` }}
              onChange={(e) => p.seek(Number(e.target.value))}
            />
            <div className="np-times">
              <span>{fmt(p.time)}</span>
              <span>-{fmt(p.duration - p.time)}</span>
            </div>

            <div className="np-controls">
              <button className={'icon-btn' + (p.shuffle ? ' accent' : '')} onClick={p.toggleShuffle} aria-label="Aléatoire">
                <Shuffle size={24} />
              </button>
              <button className="icon-btn" onClick={p.prev} aria-label="Précédent">
                <SkipBack size={36} fill="currentColor" />
              </button>
              <button className="np-play" onClick={p.toggle} aria-label={p.status === 'playing' ? 'Pause' : 'Lecture'}>
                {p.status === 'playing' ? <Pause size={34} fill="currentColor" /> : <Play size={34} fill="currentColor" />}
              </button>
              <button className="icon-btn" onClick={() => p.next()} aria-label="Suivant">
                <SkipForward size={36} fill="currentColor" />
              </button>
              <button className={'icon-btn' + (p.repeat !== 'off' ? ' accent' : '')} onClick={p.cycleRepeat} aria-label="Répéter">
                {p.repeat === 'one' ? <Repeat1 size={24} /> : <Repeat size={24} />}
              </button>
            </div>

            <button className="np-queue-btn" onClick={() => p.setQueueOpen(true)}>
              <ListMusic size={20} /> File d’attente
            </button>
          </div>
        </>
      )}
    </div>
  )
}

/** Rendu hors de « Lecture en cours » pour passer au-dessus de la vidéo */
export function QueueSheet() {
  const p = usePlayer()
  const upcoming = p.order.slice(p.pos + 1).map((qi, k) => ({ t: p.queue[qi], pos: p.pos + 1 + k }))
  const cur = p.current()
  return (
    <Sheet open={p.queueOpen} onClose={() => p.setQueueOpen(false)}>
      <div className="sheet-title-row">
        <h3 className="sheet-title">File d’attente</h3>
        <button className="icon-btn" onClick={() => p.setQueueOpen(false)} aria-label="Fermer">
          <X />
        </button>
      </div>
      <div className="sheet-scroll tall">
        {cur && (
          <div className="queue-item current">
            <Art track={cur} size={44} radius={4} />
            <span className="grow">
              {cur.title}
              <small>{cur.artist}</small>
            </span>
            <Equalizer />
          </div>
        )}
        {upcoming.length > 0 && <div className="queue-label">À suivre</div>}
        {upcoming.map(({ t, pos }) => (
          <button
            key={pos}
            className="queue-item"
            onClick={() => {
              p.jumpTo(pos)
              p.setQueueOpen(false)
            }}
          >
            <Art track={t} size={44} radius={4} />
            <span className="grow">
              {t.title}
              <small>{t.artist}</small>
            </span>
          </button>
        ))}
        {!upcoming.length && <p className="muted pad">Rien après ce titre.</p>}
      </div>
    </Sheet>
  )
}
