// Lecteur : file d'attente, lecture aléatoire/répétition, radio automatique, Media Session.
// Deux moteurs :
//  - « audio direct » : un élément <audio> lit le son fourni par le proxy (/audio/<id>).
//    C'est le seul qui continue écran verrouillé, notamment sur iPhone.
//  - lecteur intégré officiel de YouTube (IFrame API), utilisé en secours si un titre
//    ne passe pas en audio direct, ou si l'audio direct est désactivé.

import * as api from './api.js?v=__V__';
import { library, session, settings } from './store.js?v=__V__';

const listeners = new Set();
export const onPlayerChange = (fn) => listeners.add(fn);
const emit = (what) => listeners.forEach((fn) => fn(what));

export const state = {
  queue: [],
  index: -1,
  playing: false,
  buffering: false,
  position: 0,
  duration: 0,
  shuffle: false,
  repeat: 'off', // off | all | one
  autoplay: true, // radio infinie quand la file se termine
  keepScreenOn: !!localStorage.getItem('metroweb:keepScreenOn'),
  directAudio: localStorage.getItem('metroweb:directAudio') === '1',
  engine: 'audio', // moteur du titre en cours : 'audio' ou 'yt'
  // Un volume presque nul enregistré par erreur donnerait une lecture « muette » : on repart à 100 %.
  volume: ((v) => (Number.isFinite(v) && v >= 5 ? Math.min(100, v) : 100))(Number(localStorage.getItem('metroweb:volume') ?? 100)),
  get current() {
    return this.queue[this.index] || null;
  },
};

/* ---------- moteur « natif » (app iPhone Sonae) ----------
   Dans l'app Sonae, la lecture est confiée à l'iPhone (AVPlayer) : elle continue écran
   verrouillé et l'app passe seule au titre suivant, même quand la page est en pause. */

const bridge = globalThis.webkit?.messageHandlers?.sonae;
export const isNative = !!bridge;
const nativeCall = (msg) => Promise.resolve(bridge.postMessage(msg)).catch((e) => console.warn('natif', e));
const forNative = (s) => ({
  id: s.id,
  title: s.title || '',
  artist: s.artists?.map((a) => a.name).join(', ') || s.subtitle || '',
  album: s.album?.name || '',
  thumb: (s.thumb || '').replace(/=w\d+-h\d+/, '=w544-h544'),
  duration: s.duration || 0,
});
/* YouTube limite parfois la lecture directe (« confirm you're not a bot »). On n'insiste pas : aucune
   nouvelle demande directe pendant un moment, et les titres passent par le lecteur officiel de YouTube. */
const BLOCK_KEY = 'metroweb:ytBlockedUntil';
const BLOCK_COUNT = 'metroweb:ytBlocks';
const BLOCK_MIN = [5, 10, 20, 30]; // pause de plus en plus longue si les refus se répètent
const isBlocked = () => Number(localStorage.getItem(BLOCK_KEY) || 0) > Date.now();
const isBotCheck = (e) => !!e.blocked || /not a bot|robot|répondu 429/i.test(e.message || '');
/** L'iPhone (AVPlayer) joue le titre en cours, et non le lecteur officiel de secours. */
const onNative = () => isNative && state.engine === 'native';

function handleBlock() {
  const count = Number(localStorage.getItem(BLOCK_COUNT) || 0);
  localStorage.setItem(BLOCK_COUNT, String(count + 1));
  localStorage.setItem(BLOCK_KEY, String(Date.now() + BLOCK_MIN[Math.min(count, BLOCK_MIN.length - 1)] * 60000));
  const resume = !userPaused && !nativeCued;
  // File vidée côté iPhone : il cesse d'essayer les titres suivants un par un.
  state.engine = 'yt';
  nativeCall({ cmd: 'load', items: [], index: 0, start: 0, play: false, repeat: 'off' });
  state.playing = false;
  state.buffering = false;
  emit('state');
  emit({ error: 'YouTube limite la lecture directe pour le moment. Lecture par le lecteur YouTube : gardez Sonae ouverte et l’écran allumé.', long: true });
  if (resume) loadCurrent(true, state.position);
}

