// Bichos dibujados con curvas en lugar del emoji: erizo, abeja, cangrejo, fantasma… (mismo estilo que el zorro, ver fox.js).
// Miran a la derecha y ocupan lo mismo que el emoji (unos ±0.5 fs), así los choques no cambian.
// Como puede haber muchos a la vez, cada pose se dibuja una sola vez y después se pega como imagen.
import { bitmapCached, scaleOf } from './art.js';
import { LINE, TAU, shape, oval, blob, curve, poly, tube, gradient, eye, blinking } from './ink.js';

const OUT = 0.022;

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

// ------------------------------------------------------------------ cangrejo
function drawCrab(c, { walk, ph, breathe, shut }) {
  const R = '#f4512c', D = '#c5341a', L = '#5a1710';
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) {
    const w = Math.sin(ph + i * 2.1 + (s > 0 ? 1 : 0)) * 0.04 * (walk || 0.15);
    tube(c, 0.045, D, () => { c.moveTo(s * 0.2, 0.18); c.lineTo(s * (0.34 + i * 0.03), 0.14 + i * 0.05 + w); c.lineTo(s * (0.44 - i * 0.07) + w, 0.39 - Math.max(0, w)); }, L, 0.018);
  }
  for (const s of [1, -1]) { // pinzas
    const a = s * (0.1 + Math.sin(ph * 2 + s) * 0.1 * walk + breathe * 0.07);
    tube(c, 0.07, D, () => { c.moveTo(s * 0.25, 0.08); c.quadraticCurveTo(s * 0.42, 0.06, s * 0.39, -0.09); }, L, 0.02);
    c.save(); c.translate(s * 0.39, -0.16); c.rotate(a); c.scale(s, 1);
    shape(c, () => {
      c.moveTo(-0.02, 0.1); c.bezierCurveTo(-0.15, 0.06, -0.15, -0.13, -0.05, -0.2); c.quadraticCurveTo(-0.045, -0.1, 0.005, -0.06);
      c.quadraticCurveTo(0.03, -0.12, 0.05, -0.21); c.bezierCurveTo(0.13, -0.12, 0.13, 0.07, -0.02, 0.1); c.closePath();
    }, gradient(c, -0.2, 0.1, '#ff8150', R), OUT, L);
    oval(c, -0.075, -0.05, 0.016, 0.04, 'rgba(255,255,255,.45)', 0.2);
    c.restore();
  }
  for (const s of [1, -1]) tube(c, 0.04, R, () => { c.moveTo(s * 0.08, 0.02); c.lineTo(s * 0.1, -0.13); }, L, 0.018);
  shape(c, () => {
    c.moveTo(-0.32, 0.1); c.bezierCurveTo(-0.3, -0.08, -0.12, -0.1, 0, -0.1); c.bezierCurveTo(0.12, -0.1, 0.3, -0.08, 0.32, 0.1);
    c.bezierCurveTo(0.3, 0.3, 0.14, 0.34, 0, 0.34); c.bezierCurveTo(-0.14, 0.34, -0.3, 0.3, -0.32, 0.1); c.closePath();
  }, gradient(c, -0.1, 0.34, '#ff8552', R, D), OUT, L);
  oval(c, -0.12, -0.035, 0.1, 0.028, 'rgba(255,255,255,.4)', -0.25);
  for (const [x, y, r] of [[0.2, 0.0, 0.022], [0.25, 0.05, 0.014], [-0.24, 0.07, 0.016]]) oval(c, x, y, r, r, 'rgba(255,220,180,.6)');
  for (const s of [1, -1]) { oval(c, s * 0.1, -0.16, 0.082, 0.092, L); oval(c, s * 0.1, -0.16, 0.062, 0.072, shut ? R : '#fff'); eye(c, s * 0.1 + 0.01, -0.155, 0.036, 0.048, shut, L); }
  curve(c, 0.024, L, -0.17, -0.265, -0.1, -0.265, -0.045, -0.225); curve(c, 0.024, L, 0.17, -0.265, 0.1, -0.265, 0.045, -0.225);
  oval(c, -0.19, 0.12, 0.04, 0.025, 'rgba(255,200,150,.55)'); oval(c, 0.19, 0.12, 0.04, 0.025, 'rgba(255,200,150,.55)');
  c.beginPath(); c.moveTo(-0.1, 0.1); c.quadraticCurveTo(0, 0.13, 0.1, 0.1); c.quadraticCurveTo(0.07, 0.22, 0, 0.22); c.quadraticCurveTo(-0.07, 0.22, -0.1, 0.1); c.fillStyle = '#6b1414'; c.fill();
  poly(c, '#fff', [-0.06, 0.11], [-0.02, 0.116], [-0.04, 0.15]); poly(c, '#fff', [0.06, 0.11], [0.02, 0.116], [0.04, 0.15]);
}

