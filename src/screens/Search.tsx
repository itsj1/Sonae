import { useEffect, useState } from 'react'
import { ChevronRight, Clock, KeyRound, Play, Search as SearchIcon, X } from 'lucide-react'
import { useStore } from '../lib/store'
import { usePlayer } from '../lib/player'
import { useUI } from '../lib/ui'
import { searchMusic, trendingMusic, YouTubeError } from '../lib/youtube'
import type { Track } from '../lib/types'
import { Header } from '../components/Header'
import { Art } from '../components/Art'
import { TrackRow } from '../components/TrackRow'

export const GENRES: [string, string, string][] = [
  ['Rap français', 'rap français son officiel', '#ff6a13'],
  ['Rap US', 'hip hop rap us official audio', '#e5391f'],
  ['R&B', 'rnb official audio', '#b5179e'],
  ['Afro', 'afrobeats afro official audio', '#22a559'],
  ['Pop', 'pop hits official audio', '#2f8cff'],
  ['Variété française', 'chanson française variété officiel', '#7b5cff'],
  ['Drill', 'drill officiel audio', '#495057'],
  ['Électro / Dance', 'electro dance hits official', '#00a6c8'],
  ['Reggaeton / Latino', 'reggaeton latino official video', '#f2a900'],
  ['Rock', 'rock official audio', '#9c2f2f'],
  ['Années 2000', 'hits années 2000 clip officiel', '#d6336c'],
  ['Années 80', '80s hits official video', '#6f42c1'],
]
export const MOODS: [string, string, string][] = [
  ['Motivation', 'musique motivation sport rap', '#ff3b47'],
  ['Chill', 'chill rnb vibes official audio', '#3b82f6'],
  ['Soirée', 'son de soirée ambiance hits', '#f59e0b'],
  ['Love', 'love songs rnb official', '#ec4899'],
  ['Mélancolie', 'son triste mélancolique rap', '#64748b'],
  ['Concentration', 'lofi focus music', '#10b981'],
  ['Route / Voiture', 'son pour rouler voiture rap', '#8b5cf6'],
  ['Sport', 'workout music hits', '#ef4444'],
]

const HISTORY_KEY = 'sona-searches'
const readHistory = (): string[] => {
  try {
    return JSON.parse(localStorage.getItem(HISTORY_KEY) ?? '[]')
  } catch {
    return []
  }
}

