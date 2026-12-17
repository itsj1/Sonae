import * as api from './api.js';
import * as player from './player.js';
import { state } from './player.js';
import { settings, library, onLibraryChange } from './store.js';

const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');

/* ---------- icônes ---------- */
const I = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  pause: '<svg viewBox="0 0 24 24"><path d="M6 19h4V5H6zm8-14v14h4V5z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M10.6 9.2 5.4 4 4 5.4l5.2 5.2zM14.5 4l2 2L4 18.6 5.4 20 18 7.5l2 2V4zm.3 9.4-1.4 1.4 3.1 3.1-2 2.1H20v-5.5l-2 2z"/></svg>',
  repeat: '<svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2z"/></svg>',
  repeatOne: '<svg viewBox="0 0 24 24"><path d="M7 7h10v3l4-4-4-4v3H5v6h2zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2zm-4-2V9h-1l-2 1v1h1.5v4z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M16.5 3A5.5 5.5 0 0 0 12 5.1 5.5 5.5 0 0 0 2 8.5c0 3.8 3.4 6.9 8.6 11.5L12 21.4l1.4-1.3C18.6 15.4 22 12.3 22 8.5A5.5 5.5 0 0 0 16.5 3zm-4.4 15.6-.1.1-.1-.1C7.1 14.2 4 11.4 4 8.5 4 6.5 5.5 5 7.5 5c1.5 0 3 1 3.6 2.4h1.9C13.5 6 15 5 16.5 5c2 0 3.5 1.5 3.5 3.5 0 2.9-3.1 5.7-7.9 10.1z"/></svg>',
  heartOn: '<svg viewBox="0 0 24 24"><path d="m12 21.4-1.4-1.3C5.4 15.4 2 12.3 2 8.5A5.5 5.5 0 0 1 12 5.1 5.5 5.5 0 0 1 22 8.5c0 3.8-3.4 6.9-8.6 11.6z"/></svg>',
  more: '<svg viewBox="0 0 24 24"><path d="M12 8a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm0 2a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm0 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4z"/></svg>',
  next: '<svg viewBox="0 0 24 24"><path d="M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v8l6-4z"/></svg>',
  queue: '<svg viewBox="0 0 24 24"><path d="M3 10h11v2H3zm0-4h11v2H3zm0 8h7v2H3zm13-1v-3h2v3h3v2h-3v3h-2v-3h-3v-2z"/></svg>',
  plist: '<svg viewBox="0 0 24 24"><path d="M14 10H3v2h11zm0-4H3v2h11zm4 8v-4h-2v4h-4v2h4v4h2v-4h4v-2zM3 16h7v-2H3z"/></svg>',
  radio: '<svg viewBox="0 0 24 24"><path d="M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4zM7.8 7.8a6 6 0 0 0 0 8.4l1.4-1.4a4 4 0 0 1 0-5.6zm8.4 0-1.4 1.4a4 4 0 0 1 0 5.6l1.4 1.4a6 6 0 0 0 0-8.4zM5 5a10 10 0 0 0 0 14l1.4-1.4a8 8 0 0 1 0-11.2zm14 0-1.4 1.4a8 8 0 0 1 0 11.2L19 19A10 10 0 0 0 19 5z"/></svg>',
  person: '<svg viewBox="0 0 24 24"><path d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm0 2c-2.7 0-8 1.3-8 4v2h16v-2c0-2.7-5.3-4-8-4z"/></svg>',
  album: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 14.5a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9zm0-5.5a1 1 0 1 0 0 2 1 1 0 0 0 0-2z"/></svg>',
  share: '<svg viewBox="0 0 24 24"><path d="M18 16a3 3 0 0 0-2 .8L8.9 12.7a3 3 0 0 0 0-1.4L16 7.2A3 3 0 1 0 15 5l.1.7L8 9.8a3 3 0 1 0 0 4.4l7.1 4.2-.1.6a3 3 0 1 0 3-3z"/></svg>',
  trash: '<svg viewBox="0 0 24 24"><path d="M6 19a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2V7H6zM19 4h-3.5l-1-1h-5l-1 1H5v2h14z"/></svg>',
  bookmark: '<svg viewBox="0 0 24 24"><path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2zm0 15-5-2.2L7 18V5h10z"/></svg>',
  bookmarkOn: '<svg viewBox="0 0 24 24"><path d="M17 3H7a2 2 0 0 0-2 2v16l7-3 7 3V5a2 2 0 0 0-2-2z"/></svg>',
  video: '<svg viewBox="0 0 24 24"><path d="M17 10.5V7a1 1 0 0 0-1-1H4a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-3.5l4 4v-11z"/></svg>',
  history: '<svg viewBox="0 0 24 24"><path d="M13 3a9 9 0 0 0-9 9H1l4 4 4-4H6a7 7 0 1 1 2 4.9l-1.4 1.4A9 9 0 1 0 13 3zm-1 5v5l4.3 2.5.7-1.2-3.5-2.1V8z"/></svg>',
  drag: '<svg viewBox="0 0 24 24"><path d="M3 15h18v-2H3zm0 4h18v-2H3zm0-8h18V9H3zm0-6v2h18V5z"/></svg>',
  edit: '<svg viewBox="0 0 24 24"><path d="M3 17.3V21h3.8L17.8 9.9 14 6.2zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.7 3.7z"/></svg>',
};

