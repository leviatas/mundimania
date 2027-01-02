// Cabezas dibujadas de los animales (reemplazan a la carita del emoji). Centradas en (0,0), radio ~0.28,
// mirando un poquito a la derecha. Cada animal es una receta: orejas, hocico, manchas y detalles.
import { LINE, TAU, shape, oval, blob, curve, poly, gradient, eye, shade } from './ink.js';

const GREY_LINE = '#37303f';
const H = (fur, o) => ({ fur, line: LINE, fx: 0.07, ...o });
const CAT = H('#f6a93b', { ears: 'point', inner: '#ffc2b0', muzzle: 'cat', cream: '#fff1d6', marks: 'tabby', mark: '#d07f1c' });
const MONKEY = H('#8f5f35', { ears: 'side', inner: '#f2cda6', muzzle: 'monkey', cream: '#f6d5b0', fx: 0.03 });

const HEADS = {
  '🐱': CAT, '😺': CAT, '😸': CAT, '😻': CAT, '😼': CAT, '🙀': CAT,
  '🐶': H('#f2dcbb', { ears: 'flop', earFur: '#8f5a34', muzzle: 'dog', cream: '#fffaf0', marks: 'eyepatch', mark: '#b97a48' }),
  '🐭': H('#a9a9ba', { line: GREY_LINE, ears: 'round', earSize: 1.45, inner: '#f6b3c2', muzzle: 'cat', cream: '#eeeef5', teeth: true }),
  '🐹': H('#f4b366', { ears: 'round', earSize: 0.85, inner: '#f6b3a2', muzzle: 'cat', cream: '#fff3df', cheeks: true, teeth: true }),
  '🐰': H('#f3efec', { line: GREY_LINE, ears: 'long', inner: '#f9b8c6', muzzle: 'cat', cream: '#ffffff', teeth: true }),
  '🐯': H('#f9a32b', { ears: 'round', earSize: 0.8, inner: '#ffe9c8', muzzle: 'cat', cream: '#fff6e4', marks: 'tiger', mark: '#3b2216', fluff: true }),
  '🦁': H('#f2b84b', { ears: 'round', earSize: 0.75, inner: '#ffd99a', muzzle: 'cat', cream: '#fff0cf', mane: '#a5592a', mane2: '#c9762f' }),
  '🐮': H('#ffffff', { ears: 'side', earY: -0.1, inner: '#f9b8c6', muzzle: 'cow', cream: '#f9b9b6', marks: 'cow', mark: '#3a3338', horns: '#f3dfae' }),
  '🐷': H('#f9a8b8', { ears: 'fold', muzzle: 'pig', cream: '#f58aa0' }),
  '🐺': H('#8d94a3', { line: GREY_LINE, ears: 'point', inner: '#4f5462', muzzle: 'dog', cream: '#eceff4', fluff: true, mask: '#dfe3ea' }),
  '🐗': H('#84593c', { ears: 'point', earSize: 0.75, inner: '#c99371', muzzle: 'pig', cream: '#c08f74', tusks: true, tuft: '#4a2f20' }),
  '🐴': H('#a86c3c', { muzzle: 'horse', cream: '#d6a67c', hair: ['#4a2a18', '#5e3720'] }),
  '🦄': H('#ffffff', { line: '#54427a', muzzle: 'horse', cream: '#f6e3f5', hair: ['#ff7ab8', '#9b7bff', '#58c8ff'], horn: true }),
  '🐻': H('#95623a', { ears: 'round', inner: '#d9a066', muzzle: 'bear', cream: '#e6bd8b', fx: 0.03 }),
  '🐻‍❄️': H('#f5f7fb', { line: GREY_LINE, ears: 'round', inner: '#c9d2e0', muzzle: 'bear', cream: '#ffffff', fx: 0.03 }),
  '🐼': H('#ffffff', { line: '#26222b', ears: 'round', earFur: '#2d2a33', inner: '#2d2a33', muzzle: 'bear', cream: '#ffffff', marks: 'panda', mark: '#2d2a33', fx: 0.03 }),
  '🐨': H('#9ea7b5', { line: GREY_LINE, ears: 'round', earSize: 1.5, inner: '#e9dfe6', muzzle: 'koala', cream: '#c6ccd6', fx: 0.03 }),
  '🐵': MONKEY, '🙈': { ...MONKEY, hands: 'eyes' }, '🙉': { ...MONKEY, hands: 'ears' }, '🙊': { ...MONKEY, hands: 'mouth' },
  '🐸': H('#74c94c', { line: '#1f4a24', muzzle: 'frog', cream: '#d9f5b0', fx: 0.03 }),
  '🐔': H('#ffffff', { muzzle: 'beak', fx: 0.05 }),
};
const key = (e) => String(e ?? '').replace(/\uFE0F/g, '').trim();
const BY_KEY = new Map(Object.entries(HEADS).map(([k, v]) => [key(k), v]));
export const headOf = (emoji) => BY_KEY.get(key(emoji)) || null;

