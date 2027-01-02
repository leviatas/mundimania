// Cuerpos para los emojis que son solo una cabeza (🐱 🐶 😀 …). Los animales llevan además su cabeza dibujada (heads.js).
// Se dibujan con formas con contorno y se animan: patas al caminar, pose al saltar, cola y respiración.
// Todas las medidas están en "fs" (tamaño de letra del objeto); y crece hacia abajo, x hacia donde mira.
import { bitmapCached } from './art.js';
import { drawFox, leg, stride, squash } from './fox.js';
import { headOf, drawHead } from './heads.js';
import { drawSticker } from './sticker.js';
import { LINE, TAU, mix, shape, oval, blob, curve, tube, gradient, shade, blinking } from './ink.js';

const Q = (fur, o = {}) => ({ kind: 'quad', fur, ...o });
const B = (fur, o = {}) => ({ kind: 'biped', fur, ...o });
const SKIN = '#ffcc4d';
const PANTS = '#3d5a99';
const SHIRTS = ['#3d8bff', '#ff5a5a', '#2ecc71', '#9b59ff', '#ff9f1a', '#ff6fb5', '#1abc9c'];

const RAW = {
  // ---- cuatro patas ----
  '🐱': Q('#f6a93b', { belly: '#fff1d6', tail: 'long', stripes: '#d07f1c', collar: '#3d8bff' }),
  '😺': Q('#f6a93b', { belly: '#fff1d6', tail: 'long', stripes: '#d07f1c', collar: '#3d8bff' }),
  '😸': Q('#f6a93b', { belly: '#fff1d6', tail: 'long', stripes: '#d07f1c', collar: '#3d8bff' }),
  '😻': Q('#f6a93b', { belly: '#fff1d6', tail: 'long', stripes: '#d07f1c', collar: '#3d8bff' }),
  '😼': Q('#f6a93b', { belly: '#fff1d6', tail: 'long', stripes: '#d07f1c', collar: '#3d8bff' }),
  '🙀': Q('#f6a93b', { belly: '#fff1d6', tail: 'long', stripes: '#d07f1c', collar: '#3d8bff' }),
  '🐶': Q('#d9a066', { belly: '#fff3e0', tail: 'up', collar: '#e5383b' }),
  '🐭': Q('#a9a9b8', { belly: '#e6e6ee', tail: 'thin', tailColor: '#f3a6b8', small: true }),
  '🐹': Q('#f2b56b', { belly: '#fbe6c8', tail: 'none', small: true }),
  '🐰': Q('#e9e4e0', { belly: '#ffffff', tail: 'puff' }),
  '🦊': { kind: 'fox' }, // dibujado entero, ver fox.js
  '🐯': Q('#f9a32b', { belly: '#fff6e4', tail: 'long', stripes: '#3b2a1a' }),
  '🦁': Q('#e3a53c', { belly: '#f8dca6', tail: 'tuft', tailTip: '#8a5a1e' }),
  '🐮': Q('#ffffff', { spots: '#2b2b2b', tail: 'tuft', tailTip: '#2b2b2b', hooves: '#555555' }),
  '🐷': Q('#f6a5b5', { belly: '#fbc6d1', tail: 'curly' }),
  '🐴': Q('#9b6337', { tail: 'long', tailColor: '#3b2416', hooves: '#3b2416', big: true }),
  '🦄': Q('#fbfbff', { tail: 'long', tailColor: 'rainbow', hooves: '#c9b8ff', big: true }),
  '🐺': Q('#8e939e', { belly: '#d9dce2', tail: 'fluffy', tailTip: '#d9dce2' }),
  '🐗': Q('#7a5236', { tail: 'thin', tailColor: '#5a3a24', hooves: '#3a2618' }),
  '🐻': B('#8b5a2b', { belly: '#d9a066', limbs: '#7a4e25' }),
  '🐻‍❄️': B('#f4f4f6', { belly: '#ffffff', limbs: '#e8e8ec' }),
  '🐼': B('#ffffff', { limbs: '#2d2a33' }),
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
FACES.forEach((f, i) => { RAW[f] ||= B(SHIRTS[i % SHIRTS.length], { limbs: SKIN, legs: PANTS, shoes: '#3b3b4d', shirt: true }); });

const PROFILES = new Map(Object.entries(RAW).map(([k, v]) => [norm(k), v]));
const GENERIC = B('#3d8bff', { limbs: SKIN, legs: PANTS, shoes: '#3b3b4d', shirt: true });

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
const RAINBOW = ['#ff4d4d', '#ff9f1a', '#ffd93d', '#2ecc71', '#3d8bff', '#9b59ff'];
const HEAD_BOX = 1.5; // lado de la imagen de la cabeza

/** La cabeza cuesta más que el resto del cuerpo: se dibuja una vez por gesto y después se pega. */
function head(c, emoji, x, y, size, shut, open) {
  const h = headOf(emoji);
  // el contexto ya está en escala "fs": los píxeles reales salen de su transformación
  const m = c.getTransform(), px = Math.max(8, Math.ceil(Math.hypot(m.a, m.b) * HEAD_BOX / 8) * 8);
  const gesture = h ? `${shut ? 'x' : ''}${open ? 'o' : ''}` : size.toFixed(2);
  const cv = bitmapCached(`cabeza|${emoji}|${px}|${gesture}`, px, px, (o) => {
    if (h) { o.scale(px / HEAD_BOX, px / HEAD_BOX); o.translate(HEAD_BOX / 2, HEAD_BOX / 2); drawHead(o, h, shut, open); return; }
    drawSticker(o, emoji, px / 2, px / 2, (size * px) / HEAD_BOX);
  });
  c.drawImage(cv, x - HEAD_BOX / 2, y - HEAD_BOX / 2, HEAD_BOX, HEAD_BOX);
}

/**
 * Dibuja la figura completa centrada en (0,0). El contexto ya viene trasladado al objeto
 * y espejado si mira a la izquierda.
 * anim: { phase, amt (0..1 cuánto camina), airK (0..1 en el aire), vy, land, t (segundos) }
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

function drawTail(c, p, x, y, wag, L) {
  const col = p.tailColor || p.fur;
  c.save();
  c.translate(x, y);
  c.rotate(wag);
  switch (p.tail) {
    case 'none': break;
    case 'puff': blob(c, -0.03, -0.03, 0.095, 0.09, '#ffffff', L); break;
    case 'curly': tube(c, 0.04, col, () => { c.moveTo(0.04, 0); c.bezierCurveTo(-0.12, -0.02, -0.15, -0.16, -0.06, -0.16); c.bezierCurveTo(0.01, -0.16, 0, -0.06, -0.08, -0.06); }, L, 0.018); break;
    case 'up': tube(c, 0.085, col, () => { c.moveTo(0.04, 0); c.quadraticCurveTo(-0.13, -0.05, -0.1, -0.24); }, L); break;
    case 'thin': tube(c, 0.03, col, () => { c.moveTo(0.04, 0); c.bezierCurveTo(-0.15, 0.05, -0.2, -0.16, -0.32, -0.1); }, L, 0.016); break;
    case 'fluffy':
      shape(c, () => { c.moveTo(0.05, -0.05); c.bezierCurveTo(-0.1, -0.2, -0.2, -0.28, -0.36, -0.26); c.bezierCurveTo(-0.37, -0.06, -0.2, 0.13, 0.05, 0.08); c.closePath(); }, col, 0.024, L);
      if (p.tailTip) { c.beginPath(); c.moveTo(-0.36, -0.26); c.quadraticCurveTo(-0.27, -0.27, -0.2, -0.235); c.lineTo(-0.23, -0.17); c.lineTo(-0.28, -0.17); c.lineTo(-0.28, -0.1); c.lineTo(-0.33, -0.12); c.quadraticCurveTo(-0.36, -0.18, -0.36, -0.26); c.fillStyle = p.tailTip; c.fill(); }
      break;
    case 'tuft':
      tube(c, 0.04, col, () => { c.moveTo(0.04, 0); c.quadraticCurveTo(-0.16, 0.02, -0.22, -0.18); }, L, 0.02);
      blob(c, -0.23, -0.23, 0.055, 0.08, p.tailTip || col, L, -0.3);
      break;
    default: // long
      if (p.tailColor === 'rainbow' || p.hooves) { // cola de pelo (caballo, unicornio)
        const cols = p.tailColor === 'rainbow' ? RAINBOW : [col, shade(col, 1.15), col];
        const path = (i) => () => { const d = (i - (cols.length - 1) / 2) * (0.15 / cols.length); c.moveTo(0.04, d * 0.5); c.bezierCurveTo(-0.16, -0.1 + d, -0.2 + d, 0.1, -0.24 + d, 0.27); };
        c.lineCap = 'round'; c.strokeStyle = L; c.lineWidth = 0.2; c.beginPath(); path((cols.length - 1) / 2)(); c.stroke();
        cols.forEach((rc, i) => { c.strokeStyle = rc; c.lineWidth = 0.16 / cols.length + 0.012; c.beginPath(); path(i)(); c.stroke(); });
      } else {
        const path = () => { c.moveTo(0.04, 0); c.bezierCurveTo(-0.2, 0.08, -0.14, -0.2, -0.28, -0.28); };
        tube(c, 0.07, col, path, L);
        if (p.stripes) { c.save(); c.setLineDash([0.035, 0.06]); c.lineCap = 'butt'; c.strokeStyle = p.stripes; c.lineWidth = 0.07; c.beginPath(); path(); c.stroke(); c.restore(); }
      }
  }
  c.restore();
}

const torso = (c) => () => {
  c.moveTo(-0.52, 0.08);
  c.bezierCurveTo(-0.53, -0.13, -0.3, -0.16, -0.12, -0.14);
  c.bezierCurveTo(0.02, -0.13, 0.1, -0.18, 0.22, -0.14);
  c.bezierCurveTo(0.36, -0.06, 0.34, 0.2, 0.2, 0.28);
  c.bezierCurveTo(0.06, 0.34, -0.08, 0.31, -0.2, 0.31);
  c.bezierCurveTo(-0.4, 0.33, -0.51, 0.24, -0.52, 0.08);
  c.closePath();
};

function drawQuad(c, p, emoji, a, headSize) {
  const run = a.amt, air = a.airK ?? (a.air ? 1 : 0), vy = a.vy || 0, ph = a.phase;
  const L = headOf(emoji)?.line || LINE;
  const bob = -Math.abs(Math.sin(ph)) * 0.04 * run * (1 - air);
  const breathe = Math.sin(a.t * 2.8) * 0.01 * (1 - run) * (1 - air);
  const sock = p.hooves || p.socks || shade(p.fur, 0.8);
  const legs = { fur: p.fur, furFar: shade(p.fur, 0.78), sock, sockFar: shade(p.hooves || p.socks || p.fur, 0.66), line: L };
  c.save();
  squash(c, a, 0.56);
  c.translate(0, 0.1); c.rotate(-air * Math.max(-0.2, Math.min(0.25, vy * 0.022))); c.translate(0, -0.1);
  const hip = 0.215 + bob;
  leg(c, 0.24, hip, ...stride(a, Math.PI, true), true, legs);
  leg(c, -0.28, hip, ...stride(a, 0.35, false), true, legs);
  drawTail(c, p, -0.48, 0.02 + bob, Math.sin(a.t * (run > 0.2 ? 11 : 4)) * (0.14 + 0.1 * run) + air * (vy > 0 ? -0.25 : 0.4), L);
  leg(c, -0.38, hip, ...stride(a, Math.PI + 0.35, false), false, legs);
  leg(c, 0.13, hip, ...stride(a, 0, true), false, legs);
  c.translate(0, bob);
  const body = torso(c);
  shape(c, body, gradient(c, -0.16, 0.32, shade(p.fur, 1.2), p.fur, shade(p.fur, 0.88)), 0.024, L);
  c.save(); c.beginPath(); body(); c.clip();
  if (p.belly) { oval(c, -0.06, 0.33, 0.36, 0.13, p.belly); oval(c, 0.32, 0.12, 0.13, 0.24, p.belly); }
  if (p.stripes) for (const x of [-0.42, -0.28, -0.14, 0.0]) curve(c, 0.045, p.stripes, x, -0.18, x - 0.05, -0.08, x + 0.005, 0.03);
  if (p.spots) { oval(c, -0.36, -0.06, 0.13, 0.1, p.spots, 0.4); oval(c, -0.08, 0.16, 0.1, 0.08, p.spots, -0.3); oval(c, 0.0, -0.14, 0.08, 0.05, p.spots); }
  oval(c, -0.22, -0.1, 0.16, 0.025, 'rgba(255,255,255,.3)', -0.05);
  c.restore();
  curve(c, 0.018, 'rgba(50,25,20,.3)', -0.3, 0.02, -0.2, 0.14, -0.29, 0.25); // muslo
  c.translate(0, breathe);
  if (p.collar) {
    tube(c, 0.055, p.collar, () => { c.moveTo(0.1, -0.1); c.quadraticCurveTo(0.2, 0.06, 0.36, 0.02); }, L, 0.018);
    blob(c, 0.21, 0.05, 0.04, 0.042, '#ffd23f', L, 0, 0.014); oval(c, 0.2, 0.035, 0.012, 0.012, '#fff6c8');
  }
  c.translate(0.3, -0.2 + Math.sin(ph * 2 - 0.6) * 0.012 * run);
  c.rotate(run * 0.04 + air * (vy < 0 ? 0.08 : -0.06));
  c.scale(1.2, 1.2);
  head(c, emoji, 0, 0, 0.72 * headSize, blinking(a.t), air > 0.5);
  c.restore();
}

function drawBiped(c, p, emoji, a, headSize) {
  const walk = a.amt, air = a.airK ?? (a.air ? 1 : 0), vy = a.vy || 0;
  const drawn = headOf(emoji), L = drawn?.line || (p.thin ? '#4a4656' : LINE);
  const bob = -Math.abs(Math.sin(a.phase)) * 0.045 * walk * (1 - air);
  const breathe = 1 + Math.sin(a.t * 3) * 0.02 * (1 - walk);
  const limbs = p.limbs || p.fur, legsCol = p.legs || limbs, shoes = p.shoes || shade(legsCol, 0.8);
  const legW = p.thin ? 0.055 : p.frog ? 0.12 : 0.115, armW = p.thin ? 0.05 : 0.09;
  c.save();
  squash(c, a, 0.74);

  // cola (atrás del cuerpo)
  if (p.tail === 'monkey') {
    const w = Math.sin(a.t * 4) * 0.05;
    tube(c, 0.05, shade(p.fur, 0.9), () => { c.moveTo(-0.12, 0.38); c.bezierCurveTo(-0.42, 0.48, -0.48 - w, 0.14, -0.34 - w, 0.1); }, L, 0.018);
  } else if (p.tail === 'devil') {
    const w = Math.sin(a.t * 4) * 0.04;
    tube(c, 0.035, shade(p.fur, 0.85), () => { c.moveTo(-0.1, 0.4); c.quadraticCurveTo(-0.42, 0.5, -0.4 - w, 0.22); }, L, 0.018);
    shape(c, () => { c.moveTo(-0.47 - w, 0.22); c.lineTo(-0.4 - w, 0.08); c.lineTo(-0.33 - w, 0.22); c.closePath(); }, '#ff5a7a', 0.018, L);
  }

  // piernas: pasos de verdad al caminar; en el aire, recogidas
  const foot = [];
  for (const side of [-1, 1]) {
    const ph = a.phase + (side < 0 ? 0 : Math.PI);
    const lift = mix(Math.max(0, Math.cos(ph)) * 0.3 * walk, side < 0 ? 0.12 : 0.34, air);
    const len = (p.frog ? 0.25 : 0.27) * (1 - lift);
    const ang = side * (p.frog ? 0.25 : 0.04) * (1 - walk) + mix(Math.sin(ph) * 0.55 * walk, side < 0 ? -0.35 : 0.45, air);
    const x = side * mix(p.frog ? 0.14 : 0.105, 0.07, walk), y = 0.41 + bob, fx = x + Math.sin(ang) * len, fy = y + Math.cos(ang) * len;
    foot.push([x, y, fx, fy]);
  }
  foot.forEach(([x, y, fx, fy], i) => {
    const col = i ? legsCol : shade(legsCol, 0.86);
    if (p.wings) { // patitas de gallina
      const claws = () => { c.moveTo(x, y); c.lineTo(fx, fy); c.moveTo(fx - 0.06, fy + 0.035); c.lineTo(fx, fy); c.lineTo(fx + 0.09, fy + 0.035); };
      tube(c, 0.032, col, claws, L, 0.012); return;
    }
    tube(c, legW, col, () => { c.moveTo(x, y); c.lineTo(fx, fy - 0.01); }, L, 0.02);
    blob(c, fx + 0.028, fy + 0.005, p.frog ? 0.11 : 0.088, 0.05, shoes, L, 0, 0.02);
  });

  // brazos: se balancean opuestos a las piernas; arriba al saltar, abiertos al caer
  const arm = (side) => {
    const ph = a.phase + (side < 0 ? Math.PI : 0);
    if (p.wings) {
      const flap = air ? Math.sin(a.t * 30) * 0.6 + 0.5 : Math.sin(a.t * 14) * 0.25 * walk;
      c.save(); c.translate(side * 0.23, 0.12 + bob); c.rotate(-side * (0.15 + flap));
      shape(c, () => { c.moveTo(-side * 0.05, -0.07); c.quadraticCurveTo(side * 0.14, -0.04, side * 0.09, 0.22); c.quadraticCurveTo(-side * 0.02, 0.19, -side * 0.07, 0.08); c.closePath(); }, shade(p.fur, 0.93), 0.02, L);
      c.restore(); return;
    }
    const rest = side * 0.3 + Math.sin(a.t * 3 + side) * 0.04 * (1 - walk);
    const ang = mix(rest + Math.sin(ph) * 0.75 * walk, side * (vy < 0 ? 1.9 : 2.5), air);
    const len = p.frog ? 0.24 : 0.26, x = side * 0.19, y = 0.07 + bob, hx = x + Math.sin(ang) * len, hy = y + Math.cos(ang) * len;
    const sleeve = p.shirt ? p.fur : limbs;
    tube(c, armW, limbs, () => { c.moveTo(x, y); c.lineTo(hx, hy); }, L, 0.02);
    if (p.shirt) tube(c, armW + 0.02, sleeve, () => { c.moveTo(x, y); c.lineTo(mix(x, hx, 0.35), mix(y, hy, 0.35)); }, L, 0.016);
    blob(c, hx, hy, 0.055, 0.055, p.gloves || shade(limbs, 1.1), L, 0, 0.02);
  };
  arm(-1);

  // torso
  c.save();
  c.translate(0, 0.2 + bob); c.scale(1, breathe);
  const body = p.boxy ? () => c.roundRect(-0.22, -0.24, 0.44, 0.5, 0.08)
    : p.wings ? () => c.ellipse(0, 0, 0.28, 0.27, 0, 0, TAU)
      : () => { c.moveTo(-0.13, -0.24); c.bezierCurveTo(-0.24, -0.16, -0.27, 0.12, -0.2, 0.23); c.quadraticCurveTo(0, 0.31, 0.2, 0.23); c.bezierCurveTo(0.27, 0.12, 0.24, -0.16, 0.13, -0.24); c.closePath(); };
  shape(c, body, gradient(c, -0.25, 0.28, shade(p.fur, 1.18), p.fur, shade(p.fur, 0.86)), 0.022, L);
  c.save(); c.beginPath(); body(); c.clip();
  if (p.belly) oval(c, 0.02, 0.07, 0.145, 0.18, p.belly);
  if (p.dots) [[-0.1, -0.06], [0.1, 0.02], [-0.04, 0.14]].forEach(([x, y]) => oval(c, x, y, 0.038, 0.038, p.dots));
  if (p.shirt) { c.fillStyle = legsCol; c.fillRect(-0.3, 0.17, 0.6, 0.2); c.fillStyle = L; c.fillRect(-0.3, 0.155, 0.6, 0.02); oval(c, 0.02, 0.01, 0.06, 0.06, 'rgba(255,255,255,.85)'); star(c, 0.02, 0.01, 0.045, p.fur); }
  if (p.ribs) for (const y of [-0.08, 0.0, 0.08]) curve(c, 0.022, '#a9a6b8', -0.13, y, 0, y + 0.06, 0.13, y);
  if (p.boxy) {
    c.fillStyle = shade(p.fur, 0.7); c.beginPath(); c.roundRect(-0.14, -0.1, 0.3, 0.25, 0.04); c.fill();
    const beat = 0.5 + Math.sin(a.t * 5) * 0.5;
    oval(c, 0.01, -0.01, 0.065, 0.065, '#1f6f9a'); oval(c, 0.01, -0.01, 0.045 + beat * 0.012, 0.045 + beat * 0.012, '#6fe3ff');
    oval(c, -0.08, 0.1, 0.022, 0.022, '#ff5a5a'); oval(c, 0.01, 0.1, 0.022, 0.022, '#ffd93d'); oval(c, 0.1, 0.1, 0.022, 0.022, '#5ee08a');
  }
  c.restore();
  c.restore();
  arm(1);

  // cabeza
  const hb = bob * 0.7 + Math.sin(a.t * 3) * 0.006;
  c.translate(0, -0.3 + hb); c.rotate(Math.sin(a.phase) * 0.04 * walk); if (drawn) c.scale(1.18, 1.18); else c.scale(1.08, 1.08);
  head(c, emoji, 0, -0.02, 0.64 * headSize, blinking(a.t), air > 0.5);
  c.restore();
}

function star(c, x, y, r, col) {
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, k = i % 2 ? r * 0.45 : r; c[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * k, y + Math.sin(a) * k); }
  c.closePath(); c.fillStyle = col; c.fill();
}

/** La figura quieta dentro de una caja de size x size (íconos de la interfaz). */
export function drawBodyIcon(c, p, emoji, size) {
  const { hw, hh } = bodyExtents(p), fs = size / (2.35 * Math.max(hw, hh * 1.08));
  c.save();
  c.translate(size * (p.kind === 'biped' ? 0.5 : 0.47), size * 0.54);
  drawBody(c, p, fs, emoji, { phase: 0, amt: 0, air: false, t: 1 });
  c.restore();
}
