// Modelo del proyecto, guardado local y cliente de la API.
import { ART_KEYS } from './engine/art.js';
import { forgetInvite, inviteHeader } from './invite.js';

export const uid = () => Math.random().toString(36).slice(2, 10);

export const EMOJI_GROUPS = {
  Dibujos: ART_KEYS,
  Animales: '🐱 🐶 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🐤 🦆 🦉 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🦖 🦕 🐙 🦑 🦀 🐠 🐟 🐬 🐳 🦈 🐊 🐘 🦒 🦓 🐒 🦔 🐾'.split(' '),
  Personas: '😀 😎 🤩 😜 🤖 👽 👻 💀 🤡 🥷 🧙 🧚 🧛 🧜 🦸 🦹 👸 🤴 👷 👩‍🚀 🧑‍🚒 🧑‍🍳 🏃 💃 🕺 🤸 🙋'.split(' '),
  Comida: '🍎 🍌 🍉 🍇 🍓 🍒 🍑 🍍 🥕 🌽 🍕 🍔 🌭 🍟 🍩 🍪 🎂 🍦 🍭 🍬 🧁 🥚 🧀'.split(' '),
  Naturaleza: '🌳 🌲 🌵 🌴 🌷 🌻 🌹 🍀 🍄 🌸 🍁 🌈 ☀️ 🌙 ⭐ 🌟 ☁️ ⚡ ❄️ 🔥 💧 🌊 🌋 🪨 🌍 🪐 ☄️'.split(' '),
  Objetos: '⚽ 🏀 🏈 🎾 🎱 🏓 🎮 🕹️ 🎲 🧩 🎈 🎁 🏆 🥇 🔑 💎 🪙 💰 🧲 💣 🔫 🗡️ 🛡️ 🏹 🪄 📦 🧺 🔔 🎸 🥁 🎺 🎨 ✏️ 🚩 🏁'.split(' '),
  Vehículos: '🚗 🚕 🚙 🚌 🏎️ 🚓 🚑 🚒 🚜 🚲 🛴 🛹 🚀 🛸 ✈️ 🚁 ⛵ 🚢 🚂 🛶'.split(' '),
  Formas: '🟥 🟧 🟨 🟩 🟦 🟪 🟫 ⬛ ⬜ 🔴 🟠 🟡 🟢 🔵 🟣 ⚫ ⚪ ❤️ 💜 💙 💚 💛 🧡 ⭕ ❌ ✅ ➡️ ⬆️ 💥 ✨ 💫 💨'.split(' '),
};

export function newSprite(emoji = '🐱', name, others = []) {
  let base = name || 'Objeto';
  let n = base, i = 2;
  const names = new Set(others.map((s) => s.name));
  while (names.has(n)) n = `${base}${i++}`;
  return {
    id: uid(), name: n, costumes: [emoji], costume: 0,
    x: Math.round(Math.random() * 200 - 100), y: Math.round(Math.random() * 120 - 60),
    dir: 90, size: 100, visible: true, rotation: 'lr', blocks: null,
  };
}

/** Modo del editor: 'facil' (súper bloques) o 'pro' (todos los bloques). */
export const projectMode = (p) => (p?.mode === 'facil' ? 'facil' : 'pro');
const LS_MODE = 'mundimania:mode';
// la primera vez se arranca en modo Fácil; después, el último modo que eligió el usuario
export const getModePref = () => (localStorage.getItem(LS_MODE) === 'pro' ? 'pro' : 'facil');
export const setModePref = (m) => { try { localStorage.setItem(LS_MODE, m); } catch { /* sin espacio */ } };

export function newProject(mode = 'pro') {
  const cat = newSprite('🐱', 'Gato');
  cat.x = 0; cat.y = 0;
  if (mode === 'facil') {
    // tarjetas: con su botón 🔍 abrir se ven sus bloques de verdad
    cat.blocks = { blocks: { languageVersion: 0, blocks: [
      { type: 'ez_say', x: 30, y: 30, fields: { TEXT: '¡Hola! 🐱' } },
      { type: 'ez_player', x: 30, y: 110, fields: { MODE: 'free', V: 6 } },
    ] } };
    return { version: 1, mode, title: 'Mi juego', author: '', background: 'cielo', variables: [], controls: 'auto', sprites: [cat] };
  }
  cat.blocks = {
    blocks: {
      languageVersion: 0,
      blocks: [{
        type: 'ev_flag', x: 30, y: 30,
        next: { block: { type: 'lo_say_secs', inputs: {
          TEXT: { shadow: { type: 'text', fields: { TEXT: '¡Hola! 🐱' } } },
          SECS: { shadow: { type: 'math_number', fields: { NUM: 3 } } },
        } } },
      }],
    },
  };
  return { version: 1, title: 'Mi proyecto', author: '', background: 'cielo', variables: [], controls: 'auto', sprites: [cat] };
}

