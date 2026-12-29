import * as api from './api.js?v=__V__';
import * as player from './player.js?v=__V__';
import { state } from './player.js?v=__V__';
import { settings, library, onLibraryChange } from './store.js?v=__V__';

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
  search: '<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/></svg>',
  chevron: '<svg viewBox="0 0 24 24"><path d="M8.6 16.6 13.2 12 8.6 7.4 10 6l6 6-6 6z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6z"/></svg>',
  note: '<svg viewBox="0 0 24 24"><path d="M12 3v10.6A4 4 0 1 0 14 17V7h4V3z"/></svg>',
  backup: '<svg viewBox="0 0 24 24"><path d="M19.4 10A7.5 7.5 0 0 0 5.4 8 6 6 0 0 0 6 20h13a5 5 0 0 0 .4-10zM14 13v4h-4v-4H7l5-5 5 5z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.3 7.3 0 0 0-1.7-1L15 3h-4l-.4 2.7a7.3 7.3 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.2 1.6 2 3.5 2.5-1a7.3 7.3 0 0 0 1.7 1L11 21h4l.4-2.7a7.3 7.3 0 0 0 1.7-1l2.5 1 2-3.5zM13 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg>',
  palette: '<svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0 0 18 1.5 1.5 0 0 0 1.1-2.5 1.5 1.5 0 0 1 1.1-2.5H16a5 5 0 0 0 5-5c0-4.4-4-8-9-8zm-5.5 9a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3-4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm5 0a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3zm3 4a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3z"/></svg>',
  info: '<svg viewBox="0 0 24 24"><path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-6h2zm0-8h-2V7h2z"/></svg>',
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
function toast(msg, ms = 2600) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), ms);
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
  return `<div class="row ${item.type}${playing}${num != null ? ' numbered' : ''}" data-i="${i}">
    ${num != null ? `<span class="num">${num}</span>` : ''}
    ${showThumb ? `<img loading="lazy" decoding="async" src="${esc(item.thumb)}" alt="">` : ''}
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
  const more = sh.more ? `<a href="#/browse/${encodeURIComponent(sh.more.id)}${sh.more.params ? '?p=' + encodeURIComponent(sh.more.params) : ''}">Plus</a>` : '';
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

/* ---------- glisser un titre vers la gauche : « J'aime » rapide ---------- */
const swipe = { row: null, open: null, x: 0, y: 0, dx: 0, axis: null, suppress: 0 };
const SWIPE_OPEN = 84;
// Dans les Favoris, la barre des lettres couvre le bord droit : le bouton s'ouvre plus loin.
const openDist = (row) => (row.closest('.compact') ? 122 : SWIPE_OPEN);

function swipeItem(row) {
  return registry[+row.dataset.i];
}
function setSwipe(row, x, animate) {
  row.classList.toggle('swipe-anim', !!animate);
  row.style.transform = x ? `translate3d(${x}px, 0, 0)` : '';
}
function closeSwipe(row = swipe.open) {
  if (!row) return;
  setSwipe(row, 0, true);
  if (swipe.open === row) swipe.open = null;
  setTimeout(() => {
    if (swipe.open !== row && swipe.row !== row) {
      row.querySelector(':scope > .swipe-act')?.remove();
      row.classList.remove('swipe-anim', 'swipe-pop');
    }
  }, 300);
}
function swipeAction(row) {
  const item = swipeItem(row);
  if (!item) return;
  const liked = library.toggleLike(item);
  toast(liked ? 'Ajouté à vos favoris' : 'Retiré de vos favoris');
  updateNow();
  row.classList.add('swipe-pop');
  setTimeout(() => closeSwipe(row), 260);
}

view.addEventListener('touchstart', (e) => {
  const row = e.target.closest('.row.song');
  if (swipe.open && swipe.open !== row) closeSwipe();
  // Dans les rangées qui défilent de côté (.grid), le geste sert déjà au défilement.
  if (!row || row.closest('.grid') || e.target.closest('.swipe-act') || e.touches.length > 1) return;
  swipe.row = row;
  swipe.x = e.touches[0].clientX;
  swipe.y = e.touches[0].clientY;
  swipe.base = swipe.open === row ? -openDist(row) : 0;
  swipe.dx = swipe.base;
  swipe.axis = null;
}, { passive: true });

view.addEventListener('touchmove', (e) => {
  const row = swipe.row;
  if (!row) return;
  const dx = e.touches[0].clientX - swipe.x;
  const dy = e.touches[0].clientY - swipe.y;
  if (!swipe.axis) {
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    swipe.axis = Math.abs(dx) > Math.abs(dy) * 1.2 && (dx < 0 || swipe.base) ? 'x' : 'y';
    if (swipe.axis === 'y') return void (swipe.row = null);
    if (!row.querySelector(':scope > .swipe-act')) {
      const liked = library.isLiked(swipeItem(row)?.id);
      row.insertAdjacentHTML('beforeend', `<div class="swipe-act"><button type="button" aria-label="${liked ? 'Retirer des favoris' : 'Ajouter aux favoris'}">${liked ? I.heartOn : I.heart}<span>${liked ? 'Retirer' : 'J’aime'}</span></button></div>`);
    }
    row.classList.add('swiping');
  }
  if (swipe.axis !== 'x') return;
  e.preventDefault();
  let x = Math.min(0, swipe.base + dx);
  const max = row.offsetWidth * 0.75;
  if (-x > max) x = -max - (-x - max) * 0.2;
  swipe.dx = x;
  row.querySelector(':scope > .swipe-act').classList.toggle('armed', -x > row.offsetWidth * 0.45);
  setSwipe(row, x, false);
}, { passive: false });

const swipeEnd = () => {
  const row = swipe.row;
  swipe.row = null;
  if (!row || swipe.axis !== 'x') return;
  row.classList.remove('swiping');
  swipe.suppress = Date.now();
  const dist = -swipe.dx;
  if (dist > row.offsetWidth * 0.45) {
    setSwipe(row, -row.offsetWidth * 0.3, true);
    swipeAction(row);
  } else if (dist > openDist(row) / 2) {
    swipe.open = row;
    setSwipe(row, -openDist(row), true);
  } else closeSwipe(row);
};
view.addEventListener('touchend', swipeEnd);
view.addEventListener('touchcancel', swipeEnd);

// Pendant un glissement, le toucher ne lance pas la musique.
view.addEventListener('click', (e) => {
  const act = e.target.closest('.swipe-act');
  if (act) {
    e.stopPropagation();
    e.preventDefault();
    return swipeAction(act.closest('.row'));
  }
  if (Date.now() - swipe.suppress < 400 || swipe.open) {
    e.stopPropagation();
    e.preventDefault();
    closeSwipe();
  }
}, true);
window.addEventListener('scroll', () => swipe.open && closeSwipe(), { passive: true });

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
const bigThumb = (u = '') => u.replace(/=w\d+-h\d+/, '=w720-h720').replace(/\/(hq|mq|sd)default\.jpg/, '/hqdefault.jpg');

// Contenu « découverte » (accueil YouTube Music) affiché sous la recherche.
async function loadExplore(box, chip) {
  if (!chip && homeCache) return renderExplore(box, homeCache, null);
  box.innerHTML = loading();
  try {
    const data = chip ? { ...(await api.browseRaw('FEmusic_home', chip)), chips: homeCache?.chips || [] } : await api.home();
    if (!chip) homeCache = data;
    if (box.isConnected) renderExplore(box, data, chip);
  } catch (e) {
    box.innerHTML = errorHTML(e);
  }
}

function renderExplore(box, data, chip) {
  // Grande image en tête : premier élément de la première étagère.
  const sh = data.shelves.find((x) => x.items?.length);
  const first = sh?.items[0];
  const hero = $('#hero-feature');
  if (hero && first) {
    const hi = reg(first);
    hero.dataset.hero = hi;
    hero.querySelector('.bg').style.backgroundImage = `url("${bigThumb(first.thumb)}")`;
    hero.querySelector('.kicker').textContent = sh.title || 'À découvrir';
    hero.querySelector('.big').textContent = first.title;
    hero.querySelector('.sub').textContent = first.subtitle || artistLine(first);
    hero.querySelector('.hero-bottom').hidden = false;
  }
  const chips = data.chips?.length
    ? `<div class="chips">${data.chips.map((c) => `<a class="chip ${c.params === chip ? 'on' : ''}" href="${c.params === chip ? '#/search' : '#/search?chip=' + encodeURIComponent(c.params)}">${esc(c.title)}</a>`).join('')}</div>`
    : '';
  const hist = !chip && library.history().length
    ? shelfHTML({ title: 'Écoutés récemment', layout: 'carousel', items: library.history().slice(0, 15) })
    : '';
  box.innerHTML = chips + hist + data.shelves.map(shelfHTML).join('') + '<div id="home-more"></div>';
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
  document.body.classList.add('no-top');
  const q = params.get('q') || '';
  const f = params.get('f') || 'all';
  const chip = params.get('chip');
  registry = [];
  view.innerHTML = `
    <div class="explore-hero ${q ? 'bar' : ''}" id="hero-feature">
      <div class="bg"></div>
      <div class="hero-top">
        <form class="searchbox on-hero" id="sf"><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Rechercher" value="${esc(q)}"></form>
        <button class="btn ghost" id="cancel" type="button" ${q ? '' : 'hidden'}>Annuler</button>
      </div>
      <div class="hero-bottom" hidden>
        <div><div class="kicker"></div><div class="big"></div><div class="s sub"></div></div>
        <button class="hero-play" id="hero-play" aria-label="Lecture">${I.play}</button>
      </div>
    </div>
    <ul class="suggest" id="sug" hidden></ul>
    <div id="results"></div>`;
  const input = $('#q');
  const sug = $('#sug');
  const res = $('#results');
  const go = (text) => {
    text = text.trim();
    if (!text) return;
    const list = [text, ...recentSearches().filter((x) => x !== text)].slice(0, 12);
    localStorage.setItem('metroweb:searches', JSON.stringify(list));
    location.hash = `#/search?q=${encodeURIComponent(text)}&f=${f}`;
  };
  const setSearching = (on) => {
    if (!input.isConnected) return;
    view.classList.toggle('searching', on || !!q);
    $('#cancel').hidden = !(on || q);
    sug.hidden = !on;
    view.classList.toggle('suggesting', on);
  };
  $('#sf').onsubmit = (e) => {
    e.preventDefault();
    input.blur();
    go(input.value);
  };
  $('#cancel').onclick = () => (q ? (location.hash = '#/search') : (input.value = '', input.blur(), setSearching(false)));
  const showSug = (list, recent) => {
    sug.innerHTML = list.map((x) => `<li data-s="${esc(x)}">${recent ? I.history : '<svg viewBox="0 0 24 24" style="fill:none;stroke:currentColor;stroke-width:2.4;stroke-linecap:round"><circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5 20.5 20.5"/></svg>'}<span>${esc(x)}</span></li>`).join('');
  };
  // pointerdown : la suggestion est prise avant que le champ ne perde le focus.
  sug.onpointerdown = (e) => {
    const li = e.target.closest('li');
    if (li) e.preventDefault(), go(li.dataset.s);
  };
  input.onfocus = () => {
    setSearching(true);
    if (!input.value.trim()) showSug(recentSearches(), true);
  };
  input.onblur = () => setTimeout(() => !input.value.trim() && !q && setSearching(false), 150);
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
  $('#hero-play').onclick = (e) => {
    e.stopPropagation();
    const it = registry[+$('#hero-feature').dataset.hero];
    if (!it) return;
    if (it.type === 'song') player.playRadio(it);
    else location.hash = routeFor(it);
  };
  $('#hero-feature').onclick = (e) => {
    // Seule la zone du titre mis en avant est cliquable (la barre de recherche ne doit pas l'ouvrir).
    if (!e.target.closest('.hero-bottom') || e.target.closest('button') || view.classList.contains('searching')) return;
    const it = registry[+e.currentTarget.dataset.hero];
    if (it) it.type === 'song' ? player.playRadio(it) : (location.hash = routeFor(it));
  };
  setSearching(false);
  if (!q) return loadExplore(res, chip);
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
    ${h.mosaic || `<img src="${esc(h.thumb)}" alt="">`}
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
    $('#c-play').onclick = () => player.playList(tracks, 0, { shuffle: false });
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