/* ---------- utilitaires ---------- */
const esc = (s = '') => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const fmt = (sec) => {
  sec = Math.max(0, Math.floor(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}` : `${m}:${String(s).padStart(2, '0')}`;
};
const artistLine = (s) => (s.artists?.length ? s.artists.map((a) => a.name).join(', ') : s.subtitle || '');

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2600);
}

function routeFor(item) {
  if (item.type === 'artist') return `#/artist/${encodeURIComponent(item.id)}`;
  if (item.type === 'album' || item.type === 'playlist') return `#/collection/${encodeURIComponent(item.id)}`;
  return null;
}

// Registre des éléments affichés pour retrouver l'objet à partir d'un clic.
let registry = [];
const reg = (item) => registry.push(item) - 1;

function rowHTML(item, { num, showThumb = true, extra = '' } = {}) {
  const i = reg(item);
  const playing = item.type === 'song' && state.current?.id === item.id ? ' playing' : '';
  const sub = item.type === 'song' ? artistLine(item) : item.subtitle;
  return `<div class="row ${item.type}${playing}" data-i="${i}">
    ${num != null ? `<span class="num">${num}</span>` : ''}
    ${showThumb ? `<img loading="lazy" src="${esc(item.thumb)}" alt="">` : ''}
    <div class="meta"><div class="t">${esc(item.title)}</div><div class="s">${esc(sub)}</div></div>
    ${item.duration ? `<span class="dur">${fmt(item.duration)}</span>` : ''}
    ${extra}
    <button class="icon-btn" data-more="${i}" aria-label="Options">${I.more}</button>
  </div>`;
}

function cardHTML(item) {
  const i = reg(item);
  return `<div class="card ${item.type}" data-i="${i}">
    <img loading="lazy" src="${esc(item.thumb)}" alt="">
    <div class="t">${esc(item.title)}</div><div class="s">${esc(item.subtitle || artistLine(item))}</div>
  </div>`;
}

function shelfHTML(sh) {
  const more = sh.more ? `<a href="#/more/${encodeURIComponent(sh.more.id)}${sh.more.params ? '?p=' + encodeURIComponent(sh.more.params) : ''}">Plus</a>` : '';
  const title = sh.title ? `<h2><span>${esc(sh.title)}</span>${more}</h2>` : '';
  if (sh.layout === 'top') {
    const it = sh.items[0];
    const i = reg(it);
    const rest = sh.items.slice(1).map((x) => rowHTML(x)).join('');
    return `<div class="section">${title}<div class="top-card ${it.type}" data-i="${i}"><img src="${esc(it.thumb)}" alt=""><div class="meta" style="min-width:0;flex:1"><div class="t">${esc(it.title)}</div><div class="s">${esc(it.subtitle)}</div></div>${it.type === 'song' ? `<button class="icon-btn" data-more="${i}">${I.more}</button>` : ''}</div>${rest}</div>`;
  }
  if (sh.layout === 'carousel') return `<div class="section">${title}<div class="carousel">${sh.items.map(cardHTML).join('')}</div></div>`;
  if (sh.layout === 'grid') return `<div class="section">${title}<div class="grid">${sh.items.map((x) => rowHTML(x)).join('')}</div></div>`;
  return `<div class="section">${title}${sh.items.map((x) => rowHTML(x)).join('')}</div>`;
}

const loading = () => '<div class="spinner"></div>';

function errorHTML(e) {
  if (e instanceof api.ProxyMissingError) {
    return `<div class="empty"><p><b>Configuration requise</b></p><p>Pour parler à YouTube Music, Sonae a besoin de l'adresse de votre proxy (gratuit, 2 minutes à déployer).</p><a class="btn primary" href="#/settings">Ouvrir les réglages</a></div>`;
  }
  return `<div class="empty"><p>Impossible de charger le contenu.</p><p class="s">${esc(e.message)}</p><button class="btn" onclick="location.reload()">Réessayer</button></div>`;
}

/* ---------- clics délégués ---------- */
view.addEventListener('click', (e) => {
  const more = e.target.closest('[data-more]');
  if (more) {
    e.stopPropagation();
    return openItemSheet(registry[+more.dataset.more], more.closest('[data-ctx]')?.dataset.ctx);
  }
  const el = e.target.closest('[data-i]');
  if (!el) return;
  const item = registry[+el.dataset.i];
  if (item.type === 'song') {
    const list = el.closest('[data-list]');
    if (list) {
      const songs = JSON.parse(list.dataset.list).map((k) => registry[k]);
      player.playList(songs, songs.indexOf(item));
    } else player.playRadio(item);
  } else location.hash = routeFor(item);
});

/* ---------- vues ---------- */

let homeCache = null;
async function viewHome(params) {
  setTitle('Sonae');
  const chip = params.get('chip');
  if (!chip && homeCache) return renderHome(homeCache, null);
  view.innerHTML = loading();
  try {
    const data = chip ? { ...(await api.browseRaw('FEmusic_home', chip)), chips: homeCache?.chips || [] } : await api.home();
    if (!chip) homeCache = data;
    renderHome(data, chip);
  } catch (e) {
    view.innerHTML = errorHTML(e);
  }
}

function renderHome(data, chip) {
  registry = [];
  const chips = data.chips?.length
    ? `<div class="chips">${data.chips.map((c) => `<a class="chip ${c.params === chip ? 'on' : ''}" href="${c.params === chip ? '#/' : '#/?chip=' + encodeURIComponent(c.params)}">${esc(c.title)}</a>`).join('')}</div>`
    : '';
  const hist = !chip && library.history().length
    ? shelfHTML({ title: 'Écoutés récemment', layout: 'carousel', items: library.history().slice(0, 15) })
    : '';
  view.innerHTML = chips + hist + data.shelves.map(shelfHTML).join('') + '<div id="home-more"></div>';
  if (!chip && data.continuation) infiniteHome(data);
}

function infiniteHome(data) {
  const sentinel = $('#home-more');
  const io = new IntersectionObserver(async ([e]) => {
    if (!e.isIntersecting || !data.continuation) return;
    io.disconnect();
    sentinel.innerHTML = loading();
    try {
      const more = await api.home(data.continuation);
      data.shelves.push(...more.shelves);
      data.continuation = more.continuation;
      sentinel.outerHTML = more.shelves.map(shelfHTML).join('') + '<div id="home-more"></div>';
      if (data.continuation) infiniteHome(data);
    } catch {
      sentinel.innerHTML = '';
    }
  }, { rootMargin: '600px' });
  io.observe(sentinel);
}

const FILTERS = [['all', 'Tout'], ['songs', 'Titres'], ['videos', 'Vidéos'], ['albums', 'Albums'], ['artists', 'Artistes'], ['playlists', 'Playlists']];
const recentSearches = () => JSON.parse(localStorage.getItem('metroweb:searches') || '[]');

async function viewSearch(params) {
  setTitle('Recherche');
  const q = params.get('q') || '';
  const f = params.get('f') || 'all';
  view.innerHTML = `<form class="searchbox" id="sf"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Titres, artistes, albums…" value="${esc(q)}"></form><ul class="suggest" id="sug"></ul><div id="results"></div>`;
  const input = $('#q');
  const sug = $('#sug');
  const go = (text) => {
    text = text.trim();
    if (!text) return;
    const list = [text, ...recentSearches().filter((x) => x !== text)].slice(0, 12);
    localStorage.setItem('metroweb:searches', JSON.stringify(list));
    location.hash = `#/search?q=${encodeURIComponent(text)}&f=${f}`;
  };
  $('#sf').onsubmit = (e) => {
    e.preventDefault();
    input.blur();
    go(input.value);
  };
  const showSug = (list, recent) => {
    sug.innerHTML = list.map((s) => `<li data-s="${esc(s)}">${recent ? I.history : '<svg viewBox="0 0 24 24"><path d="M15.5 14h-.8l-.3-.3A6.5 6.5 0 1 0 14 15.5l.3.3v.8l5 5 1.5-1.5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"/></svg>'}<span>${esc(s)}</span></li>`).join('');
  };
  sug.onclick = (e) => {
    const li = e.target.closest('li');
    if (li) go(li.dataset.s);
  };
  let t;
  input.oninput = () => {
    clearTimeout(t);
    const v = input.value.trim();
    if (!v) return showSug(recentSearches(), true);
    t = setTimeout(async () => {
      try {
        showSug(await api.suggestions(v));
      } catch {}
    }, 220);
  };
  if (!q) {
    showSug(recentSearches(), true);
    input.focus();
    return;
  }
  const res = $('#results');
  res.innerHTML = `<div class="chips">${FILTERS.map(([k, l]) => `<a class="chip ${k === f ? 'on' : ''}" href="#/search?q=${encodeURIComponent(q)}&f=${k}">${l}</a>`).join('')}</div>${loading()}`;
  try {
    const shelves = await api.search(q, f);
    registry = [];
    const chips = res.querySelector('.chips').outerHTML;
    res.innerHTML = chips + (shelves.length ? shelves.map(shelfHTML).join('') : '<div class="empty">Aucun résultat</div>');
  } catch (e) {
    res.innerHTML = errorHTML(e);
  }
}

function heroHTML(h, { artist = false } = {}) {
  return `<div class="hero ${artist ? 'artist' : ''}">
    <img src="${esc(h.thumb)}" alt="">
    <h2>${esc(h.title)}</h2>
    ${h.author ? `<div class="s">${esc(h.author)}</div>` : ''}
    ${h.subtitle ? `<div class="s">${esc(h.subtitle)}</div>` : ''}
    ${h.description ? `<div class="desc" onclick="this.classList.toggle('open')">${esc(h.description)}</div>` : ''}
  </div>`;
}

function listBlock(songs, { numbered = false, thumbs = true, ctx = '' } = {}) {
  const ids = songs.map((s) => reg(s));
  // On réutilise les mêmes index de registre pour la liste et les lignes.
  registry.length -= ids.length;
  const rows = songs.map((s, n) => rowHTML(s, { num: numbered ? n + 1 : null, showThumb: thumbs })).join('');
  return `<div data-list='${JSON.stringify(ids)}' ${ctx ? `data-ctx="${esc(ctx)}"` : ''}>${rows}</div>`;
}

async function viewCollection(id) {
  view.innerHTML = loading();
  let browseId = id;
  if (/^(PL|OLAK|RD|LM|FL)/.test(id)) browseId = 'VL' + id;
  try {
    const { header, tracks, others } = await api.collection(browseId);
    registry = [];
    setTitle(header.title);
    const isAlbum = browseId.startsWith('MPRE');
    const item = { type: isAlbum ? 'album' : 'playlist', id, title: header.title, subtitle: header.author || header.subtitle, thumb: header.thumb };
    const saved = library.isSaved(id);
    view.innerHTML = heroHTML(header) + `
      <div class="actions">
        <button class="btn primary" id="c-play">${I.play}Lecture</button>
        <button class="btn" id="c-shuffle">${I.shuffle}Aléatoire</button>
        <button class="icon-btn" id="c-save" aria-label="Enregistrer">${saved ? I.bookmarkOn : I.bookmark}</button>
        <button class="icon-btn" id="c-more" aria-label="Options">${I.more}</button>
      </div>
      ${tracks.length ? listBlock(tracks, { numbered: isAlbum, thumbs: !isAlbum }) : '<div class="empty">Aucun titre</div>'}
      ${others.map(shelfHTML).join('')}`;
    $('#c-play').onclick = () => player.playList(tracks, 0);
    $('#c-shuffle').onclick = () => player.playList(tracks, 0, { shuffle: true });
    $('#c-save').onclick = (e) => {
      const on = library.toggleSaved(item);
      e.currentTarget.innerHTML = on ? I.bookmarkOn : I.bookmark;
      toast(on ? 'Ajouté à la bibliothèque' : 'Retiré de la bibliothèque');
    };
    $('#c-more').onclick = () =>
      sheet(item, [
        [I.next, 'Lire ensuite', () => player.playNext(tracks)],
        [I.queue, 'Ajouter à la file', () => player.addToQueue(tracks)],
        [I.plist, 'Ajouter à une playlist', () => pickPlaylist(tracks)],
        [I.share, 'Partager', () => share(`https://music.youtube.com/${isAlbum ? 'browse/' + id : 'playlist?list=' + browseId.replace(/^VL/, '')}`, header.title)],
      ]);
  } catch (e) {
    view.innerHTML = errorHTML(e);
  }
}

async function viewArtist(id) {
  view.innerHTML = loading();
  try {
    const { header, shelves } = await api.artist(id);
    registry = [];
    setTitle(header.title);
    const songsShelf = shelves.find((s) => s.layout === 'list' && s.items.some((i) => i.type === 'song'));
    const songs = songsShelf?.items.filter((i) => i.type === 'song') || [];
    const item = { type: 'artist', id, title: header.title, subtitle: header.subtitle, thumb: header.thumb };
    const saved = library.isSaved(id);
    view.innerHTML = heroHTML(header, { artist: true }) + `
      <div class="actions">
        ${songs.length ? `<button class="btn primary" id="a-play">${I.shuffle}Aléatoire</button><button class="btn" id="a-radio">${I.radio}Radio</button>` : ''}
        <button class="icon-btn" id="a-save" aria-label="S'abonner">${saved ? I.bookmarkOn : I.bookmark}</button>
      </div>
      ${shelves.map((s) => (s === songsShelf ? `<div class="section"><h2><span>${esc(s.title)}</span>${s.more ? `<a href="#/collection/${encodeURIComponent(s.more.id)}">Tout voir</a>` : ''}</h2>${listBlock(songs)}</div>` : shelfHTML(s))).join('')}`;
    if (songs.length) {
      $('#a-play').onclick = () => player.playList(songs, 0, { shuffle: true });
      $('#a-radio').onclick = () => player.playRadio(songs[0]);
    }
    $('#a-save').onclick = (e) => {
      const on = library.toggleSaved(item);
      e.currentTarget.innerHTML = on ? I.bookmarkOn : I.bookmark;
      toast(on ? 'Artiste ajouté à la bibliothèque' : 'Artiste retiré');
    };
  } catch (e) {
    view.innerHTML = errorHTML(e);
  }
}

async function viewMore(id, params) {
  view.innerHTML = loading();
  try {
    if (/^(VL|PL|OLAK|MPRE|RD)/.test(id)) return viewCollection(id);
    const { shelves } = await api.browseRaw(id, params.get('p'));
    registry = [];
    setTitle(shelves[0]?.title || 'Plus');
    // Sur une page « Plus », on affiche les carrousels en grille verticale.
    view.innerHTML = shelves.map((s) => (s.layout === 'carousel' ? `<div class="section">${s.title ? `<h2>${esc(s.title)}</h2>` : ''}<div class="carousel" style="grid-auto-flow:row;grid-template-columns:repeat(auto-fill,minmax(148px,1fr))">${s.items.map(cardHTML).join('')}</div></div>` : shelfHTML(s))).join('') || '<div class="empty">Rien ici</div>';
  } catch (e) {
    view.innerHTML = errorHTML(e);
  }
}

function viewLibrary(params) {
  setTitle('Bibliothèque');
  const tab = params.get('t') || 'liked';
  const tabs = [['liked', 'Titres aimés'], ['playlists', 'Playlists'], ['saved', 'Enregistrés'], ['history', 'Historique']];
  registry = [];
  let body = '';
  if (tab === 'liked') {
    const liked = library.liked();
    body = liked.length
      ? `<div class="actions"><button class="btn primary" id="l-play">${I.play}Lecture</button><button class="btn" id="l-shuffle">${I.shuffle}Aléatoire</button></div>${listBlock(liked)}`
      : '<div class="empty">Appuyez sur ♥ pendant la lecture pour retrouver vos titres ici.</div>';
  } else if (tab === 'playlists') {
    const pls = library.playlists();
    body = `<div class="actions"><button class="btn primary" id="l-new">${I.plist}Nouvelle playlist</button></div>` +
      (pls.length
        ? pls.map((p) => `<a class="row" href="#/local/${p.id}"><img src="${esc(p.tracks[0]?.thumb || 'icons/icon-192.png')}" alt=""><div class="meta"><div class="t">${esc(p.name)}</div><div class="s">${p.tracks.length} titre${p.tracks.length > 1 ? 's' : ''}</div></div></a>`).join('')
        : '<div class="empty">Aucune playlist locale.</div>');
  } else if (tab === 'saved') {
    const saved = library.saved();
    body = saved.length ? saved.map((x) => rowHTML(x)).join('') : '<div class="empty">Enregistrez des albums, playlists et artistes avec l’icône marque-page.</div>';
  } else {
    const h = library.history();
    body = h.length ? `<div class="actions"><button class="btn" id="l-clear">${I.trash}Effacer l'historique</button></div>${listBlock(h)}` : '<div class="empty">Aucune écoute pour le moment.</div>';
  }
  view.innerHTML = `<div class="chips">${tabs.map(([k, l]) => `<a class="chip ${k === tab ? 'on' : ''}" href="#/library?t=${k}">${l}</a>`).join('')}</div>${body}`;
  $('#l-play') && ($('#l-play').onclick = () => player.playList(library.liked(), 0));
  $('#l-shuffle') && ($('#l-shuffle').onclick = () => player.playList(library.liked(), 0, { shuffle: true }));
  $('#l-clear') && ($('#l-clear').onclick = () => confirm('Effacer tout l’historique ?') && (library.clearHistory(), viewLibrary(params)));
  $('#l-new') && ($('#l-new').onclick = () => {
    const name = prompt('Nom de la playlist');
    if (name?.trim()) library.createPlaylist(name.trim()), viewLibrary(params);
  });
}

function viewLocal(id) {
  const p = library.playlist(id);
  if (!p) return (view.innerHTML = '<div class="empty">Playlist introuvable</div>');
  registry = [];
  setTitle(p.name);
  view.innerHTML = heroHTML({ title: p.name, subtitle: `${p.tracks.length} titres • ${fmt(p.tracks.reduce((a, t) => a + (t.duration || 0), 0))}`, thumb: p.tracks[0]?.thumb || 'icons/icon-512.png' }) + `
    <div class="actions">
      <button class="btn primary" id="p-play">${I.play}Lecture</button>
      <button class="btn" id="p-shuffle">${I.shuffle}Aléatoire</button>
      <button class="icon-btn" id="p-rename" aria-label="Renommer">${I.edit}</button>
      <button class="icon-btn" id="p-del" aria-label="Supprimer">${I.trash}</button>
    </div>
    ${p.tracks.length ? listBlock(p.tracks, { ctx: id }) : '<div class="empty">Ajoutez des titres avec le menu ⋮ d’une chanson.</div>'}`;
  $('#p-play').onclick = () => player.playList(p.tracks, 0);
  $('#p-shuffle').onclick = () => player.playList(p.tracks, 0, { shuffle: true });
  $('#p-rename').onclick = () => {
    const n = prompt('Nouveau nom', p.name);
    if (n?.trim()) library.renamePlaylist(id, n.trim()), viewLocal(id);
  };
  $('#p-del').onclick = () => {
    if (confirm(`Supprimer « ${p.name} » ?`)) library.deletePlaylist(id), (location.hash = '#/library?t=playlists');
  };
}

function viewSettings() {
  setTitle('Réglages');
  const proxy = settings.get('proxy');
  const nat = player.isNative;
  view.innerHTML = `
    ${nat ? '<div class="card-box"><h3>App iPhone</h3><p>L’iPhone contacte YouTube Music directement : aucun proxy n’est nécessaire, et la lecture continue écran verrouillé.</p></div>' : `<div class="card-box">
      <h3>Proxy YouTube Music</h3>
      <p>YouTube Music bloque les requêtes venant d’un autre site. Sonae passe donc par un mini-proxy gratuit que vous déployez sur Cloudflare Workers (instructions dans le README du dépôt, dossier <code>proxy/</code>).</p>
    </div>`}
    <form class="form" id="sf">
      ${nat ? '' : `<label>Adresse du proxy<input type="url" id="s-proxy" placeholder="https://metroweb-proxy.votre-nom.workers.dev" value="${esc(proxy)}"></label>`}
      <div class="actions" style="justify-content:flex-start;margin:0"><button class="btn primary">${nat ? 'Enregistrer' : 'Enregistrer et tester'}</button><span id="s-status" class="s"></span></div>
      <label>Langue des contenus <small>(vide = langue de l’appareil : ${esc(navigator.language)})</small><input type="text" id="s-hl" placeholder="ex. fr" value="${esc(settings.get('hl'))}"></label>
      <label>Pays <small>(vide = pays de l’appareil)</small><input type="text" id="s-gl" placeholder="ex. FR" value="${esc(settings.get('gl'))}"></label>
      <label class="switch">Radio automatique en fin de file <input type="checkbox" id="s-auto" ${state.autoplay ? 'checked' : ''}></label>
      ${nat ? '' : `<label class="switch"><span>Audio direct (expérimental) <small><br>Le son passe par votre proxy. Ne fonctionne pas si YouTube bloque l’hébergeur du proxy (cas de Cloudflare).</small></span> <input type="checkbox" id="s-direct" ${state.directAudio ? 'checked' : ''}></label>
      <label class="switch"><span>Garder l’écran allumé pendant la lecture <small><br>Solution la plus fiable si la musique se coupe quand le téléphone se verrouille.</small></span> <input type="checkbox" id="s-awake" ${state.keepScreenOn ? 'checked' : ''}></label>`}
    </form>
    <div class="card-box">
      <h3>Sauvegarde</h3>
      <p>Vos titres aimés, playlists et historique sont stockés uniquement sur cet appareil.</p>
      <div class="actions" style="justify-content:flex-start"><button class="btn" id="s-export">Exporter</button><button class="btn" id="s-import">Importer</button></div>
    </div>
    ${nat ? '' : `<div class="card-box">
      <h3>Installer sur l’écran d’accueil</h3>
      <p><b>Android (Chrome)</b> : menu ⋮ → « Ajouter à l’écran d’accueil » / « Installer l’application ».</p>
      <p><b>iPhone (Safari)</b> : bouton Partager → « Sur l’écran d’accueil ».</p>
      <p><b>Ordinateur (Chrome/Edge)</b> : icône d’installation dans la barre d’adresse.</p>
      ${deferredInstall ? '<div class="actions" style="justify-content:flex-start"><button class="btn primary" id="s-install">Installer maintenant</button></div>' : ''}
    </div>`}
    <div class="card-box">
      <h3>À propos</h3>
      <p>Sonae est un client non officiel inspiré de <a href="https://github.com/MetrolistGroup/Metrolist" style="text-decoration:underline">Metrolist</a>, distribué sous licence GPL-3.0. Lecture via le lecteur intégré de YouTube ; paroles synchronisées via LRCLIB.</p>
    </div>`;
  $('#sf').onsubmit = async (e) => {
    e.preventDefault();
    if ($('#s-proxy')) settings.set('proxy', $('#s-proxy').value.trim());
    settings.set('hl', $('#s-hl').value.trim());
    settings.set('gl', $('#s-gl').value.trim().toUpperCase());
    homeCache = null;
    const st = $('#s-status');
    st.textContent = 'Test…';
    try {
      const r = await api.suggestions('a');
      st.textContent = r.length ? '✅ Connexion OK' : '⚠️ Réponse vide';
    } catch (err) {
      st.textContent = '❌ ' + err.message;
    }
  };
  $('#s-auto').onchange = (e) => player.setAutoplay(e.target.checked);
  $('#s-direct') && ($('#s-direct').onchange = (e) => player.setDirectAudio(e.target.checked));
  $('#s-awake') && ($('#s-awake').onchange = (e) => player.setKeepScreenOn(e.target.checked));
  $('#s-export').onclick = () => {
    const blob = new Blob([library.export()], { type: 'application/json' });
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: 'metroweb-sauvegarde.json' });
    a.click();
  };
  $('#s-import').onclick = () => {
    const inp = Object.assign(document.createElement('input'), { type: 'file', accept: 'application/json' });
    inp.onchange = async () => {
      try {
        library.import(await inp.files[0].text());
        toast('Sauvegarde importée');
      } catch {
        toast('Fichier invalide');
      }
    };
    inp.click();
  };
  $('#s-install') && ($('#s-install').onclick = () => deferredInstall.prompt());
}