// ---------- guardado local ----------
const LS_CURRENT = 'mundimania:current';
const LS_OWNED = 'mundimania:owned'; // { serverId: editToken }
const LS_AUTHOR = 'mundimania:author';

export function loadLocal() {
  try { return JSON.parse(localStorage.getItem(LS_CURRENT)); } catch { return null; }
}
export function saveLocal(state) {
  try { localStorage.setItem(LS_CURRENT, JSON.stringify(state)); } catch { /* lleno */ }
}
export function getOwned() {
  try { return JSON.parse(localStorage.getItem(LS_OWNED)) || {}; } catch { return {}; }
}
function setOwned(id, token) {
  const o = getOwned();
  o[id] = token;
  localStorage.setItem(LS_OWNED, JSON.stringify(o));
}
export const getAuthor = () => localStorage.getItem(LS_AUTHOR) || '';
export const setAuthor = (a) => localStorage.setItem(LS_AUTHOR, a);

// ---------- API ----------
// Quien entra con el QR "solo para jugar" no tiene código de invitación: manda el pase de ese proyecto.
let playPass = null;
export const setPlayPass = (pass) => { playPass = pass; };
async function api(path, opts = {}) {
  const auth = playPass ? { 'X-Play-Pass': playPass } : inviteHeader();
  const r = await fetch('/api' + path, { ...opts, headers: { 'Content-Type': 'application/json', ...auth, ...(opts.headers || {}) } });
  const body = await r.json().catch(() => ({}));
  // el admin cambió el código de invitación: hay que pedirlo de nuevo
  if (r.status === 401 && body.error === 'invite') { forgetInvite(); window.dispatchEvent(new Event('mundimania:invite')); }
  if (!r.ok) throw Object.assign(new Error(body.error || `HTTP ${r.status}`), { info: body });
  return body;
}

export async function saveRemote(project, { serverId, thumbnail, shared }) {
  const payload = JSON.stringify({ title: project.title, author: project.author, data: project, thumbnail, shared });
  const token = serverId && getOwned()[serverId];
  if (serverId && token) {
    try {
      await api(`/projects/${serverId}`, { method: 'PUT', body: payload, headers: { 'X-Edit-Token': token } });
      return serverId;
    } catch (e) {
      if (!/forbidden|not_found/.test(e.message)) throw e;
    }
  }
  const r = await api('/projects', { method: 'POST', body: payload });
  setOwned(r.id, r.editToken);
  return r.id;
}

/**
 * Guardado automático en la nube: actualiza el proyecto sin cambiar si está publicado en la comunidad
 * o, si todavía no estaba en la nube, lo guarda privado (sin publicar). Devuelve el id.
 */
export async function autosaveRemote(project, { serverId, thumbnail }) {
  const token = serverId && getOwned()[serverId];
  if (serverId && token) {
    const payload = JSON.stringify({ title: project.title, author: project.author, data: project, thumbnail, autosave: true });
    try {
      await api(`/projects/${serverId}`, { method: 'PUT', body: payload, headers: { 'X-Edit-Token': token } });
      return serverId;
    } catch (e) {
      if (!/forbidden|not_found/.test(e.message)) throw e;
    }
  }
  return saveRemote(project, { serverId: null, thumbnail, shared: false });
}

export const loadRemote = (id) => api(`/projects/${encodeURIComponent(id)}`);
export const fetchGallery = (sort = 'new') => api(`/gallery?limit=48&sort=${sort}`);
export const likeRemote = (id) => api(`/projects/${encodeURIComponent(id)}/like`, { method: 'POST' });
export const countPlay = (id) => api(`/projects/${encodeURIComponent(id)}/play`, { method: 'POST' }).catch(() => {});
/** El pase para el QR "solo para jugar" de un proyecto guardado en la nube. */
export const fetchPlayPass = (id) => api(`/projects/${encodeURIComponent(id)}/pass`,
  { method: 'POST', headers: { 'X-Edit-Token': getOwned()[id] || '' } }).then((r) => r.pass);