function ears(c, h) {
  const L = h.line, fur = h.earFur || h.fur, k = h.earSize || 1;
  for (const s of [1, -1]) { // primero la del fondo
    const f = s > 0 ? shade(fur, 0.86) : fur;
    c.save();
    switch (h.ears) {
      case 'point':
        c.translate(s * 0.165, -0.13); c.rotate(s * 0.28); c.scale(k, k);
        shape(c, () => { c.moveTo(-0.115, 0.05); c.quadraticCurveTo(-0.09, -0.13, 0.0, -0.235); c.quadraticCurveTo(0.1, -0.13, 0.115, 0.05); c.closePath(); }, f, 0.022, L);
        poly(c, h.inner, [-0.055, 0.02], [0, -0.155], [0.06, 0.02]);
        break;
      case 'round':
        c.translate(s * 0.2, -0.17); c.scale(k, k);
        blob(c, 0, 0, 0.1, 0.1, f, L); oval(c, 0.005, 0.01, 0.06, 0.062, h.inner);
        break;
      case 'long':
        c.translate(s * 0.105, -0.17); c.rotate(s > 0 ? 0.28 : -0.14);
        blob(c, 0, -0.15, 0.072, 0.2, f, L); oval(c, 0.004, -0.14, 0.036, 0.145, h.inner);
        break;
      case 'flop':
        c.translate(s * 0.21, -0.15); c.rotate(s * -0.35);
        shape(c, () => { c.moveTo(-0.07, -0.07); c.bezierCurveTo(0.05, -0.12, 0.13, 0.0, 0.1, 0.16); c.bezierCurveTo(0.08, 0.27, -0.05, 0.25, -0.08, 0.14); c.closePath(); }, f, 0.022, L);
        break;
      case 'side':
        blob(c, s * 0.3, h.earY ?? 0, 0.09, h.earY ? 0.06 : 0.09, f, L, s * -0.25); oval(c, s * 0.3, h.earY ?? 0, 0.05, h.earY ? 0.03 : 0.052, h.inner, s * -0.25);
        break;
      case 'fold':
        c.translate(s * 0.18, -0.19); c.rotate(s * 0.3);
        shape(c, () => { c.moveTo(-0.09, 0.03); c.quadraticCurveTo(-0.08, -0.14, 0.03, -0.14); c.quadraticCurveTo(0.12, -0.08, 0.09, 0.05); c.closePath(); }, f, 0.022, L);
        poly(c, shade(h.fur, 0.8), [0.03, -0.12], [0.09, 0.0], [-0.02, -0.01]);
        break;
      default:
    }
    c.restore();
  }
}

