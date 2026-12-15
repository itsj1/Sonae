import { useMemo, useState } from 'react'
import { ArrowDownUp, ChevronRight, Download, ListMusic, Pencil, Play, Plus, Search, Shuffle, Trash2, ArrowUp, ArrowDown, Check } from 'lucide-react'
import { useStore, tracksOf } from '../lib/store'
import { usePlayer } from '../lib/player'
import { useUI } from '../lib/ui'
import { fetchPlaylist, parsePlaylistId, YouTubeError } from '../lib/youtube'
import { toast } from '../lib/toast'
import { Empty, Header } from '../components/Header'
import { Mosaic } from '../components/Art'
import { TrackRow } from '../components/TrackRow'
import { Sheet } from '../components/Sheets'

type Sort = 'recent' | 'name' | 'size'
const SORTS: Record<Sort, string> = { recent: 'Modifiées récemment', name: 'Nom (A → Z)', size: 'Nombre de titres' }

export function Playlists() {
  const playlists = useStore((s) => s.playlists)
  const all = useStore((s) => s.tracks)
  const recentlyAdded = useStore((s) => s.recentlyAdded)
  const recentlyPlayed = useStore((s) => s.recentlyPlayed)
  const { push, ask } = useUI.getState()
  const [q, setQ] = useState('')
  const [sort, setSort] = useState<Sort>('recent')
  const [sortOpen, setSortOpen] = useState(false)
  const [importing, setImporting] = useState(false)
  const apiKey = useStore((s) => s.apiKey)

  const recent = useMemo(
    () => playlists.filter((p) => p.playedAt).sort((a, b) => b.playedAt! - a.playedAt!).slice(0, 8),
    [playlists],
  )
  const mine = useMemo(() => {
    const f = playlists.filter((p) => p.name.toLowerCase().includes(q.toLowerCase()))
    if (sort === 'name') return f.sort((a, b) => a.name.localeCompare(b.name, 'fr'))
    if (sort === 'size') return f.sort((a, b) => b.trackIds.length - a.trackIds.length)
    return f.sort((a, b) => b.updatedAt - a.updatedAt)
  }, [playlists, q, sort])

  const create = () =>
    ask({
      title: 'Nouvelle playlist',
      placeholder: 'Nom de la playlist',
      confirm: 'Créer',
      onSubmit: (name) => push({ name: 'playlist', id: useStore.getState().createPlaylist(name) }),
    })

  const importYT = () =>
    ask({
      title: 'Importer une playlist YouTube',
      placeholder: 'Colle le lien de la playlist',
      confirm: 'Importer',
      onSubmit: async (link) => {
        const id = parsePlaylistId(link)
        if (!id) return toast('Lien de playlist non reconnu')
        setImporting(true)
        try {
          const { name, tracks } = await fetchPlaylist(id, apiKey)
          const pid = useStore.getState().createPlaylist(name, tracks)
          toast(`${tracks.length} titres importés`)
          push({ name: 'playlist', id: pid })
        } catch (e) {
          toast(e instanceof YouTubeError ? e.message : 'Import impossible')
        } finally {
          setImporting(false)
        }
      },
    })

  return (
    <div className="screen">
      <Header
        title="Playlists"
        left={
          <button className="icon-btn accent" onClick={() => setSortOpen(true)} aria-label="Trier">
            <ArrowDownUp size={24} />
          </button>
        }
        right={
          <button className="icon-btn accent" onClick={create} aria-label="Nouvelle playlist">
            <Plus size={30} />
          </button>
        }
      />
      <div className="pad-x">
        <label className="search-field small">
          <Search size={18} />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher une playlist" />
        </label>
      </div>

      {recent.length > 0 && !q && (
        <>
          <h2 className="section-title">Récentes</h2>
          <div className="carousel">
            {recent.map((p) => (
              <button key={p.id} className="card" onClick={() => push({ name: 'playlist', id: p.id })}>
                <Mosaic tracks={tracksOf(p.trackIds, all)} size="100%" radius={8} />
                <span className="card-title">{p.name}</span>
              </button>
            ))}
          </div>
        </>
      )}

      {!q && (
        <div className="list">
          <SmartRow title="Ajoutés récemment" ids={recentlyAdded} onClick={() => push({ name: 'smart', kind: 'added' })} />
          <SmartRow title="Écoutés récemment" ids={recentlyPlayed} onClick={() => push({ name: 'smart', kind: 'played' })} />
        </div>
      )}

      <h2 className="section-title">
        Mes playlists <span className="muted">{playlists.length}</span>
      </h2>
      <div className="list">
        {mine.map((p) => (
          <button key={p.id} className="nav-row" onClick={() => push({ name: 'playlist', id: p.id })}>
            <Mosaic tracks={tracksOf(p.trackIds, all)} size={64} />
            <span className="grow">
              <span className="row-title">{p.name}</span>
              <span className="row-sub">{p.trackIds.length} titres</span>
            </span>
            <ChevronRight className="muted" />
          </button>
        ))}
        {!playlists.length && (
          <Empty icon={<ListMusic size={40} />} title="Pas encore de playlist" text="Crée ta première playlist ou importe-en une depuis YouTube.">
            <button className="pill" onClick={create}>
              Créer une playlist
            </button>
          </Empty>
        )}
        <button className="nav-row import" onClick={importYT} disabled={importing}>
          <div className="nav-row-icon">
            <Download size={24} />
          </div>
          <span className="grow">
            <span className="row-title">{importing ? 'Import en cours…' : 'Importer une playlist YouTube'}</span>
            <span className="row-sub">Colle le lien d’une playlist publique</span>
          </span>
        </button>
      </div>

      <Sheet open={sortOpen} onClose={() => setSortOpen(false)}>
        <h3 className="sheet-title">Trier les playlists</h3>
        {(Object.keys(SORTS) as Sort[]).map((k) => (
          <button key={k} className="sheet-item" onClick={() => (setSort(k), setSortOpen(false))}>
            <span className="grow">{SORTS[k]}</span>
            {sort === k && <Check className="accent-fg" />}
          </button>
        ))}
      </Sheet>
    </div>
  )
}