/** Anula los QR ya repartidos de ese proyecto (dejan de andar) y devuelve el pase nuevo. */
export const revokePlayPass = (id) => api(`/projects/${encodeURIComponent(id)}/pass/revoke`,
  { method: 'POST', headers: { 'X-Edit-Token': getOwned()[id] || '' } }).then((r) => r.pass);
/** El enlace que va en el QR: se juega sin código de invitación y no se puede cambiar nada. */
export const guestPlayLink = (id, pass) => `${location.origin}${location.pathname}#/jugar/${id}?pase=${pass}`;
/** Si la página se abrió con el enlace del QR: { id, pass } (o null). */
export function guestRoute() {
  const m = location.hash.match(/^#\/jugar\/([A-Za-z0-9_-]{4,20})\?(.*)$/);
  const pass = m && new URLSearchParams(m[2]).get('pase');
  return pass && /^[A-Za-z0-9_-]{22}$/.test(pass) ? { id: m[1], pass } : null;
}
export const isOwned = (id) => !!getOwned()[id];
export const ownerKey = (id) => getOwned()[id] || null;
/** Prueba la llave de un enlace con permiso y, si sirve, este dispositivo pasa a poder editar el proyecto. */
export async function claimKey(id, key) {
  const r = await api(`/projects/${encodeURIComponent(id)}/check`, { method: 'POST', headers: { 'X-Edit-Token': key } });
  if (r.ok) setOwned(id, key);
  return !!r.ok;
}

// ---------- niveles ----------
// El nivel 1 vive arriba de todo en el proyecto (sprites, background, stage), igual que siempre,
// así los proyectos viejos siguen andando. Los niveles 2, 3… están en project.levels.

export const MAX_LEVELS = 10;
export const levelCount = (p) => 1 + (p?.levels?.length || 0);

/** Lista de niveles: [{ id, sprites, background, stage }, ...]. */
export function toLevels(p) {
  return [{ id: 'main', sprites: p.sprites, background: p.background, stage: p.stage }, ...(p.levels || [])];
}
/** Vuelve a armar el proyecto a partir de la lista de niveles. */
export function fromLevels(p, list) {
  const [first, ...rest] = list;
  const out = { ...p, sprites: first.sprites, background: first.background, stage: first.stage };
  if (rest.length) out.levels = rest; else delete out.levels;
  return out;
}

/** El proyecto visto desde un nivel: sprites, fondo y tamaño son los de ese nivel. */
export function levelView(p, i) {
  const l = i > 0 && p.levels?.[i - 1];
  return l ? { ...p, sprites: l.sprites, background: l.background, stage: l.stage } : p;
}
/** Guarda en el nivel i lo que cambió en su vista (objetos, fondo, tamaño); el resto es del proyecto entero. */
export function levelWrite(p, i, view) {
  const list = toLevels(p);
  if (!list[i]) return view;
  list[i] = { ...list[i], sprites: view.sprites, background: view.background, stage: view.stage };
  const top = { ...view, levels: p.levels };
  return fromLevels(top, list);
}

/** Huella de lo que se arma en el escenario (sin los bloques): si cambia, se puede deshacer. */
export function sceneSig(p) {
  return JSON.stringify(toLevels(p).map((l) => [l.background, l.stage, l.sprites.map(({ blocks, ...r }) => r)]));
}
/**
 * El escenario de snap (objetos, lugares, fondos, niveles) con los bloques de ahora:
 * deshacer en el escenario no borra lo que se programó después.
 */
export function keepCurrentBlocks(snap, cur) {
  const blocks = new Map(toLevels(cur).flatMap((l) => l.sprites).map((s) => [s.id, s.blocks]));
  const list = toLevels(snap).map((l) => ({
    ...l, sprites: l.sprites.map((s) => (blocks.has(s.id) ? { ...s, blocks: blocks.get(s.id) } : s)),
  }));
  return fromLevels({ ...snap, title: cur.title, author: cur.author, variables: cur.variables, genre: cur.genre, mode: cur.mode }, list);
}

/** Copia de un nivel con objetos nuevos: los bloques que nombran a un objeto apuntan a su copia. */
export function copyLevel(level) {
  const ids = new Map(level.sprites.map((s) => [s.id, uid()]));
  let json = JSON.stringify(level.sprites);
  for (const [a, b] of ids) json = json.split(a).join(b);
  const stage = level.stage ? { ...level.stage } : undefined;
  return { id: uid(), sprites: JSON.parse(json), background: level.background, ...(stage ? { stage } : {}) };
}