function marks(c, h) {
  const m = h.mark, x = h.fx;
  const stripe = (w, ...p) => curve(c, w, m, ...p);
  switch (h.marks) {
    case 'tabby': case 'tiger': {
      const w = h.marks === 'tiger' ? 0.036 : 0.03;
      stripe(w, x, -0.26, x, -0.2, x, -0.16); stripe(w, x - 0.075, -0.26, x - 0.07, -0.2, x - 0.055, -0.175); stripe(w, x + 0.075, -0.26, x + 0.07, -0.2, x + 0.055, -0.175);
      stripe(w, -0.31, 0.0, -0.25, -0.01, -0.2, 0.015); stripe(w, -0.3, 0.075, -0.25, 0.065, -0.2, 0.08);
      break;
    }
    case 'eyepatch': oval(c, x + 0.13, -0.05, 0.1, 0.13, m, 0.2); oval(c, -0.16, -0.24, 0.15, 0.09, m, -0.4); break;
    case 'cow': oval(c, -0.17, -0.1, 0.15, 0.18, m, 0.3); oval(c, 0.27, -0.2, 0.08, 0.09, m); break;
    case 'panda': oval(c, x - 0.115, -0.015, 0.078, 0.095, m, 0.5); oval(c, x + 0.115, -0.015, 0.07, 0.092, m, -0.5); break;
    default:
  }
  if (h.mask) { // lobo: cara clara abajo
    c.beginPath(); c.moveTo(-0.34, 0.05); c.quadraticCurveTo(-0.12, 0.08, x - 0.03, 0.02); c.quadraticCurveTo(x + 0.1, 0.08, 0.34, 0.04); c.lineTo(0.3, 0.4); c.lineTo(-0.3, 0.4); c.closePath();
    c.fillStyle = h.mask; c.fill();
  }
}

function smile(c, h, x, y, w, open) {
  if (open) {
    c.beginPath(); c.moveTo(x - w, y); c.quadraticCurveTo(x, y + 0.025, x + w, y); c.quadraticCurveTo(x + w * 0.7, y + w * 1.3, x, y + w * 1.3); c.quadraticCurveTo(x - w * 0.7, y + w * 1.3, x - w, y);
    c.fillStyle = '#7a1f2a'; c.fill(); oval(c, x, y + w * 1.02, w * 0.5, w * 0.24, '#ff8a96');
  } else curve(c, 0.018, h.line, x - w, y, x, y + w * 0.85, x + w, y);
}

