// Proxy pour MetroWeb — à déployer gratuitement sur Cloudflare Workers.
//
//  POST /youtubei/v1/*   relaie l'API InnerTube de music.youtube.com (recherche, pages…)
//  GET  /audio/<videoId> fournit l'audio du titre (AAC/m4a) pour une écoute écran verrouillé.
//                        Ajoutez ?info=1 pour voir le diagnostic au lieu du son.
//
// Variable optionnelle ALLOWED_ORIGIN : l'origine de votre PWA
// (ex. https://votre-pseudo.github.io) pour que personne d'autre n'utilise votre proxy.

const UPSTREAM = 'https://music.youtube.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

// Client « visionOS 0.1 » repris de Metrolist (innertubex) : il renvoie des liens audio
// directs, sans signature chiffrée ni jeton PO, à condition de fournir un visitorData.
const VISION = {
  clientName: 'VISIONOS',
  clientVersion: '0.1',
  osName: 'VISION_OS',
  osVersion: '1.3',
  deviceMake: 'Apple',
  deviceModel: 'RealityDevice14,1',
  platform: 'MOBILE',
};
const VISION_UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_6) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Safari/605.1.15';

// Caches propres à l'instance du worker (perdus à son redémarrage, ce n'est pas grave).
let visitorCache = null;
const streamCache = new Map(); // videoId -> { url, mime, length, expires }

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get('origin') || '';
    const allowed = env?.ALLOWED_ORIGIN;
    const allowOrigin = allowed ? (origin === allowed ? origin : '') : '*';
    const cors = {
      'access-control-allow-origin': allowOrigin,
      'access-control-allow-methods': 'GET, POST, OPTIONS',
      'access-control-allow-headers': 'content-type, range',
      'access-control-expose-headers': 'content-length, content-range, accept-ranges',
      'access-control-max-age': '86400',
      vary: 'origin',
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });

    if (request.method === 'GET' && url.pathname.startsWith('/audio/')) {
      // Le lecteur audio de l'iPhone n'envoie ni Origin ni Referer : on ne refuse que
      // les requêtes qui annoncent explicitement une autre origine.
      const from = origin || refererOrigin(request.headers.get('referer'));
      if (allowed && from && from !== allowed) return new Response('Origine non autorisée', { status: 403, headers: cors });
      return audio(request, url, cors);
    }

    if (allowed && origin !== allowed) return new Response('Origine non autorisée', { status: 403, headers: cors });

    if (request.method !== 'POST' || !url.pathname.startsWith('/youtubei/v1/')) {
      return new Response('MetroWeb proxy OK', { status: url.pathname === '/' ? 200 : 404, headers: cors });
    }

    const body = await request.text();
    let clientVersion = '';
    try {
      clientVersion = JSON.parse(body)?.context?.client?.clientVersion || '';
    } catch {
      return new Response('JSON invalide', { status: 400, headers: cors });
    }

    const upstream = await fetch(UPSTREAM + url.pathname + url.search, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'user-agent': UA,
        origin: UPSTREAM,
        referer: UPSTREAM + '/',
        'x-origin': UPSTREAM,
        'x-youtube-client-name': '67', // WEB_REMIX
        'x-youtube-client-version': clientVersion,
      },
      body,
    });

    return new Response(upstream.body, {
      status: upstream.status,
      headers: { ...cors, 'content-type': upstream.headers.get('content-type') || 'application/json' },
    });
  },
};

function refererOrigin(ref) {
  try {
    return ref ? new URL(ref).origin : '';
  } catch {
    return '';
  }
}

/* ---------- audio direct ---------- */

async function getVisitor(hint) {
  if (hint) return hint;
  if (visitorCache) return visitorCache;
  const r = await fetch(UPSTREAM + '/youtubei/v1/browse?prettyPrint=false', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'user-agent': UA, origin: UPSTREAM, referer: UPSTREAM + '/' },
    body: JSON.stringify({ context: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20251210.03.00' } }, browseId: 'FEmusic_home' }),
  });
  visitorCache = (await r.json())?.responseContext?.visitorData || null;
  return visitorCache;
}