function syncQueue() {
  if (onNative()) nativeCall({ cmd: 'updateQueue', items: state.queue.map(forNative), index: state.index });
}

globalThis.__sonaeEvent = (e) => {
  // Lecteur de secours actif : seuls les boutons de volume de l'iPhone nous intéressent encore.
  if (!onNative() && e.type !== 'sysvolume' && e.type !== 'network') return;
  switch (e.type) {
    case 'state':
      state.playing = e.playing;
      state.buffering = e.buffering;
      emit('state');
      break;
    case 'time':
      // Le titre réellement joué par l'iPhone fait foi : rattrape un changement manqué.
      if (e.id && state.current?.id !== e.id) followNative(e.index, e.id);
      state.position = e.position || 0;
      // La lecture directe tient depuis un moment : la prochaine pause éventuelle repartira de 5 minutes.
      if (state.position > 30 && localStorage.getItem(BLOCK_COUNT)) localStorage.removeItem(BLOCK_COUNT);
      if (e.duration) state.duration = e.duration;
      emit('time');
      break;
    case 'track':
      // L'iPhone est passé seul à un autre titre (fin de titre, écran verrouillé…).
      followNative(e.index, e.id);
      break;
    case 'error':
      if (isBotCheck(e)) return handleBlock();
      emit({ error: e.message || 'Lecture impossible — titre suivant' });
      break;
    case 'network':
      // Autre réseau (Wi-Fi ↔ 4G) : le prochain titre retente la lecture directe.
      localStorage.removeItem(BLOCK_KEY);
      break;
    case 'sysvolume':
      sysVolume = true;
      state.volume = Math.round((e.value || 0) * 100);
      emit('volume');
      break;
    case 'queueEnd':
      state.playing = false;
      emit('state');
      if (state.autoplay) extendWithRadio().then(() => state.index < state.queue.length - 1 && next(true));
      break;
  }
};

/** Aligne l'interface sur le titre que l'iPhone joue vraiment. */
function followNative(index, id) {
  let i = index;
  if (id && state.queue[i]?.id !== id) {
    const hits = state.queue.map((s, k) => (s.id === id ? k : -1)).filter((k) => k >= 0);
    if (!hits.length) return;
    i = hits.reduce((a, b) => (Math.abs(b - index) < Math.abs(a - index) ? b : a));
  }
  if (i === state.index || !state.queue[i]) return;
  state.index = i;
  state.position = 0;
  state.duration = state.current.duration || 0;
  library.pushHistory(state.current);
  emit('track');
  persist();
  if (state.autoplay && state.index >= state.queue.length - 3) extendWithRadio();
}

let yt = null;
let ready;
let tick = null;
let radioLoading = false;
let userPaused = false;
let nativeCued = false; // titre seulement préparé (restauration au lancement), pas lancé
let ytErrors = 0;
let ytWatchdog = 0;
let lastResume = 0;
let hiddenAt = 0;
let lastLoad = 0;
// Relance automatique seulement juste après le verrouillage ou un changement de titre,
// pour ne pas relancer la musique si on débranche ses écouteurs, par exemple.
const autoResumeWindow = () => Date.now() - hiddenAt < 5000 || Date.now() - lastLoad < 10000;
document.addEventListener('visibilitychange', () => document.hidden && (hiddenAt = Date.now()));

/* ---------- moteur « audio direct » ---------- */

const audio = new Audio();
audio.preload = 'auto';
audio.volume = state.volume / 100;
audio.setAttribute('playsinline', '');
let pendingSeek = 0;
let audioWatchdog = null;
let lastPersist = 0;

function audioUrl(id) {
  const proxy = (settings.get('proxy') || '').replace(/\/+$/, '');
  if (!proxy) return null;
  const vd = localStorage.getItem('metroweb:visitor');
  return `${proxy}/audio/${id}${vd ? `?vd=${encodeURIComponent(vd)}` : ''}`;
}