function muzzle(c, h, open) {
  const x = h.fx + 0.015, L = h.line;
  switch (h.muzzle) {
    case 'cat':
      if (h.cheeks) { oval(c, -0.17, 0.11, 0.11, 0.1, h.cream); oval(c, 0.24, 0.11, 0.09, 0.09, h.cream); }
      oval(c, x - 0.055, 0.125, 0.085, 0.066, h.cream); oval(c, x + 0.06, 0.125, 0.08, 0.066, h.cream);
      if (h.teeth && !open) { shape(c, () => c.roundRect(x - 0.026, 0.14, 0.056, 0.055, 0.01), '#fff', 0.009, L); curve(c, 0.008, L, x + 0.002, 0.15, x + 0.002, 0.17, x + 0.002, 0.19); }
      if (open) smile(c, h, x + 0.002, 0.13, 0.055, true);
      curve(c, 0.017, L, x - 0.075, 0.125, x - 0.035, 0.165, x + 0.002, 0.118); curve(c, 0.017, L, x + 0.002, 0.118, x + 0.04, 0.165, x + 0.08, 0.125);
      shape(c, () => { c.moveTo(x - 0.03, 0.068); c.quadraticCurveTo(x + 0.002, 0.055, x + 0.034, 0.068); c.quadraticCurveTo(x + 0.02, 0.1, x + 0.002, 0.105); c.quadraticCurveTo(x - 0.016, 0.1, x - 0.03, 0.068); }, '#f2748a', 0.008, L);
      for (const s of [-1, 1]) for (const d of [0, 1]) curve(c, 0.009, 'rgba(60,40,40,.5)', x + s * 0.14, 0.11 + d * 0.035, x + s * 0.2, 0.1 + d * 0.045, x + s * 0.27, 0.095 + d * 0.06);
      break;
    case 'dog':
      blob(c, x + 0.085, 0.115, 0.15, 0.1, h.cream, L, 0, 0.016);
      smile(c, h, x + 0.085, 0.13, 0.07, open);
      if (!open && !h.mask) { shape(c, () => { c.moveTo(x + 0.06, 0.175); c.quadraticCurveTo(x + 0.055, 0.25, x + 0.095, 0.25); c.quadraticCurveTo(x + 0.13, 0.25, x + 0.12, 0.17); }, '#ff7f92', 0.01, L); smile(c, h, x + 0.085, 0.13, 0.07, false); }
      oval(c, x + 0.125, 0.045, 0.058, 0.042, '#2a1a1a'); oval(c, x + 0.11, 0.03, 0.018, 0.01, 'rgba(255,255,255,.8)');
      break;
    case 'pig':
      smile(c, h, x + 0.05, 0.155, 0.07, open);
      blob(c, x + 0.065, 0.085, 0.105, 0.072, h.cream, L, 0, 0.016);
      oval(c, x + 0.035, 0.085, 0.018, 0.027, shade(h.cream, 0.5)); oval(c, x + 0.1, 0.085, 0.018, 0.027, shade(h.cream, 0.5));
      if (h.tusks) for (const s of [-1, 1]) shape(c, () => { const tx = x + 0.055 + s * 0.1; c.moveTo(tx - 0.022, 0.17); c.quadraticCurveTo(tx + s * 0.035, 0.13, tx + s * 0.02, 0.07); c.quadraticCurveTo(tx + s * 0.075, 0.13, tx + 0.022, 0.18); c.closePath(); }, '#fff6dc', 0.011, L);
      break;
    case 'cow':
      blob(c, x + 0.03, 0.14, 0.18, 0.105, h.cream, L, 0, 0.018);
      oval(c, x - 0.04, 0.11, 0.022, 0.028, '#a5525c'); oval(c, x + 0.1, 0.11, 0.022, 0.028, '#a5525c');
      smile(c, h, x + 0.03, 0.165, 0.06, open);
      break;
    case 'bear':
      oval(c, x, 0.11, 0.125, 0.095, h.cream); smile(c, h, x, 0.125, 0.05, open);
      oval(c, x + 0.003, 0.062, 0.046, 0.034, '#2a1a1a'); oval(c, x - 0.01, 0.05, 0.015, 0.009, 'rgba(255,255,255,.8)');
      break;
    case 'koala':
      smile(c, h, x, 0.15, 0.05, open);
      oval(c, x, 0.055, 0.052, 0.082, '#3a3644'); oval(c, x - 0.016, 0.01, 0.015, 0.022, 'rgba(255,255,255,.5)');
      break;
    case 'monkey': {
      oval(c, x, 0.12, 0.17, 0.115, h.cream); smile(c, h, x, 0.125, 0.09, open);
      oval(c, x - 0.02, 0.06, 0.011, 0.008, L); oval(c, x + 0.022, 0.06, 0.011, 0.008, L);
      break;
    }
    case 'frog':
      if (open) smile(c, h, x, 0.05, 0.13, true); else curve(c, 0.022, L, x - 0.19, 0.045, x, 0.19, x + 0.19, 0.045);
      oval(c, x - 0.03, -0.01, 0.01, 0.008, L); oval(c, x + 0.035, -0.01, 0.01, 0.008, L);
      break;
    case 'beak':
      if (open) shape(c, () => { c.moveTo(x + 0.02, 0.08); c.lineTo(x + 0.2, 0.15); c.lineTo(x + 0.04, 0.15); c.closePath(); }, '#e0761a', 0.014, L);
      shape(c, () => { c.moveTo(x + 0.03, 0.01); c.quadraticCurveTo(x + 0.17, 0.02, x + 0.24, 0.085); c.quadraticCurveTo(x + 0.12, 0.13, x + 0.02, 0.1); c.closePath(); }, '#ffb020', 0.016, L);
      shape(c, () => { c.moveTo(x + 0.02, 0.12); c.bezierCurveTo(x - 0.05, 0.25, x + 0.11, 0.26, x + 0.08, 0.12); c.closePath(); }, '#f0443e', 0.014, L);
      break;
    default:
  }
}

function frogEyes(c, h, shut) {
  for (const s of [1, -1]) {
    const x = h.fx + s * 0.15;
    blob(c, x, -0.17, 0.095, 0.095, s > 0 ? shade(h.fur, 0.93) : h.fur, h.line);
    oval(c, x, -0.12, 0.1, 0.06, h.fur);
    eye(c, x + 0.005, -0.17, 0.045, 0.055, shut, h.line);
  }
}