function SmartRow({ title, ids, onClick }: { title: string; ids: string[]; onClick: () => void }) {
  const all = useStore((s) => s.tracks)
  return (
    <button className="nav-row" onClick={onClick}>
      <Mosaic tracks={tracksOf(ids.slice(0, 4), all)} size={64} />
      <span className="grow">
        <span className="row-title">{title}</span>
        <span className="row-sub">{ids.length} titres</span>
      </span>
      <ChevronRight className="muted" />
    </button>
  )
}

export function SmartList({ kind }: { kind: 'added' | 'played' }) {
  const ids = useStore((s) => (kind === 'added' ? s.recentlyAdded : s.recentlyPlayed))
  const all = useStore((s) => s.tracks)
  const tracks = tracksOf(ids, all)
  const playList = usePlayer((s) => s.playList)
  return (
    <div className="screen">
      <Header back title={kind === 'added' ? 'Ajoutés récemment' : 'Écoutés récemment'} />
      <PlayButtons onPlay={() => playList(tracks, 0, { shuffle: false })} onShuffle={() => playList(tracks, 0, { shuffle: true })} disabled={!tracks.length} />
      <div className="list">
        {tracks.map((t, i) => (
          <TrackRow key={t.id} track={t} onPlay={() => playList(tracks, i, { shuffle: false })} />
        ))}
      </div>
    </div>
  )
}

