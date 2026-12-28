// ⭐ Estrellas: se ganan logrando desafíos. Se juntan (nunca se gastan) y con ellas suben el
// título y se destraban avatares y marcos. Todo queda guardado en este navegador.
//
// Cada día hay 3 desafíos del día (uno ⭐, uno ⭐⭐ y uno ⭐⭐⭐) que dan estrellas dobles; hacer los 3
// da un premio extra y suma a la racha 🔥. Los demás desafíos dan sus estrellas la primera vez.
//
// Para que cuente, un desafío tiene que pasar de "no cumplido" a "cumplido" con el proyecto abierto:
// abrir un ejemplo que ya lo tiene no vale (hay que hacerlo uno).
import { CHALLENGES, byId, contextOf } from './challenges.js';

const LS = 'mundimania:stars';
const LS_OLD = 'mundimania:challenges';

export const DAILY_X = 2; // los desafíos del día dan estrellas dobles
export const DAILY_BONUS = 3; // premio por hacer los 3 del día

// ---------- títulos ----------
export const TITLES = [
  { at: 0, icon: '🐣', name: 'Aprendiz' },
  { at: 10, icon: '🔍', name: 'Cazabichos' },
  { at: 25, icon: '🎨', name: 'Artista de juegos' },
  { at: 45, icon: '💡', name: 'Genio de los bloques' },
  { at: 70, icon: '🚀', name: 'Piloto del código' },
  { at: 100, icon: '🧠', name: 'Mente maestra' },
  { at: 140, icon: '🐉', name: 'Leyenda' },
  { at: 190, icon: '🌟', name: 'Estrella de Mundimanía' },
  { at: 250, icon: '👑', name: 'Majestad de los bloques' },
];
export const titleOf = (stars) => [...TITLES].reverse().find((t) => stars >= t.at);
export const nextTitle = (stars) => TITLES.find((t) => t.at > stars) || null;

// ---------- avatares y marcos (se destraban al juntar estrellas) ----------
export const AVATARS = [
  ['🐱', 0], ['🐶', 0], ['🐰', 0], ['🐻', 0],
  ['🦊', 3], ['🐼', 6], ['🐸', 10], ['🐧', 14], ['🦁', 18], ['🐵', 22], ['🐨', 26],
  ['🦄', 30], ['🐙', 36], ['🤖', 42], ['🦉', 48], ['👽', 55], ['🦈', 62], ['🐲', 70],
  ['🦖', 80], ['🧙', 90], ['🥷', 100], ['🦸', 115], ['🧚', 130], ['👾', 145],
  ['🐉', 160], ['🦩', 175], ['🪐', 190], ['🌈', 210], ['🔥', 230], ['👑', 250],
].map(([emoji, at]) => ({ emoji, at }));

export const FRAMES = [
  { id: 'none', name: 'Sin marco', at: 0, css: '#dfe3f3' },
  { id: 'azul', name: 'Azul', at: 5, css: '#3d8bff' },
  { id: 'verde', name: 'Verde', at: 12, css: '#2ecc71' },
  { id: 'rosa', name: 'Rosa', at: 20, css: '#ff6fb5' },
  { id: 'violeta', name: 'Violeta', at: 35, css: '#9b59ff' },
  { id: 'fuego', name: 'Fuego', at: 60, css: 'linear-gradient(135deg,#ffd93d,#ff5f2e,#ff1f5a)' },
  { id: 'arcoiris', name: 'Arcoíris', at: 90, css: 'linear-gradient(135deg,#ff4d4d,#ff9f1a,#ffd93d,#2ecc71,#3d8bff,#9b59ff)' },
  { id: 'oro', name: 'Oro', at: 130, css: 'linear-gradient(135deg,#fff3b0,#ffbf00,#b8860b,#ffe066)' },
  { id: 'galaxia', name: 'Galaxia', at: 200, css: 'linear-gradient(135deg,#1b1464,#6a3de8,#ff6fb5,#1b1464)' },
];

// ---------- fechas ----------
const pad = (n) => String(n).padStart(2, '0');
export const today = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayBefore = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return today(new Date(y, m - 1, d - 1));
};

// ---------- estado guardado ----------
function fresh() {
  return { stars: 0, earned: {}, helped: {}, daily: null, streak: { count: 0, last: null, best: 0 }, avatar: '🐱', frame: 'none' };
}
export function loadStars() {
  let st;
  try { st = JSON.parse(localStorage.getItem(LS)); } catch { st = null; }
  if (!st || typeof st !== 'object') {
    st = fresh();
    // los desafíos logrados antes de que hubiera estrellas: se pagan ahora
    try {
      const old = JSON.parse(localStorage.getItem(LS_OLD)) || {};
      for (const id of Object.keys(old)) if (byId[id] && old[id]) { st.earned[id] = { on: today(), stars: byId[id].lvl }; st.stars += byId[id].lvl; }
    } catch { /* nada */ }
  }
  st = { ...fresh(), ...st };
  if (ensureDaily(st)) saveStars(st); // los del día quedan fijos aunque después se logren otros
  return st;
}
function saveStars(st) { try { localStorage.setItem(LS, JSON.stringify(st)); } catch { /* sin espacio */ } }