export function SearchScreen() {
  const apiKey = useStore((s) => s.apiKey)
  const playList = usePlayer((s) => s.playList)
  const push = useUI((s) => s.push)
  const [q, setQ] = useState('')
  const [submitted, setSubmitted] = useState('')
  const [results, setResults] = useState<Track[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [trending, setTrending] = useState<Track[]>([])
  const [history, setHistory] = useState<string[]>(readHistory)

  useEffect(() => {
    if (!apiKey) return
    trendingMusic(apiKey).then(setTrending).catch(() => {})
  }, [apiKey])

  const run = async (query: string) => {
    const qq = query.trim()
    if (!qq) return
    setQ(qq)
    setSubmitted(qq)
    setLoading(true)
    setError('')
    ;(document.activeElement as HTMLElement | null)?.blur()
    const h = [qq, ...history.filter((x) => x.toLowerCase() !== qq.toLowerCase())].slice(0, 8)
    setHistory(h)
    localStorage.setItem(HISTORY_KEY, JSON.stringify(h))
    try {
      setResults(await searchMusic(qq, apiKey))
    } catch (e) {
      setError(e instanceof YouTubeError ? e.message : 'Pas de connexion internet ?')
      setResults([])
    } finally {
      setLoading(false)
    }
  }
  const clear = () => {
    setQ('')
    setSubmitted('')
    setResults([])
    setError('')
  }

  const hero = trending[0]
  return (
    <div className="screen search-screen">
      <div
        className={'search-top' + (hero && !submitted ? ' with-hero' : '')}
        style={hero ? { ['--hero' as string]: `url(${hero.thumb})` } : undefined}
      >
        <form
          className="search-bar"
          onSubmit={(e) => {
            e.preventDefault()
            run(q)
          }}
        >
          <SearchIcon size={22} />
          <input
            type="search"
            enterKeyHint="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Artistes, titres…"
            autoCorrect="off"
          />
          {q && (
            <button type="button" className="icon-btn" onClick={clear} aria-label="Effacer">
              <X size={20} />
            </button>
          )}
        </form>

        {!submitted && hero && (
          <div className="hero">
            <div className="hero-text">
              <div className="hero-kicker">{hero.artist}</div>
              <div className="hero-title">{hero.title}</div>
            </div>
            <button className="hero-play" onClick={() => playList(trending, 0, { shuffle: false })} aria-label="Lire">
              <Play size={30} fill="currentColor" />
            </button>
          </div>
        )}
      </div>

      {!apiKey && <KeyCard />}

      {submitted ? (
        <div className="list">
          {loading && <Spinner />}
          {error && <p className="error">{error}</p>}
          {!loading && !error && !results.length && <p className="muted pad">Aucun résultat pour « {submitted} ».</p>}
          {results.map((t, i) => (
            <TrackRow key={t.id} track={t} onPlay={() => playList(results, i, { shuffle: false })} />
          ))}
        </div>
      ) : (
        <>
          {history.length > 0 && (
            <div className="chips">
              {history.map((h) => (
                <button key={h} className="chip" onClick={() => run(h)}>
                  <Clock size={14} /> {h}
                </button>
              ))}
            </div>
          )}

          {trending.length > 1 && (
            <>
              <h2 className="section-title">Tendances en France</h2>
              <div className="carousel">
                {trending.slice(1, 16).map((t, i) => (
                  <button key={t.id} className="card" onClick={() => playList(trending, i + 1, { shuffle: false })}>
                    <Art track={t} size="100%" radius={8} />
                    <span className="card-title">{t.title}</span>
                    <span className="card-sub">{t.artist}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="list menu-list">
            <button className="menu-row" onClick={() => push({ name: 'genres', kind: 'genres' })}>
              Genres <ChevronRight className="muted" />
            </button>
            <button className="menu-row" onClick={() => push({ name: 'genres', kind: 'moods' })}>
              Ambiances <ChevronRight className="muted" />
            </button>
            {trending.length > 0 && (
              <button className="menu-row" onClick={() => push({ name: 'results', title: 'Top France', query: '__trending__' })}>
                Top 30 France <ChevronRight className="muted" />
              </button>
            )}
          </div>
        </>
      )}
    </div>
  )
}

function KeyCard() {
  const setTab = useUI((s) => s.setTab)
  const push = useUI((s) => s.push)
  return (
    <div className="key-card">
      <KeyRound size={28} />
      <div>
        <strong>Une dernière étape</strong>
        <p>Pour chercher de la musique, Sona a besoin de ta clé YouTube gratuite (3 minutes à créer).</p>
        <button
          className="pill"
          onClick={() => {
            setTab('more')
            setTimeout(() => push({ name: 'settings' }), 0)
          }}
        >
          Ajouter ma clé
        </button>
      </div>
    </div>
  )
}

export function Spinner() {
  return (
    <div className="spinner-wrap">
      <div className="spinner" />
    </div>
  )
}

export function Genres({ kind }: { kind: 'genres' | 'moods' }) {
  const push = useUI((s) => s.push)
  const items = kind === 'genres' ? GENRES : MOODS
  return (
    <div className="screen">
      <Header back title={kind === 'genres' ? 'Genres' : 'Ambiances'} />
      <div className="tiles">
        {items.map(([label, query, color]) => (
          <button key={label} className="tile" style={{ background: color }} onClick={() => push({ name: 'results', title: label, query })}>
            {label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Results({ title, query }: { title: string; query: string }) {
  const apiKey = useStore((s) => s.apiKey)
  const playList = usePlayer((s) => s.playList)
  const [tracks, setTracks] = useState<Track[] | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    const p = query === '__trending__' ? trendingMusic(apiKey) : searchMusic(query, apiKey)
    p.then(setTracks).catch((e) => setError(e instanceof YouTubeError ? e.message : 'Pas de connexion internet ?'))
  }, [query, apiKey])
  return (
    <div className="screen">
      <Header back title={title} />
      {tracks && tracks.length > 0 && (
        <button className="shuffle-play" onClick={() => playList(tracks, 0, { shuffle: true })}>
          Lecture aléatoire
        </button>
      )}
      <div className="list">
        {!tracks && !error && <Spinner />}
        {error && <p className="error">{error}</p>}
        {tracks?.map((t, i) => (
          <TrackRow key={t.id} track={t} onPlay={() => playList(tracks, i, { shuffle: false })} />
        ))}
      </div>
    </div>
  )
}
