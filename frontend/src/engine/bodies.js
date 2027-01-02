// Cuerpos para los emojis que son solo una cabeza (🐱 🐶 😀 …).
// Se dibujan con formas simples y se animan: patas al caminar, pose al saltar, cola y respiración.
// Todas las medidas están en "fs" (tamaño de letra del objeto); y crece hacia abajo, x hacia donde mira.
import { EMOJI_FONT } from './backgrounds.js';
import { drawFox } from './fox.js';

const Q = (fur, o = {}) => ({ kind: 'quad', fur, ...o });
const B = (fur, o = {}) => ({ kind: 'biped', fur, ...o });
const SKIN = '#ffcc4d';
const PANTS = '#3d5a99';
const SHIRTS = ['#3d8bff', '#ff5a5a', '#2ecc71', '#9b59ff', '#ff9f1a', '#ff6fb5', '#1abc9c'];

const RAW = {
  // ---- cuatro patas ----
  '🐱': Q('#f2a93b', { belly: '#fde3b0', tail: 'long' }),
  '😺': Q('#f2a93b', { belly: '#fde3b0', tail: 'long' }),
  '😸': Q('#f2a93b', { belly: '#fde3b0', tail: 'long' }),
  '😻': Q('#f2a93b', { belly: '#fde3b0', tail: 'long' }),
  '😼': Q('#f2a93b', { belly: '#fde3b0', tail: 'long' }),
  '🙀': Q('#f2a93b', { belly: '#fde3b0', tail: 'long' }),
  '🐶': Q('#c98d4f', { belly: '#f3dcc0', tail: 'up' }),
  '🐭': Q('#a9a9b8', { belly: '#e6e6ee', tail: 'thin', tailColor: '#f3a6b8', small: true }),
  '🐹': Q('#f2b56b', { belly: '#fbe6c8', tail: 'none', small: true }),
  '🐰': Q('#e9e4e0', { belly: '#ffffff', tail: 'puff' }),
  '🦊': { kind: 'fox' }, // dibujado entero, ver fox.js
  '🐯': Q('#f5a623', { belly: '#fff4dc', tail: 'long', stripes: '#3b2a1a' }),
  '🦁': Q('#e3a53c', { belly: '#f8dca6', tail: 'tuft', tailTip: '#8a5a1e' }),
  '🐮': Q('#ffffff', { spots: '#2b2b2b', tail: 'tuft', tailTip: '#2b2b2b', hooves: '#555' }),
  '🐷': Q('#f6a5b5', { belly: '#fbc6d1', tail: 'curly' }),
  '🐴': Q('#9b6337', { tail: 'long', tailColor: '#3b2416', hooves: '#3b2416', big: true }),
  '🦄': Q('#fbfbff', { tail: 'long', tailColor: 'rainbow', hooves: '#c9b8ff', big: true }),
  '🐺': Q('#8e939e', { belly: '#d9dce2', tail: 'fluffy', tailTip: '#d9dce2' }),
  '🐗': Q('#7a5236', { tail: 'thin', tailColor: '#5a3a24', hooves: '#3a2618' }),
  '🐻': B('#8b5a2b', { belly: '#d9a066', limbs: '#7a4e25' }),
  '🐻‍❄️': B('#f4f4f6', { belly: '#ffffff', limbs: '#e8e8ec' }),
  '🐼': B('#ffffff', { limbs: '#222222' }),
  '🐨': B('#9aa1ab', { belly: '#d8dbe0', limbs: '#8a919b' }),
  '🐵': B('#8b5a2b', { belly: '#f0c9a0', limbs: '#7a4e25', tail: 'monkey' }),
  '🙈': B('#8b5a2b', { belly: '#f0c9a0', limbs: '#7a4e25', tail: 'monkey' }),
  '🙉': B('#8b5a2b', { belly: '#f0c9a0', limbs: '#7a4e25', tail: 'monkey' }),
  '🙊': B('#8b5a2b', { belly: '#f0c9a0', limbs: '#7a4e25', tail: 'monkey' }),
  '🐸': B('#6cc04a', { belly: '#c8f0a0', limbs: '#5aa83c', frog: true }),
  '🐔': B('#ffffff', { wings: true, limbs: '#f5a623', thin: true }),
  // ---- personas y personajes (caritas) ----
  '🤖': B('#b0b8c4', { limbs: '#7d8794', legs: '#7d8794', shoes: '#4b525c', boxy: true }),
  '👽': B('#8bd17c', { limbs: '#8bd17c', legs: '#6bb35c', shoes: '#4a8a3e' }),
  '🤡': B('#ff4d4d', { limbs: SKIN, legs: '#3d8bff', shoes: '#ff4d4d', dots: '#ffd93d' }),
  '💀': B('#f1f1f1', { limbs: '#f1f1f1', legs: '#f1f1f1', shoes: '#d6d6d6', thin: true, ribs: true }),
  '🎃': B('#2e8b3a', { limbs: '#2e8b3a', legs: '#24702e', shoes: '#1c5524' }),
  '😈': B('#9b59ff', { limbs: '#9b59ff', legs: '#7a3fd6', shoes: '#4b2585', tail: 'devil' }),
};
const FACES = '😀 😃 😄 😁 😆 😅 🤣 😂 🙂 🙃 😉 😊 😇 🥰 😍 🤩 😘 😋 😛 😜 🤪 😝 🤑 🤗 🤭 🤫 🤔 🤐 🤨 😐 😑 😶 😏 😒 🙄 😬 😌 😔 😪 🤤 😴 😷 🤒 🤕 🤢 🤮 🥵 🥶 🥴 😵 🤯 🤠 🥳 🥸 😎 🤓 🧐 😕 😟 🙁 😮 😯 😲 😳 🥺 😦 😧 😨 😰 😥 😢 😭 😱 😖 😣 😞 😓 😩 😫 🥱 😤 😡 😠 🤬'.split(' ');
FACES.forEach((f, i) => { RAW[f] ||= B(SHIRTS[i % SHIRTS.length], { limbs: SKIN, legs: PANTS, shoes: '#333' }); });

