// El zorro héroe: dibujado entero con curvas (no usa el emoji) y animado por partes.
// Mira a la derecha. Medidas en "fs", igual que en bodies.js: y crece hacia abajo, los pies tocan y = 0.56.
const LINE = '#6b2a12'; // contorno
const FUR = '#f5812a', FUR_LIGHT = '#ffa94f', FUR_DARK = '#d95f18', FUR_FAR = '#c65414';
const CREAM = '#fff4e3', CREAM_DARK = '#f3d9b8';
const SOCK = '#5b2a1c', SOCK_FAR = '#472015';
const SCARF = '#e5383b', SCARF_DARK = '#b3202a', SCARF_LIGHT = '#ff6b6b';
const OUT = 0.03;

const mix = (a, b, k) => a + (b - a) * k;

function shape(c, path, fill, line = OUT) {
  c.beginPath();
  path();
  if (line) { c.strokeStyle = LINE; c.lineWidth = line * 2; c.stroke(); } // la mitad de adentro queda tapada
  c.fillStyle = fill;
  c.fill();
}
function oval(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2); c.fillStyle = fill; c.fill();
}
function gradient(c, y0, y1, ...stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}

/** Pata con rodilla. a: ángulo del muslo (positivo = hacia adelante); bend: cuánto se dobla la rodilla. */
const FOX_LEGS = { fur: FUR, furFar: FUR_FAR, sock: SOCK, sockFar: SOCK_FAR, line: LINE };
export function leg(c, x, y, a, bend, far, col = FOX_LEGS) {
  const L1 = 0.125, L2 = 0.135;
  const kx = x + Math.sin(a) * L1, ky = y + Math.cos(a) * L1;
  const b = a - bend, fx = kx + Math.sin(b) * L2, fy = ky + Math.cos(b) * L2;
  const mx = mix(kx, fx, 0.35), my = mix(ky, fy, 0.35);
  const fur = far ? col.furFar : col.fur, sock = far ? col.sockFar : col.sock;
  c.lineCap = 'round'; c.lineJoin = 'round';
  const line = (w, ink, pts) => {
    c.strokeStyle = ink; c.lineWidth = w; c.beginPath();
    pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.stroke();
  };
  const paw = (grow, ink) => oval(c, fx + 0.025, fy + 0.012, 0.078 + grow, 0.05 + grow, ink, -b * 0.5);
  line(0.12 + OUT * 2, col.line, [[x, y], [kx, ky], [fx, fy]]);
  paw(OUT, col.line);
  line(0.12, fur, [[x, y], [kx, ky], [mx, my]]);
  line(0.105, sock, [[mx, my], [fx, fy]]);
  paw(0, sock);
}

function tail(c, a, air, vy) {
  const run = a.amt, t = a.t;
  const sway = Math.sin(t * (run > 0.2 ? 9 : 2.6)) * mix(0.1, 0.07, run);
  // parado la lleva levantada; al correr se estira para atrás; al caer se le va para arriba
  const lift = mix(mix(0, 0.5, run), vy > 0 ? 0.75 : -0.15, air);
  c.save();
  c.translate(-0.46, 0.06);
  c.rotate(-lift + sway);
  c.scale(0.82, 0.88);
  const tip = Math.sin(t * (run > 0.2 ? 9 : 2.6) - 1) * 0.05;
  const path = () => {
    c.moveTo(0.06, 0.05);
    c.bezierCurveTo(-0.1, 0.16, -0.38, 0.14, -0.44, -0.1);
    c.bezierCurveTo(-0.48, -0.26, -0.42 + tip, -0.4, -0.28 + tip, -0.52);
    c.bezierCurveTo(-0.27 + tip, -0.38, -0.14, -0.32, -0.13, -0.18);
    c.bezierCurveTo(-0.12, -0.08, -0.04, -0.08, 0.05, -0.07);
    c.closePath();
  };
  shape(c, path, gradient(c, -0.5, 0.14, FUR_LIGHT, FUR, FUR_DARK));
  c.save();
  c.beginPath(); path(); c.clip();
  // punta blanca con borde de pelo
  c.beginPath();
  c.moveTo(-0.6, -0.14); c.lineTo(-0.42, -0.22); c.lineTo(-0.38, -0.14); c.lineTo(-0.31, -0.24);
  c.lineTo(-0.24, -0.17); c.lineTo(-0.2, -0.27); c.lineTo(0, -0.3); c.lineTo(0, -0.7); c.lineTo(-0.6, -0.7);
  c.closePath(); c.fillStyle = CREAM; c.fill();
  c.restore();
  c.strokeStyle = 'rgba(107,42,18,.35)'; c.lineWidth = 0.018; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-0.3, 0.02); c.quadraticCurveTo(-0.36, -0.04, -0.35, -0.11); c.stroke();
  c.restore();
}

