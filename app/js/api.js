// Client InnerTube (YouTube Music) — portage JavaScript de la logique de Metrolist
// (shared/src/commonMain/kotlin/com/metrolist/shared/api). Les requêtes passent par
// un petit proxy CORS (voir /proxy) car music.youtube.com refuse les appels du navigateur.

import { settings } from './store.js?v=__V__';

const CLIENT_VERSION = '1.20251210.03.00';

// Filtres de recherche repris de Metrolist (shared/model/Models.kt).
export const SEARCH_FILTERS = {
  all: null,
  songs: 'EgWKAQIIAWoKEAkQBRAKEAMQBA%3D%3D',
  videos: 'EgWKAQIQAWoKEAkQChAFEAMQBA%3D%3D',
  albums: 'EgWKAQIYAWoKEAkQChAFEAMQBA%3D%3D',
  artists: 'EgWKAQIgAWoKEAkQChAFEAMQBA%3D%3D',
  playlists: 'EgeKAQQoAEABagoQAxAEEAoQCRAF',
};

function locale() {
  // Langue et pays issus du navigateur ou des réglages, jamais d'une valeur codée en dur.
  const lang = settings.get('hl') || navigator.language || '';
  const [hl, region] = lang.split('-');
  const gl = settings.get('gl') || (region ? region.toUpperCase() : undefined);
  const client = { clientName: 'WEB_REMIX', clientVersion: CLIENT_VERSION };
  // Identifiant visiteur anonyme renvoyé par YouTube Music : requis pour les pages suivantes.
  const visitorData = localStorage.getItem('metroweb:visitor');
  if (visitorData) client.visitorData = visitorData;
  if (hl) client.hl = hl;
  if (gl) client.gl = gl;
  return client;
}

export class ProxyMissingError extends Error {}

async function call(endpoint, body) {
  // App iPhone Sonae : l'iPhone interroge YouTube Music lui-même, sans proxy.
  const bridge = globalThis.webkit?.messageHandlers?.sonae;
  if (bridge) {
    const txt = await bridge.postMessage({ cmd: 'innertube', endpoint, body: JSON.stringify({ context: { client: locale() }, ...body }) });
    const json = JSON.parse(txt);
    const v = json.responseContext?.visitorData;
    if (v && !localStorage.getItem('metroweb:visitor')) localStorage.setItem('metroweb:visitor', v);
    return json;
  }
  const proxy = (settings.get('proxy') || '').replace(/\/+$/, '');
  if (!proxy) throw new ProxyMissingError('Aucun proxy configuré');
  const res = await fetch(`${proxy}/youtubei/v1/${endpoint}?prettyPrint=false`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ context: { client: locale() }, ...body }),
  });
  if (!res.ok) throw new Error(`YouTube Music a répondu ${res.status}`);
  const json = await res.json();
  const v = json.responseContext?.visitorData;
  if (v && !localStorage.getItem('metroweb:visitor')) localStorage.setItem('metroweb:visitor', v);
  return json;
}

/* ---------- utilitaires d'analyse ---------- */

const text = (t) => (t?.runs ? t.runs.map((r) => r.text).join('') : t?.simpleText ?? '');

function bestThumb(node, size = 544) {
  const list =
    node?.musicThumbnailRenderer?.thumbnail?.thumbnails ||
    node?.croppedSquareThumbnailRenderer?.thumbnail?.thumbnails ||
    node?.thumbnail?.thumbnails ||
    node?.thumbnails ||
    findKey(node, 'thumbnails');
  if (!Array.isArray(list) || !list.length) return '';
  let url = list[list.length - 1].url || '';
  if (url.startsWith('//')) url = 'https:' + url;
  // Les miniatures googleusercontent acceptent une taille arbitraire.
  return url.replace(/=w\d+-h\d+/, `=w${size}-h${size}`);
}

function findKey(obj, key, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 12) return undefined;
  if (key in obj) return obj[key];
  for (const v of Object.values(obj)) {
    const r = findKey(v, key, depth + 1);
    if (r !== undefined) return r;
  }
  return undefined;
}

function* walk(obj, depth = 0) {
  if (!obj || typeof obj !== 'object' || depth > 40) return;
  yield obj;
  for (const v of Object.values(obj)) yield* walk(v, depth + 1);
}

