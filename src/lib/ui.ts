import { create } from 'zustand'
import type { Track } from './types'

export type Tab = 'favorites' | 'playlists' | 'search' | 'more'
export type Route =
  | { name: 'playlist'; id: string }
  | { name: 'smart'; kind: 'added' | 'played' }
  | { name: 'results'; title: string; query: string }
  | { name: 'genres'; kind: 'genres' | 'moods' }
  | { name: 'settings' }
  | { name: 'backup' }
  | { name: 'sleep' }
  | { name: 'theme' }

export interface TrackContext {
  playlistId?: string
  index?: number
}

interface PromptReq {
  title: string
  placeholder?: string
  initial?: string
  confirm: string
  onSubmit: (value: string) => void
}

interface UIState {
  tab: Tab
  stacks: Record<Tab, Route[]>
  trackSheet: { track: Track; ctx: TrackContext } | null
  addTo: Track | null
  prompt: PromptReq | null
  setTab: (t: Tab) => void
  push: (r: Route) => void
  pop: () => void
  openTrack: (track: Track, ctx?: TrackContext) => void
  closeTrack: () => void
  openAddTo: (t: Track | null) => void
  ask: (p: PromptReq | null) => void
}

export const useUI = create<UIState>((set) => ({
  tab: 'search',
  stacks: { favorites: [], playlists: [], search: [], more: [] },
  trackSheet: null,
  addTo: null,
  prompt: null,
  setTab: (tab) =>
    set((s) =>
      // Re-toucher l'onglet actif revient à sa racine, comme sur iOS
      s.tab === tab ? { stacks: { ...s.stacks, [tab]: [] } } : { tab },
    ),
  push: (r) => set((s) => ({ stacks: { ...s.stacks, [s.tab]: [...s.stacks[s.tab], r] } })),
  pop: () => set((s) => ({ stacks: { ...s.stacks, [s.tab]: s.stacks[s.tab].slice(0, -1) } })),
  openTrack: (track, ctx = {}) => set({ trackSheet: { track, ctx } }),
  closeTrack: () => set({ trackSheet: null }),
  openAddTo: (addTo) => set({ addTo, trackSheet: null }),
  ask: (prompt) => set({ prompt }),
}))