function PlayButtons({ onPlay, onShuffle, disabled }: { onPlay: () => void; onShuffle: () => void; disabled?: boolean }) {
  return (
    <div className="play-buttons">
      <button className="big-btn" onClick={onPlay} disabled={disabled}>
        <Play size={20} fill="currentColor" /> Lire
      </button>
      <button className="big-btn" onClick={onShuffle} disabled={disabled}>
        <Shuffle size={20} /> Aléatoire
      </button>
    </div>
  )
}

export function PlaylistDetail({ id }: { id: string }) {
  const p = useStore((s) => s.playlists.find((x) => x.id === id))
  const all = useStore((s) => s.tracks)
  const playList = usePlayer((s) => s.playList)
  const { pop, ask, setTab } = useUI.getState()
  const [editing, setEditing] = useState(false)
  const [menu, setMenu] = useState(false)
  if (!p) return <div className="screen"><Header back title="Playlist" /></div>
  const tracks = tracksOf(p.trackIds, all)
  const { renamePlaylist, deletePlaylist, moveInPlaylist, removeFromPlaylist } = useStore.getState()

  return (
    <div className="screen">
      <Header
        back
        title=""
        right={
          editing ? (
            <button className="text-btn accent-fg strong" onClick={() => setEditing(false)}>OK</button>
          ) : (
            <button className="text-btn accent-fg" onClick={() => setMenu(true)}>Modifier</button>
          )
        }
      />
      <div className="pl-hero">
        <Mosaic tracks={tracks} size={200} radius={10} />
        <h1>{p.name}</h1>
        <p className="muted">{tracks.length} titres</p>
      </div>
      <PlayButtons
        disabled={!tracks.length}
        onPlay={() => playList(tracks, 0, { shuffle: false, playlistId: p.id })}
        onShuffle={() => playList(tracks, 0, { shuffle: true, playlistId: p.id })}
      />
      <div className="list">
        {tracks.map((t, i) => (
          <TrackRow
            key={t.id + i}
            track={t}
            ctx={{ playlistId: p.id, index: i }}
            onPlay={() => playList(tracks, i, { shuffle: false, playlistId: p.id })}
            right={
              editing ? (
                <div className="edit-btns">
                  <button className="icon-btn" disabled={i === 0} onClick={() => moveInPlaylist(p.id, i, i - 1)} aria-label="Monter"><ArrowUp size={20} /></button>
                  <button className="icon-btn" disabled={i === tracks.length - 1} onClick={() => moveInPlaylist(p.id, i, i + 1)} aria-label="Descendre"><ArrowDown size={20} /></button>
                  <button className="icon-btn danger" onClick={() => removeFromPlaylist(p.id, i)} aria-label="Retirer"><Trash2 size={20} /></button>
                </div>
              ) : undefined
            }
          />
        ))}
        {!tracks.length && (
          <Empty icon={<ListMusic size={40} />} title="Playlist vide" text="Cherche un morceau puis touche « … » → Ajouter à une playlist.">
            <button className="pill" onClick={() => setTab('search')}>Chercher de la musique</button>
          </Empty>
        )}
      </div>

      <Sheet open={menu} onClose={() => setMenu(false)}>
        <h3 className="sheet-title">{p.name}</h3>
        <button className="sheet-item" onClick={() => (setMenu(false), setEditing(true))} disabled={!tracks.length}>
          <ArrowDownUp /> Réorganiser / retirer des titres
        </button>
        <button
          className="sheet-item"
          onClick={() => {
            setMenu(false)
            ask({ title: 'Renommer', initial: p.name, confirm: 'Renommer', onSubmit: (n) => renamePlaylist(p.id, n) })
          }}
        >
          <Pencil /> Renommer
        </button>
        <button
          className="sheet-item danger"
          onClick={() => {
            if (confirm(`Supprimer « ${p.name} » ?`)) {
              setMenu(false)
              deletePlaylist(p.id)
              pop()
              toast('Playlist supprimée')
            }
          }}
        >
          <Trash2 /> Supprimer la playlist
        </button>
      </Sheet>
    </div>
  )
}