const PAGE_TYPES = {
  MUSIC_PAGE_TYPE_ALBUM: 'album',
  MUSIC_PAGE_TYPE_AUDIOBOOK: 'album',
  MUSIC_PAGE_TYPE_PLAYLIST: 'playlist',
  MUSIC_PAGE_TYPE_ARTIST: 'artist',
  MUSIC_PAGE_TYPE_USER_CHANNEL: 'artist',
  MUSIC_PAGE_TYPE_LIBRARY_ARTIST: 'artist',
  MUSIC_PAGE_TYPE_PODCAST_SHOW_DETAIL_PAGE: 'playlist',
};

function pageType(endpoint) {
  const pt = endpoint?.browseEndpoint?.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType;
  return PAGE_TYPES[pt];
}

function artistsFromRuns(runs = []) {
  const out = [];
  for (const r of runs) {
    const t = pageType(r.navigationEndpoint);
    if (t === 'artist') out.push({ name: r.text, id: r.navigationEndpoint.browseEndpoint.browseId });
  }
  return out;
}

const DURATION_RE = /^\d+(:\d{2}){1,2}$/;
const toSeconds = (s) => (s ? s.split(':').reduce((a, b) => a * 60 + Number(b), 0) : 0);

function cleanSubtitle(runs = []) {
  // Retire le type (« Titre », « Vidéo »…) en tête et les séparateurs « • ».
  const parts = runs.map((r) => r.text).join('').split(' • ').map((s) => s.trim()).filter(Boolean);
  return parts;
}

function parseResponsive(r, ctx = {}) {
  const cols = (r.flexColumns || []).map((c) => c.musicResponsiveListItemFlexColumnRenderer?.text);
  const titleRuns = cols[0]?.runs || [];
  const title = text(cols[0]);
  if (!title) return null;
  const subRuns = cols.slice(1).flatMap((c, i) => (i > 0 && c?.runs ? [{ text: ' • ' }, ...c.runs] : c?.runs || []));
  const fixed = r.fixedColumns?.[0]?.musicResponsiveListItemFixedColumnRenderer?.text;
  const overlayVid =
    r.overlay?.musicItemThumbnailOverlayRenderer?.content?.musicPlayButtonRenderer?.playNavigationEndpoint?.watchEndpoint?.videoId;
  const videoId = r.playlistItemData?.videoId || titleRuns[0]?.navigationEndpoint?.watchEndpoint?.videoId || overlayVid;
  const parts = cleanSubtitle(subRuns);
  const durText = text(fixed) || parts.find((p) => DURATION_RE.test(p)) || '';
  const subtitleParts = parts.filter((p) => !DURATION_RE.test(p));
  const artists = artistsFromRuns(subRuns);

  if (videoId) {
    return {
      type: 'song',
      id: videoId,
      title,
      artists: artists.length ? artists : ctx.artists || [],
      subtitle: subtitleParts.join(' • ') || ctx.subtitle || '',
      album: subRuns.filter((x) => pageType(x.navigationEndpoint) === 'album').map((x) => ({ name: x.text, id: x.navigationEndpoint.browseEndpoint.browseId }))[0] || ctx.album,
      thumb: bestThumb(r.thumbnail, 226) || ctx.thumb || '',
      duration: toSeconds(durText),
    };
  }
  const nav = r.navigationEndpoint;
  const t = pageType(nav);
  if (!t) return null;
  return {
    type: t,
    id: nav.browseEndpoint.browseId,
    title,
    subtitle: subtitleParts.join(' • '),
    thumb: bestThumb(r.thumbnail, 400),
  };
}

function parseTwoRow(r) {
  const nav = r.navigationEndpoint;
  const title = text(r.title);
  const subtitle = cleanSubtitle(r.subtitle?.runs).join(' • ');
  const thumb = bestThumb(r.thumbnailRenderer, 544);
  const vid = nav?.watchEndpoint?.videoId;
  if (vid) {
    return { type: 'song', id: vid, title, subtitle, artists: artistsFromRuns(r.subtitle?.runs), thumb, duration: 0 };
  }
  const t = pageType(nav);
  if (!t) return null;
  return { type: t, id: nav.browseEndpoint.browseId, title, subtitle, thumb };
}