/* ---------- feuilles d'options ---------- */

function sheet(item, actions) {
  const s = $('#sheet');
  const back = $('#sheet-back');
  s.innerHTML = `<div class="head"><img src="${esc(item.thumb || 'icons/icon-192.png')}" alt=""><div style="min-width:0"><div class="t">${esc(item.title || item.name)}</div><div class="s">${esc(item.type === 'song' ? artistLine(item) : item.subtitle || '')}</div></div></div>` +
    actions.map(([icon, label], i) => `<button class="item" data-a="${i}">${icon}<span>${esc(label)}</span></button>`).join('');
  const close = () => ((s.hidden = true), (back.hidden = true));
  s.onclick = (e) => {
    const b = e.target.closest('[data-a]');
    if (!b) return;
    close();
    actions[+b.dataset.a][2]();
  };
  back.onclick = close;
  s.hidden = false;
  back.hidden = false;
}

function openItemSheet(item, localPlaylistId) {
  if (item.type !== 'song') {
    return sheet(item, [
      [I.album, 'Ouvrir', () => (location.hash = routeFor(item))],
      [library.isSaved(item.id) ? I.bookmarkOn : I.bookmark, library.isSaved(item.id) ? 'Retirer de la bibliothèque' : 'Ajouter à la bibliothèque', () => toast(library.toggleSaved(item) ? 'Ajouté' : 'Retiré')],
    ]);
  }
  const acts = [
    [I.radio, 'Lancer la radio', () => player.playRadio(item)],
    [I.next, 'Lire ensuite', () => (player.playNext(item), toast('Sera lu ensuite'))],
    [I.queue, 'Ajouter à la file', () => (player.addToQueue(item), toast('Ajouté à la file'))],
    [library.isLiked(item.id) ? I.heartOn : I.heart, library.isLiked(item.id) ? 'Je n’aime plus' : 'J’aime', () => (library.toggleLike(item), updateNow())],
    [I.plist, 'Ajouter à une playlist', () => pickPlaylist([item])],
  ];
  if (localPlaylistId) acts.push([I.trash, 'Retirer de cette playlist', () => (library.removeFromPlaylist(localPlaylistId, item.id), viewLocal(localPlaylistId))]);
  for (const a of item.artists || []) acts.push([I.person, `Artiste : ${a.name}`, () => goTo(`#/artist/${encodeURIComponent(a.id)}`)]);
  if (item.album?.id) acts.push([I.album, `Album : ${item.album.name}`, () => goTo(`#/collection/${encodeURIComponent(item.album.id)}`)]);
  acts.push([I.share, 'Partager', () => share(`https://music.youtube.com/watch?v=${item.id}`, item.title)]);
  sheet(item, acts);
}