// Lettre de rangement : sans accents, « # » pour ce qui ne commence pas par une lettre.
// Clé de tri : sans accents, sans préfixe grec façon Damso (« Δ. Dieu ne ment jamais ») ni ponctuation de tête.
const sortKey = (t = '') => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/^\s*\p{Script=Greek}\.\s*/u, '').replace(/^[^\p{L}\p{N}]+/u, '').trim();
const letterOf = (t = '') => {
  const c = sortKey(t).charAt(0).toUpperCase();
  return /[A-Z]/.test(c) ? c : '#';
};
const LETTERS = ['#', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];

function viewFavorites() {
  setTitle('Favoris');
  registry = [];
  const sort = 'az';
  let liked = library.liked();
  lastLikedCount = liked.length;
  if (!liked.length) {
    view.innerHTML = `<div class="empty">${I.heartOn.replace('<svg', '<svg class="big-icon"')}<p><b>Aucun favori pour l’instant</b></p><p>Touchez ♥ pendant la lecture, ou « J’aime » dans le menu ⋮ d’un titre.</p><a class="btn primary" href="#/search">Rechercher de la musique</a></div>`;
    return;
  }
  // « # » en premier, puis A → Z.
  liked = [...liked].sort((a, b) => (letterOf(a.title) === '#') - (letterOf(b.title) === '#') ? (letterOf(a.title) === '#' ? -1 : 1) : sortKey(a.title).localeCompare(sortKey(b.title), 'fr', { sensitivity: 'base', numeric: true }));
  $('#top-action').innerHTML = `<button class="icon-btn accent" id="fav-play" aria-label="Tout lire">${I.play}</button>`;
  $('#fav-play').onclick = () => player.playList(liked, 0, { shuffle: false });
  // Mêmes index de registre pour la liste (data-list) et les lignes.
  const ids = liked.map((x) => reg(x));
  registry.length -= ids.length;
  let rows = '';
  let cur = null;
  const present = new Set();
  liked.forEach((x) => {
    if (sort === 'az') {
      const l = letterOf(x.title);
      if (l !== cur) {
        cur = l;
        present.add(l);
        rows += `<div class="letter-head" id="sec-${l === '#' ? 'num' : l}">${l}</div>`;
      }
    }
    rows += rowHTML(x);
  });
  view.innerHTML = `
    <div class="fav-searchbar" id="fav-sb"><input id="fav-q" type="search" enterkeyhint="search" autocomplete="off" placeholder="Rechercher dans les favoris"><button class="btn ghost" id="fav-cancel" hidden>Annuler</button></div>
    <button class="shuffle-bar" id="fav-shuffle">${I.shuffle}Lecture aléatoire</button>
    <div class="compact ${sort === 'az' ? 'with-index' : ''}" style="min-height:100vh" id="fav-list" data-list='${JSON.stringify(ids)}'>${rows}</div>
    ${sort === 'az' ? `<div class="az-index" id="az"><div class="az-pill">${LETTERS.map((l) => `<span data-l="${l}">${l}</span>`).join('')}</div></div>` : ''}`;
  $('#fav-shuffle').onclick = () => player.playList(liked, 0, { shuffle: true });
  setupFavSearch();
  // Comme sur iOS : la barre de recherche est cachée au-dessus de la liste, on la fait apparaître en tirant vers le bas.
  const hide = () => window.scrollY < 5 && window.scrollTo(0, $('#fav-sb')?.offsetHeight || 0);
  hide();
  requestAnimationFrame(hide);
  const az = $('#az');
  if (az) {
    // Toucher ou glisser sur l'index : la lettre est déduite de la hauteur du doigt.
    // Toutes les mesures sont faites une seule fois au début du geste : pendant le glissement,
    // on ne fait plus que défiler (aucun calcul de mise en page), pour rester fluide même très vite.
    const spans = [...az.querySelectorAll('[data-l]')];
    const bubble = document.createElement('div');
    bubble.className = 'az-bubble';
    document.body.append(bubble);
    let lastL = null;
    let geo = null;
    let hideBubble = null;
    const measure = () => {
      const a = spans[0].getBoundingClientRect(), z = spans.at(-1).getBoundingClientRect();
      const topbar = $('.topbar').offsetHeight;
      const targets = {};
      for (const l of present) {
        const head = document.getElementById('sec-' + (l === '#' ? 'num' : l));
        // Les bandeaux sont « collants » : on se repère sur le premier titre qui suit.
        const row = head?.nextElementSibling;
        if (row) targets[l] = row.getBoundingClientRect().top + window.scrollY - head.offsetHeight - topbar;
      }
      geo = { top: a.top, h: z.bottom - a.top, targets };
    };
    const jump = (y) => {
      if (!geo) measure();
      const k = Math.max(0, Math.min(spans.length - 1, Math.floor(((y - geo.top) / geo.h) * spans.length)));
      const from = LETTERS.indexOf(spans[k].dataset.l);
      const l = LETTERS.slice(from).find((x) => present.has(x)) || [...present].pop();
      if (l === lastL) return;
      spans.forEach((sp) => sp.classList.toggle('on', sp.dataset.l === l));
      lastL = l;
      bubble.textContent = l;
      bubble.classList.add('on');
      if (geo.targets[l] != null) window.scrollTo({ top: geo.targets[l], behavior: 'instant' });
    };
    const start = () => {
      lastL = null;
      geo = null;
      clearTimeout(hideBubble);
    };
    const stop = () => {
      geo = null;
      hideBubble = setTimeout(() => {
        bubble.classList.remove('on');
        spans.forEach((sp) => sp.classList.remove('on'));
      }, 350);
    };
    // Écran tactile : une seule mise à jour par image affichée ; on bloque le défilement de la page.
    let pendingY = null;
    const queue = (y) => {
      if (pendingY == null) requestAnimationFrame(() => { jump(pendingY); pendingY = null; });
      pendingY = y;
    };
    az.addEventListener('touchstart', (e) => { e.preventDefault(); start(); queue(e.touches[0].clientY); }, { passive: false });
    az.addEventListener('touchmove', (e) => { e.preventDefault(); queue(e.touches[0].clientY); }, { passive: false });
    az.addEventListener('touchend', stop);
    az.addEventListener('touchcancel', stop);
    // Souris (ordinateur).
    az.addEventListener('mousedown', (e) => {
      e.preventDefault();
      start();
      jump(e.clientY);
      const mv = (ev) => jump(ev.clientY);
      window.addEventListener('mousemove', mv);
      window.addEventListener('mouseup', () => { window.removeEventListener('mousemove', mv); stop(); }, { once: true });
    });
    az.addEventListener('click', (e) => e.stopPropagation());
  }
}