// ------------------------------------------------------------------ fantasma
function drawGhost(c, { ph, shut }) {
  const L = '#4b4a7d', w = (x) => Math.sin(ph + x * 9) * 0.025;
  const arm = (s) => shape(c, () => { c.moveTo(s * 0.24, -0.02); c.quadraticCurveTo(s * 0.42, -0.1, s * 0.47, -0.05 + w(s) * 1.6); c.quadraticCurveTo(s * 0.48, 0.08, s * 0.24, 0.13); c.closePath(); }, '#eef0ff', OUT, L);
  arm(-1); arm(1);
  const path = () => {
    c.moveTo(-0.31, 0.38 + w(-1)); c.bezierCurveTo(-0.31, 0.1, -0.33, -0.44, 0.0, -0.45); c.bezierCurveTo(0.33, -0.44, 0.31, 0.1, 0.31, 0.38 + w(1));
    c.quadraticCurveTo(0.26, 0.46, 0.2, 0.37 + w(0.6)); c.quadraticCurveTo(0.14, 0.3, 0.09, 0.38 + w(0.3)); c.quadraticCurveTo(0.03, 0.47, -0.04, 0.38 + w(0));
    c.quadraticCurveTo(-0.1, 0.3, -0.16, 0.38 + w(-0.4)); c.quadraticCurveTo(-0.24, 0.47, -0.31, 0.38 + w(-1)); c.closePath();
  };
  shape(c, path, gradient(c, -0.45, 0.45, '#ffffff', '#f4f4ff', '#c9c9f5'), OUT, L);
  oval(c, -0.17, -0.27, 0.045, 0.1, 'rgba(255,255,255,.95)', 0.5);
  eye(c, -0.07, -0.13, 0.058, 0.088, shut, L); eye(c, 0.15, -0.13, 0.052, 0.084, shut, L);
  curve(c, 0.022, L, -0.15, -0.28, -0.08, -0.29, -0.01, -0.245); curve(c, 0.022, L, 0.1, -0.245, 0.16, -0.29, 0.225, -0.275);
  oval(c, -0.18, 0.0, 0.045, 0.027, 'rgba(255,120,170,.45)'); oval(c, 0.245, 0.0, 0.035, 0.025, 'rgba(255,120,170,.45)');
  c.beginPath(); c.moveTo(-0.05, 0.0); c.quadraticCurveTo(0.045, 0.035, 0.14, 0.0); c.quadraticCurveTo(0.13, 0.17, 0.045, 0.17); c.quadraticCurveTo(-0.04, 0.17, -0.05, 0.0); c.fillStyle = '#54285e'; c.fill();
  oval(c, 0.05, 0.13, 0.05, 0.035, '#ff7f9f'); poly(c, '#fff', [-0.02, 0.01], [0.03, 0.02], [0.002, 0.055]);
}

