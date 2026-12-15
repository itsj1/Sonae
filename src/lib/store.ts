import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Playlist, Track } from './types'

export const ACCENTS = {
  Orange: '#ff6a13',
  Rouge: '#ff3b47',
  Rose: '#ff4fa0',
  Violet: '#9b6bff',
  Bleu: '#2f8cff',
  Vert: '#22c55e',
} as const
export type AccentName = keyof typeof ACCENTS

const MAX_HISTORY = 200
const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36)

interface State {
  tracks: Record<string, Track>
  favorites: { id: string; at: number }[]
  playlists: Playlist[]
  recentlyPlayed: string[]
  recentlyAdded: string[]
  apiKey: string
  accent: AccentName
  theme: 'dark' | 'light' | 'system'

  saveTrack: (t: Track) => void
  isFavorite: (id: string) => boolean
  toggleFavorite: (t: Track) => void
  createPlaylist: (name: string, tracks?: Track[]) => string
  renamePlaylist: (id: string, name: string) => void
  deletePlaylist: (id: string) => void
  addToPlaylist: (pid: string, t: Track) => boolean
  removeFromPlaylist: (pid: string, index: number) => void
  moveInPlaylist: (pid: string, from: number, to: number) => void
  markPlayed: (t: Track, playlistId?: string) => void
  setApiKey: (k: string) => void
  setAccent: (a: AccentName) => void
  setTheme: (t: State['theme']) => void
  exportData: () => string
  importData: (json: string) => void
}

const pushFront = (list: string[], id: string) => [id, ...list.filter((x) => x !== id)].slice(0, MAX_HISTORY)

export const useStore = create<State>()(
  persist(
    (set, get) => ({
      tracks: {},
      favorites: [],
      playlists: [],
      recentlyPlayed: [],
      recentlyAdded: [],
      apiKey: '',
      accent: 'Orange',
      theme: 'dark',

      saveTrack: (t) => set((s) => ({ tracks: { ...s.tracks, [t.id]: t } })),
      isFavorite: (id) => get().favorites.some((f) => f.id === id),
      toggleFavorite: (t) =>
        set((s) =>
          s.favorites.some((f) => f.id === t.id)
            ? { favorites: s.favorites.filter((f) => f.id !== t.id) }
            : {
                tracks: { ...s.tracks, [t.id]: t },
                favorites: [...s.favorites, { id: t.id, at: Date.now() }],
                recentlyAdded: pushFront(s.recentlyAdded, t.id),
              },
        ),
      createPlaylist: (name, tracks = []) => {
        const id = uid()
        const now = Date.now()
        set((s) => {
          const all = { ...s.tracks }
          for (const t of tracks) all[t.id] = t
          return {
            tracks: all,
            playlists: [
              ...s.playlists,
              { id, name: name.trim() || 'Nouvelle playlist', trackIds: tracks.map((t) => t.id), createdAt: now, updatedAt: now },
            ],
          }
        })
        return id
      },
      renamePlaylist: (id, name) =>
        set((s) => ({ playlists: s.playlists.map((p) => (p.id === id ? { ...p, name, updatedAt: Date.now() } : p)) })),
      deletePlaylist: (id) => set((s) => ({ playlists: s.playlists.filter((p) => p.id !== id) })),
      addToPlaylist: (pid, t) => {
        const p = get().playlists.find((x) => x.id === pid)
        if (!p || p.trackIds.includes(t.id)) return false
        set((s) => ({
          tracks: { ...s.tracks, [t.id]: t },
          recentlyAdded: pushFront(s.recentlyAdded, t.id),
          playlists: s.playlists.map((x) =>
            x.id === pid ? { ...x, trackIds: [...x.trackIds, t.id], updatedAt: Date.now() } : x,
          ),
        }))
        return true
      },
      removeFromPlaylist: (pid, index) =>
        set((s) => ({
          playlists: s.playlists.map((x) =>
            x.id === pid ? { ...x, trackIds: x.trackIds.filter((_, i) => i !== index), updatedAt: Date.now() } : x,
          ),
        })),
      moveInPlaylist: (pid, from, to) =>
        set((s) => ({
          playlists: s.playlists.map((x) => {
            if (x.id !== pid) return x
            const ids = [...x.trackIds]
            const [m] = ids.splice(from, 1)
            ids.splice(to, 0, m)
            return { ...x, trackIds: ids, updatedAt: Date.now() }
          }),
        })),
      markPlayed: (t, playlistId) =>
        set((s) => ({
          tracks: { ...s.tracks, [t.id]: t },
          recentlyPlayed: pushFront(s.recentlyPlayed, t.id),
          playlists: playlistId
            ? s.playlists.map((p) => (p.id === playlistId ? { ...p, playedAt: Date.now() } : p))
            : s.playlists,
        })),
      setApiKey: (apiKey) => set({ apiKey: apiKey.trim() }),
      setAccent: (accent) => set({ accent }),
      setTheme: (theme) => set({ theme }),
      exportData: () => {
        const { tracks, favorites, playlists, recentlyPlayed, recentlyAdded, accent, theme } = get()
        return JSON.stringify(
          { app: 'sona', version: 1, exportedAt: new Date().toISOString(), tracks, favorites, playlists, recentlyPlayed, recentlyAdded, accent, theme },
          null,
          2,
        )
      },
      importData: (json) => {
        const d = JSON.parse(json)
        if (d?.app !== 'sona' || typeof d.tracks !== 'object') throw new Error('Ce fichier n’est pas une sauvegarde Sona.')
        set((s) => ({
          tracks: { ...s.tracks, ...d.tracks },
          favorites: d.favorites ?? s.favorites,
          playlists: d.playlists ?? s.playlists,
          recentlyPlayed: d.recentlyPlayed ?? s.recentlyPlayed,
          recentlyAdded: d.recentlyAdded ?? s.recentlyAdded,
          accent: d.accent ?? s.accent,
          theme: d.theme ?? s.theme,
        }))
      },
    }),
    { name: 'sona-v1' },
  ),
)

export const tracksOf = (ids: string[], all: Record<string, Track>) =>
  ids.map((id) => all[id]).filter((t): t is Track => !!t)
