// Stockage local : réglages, titres aimés, playlists locales, historique, éléments enregistrés.

const KEY = 'metroweb:';
const read = (k, d) => {
  try {
    const v = localStorage.getItem(KEY + k);
    return v == null ? d : JSON.parse(v);
  } catch {
    return d;
  }
};
const write = (k, v) => localStorage.setItem(KEY + k, JSON.stringify(v));

const listeners = new Set();
export const onLibraryChange = (fn) => listeners.add(fn);
const emit = () => listeners.forEach((fn) => fn());

// URL du proxy par défaut : celle définie dans config.js au déploiement, sinon vide.
const defaults = { proxy: globalThis.METROWEB_CONFIG?.proxy || '', hl: '', gl: '' };

export const settings = {
  get: (k) => read('settings', defaults)[k] || defaults[k],
  set(k, v) {
    const s = { ...defaults, ...read('settings', defaults), [k]: v };
    write('settings', s);
  },
};

const slim = (s) => ({ type: 'song', id: s.id, title: s.title, artists: s.artists || [], subtitle: s.subtitle || '', thumb: s.thumb || '', duration: s.duration || 0, album: s.album });

export const library = {
  liked: () => read('liked', []),
  isLiked: (id) => read('liked', []).some((s) => s.id === id),
  toggleLike(song) {
    const list = read('liked', []);
    const i = list.findIndex((s) => s.id === song.id);
    if (i >= 0) list.splice(i, 1);
    else list.unshift(slim(song));
    write('liked', list);
    emit();
    return i < 0;
  },

  history: () => read('history', []),
  pushHistory(song) {
    const list = read('history', []).filter((s) => s.id !== song.id);
    list.unshift({ ...slim(song), playedAt: Date.now() });
    write('history', list.slice(0, 300));
    emit();
  },
  clearHistory() {
    write('history', []);
    emit();
  },

  saved: () => read('saved', []),
  isSaved: (id) => read('saved', []).some((x) => x.id === id),
  toggleSaved(item) {
    const list = read('saved', []);
    const i = list.findIndex((x) => x.id === item.id);
    if (i >= 0) list.splice(i, 1);
    else list.unshift({ type: item.type, id: item.id, title: item.title, subtitle: item.subtitle || '', thumb: item.thumb || '' });
    write('saved', list);
    emit();
    return i < 0;
  },

  playlists: () => read('playlists', []),
  playlist: (id) => read('playlists', []).find((p) => p.id === id),
  createPlaylist(name) {
    const list = read('playlists', []);
    const p = { id: 'local-' + Date.now().toString(36), name, tracks: [], createdAt: Date.now() };
    list.unshift(p);
    write('playlists', list);
    emit();
    return p;
  },
  renamePlaylist(id, name) {
    const list = read('playlists', []);
    const p = list.find((x) => x.id === id);
    if (p) p.name = name;
    write('playlists', list);
    emit();
  },
  deletePlaylist(id) {
    write('playlists', read('playlists', []).filter((p) => p.id !== id));
    emit();
  },
  addToPlaylist(id, songs) {
    const list = read('playlists', []);
    const p = list.find((x) => x.id === id);
    if (!p) return 0;
    let n = 0;
    for (const s of songs) {
      if (!p.tracks.some((t) => t.id === s.id)) {
        p.tracks.push(slim(s));
        n++;
      }
    }
    write('playlists', list);
    emit();
    return n;
  },
  removeFromPlaylist(id, songId) {
    const list = read('playlists', []);
    const p = list.find((x) => x.id === id);
    if (p) p.tracks = p.tracks.filter((t) => t.id !== songId);
    write('playlists', list);
    emit();
  },

  export() {
    return JSON.stringify({ version: 1, liked: read('liked', []), playlists: read('playlists', []), saved: read('saved', []), history: read('history', []) }, null, 2);
  },
  // Fusion : ce qui est déjà sur l'appareil est conservé, les éléments importés absents sont ajoutés.
  import(json) {
    // Retire un éventuel marqueur BOM ajouté par certaines messageries.
    const data = JSON.parse(String(json).replace(/^\uFEFF/, '').trim());
    if (!data || !['liked', 'playlists', 'saved', 'history'].some((k) => Array.isArray(data[k]))) throw new Error('vide');
    let added = 0;
    for (const k of ['liked', 'playlists', 'saved', 'history']) {
      if (!Array.isArray(data[k])) continue;
      const cur = read(k, []);
      const ids = new Set(cur.map((x) => x.id));
      const extra = data[k].filter((x) => x?.id && !ids.has(x.id));
      if (k === 'liked') added = extra.length;
      write(k, k === 'history' ? [...cur, ...extra].slice(0, 300) : [...cur, ...extra]);
    }
    emit();
    return added;
  },
};

export const session = {
  load: () => read('session', null),
  save: (s) => write('session', s),
};
