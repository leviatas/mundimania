// Fondos dibujados por código (sin imágenes externas).
export const W = 480;
export const H = 360;

function rng(seed) {
  let s = seed;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

function grad(ctx, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  stops.forEach(([p, c]) => g.addColorStop(p, c));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

function emoji(ctx, e, x, y, size, alpha = 1) {
  ctx.globalAlpha = alpha;
  ctx.font = `${size}px ${EMOJI_FONT}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(e, x, y);
  ctx.globalAlpha = 1;
}

export const EMOJI_FONT = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji","Twemoji Mozilla",sans-serif';

const PAINTERS = {
  blanco: (c) => { c.fillStyle = '#fff'; c.fillRect(0, 0, W, H); },
  cielo: (c) => {
    grad(c, [[0, '#6ec6ff'], [1, '#d8f1ff']]);
    emoji(c, '☀️', 410, 60, 54);
    emoji(c, '☁️', 90, 70, 60, 0.95);
    emoji(c, '☁️', 260, 110, 44, 0.85);
  },
  pasto: (c) => {
    grad(c, [[0, '#7fd3ff'], [0.7, '#c9efff'], [0.7, '#5cc75c'], [1, '#3a9d3a']]);
    emoji(c, '☁️', 120, 60, 50, 0.9);
    const r = rng(7);
    for (let i = 0; i < 14; i++) emoji(c, r() > 0.5 ? '🌼' : '🌱', r() * W, 270 + r() * 80, 18);
  },
  espacio: (c) => {
    grad(c, [[0, '#05051a'], [1, '#1b1145']]);
    const r = rng(42);
    for (let i = 0; i < 120; i++) {
      c.fillStyle = `rgba(255,255,255,${0.3 + r() * 0.7})`;
      const s = r() * 2 + 0.5;
      c.fillRect(r() * W, r() * H, s, s);
    }
    emoji(c, '🪐', 400, 70, 50);
    emoji(c, '🌍', 70, 300, 40, 0.9);
  },
  mar: (c) => {
    grad(c, [[0, '#2fb6f0'], [1, '#063a7a']]);
    const r = rng(3);
    for (let i = 0; i < 25; i++) {
      c.strokeStyle = 'rgba(255,255,255,0.35)';
      c.beginPath();
      c.arc(r() * W, r() * H, 2 + r() * 5, 0, Math.PI * 2);
      c.stroke();
    }
    emoji(c, '🪸', 60, 330, 44);
    emoji(c, '🌿', 420, 330, 44);
  },
  noche: (c) => {
    grad(c, [[0, '#0b1a3a'], [1, '#2b3f7a']]);
    const r = rng(11);
    for (let i = 0; i < 60; i++) { c.fillStyle = '#fff'; c.fillRect(r() * W, r() * H * 0.7, 1.5, 1.5); }
    emoji(c, '🌙', 400, 60, 50);
  },
  atardecer: (c) => grad(c, [[0, '#ff7e5f'], [0.6, '#feb47b'], [1, '#ffd89b']]),
  desierto: (c) => {
    grad(c, [[0, '#ffd27f'], [0.7, '#ffe7b0'], [0.7, '#e8b25d'], [1, '#c98f3a']]);
    emoji(c, '🌵', 70, 245, 50);
    emoji(c, '🌵', 420, 255, 40);
    emoji(c, '☀️', 400, 60, 50);
  },
  lava: (c) => {
    grad(c, [[0, '#2a0a0a'], [0.75, '#5a1010'], [0.8, '#ff6a00'], [1, '#ffcc00']]);
    emoji(c, '🌋', 90, 230, 70);
  },
  cuadricula: (c) => {
    c.fillStyle = '#fff';
    c.fillRect(0, 0, W, H);
    c.lineWidth = 1;
    for (let x = 0; x <= W; x += 20) {
      c.strokeStyle = x === W / 2 ? '#8aa0ff' : '#e6e9f5';
      c.beginPath(); c.moveTo(x, 0); c.lineTo(x, H); c.stroke();
    }
    for (let y = 0; y <= H; y += 20) {
      c.strokeStyle = y === H / 2 ? '#8aa0ff' : '#e6e9f5';
      c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke();
    }
    c.fillStyle = '#8a92b8';
    c.font = '10px sans-serif';
    c.fillText('x: -240', 4, H / 2 - 4);
    c.fillText('x: 240', W - 40, H / 2 - 4);
    c.fillText('y: 180', W / 2 + 4, 12);
    c.fillText('y: -180', W / 2 + 4, H - 4);
  },
};

const cache = new Map();
/** ¿Es una imagen propia (subida desde el dispositivo)? */
export const isImageBg = (name) => typeof name === 'string' && name.startsWith('data:image/');

/** Imagen propia: se dibuja cubriendo todo el escenario apenas termina de cargar. */
function imageBackground(src) {
  if (cache.has(src)) return cache.get(src);
  const cv = document.createElement('canvas');
  cv.width = W * 2;
  cv.height = H * 2;
  const c = cv.getContext('2d');
  c.fillStyle = '#b8c4e8';
  c.fillRect(0, 0, cv.width, cv.height);
  const img = new Image();
  img.onload = () => {
    const k = Math.max(cv.width / img.width, cv.height / img.height);
    const w = img.width * k, h = img.height * k;
    c.drawImage(img, (cv.width - w) / 2, (cv.height - h) / 2, w, h);
  };
  img.src = src;
  // pocas imágenes guardadas a la vez (cada una ocupa memoria)
  for (const k of cache.keys()) { if (cache.size < 12) break; if (isImageBg(k)) cache.delete(k); }
  cache.set(src, cv);
  return cv;
}

export function getBackground(name) {
  if (isImageBg(name)) return imageBackground(name);
  const key = PAINTERS[name] ? name : 'cielo';
  if (cache.has(key)) return cache.get(key);
  const cv = document.createElement('canvas');
  cv.width = W * 2;
  cv.height = H * 2;
  const c = cv.getContext('2d');
  c.scale(2, 2);
  PAINTERS[key](c);
  cache.set(key, cv);
  return cv;
}