// ------------------------------------------------------------------ tortuga
function drawTurtle(c, { walk, ph, breathe, shut }) {
  const L = '#26401f', G = '#8fce4e', bob = -Math.abs(Math.sin(ph)) * 0.015 * walk;
  const foot = (x, off, far) => {
    const s = Math.sin(ph + off) * 0.06 * walk, up = Math.max(0, Math.cos(ph + off)) * 0.04 * walk;
    tube(c, 0.11, far ? '#6aa637' : G, () => { c.moveTo(x, 0.25); c.lineTo(x + s, 0.34 - up); }, L, OUT);
  };
  foot(0.13, Math.PI, true); foot(-0.22, 0, true);
  c.save(); c.translate(0, bob);
  shape(c, () => { c.moveTo(-0.38, 0.17); c.lineTo(-0.5, 0.26); c.lineTo(-0.34, 0.26); c.closePath(); }, G, OUT, L);
  tube(c, 0.13, G, () => { c.moveTo(0.16, 0.18); c.quadraticCurveTo(0.27, 0.16, 0.31, 0.02); }, L, OUT);
  const shell = () => { c.moveTo(-0.42, 0.2); c.bezierCurveTo(-0.42, -0.42, 0.2, -0.42, 0.23, 0.2); c.closePath(); };
  shape(c, shell, gradient(c, -0.27, 0.2, '#c98a4b', '#a5652f', '#7c4520'), OUT, '#3f2413');
  c.save(); c.beginPath(); shell(); c.clip();
  c.strokeStyle = 'rgba(63,36,19,.65)'; c.lineWidth = 0.022; c.beginPath();
  c.moveTo(-0.2, -0.13); c.lineTo(0.0, -0.13); c.lineTo(0.06, 0.02); c.lineTo(-0.0, 0.13); c.lineTo(-0.2, 0.13); c.lineTo(-0.26, 0.02); c.closePath();
  c.moveTo(-0.2, -0.13); c.lineTo(-0.27, -0.27); c.moveTo(0, -0.13); c.lineTo(0.07, -0.27); c.moveTo(0.06, 0.02); c.lineTo(0.25, 0.0); c.moveTo(-0.26, 0.02); c.lineTo(-0.45, 0.0); c.moveTo(0, 0.13); c.lineTo(0.04, 0.25); c.moveTo(-0.2, 0.13); c.lineTo(-0.24, 0.25); c.stroke();
  oval(c, -0.2, -0.19, 0.11, 0.035, 'rgba(255,255,255,.35)', -0.45);
  c.restore();
  shape(c, () => c.roundRect(-0.45, 0.16, 0.71, 0.1, 0.05), '#f0d080', OUT, '#3f2413');
  c.translate(0, breathe * 0.008);
  blob(c, 0.34, -0.08, 0.165, 0.155, gradient(c, -0.23, 0.08, '#b5e676', G), L);
  eye(c, 0.32, -0.1, 0.04, 0.056, shut, L); eye(c, 0.44, -0.105, 0.028, 0.05, shut, L);
  oval(c, 0.255, -0.02, 0.03, 0.019, 'rgba(255,110,90,.45)'); curve(c, 0.018, L, 0.33, 0.0, 0.4, 0.04, 0.455, -0.01);
  c.restore();
  foot(0.05, 0, false); foot(-0.3, Math.PI, false);
}

// ------------------------------------------------------------------ pollito
function drawChick(c, { walk, ph, breathe, shut }) {
  const L = '#7a3d0c', hop = -Math.abs(Math.sin(ph)) * 0.04 * walk;
  for (const s of [-1, 1]) {
    const k = Math.sin(ph + (s > 0 ? Math.PI : 0)) * 0.08 * walk, x = s * 0.09 - 0.01, y = 0.4 - Math.max(0, Math.cos(ph + (s > 0 ? Math.PI : 0))) * 0.05 * walk;
    c.strokeStyle = '#f08a1a'; c.lineWidth = 0.035; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(x, 0.28); c.lineTo(x + k, y); c.moveTo(x + k - 0.045, y + 0.012); c.lineTo(x + k, y); c.lineTo(x + k + 0.075, y + 0.012); c.stroke();
  }
  c.save(); c.translate(0, hop);
  shape(c, () => { c.moveTo(-0.3, 0.02); c.lineTo(-0.45, -0.05); c.lineTo(-0.41, 0.05); c.lineTo(-0.46, 0.12); c.lineTo(-0.28, 0.17); c.closePath(); }, '#ffbe1f', OUT, L);
  shape(c, () => { c.moveTo(-0.02, -0.33); c.quadraticCurveTo(-0.13, -0.45, -0.09, -0.48); c.quadraticCurveTo(-0.01, -0.46, 0.03, -0.4); c.quadraticCurveTo(0.06, -0.48, 0.12, -0.45); c.quadraticCurveTo(0.12, -0.37, 0.08, -0.32); c.closePath(); }, '#ffd23f', 0.018, L);
  blob(c, 0, 0, 0.345 + breathe * 0.004, 0.34, gradient(c, -0.34, 0.34, '#ffec85', '#ffd53b', '#fbb321'), L);
  oval(c, 0.07, 0.19, 0.19, 0.11, 'rgba(255,250,215,.75)'); oval(c, -0.09, -0.24, 0.11, 0.04, 'rgba(255,255,255,.55)', -0.35);
  c.save(); c.translate(-0.13, 0.05); c.rotate(walk ? Math.sin(ph * 2) * 0.4 + 0.2 : breathe * 0.05);
  shape(c, () => { c.moveTo(0.07, -0.05); c.bezierCurveTo(0.08, 0.16, -0.1, 0.2, -0.2, 0.09); c.quadraticCurveTo(-0.13, 0.09, -0.14, 0.03); c.quadraticCurveTo(-0.08, -0.08, 0.07, -0.05); c.closePath(); }, '#ffc02b', 0.018, L);
  c.restore();
  eye(c, 0.08, -0.08, 0.046, 0.064, shut, L); eye(c, 0.27, -0.085, 0.034, 0.058, shut, L);
  oval(c, 0.02, 0.025, 0.04, 0.025, 'rgba(255,110,80,.5)');
  shape(c, () => { c.moveTo(0.14, -0.01); c.quadraticCurveTo(0.25, -0.05, 0.35, 0.01); c.quadraticCurveTo(0.25, 0.1, 0.14, -0.01); c.closePath(); }, '#ff8f1f', 0.016, L);
  c.restore();
}

