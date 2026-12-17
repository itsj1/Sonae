// Proxy CORS minimal pour MetroWeb — à déployer gratuitement sur Cloudflare Workers.
// Il ne relaie QUE les appels POST vers https://music.youtube.com/youtubei/v1/*.
//
// Variable optionnelle ALLOWED_ORIGIN : l'origine de votre PWA
// (ex. https://votre-pseudo.github.io) pour que personne d'autre n'utilise votre proxy.

const UPSTREAM = 'https://music.youtube.com';
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';

export default {
  async fetch(request, env) {
    const origin = request.headers.get('origin') || '';
    const allowed = env?.ALLOWED_ORIGIN;
    const allowOrigin = allowed ? (origin === allowed ? origin : '') : '*';
    const cors = {
      'access-control-allow-origin': allowOrigin,
      'access-control-allow-methods': 'POST, OPTIONS',
      'access-control-allow-headers': 'content-type',
      'access-control-max-age': '86400',
      vary: 'origin',
    };

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (allowed && origin !== allowed) return new Response('Origine non autorisée', { status: 403, headers: cors });

    const url = new URL(request.url);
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