const isAudio = () => state.engine === 'audio';

audio.addEventListener('loadedmetadata', () => {
  if (pendingSeek) {
    audio.currentTime = pendingSeek;
    pendingSeek = 0;
  }
  if (isFinite(audio.duration)) state.duration = audio.duration;
});
audio.addEventListener('playing', () => {
  if (!isAudio()) return;
  clearTimeout(audioWatchdog);
  state.playing = true;
  state.buffering = false;
  keepAwake();
  updateMediaSession();
  emit('state');
});
audio.addEventListener('pause', () => {
  if (!isAudio() || audio.ended) return;
  state.playing = false;
  updateMediaSession();
  emit('state');
});
audio.addEventListener('waiting', () => {
  if (!isAudio()) return;
  state.buffering = true;
  emit('state');
});
audio.addEventListener('timeupdate', () => {
  if (!isAudio()) return;
  state.position = audio.currentTime || 0;
  if (isFinite(audio.duration)) state.duration = audio.duration;
  emit('time');
  setPosition();
  if (Date.now() - lastPersist > 5000) (lastPersist = Date.now()), persist();
});
audio.addEventListener('ended', () => {
  if (!isAudio()) return;
  state.playing = false;
  if (state.repeat === 'one') {
    audio.currentTime = 0;
    audio.play();
    return;
  }
  next(true);
});
audio.addEventListener('error', () => {
  if (isAudio() && audio.src && audio.getAttribute('data-id') === state.current?.id) fallbackToYouTube();
});

/** L'audio direct a échoué pour ce titre : on bascule sur le lecteur YouTube. */
export function switchToVideo() {
  fallbackToYouTube(true);
}

function fallbackToYouTube(silent = false) {
  clearTimeout(audioWatchdog);
  const song = state.current;
  if (!song || !isAudio()) return;
  console.warn('Audio direct indisponible, lecteur YouTube pour', song.id);
  const pos = audio.currentTime || state.position || 0;
  audio.removeAttribute('src');
  audio.removeAttribute('data-id');
  audio.load();
  state.engine = 'yt';
  if (!silent) emit({ error: 'Audio direct indisponible pour ce titre : lecteur YouTube (s’arrête écran verrouillé)' });
  loadIframeApi().then((p) => p.loadVideoById({ videoId: song.id, startSeconds: pos }));
}

function setPosition() {
  if (!('setPositionState' in (navigator.mediaSession || {})) || !state.duration) return;
  try {
    navigator.mediaSession.setPositionState({ duration: state.duration, position: Math.min(state.position, state.duration), playbackRate: 1 });
  } catch {}
}