function parseItem(node, ctx) {
  if (node.musicResponsiveListItemRenderer) return parseResponsive(node.musicResponsiveListItemRenderer, ctx);
  if (node.musicTwoRowItemRenderer) return parseTwoRow(node.musicTwoRowItemRenderer);
  if (node.playlistPanelVideoRenderer) return parsePanel(node.playlistPanelVideoRenderer);
  return null;
}

function parseCardShelf(c) {
  // « Meilleur résultat » de la recherche.
  const nav = c.title?.runs?.[0]?.navigationEndpoint || c.onTap;
  const vid = nav?.watchEndpoint?.videoId;
  const t = vid ? 'song' : pageType(nav);
  if (!t) return null;
  return {
    type: t,
    id: vid || nav.browseEndpoint.browseId,
    title: text(c.title),
    subtitle: cleanSubtitle(c.subtitle?.runs).join(' • '),
    artists: artistsFromRuns(c.subtitle?.runs),
    thumb: bestThumb(c.thumbnail, 544),
    duration: 0,
  };
}

function shelves(json, ctx) {
  const out = [];
  for (const node of walk(json)) {
    const shelf = node.musicCarouselShelfRenderer || node.musicShelfRenderer || node.musicPlaylistShelfRenderer;
    if (node.musicCardShelfRenderer) {
      const card = node.musicCardShelfRenderer;
      const top = parseCardShelf(card);
      const sub = (card.contents || []).map((n) => parseItem(n, ctx)).filter(Boolean);
      if (top) out.push({ title: text(card.header?.musicCardShelfHeaderBasicRenderer?.title) || 'Meilleur résultat', layout: 'top', items: [top, ...sub] });
      continue;
    }
    // Nouveau format de recherche : un itemSectionRenderer par résultat, à regrouper.
    if (node.itemSectionRenderer && Array.isArray(node.itemSectionRenderer.contents)) {
      const items = node.itemSectionRenderer.contents.map((n) => parseItem(n, ctx)).filter(Boolean);
      if (items.length) {
        const last = out[out.length - 1];
        if (last?.loose) last.items.push(...items);
        else out.push({ title: 'Résultats', layout: 'list', items, loose: true });
      }
      continue;
    }
    if (!shelf || !Array.isArray(shelf.contents)) continue;
    const header = shelf.header?.musicCarouselShelfBasicHeaderRenderer || shelf.header?.musicImmersiveCarouselShelfBasicHeaderRenderer;
    const title = text(header?.title) || text(shelf.title) || '';
    const items = shelf.contents.map((n) => parseItem(n, ctx)).filter(Boolean);
    if (!items.length) continue;
    const moreNav = header?.moreContentButton?.buttonRenderer?.navigationEndpoint || shelf.bottomEndpoint || header?.title?.runs?.[0]?.navigationEndpoint;
    out.push({
      title,
      // Carrousel de vignettes, grille « choix rapides » (lignes dans un carrousel) ou liste.
      layout: !node.musicCarouselShelfRenderer ? 'list' : shelf.contents[0]?.musicResponsiveListItemRenderer ? 'grid' : 'carousel',
      items,
      more: moreNav?.browseEndpoint ? { id: moreNav.browseEndpoint.browseId, params: moreNav.browseEndpoint.params } : null,
    });
  }
  return out;
}

function parsePanel(p) {
  if (!p.videoId) return null;
  const runs = p.longBylineText?.runs || [];
  return {
    type: 'song',
    id: p.videoId,
    title: text(p.title),
    artists: artistsFromRuns(runs),
    subtitle: cleanSubtitle(runs)[0] || '',
    thumb: bestThumb(p.thumbnail, 226),
    duration: toSeconds(text(p.lengthText)),
  };
}

/* ---------- API publique ---------- */

export async function home(continuation) {
  if (continuation && !localStorage.getItem('metroweb:visitor')) await call('browse', { browseId: 'FEmusic_home' });
  const raw = continuation
    ? await call('browse', { continuation })
    : await call('browse', { browseId: 'FEmusic_home' });
  const json = raw.continuationContents || raw;
  const chips = [];
  for (const node of walk(json)) {
    const c = node.chipCloudChipRenderer;
    if (c?.navigationEndpoint?.browseEndpoint) chips.push({ title: text(c.text), id: c.navigationEndpoint.browseEndpoint.browseId, params: c.navigationEndpoint.browseEndpoint.params });
  }
  const cont = findKey(json, 'nextContinuationData')?.continuation || findKey(json, 'continuationCommand')?.token;
  return { chips, shelves: shelves(json), continuation: cont };
}