// Recherche dans les favoris : champ dans la barre du haut, filtre instantané.
const fold = (t = '') => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
function setupFavSearch() {
  const input = $('#fav-q');
  const cancel = $('#fav-cancel');
  const list = $('#fav-list');
  const az = $('#az');
  list.insertAdjacentHTML('afterend', '<div class="empty" id="fav-none" hidden>Aucun favori ne correspond.</div>');
  const filter = () => {
    const q = fold(input.value.trim());
    let shown = 0;
    list.querySelectorAll('.row.song').forEach((r) => {
      const it = registry[+r.dataset.i];
      const ok = !q || fold(`${it.title} ${artistLine(it)}`).includes(q);
      r.hidden = !ok;
      shown += ok;
    });
    list.querySelectorAll('.letter-head').forEach((h) => (h.hidden = !!q));
    if (az) az.hidden = !!q;
    $('#fav-none').hidden = shown > 0;
    if (q) window.scrollTo(0, 0);
  };
  input.oninput = filter;
  input.onfocus = () => {
    cancel.hidden = false;
  };
  input.onblur = () => {
    cancel.hidden = !input.value;
  };
  // Attention : un gestionnaire « on… » qui renvoie false annule l'événement (ici, chaque touche tapée).
  input.onkeydown = (e) => {
    if (e.key === 'Enter') input.blur();
  };
  cancel.onpointerdown = (e) => e.preventDefault();
  cancel.onclick = () => {
    input.value = '';
    filter();
    input.blur();
    cancel.hidden = true;
    window.scrollTo(0, $('#fav-sb').offsetHeight);
  };
}
function closeTopSearch() {
  $('.topbar').classList.remove('top-search');
  $('#top-q')?.remove();
}

function mosaicHTML(tracks) {
  const th = [...new Set((tracks || []).map((t) => t.thumb).filter(Boolean))].slice(0, 4);
  if (!th.length) return `<div class="mosaic empty-mosaic">${I.note}</div>`;
  if (th.length < 4) return `<div class="mosaic one"><img loading="lazy" src="${esc(th[0])}" alt=""></div>`;
  return `<div class="mosaic">${th.map((u) => `<img loading="lazy" src="${esc(u)}" alt="">`).join('')}</div>`;
}
const nTitres = (n) => `${n} titre${n > 1 ? 's' : ''}`;

function newPlaylist(after) {
  const name = prompt('Nom de la playlist');
  if (!name?.trim()) return;
  const p = library.createPlaylist(name.trim());
  after ? after(p) : viewPlaylists();
}

