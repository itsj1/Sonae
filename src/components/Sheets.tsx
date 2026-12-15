import { useEffect, useRef, useState } from 'react'
import { Heart, HeartOff, ListEnd, ListPlus, ListStart, Plus, Trash2, ExternalLink, Check } from 'lucide-react'
import { useStore, tracksOf } from '../lib/store'
import { usePlayer } from '../lib/player'
import { useUI } from '../lib/ui'
import { toast } from '../lib/toast'
import { Art, Mosaic } from './Art'

export function Sheet({ open, onClose, children }: { open: boolean; onClose: () => void; children: React.ReactNode }) {
  return (
    <div className={'sheet-wrap' + (open ? ' open' : '')} aria-hidden={!open}>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog">
        <div className="sheet-grip" />
        {children}
      </div>
    </div>
  )
}

export function TrackSheet() {
  const sheet = useUI((s) => s.trackSheet)
  const close = useUI((s) => s.closeTrack)
  const openAddTo = useUI((s) => s.openAddTo)
  const fav = useStore((s) => (sheet ? s.favorites.some((f) => f.id === sheet.track.id) : false))
  const toggleFavorite = useStore((s) => s.toggleFavorite)
  const removeFromPlaylist = useStore((s) => s.removeFromPlaylist)
  const { playNext, addToQueue } = usePlayer.getState()
  const t = sheet?.track
  const act = (fn: () => void) => () => {
    fn()
    close()
  }
  return (
    <Sheet open={!!sheet} onClose={close}>
      {t && (
        <>
          <div className="sheet-head">
            <Art track={t} size={56} />
            <div className="row-text">
              <div className="row-title">{t.title}</div>
              <div className="row-sub">{t.artist}</div>
            </div>
          </div>
          <button
            className="sheet-item"
            onClick={act(() => {
              toggleFavorite(t)
              toast(fav ? 'Retiré des favoris' : 'Ajouté aux favoris')
            })}
          >
            {fav ? <HeartOff /> : <Heart />} {fav ? 'Retirer des favoris' : 'Ajouter aux favoris'}
          </button>
          <button className="sheet-item" onClick={() => openAddTo(t)}>
            <ListPlus /> Ajouter à une playlist
          </button>
          <button className="sheet-item" onClick={act(() => playNext(t))}>
            <ListStart /> Lire ensuite
          </button>
          <button className="sheet-item" onClick={act(() => addToQueue(t))}>
            <ListEnd /> Ajouter à la file d’attente
          </button>
          {sheet.ctx.playlistId !== undefined && sheet.ctx.index !== undefined && (
            <button
              className="sheet-item danger"
              onClick={act(() => {
                removeFromPlaylist(sheet.ctx.playlistId!, sheet.ctx.index!)
                toast('Retiré de la playlist')
              })}
            >
              <Trash2 /> Retirer de cette playlist
            </button>
          )}
          <a className="sheet-item" href={`https://www.youtube.com/watch?v=${t.id}`} target="_blank" rel="noreferrer" onClick={close}>
            <ExternalLink /> Ouvrir sur YouTube
          </a>
        </>
      )}
    </Sheet>
  )
}

export function AddToPlaylistSheet() {
  const track = useUI((s) => s.addTo)
  const openAddTo = useUI((s) => s.openAddTo)
  const ask = useUI((s) => s.ask)
  const playlists = useStore((s) => s.playlists)
  const tracks = useStore((s) => s.tracks)
  const { addToPlaylist, createPlaylist } = useStore.getState()
  const close = () => openAddTo(null)
  return (
    <Sheet open={!!track} onClose={close}>
      <h3 className="sheet-title">Ajouter à une playlist</h3>
      <button
        className="sheet-item accent"
        onClick={() => {
          const t = track!
          close()
          ask({
            title: 'Nouvelle playlist',
            placeholder: 'Nom de la playlist',
            confirm: 'Créer',
            onSubmit: (name) => {
              createPlaylist(name, [t])
              toast(`Ajouté à « ${name} »`)
            },
          })
        }}
      >
        <Plus /> Nouvelle playlist
      </button>
      <div className="sheet-scroll">
        {[...playlists].reverse().map((p) => {
          const has = !!track && p.trackIds.includes(track.id)
          return (
            <button
              key={p.id}
              className="sheet-item"
              disabled={has}
              onClick={() => {
                addToPlaylist(p.id, track!)
                toast(`Ajouté à « ${p.name} »`)
                close()
              }}
            >
              <Mosaic tracks={tracksOf(p.trackIds, tracks)} size={44} radius={4} />
              <span className="grow">
                {p.name}
                <small>{p.trackIds.length} titres</small>
              </span>
              {has && <Check className="accent-fg" />}
            </button>
          )
        })}
      </div>
    </Sheet>
  )
}

export function PromptDialog() {
  const p = useUI((s) => s.prompt)
  const ask = useUI((s) => s.ask)
  const [value, setValue] = useState('')
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (p) {
      setValue(p.initial ?? '')
      setTimeout(() => input.current?.focus(), 50)
    }
  }, [p])
  if (!p) return null
  const submit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    p.onSubmit(value.trim())
    ask(null)
  }
  return (
    <div className="dialog-wrap">
      <form className="dialog" onSubmit={submit}>
        <h3>{p.title}</h3>
        <input ref={input} value={value} onChange={(e) => setValue(e.target.value)} placeholder={p.placeholder} />
        <div className="dialog-actions">
          <button type="button" onClick={() => ask(null)}>
            Annuler
          </button>
          <button type="submit" className="accent-fg strong" disabled={!value.trim()}>
            {p.confirm}
          </button>
        </div>
      </form>
    </div>
  )
}