function torso(c) {
  const path = () => {
    c.moveTo(-0.5, 0.1);
    c.bezierCurveTo(-0.52, -0.12, -0.3, -0.15, -0.12, -0.12);
    c.bezierCurveTo(0.02, -0.1, 0.1, -0.18, 0.24, -0.14);
    c.bezierCurveTo(0.38, -0.06, 0.36, 0.2, 0.22, 0.29);
    c.bezierCurveTo(0.08, 0.35, -0.08, 0.27, -0.2, 0.29);
    c.bezierCurveTo(-0.38, 0.33, -0.49, 0.26, -0.5, 0.1);
    c.closePath();
  };
  shape(c, path, gradient(c, -0.15, 0.32, FUR_LIGHT, FUR, FUR_DARK));
  c.save();
  c.beginPath(); path(); c.clip();
  oval(c, -0.1, 0.34, 0.3, 0.09, CREAM_DARK);
  // pechera con mechones
  c.beginPath();
  c.moveTo(0.14, -0.16); c.lineTo(0.13, 0.02); c.lineTo(0.18, 0.02); c.lineTo(0.14, 0.13); c.lineTo(0.2, 0.12);
  c.lineTo(0.17, 0.24); c.lineTo(0.24, 0.21); c.lineTo(0.3, 0.3); c.lineTo(0.5, 0.2); c.lineTo(0.5, -0.2);
  c.closePath(); c.fillStyle = CREAM; c.fill();
  c.restore();
}

/** Muslo: hace que las patas traseras parezcan salir del cuerpo. */
function haunch(c) {
  oval(c, -0.34, 0.16, 0.135, 0.145, FUR, 0.2);
  c.strokeStyle = 'rgba(107,42,18,.45)'; c.lineWidth = 0.02; c.lineCap = 'round';
  c.beginPath(); c.ellipse(-0.34, 0.16, 0.135, 0.145, 0.2, -1.25, 0.55); c.stroke();
}

function scarfTails(c, a, air, vy) {
  const wind = Math.max(a.amt, air), t = a.t;
  c.save();
  c.translate(0.08, -0.06);
  for (const i of [1, 0]) {
    const w = Math.sin(t * (wind > 0.2 ? 14 : 3) + i * 1.3) * mix(0.025, 0.05, wind);
    const ang = mix(0.95, 0.12, wind) - (air && vy > 0 ? 0.6 * air : 0) + i * 0.3;
    const len = 0.34 - i * 0.06;
    c.save();
    c.rotate(-ang + Math.PI); // hacia atrás: 0 = horizontal, más = colgando
    shape(c, () => {
      c.moveTo(0, -0.045);
      c.bezierCurveTo(len * 0.35, -0.07 + w, len * 0.65, -0.05 - w, len, -0.07 + w);
      c.lineTo(len - 0.04, w); c.lineTo(len + 0.01, 0.065 + w);
      c.bezierCurveTo(len * 0.65, 0.06 - w, len * 0.35, 0.04 + w, 0, 0.045);
      c.closePath();
    }, i ? SCARF_DARK : SCARF, 0.022);
    c.restore();
  }
  c.restore();
}

function scarfBand(c) {
  shape(c, () => {
    c.moveTo(0.04, -0.13);
    c.bezierCurveTo(0.12, 0.05, 0.3, 0.1, 0.42, 0.0);
    c.lineTo(0.43, -0.12);
    c.bezierCurveTo(0.3, -0.05, 0.16, -0.1, 0.1, -0.22);
    c.closePath();
  }, SCARF, 0.025);
  c.strokeStyle = SCARF_LIGHT; c.lineWidth = 0.022; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0.12, -0.1); c.quadraticCurveTo(0.22, -0.01, 0.36, -0.04); c.stroke();
  shape(c, () => c.ellipse(0.08, -0.07, 0.058, 0.066, 0.3, 0, Math.PI * 2), SCARF, 0.022);
  oval(c, 0.07, -0.09, 0.02, 0.018, SCARF_LIGHT);
}

function ear(c, far, tilt) {
  c.save();
  c.translate(far ? 0.15 : -0.14, -0.2);
  c.rotate(tilt + (far ? 0.2 : -0.16));
  const path = () => {
    c.moveTo(-0.125, 0.08);
    c.quadraticCurveTo(-0.12, -0.16, -0.01, -0.31);
    c.quadraticCurveTo(0.12, -0.17, 0.125, 0.06);
    c.closePath();
  };
  shape(c, path, far ? FUR_DARK : FUR);
  c.save(); c.beginPath(); path(); c.clip();
  c.fillStyle = SOCK; c.beginPath(); c.moveTo(-0.2, -0.17); c.quadraticCurveTo(0, -0.21, 0.2, -0.17); c.lineTo(0.1, -0.5); c.lineTo(-0.1, -0.5); c.fill();
  c.restore();
  c.beginPath(); c.moveTo(-0.06, 0.06); c.quadraticCurveTo(-0.055, -0.08, 0, -0.17); c.quadraticCurveTo(0.065, -0.08, 0.07, 0.05);
  c.closePath(); c.fillStyle = far ? '#e9a58c' : '#ffc9b0'; c.fill();
  c.restore();
}