function viewPlaylists() {
  setTitle('Playlists');
  registry = [];
  $('#top-action').innerHTML = `<button class="icon-btn accent" id="pl-new" aria-label="Nouvelle playlist">${I.plus}</button>`;
  $('#pl-new').onclick = () => newPlaylist();
  const pls = library.playlists();
  const saved = library.saved();
  const liked = library.liked();
  const hist = library.history();
  const smartRow = (href, name, tracks, sub) => `<a class="row pl-item" data-name="${esc(name.toLowerCase())}" href="${href}">${mosaicHTML(tracks)}<div class="meta"><div class="t">${esc(name)}</div><div class="s">${sub}</div></div><span class="chev">${I.chevron}</span></a>`;
  view.innerHTML = `
    <div class="searchbox light"><input id="pl-filter" type="search" autocomplete="off" placeholder="Rechercher dans vos playlists"></div>
    ${saved.length ? `<div class="section pl-block"><h2><span>Enregistrés<span class="count">${saved.length}</span></span></h2><div class="carousel big">${saved.map((x) => cardHTML(x).replace('class="card ', `data-name="${esc(x.title.toLowerCase())}" class="pl-item card `)).join('')}</div></div>` : ''}
    <div class="section pl-block">
      ${smartRow('#/', 'Favoris', liked, nTitres(liked.length))}
      ${smartRow('#/smart/added', 'Ajoutés récemment', liked.slice(0, 4), 'Vos derniers titres aimés')}
      ${smartRow('#/smart/recent', 'Écoutés récemment', hist, nTitres(hist.length))}
    </div>
    <div class="section pl-block"><h2><span>Mes playlists<span class="count">${pls.length}</span></span></h2>
      ${pls.length ? pls.map((p) => smartRow(`#/local/${p.id}`, p.name, p.tracks, nTitres(p.tracks.length))).join('') : `<div class="empty">Aucune playlist.<br><button class="btn primary" id="pl-new2">${I.plus}Nouvelle playlist</button></div>`}
    </div>`;
  $('#pl-new2') && ($('#pl-new2').onclick = () => newPlaylist());
  $('#pl-filter').oninput = (e) => {
    const v = e.target.value.trim().toLowerCase();
    view.querySelectorAll('.pl-item').forEach((el) => (el.hidden = !!v && !el.dataset.name.includes(v)));
  };
}

function viewSmart(kind) {
  registry = [];
  const recent = kind === 'recent';
  setTitle(recent ? 'Écoutés récemment' : 'Ajoutés récemment');
  const list = recent ? library.history() : library.liked();
  if (recent && list.length) {
    $('#top-action').innerHTML = `<button class="icon-btn accent" id="h-clear" aria-label="Effacer l’historique">${I.trash}</button>`;
    $('#h-clear').onclick = () => confirm('Effacer tout l’historique ?') && (library.clearHistory(), viewSmart(kind));
  }
  view.innerHTML = list.length
    ? `<button class="shuffle-bar" id="sm-shuffle">${I.shuffle}Lecture aléatoire</button>${listBlock(list)}`
    : `<div class="empty">${recent ? 'Aucune écoute pour le moment.' : 'Touchez ♥ pendant la lecture pour retrouver vos titres ici.'}</div>`;
  $('#sm-shuffle') && ($('#sm-shuffle').onclick = () => player.playList(list, 0, { shuffle: true }));
}

/* ---------- onglet Plus ---------- */

/* ---------- validité de l'app iPhone (certificat de 7 jours) ---------- */
let signing; // promesse partagée : la lecture du certificat ne se fait qu'une fois
const getSigning = () => (signing ??= player.signingInfo());
let certTimer = null;
const two = (n) => String(n).padStart(2, '0');
function certText(ms) {
  if (ms <= 0) return 'Expirée — renouvelez l’app avec Sideloadly';
  const s = Math.floor(ms / 1000);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  return `${d} j ${two(h)} h ${two(m)} min ${two(s % 60)} s`;
}
async function mountCertCard() {
  const info = await getSigning();
  const box = $('#cert');
  if (!info || !box) return;
  const total = info.created ? info.expires - info.created : 7 * 86400e3;
  const end = new Date(info.expires);
  box.hidden = false;
  box.innerHTML = `
    <div class="cert-top"><span>Validité de l’app</span><span class="s">jusqu’au ${end.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })} à ${end.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}</span></div>
    <div class="cert-time" id="cert-time"></div>
    <div class="cert-bar"><i id="cert-bar"></i></div>`;
  const tick = () => {
    if (!document.body.contains(box)) return clearInterval(certTimer);
    const left = info.expires - Date.now();
    $('#cert-time').textContent = certText(left);
    $('#cert-bar').style.width = `${Math.max(0, Math.min(100, (left / total) * 100))}%`;
    box.classList.toggle('warn', left < 2 * 86400e3);
  };
  clearInterval(certTimer);
  tick();
  // Mise à jour chaque seconde, seulement tant que cette page est affichée.
  certTimer = setInterval(tick, 1000);
}
// Rappel à l'ouverture quand il reste moins de 2 jours.
if (player.isNative) {
  setTimeout(async () => {
    const info = await getSigning();
    if (!info) return;
    const left = info.expires - Date.now();
    if (left < 2 * 86400e3) toast(left <= 0 ? 'L’app a expiré : renouvelez-la avec Sideloadly' : `L’app expire dans ${certText(left).replace(/ \d+ s$/, '').replace(/ \d+ min$/, '')} — pensez à la renouveler`);
  }, 2500);
}

function viewMenu() {
  setTitle('Plus');
  const row = (href, icon, label) => `<a class="menu-row" href="${href}">${icon}<span class="label">${label}</span><span class="chev">${I.chevron}</span></a>`;
  view.innerHTML = `
    <div class="cert" id="cert" hidden></div>
    <div class="menu-group">
      ${row('#/backup', I.backup, 'Sauvegarde et transfert')}
      ${row('#/settings', I.gear, 'Réglages')}
      ${row('#/theme', I.palette, 'Thème')}
    </div>
    <div class="menu-group">
      ${row('#/smart/recent', I.history, 'Historique d’écoute')}
      ${row('#/about', I.info, 'À propos')}
    </div>`;
  mountCertCard();
}

function viewBackup() {
  setTitle('Sauvegarde');
  const l = library;
  view.innerHTML = `
    <div class="menu-note" style="margin-top:0">Vos favoris (${l.liked().length}), playlists (${l.playlists().length}), éléments enregistrés et historique sont stockés uniquement sur cet appareil. Exportez-les pour les garder ou les transférer sur un autre appareil. L’import ajoute les éléments du fichier sans effacer ceux déjà présents.</div>
    <div class="menu-group" style="margin-top:0;border-top:0">
      <button class="menu-row" id="s-export" style="width:100%">${I.backup}<span class="label" style="text-align:left">Exporter une sauvegarde</span></button>
      <button class="menu-row" id="s-import" style="width:100%">${I.queue}<span class="label" style="text-align:left">Importer une sauvegarde</span></button>
    </div>`;
  $('#s-export').onclick = async () => {
    const text = library.export();
    const name = `sonae-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;
    // App iPhone : feuille de partage d'iOS (Enregistrer dans Fichiers, AirDrop, Messages…).
    const r = await player.shareFile(name, text);
    if (r?.done) return toast('Sauvegarde exportée');
    if (r) return r.error && toast('Export impossible : ' + r.error);
    // Navigateur : feuille de partage si disponible (Safari, Android), sinon téléchargement.
    const file = new File([text], name, { type: 'application/json' });
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Sauvegarde Sonae' });
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;
      }
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
    a.click();
  };
  $('#s-import').onclick = () => {
    // Le champ reste dans la page : sur iPhone, un champ détaché peut être libéré avant le choix du fichier.
    let inp = $('#import-file');
    if (!inp) {
      inp = Object.assign(document.createElement('input'), { type: 'file', id: 'import-file', hidden: true });
      document.body.append(inp);
    }
    // Pas de filtre strict : un fichier reçu par mail peut perdre son type « JSON ».
    inp.accept = '.json,application/json,text/json,text/plain';
    inp.value = '';
    inp.onchange = async () => {
      const file = inp.files?.[0];
      if (!file) return;
      try {
        const n = library.import(await file.text());
        toast(n ? `Sauvegarde importée : ${n} titre${n > 1 ? 's' : ''} ajouté${n > 1 ? 's' : ''} aux favoris` : 'Sauvegarde importée');
        if (curRoot === 'backup') viewBackup();
      } catch (err) {
        toast(err?.message === 'vide' ? 'Ce fichier ne contient aucune donnée Sonae' : 'Fichier invalide');
      } finally {
        inp.value = '';
      }
    };
    inp.click();
  };
}

