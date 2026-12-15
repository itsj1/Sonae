import { useEffect } from 'react'
import { Heart, ListMusic, MoreHorizontal, Search } from 'lucide-react'
import { ACCENTS, useStore } from './lib/store'
import { usePlayer } from './lib/player'
import { useUI, type Route, type Tab } from './lib/ui'
import { useToast } from './lib/toast'
import { Favorites } from './screens/Favorites'
import { Playlists, PlaylistDetail, SmartList } from './screens/Playlists'
import { Genres, Results, SearchScreen } from './screens/Search'
import { BackupScreen, More, SettingsScreen, SleepScreen, ThemeScreen } from './screens/More'
import { MiniPlayer, NowPlaying, PlayerHost, QueueSheet } from './components/Player'
import { AddToPlaylistSheet, PromptDialog, TrackSheet } from './components/Sheets'

const TABS: { id: Tab; label: string; icon: typeof Heart }[] = [
  { id: 'favorites', label: 'Favoris', icon: Heart },
  { id: 'playlists', label: 'Playlists', icon: ListMusic },
  { id: 'search', label: 'Recherche', icon: Search },
  { id: 'more', label: 'Plus', icon: MoreHorizontal },
]

function renderRoute(r: Route) {
  switch (r.name) {
    case 'playlist': return <PlaylistDetail id={r.id} />
    case 'smart': return <SmartList kind={r.kind} />
    case 'results': return <Results title={r.title} query={r.query} />
    case 'genres': return <Genres kind={r.kind} />
    case 'settings': return <SettingsScreen />
    case 'backup': return <BackupScreen />
    case 'sleep': return <SleepScreen />
    case 'theme': return <ThemeScreen />
  }
}
const ROOTS: Record<Tab, () => React.ReactElement> = {
  favorites: () => <Favorites />,
  playlists: () => <Playlists />,
  search: () => <SearchScreen />,
  more: () => <More />,
}

export default function App() {
  const tab = useUI((s) => s.tab)
  const stacks = useUI((s) => s.stacks)
  const setTab = useUI((s) => s.setTab)
  const accent = useStore((s) => s.accent)
  const theme = useStore((s) => s.theme)
  const hasPlayer = usePlayer((s) => s.status !== 'idle')
  const toast = useToast()

  useEffect(() => {
    const root = document.documentElement
    root.style.setProperty('--accent', ACCENTS[accent])
    const apply = () => {
      const dark = theme === 'dark' || (theme === 'system' && matchMedia('(prefers-color-scheme: dark)').matches)
      root.dataset.theme = dark ? 'dark' : 'light'
      document.querySelector('meta[name=theme-color]')?.setAttribute('content', dark ? '#000000' : '#ffffff')
    }
    apply()
    const mq = matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [accent, theme])

  return (
    <div className={'app' + (hasPlayer ? ' with-mini' : '')}>
      {TABS.map(({ id }) => {
        const stack = stacks[id]
        const top = stack[stack.length - 1]
        return (
          <main key={id} className="tab-view" hidden={tab !== id}>
            {/* La racine reste montée pour garder la position de défilement */}
            <div hidden={!!top} className="view">{ROOTS[id]()}</div>
            {top && <div className="view" key={stack.length}>{renderRoute(top)}</div>}
          </main>
        )
      })}

      <MiniPlayer />
      <nav className="tabbar">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>
            <span className="tab-pill">
              <Icon size={26} fill={id === 'favorites' && tab === id ? 'currentColor' : 'none'} />
            </span>
            {label}
          </button>
        ))}
      </nav>

      <NowPlaying />
      <PlayerHost />
      <QueueSheet />
      <TrackSheet />
      <AddToPlaylistSheet />
      <PromptDialog />
      {toast.message && <div className="toast" key={toast.key}>{toast.message}</div>}
    </div>
  )
}
