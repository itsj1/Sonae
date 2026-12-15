import type { Track } from './types'

const API = 'https://www.googleapis.com/youtube/v3'

export class YouTubeError extends Error {
  code?: string
  constructor(message: string, code?: string) {
    super(message)
    this.code = code
  }
}

interface Snippet {
  title: string
  channelTitle: string
  thumbnails?: Record<string, { url: string }>
  videoOwnerChannelTitle?: string
}

function decode(s: string): string {
  const t = document.createElement('textarea')
  t.innerHTML = s
  return t.value
}

const NOISE =
  /\s*[([](?:official|clip|audio|video|lyrics?|paroles?|visuali[sz]er|music video|hd|hq|4k|explicit|prod\.?[^)\]]*)[^)\]]*[)\]]/gi

/** Transforme « Artiste - Titre (Clip officiel) » + « Artiste - Topic » en { title, artist } propres. */
export function cleanTitle(rawTitle: string, rawChannel: string): { title: string; artist: string } {
  const channel = decode(rawChannel)
    .replace(/\s*-\s*Topic$/i, '')
    .replace(/VEVO$/i, '')
    .replace(/\s*(Official)?\s*$/i, '')
    .trim()
  let title = decode(rawTitle).replace(NOISE, '').replace(/\s{2,}/g, ' ').trim()
  let artist = channel
  const m = title.match(/^(.+?)\s+[-–—|]\s+(.+)$/)
  if (m) {
    artist = m[1].trim()
    title = m[2].trim()
  }
  return { title: title || decode(rawTitle), artist: artist || channel }
}

function thumbOf(s: Snippet): string {
  const t = s.thumbnails ?? {}
  return (t.high ?? t.medium ?? t.default ?? Object.values(t)[0])?.url ?? ''
}

function toTrack(id: string, s: Snippet): Track {
  const { title, artist } = cleanTitle(s.title, s.videoOwnerChannelTitle ?? s.channelTitle)
  return { id, title, artist, thumb: thumbOf(s) }
}

async function call<T>(path: string, params: Record<string, string>, key: string): Promise<T> {
  if (!key) throw new YouTubeError('Ajoute ta clé YouTube dans Plus → Réglages.', 'nokey')
  const url = new URL(`${API}/${path}`)
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v)
  url.searchParams.set('key', key)
  const res = await fetch(url)
  const body = await res.json().catch(() => ({}))
  if (!res.ok) {
    const reason: string = body?.error?.errors?.[0]?.reason ?? ''
    if (reason === 'quotaExceeded')
      throw new YouTubeError('Quota YouTube du jour atteint. Ça repart demain (vers 9 h).', reason)
    if (reason === 'keyInvalid' || res.status === 400)
      throw new YouTubeError('Clé YouTube invalide. Vérifie-la dans Plus → Réglages.', reason)
    throw new YouTubeError(body?.error?.message ?? `Erreur YouTube (${res.status})`, reason)
  }
  return body as T
}

const cache = new Map<string, Track[]>()

/** Recherche de musique (coûte 100 unités de quota sur 10 000/jour). */
export async function searchMusic(q: string, key: string): Promise<Track[]> {
  const ck = 's:' + q.toLowerCase().trim()
  if (cache.has(ck)) return cache.get(ck)!
  const data = await call<{ items: { id: { videoId: string }; snippet: Snippet }[] }>(
    'search',
    {
      part: 'snippet',
      type: 'video',
      videoCategoryId: '10',
      videoEmbeddable: 'true',
      videoSyndicated: 'true',
      maxResults: '25',
      regionCode: 'FR',
      q,
    },
    key,
  )
  const tracks = data.items.filter((i) => i.id?.videoId).map((i) => toTrack(i.id.videoId, i.snippet))
  cache.set(ck, tracks)
  return tracks
}

/** Tendances musique en France (1 unité de quota). */
export async function trendingMusic(key: string, region = 'FR'): Promise<Track[]> {
  const ck = 't:' + region
  if (cache.has(ck)) return cache.get(ck)!
  const data = await call<{ items: { id: string; snippet: Snippet }[] }>(
    'videos',
    { part: 'snippet', chart: 'mostPopular', videoCategoryId: '10', regionCode: region, maxResults: '30' },
    key,
  )
  const tracks = data.items.map((i) => toTrack(i.id, i.snippet))
  cache.set(ck, tracks)
  return tracks
}

export function parsePlaylistId(input: string): string | null {
  const s = input.trim()
  try {
    const u = new URL(s)
    return u.searchParams.get('list')
  } catch {
    return /^[A-Za-z0-9_-]{12,}$/.test(s) ? s : null
  }
}

/** Importe une playlist YouTube publique (1 unité par tranche de 50 titres). */
export async function fetchPlaylist(
  playlistId: string,
  key: string,
): Promise<{ name: string; tracks: Track[] }> {
  const meta = await call<{ items: { snippet: { title: string } }[] }>(
    'playlists',
    { part: 'snippet', id: playlistId },
    key,
  )
  if (!meta.items.length) throw new YouTubeError('Playlist introuvable (elle doit être publique ou non répertoriée).')
  const tracks: Track[] = []
  let pageToken = ''
  for (let i = 0; i < 10; i++) {
    const page = await call<{
      items: { snippet: Snippet & { resourceId: { videoId: string } } }[]
      nextPageToken?: string
    }>(
      'playlistItems',
      { part: 'snippet', playlistId, maxResults: '50', ...(pageToken ? { pageToken } : {}) },
      key,
    )
    for (const it of page.items) {
      const vid = it.snippet.resourceId?.videoId
      if (!vid || it.snippet.title === 'Private video' || it.snippet.title === 'Deleted video') continue
      tracks.push(toTrack(vid, it.snippet))
    }
    if (!page.nextPageToken) break
    pageToken = page.nextPageToken
  }
  return { name: decode(meta.items[0].snippet.title), tracks }
}