const THEMES = [
  ['orange', 'Orange', '#ff6a13'], ['rouge', 'Rouge', '#ff3b30'], ['rose', 'Rose', '#ff2d78'], ['violet', 'Violet', '#a78bfa'],
  ['bleu', 'Bleu', '#0a84ff'], ['turquoise', 'Turquoise', '#30c5d8'], ['vert', 'Vert', '#30d158'], ['jaune', 'Jaune', '#ffd60a'],
];
const themeName = () => localStorage.getItem('metroweb:theme') || 'orange';
function applyTheme() {
  const t = themeName();
  if (t === 'dynamic') return lastArt ? applyAccent(lastArt) : setAccent(null);
  const c = (THEMES.find((x) => x[0] === t) || THEMES[0])[2];
  const r = document.documentElement.style;
  r.setProperty('--accent', c);
  r.setProperty('--on-accent', t === 'jaune' ? '#000' : '#fff');
}

function viewTheme() {
  setTitle('Thème');
  const t = themeName();
  view.innerHTML = `
    <div class="swatches">
      ${THEMES.map(([k, l, c]) => `<button class="swatch ${k === t ? 'on' : ''}" data-t="${k}"><i style="background:${c}"></i>${l}</button>`).join('')}
    </div>
    <div class="menu-group" style="margin-top:0">
      <button class="menu-row" data-t="dynamic" style="width:100%">${I.album}<span class="label" style="text-align:left">Dynamique (couleur de la pochette)</span>${t === 'dynamic' ? '<span style="color:var(--accent)">✓</span>' : ''}</button>
    </div>
    <div class="menu-note">La couleur d’accent est utilisée pour les onglets, les boutons et l’écran de lecture.</div>
    <div class="menu-group">
      <a class="menu-row" href="#/theme/anim">${I.play}<span class="label">Animation des boutons</span><span class="s">${BTN_ANIMS.find(([k]) => k === btnAnim())?.[1] || ''}</span>${I.chevron}</a>
    </div>`;
  view.querySelectorAll('[data-t]').forEach((b) => (b.onclick = () => {
    localStorage.setItem('metroweb:theme', b.dataset.t);
    applyTheme();
    viewTheme();
  }));
}

function viewBtnAnim() {
  setTitle('Animations');
  view.innerHTML = `
    <div class="menu-note">Animation jouée quand vous touchez Aléatoire ou Répéter dans l’écran de lecture. Choisissez un style, puis essayez-le avec les deux boutons.</div>
    <div class="anim-demo">
      <button class="icon-btn" id="demo-shuffle" aria-label="Essai aléatoire">${I.shuffle}</button>
      <button class="icon-btn" id="demo-repeat" aria-label="Essai répéter">${I.repeat}</button>
    </div>
    <div class="menu-group" style="margin-top:0">
      ${BTN_ANIMS.map(([k, l, d]) => `<button class="menu-row anim-choice" data-a="${k}" style="width:100%"><span class="label" style="text-align:left"><b>${l}</b>${k === 'pop' ? ' <span class="s">(par défaut)</span>' : ''}<br><span class="s">${d}</span></span>${k === btnAnim() ? '<span style="color:var(--accent)">✓</span>' : ''}</button>`).join('')}
    </div>`;
  view.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
    localStorage.setItem('metroweb:btnAnim', b.dataset.a);
    document.body.dataset.btnanim = b.dataset.a;
    viewBtnAnim();
    const demo = $('#demo-repeat');
    animateBtn(demo, demo.classList.toggle('active'));
  }));
  for (const id of ['demo-shuffle', 'demo-repeat']) {
    $('#' + id).onclick = (e) => {
      const b = e.currentTarget;
      animateBtn(b, b.classList.toggle('active'));
    };
  }
}

/* ---------- animations des boutons Aléatoire / Répéter ---------- */
const BTN_ANIMS = [
  ['pop', 'Rebond', 'Le bouton se contracte puis rebondit en changeant de couleur.'],
  ['spin', 'Rotation', 'Les flèches de Répéter font un tour ; celles d’Aléatoire se croisent.'],
  ['ripple', 'Onde', 'Un cercle de la couleur du thème s’élargit autour du bouton.'],
  ['dot', 'Point lumineux', 'Un petit point brillant apparaît sous le bouton activé.'],
  ['none', 'Aucune', 'Simple changement de couleur.'],
];
const btnAnim = () => localStorage.getItem('metroweb:btnAnim') || 'pop';
document.body.dataset.btnanim = btnAnim();
function animateBtn(btn, on) {
  btn.classList.remove('anim-on', 'anim-off');
  void btn.offsetWidth;
  btn.classList.add(on ? 'anim-on' : 'anim-off');
  clearTimeout(btn._animT);
  btn._animT = setTimeout(() => btn.classList.remove('anim-on', 'anim-off'), 700);
}

function viewAbout() {
  setTitle('À propos');
  view.innerHTML = `<div class="card-box" style="margin-top:20px">
      <h3>Sonae</h3>
      <p>Client YouTube Music non officiel inspiré de <a href="https://github.com/MetrolistGroup/Metrolist" style="text-decoration:underline">Metrolist</a>, distribué sous licence GPL-3.0.</p>
      <p>${player.isNative ? 'Lecture audio native de l’iPhone (continue écran verrouillé).' : 'Lecture via le lecteur intégré de YouTube.'} Paroles synchronisées via LRCLIB.</p>
      <p>Code source : <a href="https://github.com/itsj1/Sonae" style="text-decoration:underline">github.com/itsj1/Sonae</a></p>
    </div>`;
}

function viewLocal(id) {
  const p = library.playlist(id);
  if (!p) return (view.innerHTML = '<div class="empty">Playlist introuvable</div>');
  registry = [];
  setTitle(p.name);
  view.innerHTML = heroHTML({ title: p.name, subtitle: `${nTitres(p.tracks.length)} • ${fmt(p.tracks.reduce((a, t) => a + (t.duration || 0), 0))}`, mosaic: mosaicHTML(p.tracks) }) + `
    <div class="actions">
      <button class="btn primary" id="p-play">${I.play}Lecture</button>
      <button class="btn" id="p-shuffle">${I.shuffle}Aléatoire</button>
      <button class="icon-btn" id="p-rename" aria-label="Renommer">${I.edit}</button>
      <button class="icon-btn" id="p-del" aria-label="Supprimer">${I.trash}</button>
    </div>
    ${p.tracks.length ? listBlock(p.tracks, { ctx: id }) : '<div class="empty">Ajoutez des titres avec le menu ⋮ d’une chanson.</div>'}`;
  $('#p-play').onclick = () => player.playList(p.tracks, 0, { shuffle: false });
  $('#p-shuffle').onclick = () => player.playList(p.tracks, 0, { shuffle: true });
  $('#p-rename').onclick = () => {
    const n = prompt('Nouveau nom', p.name);
    if (n?.trim()) library.renamePlaylist(id, n.trim()), viewLocal(id);
  };
  $('#p-del').onclick = () => {
    if (confirm(`Supprimer « ${p.name} » ?`)) library.deletePlaylist(id), (location.hash = '#/playlists');
  };
}