async function resolve(videoId, visitorHint) {
  const visitorData = await getVisitor(visitorHint);
  const r = await fetch(UPSTREAM + '/youtubei/v1/player?prettyPrint=false', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'user-agent': VISION_UA,
      origin: UPSTREAM,
      referer: UPSTREAM + '/',
      'x-youtube-client-name': '101',
      'x-youtube-client-version': VISION.clientVersion,
      ...(visitorData ? { 'x-goog-visitor-id': visitorData } : {}),
    },
    body: JSON.stringify({
      context: { client: { ...VISION, ...(visitorData ? { visitorData } : {}) } },
      videoId,
      contentCheckOk: true,
      racyCheckOk: true,
    }),
  });
  const json = await r.json();
  const status = json?.playabilityStatus?.status;
  if (status !== 'OK') throw new Error(`Lecture refusée par YouTube : ${status} ${json?.playabilityStatus?.reason || ''}`.trim());
  const formats = (json.streamingData?.adaptiveFormats || []).filter((f) => f.url && f.mimeType?.startsWith('audio/'));
  // AAC 128 kb/s (itag 140) : lu partout, y compris sur iPhone.
  const f = formats.find((x) => x.itag === 140) || formats.find((x) => x.mimeType.startsWith('audio/mp4')) || formats[0];
  if (!f) throw new Error('Aucun flux audio direct');
  const expires = Number(new URL(f.url).searchParams.get('expire') || 0) * 1000 || Date.now() + 3 * 3600e3;
  const s = { url: f.url, mime: f.mimeType.split(';')[0], length: Number(f.contentLength) || 0, itag: f.itag, expires };
  streamCache.set(videoId, s);
  if (streamCache.size > 200) streamCache.delete(streamCache.keys().next().value);
  return s;
}

async function fetchRange(s, range) {
  return fetch(s.url, {
    headers: {
      'user-agent': VISION_UA,
      range: range || 'bytes=0-',
      origin: UPSTREAM,
      referer: UPSTREAM + '/',
    },
  });
}

async function audio(request, url, cors) {
  const videoId = url.pathname.split('/')[2];
  if (!/^[\w-]{11}$/.test(videoId)) return new Response('Identifiant invalide', { status: 400, headers: cors });
  const visitor = url.searchParams.get('vd') || '';
  const range = request.headers.get('range');

  try {
    let s = streamCache.get(videoId);
    if (!s || s.expires - Date.now() < 60e3) s = await resolve(videoId, visitor);
    let up = await fetchRange(s, range);
    // Lien expiré ou lié à une autre adresse IP du réseau Cloudflare : on le redemande une fois.
    if (up.status === 403 || up.status === 410) {
      s = await resolve(videoId, visitor);
      up = await fetchRange(s, range);
    }

    if (url.searchParams.has('info')) {
      return Response.json(
        { ok: up.ok, upstreamStatus: up.status, itag: s.itag, mime: s.mime, length: s.length, host: new URL(s.url).hostname },
        { headers: cors },
      );
    }
    if (!up.ok) return new Response(`Flux audio refusé (${up.status})`, { status: 502, headers: cors });

    const headers = { ...cors, 'content-type': s.mime || 'audio/mp4', 'accept-ranges': 'bytes', 'cache-control': 'private, max-age=3600' };
    for (const h of range ? ['content-length', 'content-range'] : ['content-length']) {
      const v = up.headers.get(h);
      if (v) headers[h] = v;
    }
    // Sans en-tête Range, le navigateur attend une réponse complète (200).
    return new Response(up.body, { status: range ? up.status : 200, headers });
  } catch (e) {
    if (url.searchParams.has('info')) return Response.json({ ok: false, error: e.message }, { headers: cors });
    return new Response(e.message, { status: 502, headers: cors });
  }
}