function horse(c, h, shut, open) {
  const L = h.line;
  const lock = (i, x, y, rx, ry, r) => blob(c, x, y, rx, ry, h.hair[i % h.hair.length], L, r, 0.016);
  // crin por atrás
  lock(0, -0.16, -0.2, 0.12, 0.1, 0.5); lock(1, -0.24, -0.03, 0.1, 0.13, 0.2); lock(2, -0.24, 0.15, 0.09, 0.13, -0.1);
  for (const s of [1, -1]) {
    c.save(); c.translate(s > 0 ? 0.1 : -0.07, -0.2); c.rotate(s > 0 ? 0.25 : -0.12);
    shape(c, () => { c.moveTo(-0.055, 0.05); c.quadraticCurveTo(-0.06, -0.1, 0.0, -0.17); c.quadraticCurveTo(0.065, -0.1, 0.055, 0.05); c.closePath(); }, s > 0 ? shade(h.fur, 0.87) : h.fur, 0.022, L);
    poly(c, '#f3b5ae', [-0.024, 0.02], [0, -0.1], [0.026, 0.02]);
    c.restore();
  }
  const path = () => {
    c.moveTo(-0.22, 0.02); c.bezierCurveTo(-0.22, -0.27, 0.16, -0.3, 0.2, -0.08);
    c.bezierCurveTo(0.24, -0.02, 0.36, 0.0, 0.38, 0.11); c.bezierCurveTo(0.39, 0.23, 0.24, 0.25, 0.14, 0.22);
    c.bezierCurveTo(0.02, 0.2, -0.02, 0.25, -0.1, 0.24); c.bezierCurveTo(-0.2, 0.2, -0.22, 0.12, -0.22, 0.02); c.closePath();
  };
  shape(c, path, gradient(c, -0.25, 0.24, shade(h.fur, 1.15), h.fur), 0.022, L);
  c.save(); c.beginPath(); path(); c.clip(); oval(c, 0.31, 0.14, 0.16, 0.13, h.cream, 0.3); c.restore();
  eye(c, 0.02, -0.04, 0.046, 0.068, shut, L); eye(c, 0.165, -0.05, 0.028, 0.055, shut, L);
  oval(c, 0.325, 0.075, 0.016, 0.022, shade('#a06060', 0.8), 0.3);
  if (open) smile(c, h, 0.25, 0.15, 0.05, true); else curve(c, 0.018, L, 0.34, 0.16, 0.27, 0.2, 0.19, 0.155);
  oval(c, -0.09, 0.09, 0.045, 0.026, 'rgba(255,110,130,.35)');
  if (h.horn) {
    shape(c, () => { c.moveTo(0.03, -0.2); c.lineTo(0.15, -0.5); c.lineTo(0.135, -0.18); c.closePath(); }, gradient(c, -0.5, -0.18, '#fff3b0', '#ffc933'), 0.018, L);
    curve(c, 0.013, '#d99a1a', 0.06, -0.26, 0.1, -0.25, 0.138, -0.27); curve(c, 0.013, '#d99a1a', 0.09, -0.34, 0.12, -0.33, 0.143, -0.35);
  }
  lock(1, 0.02, -0.2, 0.09, 0.05, 0.35); lock(0, -0.06, -0.21, 0.08, 0.06, -0.3);
}