// Langues et pays proposés par YouTube Music (code → nom).
const LANGS = [
  ['fr', 'Français'], ['en', 'English'], ['es', 'Español'], ['de', 'Deutsch'], ['it', 'Italiano'],
  ['pt', 'Português'], ['nl', 'Nederlands'], ['pl', 'Polski'], ['tr', 'Türkçe'], ['ar', 'العربية'],
  ['ru', 'Русский'], ['uk', 'Українська'], ['ro', 'Română'], ['sv', 'Svenska'], ['el', 'Ελληνικά'],
  ['hi', 'हिन्दी'], ['ja', '日本語'], ['ko', '한국어'], ['zh-CN', '中文 (简体)'], ['zh-TW', '中文 (繁體)'],
];
const COUNTRIES = [
  ['FR', 'France'], ['BE', 'Belgique'], ['CH', 'Suisse'], ['LU', 'Luxembourg'], ['CA', 'Canada'],
  ['MA', 'Maroc'], ['DZ', 'Algérie'], ['TN', 'Tunisie'], ['SN', 'Sénégal'], ['CI', 'Côte d’Ivoire'],
  ['CM', 'Cameroun'], ['CD', 'RD Congo'], ['US', 'États-Unis'], ['GB', 'Royaume-Uni'], ['DE', 'Allemagne'],
  ['ES', 'Espagne'], ['IT', 'Italie'], ['PT', 'Portugal'], ['NL', 'Pays-Bas'], ['BR', 'Brésil'],
  ['MX', 'Mexique'], ['JP', 'Japon'], ['KR', 'Corée du Sud'], ['IN', 'Inde'],
];
/** Liste déroulante : sur iPhone, elle s'ouvre en roulette. */
function viewSettings() {
  setTitle('Réglages');
  const nat = player.isNative;
  const label = (opts, v, auto) => (v && opts.find(([k]) => k === v)?.[1]) || v || auto;
  // Ligne avec une roulette : le <select> invisible couvre toute la ligne, la valeur s'affiche à droite.
  const pick = (id, title, opts, v, auto) => `<label class="set-row">
      <span class="set-label">${title}</span>
      <span class="set-value" id="${id}-v">${esc(label(opts, v, auto))}</span>${I.chevron}
      <select id="${id}"><option value="">${esc(auto)}</option>${opts.map(([k, l]) => `<option value="${k}" ${k === v ? 'selected' : ''}>${l}</option>`).join('')}${v && !opts.some(([k]) => k === v) ? `<option value="${esc(v)}" selected>${esc(v)}</option>` : ''}</select>
    </label>`;
  const toggle = (id, title, on) => `<label class="set-row">
      <span class="set-label">${title}</span>
      <input type="checkbox" class="ios-switch" id="${id}" ${on ? 'checked' : ''}>
    </label>`;
  const hl = settings.get('hl') || '';
  const gl = (settings.get('gl') || '').toUpperCase();
  view.innerHTML = `
    <div class="set-section">
      <div class="set-head">Contenus</div>
      <div class="set-group">
        ${pick('s-hl', 'Langue', LANGS, hl, 'Automatique')}
        ${pick('s-gl', 'Pays', COUNTRIES, gl, 'Automatique')}
      </div>
      <div class="set-foot"><b>Langue</b> : langue des textes de YouTube Music (noms des rubriques, catégories, suggestions de recherche). Les titres des morceaux restent dans leur langue d’origine.<br><b>Pays</b> : ce qui vous est proposé — tendances, classements, nouveautés et suggestions de votre pays, ainsi que les titres disponibles dans ce pays.</div>
    </div>
    <div class="set-section">
      <div class="set-head">Lecture</div>
      <div class="set-group">
        ${toggle('s-shuf', 'Lecture aléatoire par défaut', player.shuffleByDefault())}
        ${toggle('s-auto', 'Radio automatique en fin de file', state.autoplay)}
        ${nat ? '' : toggle('s-awake', 'Garder l’écran allumé', state.keepScreenOn)}
        ${nat ? '' : toggle('s-direct', 'Audio direct (expérimental)', state.directAudio)}
      </div>
      <div class="set-foot">Toucher un titre le lance puis enchaîne la liste dans un ordre aléatoire (le bouton ▶ « Lire » garde l’ordre). Quand la file est terminée, la radio enchaîne avec des titres similaires.${nat ? '' : ' « Garder l’écran allumé » évite que la musique se coupe au verrouillage dans le navigateur.'}</div>
    </div>
    ${nat ? '' : `<div class="set-section">
      <div class="set-head">Connexion</div>
      <div class="set-group">
        <label class="set-row set-input"><span class="set-label">Proxy</span><input type="url" id="s-proxy" placeholder="https://….workers.dev" value="${esc(settings.get('proxy'))}" autocomplete="off" autocapitalize="off" spellcheck="false"></label>
        <button class="set-row" id="s-test"><span class="set-label accent">Tester la connexion</span><span class="set-value" id="s-status"></span></button>
      </div>
      <div class="set-foot">Adresse de votre relais Cloudflare (voir le dossier <code>proxy/</code> du dépôt). Enregistrée automatiquement.</div>
    </div>
    <div class="set-section">
      <div class="set-head">Installer sur l’écran d’accueil</div>
      <div class="set-group">
        ${deferredInstall ? '<button class="set-row" id="s-install"><span class="set-label accent">Installer maintenant</span></button>' : ''}
        <div class="set-row"><span class="set-label">iPhone (Safari)</span><span class="set-value">Partager → Sur l’écran d’accueil</span></div>
        <div class="set-row"><span class="set-label">Android (Chrome)</span><span class="set-value">⋮ → Installer l’application</span></div>
      </div>
    </div>`}
`;
  // Langue et pays : enregistrés dès qu'on les choisit dans la roulette.
  for (const [id, key, opts] of [['s-hl', 'hl', LANGS], ['s-gl', 'gl', COUNTRIES]]) {
    $('#' + id).onchange = (e) => {
      settings.set(key, e.target.value);
      $('#' + id + '-v').textContent = label(opts, e.target.value, 'Automatique');
      homeCache = null;
      toast('Enregistré');
    };
  }
  $('#s-auto').onchange = (e) => player.setAutoplay(e.target.checked);
  $('#s-shuf').onchange = (e) => player.setShuffleByDefault(e.target.checked);
  $('#s-direct') && ($('#s-direct').onchange = (e) => player.setDirectAudio(e.target.checked));
  $('#s-awake') && ($('#s-awake').onchange = (e) => player.setKeepScreenOn(e.target.checked));
  $('#s-install') && ($('#s-install').onclick = () => deferredInstall.prompt());
  const test = async () => {
    const st = $('#s-status');
    st.textContent = 'Test…';
    try {
      const r = await api.suggestions('a');
      st.textContent = r.length ? '✅ OK' : '⚠️ Réponse vide';
    } catch (err) {
      st.textContent = '❌ ' + err.message;
    }
  };
  if ($('#s-proxy')) {
    $('#s-proxy').onchange = (e) => {
      settings.set('proxy', e.target.value.trim());
      homeCache = null;
      test();
    };
    $('#s-proxy').onkeydown = (e) => e.key === 'Enter' && e.target.blur();
    $('#s-test').onclick = test;
  }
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
    [I.plus, 'Nouvelle playlist…', () => newPlaylist((p) => (library.addToPlaylist(p.id, songs), toast(`Ajouté à « ${p.name} »`)))],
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

const TAB_OF = {
  favorites: 'favorites', playlists: 'playlists', smart: 'playlists', local: 'playlists',
  search: 'search', browse: 'search', more: 'search',
  menu: 'menu', backup: 'menu', settings: 'menu', theme: 'menu', about: 'menu',
};
let lastTab = 'favorites';
let curRoot = 'favorites';
let lastLikedCount = -1;

function route(e) {
  // Retour (flèche ou geste) vers l'entrée d'historique de l'écran de lecture : on le rouvre.
  const reopenNow = e?.type === 'hashchange' && history.state?.now && state.current;
  const [path, qs] = location.hash.slice(1).split('?');
  const params = new URLSearchParams(qs || '');
  const parts = (path || '/').split('/').filter(Boolean).map(decodeURIComponent);
  const root = parts[0] || 'favorites';
  // Anciennes adresses de la bibliothèque.
  if (root === 'library') {
    const t = params.get('t');
    return location.replace(t === 'history' ? '#/smart/recent' : t === 'playlists' || t === 'saved' ? '#/playlists' : '#/');
  }
  curRoot = root;
  lastTab = TAB_OF[root] || lastTab;
  document.querySelectorAll('.tabs a').forEach((a) => a.classList.toggle('on', a.dataset.tab === lastTab));
  $('#back').hidden = ['favorites', 'playlists', 'search', 'menu'].includes(root);
  document.querySelectorAll('.az-bubble').forEach((b) => b.remove());
  closeTopSearch();
  $('#top-action').innerHTML = '';
  $('#top-left').innerHTML = '';
  document.body.classList.remove('no-top');
  view.classList.remove('searching', 'suggesting');
  window.scrollTo(0, 0);
  closeNow();
  if (reopenNow) setTimeout(openNow, 60);
  view.classList.remove('view-enter');
  void view.offsetWidth;
  view.classList.add('view-enter');
  switch (root) {
    case 'search': return viewSearch(params);
    case 'playlists': return viewPlaylists();
    case 'smart': return viewSmart(parts[1]);
    case 'menu': return viewMenu();
    case 'backup': return viewBackup();
    case 'theme': return parts[1] === 'anim' ? viewBtnAnim() : viewTheme();
    case 'about': return viewAbout();
    case 'collection': return viewCollection(parts[1]);
    case 'artist': return viewArtist(parts[1]);
    case 'browse':
    case 'more': return viewMore(parts[1], params);
    case 'local': return viewLocal(parts[1]);
    case 'settings': return viewSettings();
    default: return viewFavorites();
  }
}
window.addEventListener('hashchange', route);
$('#back').onclick = () => (history.length > 1 ? history.back() : (location.hash = '#/' + (lastTab === 'favorites' ? '' : lastTab)));

/* ---------- mini-lecteur & écran « en cours » ---------- */

const now = $('#now');
let lastArt = '';
let lyricsState = { id: null, lines: null };
let nowOpen = false;

let nowHideTimer = null;
function openNow() {
  if (!state.current || nowOpen) return;
  nowOpen = true;
  clearTimeout(nowHideTimer);
  now.style.transform = '';
  now.classList.add('shown');
  now.setAttribute('aria-hidden', 'false');
  document.body.classList.add('now-open');
  // Une image à l'état fermé, puis l'animation vers l'état ouvert.
  now.getBoundingClientRect();
  requestAnimationFrame(() => nowOpen && now.classList.add('open'));
  if (!history.state?.now) history.pushState({ now: true }, '');
  // La file est construite après l'animation pour qu'elle reste fluide.
  setTimeout(() => nowOpen && renderQueue(), 520);
}
function closeNow() {
  if (!nowOpen) return;
  untilt();
  nowOpen = false;
  now.classList.remove('open', 'dragging');
  now.style.transform = '';
  now.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('now-open');
  clearTimeout(nowHideTimer);
  nowHideTimer = setTimeout(() => !nowOpen && now.classList.remove('shown'), 380);
}
window.addEventListener('popstate', () => nowOpen && closeNow());

$('#mini').onclick = (e) => {
  if (e.target.closest('button')) return;
  openNow();
};
$('#mini-play').onclick = () => player.toggle();
$('#mini-next').onclick = () => player.next();
$('#mini-prev').onclick = () => player.prev();
$('#now-close').onclick = () => (history.state?.now ? history.back() : closeNow());
$('#play').onclick = () => player.toggle();
$('#next').onclick = () => player.next();
$('#prev').onclick = () => player.prev();
$('#shuffle').onclick = (e) => {
  player.toggleShuffle();
  animateBtn(e.currentTarget, state.shuffle);
};
$('#repeat').onclick = (e) => {
  player.cycleRepeat();
  animateBtn(e.currentTarget, state.repeat !== 'off');
};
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

// Volume : dans l'app iPhone, la barre suit et règle le volume de l'iPhone (boutons latéraux compris).
// Dans Safari sur iPhone, seul le volume de l'appareil compte : la barre est masquée.
const volEl = $('#volume');
const iosWeb = !player.isNative && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
$('#volume-row').hidden = iosWeb;
volEl.value = state.volume;
let volDragging = false;
volEl.addEventListener('pointerdown', () => (volDragging = true));
for (const t of ['pointerup', 'pointercancel', 'change']) volEl.addEventListener(t, () => (volDragging = false));
player.onPlayerChange((what) => {
  if (what === 'volume' && !volDragging) volEl.value = state.volume;
});
let volWarned = false;
volEl.oninput = async () => {
  const ok = await player.setVolume(Number(volEl.value));
  if (!ok && !volWarned) {
    volWarned = true;
    toast('Réinstallez la nouvelle version de l’app Sonae pour régler le volume');
  }
};

// Balayer vers le bas pour fermer l'écran de lecture : l'écran suit le doigt.
let drag = null;
now.addEventListener('touchstart', (e) => {
  if (e.target.closest('.pane-queue, .pane-lyrics, input, .art-box')) return;
  drag = { y: e.touches[0].clientY, t: performance.now(), dy: 0, active: false };
}, { passive: true });
now.addEventListener('touchmove', (e) => {
  if (!drag) return;
  const dy = e.touches[0].clientY - drag.y;
  if (!drag.active && dy > 8) {
    drag.active = true;
    now.classList.add('dragging');
  }
  if (!drag.active) return;
  e.preventDefault();
  drag.dy = Math.max(0, dy);
  now.style.transform = `translate3d(0, ${drag.dy}px, 0)`;
}, { passive: false });
const endDrag = () => {
  if (!drag) return;
  const { dy, t, active } = drag;
  drag = null;
  if (!active) return;
  now.classList.remove('dragging');
  const fast = dy / (performance.now() - t) > 0.6;
  if (dy > 140 || (fast && dy > 40)) $('#now-close').click();
  else now.style.transform = '';
};
now.addEventListener('touchend', endDrag);
now.addEventListener('touchcancel', endDrag);

// Pochette en 3D : elle s'incline en suivant le doigt, puis revient en place avec un léger rebond.
// Un seul doigt suivi à la fois, une mise à jour par image affichée, et la pochette est relâchée
// dans tous les cas (doigt levé, geste annulé, app en arrière-plan, écran de lecture fermé).
const artBox = $('.art-box');
const tiltState = { id: null, rect: null, x: 0, y: 0, raf: 0 };
const applyTilt = () => {
  tiltState.raf = 0;
  const r = tiltState.rect;
  if (!r) return;
  const px = Math.min(1, Math.max(0, (tiltState.x - r.left) / r.width));
  const py = Math.min(1, Math.max(0, (tiltState.y - r.top) / r.height));
  artBox.style.setProperty('--ry', `${((px - 0.5) * 22).toFixed(2)}deg`);
  artBox.style.setProperty('--rx', `${((0.5 - py) * 22).toFixed(2)}deg`);
  artBox.style.setProperty('--mx', `${(px * 100).toFixed(1)}%`);
  artBox.style.setProperty('--my', `${(py * 100).toFixed(1)}%`);
};
const queueTilt = (e) => {
  tiltState.x = e.clientX;
  tiltState.y = e.clientY;
  if (!tiltState.raf) tiltState.raf = requestAnimationFrame(applyTilt);
};
const untilt = () => {
  if (tiltState.id == null) return;
  tiltState.id = null;
  tiltState.rect = null;
  cancelAnimationFrame(tiltState.raf);
  tiltState.raf = 0;
  artBox.classList.remove('tilting');
  for (const k of ['--rx', '--ry', '--press', '--mx', '--my']) artBox.style.removeProperty(k);
};
artBox.addEventListener('pointerdown', (e) => {
  if (now.classList.contains('video') || tiltState.id != null) return;
  e.preventDefault();
  tiltState.id = e.pointerId;
  // Mesure de la pochette à plat (sans l'inclinaison en cours).
  tiltState.rect = artBox.getBoundingClientRect();
  try { artBox.setPointerCapture(e.pointerId); } catch {}
  artBox.classList.add('tilting');
  artBox.style.setProperty('--press', '1.04');
  queueTilt(e);
});
artBox.addEventListener('pointermove', (e) => {
  if (e.pointerId === tiltState.id) queueTilt(e);
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  artBox.addEventListener(t, (e) => e.pointerId === tiltState.id && untilt());
}
document.addEventListener('visibilitychange', untilt);
window.addEventListener('blur', untilt);
// Pas de défilement, de loupe ni de menu pendant l'inclinaison (iPhone).
artBox.addEventListener('touchstart', (e) => e.cancelable && e.preventDefault(), { passive: false });
artBox.addEventListener('touchmove', (e) => e.cancelable && e.preventDefault(), { passive: false });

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
    paintNowBackground(art);
    if (themeName() === 'dynamic') applyAccent(art);
  }
  const liked = library.isLiked(s.id);
  $('#now-like').innerHTML = liked ? I.heartOn : I.heart;
  $('#now-like').classList.toggle('on', liked);
  const icon = state.playing ? I.pause : I.play;
  $('#play').innerHTML = icon;
  $('#play').classList.toggle('playing', state.playing);
  now.classList.toggle('paused', !state.playing && !state.buffering);
  $('#mini-play').innerHTML = icon;
  $('#shuffle').classList.toggle('active', state.shuffle);
  if (!$('#repeat').innerHTML) $('#repeat').innerHTML = I.repeat;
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
  // Paroles non synchronisées : même typographie que les synchronisées, toutes les lignes allumées.
  box.className = plain ? 'unsynced' : '';
  box.innerHTML = plain
    ? '<div class="unsynced-note">Paroles non synchronisées</div>' +
      plain.split('\n').map((l) => (l.trim() ? `<p>${esc(l.trim())}</p>` : '<p class="gap"></p>')).join('') +
      `<div class="src">Paroles : ${src}</div>`
    : '<div class="empty">Paroles indisponibles</div>';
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
/** Couleur moyenne de la pochette → dégradé de fond de l'écran de lecture. */
function paintNowBackground(url) {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  const neutral = () => {
    now.style.removeProperty('--now-top');
    now.style.removeProperty('--now-mid');
  };
  img.onload = () => {
    if (lastArt !== url) return;
    try {
      const c = document.createElement('canvas');
      c.width = c.height = 16;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 16, 16);
      const d = ctx.getImageData(0, 0, 16, 16).data;
      // Moyenne pondérée par la saturation : la teinte dominante, pas le gris des bords.
      let r = 0, g = 0, b = 0, w = 0;
      for (let i = 0; i < d.length; i += 4) {
        const [, s, l] = rgbToHsl(d[i], d[i + 1], d[i + 2]);
        const k = 0.15 + s * (1 - Math.abs(l - 0.5) * 1.4);
        r += d[i] * k; g += d[i + 1] * k; b += d[i + 2] * k; w += k;
      }
      const [h, s] = rgbToHsl(r / w, g / w, b / w);
      const hue = Math.round(h * 360), sat = Math.round(Math.min(s, 0.6) * 100);
      now.style.setProperty('--now-top', `hsl(${hue} ${sat}% 26%)`);
      now.style.setProperty('--now-mid', `hsl(${hue} ${Math.round(sat * 0.8)}% 11%)`);
    } catch {
      neutral();
    }
  };
  img.onerror = neutral;
  img.src = url;
}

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
    r.setProperty('--accent', THEMES[0][2]);
    r.setProperty('--on-accent', '#fff');
    return;
  }
  r.setProperty('--accent', `hsl(${Math.round(h * 360)} 85% 60%)`);
  r.setProperty('--on-accent', '#fff');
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

