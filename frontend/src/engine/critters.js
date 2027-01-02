// Bichos dibujados con curvas en lugar del emoji: el erizo y la abeja (mismo estilo que el zorro, ver fox.js).
// Miran a la derecha y ocupan lo mismo que el emoji (unos ±0.5 fs), así los choques no cambian.
// Como puede haber muchos a la vez, cada pose se dibuja una sola vez y después se pega como imagen.
import { bitmapCached, scaleOf } from './art.js';

const LINE = '#4a2416';
const OUT = 0.022;
const TAU = Math.PI * 2;

function shape(c, path, fill, line = OUT) {
  c.beginPath(); path();
  c.strokeStyle = LINE; c.lineWidth = line * 2; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = fill; c.fill();
}
function oval(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill();
}
function curve(c, w, col, x0, y0, cx, cy, x1, y1) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
}
function gradient(c, y0, y1, ...stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
function eye(c, x, y, rx, ry, shut) {
  if (shut) { curve(c, 0.02, LINE, x - rx, y, x, y + 0.03, x + rx, y); return; }
  oval(c, x, y, rx + 0.012, ry + 0.012, '#fff');
  oval(c, x + 0.008, y + 0.004, rx, ry, '#24120c');
  oval(c, x + rx * 0.4, y - ry * 0.4, rx * 0.42, ry * 0.34, '#fff');
  oval(c, x - rx * 0.25, y + ry * 0.45, rx * 0.2, ry * 0.16, 'rgba(255,255,255,.8)');
}

// ------------------------------------------------------------------ erizo
/** Una capa de púas: un contorno en zigzag que va del frente (arriba de la cara) hasta la cola. */
function quills(c, cx, cy, rx, ry, n, out, from, to, lean) {
  const at = (k, r) => { const a = from + (to - from) * k; return [cx + Math.cos(a) * rx * r, cy + Math.sin(a) * ry * r]; };
  c.moveTo(...at(0, 1));
  for (let i = 0; i < n; i++) {
    const tip = at((i + 0.5 + lean) / n, 1 + out), next = at((i + 1) / n, 1);
    c.quadraticCurveTo(...at((i + 0.3) / n, 1.02), ...tip);
    c.lineTo(...next);
  }
  c.closePath();
}

function drawHedgehog(c, { walk, ph, breathe, shut }) {
  const bob = -Math.abs(Math.sin(ph)) * 0.025 * walk;
  const foot = (x, off, far) => {
    const s = Math.sin(ph + off) * 0.07 * walk, up = Math.max(0, Math.cos(ph + off)) * 0.05 * walk;
    const col = far ? '#a86f48' : '#d99a68';
    c.strokeStyle = LINE; c.lineCap = 'round'; c.lineWidth = 0.09 + OUT * 2;
    c.beginPath(); c.moveTo(x, 0.26); c.lineTo(x + s, 0.35 - up); c.stroke();
    oval(c, x + s + 0.02, 0.365 - up, 0.068 + OUT, 0.035 + OUT, LINE);
    c.strokeStyle = col; c.lineWidth = 0.09;
    c.beginPath(); c.moveTo(x, 0.26); c.lineTo(x + s, 0.35 - up); c.stroke();
    oval(c, x + s + 0.02, 0.365 - up, 0.068, 0.035, col);
  };
  foot(0.2, Math.PI, true); foot(-0.16, 0, true);
  c.save();
  c.translate(0, bob + 0.3); c.scale(1, 1 + breathe * 0.02); c.translate(0, -0.3);
  // púas: tres capas, de la más oscura (atrás) a la más clara
  shape(c, () => quills(c, -0.07, 0.03, 0.37, 0.34, 13, 0.24, -0.75, -3.75, 0.2), gradient(c, -0.42, 0.3, '#7b4c33', '#5a3322', '#43241a'));
  // cuerpo y panza
  shape(c, () => {
    c.moveTo(-0.34, 0.2); c.bezierCurveTo(-0.3, 0.02, 0.0, -0.06, 0.14, 0.0);
    c.bezierCurveTo(0.34, 0.06, 0.34, 0.28, 0.2, 0.31); c.bezierCurveTo(0.02, 0.35, -0.3, 0.35, -0.34, 0.2); c.closePath();
  }, gradient(c, 0, 0.33, '#f6c997', '#ffe6c4'));
  c.beginPath(); quills(c, -0.09, 0.02, 0.31, 0.27, 11, 0.24, -0.6, -3.75, 0.2); c.fillStyle = '#8f5b3d'; c.fill();
  c.beginPath(); quills(c, -0.1, 0.01, 0.235, 0.19, 9, 0.28, -0.5, -3.7, 0.2); c.fillStyle = '#b57a52'; c.fill();
  for (const [x, y] of [[-0.2, -0.02], [-0.08, -0.09], [0.02, -0.02], [-0.1, 0.04]]) curve(c, 0.018, '#e0ab7c', x + 0.03, y + 0.05, x + 0.01, y + 0.02, x - 0.03, y - 0.02);
  // cabeza con hocico respingado
  shape(c, () => {
    c.moveTo(0.05, 0.06);
    c.bezierCurveTo(0.05, -0.15, 0.27, -0.19, 0.35, -0.04);
    c.bezierCurveTo(0.39, 0.03, 0.43, 0.06, 0.49, 0.06);
    c.bezierCurveTo(0.53, 0.12, 0.42, 0.22, 0.3, 0.23);
    c.bezierCurveTo(0.14, 0.25, 0.05, 0.2, 0.05, 0.06); c.closePath();
  }, gradient(c, -0.15, 0.24, '#ffdcae', '#f9cb98', '#ffe9cb'));
  // flequillo de púas sobre la frente, que se funde con las de atrás
  c.beginPath();
  c.moveTo(0.02, 0.13); c.lineTo(0.1, 0.045); c.lineTo(0.075, -0.005); c.lineTo(0.17, -0.045);
  c.lineTo(0.17, -0.085); c.lineTo(0.3, -0.1); c.quadraticCurveTo(0.2, -0.24, 0.02, -0.2);
  c.lineTo(0.0, -0.12); c.lineTo(-0.07, -0.1); c.lineTo(-0.03, -0.03); c.lineTo(-0.09, 0.01); c.lineTo(-0.02, 0.05); c.closePath();
  c.fillStyle = '#8f5b3d'; c.fill();
  c.strokeStyle = LINE; c.lineWidth = 0.022; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(0.02, 0.13); c.lineTo(0.1, 0.045); c.lineTo(0.075, -0.005); c.lineTo(0.17, -0.045);
  c.lineTo(0.17, -0.085); c.lineTo(0.3, -0.1); c.stroke();
  shape(c, () => c.ellipse(0.07, -0.05, 0.055, 0.065, -0.3, 0, TAU), '#e8a877', 0.016);
  oval(c, 0.075, -0.045, 0.028, 0.036, '#c97b5a', -0.3);
  eye(c, 0.215, 0.03, 0.034, 0.05, shut);
  eye(c, 0.33, 0.025, 0.025, 0.044, shut);
  curve(c, 0.022, LINE, 0.155, -0.055, 0.21, -0.065, 0.262, -0.028); // cejas de pícaro
  curve(c, 0.022, LINE, 0.305, -0.032, 0.335, -0.055, 0.365, -0.05);
  oval(c, 0.16, 0.12, 0.038, 0.022, 'rgba(255,110,90,.4)');
  curve(c, 0.017, LINE, 0.43, 0.135, 0.35, 0.2, 0.25, 0.155);
  oval(c, 0.49, 0.06, 0.042, 0.037, '#24120c');
  oval(c, 0.48, 0.045, 0.014, 0.01, 'rgba(255,255,255,.85)');
  c.restore();
  foot(0.11, 0, false); foot(-0.25, Math.PI, false);
}

// ------------------------------------------------------------------ abeja
function drawBee(c, { wing, shut }) {
  const flap = [0.35, 0, -0.35, 0][wing];
  const w = (x, y, len, wid, rot) => {
    c.save(); c.translate(x, y); c.rotate(rot);
    const path = () => { c.moveTo(0, 0); c.bezierCurveTo(-wid, -len * 0.35, -wid * 0.9, -len, 0, -len); c.bezierCurveTo(wid * 0.9, -len, wid, -len * 0.35, 0, 0); c.closePath(); };
    c.beginPath(); path(); c.fillStyle = gradient(c, -len, 0, 'rgba(240,252,255,.95)', 'rgba(150,212,245,.85)'); c.fill();
    c.strokeStyle = '#3f6b8c'; c.lineWidth = 0.02; c.stroke();
    curve(c, 0.012, 'rgba(63,107,140,.55)', 0, -0.04, -wid * 0.35, -len * 0.5, -wid * 0.1, -len * 0.8);
    c.restore();
  };
  w(-0.02, -0.1, 0.34, 0.14, 0.3 - flap);
  // aguijón
  shape(c, () => { c.moveTo(-0.38, 0.06); c.lineTo(-0.5, 0.13); c.lineTo(-0.36, 0.17); c.closePath(); }, '#5a3322', 0.018);
  // patitas colgando
  for (const x of [-0.16, -0.05, 0.06]) { curve(c, 0.03, LINE, x, 0.26, x - 0.01, 0.34, x - 0.05, 0.36); }
  const body = () => c.ellipse(-0.1, 0.09, 0.31, 0.225, -0.06, 0, TAU);
  shape(c, body, gradient(c, -0.14, 0.32, '#ffe066', '#ffc61a', '#f09a0c'));
  c.save(); c.beginPath(); body(); c.clip();
  for (const x of [-0.31, -0.13]) { c.strokeStyle = '#4a2416'; c.lineWidth = 0.085; c.beginPath(); c.moveTo(x + 0.02, -0.2); c.quadraticCurveTo(x - 0.06, 0.1, x + 0.02, 0.38); c.stroke(); }
  oval(c, -0.12, -0.055, 0.17, 0.035, 'rgba(255,255,255,.4)', -0.06);
  c.restore();
  w(-0.12, -0.09, 0.37, 0.16, -0.25 + flap);
  // antenas
  curve(c, 0.026, LINE, 0.18, -0.15, 0.16, -0.3, 0.07, -0.33); oval(c, 0.07, -0.33, 0.035, 0.035, LINE);
  curve(c, 0.026, LINE, 0.27, -0.15, 0.31, -0.3, 0.4, -0.31); oval(c, 0.4, -0.31, 0.035, 0.035, LINE);
  // cuellito peludo y cabeza
  shape(c, () => quills(c, 0.19, 0.045, 0.215, 0.205, 18, 0.16, 0, TAU, 0), '#fff0b8', 0.018);
  shape(c, () => c.ellipse(0.23, 0.02, 0.215, 0.205, 0, 0, TAU), gradient(c, -0.18, 0.22, '#ffe780', '#ffcf33', '#fbb31c'));
  oval(c, 0.19, -0.125, 0.1, 0.03, 'rgba(255,255,255,.5)', -0.2);
  eye(c, 0.21, 0.015, 0.045, 0.064, shut);
  eye(c, 0.36, 0.01, 0.032, 0.056, shut);
  curve(c, 0.024, LINE, 0.135, -0.09, 0.2, -0.1, 0.262, -0.06);
  curve(c, 0.024, LINE, 0.325, -0.065, 0.36, -0.09, 0.395, -0.085);
  oval(c, 0.13, 0.11, 0.042, 0.026, 'rgba(255,90,70,.45)');
  curve(c, 0.019, LINE, 0.24, 0.125, 0.31, 0.175, 0.37, 0.11);
}

// ------------------------------------------------------------------ poses
const STEPS = 12; // dibujos por cada vuelta de la animación
const LEVELS = 3; // cuánto camina: quieto, despacio, normal
const blinking = (t) => t % 4.1 < 0.13;

const CRITTERS = {
  '🦔': {
    left: true, draw: drawHedgehog,
    pose(a, t) {
      const shut = blinking(t), lv = Math.round(a.amt * (LEVELS - 1));
      if (!lv) { const i = Math.floor((t % 2.4) / 2.4 * STEPS); return { key: `q${i}${shut ? 'x' : ''}`, walk: 0, ph: 0, breathe: Math.sin((i / STEPS) * TAU), shut }; }
      const i = Math.floor((a.phase / TAU) * STEPS) % STEPS;
      return { key: `c${lv}-${i}${shut ? 'x' : ''}`, walk: lv / (LEVELS - 1), ph: (i / STEPS) * TAU, breathe: 0, shut };
    },
  },
  '🐝': {
    draw: drawBee,
    pose(a, t) { const wing = Math.floor(t * 24) % 4, shut = blinking(t); return { key: `${wing}${shut ? 'x' : ''}`, wing, shut }; },
    // flota en el lugar y se inclina para adelante al volar
    move(c, f, a, t) { c.translate(0, Math.sin(t * 5) * 0.03 * f); c.rotate(a.amt * 0.1 + Math.sin(t * 2.5) * 0.03); },
  },
};
const critterOf = (emoji) => CRITTERS[String(emoji ?? '').replace(/\uFE0F/g, '').trim()];
export const isCritter = (emoji) => !!critterOf(emoji);

/**
 * Dibuja el bicho centrado en (0,0); devuelve false si ese emoji no tiene dibujo propio.
 * a: animación del objeto (ver Sprite.stepAnim); t: segundos; free: gira para cualquier lado (apunta a la derecha).
 */
export function drawCritter(c, emoji, f, a, t, free = false) {
  const k = critterOf(emoji);
  if (!k) return false;
  const q = scaleOf(c), side = f * 1.3, px = Math.ceil(side * q);
  const pose = k.pose(a, t);
  const cv = bitmapCached(`bicho|${emoji}|${f.toFixed(2)}|${q}|${pose.key}`, px, px, (o) => {
    o.scale(px / 1.3, px / 1.3);
    o.translate(0.65, 0.65);
    k.draw(o, pose);
  });
  c.save();
  if (k.left && !free) c.scale(-1, 1); // mira para el mismo lado que su emoji
  k.move?.(c, f, a, t);
  c.drawImage(cv, -side / 2, -side / 2, side, side);
  c.restore();
  return true;
}

/** El bicho quieto dentro de una caja de size x size (íconos de la interfaz). */
export function drawCritterIcon(c, emoji, size) {
  c.save();
  c.translate(size / 2, size / 2);
  drawCritter(c, emoji, size * 0.92, { amt: 0, phase: 0 }, 1, true);
  c.restore();
}