// ------------------------------------------------------------------ pulpo
function drawOctopus(c, { ph, walk, breathe, shut }) {
  const L = '#6b1c3c', P = '#ff6f8f', amp = 0.035 + walk * 0.03;
  const arm = (x, far) => {
    const s = Math.sign(x), w = Math.sin(ph + x * 9) * amp, out = x * 1.32;
    tube(c, 0.085, far ? '#d94d70' : P, () => { c.moveTo(x * 0.6, 0.12); c.bezierCurveTo(x * 0.9, 0.3, out + w, 0.26, out + w * 0.6, 0.35); c.quadraticCurveTo(out + s * 0.05, 0.41, out + s * 0.08, 0.31 + w); }, L, 0.018);
  };
  for (const x of [-0.13, 0.13]) arm(x, true);
  for (const x of [-0.31, 0.31, -0.22, 0.22]) arm(x, false);
  const sq = 1 + breathe * 0.02;
  c.save(); c.translate(0, 0.15); c.scale(1 / sq, sq); c.translate(0, -0.15);
  shape(c, () => { c.moveTo(-0.24, 0.18); c.bezierCurveTo(-0.24, 0.05, -0.34, 0.0, -0.33, -0.16); c.bezierCurveTo(-0.3, -0.53, 0.3, -0.53, 0.33, -0.16); c.bezierCurveTo(0.34, 0.0, 0.24, 0.05, 0.24, 0.18); c.quadraticCurveTo(0, 0.28, -0.24, 0.18); c.closePath(); }, gradient(c, -0.44, 0.22, '#ffa3b5', P, '#ee5479'), OUT, L);
  oval(c, -0.15, -0.31, 0.09, 0.04, 'rgba(255,255,255,.55)', -0.6);
  for (const [x, y, r] of [[0.19, -0.3, 0.03], [0.25, -0.22, 0.02], [0.12, -0.36, 0.018]]) oval(c, x, y, r, r, '#ffc3ce');
  eye(c, -0.07, -0.08, 0.055, 0.078, shut, L); eye(c, 0.15, -0.08, 0.05, 0.074, shut, L);
  oval(c, -0.17, 0.03, 0.04, 0.025, 'rgba(210,30,80,.35)'); oval(c, 0.24, 0.03, 0.035, 0.024, 'rgba(210,30,80,.35)');
  blob(c, 0.04, 0.07, 0.042, 0.036, '#8f2146', L, 0, 0.012);
  c.restore();
}