function eye(c, x, y, rx, ry, open) {
  if (open < 0.25) { // parpadeo
    c.strokeStyle = '#3a1a10'; c.lineWidth = 0.022; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - rx, y); c.quadraticCurveTo(x, y + 0.035, x + rx, y); c.stroke();
    return;
  }
  oval(c, x, y, rx + 0.012, (ry + 0.012) * open, '#fff');
  oval(c, x + 0.008, y + 0.006, rx, ry * open, '#2a1410');
  oval(c, x + 0.01, y + ry * 0.45 * open, rx * 0.66, ry * 0.4 * open, '#9a4a1c');
  oval(c, x + rx * 0.35, y - ry * 0.4 * open, rx * 0.42, ry * 0.32 * open, '#fff');
  oval(c, x - rx * 0.3, y + ry * 0.4 * open, rx * 0.2, ry * 0.15 * open, 'rgba(255,255,255,.85)');
}

function foxHead(c, a, air, vy) {
  const t = a.t;
  const flop = a.amt * (-0.22 + Math.sin(a.phase * 2) * 0.06) + air * (vy > 0 ? 0.14 : -0.3);
  const twitch = Math.sin(t * 1.1) > 0.985 ? Math.sin(t * 40) * 0.12 : 0; // cada tanto mueve una oreja
  ear(c, true, flop);
  ear(c, false, flop + twitch);
  const path = () => {
    c.moveTo(-0.28, -0.06);
    c.bezierCurveTo(-0.27, -0.33, 0.2, -0.36, 0.275, -0.09);
    c.bezierCurveTo(0.3, -0.02, 0.37, 0.0, 0.42, 0.055);
    c.bezierCurveTo(0.46, 0.12, 0.37, 0.19, 0.25, 0.215);
    c.bezierCurveTo(0.1, 0.27, -0.08, 0.27, -0.18, 0.225);
    c.quadraticCurveTo(-0.26, 0.25, -0.34, 0.225); // mechones del cachete
    c.quadraticCurveTo(-0.3, 0.18, -0.3, 0.14);
    c.quadraticCurveTo(-0.36, 0.13, -0.4, 0.08);
    c.quadraticCurveTo(-0.3, 0.06, -0.28, -0.06);
    c.closePath();
  };
  shape(c, path, gradient(c, -0.3, 0.22, FUR_LIGHT, FUR, FUR));
  c.save(); c.beginPath(); path(); c.clip();
  c.beginPath(); // cara blanca
  c.moveTo(-0.45, 0.06);
  c.bezierCurveTo(-0.22, 0.1, -0.16, 0.02, -0.06, 0.055);
  c.bezierCurveTo(0.04, 0.1, 0.09, 0.07, 0.14, 0.03);
  c.bezierCurveTo(0.22, 0.0, 0.3, 0.05, 0.45, 0.06);
  c.lineTo(0.5, 0.4); c.lineTo(-0.5, 0.4); c.closePath();
  c.fillStyle = gradient(c, 0, 0.26, '#ffffff', CREAM, CREAM_DARK); c.fill();
  oval(c, -0.08, -0.25, 0.17, 0.05, 'rgba(255,255,255,.28)', -0.15);
  c.restore();
  // jopo
  shape(c, () => { c.moveTo(-0.07, -0.25); c.quadraticCurveTo(-0.05, -0.36, 0.05, -0.37); c.quadraticCurveTo(0.03, -0.33, 0.05, -0.31); c.quadraticCurveTo(0.1, -0.33, 0.14, -0.32); c.quadraticCurveTo(0.09, -0.28, 0.08, -0.25); }, FUR_LIGHT, 0.02);
  c.fillStyle = FUR_LIGHT; c.fillRect(-0.06, -0.262, 0.135, 0.03);

  const blink = t % 3.7;
  const open = blink < 0.14 ? Math.abs(blink - 0.07) / 0.07 : 1;
  eye(c, 0.0, -0.035, 0.056, 0.082, open);
  eye(c, 0.215, -0.045, 0.04, 0.072, open);
  c.strokeStyle = LINE; c.lineWidth = 0.022; c.lineCap = 'round'; // cejas decididas
  const up = air * 0.02;
  c.beginPath(); c.moveTo(-0.065, -0.155 - up); c.quadraticCurveTo(0, -0.175 - up, 0.055, -0.14 - up); c.stroke();
  c.beginPath(); c.moveTo(0.18, -0.145 - up); c.quadraticCurveTo(0.215, -0.165 - up, 0.245, -0.145 - up); c.stroke();
  oval(c, -0.12, 0.085, 0.055, 0.032, 'rgba(255,120,100,.4)');
  // boca: sonrisa; en el aire, abierta
  if (air > 0.5) {
    c.beginPath(); c.moveTo(0.18, 0.125); c.quadraticCurveTo(0.27, 0.15, 0.36, 0.125); c.quadraticCurveTo(0.3, 0.225, 0.23, 0.2); c.quadraticCurveTo(0.19, 0.18, 0.18, 0.125);
    c.fillStyle = '#7a1f1f'; c.fill();
    oval(c, 0.26, 0.185, 0.04, 0.018, '#ff8a8a');
  } else {
    c.strokeStyle = LINE; c.lineWidth = 0.02;
    c.beginPath(); c.moveTo(0.385, 0.1); c.quadraticCurveTo(0.36, 0.155, 0.29, 0.15); c.quadraticCurveTo(0.22, 0.15, 0.17, 0.115); c.stroke();
  }
  oval(c, 0.405, 0.062, 0.05, 0.04, '#2a1410', 0.25);
  oval(c, 0.395, 0.046, 0.017, 0.01, 'rgba(255,255,255,.8)', 0.2);
}