function pickPlaylist(songs) {
  const pls = library.playlists();
  sheet({ title: 'Ajouter à une playlist', subtitle: `${songs.length} titre${songs.length > 1 ? 's' : ''}` }, [
    [I.plist, 'Nouvelle playlist…', () => {
      const name = prompt('Nom de la playlist');
      if (!name?.trim()) return;
      const p = library.createPlaylist(name.trim());
      library.addToPlaylist(p.id, songs);
      toast(`Ajouté à « ${p.name} »`);
    }],
    ...pls.map((p) => [I.album, p.name, () => toast(`${library.addToPlaylist(p.id, songs)} titre(s) ajouté(s) à « ${p.name} »`)]),
  ]);
}

async function share(url, title) {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
    } catch {}
  } else {
    await navigator.clipboard?.writeText(url);
    toast('Lien copié');
  }
}

/* ---------- routeur ---------- */

function setTitle(t) {
  $('#title').textContent = t;
  document.title = t === 'Sonae' ? t : `${t} · Sonae`;
}

function goTo(hash) {
  closeNow();
  location.hash = hash;
}

function route() {
  const [path, qs] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(qs || '');
  const parts = (path || '/').split('/').filter(Boolean).map(decodeURIComponent);
  const root = parts[0] || 'home';
  document.querySelectorAll('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === ({ home: 'home', search: 'search', library: 'library', local: 'library' }[root] || '')));
  $('#back').hidden = ['home', 'search', 'library'].includes(root);
  window.scrollTo(0, 0);
  closeNow();
  switch (root) {
    case 'search': return viewSearch(params);
    case 'library': return viewLibrary(params);
    case 'collection': return viewCollection(parts[1]);
    case 'artist': return viewArtist(parts[1]);
    case 'more': return viewMore(parts[1], params);
    case 'local': return viewLocal(parts[1]);
    case 'settings': return viewSettings();
    default: return viewHome(params);
  }
}
window.addEventListener('hashchange', route);
$('#back').onclick = () => (history.length > 1 ? history.back() : (location.hash = '#/'));

/* ---------- mini-lecteur & écran « en cours » ---------- */

const now = $('#now');
let lastArt = '';
let lyricsState = { id: null, lines: null };
let nowOpen = false;

function openNow() {
  if (!state.current) return;
  nowOpen = true;
  now.classList.add('open');
  now.setAttribute('aria-hidden', 'false');
  if (!history.state?.now) history.pushState({ now: true }, '');
  renderQueue();
}
function closeNow() {
  if (!nowOpen) return;
  nowOpen = false;
  now.classList.remove('open');
  now.setAttribute('aria-hidden', 'true');
}
window.addEventListener('popstate', () => nowOpen && closeNow());

$('#mini').onclick = (e) => {
  if (e.target.closest('button')) return;
  openNow();
};
$('#mini-play').onclick = () => player.toggle();
$('#mini-next').onclick = () => player.next();
$('#now-close').onclick = () => (history.state?.now ? history.back() : closeNow());
$('#play').onclick = () => player.toggle();
$('#next').onclick = () => player.next();
$('#prev').onclick = () => player.prev();
$('#shuffle').onclick = () => player.toggleShuffle();
$('#repeat').onclick = () => player.cycleRepeat();
$('#now-like').onclick = () => {
  if (!state.current) return;
  toast(library.toggleLike(state.current) ? 'Ajouté aux titres aimés' : 'Retiré des titres aimés');
  updateNow();
};
$('#now-more').onclick = () => {
  const s = state.current;
  if (!s) return;
  openItemSheet(s);
  // Option supplémentaire : afficher la vidéo à la place de la pochette.
  const b = document.createElement('button');
  b.className = 'item';
  b.innerHTML = `${I.video}<span>${now.classList.contains('video') ? 'Afficher la pochette' : 'Afficher la vidéo'}</span>`;
  b.onclick = () => {
    now.classList.toggle('video');
    if (now.classList.contains('video') && state.engine === 'audio') player.switchToVideo();
    $('#sheet').hidden = $('#sheet-back').hidden = true;
  };
  $('#sheet .head').after(b);
};

now.querySelector('.now-tabs').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b) return;
  now.querySelectorAll('.now-tabs button').forEach((x) => x.classList.toggle('on', x === b));
  now.querySelectorAll('.pane').forEach((p) => p.classList.toggle('on', p.dataset.pane === b.dataset.pane));
  if (b.dataset.pane === 'lyrics') loadLyrics();
  if (b.dataset.pane === 'queue') renderQueue(true);
};