export async function browseRaw(browseId, params) {
  const json = await call('browse', { browseId, ...(params ? { params } : {}) });
  return { shelves: shelves(json) };
}

export async function search(query, filter = 'all') {
  const params = SEARCH_FILTERS[filter];
  const json = await call('search', { query, ...(params ? { params } : {}) });
  return shelves(json);
}

export async function suggestions(input) {
  const json = await call('music/get_search_suggestions', { input });
  const out = [];
  for (const node of walk(json)) {
    if (node.searchSuggestionRenderer) out.push(text(node.searchSuggestionRenderer.suggestion));
  }
  return out.slice(0, 8);
}

function headerOf(json) {
  for (const node of walk(json)) {
    const h = node.musicResponsiveHeaderRenderer || node.musicDetailHeaderRenderer || node.musicEditablePlaylistDetailHeaderRenderer?.header?.musicResponsiveHeaderRenderer;
    if (h) {
      const strap = h.straplineTextOne?.runs || [];
      return {
        title: text(h.title),
        subtitle: [text(h.subtitle), text(h.secondSubtitle)].filter(Boolean).join(' • '),
        artists: artistsFromRuns(strap.length ? strap : h.subtitle?.runs),
        author: text(h.straplineTextOne),
        description: text(h.description?.musicDescriptionShelfRenderer?.description || h.description),
        thumb: bestThumb(h.thumbnail, 720),
      };
    }
    const im = node.musicImmersiveHeaderRenderer || node.musicVisualHeaderRenderer;
    if (im) {
      return {
        title: text(im.title),
        subtitle: text(im.subscriptionButton?.subscribeButtonRenderer?.subscriberCountText) || text(im.monthlyListenerCount),
        description: text(im.description),
        thumb: bestThumb(im.thumbnail || im.foregroundThumbnail, 720),
        artists: [],
      };
    }
  }
  return { title: '', subtitle: '', thumb: '', artists: [] };
}

export async function collection(browseId) {
  // Albums (MPRE…) et playlists (VL…).
  const json = await call('browse', { browseId });
  const header = headerOf(json);
  const ctx = { thumb: header.thumb.replace(/=w\d+-h\d+/, '=w226-h226'), artists: header.artists, subtitle: header.author, album: browseId.startsWith('MPRE') ? { name: header.title, id: browseId } : undefined };
  const all = shelves(json, ctx);
  const main = all.find((s) => s.items.some((i) => i.type === 'song')) || { items: [] };
  const tracks = main.items.filter((i) => i.type === 'song');
  let cont = findKey(json, 'continuationCommand')?.token || findKey(json, 'nextContinuationData')?.continuation;
  // Les longues playlists sont paginées : on charge jusqu'à ~1000 titres.
  for (let i = 0; cont && i < 10; i++) {
    const more = await call('browse', { continuation: cont });
    for (const node of walk(more)) {
      if (node.musicResponsiveListItemRenderer) {
        const s = parseResponsive(node.musicResponsiveListItemRenderer, ctx);
        if (s?.type === 'song') tracks.push(s);
      }
    }
    cont = findKey(more, 'continuationCommand')?.token || findKey(more, 'nextContinuationData')?.continuation;
  }
  const others = all.filter((s) => s !== main);
  return { header, tracks, others };
}

export async function artist(browseId) {
  const json = await call('browse', { browseId });
  return { header: headerOf(json), shelves: shelves(json) };
}

export async function radio(videoId, playlistId) {
  const json = await call('next', {
    videoId,
    playlistId: playlistId || `RDAMVM${videoId}`,
    isAudioOnly: true,
    enablePersistentPlaylistPanel: true,
    tunerSettingValue: 'AUTOMIX_SETTING_NORMAL',
  });
  const items = [];
  for (const node of walk(json)) {
    if (node.playlistPanelVideoRenderer) {
      const s = parsePanel(node.playlistPanelVideoRenderer);
      if (s) items.push(s);
    }
  }
  // Onglet paroles fourni par YouTube Music (MPLYt…).
  let lyricsId;
  for (const node of walk(json)) {
    const id = node.tabRenderer?.endpoint?.browseEndpoint?.browseId;
    if (id?.startsWith('MPLY')) lyricsId = id;
  }
  return { items, lyricsId };
}