// ------------------------------------------------------------------ monstruito
function drawInvader(c, { ph, walk, breathe, shut }) {
  const L = '#3a1a66', V = '#9b5cf0';
  for (const x of [-0.25, -0.085, 0.085, 0.25]) { const w = Math.sin(ph + x * 12) * (0.02 + walk * 0.03); tube(c, 0.095, '#7d3fd6', () => { c.moveTo(x, 0.18); c.lineTo(x + w, 0.35 - Math.abs(w) * 0.6); }, L, 0.02); }
  for (const s of [-1, 1]) {
    tube(c, 0.045, V, () => { c.moveTo(s * 0.14, -0.22); c.quadraticCurveTo(s * 0.16, -0.36, s * 0.24, -0.38 + breathe * 0.015); }, L, 0.018); blob(c, s * 0.25, -0.38 + breathe * 0.015, 0.045, 0.045, '#5ef2c2', L, 0, 0.018);
    const u = Math.sin(ph + s) * 0.05; tube(c, 0.09, V, () => { c.moveTo(s * 0.3, 0.02); c.quadraticCurveTo(s * 0.45, 0.06, s * 0.43, -0.1 + u); }, L, 0.02);
  }
  shape(c, () => c.roundRect(-0.34, -0.27, 0.68, 0.53, [0.25, 0.25, 0.13, 0.13]), gradient(c, -0.27, 0.27, '#c194ff', V, '#7d3fd6'), OUT, L);
  oval(c, -0.19, -0.17, 0.09, 0.035, 'rgba(255,255,255,.5)', -0.5);
  eye(c, -0.1, -0.06, 0.062, 0.078, shut, L); eye(c, 0.14, -0.06, 0.058, 0.074, shut, L);
  curve(c, 0.026, L, -0.2, -0.18, -0.11, -0.19, -0.03, -0.135); curve(c, 0.026, L, 0.24, -0.175, 0.15, -0.19, 0.07, -0.135);
  c.beginPath(); c.roundRect(-0.15, 0.07, 0.33, 0.12, 0.05); c.fillStyle = '#35124f'; c.fill();
  for (const x of [-0.11, -0.03, 0.05, 0.13]) poly(c, '#fff', [x - 0.03, 0.07], [x + 0.03, 0.07], [x, 0.12]);
  for (const x of [-0.07, 0.01, 0.09]) poly(c, '#fff', [x - 0.03, 0.19], [x + 0.03, 0.19], [x, 0.145]);
}

// ------------------------------------------------------------------ poses
const STEPS = 12; // dibujos por cada vuelta de la animación
const LEVELS = 3; // cuánto camina: quieto, despacio, normal

/** Quieto respira; al moverse, da pasos. */
function walker(a, t) {
  const shut = blinking(t), lv = Math.round(a.amt * (LEVELS - 1));
  if (!lv) { const i = Math.floor((t % 2.4) / 2.4 * STEPS); return { key: `q${i}${shut ? 'x' : ''}`, walk: 0, ph: 0, breathe: Math.sin((i / STEPS) * TAU), shut }; }
  const i = Math.floor((a.phase / TAU) * STEPS) % STEPS;
  return { key: `c${lv}-${i}${shut ? 'x' : ''}`, walk: lv / (LEVELS - 1), ph: (i / STEPS) * TAU, breathe: 0, shut };
}
/** Se ondula todo el tiempo, se mueva o no. */
function wavy(a, t) {
  const shut = blinking(t), lv = Math.round(a.amt), i = Math.floor((t % 1.6) / 1.6 * STEPS), ph = (i / STEPS) * TAU;
  return { key: `o${lv}-${i}${shut ? 'x' : ''}`, walk: lv, ph, breathe: Math.sin(ph), shut };
}
const hover = (c, f, a, t) => { c.translate(0, Math.sin(t * 3) * 0.03 * f); c.rotate(a.amt * 0.1); };

const CRITTERS = {
  '🦔': { left: true, draw: drawHedgehog, pose: walker },
  '🐢': { left: true, draw: drawTurtle, pose: walker },
  '🦀': { draw: drawCrab, pose: walker },
  '🐤': { draw: drawChick, pose: walker },
  '👻': { draw: drawGhost, pose: wavy, move: hover },
  '🐙': { draw: drawOctopus, pose: wavy },
  '👾': { draw: drawInvader, pose: wavy },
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
