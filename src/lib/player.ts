import { create } from 'zustand'
import type { Track } from './types'
import { useStore } from './store'
import { toast } from './toast'

/* ---------- API iframe YouTube (officielle) ---------- */

interface YTPlayer {
  loadVideoById(id: string, start?: number): void
  playVideo(): void
  pauseVideo(): void
  seekTo(s: number, allowSeekAhead: boolean): void
  getCurrentTime(): number
  getDuration(): number
  getPlayerState(): number
}
declare global {
  interface Window {
    YT?: { Player: new (el: HTMLElement, opts: unknown) => YTPlayer }
    onYouTubeIframeAPIReady?: () => void
  }
}

const S = { UNSTARTED: -1, ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 }

let yt: YTPlayer | null = null
let ready = false
let pendingId: string | null = null
let startWatch: ReturnType<typeof setTimeout> | undefined

export type Repeat = 'off' | 'all' | 'one'
export type Status = 'idle' | 'loading' | 'playing' | 'paused' | 'tap'

interface PlayerState {
  queue: Track[]
  /** Ordre de lecture (indices dans queue) : identité ou mélangé */
  order: number[]
  pos: number
  shuffle: boolean
  repeat: Repeat
  status: Status
  time: number
  duration: number
  expanded: boolean
  queueOpen: boolean
  playlistId?: string
  sleepAt: number | null
  sleepEndOfTrack: boolean

  current: () => Track | undefined
  playList: (tracks: Track[], start?: number, opts?: { shuffle?: boolean; playlistId?: string }) => void
  toggle: () => void
  next: (auto?: boolean) => void
  prev: () => void
  seek: (s: number) => void
  playNext: (t: Track) => void
  addToQueue: (t: Track) => void
  jumpTo: (orderPos: number) => void
  toggleShuffle: () => void
  cycleRepeat: () => void
  setExpanded: (v: boolean) => void
  setQueueOpen: (v: boolean) => void
  setSleep: (minutes: number | 'track' | null) => void
}

function shuffled(n: number, first: number): number[] {
  const rest = [...Array(n).keys()].filter((i) => i !== first)
  for (let i = rest.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[rest[i], rest[j]] = [rest[j], rest[i]]
  }
  return first >= 0 ? [first, ...rest] : rest
}

function load(t: Track) {
  const st = usePlayer.getState()
  usePlayer.setState({ status: 'loading', time: 0, duration: 0 })
  useStore.getState().markPlayed(t, st.playlistId)
  if (!ready || !yt) {
    pendingId = t.id
    return
  }
  yt.loadVideoById(t.id)
  // iOS bloque parfois le tout premier lancement : on demande alors de toucher la vidéo.
  clearTimeout(startWatch)
  startWatch = setTimeout(() => {
    const s = yt?.getPlayerState()
    if (usePlayer.getState().status === 'loading' && (s === S.UNSTARTED || s === S.CUED)) {
      usePlayer.setState({ status: 'tap', expanded: true })
    }
  }, 2500)
}