const PROFILES = new Map(Object.entries(RAW).map(([k, v]) => [norm(k), v]));
const GENERIC = B('#3d8bff', { limbs: SKIN, legs: PANTS, shoes: '#333' });

function norm(e) { return String(e ?? '').replace(/\uFE0F/g, '').trim(); }

// Medidas de cada tipo (en fs). top/bottom: extremo de la figura; hw: media anchura para los choques.
const GEO = {
  quad: { top: -0.59, bottom: 0.56, hw: 0.66 },
  fox: { top: -0.59, bottom: 0.56, hw: 0.66 }, // igual que quad, para que los niveles ya armados no cambien
  biped: { top: -0.7, bottom: 0.74, hw: 0.34 },
};

/** Cuerpo que corresponde a un disfraz. mode: 'auto' (si es una cabeza), 'on' (siempre), 'off'. */
export function bodyProfile(emoji, mode = 'auto') {
  if (mode === 'off') return null;
  const p = PROFILES.get(norm(emoji));
  if (p) return p;
  return mode === 'on' ? GENERIC : null;
}

/** Medio ancho y medio alto (en fs) de la figura completa, para choques, bordes y física. */
export function bodyExtents(p) {
  const g = GEO[p.kind];
  const k = p.small ? 0.85 : p.big ? 1.1 : 1;
  return { hw: g.hw * k, hh: ((g.bottom - g.top) / 2) * k };
}

export function hasBody(emoji) { return PROFILES.has(norm(emoji)); }

// ------------------------------------------------------------------ dibujo
const shade = (hex, f) => {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};
const RAINBOW = ['#ff4d4d', '#ff9f1a', '#ffd93d', '#2ecc71', '#3d8bff', '#9b59ff'];