function loadIframeApi() {
  if (ready) return ready;
  ready = new Promise((resolve) => {
    window.onYouTubeIframeAPIReady = () => {
      yt = new YT.Player('yt-player', {
        host: 'https://www.youtube-nocookie.com',
        width: '100%',
        height: '100%',
        playerVars: { playsinline: 1, controls: 0, disablekb: 1, rel: 0, iv_load_policy: 3, modestbranding: 1, fs: 0 },
        events: {
          onReady: () => {
            yt.setVolume(state.volume);
            resolve(yt);
          },
          onStateChange: onStateChange,
          onError: onError,
        },
      });
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    document.head.appendChild(s);
  });
  return ready;
}

function onStateChange(e) {
  if (state.engine !== 'yt') return;
  const S = YT.PlayerState;
  state.buffering = e.data === S.BUFFERING;
  if (e.data === S.PLAYING) {
    state.playing = true;
    ytErrors = 0;
    clearTimeout(ytWatchdog);
    keepAwake();
    state.duration = yt.getDuration() || state.current?.duration || 0;
    startTick();
  } else if (e.data === S.PAUSED) {
    // Le navigateur met en pause le lecteur intégré quand l'écran se verrouille :
    // si ce n'est pas l'utilisateur qui a demandé la pause, on relance aussitôt.
    if (document.hidden && !userPaused && autoResumeWindow() && Date.now() - lastResume > 1500) {
      lastResume = Date.now();
      setTimeout(() => !userPaused && yt.playVideo(), 300);
      return;
    }
    state.playing = false;
  } else if (e.data === S.CUED && document.hidden && !userPaused && Date.now() - lastLoad < 10000) {
    // Titre suivant chargé en arrière-plan mais pas démarré : on le lance.
    yt.playVideo();
    return;
  } else if (e.data === S.ENDED) {
    state.playing = false;
    if (state.repeat === 'one') return seek(0), play();
    next(true);
  }
  updateMediaSession();
  emit('state');
}

function onError(e) {
  if (state.engine !== 'yt') return;
  // 100 : supprimée ; 101/150 : intégration interdite par l'ayant droit.
  clearTimeout(ytWatchdog);
  // Plusieurs échecs de suite : on s'arrête au lieu de faire défiler toute la file.
  if (++ytErrors >= 3) {
    ytErrors = 0;
    state.playing = state.buffering = false;
    emit('state');
    return emit({ error: 'YouTube refuse la lecture pour le moment. Réessayez plus tard.', long: true });
  }
  const msg = e.data === 101 || e.data === 150 ? 'Ce titre ne peut pas être lu hors de YouTube' : 'Lecture impossible';
  emit({ error: `${msg} — titre suivant` });
  setTimeout(() => next(true), 800);
}

function startTick() {
  clearInterval(tick);
  tick = setInterval(() => {
    if (state.engine !== 'yt' || !yt?.getCurrentTime) return;
    state.position = yt.getCurrentTime() || 0;
    state.duration = yt.getDuration() || state.duration;
    emit('time');
    setPosition();
    if (Math.floor(state.position) % 5 === 0) persist();
  }, 500);
}

function persist() {
  session.save({ queue: state.queue.slice(0, 500), index: state.index, position: state.position, shuffle: state.shuffle, repeat: state.repeat, autoplay: state.autoplay });
}

async function loadCurrent(autoplay = true, start = 0) {
  const song = state.current;
  if (!song) return;
  state.position = start;
  state.duration = song.duration || 0;
  state.buffering = true;
  emit('track');
  updateMediaSession();
  lastLoad = Date.now();
  if (autoplay) userPaused = false;
  if (autoplay) library.pushHistory(song);
  persist();
  if (state.autoplay && state.index >= state.queue.length - 2) extendWithRadio();

  if (isNative && !isBlocked()) {
    state.engine = 'native';
    nativeCued = !autoplay;
    clearTimeout(ytWatchdog);
    yt?.stopVideo?.();
    if (!state.keepScreenOn) releaseAwake();
    nativeCall({ cmd: 'load', items: state.queue.map(forNative), index: state.index, start, play: autoplay, repeat: state.repeat });
    if (!volumeSent) setVolume(state.volume);
    return;
  }

  const src = !isNative && state.directAudio && audioUrl(song.id);
  if (src) {
    // Pas d'« await » avant audio.play() : sur iPhone, la lecture doit partir du geste de l'utilisateur.
    state.engine = 'audio';
    yt?.stopVideo?.();
    clearTimeout(audioWatchdog);
    pendingSeek = start;
    audio.setAttribute('data-id', song.id);
    audio.src = src;
    if (autoplay) {
      audio.play().catch((e) => {
        if (e.name === 'NotAllowedError') {
          state.playing = false;
          emit('state');
        }
      });
      // Rien au bout de 15 s (flux bloqué) : on passe au lecteur YouTube.
      audioWatchdog = setTimeout(() => audio.getAttribute('data-id') === song.id && audio.readyState < 3 && !document.hidden && fallbackToYouTube(), 15000);
    }
    return;
  }

  state.engine = 'yt';
  audio.pause();
  if (isNative && autoplay) {
    clearTimeout(ytWatchdog);
    ytWatchdog = setTimeout(() => {
      if (state.current !== song || state.engine !== 'yt' || state.playing || userPaused) return;
      state.buffering = false;
      emit('state');
      emit({ error: 'YouTube ne lance pas ce titre. Réessayez plus tard.', long: true });
    }, 20000);
  }
  const p = await loadIframeApi();
  if (state.current !== song || state.engine !== 'yt') return;
  if (autoplay) p.loadVideoById({ videoId: song.id, startSeconds: start });
  else p.cueVideoById({ videoId: song.id, startSeconds: start });
}

async function extendWithRadio() {
  const seed = state.current;
  if (!seed || radioLoading) return;
  radioLoading = true;
  try {
    const { items } = await api.radio(seed.id);
    // La radio commence par le titre de départ : on complète ses métadonnées (lien partagé, etc.).
    const self = items.find((s) => s.id === seed.id);
    if (self) {
      Object.assign(seed, { ...self, album: seed.album || self.album });
      emit('track-meta');
    }
    const known = new Set(state.queue.map((s) => s.id));
    const add = items.filter((s) => !known.has(s.id));
    if (add.length) {
      state.queue.push(...add);
      emit('queue');
      persist();
      syncQueue();
    }
  } catch (e) {
    console.warn('radio', e);
  } finally {
    radioLoading = false;
  }
}

/* ---------- commandes ---------- */

/** Lecture aléatoire activée d'office au lancement d'un titre (réglable dans Réglages). */
export const shuffleByDefault = () => localStorage.getItem('metroweb:shuffleDefault') !== '0';
export function setShuffleByDefault(on) {
  localStorage.setItem('metroweb:shuffleDefault', on ? '1' : '0');
}

export function playList(songs, start = 0, { shuffle } = {}) {
  const list = songs.filter((s) => s.type === 'song');
  if (!list.length) return;
  let queue = [...list];
  let index = Math.max(0, list.indexOf(songs[start]) >= 0 ? list.indexOf(songs[start]) : start);
  // Bouton « Aléatoire » : tout est mélangé. Toucher un titre : il est lu d'abord, la suite est mélangée.
  const keepFirst = shuffle === undefined;
  if (keepFirst) shuffle = shuffleByDefault();
  unshuffled = shuffle ? [...list] : null;
  if (shuffle) {
    queue = keepFirst ? [queue[index], ...shuffled(queue.filter((_, i) => i !== index))] : shuffled(queue);
    index = 0;
  }
  state.queue = queue;
  state.index = index;
  state.shuffle = shuffle;
  emit('queue');
  loadCurrent(true);
}

/** Lance un titre seul, suivi d'une radio générée par YouTube Music (comme Metrolist). */
export function playRadio(song) {
  state.queue = [song];
  state.index = 0;
  emit('queue');
  loadCurrent(true);
  extendWithRadio();
}

export function playNext(songs) {
  const list = [].concat(songs).filter((s) => s.type === 'song');
  if (!state.current) return playList(list);
  state.queue.splice(state.index + 1, 0, ...list);
  emit('queue');
  persist();
  syncQueue();
}

export function addToQueue(songs) {
  const list = [].concat(songs).filter((s) => s.type === 'song');
  if (!state.current) return playList(list);
  state.queue.push(...list);
  emit('queue');
  persist();
  syncQueue();
}

export function jump(i) {
  if (i < 0 || i >= state.queue.length) return;
  state.index = i;
  loadCurrent(true);
}

export function removeAt(i) {
  if (i === state.index) return;
  state.queue.splice(i, 1);
  if (i < state.index) state.index--;
  emit('queue');
  persist();
  syncQueue();
}

export function move(from, to) {
  const [s] = state.queue.splice(from, 1);
  state.queue.splice(to, 0, s);
  if (state.index === from) state.index = to;
  else if (from < state.index && to >= state.index) state.index--;
  else if (from > state.index && to <= state.index) state.index++;
  emit('queue');
  persist();
  syncQueue();
}

export function play() {
  userPaused = false;
  if (!state.current) return;
  nativeCued = false;
  if (onNative()) return void nativeCall({ cmd: 'play' });
  if (isAudio()) {
    if (!audio.getAttribute('data-id')) return loadCurrent(true, state.position);
    audio.play().catch(() => {});
    return;
  }
  if (!yt) return loadCurrent(true, state.position);
  yt.playVideo();
}
export function pause() {
  userPaused = true;
  if (onNative()) return void nativeCall({ cmd: 'pause' });
  if (isAudio()) audio.pause();
  else yt?.pauseVideo();
}
export function toggle() {
  state.playing ? pause() : play();
}
export function seek(sec) {
  state.position = sec;
  if (onNative()) nativeCall({ cmd: 'seek', time: sec });
  else if (isAudio()) {
    if (audio.readyState > 0) audio.currentTime = sec;
    else pendingSeek = sec;
  } else yt?.seekTo(sec, true);
  emit('time');
}

export function next(auto = false) {
  if (state.index < state.queue.length - 1) {
    state.index++;
    loadCurrent(true);
  } else if (state.repeat === 'all' && state.queue.length) {
    state.index = 0;
    loadCurrent(true);
  } else if (!auto) {
    extendWithRadio().then(() => state.index < state.queue.length - 1 && next());
  }
}

export function prev() {
  if (state.position > 4) return seek(0);
  if (state.index > 0) {
    state.index--;
    loadCurrent(true);
  } else seek(0);
}

/** Ordre d'origine de la file, pour le retrouver quand on désactive l'aléatoire. */
let unshuffled = null;

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function toggleShuffle() {
  state.shuffle = !state.shuffle;
  const cur = state.current;
  if (state.shuffle && cur) {
    unshuffled = [...state.queue];
    const rest = shuffled(state.queue.filter((_, i) => i !== state.index));
    state.queue = [cur, ...rest];
    state.index = 0;
  } else if (!state.shuffle && cur && unshuffled) {
    // Retour à l'ordre d'origine ; les titres ajoutés entre-temps restent à la fin.
    const inQueue = new Set(state.queue);
    const back = unshuffled.filter((s) => inQueue.has(s));
    const kept = new Set(back);
    state.queue = [...back, ...state.queue.filter((s) => !kept.has(s))];
    state.index = Math.max(0, state.queue.indexOf(cur));
    unshuffled = null;
  }
  emit('queue');
  persist();
  syncQueue();
}

export function cycleRepeat() {
  // Deux états : répéter le titre en cours, ou non.
  state.repeat = state.repeat === 'off' ? 'one' : 'off';
  if (onNative()) nativeCall({ cmd: 'repeat', mode: state.repeat });
  emit('state');
  persist();
}

/** Validité de la signature de l'app iPhone : { expires, created } en millisecondes, ou null. */
export async function signingInfo() {
  if (!isNative) return null;
  try {
    const r = await bridge.postMessage({ cmd: 'signing' });
    return r?.available ? r : null;
  } catch {
    return null; // app iPhone trop ancienne
  }
}

/** Ouvre la feuille de partage de l'iPhone pour un fichier. Renvoie null si l'app est trop ancienne. */
export async function shareFile(name, text) {
  if (!isNative) return null;
  try {
    return { done: !!(await bridge.postMessage({ cmd: 'share', name, text })) };
  } catch (e) {
    return /inconnue/i.test(e?.message || String(e)) ? null : { error: e?.message || String(e) };
  }
}

let volumeSent = false;
// App iPhone récente : la barre de volume EST le volume de l'iPhone (boutons latéraux compris).
let sysVolume = false;
if (isNative) {
  bridge.postMessage({ cmd: 'sysVolumeGet' }).then((v) => {
    sysVolume = true;
    volumeSent = true;
    state.volume = Math.round(Number(v) * 100);
    // Le volume propre à Sonae revient à 100 % : seul compte celui de l'iPhone.
    bridge.postMessage({ cmd: 'volume', value: 1 }).catch(() => {});
    emit('volume');
  }).catch(() => {});
}
/** Volume (0–100). Dans l'app iPhone récente : volume de l'iPhone. Renvoie false si l'app iPhone est trop ancienne. */
export async function setVolume(v) {
  if (sysVolume) {
    state.volume = Math.round(Math.min(100, Math.max(0, v)));
    bridge.postMessage({ cmd: 'sysVolumeSet', value: state.volume / 100 }).catch(() => {});
    return true;
  }
  state.volume = Math.round(Math.min(100, Math.max(0, v)));
  localStorage.setItem('metroweb:volume', state.volume);
  audio.volume = state.volume / 100;
  yt?.setVolume?.(state.volume);
  if (!isNative) return true;
  volumeSent = true;
  try {
    await bridge.postMessage({ cmd: 'volume', value: state.volume / 100 });
    return true;
  } catch {
    return false;
  }
}

export function setDirectAudio(v) {
  state.directAudio = v;
  localStorage.setItem('metroweb:directAudio', v ? '1' : '0');
}

/* ---------- Media Session (écran verrouillé, casque, notification) ---------- */

function updateMediaSession() {
  if (onNative() || !('mediaSession' in navigator)) return;
  const s = state.current;
  if (!s) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: s.title,
    artist: s.artists?.map((a) => a.name).join(', ') || s.subtitle || '',
    album: s.album?.name || '',
    artwork: s.thumb ? [{ src: s.thumb.replace(/=w\d+-h\d+/, '=w512-h512'), sizes: '512x512' }] : [],
  });
  navigator.mediaSession.playbackState = state.playing ? 'playing' : 'paused';
}