/** Dibuja la cabeza. shut: ojos cerrados; open: boca abierta (en el aire). */
export function drawHead(c, h, shut, open) {
  const L = h.line;
  if (h.muzzle === 'horse') { horse(c, h, shut, open); return; }
  if (h.mane) {
    for (const [r, col, n] of [[0.37, h.mane, 15], [0.31, h.mane2, 13]]) {
      shape(c, () => {
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU, b = ((i + 0.5) / n) * TAU, d = ((i + 1) / n) * TAU;
          if (!i) c.moveTo(Math.cos(a) * r, Math.sin(a) * r);
          c.quadraticCurveTo(Math.cos(b) * r * 1.32, Math.sin(b) * r * 1.32, Math.cos(d) * r, Math.sin(d) * r);
        }
        c.closePath();
      }, col, r > 0.35 ? 0.022 : 0, L);
    }
  }
  if (h.horns) for (const s of [1, -1]) shape(c, () => { c.moveTo(s * 0.09, -0.2); c.quadraticCurveTo(s * 0.12, -0.33, s * 0.22, -0.36); c.quadraticCurveTo(s * 0.23, -0.25, s * 0.19, -0.16); c.closePath(); }, h.horns, 0.02, L);
  if (h.muzzle === 'beak') for (const [x, y, r] of [[-0.09, -0.25, 0.065], [0.02, -0.29, 0.08], [0.12, -0.25, 0.065]]) blob(c, x, y, r, r * 1.15, '#f0443e', L, 0, 0.02);
  ears(c, h);
  if (h.muzzle === 'frog') frogEyes(c, h, shut);
  const frog = h.muzzle === 'frog';
  const path = () => {
    if (frog) c.ellipse(0, 0.04, 0.31, 0.2, 0, 0, TAU);
    else if (h.muzzle === 'beak') c.ellipse(0, 0.0, 0.235, 0.25, 0, 0, TAU);
    else if (h.fluff) {
      c.moveTo(-0.27, -0.06); c.bezierCurveTo(-0.24, -0.31, 0.25, -0.31, 0.28, -0.06);
      c.lineTo(0.35, 0.06); c.lineTo(0.29, 0.08); c.lineTo(0.31, 0.17); c.bezierCurveTo(0.17, 0.27, -0.15, 0.28, -0.29, 0.18); c.lineTo(-0.28, 0.1); c.lineTo(-0.35, 0.07); c.closePath();
    } else {
      c.moveTo(-0.29, 0.03); c.bezierCurveTo(-0.3, -0.31, 0.3, -0.31, 0.3, 0.03);
      c.bezierCurveTo(0.3, 0.18, 0.17, 0.24, 0.01, 0.24); c.bezierCurveTo(-0.16, 0.24, -0.29, 0.18, -0.29, 0.03); c.closePath();
    }
  };
  shape(c, path, gradient(c, -0.26, 0.26, shade(h.fur, 1.2), h.fur, shade(h.fur, 0.93)), 0.022, L);
  c.save(); c.beginPath(); path(); c.clip();
  marks(c, h);
  if (h.muzzle === 'monkey') { oval(c, h.fx - 0.075, -0.02, 0.11, 0.12, h.cream); oval(c, h.fx + 0.085, -0.02, 0.105, 0.12, h.cream); }
  if (frog) { oval(c, h.fx, 0.23, 0.26, 0.09, h.cream); oval(c, -0.12, -0.13, 0.05, 0.02, 'rgba(255,255,255,.35)'); }
  else oval(c, -0.1, -0.21, 0.12, 0.035, 'rgba(255,255,255,.32)', -0.2);
  c.restore();
  if (h.tuft) poly(c, h.tuft, [-0.1, -0.2], [-0.1, -0.31], [-0.03, -0.25], [0.01, -0.35], [0.05, -0.25], [0.12, -0.3], [0.1, -0.2]);
  if (!frog) { eye(c, h.fx - 0.1, -0.025, 0.046, 0.066, shut, L); eye(c, h.fx + 0.115, -0.03, 0.04, 0.062, shut, L); }
  if (!frog && h.muzzle !== 'beak' && h.marks !== 'panda') {
    const b = h.marks === 'tiger' ? h.mark : shade(h.fur, 0.5);
    curve(c, 0.018, b, h.fx - 0.15, -0.125, h.fx - 0.1, -0.15, h.fx - 0.055, -0.13); curve(c, 0.018, b, h.fx + 0.08, -0.132, h.fx + 0.12, -0.152, h.fx + 0.16, -0.13);
  }
  muzzle(c, h, open);
  oval(c, h.fx - 0.2, 0.075, 0.042, 0.025, 'rgba(255,100,110,.35)'); oval(c, h.fx + 0.205, 0.07, 0.03, 0.022, 'rgba(255,100,110,.35)');
  if (h.hands) { // los tres monitos
    const at = h.hands === 'eyes' ? [[-0.09, -0.02], [0.12, -0.02]] : h.hands === 'mouth' ? [[-0.03, 0.14], [0.11, 0.14]] : [[-0.29, 0.0], [0.3, 0.0]];
    for (const [x, y] of at) { blob(c, x, y, 0.085, 0.075, h.cream, L, 0, 0.018); for (const d of [-0.03, 0.01, 0.05]) curve(c, 0.01, shade(h.cream, 0.6), x + d - 0.01, y - 0.06, x + d - 0.01, y - 0.03, x + d - 0.01, y - 0.005); }
  }
}