// ---------- los 3 desafíos del día ----------
/** Número al azar que depende solo del texto (el mismo día da siempre los mismos desafíos). */
function seeded(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}
function ensureDaily(st) {
  const day = today();
  if (st.daily?.date === day) return false;
  const rnd = seeded('mundimania:' + day);
  const before = new Set(st.daily?.ids || []);
  const ids = [1, 2, 3].map((lvl) => {
    const ofLvl = CHALLENGES.filter((c) => c.lvl === lvl);
    // primero los que nunca se hicieron; si ya se hicieron todos, cualquiera (salvo los de ayer)
    let pool = ofLvl.filter((c) => !st.earned[c.id]);
    if (!pool.length) pool = ofLvl.filter((c) => !before.has(c.id));
    return pool[Math.floor(rnd() * pool.length)].id;
  });
  st.daily = { date: day, ids, done: {}, bonus: false };
  return true;
}

/** Estrellas que da un desafío ahora (sin contar la ayuda de "Mostrame la solución"). */
export const rewardOf = (st, c) => (st.daily?.ids.includes(c.id) && !st.daily.done[c.id] ? c.lvl * DAILY_X : st.earned[c.id] ? 0 : c.lvl);

// ---------- revisar el proyecto ----------
// "Armado": desafíos que estuvieron SIN cumplir en el proyecto abierto (se reinicia al abrir otro).
let armed = new Set();
let armedFor = null;

/**
 * Revisa el proyecto (y cómo se jugó) y paga las estrellas de los desafíos logrados.
 * session cambia cuando se abre otro proyecto. Devuelve { st, events } con lo que se ganó.
 */
export function checkProgress(project, play, session) {
  const st = loadStars();
  if (armedFor !== session) { armed = new Set(); armedFor = session; }
  const ctx = contextOf(project, play);
  const events = [];
  const before = st.stars;
  for (const c of CHALLENGES) {
    let ok = false;
    try { ok = !!c.check(ctx); } catch { ok = false; }
    if (!ok) { armed.add(c.id); continue; }
    if (!armed.has(c.id)) continue;
    const isDaily = st.daily.ids.includes(c.id) && !st.daily.done[c.id];
    const first = !st.earned[c.id];
    if (!isDaily && !first) continue;
    const helped = !!st.helped[c.id];
    const stars = helped ? 1 : c.lvl * (isDaily ? DAILY_X : 1);
    st.stars += stars;
    if (first) st.earned[c.id] = { on: today(), stars };
    if (isDaily) st.daily.done[c.id] = true;
    delete st.helped[c.id];
    armed.delete(c.id);
    events.push({ c, stars, daily: isDaily, helped });
  }
  // los 3 del día: premio y racha
  if (!st.daily.bonus && st.daily.ids.every((id) => st.daily.done[id])) {
    st.daily.bonus = true;
    st.stars += DAILY_BONUS;
    const s = st.streak;
    s.count = s.last === dayBefore(st.daily.date) ? s.count + 1 : 1;
    s.last = st.daily.date;
    s.best = Math.max(s.best || 0, s.count);
    events.push({ bonus: DAILY_BONUS, streak: s.count });
  }
  if (events.length) saveStars(st);
  return { st, events, before };
}

/** "Mostrame la solución": ese desafío, cuando se logre, da 1 estrella en vez de todas. */
export function markHelped(id) {
  const st = loadStars();
  st.helped[id] = true;
  saveStars(st);
}

export function setLook(patch) {
  const st = loadStars();
  if (patch.avatar && AVATARS.some((a) => a.emoji === patch.avatar && a.at <= st.stars)) st.avatar = patch.avatar;
  if (patch.frame && FRAMES.some((f) => f.id === patch.frame && f.at <= st.stars)) st.frame = patch.frame;
  saveStars(st);
  return st;
}

/** La racha que se ve: si ayer no se completó el día, ya se cortó. */
export const liveStreak = (st) => (st.streak.last === today() || st.streak.last === dayBefore(today()) ? st.streak.count : 0);

/** Lo que se destraba al pasar de "before" a "after" estrellas. */
export function unlocksBetween(before, after) {
  const got = [];
  const t0 = titleOf(before), t1 = titleOf(after);
  if (t1 !== t0) got.push(`${t1.icon} el título "${t1.name}"`);
  const av = AVATARS.filter((a) => a.at > before && a.at <= after).map((a) => a.emoji);
  if (av.length) got.push(`avatar ${av.join(' ')}`);
  const fr = FRAMES.filter((f) => f.at > before && f.at <= after).map((f) => f.name.toLowerCase());
  if (fr.length) got.push(`marco ${fr.join(', ')}`);
  return got;
}