let usingBackup = false;
player.onPlayerChange((what) => {
  if (what?.error) return toast(what.error, what.long ? 7000 : undefined);
  // Lecteur officiel de secours : il reste visible à la place de la pochette.
  if (player.isNative && what !== 'time') {
    const backup = state.engine === 'yt';
    if (backup !== usingBackup) now.classList.toggle('video', (usingBackup = backup));
  }
  if (what === 'time') return updateTime();
  updateNow();
  if (what === 'queue' || what === 'track') renderQueue(what === 'track');
  if (what === 'track') {
    updateTime();
    if (now.querySelector('.pane-lyrics.on')) loadLyrics();
  }
});
onLibraryChange(() => {
  updateNow();
  if (curRoot === 'favorites' && !nowOpen && !$('#fav-q')?.value && document.activeElement?.id !== 'fav-q' && library.liked().length !== lastLikedCount) {
    const y = window.scrollY;
    viewFavorites();
    window.scrollTo(0, y);
  }
});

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

/* ---------- mises à jour ----------
   GitHub Pages autorise le navigateur à garder les fichiers 10 minutes en cache.
   On compare la version chargée à celle en ligne et on recharge la page si elle a changé
   (jamais pendant la lecture, pour ne pas couper la musique). */
const APP_VERSION = document.querySelector('meta[name=sonae-version]')?.content;
async function checkUpdate() {
  if (!APP_VERSION || APP_VERSION.startsWith('__') || state.playing) return;
  try {
    const r = await fetch(`version.json?t=${Date.now()}`, { cache: 'no-store' });
    const { v } = await r.json();
    if (!v || v === APP_VERSION || sessionStorage.getItem('sonae:reloaded') === v) return;
    sessionStorage.setItem('sonae:reloaded', v);
    location.reload();
  } catch {}
}
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && checkUpdate());
setTimeout(checkUpdate, 1500);

if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
applyTheme();
player.restore();
updateNow();
route();

// Comme une vraie app : pas de menu contextuel, de sélection, de glisser ni de zoom à deux doigts
// (les champs de saisie gardent la sélection et le copier-coller).
{
  const editable = (t) => t instanceof Element && t.closest('input, textarea, select, [contenteditable="true"]');
  for (const type of ['contextmenu', 'selectstart', 'dragstart']) {
    document.addEventListener(type, (e) => { if (!editable(e.target)) e.preventDefault(); }, { capture: true });
  }
  for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, (e) => e.preventDefault(), { passive: false });
  document.addEventListener('touchmove', (e) => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
}