function ellipse(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
}

/** Un miembro que gira alrededor de su articulación (ang en radianes; 0 = hacia abajo). */
function limb(c, x, y, len, width, ang, color, endColor, endR) {
  const ex = x - Math.sin(ang) * len, ey = y + Math.cos(ang) * len;
  c.strokeStyle = color;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.lineTo(ex, ey); c.stroke();
  if (endColor) ellipse(c, ex, ey, endR * 1.2, endR * 0.8, endColor);
}

function head(c, emoji, x, y, size) {
  c.font = `${size}px ${EMOJI_FONT}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#222';
  c.fillText(emoji, x, y + size * 0.06);
}

/**
 * Dibuja la figura completa centrada en (0,0). El contexto ya viene trasladado al objeto
 * y espejado si mira a la izquierda.
 * anim: { phase, amt (0..1 cuánto camina), air (en el aire), t (segundos) }
 */
export function drawBody(c, p, fs, emoji, anim) {
  const g = GEO[p.kind];
  const k = (p.small ? 0.85 : p.big ? 1.1 : 1) * fs;
  c.save();
  c.translate(0, -((g.top + g.bottom) / 2) * k); // centrar la figura
  c.scale(k, k);
  if (p.kind === 'fox') drawFox(c, anim);
  else if (p.kind === 'quad') drawQuad(c, p, emoji, anim, fs / k);
  else drawBiped(c, p, emoji, anim, fs / k);
  c.restore();
}

function drawTail(c, p, x, y, wag) {
  const col = p.tailColor === 'rainbow' ? null : (p.tailColor || p.fur);
  c.save();
  c.translate(x, y);
  c.rotate(wag);
  c.lineCap = 'round';
  const stroke = (w, color, path) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); path(); c.stroke(); };
  switch (p.tail) {
    case 'none': break;
    case 'puff': ellipse(c, -0.04, -0.02, 0.09, 0.09, '#ffffff'); break;
    case 'curly':
      stroke(0.04, col, () => { c.moveTo(0, 0); c.bezierCurveTo(-0.12, -0.02, -0.14, -0.14, -0.06, -0.14); c.bezierCurveTo(0, -0.14, 0, -0.06, -0.07, -0.06); });
      break;
    case 'up':
      stroke(0.07, col, () => { c.moveTo(0, 0); c.quadraticCurveTo(-0.12, -0.08, -0.1, -0.24); });
      break;
    case 'thin':
      stroke(0.03, col, () => { c.moveTo(0, 0); c.bezierCurveTo(-0.15, 0.05, -0.22, -0.15, -0.34, -0.1); });
      break;
    case 'fluffy':
      ellipse(c, -0.2, -0.12, 0.2, 0.09, col, -0.6);
      if (p.tailTip) ellipse(c, -0.34, -0.24, 0.07, 0.05, p.tailTip, -0.6);
      break;
    case 'tuft':
      stroke(0.035, col, () => { c.moveTo(0, 0); c.quadraticCurveTo(-0.16, 0.02, -0.24, -0.2); });
      ellipse(c, -0.25, -0.23, 0.05, 0.07, p.tailTip || col, -0.4);
      break;
    default: // long
      if (p.tailColor === 'rainbow') {
        RAINBOW.forEach((rc, i) => stroke(0.025, rc, () => { c.moveTo(0, i * 0.012); c.quadraticCurveTo(-0.2, 0.05 + i * 0.012, -0.3, -0.22 + i * 0.012); }));
      } else stroke(0.06, col, () => { c.moveTo(0, 0); c.quadraticCurveTo(-0.22, 0.02, -0.28, -0.26); });
  }
  c.restore();
}

function drawQuad(c, p, emoji, a, headSize) {
  const walk = a.amt;
  const bob = -Math.abs(Math.sin(a.phase)) * 0.035 * walk;
  const breathe = 1 + Math.sin(a.t * 3) * 0.02 * (1 - walk);
  const swing = (off) => (a.air ? 0 : Math.sin(a.phase + off) * 0.55 * walk);
  const furDark = shade(p.fur, 0.78);
  const paw = p.hooves || shade(p.fur, 0.62);
  const legLen = 0.3, legW = 0.12, hipY = 0.22 + bob;
  // en el aire: patas delanteras estiradas hacia adelante y traseras hacia atrás
  const air = (front) => (a.air ? (front ? -0.75 : 0.75) : 0);

  // patas del fondo (más oscuras)
  limb(c, 0.22, hipY, legLen, legW, swing(Math.PI) + air(true), furDark, paw, 0.05);
  limb(c, -0.32, hipY, legLen, legW, swing(0) + air(false), furDark, paw, 0.05);
  // cola
  const wag = Math.sin(a.t * (walk > 0.2 ? 12 : 5)) * (0.18 + 0.15 * walk);
  drawTail(c, p, -0.56, 0.0 + bob, wag);
  // torso
  c.save();
  c.translate(-0.14, 0.08 + bob);
  c.scale(1, breathe);
  ellipse(c, 0, 0, 0.46, 0.24, p.fur);
  if (p.belly) ellipse(c, 0.02, 0.1, 0.34, 0.11, p.belly);
  if (p.stripes) {
    c.strokeStyle = p.stripes; c.lineWidth = 0.035; c.lineCap = 'round';
    for (const sx of [-0.28, -0.12, 0.04, 0.2]) { c.beginPath(); c.moveTo(sx, -0.22); c.quadraticCurveTo(sx - 0.05, -0.12, sx + 0.01, -0.04); c.stroke(); }
  }
  if (p.spots) { ellipse(c, -0.22, -0.06, 0.1, 0.07, p.spots, 0.4); ellipse(c, 0.12, 0.02, 0.08, 0.06, p.spots, -0.3); ellipse(c, -0.02, -0.15, 0.06, 0.04, p.spots); }
  c.restore();
  // patas de adelante (las cercanas)
  limb(c, 0.14, hipY, legLen, legW, swing(0) + air(true), p.fur, paw, 0.05);
  limb(c, -0.4, hipY, legLen, legW, swing(Math.PI) + air(false), p.fur, paw, 0.05);
  // cabeza (sube y baja un poquito al caminar)
  const hb = bob * 0.6 + Math.sin(a.t * 3) * 0.008;
  head(c, emoji, 0.4, -0.2 + hb, 0.78 * headSize);
}

function drawBiped(c, p, emoji, a, headSize) {
  const walk = a.amt;
  const bob = -Math.abs(Math.sin(a.phase)) * 0.04 * walk;
  const breathe = 1 + Math.sin(a.t * 3) * 0.025 * (1 - walk);
  const limbs = p.limbs || p.fur;
  const legs = p.legs || limbs;
  const shoes = p.shoes || shade(legs, 0.7);
  const legW = p.thin ? 0.05 : p.frog ? 0.12 : 0.11;
  const armW = p.thin ? 0.045 : 0.09;

  // cola (atrás del cuerpo)
  if (p.tail === 'monkey') {
    c.strokeStyle = shade(p.fur, 0.85); c.lineWidth = 0.05; c.lineCap = 'round';
    const w = Math.sin(a.t * 4) * 0.06;
    c.beginPath(); c.moveTo(0.12, 0.38); c.bezierCurveTo(0.42, 0.5, 0.5 + w, 0.1, 0.36 + w, 0.06); c.stroke();
  } else if (p.tail === 'devil') {
    c.strokeStyle = shade(p.fur, 0.8); c.lineWidth = 0.035; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0.1, 0.4); c.quadraticCurveTo(0.42, 0.5, 0.4, 0.2); c.stroke();
    c.beginPath(); c.moveTo(0.36, 0.2); c.lineTo(0.4, 0.1); c.lineTo(0.45, 0.21); c.fillStyle = shade(p.fur, 0.8); c.fill();
  }

  // piernas: se levantan de a una al caminar; en el aire, rodillas recogidas
  for (const side of [-1, 1]) {
    const ph = a.phase + (side < 0 ? 0 : Math.PI);
    const lift = a.air ? 0.35 : Math.max(0, Math.sin(ph)) * 0.38 * walk;
    const len = (p.frog ? 0.24 : 0.28) * (1 - lift);
    const ang = side * (p.frog ? 0.35 : 0.08) + (a.air ? side * 0.25 : Math.sin(ph) * 0.12 * walk);
    const hipX = side * (p.frog ? 0.13 : 0.1);
    const footX = p.frog ? 0.08 : 0.065;
    limb(c, hipX, 0.4 + bob, len, legW, ang, legs, p.thin && p.wings ? null : shoes, footX);
    if (p.wings) { // patitas de pollo
      const fx = hipX - Math.sin(ang) * len, fy = 0.4 + bob + Math.cos(ang) * len;
      c.strokeStyle = legs; c.lineWidth = 0.03;
      for (const d of [-0.07, 0, 0.07]) { c.beginPath(); c.moveTo(fx, fy); c.lineTo(fx + d, fy + 0.05); c.stroke(); }
    }
  }

  // torso
  c.save();
  c.translate(0, 0.2 + bob);
  c.scale(1, breathe);
  if (p.boxy) {
    c.fillStyle = p.fur; c.beginPath(); c.roundRect(-0.22, -0.24, 0.44, 0.5, 0.06); c.fill();
    ellipse(c, 0, -0.02, 0.07, 0.07, '#4dd0ff'); ellipse(c, -0.1, 0.14, 0.03, 0.03, '#ff5a5a'); ellipse(c, 0.1, 0.14, 0.03, 0.03, '#ffd93d');
  } else {
    ellipse(c, 0, 0, p.wings ? 0.3 : 0.24, p.wings ? 0.27 : 0.27, p.fur);
    if (p.belly) ellipse(c, 0, 0.05, 0.15, 0.18, p.belly);
    if (p.dots) [[-0.08, -0.1], [0.09, 0.02], [-0.04, 0.13]].forEach(([x, y]) => ellipse(c, x, y, 0.035, 0.035, p.dots));
    if (p.ribs) {
      c.strokeStyle = '#bdbdbd'; c.lineWidth = 0.02;
      for (const y of [-0.12, -0.04, 0.04]) { c.beginPath(); c.moveTo(-0.14, y); c.quadraticCurveTo(0, y + 0.05, 0.14, y); c.stroke(); }
    }
  }
  c.restore();

  // brazos (o alas): se balancean opuestos a las piernas; en el aire, arriba
  for (const side of [-1, 1]) {
    const ph = a.phase + (side < 0 ? Math.PI : 0);
    if (p.wings) {
      const flap = a.air ? Math.sin(a.t * 30) * 0.6 : Math.sin(a.t * 14) * 0.35 * walk;
      c.save();
      c.translate(side * 0.25, 0.12 + bob);
      c.rotate(side * (0.3 + flap));
      ellipse(c, side * 0.07, 0.06, 0.08, 0.15, shade(p.fur, 0.9));
      c.restore();
      continue;
    }
    const rest = side * 0.18 + Math.sin(a.t * 3 + side) * 0.03 * (1 - walk);
    const ang = a.air ? side * 2.5 : rest + Math.sin(ph) * 0.6 * walk;
    limb(c, side * 0.2, 0.04 + bob, p.frog ? 0.24 : 0.28, armW, ang, limbs, shade(limbs, 0.9), 0.045);
  }

  // cabeza
  const hb = bob * 0.7 + Math.sin(a.t * 3) * 0.008;
  head(c, emoji, 0, -0.34 + hb, (p.wings ? 0.7 : 0.72) * headSize);
}