export const usePlayer = create<PlayerState>((set, get) => ({
  queue: [],
  order: [],
  pos: 0,
  shuffle: false,
  repeat: 'off',
  status: 'idle',
  time: 0,
  duration: 0,
  expanded: false,
  queueOpen: false,
  sleepAt: null,
  sleepEndOfTrack: false,

  current: () => {
    const s = get()
    return s.queue[s.order[s.pos]]
  },

  playList: (tracks, start = 0, opts = {}) => {
    if (!tracks.length) return
    const shuffle = opts.shuffle ?? get().shuffle
    const first = opts.shuffle && start === 0 ? Math.floor(Math.random() * tracks.length) : start
    const order = shuffle ? shuffled(tracks.length, first) : [...tracks.keys()]
    set({ queue: tracks, order, pos: shuffle ? 0 : first, shuffle, playlistId: opts.playlistId })
    load(get().current()!)
  },

  toggle: () => {
    const { status } = get()
    if (!yt || status === 'idle') return
    if (status === 'playing') yt.pauseVideo()
    else yt.playVideo()
  },

  next: (auto = false) => {
    const s = get()
    if (!s.queue.length) return
    if (auto && s.sleepEndOfTrack) {
      set({ sleepEndOfTrack: false, status: 'paused' })
      return
    }
    if (auto && s.repeat === 'one') {
      yt?.seekTo(0, true)
      yt?.playVideo()
      return
    }
    let pos = s.pos + 1
    if (pos >= s.order.length) {
      if (auto && s.repeat === 'off') {
        set({ status: 'paused' })
        return
      }
      pos = 0
    }
    set({ pos })
    load(get().current()!)
  },

  prev: () => {
    const s = get()
    if (!s.queue.length) return
    if (s.time > 3 || s.pos === 0) {
      yt?.seekTo(0, true)
      return
    }
    set({ pos: s.pos - 1 })
    load(get().current()!)
  },

  seek: (sec) => {
    yt?.seekTo(sec, true)
    set({ time: sec })
  },

  playNext: (t) => {
    const s = get()
    if (!s.queue.length) return get().playList([t])
    const queue = [...s.queue, t]
    const order = [...s.order]
    order.splice(s.pos + 1, 0, queue.length - 1)
    set({ queue, order })
    toast('Sera lu ensuite')
  },

  addToQueue: (t) => {
    const s = get()
    if (!s.queue.length) return get().playList([t])
    set({ queue: [...s.queue, t], order: [...s.order, s.queue.length] })
    toast('Ajouté à la file d’attente')
  },

  jumpTo: (pos) => {
    set({ pos })
    load(get().current()!)
  },

  toggleShuffle: () => {
    const s = get()
    const cur = s.order[s.pos]
    if (!s.queue.length) return set({ shuffle: !s.shuffle })
    if (s.shuffle) set({ shuffle: false, order: [...s.queue.keys()], pos: cur ?? 0 })
    else set({ shuffle: true, order: shuffled(s.queue.length, cur ?? -1), pos: 0 })
  },

  cycleRepeat: () => set((s) => ({ repeat: s.repeat === 'off' ? 'all' : s.repeat === 'all' ? 'one' : 'off' })),
  setExpanded: (expanded) => set({ expanded }),
  setQueueOpen: (queueOpen) => set({ queueOpen }),
  setSleep: (m) => {
    if (m === null) set({ sleepAt: null, sleepEndOfTrack: false })
    else if (m === 'track') set({ sleepAt: null, sleepEndOfTrack: true })
    else set({ sleepAt: Date.now() + m * 60_000, sleepEndOfTrack: false })
  },
}))

/* ---------- Création du lecteur (appelée une seule fois par PlayerHost) ---------- */

let mounted = false
export function mountYouTube(el: HTMLElement) {
  if (mounted) return
  mounted = true
  const create = () => {
    yt = new window.YT!.Player(el, {
      width: '100%',
      height: '100%',
      playerVars: { playsinline: 1, rel: 0, modestbranding: 1, iv_load_policy: 3, fs: 0, origin: location.origin },
      events: {
        onReady: () => {
          ready = true
          if (pendingId) {
            yt!.loadVideoById(pendingId)
            pendingId = null
          }
        },
        onStateChange: (e: { data: number }) => {
          if (e.data === S.PLAYING) {
            clearTimeout(startWatch)
            usePlayer.setState({ status: 'playing', duration: yt!.getDuration() })
          } else if (e.data === S.PAUSED) usePlayer.setState({ status: 'paused' })
          else if (e.data === S.ENDED) usePlayer.getState().next(true)
        },
        onError: (e: { data: number }) => {
          const blocked = e.data === 101 || e.data === 150
          toast(blocked ? 'Lecture refusée par l’auteur de la vidéo → suivante' : 'Vidéo indisponible → suivante')
          setTimeout(() => usePlayer.getState().next(true), 600)
        },
      },
    })
  }
  if (window.YT?.Player) create()
  else {
    window.onYouTubeIframeAPIReady = create
    const s = document.createElement('script')
    s.src = 'https://www.youtube.com/iframe_api'
    document.head.appendChild(s)
  }

  // Avancement + minuterie de sommeil
  setInterval(() => {
    const st = usePlayer.getState()
    if (st.sleepAt && Date.now() >= st.sleepAt) {
      yt?.pauseVideo()
      usePlayer.setState({ sleepAt: null })
      toast('Minuterie terminée, bonne nuit 🌙')
    }
    if (yt && ready && st.status === 'playing') {
      usePlayer.setState({ time: yt.getCurrentTime(), duration: yt.getDuration() || st.duration })
    }
  }, 500)
}
