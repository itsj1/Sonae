import { useMemo, useRef } from 'react'
import { Heart, Shuffle } from 'lucide-react'
import { useStore, tracksOf } from '../lib/store'
import { usePlayer } from '../lib/player'
import { useUI } from '../lib/ui'
import { Empty, Header } from '../components/Header'
import { TrackRow } from '../components/TrackRow'
import type { Track } from '../lib/types'

const LETTERS = '#ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')
const keyOf = (t: Track) => {
  const c = t.title.normalize('NFD').replace(/[̀-ͯ]/g, '').charAt(0).toUpperCase()
  return c >= 'A' && c <= 'Z' ? c : '#'
}

export function Favorites() {
  const favorites = useStore((s) => s.favorites)
  const all = useStore((s) => s.tracks)
  const playList = usePlayer((s) => s.playList)
  const setTab = useUI((s) => s.setTab)
  const refs = useRef<Record<string, HTMLDivElement | null>>({})

  const sorted = useMemo(
    () =>
      tracksOf(favorites.map((f) => f.id), all).sort((a, b) => {
        const ka = keyOf(a), kb = keyOf(b)
        if (ka !== kb) return ka === '#' ? -1 : kb === '#' ? 1 : ka.localeCompare(kb)
        return a.title.localeCompare(b.title, 'fr', { sensitivity: 'base' })
      }),
    [favorites, all],
  )
  const groups = useMemo(() => {
    const g: [string, Track[]][] = []
    for (const t of sorted) {
      const k = keyOf(t)
      if (g.length && g[g.length - 1][0] === k) g[g.length - 1][1].push(t)
      else g.push([k, [t]])
    }
    return g
  }, [sorted])

  let offset = 0
  return (
    <div className="screen">
      <Header title="Mes favoris" />
      {!sorted.length ? (
        <Empty icon={<Heart size={40} />} title="Aucun favori" text="Touche ♥ sur un morceau pour le retrouver ici.">
          <button className="pill" onClick={() => setTab('search')}>
            Chercher de la musique
          </button>
        </Empty>
      ) : (
        <>
          <button className="shuffle-play" onClick={() => playList(sorted, 0, { shuffle: true })}>
            <Shuffle size={24} /> Lecture aléatoire
          </button>
          <div className="list">
            {groups.map(([k, ts]) => {
              const base = offset
              offset += ts.length
              return (
                <div key={k} ref={(el) => { refs.current[k] = el }}>
                  <div className="section-letter">{k}</div>
                  {ts.map((t, i) => (
                    <TrackRow key={t.id} track={t} onPlay={() => playList(sorted, base + i, { shuffle: false })} />
                  ))}
                </div>
              )
            })}
          </div>
          {sorted.length > 12 && (
            <nav className="az">
              {LETTERS.map((l) => (
                <button
                  key={l}
                  onClick={() => {
                    const idx = LETTERS.indexOf(l)
                    const target = LETTERS.slice(idx).find((x) => refs.current[x]) ?? LETTERS.slice(0, idx).reverse().find((x) => refs.current[x])
                    if (target) refs.current[target]?.scrollIntoView({ block: 'start' })
                  }}
                >
                  {l}
                </button>
              ))}
            </nav>
          )}
        </>
      )}
    </div>
  )
}
