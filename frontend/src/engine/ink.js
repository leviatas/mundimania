// Herramientas de dibujo que comparten los personajes: formas con contorno, ojos, curvas.
export const LINE = '#4a2416';
export const TAU = Math.PI * 2;
export const mix = (a, b, k) => a + (b - a) * k;

/** Forma rellena con contorno (la mitad de adentro de la línea queda tapada por el relleno). */
export function shape(c, path, fill, width = 0.022, line = LINE) {
  c.beginPath(); path();
  c.strokeStyle = line; c.lineWidth = width * 2; c.lineJoin = 'round'; c.stroke();
  c.fillStyle = fill; c.fill();
}
export function oval(c, x, y, rx, ry, fill, rot = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, rot, 0, TAU); c.fillStyle = fill; c.fill();
}
/** Óvalo con contorno. */
export const blob = (c, x, y, rx, ry, fill, line = LINE, rot = 0, width = 0.022) => shape(c, () => c.ellipse(x, y, rx, ry, rot, 0, TAU), fill, width, line);
export function curve(c, w, col, x0, y0, cx, cy, x1, y1) {
  c.strokeStyle = col; c.lineWidth = w; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(cx, cy, x1, y1); c.stroke();
}
export function poly(c, fill, ...pts) {
  c.beginPath(); pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath();
  c.fillStyle = fill; c.fill();
}
/** Trazo grueso con contorno (brazos, patas, colas). */
export function tube(c, w, col, path, line = LINE, out = 0.024) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  c.beginPath(); path();
  c.strokeStyle = line; c.lineWidth = w + out * 2; c.stroke();
  c.strokeStyle = col; c.lineWidth = w; c.stroke();
}
export function gradient(c, y0, y1, ...stops) {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  return g;
}
export function eye(c, x, y, rx, ry, shut, line = LINE) {
  if (shut) { curve(c, 0.02, line, x - rx, y, x, y + 0.03, x + rx, y); return; }
  oval(c, x, y, rx + 0.012, ry + 0.012, '#fff');
  oval(c, x + 0.008, y + 0.004, rx, ry, '#24120c');
  oval(c, x + rx * 0.4, y - ry * 0.4, rx * 0.42, ry * 0.34, '#fff');
  oval(c, x - rx * 0.25, y + ry * 0.45, rx * 0.2, ry * 0.16, 'rgba(255,255,255,.8)');
}
/** Aclara (f > 1) u oscurece (f < 1) un color #rrggbb. */
export function shade(hex, f) {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.max(0, Math.min(255, Math.round(f > 1 ? v + (255 - v) * (f - 1) : v * f)));
  return `rgb(${ch(n >> 16)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
}
export const blinking = (t) => t % 4.1 < 0.13;