const seekEl = $('#seek');
let seeking = false;
seekEl.oninput = () => {
  seeking = true;
  $('#pos').textContent = fmt(seekEl.value);
};
seekEl.onchange = () => {
  seeking = false;
  player.seek(Number(seekEl.value));
};

// Balayer vers le bas pour fermer l'écran de lecture.
let startY = null;
now.addEventListener('touchstart', (e) => {
  if (e.target.closest('.pane-queue, .pane-lyrics, input')) return;
  startY = e.touches[0].clientY;
}, { passive: true });
now.addEventListener('touchend', (e) => {
  if (startY != null && e.changedTouches[0].clientY - startY > 110) $('#now-close').click();
  startY = null;
});

function updateNow() {
  const s = state.current;
  $('#mini').hidden = !s;
  if (!s) return;
  const art = s.thumb.replace(/=w\d+-h\d+/, '=w720-h720').replace(/\/(hq|mq|sd)default\.jpg/, '/hqdefault.jpg');
  $('#mini-title').textContent = s.title;
  $('#mini-sub').textContent = artistLine(s);
  $('#now-title').textContent = s.title;
  $('#now-sub').innerHTML = s.artists?.length ? s.artists.map((a) => `<a href="#/artist/${encodeURIComponent(a.id)}">${esc(a.name)}</a>`).join(', ') : esc(s.subtitle);
  if (art !== lastArt) {
    lastArt = art;
    $('#mini-art').src = s.thumb;
    $('#now-art').src = art;
    $('#now-bg').style.backgroundImage = `url("${art}")`;
    applyAccent(art);
  }
  const liked = library.isLiked(s.id);
  $('#now-like').innerHTML = liked ? I.heartOn : I.heart;
  $('#now-like').classList.toggle('on', liked);
  const icon = state.playing ? I.pause : I.play;
  $('#play').innerHTML = icon;
  $('#play').classList.toggle('playing', state.playing);
  $('#mini-play').innerHTML = icon;
  $('#shuffle').classList.toggle('active', state.shuffle);
  $('#repeat').innerHTML = state.repeat === 'one' ? I.repeatOne : I.repeat;
  $('#repeat').classList.toggle('active', state.repeat !== 'off');
  document.querySelectorAll('.row.song').forEach((r) => r.classList.toggle('playing', registry[+r.dataset.i]?.id === s.id));
}