/** Ángulo del muslo y doblez de la rodilla de una pata, según el paso o la pose en el aire. */
export function stride(a, off, front) {
  const run = a.amt, air = a.airK ?? (a.air ? 1 : 0), fall = (a.vy || 0) < 0;
  const s = Math.sin(a.phase + off), k = Math.max(0, Math.cos(a.phase + off));
  const jump = front ? (fall ? [0.55, 0.25] : [1.05, 0.75]) : (fall ? [-0.15, 0.35] : [-0.85, 0.15]);
  return [mix(s * 0.62 * run, jump[0], air), mix(0.06 + k * 0.95 * run, jump[1], air)];
}

/** Se estira al saltar y se aplasta al caer al piso, apoyado en los pies (y = foot). */
export function squash(c, a, foot) {
  const air = a.airK ?? (a.air ? 1 : 0), land = a.land || 0, st = air * Math.min(0.07, Math.abs(a.vy || 0) * 0.005);
  c.translate(0, foot);
  c.scale(1 + land * 0.12 - st, 1 - land * 0.14 + st);
  c.translate(0, -foot);
}

/** El zorro quieto, entero dentro de una caja de size x size (íconos de la interfaz). */
export function drawFoxIcon(c, size) {
  const f = size / 1.72;
  c.save();
  c.translate(size * 0.51, size * 0.55);
  c.scale(f, f);
  drawFox(c, { phase: 0, amt: 0, air: false, t: 1 });
  c.restore();
}

/** a: { phase, amt, t, airK (0..1 en el aire), vy (+ sube), land (0..1 recién apoyado) } */
export function drawFox(c, a) {
  const run = a.amt, air = a.airK ?? (a.air ? 1 : 0), vy = a.vy || 0;
  const up = vy < 0 ? -1 : 1; // +1 sube, −1 baja
  const fall = up < 0 ? 1 : 0;
  const ph = a.phase;
  const bob = -Math.abs(Math.sin(ph)) * 0.045 * run * (1 - air);
  const breathe = Math.sin(a.t * 2.6) * 0.012 * (1 - run) * (1 - air);
  c.save();
  squash(c, a, 0.56);
  c.lineJoin = 'round';

  // en el aire todo el cuerpo se inclina según suba o baje
  c.translate(0, 0.1); c.rotate(-air * Math.max(-0.22, Math.min(0.28, vy * 0.025)) + run * (1 - air) * Math.sin(ph * 2) * 0.03); c.translate(0, -0.1);

  const hip = 0.215;
  const pose = (off, front) => stride(a, off, front);
  // los pies quedan en el piso aunque el cuerpo suba y baje
  leg(c, 0.25, hip + bob, ...pose(Math.PI, true), true);
  leg(c, -0.27, hip + bob, ...pose(0.35, false), true);
  c.save(); c.translate(0, bob + breathe); tail(c, a, air, vy < 0 ? 1 : -1); c.restore();
  leg(c, -0.37, hip + bob, ...pose(Math.PI + 0.35, false), false);
  leg(c, 0.14, hip + bob, ...pose(0, true), false);
  c.translate(0, bob);
  torso(c);
  haunch(c);
  c.translate(0, breathe);
  scarfTails(c, a, air, fall);
  scarfBand(c);
  c.translate(0.31, -0.25 + Math.sin(ph * 2 - 0.6) * 0.015 * run);
  c.rotate(run * 0.05 + air * (fall ? 0.08 : -0.06));
  foxHead(c, a, air, fall);
  c.restore();
}
