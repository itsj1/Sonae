import { useRef, useState } from 'react'
import { Check, ChevronRight, CloudUpload, Info, KeyRound, Moon, Palette, Settings, Timer, Download, Upload, ExternalLink } from 'lucide-react'
import { ACCENTS, useStore, type AccentName } from '../lib/store'
import { usePlayer } from '../lib/player'
import { useUI } from '../lib/ui'
import { searchMusic, YouTubeError } from '../lib/youtube'
import { toast } from '../lib/toast'
import { Header } from '../components/Header'

export function More() {
  const push = useUI((s) => s.push)
  const theme = useStore((s) => s.theme)
  const setTheme = useStore((s) => s.setTheme)
  const sleepAt = usePlayer((s) => s.sleepAt)
  const sleepEnd = usePlayer((s) => s.sleepEndOfTrack)
  const apiKey = useStore((s) => s.apiKey)
  return (
    <div className="screen">
      <Header title="Plus" />
      <div className="group">
        <MenuRow icon={<CloudUpload />} label="Sauvegarder, restaurer, transférer" onClick={() => push({ name: 'backup' })} />
      </div>
      <p className="group-note">Sauvegarde tes favoris et playlists dans un fichier, pour les retrouver sur un autre téléphone ou après une réinstallation.</p>

      <div className="group">
        <MenuRow icon={<Settings />} label="Réglages" detail={apiKey ? undefined : 'Clé manquante'} onClick={() => push({ name: 'settings' })} />
        <MenuRow icon={<Timer />} label="Minuterie de sommeil" detail={sleepAt || sleepEnd ? 'Active' : undefined} onClick={() => push({ name: 'sleep' })} />
      </div>

      <div className="group">
        <div className="menu-row static">
          <span className="menu-icon"><Moon /></span>
          <span className="grow">Mode sombre</span>
          <div className="segmented">
            {(['dark', 'light', 'system'] as const).map((t) => (
              <button key={t} className={theme === t ? 'on' : ''} onClick={() => setTheme(t)}>
                {t === 'dark' ? 'Oui' : t === 'light' ? 'Non' : 'Auto'}
              </button>
            ))}
          </div>
        </div>
        <MenuRow icon={<Palette />} label="Couleur du thème" onClick={() => push({ name: 'theme' })} />
      </div>

      <div className="group">
        <div className="menu-row static">
          <span className="menu-icon"><Info /></span>
          <span className="grow">
            Sona
            <small>Musique lue via le lecteur YouTube officiel. Garde l’app ouverte pendant l’écoute.</small>
          </span>
        </div>
      </div>
    </div>
  )
}

function MenuRow({ icon, label, detail, onClick }: { icon: React.ReactNode; label: string; detail?: string; onClick: () => void }) {
  return (
    <button className="menu-row" onClick={onClick}>
      <span className="menu-icon">{icon}</span>
      <span className="grow">{label}</span>
      {detail && <span className="muted small">{detail}</span>}
      <ChevronRight className="muted" />
    </button>
  )
}

export function SettingsScreen() {
  const apiKey = useStore((s) => s.apiKey)
  const setApiKey = useStore((s) => s.setApiKey)
  const [value, setValue] = useState(apiKey)
  const [testing, setTesting] = useState(false)
  const save = async () => {
    setTesting(true)
    try {
      await searchMusic('test ' + Date.now(), value.trim())
      setApiKey(value)
      toast('Clé enregistrée ✓')
    } catch (e) {
      toast(e instanceof YouTubeError ? e.message : 'Impossible de vérifier la clé (connexion ?)')
    } finally {
      setTesting(false)
    }
  }
  return (
    <div className="screen">
      <Header back title="Réglages" />
      <h2 className="section-title">Clé YouTube</h2>
      <div className="group pad">
        <label className="search-field">
          <KeyRound size={18} />
          <input value={value} onChange={(e) => setValue(e.target.value)} placeholder="AIza…" autoCapitalize="off" autoCorrect="off" spellCheck={false} />
        </label>
        <button className="big-btn full" onClick={save} disabled={!value.trim() || testing}>
          {testing ? 'Vérification…' : apiKey && value === apiKey ? 'Clé active ✓' : 'Vérifier et enregistrer'}
        </button>
        {apiKey && (
          <button className="text-btn danger" onClick={() => (setApiKey(''), setValue(''))}>
            Supprimer la clé
          </button>
        )}
      </div>
      <h2 className="section-title">Créer ta clé (gratuit, ~3 min)</h2>
      <ol className="guide">
        <li>
          Ouvre la{' '}
          <a href="https://console.cloud.google.com/projectcreate" target="_blank" rel="noreferrer">
            console Google Cloud <ExternalLink size={12} />
          </a>{' '}
          avec ton compte Google et crée un projet « Sona ».
        </li>
        <li>
          Active{' '}
          <a href="https://console.cloud.google.com/apis/library/youtube.googleapis.com" target="_blank" rel="noreferrer">
            YouTube Data API v3 <ExternalLink size={12} />
          </a>{' '}
          (bouton « Activer »).
        </li>
        <li>
          Va dans{' '}
          <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer">
            Identifiants <ExternalLink size={12} />
          </a>{' '}
          → « Créer des identifiants » → « Clé API ».
        </li>
        <li>
          Conseillé : « Modifier la clé » → Restrictions d’applications → <b>Sites web</b>, ajoute l’adresse de Sona ; Restrictions d’API → <b>YouTube Data API v3</b>.
        </li>
        <li>Copie la clé (elle commence par « AIza ») et colle-la ci-dessus.</li>
      </ol>
      <p className="group-note">
        Aucune carte bancaire n’est demandée. Le quota gratuit permet environ 100 recherches par jour (les tendances, genres déjà vus et la lecture ne
        consomment presque rien). La clé reste uniquement sur ton téléphone.
      </p>
    </div>
  )
}