function updateTime() {
  const d = state.duration || state.current?.duration || 0;
  seekEl.max = d || 100;
  if (!seeking) {
    seekEl.value = state.position;
    $('#pos').textContent = fmt(state.position);
  }
  $('#dur').textContent = fmt(d);
  $('#mini-bar').style.width = d ? `${(state.position / d) * 100}%` : '0';
  syncLyrics();
}

function renderQueue(scroll) {
  if (!nowOpen) return;
  const ol = $('#queue');
  ol.innerHTML = state.queue.map((s, i) => `<li class="row ${i === state.index ? 'playing' : ''}" data-q="${i}">
    <span class="handle" data-h="${i}">${I.drag}</span>
    <img loading="lazy" src="${esc(s.thumb)}" alt="">
    <div class="meta"><div class="t">${esc(s.title)}</div><div class="s">${esc(artistLine(s))}</div></div>
    ${i !== state.index ? `<button class="icon-btn" data-rm="${i}" aria-label="Retirer">${I.trash}</button>` : ''}
  </li>`).join('');
  if (scroll) ol.children[state.index]?.scrollIntoView({ block: 'center' });
}

$('#queue').addEventListener('click', (e) => {
  const rm = e.target.closest('[data-rm]');
  if (rm) return player.removeAt(+rm.dataset.rm);
  const li = e.target.closest('[data-q]');
  if (li && !e.target.closest('.handle')) player.jump(+li.dataset.q);
});