if ('mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  const h = (a, f) => {
    try {
      ms.setActionHandler(a, f);
    } catch {}
  };
  h('play', play);
  h('pause', pause);
  h('nexttrack', () => next());
  h('previoustrack', prev);
  h('seekto', (d) => seek(d.seekTime));
  h('seekforward', () => seek(state.position + 10));
  h('seekbackward', () => seek(Math.max(0, state.position - 10)));
}

/* ---------- restauration de la session précédente ---------- */

export function restore() {
  const s = session.load();
  if (!s?.queue?.length) return;
  Object.assign(state, { queue: s.queue, index: Math.min(s.index, s.queue.length - 1), shuffle: !!s.shuffle, repeat: s.repeat === 'one' ? 'one' : 'off', autoplay: s.autoplay !== false, position: s.position || 0 });
  state.duration = state.current?.duration || 0;
  emit('queue');
  emit('track');
  loadCurrent(false, state.position);
}

export function setAutoplay(v) {
  state.autoplay = v;
  persist();
}

/* ---------- garder l'écran allumé pendant la lecture (option) ---------- */

let wakeLock = null;
async function keepAwake() {
  // Lecteur de secours dans l'app iPhone : l'écran doit rester allumé pour que la musique continue.
  if (!(state.keepScreenOn || (isNative && !onNative())) || !('wakeLock' in navigator) || wakeLock || document.hidden) return;
  try {
    wakeLock = await navigator.wakeLock.request('screen');
    wakeLock.addEventListener('release', () => (wakeLock = null));
  } catch {}
}
function releaseAwake() {
  wakeLock?.release();
  wakeLock = null;
}
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && state.playing) keepAwake();
  // De retour sur l'app : si la lecture a été coupée malgré tout, on reprend.
  if (!document.hidden && state.engine === 'yt' && !userPaused && state.current && yt?.getPlayerState?.() === YT.PlayerState.PAUSED) yt.playVideo();
});

export function setKeepScreenOn(v) {
  state.keepScreenOn = v;
  localStorage.setItem('metroweb:keepScreenOn', v ? '1' : '');
  v && state.playing ? keepAwake() : releaseAwake();
}