export function BackupScreen() {
  const file = useRef<HTMLInputElement>(null)
  const favorites = useStore((s) => s.favorites.length)
  const playlists = useStore((s) => s.playlists.length)
  const exportFile = async () => {
    const json = useStore.getState().exportData()
    const name = `sona-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`
    const f = new File([json], name, { type: 'application/json' })
    if (navigator.canShare?.({ files: [f] })) {
      try {
        await navigator.share({ files: [f], title: 'Sauvegarde Sona' })
        return
      } catch {
        /* annulé : on retombe sur le téléchargement */
      }
    }
    const a = document.createElement('a')
    a.href = URL.createObjectURL(f)
    a.download = name
    a.click()
    URL.revokeObjectURL(a.href)
  }
  const importFile = async (f: File) => {
    try {
      useStore.getState().importData(await f.text())
      toast('Sauvegarde restaurée ✓')
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Fichier illisible')
    }
  }
  return (
    <div className="screen">
      <Header back title="Sauvegarde" />
      <p className="group-note">
        {favorites} favoris · {playlists} playlists sur ce téléphone.
      </p>
      <div className="group">
        <button className="menu-row" onClick={exportFile}>
          <span className="menu-icon"><Upload /></span>
          <span className="grow">
            Exporter une sauvegarde
            <small>Enregistre-la dans Fichiers, iCloud Drive ou envoie-la-toi.</small>
          </span>
        </button>
        <button className="menu-row" onClick={() => file.current?.click()}>
          <span className="menu-icon"><Download /></span>
          <span className="grow">
            Restaurer une sauvegarde
            <small>Remplace tes favoris et playlists par ceux du fichier.</small>
          </span>
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept="application/json,.json"
        hidden
        onChange={(e) => {
          const f = e.target.files?.[0]
          if (f && confirm('Remplacer tes favoris et playlists actuels par cette sauvegarde ?')) importFile(f)
          e.target.value = ''
        }}
      />
    </div>
  )
}

export function SleepScreen() {
  const sleepAt = usePlayer((s) => s.sleepAt)
  const sleepEnd = usePlayer((s) => s.sleepEndOfTrack)
  const setSleep = usePlayer((s) => s.setSleep)
  const opts: [string, number | 'track' | null][] = [
    ['Désactivée', null],
    ['15 minutes', 15],
    ['30 minutes', 30],
    ['45 minutes', 45],
    ['1 heure', 60],
    ['Fin du morceau', 'track'],
  ]
  const activeKey = sleepEnd ? 'track' : sleepAt ? 'time' : null
  return (
    <div className="screen">
      <Header back title="Minuterie" />
      {sleepAt && <p className="group-note">La musique s’arrêtera à {new Date(sleepAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.</p>}
      <div className="group">
        {opts.map(([label, v]) => (
          <button
            key={label}
            className="menu-row"
            onClick={() => {
              setSleep(v)
              toast(v === null ? 'Minuterie désactivée' : `Minuterie : ${label.toLowerCase()}`)
            }}
          >
            <span className="grow">{label}</span>
            {((v === null && !activeKey) || (v === 'track' && activeKey === 'track')) && <Check className="accent-fg" />}
          </button>
        ))}
      </div>
    </div>
  )
}

export function ThemeScreen() {
  const accent = useStore((s) => s.accent)
  const setAccent = useStore((s) => s.setAccent)
  return (
    <div className="screen">
      <Header back title="Couleur du thème" />
      <div className="swatches">
        {(Object.keys(ACCENTS) as AccentName[]).map((name) => (
          <button key={name} className={'swatch' + (accent === name ? ' on' : '')} onClick={() => setAccent(name)}>
            <span style={{ background: ACCENTS[name] }}>{accent === name && <Check size={22} color="#fff" />}</span>
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