// Réorganisation de la file par glisser-déposer (poignée).
$('#queue').addEventListener('pointerdown', (e) => {
  const h = e.target.closest('[data-h]');
  if (!h) return;
  e.preventDefault();
  const from = +h.dataset.h;
  const li = h.closest('li');
  li.classList.add('dragging');
  let to = from;
  const onMove = (ev) => {
    const el = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('[data-q]');
    if (el) to = +el.dataset.q;
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    li.classList.remove('dragging');
    if (to !== from) player.move(from, to);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp, { once: true });
});

async function loadLyrics() {
  const s = state.current;
  const box = $('#lyrics');
  if (!s || lyricsState.id === s.id) return;
  lyricsState = { id: s.id, lines: null };
  box.className = '';
  box.innerHTML = loading();
  const lr = await api.lrclib(s);
  if (lyricsState.id !== s.id) return;
  if (lr?.syncedLyrics) {
    lyricsState.lines = api.parseLrc(lr.syncedLyrics);
    box.innerHTML = lyricsState.lines.map((l, i) => `<p data-l="${i}">${esc(l.text) || '♪'}</p>`).join('') + '<div class="src">Paroles : LRCLIB</div>';
    syncLyrics(true);
    return;
  }
  let plain = lr?.plainLyrics || '';
  let src = 'LRCLIB';
  if (!plain) {
    try {
      const { lyricsId } = await api.radio(s.id);
      if (lyricsId) {
        plain = await api.ytLyrics(lyricsId);
        src = 'YouTube Music';
      }
    } catch {}
  }
  if (lyricsState.id !== s.id) return;
  box.className = 'plain';
  box.innerHTML = plain ? `${esc(plain)}<div class="src">Paroles : ${src}</div>` : '<div class="empty">Paroles indisponibles</div>';
}