export async function ytLyrics(lyricsId) {
  const json = await call('browse', { browseId: lyricsId });
  for (const node of walk(json)) {
    if (node.musicDescriptionShelfRenderer) return text(node.musicDescriptionShelfRenderer.description);
  }
  return '';
}

/** Paroles via LRCLIB (également utilisé par Metrolist) : on préfère toujours une version synchronisée. */
const cleanTitle = (t = '') =>
  t.replace(/\s*[([][^)\]]*(feat|ft\.|with|avec|prod|remix|version|clip|audio|lyrics?|paroles?|official)[^)\]]*[)\]]/gi, '')
    .replace(/\s+(feat\.?|ft\.?)\s.*$/i, '').replace(/^[\p{L}]\.\s+(?=\S)/u, '').trim();
const norm = (t = '') => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

export async function lrclib(song) {
  const artists = (song.artists?.length ? song.artists.map((a) => a.name) : [song.subtitle?.split(' • ')[0] || '']).filter(Boolean);
  const title = cleanTitle(song.title);
  const dur = song.duration || 0;
  // Une seconde tentative si le réseau flanche (404 = vraiment absent, pas de nouvel essai).
  const get = async (url, tries = 2) => {
    try {
      const r = await fetch(url);
      if (r.ok) return await r.json();
      if (r.status === 404 || tries <= 1) return null;
    } catch {
      if (tries <= 1) return null;
    }
    await new Promise((res) => setTimeout(res, 600));
    return get(url, tries - 1);
  };
  // 1) Correspondance exacte (titre, artiste, durée).
  const q = new URLSearchParams({ track_name: title, artist_name: artists[0] || '' });
  if (dur) q.set('duration', String(Math.round(dur)));
  const exact = await get(`https://lrclib.net/api/get?${q}`);
  if (exact?.syncedLyrics) return exact;
  // 2) Recherche plus large : on garde le meilleur résultat synchronisé (même titre, artiste et durée proches).
  const queries = [
    { track_name: title, artist_name: artists[0] || '' },
    ...artists.slice(1, 3).map((a) => ({ track_name: title, artist_name: a })),
    { q: `${title} ${artists[0] || ''}` },
  ];
  const seen = new Map();
  for (const params of queries) {
    const list = await get(`https://lrclib.net/api/search?${new URLSearchParams(params)}`);
    for (const r of list || []) seen.set(r.id, r);
    if ([...seen.values()].some((r) => r.syncedLyrics && norm(cleanTitle(r.trackName)) === norm(title))) break;
  }
  const want = norm(title);
  const names = artists.map(norm);
  const score = (r) => {
    let sc = 0;
    if (norm(cleanTitle(r.trackName)) === want) sc += 4;
    else if (norm(r.trackName).includes(want)) sc += 2;
    else return -1;
    if (names.some((n) => n && norm(r.artistName).includes(n))) sc += 3;
    if (dur && r.duration) sc += Math.abs(r.duration - dur) <= 3 ? 2 : Math.abs(r.duration - dur) <= 10 ? 1 : -2;
    return sc;
  };
  const ranked = [...seen.values()].map((r) => [score(r), r]).filter(([sc]) => sc >= 5).sort((x, y) => y[0] - x[0]);
  return ranked.find(([, r]) => r.syncedLyrics)?.[1] || exact || ranked.find(([, r]) => r.plainLyrics)?.[1] || null;
}

export function parseLrc(lrc) {
  const lines = [];
  for (const raw of lrc.split('\n')) {
    const m = [...raw.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g)];
    const t = raw.replace(/\[[^\]]*\]/g, '').trim();
    for (const x of m) lines.push({ time: Number(x[1]) * 60 + Number(x[2]), text: t });
  }
  return lines.sort((a, b) => a.time - b.time);
}

export const _test = { shelves, headerOf, parseResponsive, parseTwoRow, parsePanel };