$('#lyrics').onclick = (e) => {
  const p = e.target.closest('[data-l]');
  if (p && lyricsState.lines) player.seek(lyricsState.lines[+p.dataset.l].time);
};

let curLine = -1;
function syncLyrics(force) {
  const lines = lyricsState.lines;
  if (!lines || lyricsState.id !== state.current?.id) return;
  const t = state.position + 0.25;
  let i = lines.findIndex((l) => l.time > t) - 1;
  if (i === -2) i = lines.length - 1;
  if (i === curLine && !force) return;
  curLine = i;
  const box = $('#lyrics');
  box.querySelectorAll('p.cur').forEach((p) => p.classList.remove('cur'));
  const p = box.querySelector(`[data-l="${i}"]`);
  if (p) {
    p.classList.add('cur');
    if (now.querySelector('.pane-lyrics.on')) p.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
}

/* Couleur d'accent tirée de la pochette, comme le thème dynamique de Metrolist. */
function applyAccent(url) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 24;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 24, 24);
      const d = ctx.getImageData(0, 0, 24, 24).data;
      let best = null, bestScore = -1;
      for (let i = 0; i < d.length; i += 4) {
        const [h, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        const score = s * (1 - Math.abs(l - 0.5) * 1.6);
        if (score > bestScore) (bestScore = score), (best = [h, s, l]);
      }
      if (!best || best[1] < 0.15) return setAccent(null);
      setAccent(best[0]);
    } catch {
      setAccent(null);
    }
  };
  img.onerror = () => setAccent(null);
  img.src = url;
}
function setAccent(h) {
  const r = document.documentElement.style;
  if (h == null) {
    r.removeProperty('--accent');
    r.removeProperty('--on-accent');
    return;
  }
  r.setProperty('--accent', `hsl(${Math.round(h * 360)} 75% 76%)`);
  r.setProperty('--on-accent', `hsl(${Math.round(h * 360)} 60% 14%)`);
}
function rgbToHsl(r, g, b) {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  const l = (max + min) / 2;
  if (max === min) return [0, 0, l];
  const d = max - min;
  const s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  const h = max === r ? (g - b) / d + (g < b ? 6 : 0) : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h / 6, s, l];
}

player.onPlayerChange((what) => {
  if (what?.error) return toast(what.error);
  if (what === 'time') return updateTime();
  updateNow();
  if (what === 'queue' || what === 'track') renderQueue(what === 'track');
  if (what === 'track') {
    updateTime();
    if (now.querySelector('.pane-lyrics.on')) loadLyrics();
  }
});
onLibraryChange(() => updateNow());

// Raccourcis clavier sur ordinateur.
document.addEventListener('keydown', (e) => {
  if (e.target.matches('input, textarea')) return;
  if (e.code === 'Space') e.preventDefault(), player.toggle();
  else if (e.key === 'ArrowRight' && e.shiftKey) player.next();
  else if (e.key === 'ArrowLeft' && e.shiftKey) player.prev();
  else if (e.key === 'Escape') closeNow();
});

/* ---------- PWA ---------- */
let deferredInstall = null;
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstall = e;
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');

// Lien de partage entrant (share_target) : ?share=… ou ?q=…
const startParams = new URLSearchParams(location.search);
const shared = startParams.get('q') || startParams.get('text') || startParams.get('url');
if (shared && !location.hash) {
  const vid = shared.match(/(?:v=|youtu\.be\/)([\w-]{11})/)?.[1];
  const list = shared.match(/list=([\w-]+)/)?.[1];
  history.replaceState(null, '', location.pathname);
  if (list) location.hash = `#/collection/${encodeURIComponent(list)}`;
  else if (vid) player.playRadio({ type: 'song', id: vid, title: 'Chargement…', artists: [], thumb: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, duration: 0 });
  else location.hash = `#/search?q=${encodeURIComponent(shared)}`;
}

player.restore();
updateNow();
route();
