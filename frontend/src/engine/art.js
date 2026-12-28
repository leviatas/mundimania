// Dibujos hechos con Canvas para las piezas de los juegos (pisos, paredes, lava, monedas…).
// Un disfraz que empieza con "#" (por ejemplo "#piso") se dibuja acá en vez de ser un emoji.
// Todas las medidas están en "fs" (el tamaño del objeto): el centro es (0, 0) y y crece hacia abajo.

const TAU = Math.PI * 2;
/**
 * Todas las animaciones de los dibujos se repiten cada PERIOD segundos (sus velocidades son múltiplos
 * de 2π/PERIOD). Así se pueden guardar ya dibujadas como una tira de cuadros (ver drawArtCached).
 */
export const PERIOD = (4 * Math.PI) / 3;

function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}
function lin(c, x0, y0, x1, y1, stops) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
  return g;
}
function rad(c, x, y, r0, r1, stops) {
  const g = c.createRadialGradient(x, y, r0, x, y, r1);
  stops.forEach((col, i) => g.addColorStop(i / (stops.length - 1), col));
  return g;
}
/** Números "al azar" pero siempre iguales (para que las piedritas no bailen). */
const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/** Sombra suave en el piso debajo de la pieza. */
function groundShadow(c, w, y) {
  c.save();
  c.fillStyle = rad(c, 0, 0, 0, 1, ['rgba(0,0,0,.28)', 'rgba(0,0,0,0)']);
  c.translate(0, y);
  c.scale(w / 2, w / 10);
  c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
  c.restore();
}
function shine(c, x, y, w, h, a = 0.35) {
  c.fillStyle = `rgba(255,255,255,${a})`;
  rr(c, x, y, w, h, h / 2); c.fill();
}

// ---------- plataformas ----------
function grassPlatform(c, f, W, H, seed = 1) {
  const x = -W / 2, y = -H / 2, cap = Math.min(H * 0.42, f * 0.32);
  // tierra
  rr(c, x + f * 0.04, y + cap * 0.5, W - f * 0.08, H - cap * 0.5, f * 0.16);
  c.fillStyle = lin(c, 0, y, 0, y + H, ['#b5733f', '#8a522b', '#5e3519']);
  c.fill();
  c.lineWidth = f * 0.035; c.strokeStyle = 'rgba(60,30,10,.55)'; c.stroke();
  // piedritas
  const n = Math.max(3, Math.round(W / (f * 0.35)));
  for (let i = 0; i < n; i++) {
    const px = x + f * 0.2 + hash(i + seed) * (W - f * 0.4);
    const py = y + cap + f * 0.08 + hash(i * 3.1 + seed) * Math.max(1, H - cap - f * 0.2);
    const r = f * (0.03 + hash(i * 7.7) * 0.04);
    c.fillStyle = i % 3 ? 'rgba(70,38,16,.55)' : 'rgba(230,190,140,.45)';
    c.beginPath(); c.ellipse(px, py, r * 1.4, r, 0, 0, TAU); c.fill();
  }
  // pasto con goteo
  c.beginPath();
  c.moveTo(x, y + cap * 0.35);
  c.quadraticCurveTo(x, y, x + f * 0.18, y);
  c.lineTo(x + W - f * 0.18, y);
  c.quadraticCurveTo(x + W, y, x + W, y + cap * 0.35);
  c.lineTo(x + W, y + cap * 0.75);
  const drips = Math.max(3, Math.round(W / (f * 0.28)));
  for (let i = drips; i >= 0; i--) {
    const px = x + (W * i) / drips;
    const d = cap * (0.75 + 0.45 * hash(i + seed * 5));
    c.quadraticCurveTo(px + W / drips / 2, y + d + cap * 0.25, px, y + cap * 0.75);
  }
  c.closePath();
  c.fillStyle = lin(c, 0, y, 0, y + cap * 1.3, ['#8ef05a', '#56c435', '#2f9a26']);
  c.fill();
  c.lineWidth = f * 0.03; c.strokeStyle = 'rgba(20,90,20,.6)'; c.stroke();
  shine(c, x + f * 0.16, y + cap * 0.14, W - f * 0.32, cap * 0.2, 0.45);
  // hojitas de pasto arriba
  c.fillStyle = '#4cb82f';
  const blades = Math.round(W / (f * 0.45));
  for (let i = 0; i < blades; i++) {
    const bx = x + f * 0.25 + (i + hash(i + seed)) * ((W - f * 0.5) / Math.max(1, blades));
    c.beginPath(); c.moveTo(bx - f * 0.04, y + 1); c.quadraticCurveTo(bx, y - f * 0.16, bx + f * 0.05, y - f * 0.12);
    c.quadraticCurveTo(bx + f * 0.02, y - f * 0.04, bx + f * 0.04, y + 1); c.fill();
  }
}

function stonePlatform(c, f, W, H) {
  const x = -W / 2, y = -H / 2;
  rr(c, x, y, W, H, f * 0.12);
  c.fillStyle = lin(c, 0, y, 0, y + H, ['#c9cfdb', '#9aa3b5', '#6f788c']);
  c.fill();
  c.save(); c.clip();
  // bloques
  const bw = f * 0.62;
  c.strokeStyle = 'rgba(60,66,84,.45)'; c.lineWidth = f * 0.03;
  for (let row = 0; row < 2; row++) {
    const ry = y + (H / 2) * row;
    c.beginPath(); c.moveTo(x, ry); c.lineTo(x + W, ry); c.stroke();
    for (let bx = x + (row ? bw / 2 : 0); bx < x + W; bx += bw) {
      c.beginPath(); c.moveTo(bx, ry); c.lineTo(bx, ry + H / 2); c.stroke();
      c.fillStyle = 'rgba(255,255,255,.18)';
      c.fillRect(bx + f * 0.03, ry + f * 0.03, bw - f * 0.06, f * 0.05);
    }
  }
  // musgo
  c.fillStyle = 'rgba(90,170,70,.75)';
  for (let i = 0; i < W / (f * 0.5); i++) {
    const mx = x + hash(i * 2.3) * W;
    c.beginPath(); c.ellipse(mx, y + f * 0.02, f * (0.1 + hash(i) * 0.12), f * 0.07, 0, 0, Math.PI); c.fill();
  }
  c.restore();
  rr(c, x, y, W, H, f * 0.12);
  c.lineWidth = f * 0.04; c.strokeStyle = '#555d70'; c.stroke();
}

function icePlatform(c, f, W, H) {
  const x = -W / 2, y = -H / 2;
  rr(c, x, y, W, H, f * 0.14);
  c.fillStyle = lin(c, 0, y, 0, y + H, ['#f2fcff', '#a9e4ff', '#5ab8ee']);
  c.fill();
  c.save(); c.clip();
  // brillos en diagonal
  c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineCap = 'round';
  for (let i = 0; i < W / (f * 0.55); i++) {
    const sx = x + f * 0.2 + i * f * 0.55 + hash(i * 3.1) * f * 0.2;
    c.lineWidth = f * (0.04 + hash(i) * 0.04);
    c.beginPath(); c.moveTo(sx, y + H * 0.75); c.lineTo(sx + H * 0.35, y + H * 0.25); c.stroke();
  }
  // nieve arriba
  c.fillStyle = '#ffffff';
  c.fillRect(x, y, W, f * 0.07);
  c.restore();
  rr(c, x, y, W, H, f * 0.14);
  c.lineWidth = f * 0.04; c.strokeStyle = '#3d8fc9'; c.stroke();
}

function woodPlatform(c, f, W, H) {
  const x = -W / 2, y = -H / 2;
  const planks = Math.max(2, Math.round(W / (f * 0.5)));
  const pw = W / planks;
  for (let i = 0; i < planks; i++) {
    const px = x + i * pw, dy = (hash(i) - 0.5) * f * 0.04;
    rr(c, px + f * 0.015, y + dy, pw - f * 0.03, H, f * 0.06);
    c.fillStyle = lin(c, 0, y, 0, y + H, i % 2 ? ['#e0a463', '#b9763b', '#8c5426'] : ['#e8b070', '#c3803f', '#94592a']);
    c.fill();
    c.lineWidth = f * 0.025; c.strokeStyle = '#6b3d1a'; c.stroke();
    // vetas y clavos
    c.strokeStyle = 'rgba(110,60,25,.45)'; c.lineWidth = f * 0.015;
    c.beginPath(); c.moveTo(px + pw * 0.3, y + H * 0.3); c.quadraticCurveTo(px + pw * 0.5, y + H * 0.45, px + pw * 0.4, y + H * 0.75); c.stroke();
    c.fillStyle = '#4d4d57';
    c.beginPath(); c.arc(px + pw / 2, y + H * 0.22, f * 0.03, 0, TAU); c.fill();
  }
  shine(c, x + f * 0.05, y + f * 0.04, W - f * 0.1, f * 0.05, 0.4);
}

function cloudPlatform(c, f, W, H, t) {
  const bob = Math.sin(t * 1.5) * f * 0.03;
  c.translate(0, bob);
  const puffs = Math.max(3, Math.round(W / (f * 0.55)));
  const draw = (fill, grow) => {
    c.fillStyle = fill;
    c.beginPath();
    for (let i = 0; i < puffs; i++) {
      const px = -W / 2 + W * ((i + 0.5) / puffs);
      const r = H * (0.32 + 0.22 * Math.sin((Math.PI * (i + 0.5)) / puffs) + hash(i) * 0.08) + grow;
      const cy = H * 0.12 - r * 0.35;
      c.moveTo(px + r, cy); c.arc(px, cy, r, 0, TAU);
    }
    c.roundRect(-W / 2 - grow, -H * 0.05 - grow, W + grow * 2, H * 0.55 + grow * 2, H * 0.28);
    c.fill();
  };
  draw('#a9bbe3', f * 0.035);
  draw(lin(c, 0, -H / 2, 0, H / 2, ['#ffffff', '#f4f7ff', '#d6e1f8']), 0);
  c.fillStyle = 'rgba(255,255,255,.95)';
  c.beginPath(); c.ellipse(-W * 0.18, -H * 0.22, W * 0.1, H * 0.09, -0.3, 0, TAU); c.fill();
}

// ---------- bloques ----------
function brickBlock(c, f, W, H) {
  const x = -W / 2, y = -H / 2;
  rr(c, x, y, W, H, f * 0.06);
  c.fillStyle = '#cfc2b0'; c.fill();
  c.save(); c.clip();
  const rows = Math.max(1, Math.round(H / (f * 0.25))), bh = H / rows;
  const cols = Math.max(1, Math.round(W / (f * 0.5))), bw = W / cols;
  for (let r = 0; r < rows; r++) {
    for (let k = -1; k <= cols; k++) {
      const bx = x + k * bw + (r % 2 ? bw / 2 : 0), by = y + r * bh;
      rr(c, bx + f * 0.025, by + f * 0.025, bw - f * 0.05, bh - f * 0.05, f * 0.03);
      c.fillStyle = lin(c, 0, by, 0, by + bh, ['#e2724f', '#c4512f', '#9e3b20']);
      c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)';
      c.fillRect(bx + f * 0.05, by + f * 0.04, bw - f * 0.1, f * 0.035);
    }
  }
  c.restore();
  rr(c, x, y, W, H, f * 0.06);
  c.lineWidth = f * 0.04; c.strokeStyle = '#7a2d17'; c.stroke();
}

function mazeWall(c, f, W, H, t) {
  const x = -W / 2, y = -H / 2;
  c.save();
  c.shadowColor = 'rgba(80,140,255,.8)'; c.shadowBlur = f * 0.18;
  rr(c, x, y, W, H, f * 0.14);
  c.fillStyle = lin(c, x, y, x + W, y + H, ['#4f7dff', '#2f4fd6', '#1d2f8f']);
  c.fill();
  c.restore();
  rr(c, x + f * 0.08, y + f * 0.08, W - f * 0.16, H - f * 0.16, f * 0.1);
  c.lineWidth = f * 0.04; c.strokeStyle = `rgba(160,200,255,${0.55 + 0.25 * Math.sin(t * 3)})`; c.stroke();
  shine(c, x + f * 0.12, y + f * 0.1, W - f * 0.24, f * 0.08, 0.35);
}

function crate(c, f, W, H) {
  const x = -W / 2, y = -H / 2, b = f * 0.13;
  rr(c, x, y, W, H, f * 0.06);
  c.fillStyle = lin(c, 0, y, 0, y + H, ['#e2a85c', '#c3833b', '#9b6024']); c.fill();
  c.lineWidth = f * 0.04; c.strokeStyle = '#5d3612'; c.stroke();
  // cruz
  c.save();
  rr(c, x + b, y + b, W - b * 2, H - b * 2, f * 0.03); c.clip();
  c.strokeStyle = '#a3682c'; c.lineWidth = b;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x + W, y + H); c.stroke();
  c.strokeStyle = 'rgba(80,45,15,.35)'; c.lineWidth = f * 0.02;
  for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(x, y + (H * i) / 4); c.lineTo(x + W, y + (H * i) / 4); c.stroke(); }
  c.restore();
  rr(c, x + b, y + b, W - b * 2, H - b * 2, f * 0.03);
  c.lineWidth = f * 0.035; c.strokeStyle = '#6b4015'; c.stroke();
  shine(c, x + f * 0.06, y + f * 0.04, W - f * 0.12, f * 0.04, 0.4);
  c.fillStyle = '#4a4a55';
  for (const [px, py] of [[x + b / 2, y + b / 2], [x + W - b / 2, y + b / 2], [x + b / 2, y + H - b / 2], [x + W - b / 2, y + H - b / 2]]) {
    c.beginPath(); c.arc(px, py, f * 0.03, 0, TAU); c.fill();
  }
}

// ---------- peligros ----------
function liquid(c, f, W, H, t, cols, glow) {
  const x = -W / 2, y = -H / 2;
  c.save();
  if (glow) { c.shadowColor = glow; c.shadowBlur = f * 0.35; }
  c.beginPath();
  c.moveTo(x, y + H * 0.25);
  const n = 24;
  for (let i = 0; i <= n; i++) {
    const px = x + (W * i) / n;
    c.lineTo(px, y + H * 0.22 + Math.sin(t * 3 + i * 0.9) * f * 0.05);
  }
  c.lineTo(x + W, y + H - f * 0.1);
  c.quadraticCurveTo(x + W, y + H, x + W - f * 0.1, y + H);
  c.lineTo(x + f * 0.1, y + H);
  c.quadraticCurveTo(x, y + H, x, y + H - f * 0.1);
  c.closePath();
  c.fillStyle = lin(c, 0, y, 0, y + H, cols);
  c.fill();
  c.restore();
  // burbujas
  for (let i = 0; i < Math.round(W / (f * 0.5)); i++) {
    const ph = (t * ((2 + Math.floor(hash(i) * 2)) / PERIOD) + hash(i * 9)) % 1;
    const bx = x + f * 0.15 + hash(i * 4.4) * (W - f * 0.3);
    const by = y + H - ph * H * 0.8;
    c.fillStyle = `rgba(255,255,255,${0.45 * (1 - ph)})`;
    c.beginPath(); c.arc(bx, by, f * (0.03 + 0.04 * ph), 0, TAU); c.fill();
  }
  shine(c, x + f * 0.1, y + H * 0.3, W - f * 0.2, f * 0.05, 0.3);
}

function spikes(c, f, W, H) {
  const x = -W / 2, y = -H / 2, n = Math.max(2, Math.round(W / (f * 0.35)));
  const sw = W / n, base = H * 0.25;
  for (let i = 0; i < n; i++) {
    const sx = x + i * sw;
    c.beginPath(); c.moveTo(sx + f * 0.01, y + H - base); c.lineTo(sx + sw / 2, y); c.lineTo(sx + sw - f * 0.01, y + H - base); c.closePath();
    c.fillStyle = lin(c, sx, 0, sx + sw, 0, ['#f4f6fb', '#aeb6c6', '#6c7486']);
    c.fill();
    c.lineWidth = f * 0.025; c.strokeStyle = '#4b5263'; c.stroke();
  }
  rr(c, x, y + H - base, W, base, f * 0.05);
  c.fillStyle = lin(c, 0, y + H - base, 0, y + H, ['#7d8598', '#4b5263']); c.fill();
}

function trampoline(c, f, W, H, t) {
  const x = -W / 2, y = -H / 2, squish = Math.max(0, Math.sin(t * 6)) * f * 0.03;
  // patas
  c.strokeStyle = '#3d4352'; c.lineWidth = f * 0.07; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x + W * 0.15, y + H * 0.35); c.lineTo(x + W * 0.08, y + H); c.moveTo(x + W * 0.85, y + H * 0.35); c.lineTo(x + W * 0.92, y + H); c.stroke();
  // resorte
  c.strokeStyle = '#c9ced8'; c.lineWidth = f * 0.04;
  c.beginPath();
  for (let i = 0; i <= 8; i++) {
    const px = x + W * 0.3 + (W * 0.4 * i) / 8, py = y + H * 0.42 + (i % 2 ? H * 0.35 : 0);
    if (i) c.lineTo(px, py); else c.moveTo(px, py);
  }
  c.stroke();
  // lona
  rr(c, x, y + squish, W, H * 0.36, H * 0.18);
  c.fillStyle = lin(c, 0, y, 0, y + H * 0.36, ['#ff7a7a', '#e23d4f', '#a8213a']); c.fill();
  c.lineWidth = f * 0.03; c.strokeStyle = '#7a1428'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 1; i < 5; i++) c.fillRect(x + (W * i) / 5 - f * 0.03, y + squish + f * 0.04, f * 0.06, H * 0.36 - f * 0.08);
  shine(c, x + f * 0.1, y + squish + f * 0.03, W - f * 0.2, f * 0.05, 0.45);
}

// ---------- cosas para juntar ----------
function coin(c, f, W, H, t) {
  const r = W / 2, k = Math.cos(t * 3);
  c.save();
  c.scale(Math.max(0.12, Math.abs(k)), 1);
  c.beginPath(); c.arc(0, 0, r, 0, TAU);
  c.fillStyle = lin(c, -r, -r, r, r, ['#fff3a3', '#ffcf33', '#e09a00']); c.fill();
  c.lineWidth = f * 0.04; c.strokeStyle = '#a86a00'; c.stroke();
  c.beginPath(); c.arc(0, 0, r * 0.72, 0, TAU);
  c.strokeStyle = 'rgba(168,106,0,.6)'; c.lineWidth = f * 0.03; c.stroke();
  // estrella grabada
  c.fillStyle = k > 0 ? '#ffe066' : '#f2b600';
  c.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.22 : r * 0.5;
    c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
  }
  c.closePath(); c.fill(); c.strokeStyle = 'rgba(168,106,0,.7)'; c.lineWidth = f * 0.015; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.6)';
  c.beginPath(); c.ellipse(-r * 0.35, -r * 0.4, r * 0.18, r * 0.1, -0.7, 0, TAU); c.fill();
  c.restore();
  sparkle(c, f, r * 0.7, -r * 0.7, t, 0.12);
}

function sparkle(c, f, x, y, t, size = 0.1) {
  const s = (0.5 + 0.5 * Math.sin(t * 6)) * f * size;
  if (s < 0.5) return;
  c.fillStyle = 'rgba(255,255,255,.95)';
  c.beginPath();
  c.moveTo(x, y - s * 2); c.quadraticCurveTo(x, y, x + s * 2, y); c.quadraticCurveTo(x, y, x, y + s * 2);
  c.quadraticCurveTo(x, y, x - s * 2, y); c.quadraticCurveTo(x, y, x, y - s * 2); c.fill();
}

function gem(c, f, W, H, t, cols = ['#a8f4ff', '#38c7f2', '#1677c9']) {
  const w = W / 2, h = H / 2, top = -h, mid = -h * 0.35;
  const pts = [[-w * 0.55, top], [w * 0.55, top], [w, mid], [0, h], [-w, mid]];
  c.beginPath(); pts.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath();
  c.fillStyle = lin(c, -w, top, w, h, cols); c.fill();
  c.lineWidth = f * 0.03; c.strokeStyle = 'rgba(10,60,120,.7)'; c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = f * 0.02;
  c.beginPath(); c.moveTo(-w, mid); c.lineTo(w, mid);
  c.moveTo(-w * 0.55, top); c.lineTo(-w * 0.25, mid); c.lineTo(0, h);
  c.moveTo(w * 0.55, top); c.lineTo(w * 0.25, mid); c.lineTo(0, h);
  c.moveTo(-w * 0.25, mid); c.lineTo(0, top); c.lineTo(w * 0.25, mid); c.stroke();
  c.fillStyle = 'rgba(255,255,255,.55)';
  c.beginPath(); c.moveTo(-w * 0.5, top + f * 0.02); c.lineTo(-w * 0.1, top + f * 0.02); c.lineTo(-w * 0.35, mid); c.closePath(); c.fill();
  sparkle(c, f, w * 0.6, top, t, 0.1);
}

function heart(c, f, W, H, t) {
  const k = 1 + 0.06 * Math.sin(t * 6);
  c.scale(k, k);
  const w = W / 2, h = H / 2;
  c.beginPath();
  c.moveTo(0, h);
  c.bezierCurveTo(-w * 1.25, h * 0.1, -w * 0.9, -h * 1.15, 0, -h * 0.45);
  c.bezierCurveTo(w * 0.9, -h * 1.15, w * 1.25, h * 0.1, 0, h);
  c.fillStyle = lin(c, -w, -h, w, h, ['#ff9bb1', '#ff3d6e', '#c4123f']); c.fill();
  c.lineWidth = f * 0.035; c.strokeStyle = '#8f0d2f'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.7)';
  c.beginPath(); c.ellipse(-w * 0.45, -h * 0.35, w * 0.2, h * 0.13, -0.6, 0, TAU); c.fill();
}

// ---------- metas y cosas especiales ----------
function flag(c, f, W, H, t) {
  const x = -W / 2, y = -H / 2;
  // base y mástil
  rr(c, x + W * 0.1, y + H - f * 0.12, W * 0.45, f * 0.12, f * 0.04);
  c.fillStyle = lin(c, 0, y + H - f * 0.12, 0, y + H, ['#9aa3b5', '#5b6376']); c.fill();
  const px = x + W * 0.3;
  rr(c, px - f * 0.035, y + f * 0.08, f * 0.07, H - f * 0.16, f * 0.03);
  c.fillStyle = lin(c, px - f * 0.04, 0, px + f * 0.04, 0, ['#f1f3f8', '#a3abbd']); c.fill();
  c.beginPath(); c.arc(px, y + f * 0.08, f * 0.07, 0, TAU);
  c.fillStyle = rad(c, px - f * 0.02, y + f * 0.06, 0, f * 0.08, ['#fff6b0', '#ffc61a', '#d38c00']); c.fill();
  // bandera a cuadros que flamea
  const fw = W * 0.62, fh = H * 0.36, fx = px + f * 0.03, fy = y + f * 0.14, cols = 5, rows = 3;
  for (let i = 0; i < cols; i++) {
    for (let j = 0; j < rows; j++) {
      const wave = (u) => Math.sin(t * 6 - (u / cols) * 4) * f * 0.06 * (u / cols);
      const x0 = fx + (fw * i) / cols, x1 = fx + (fw * (i + 1)) / cols;
      const y0 = fy + (fh * j) / rows, y1 = fy + (fh * (j + 1)) / rows;
      c.beginPath();
      c.moveTo(x0, y0 + wave(i)); c.lineTo(x1, y0 + wave(i + 1)); c.lineTo(x1, y1 + wave(i + 1)); c.lineTo(x0, y1 + wave(i));
      c.closePath();
      c.fillStyle = (i + j) % 2 ? '#22252e' : '#ffffff'; c.fill();
    }
  }
  c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = f * 0.02;
  c.strokeRect(fx, fy, fw, fh);
}

function chest(c, f, W, H, t) {
  const x = -W / 2, y = -H / 2, lid = H * 0.42;
  // cuerpo
  rr(c, x, y + lid, W, H - lid, f * 0.06);
  c.fillStyle = lin(c, 0, y + lid, 0, y + H, ['#b8733a', '#8f5222', '#653614']); c.fill();
  c.lineWidth = f * 0.035; c.strokeStyle = '#43220b'; c.stroke();
  // tapa curva
  c.beginPath();
  c.moveTo(x, y + lid); c.lineTo(x, y + lid * 0.45);
  c.quadraticCurveTo(0, y - lid * 0.35, x + W, y + lid * 0.45); c.lineTo(x + W, y + lid); c.closePath();
  c.fillStyle = lin(c, 0, y, 0, y + lid, ['#cf8a4a', '#a3622c']); c.fill(); c.stroke();
  // bandas doradas
  c.fillStyle = lin(c, 0, y, 0, y + H, ['#ffe680', '#f2b600', '#b07a00']);
  for (const bx of [x + W * 0.16, x + W * 0.76]) {
    c.fillRect(bx, y + lid * 0.12, W * 0.08, H - lid * 0.12);
  }
  c.fillRect(x, y + lid - f * 0.03, W, f * 0.07);
  // cerradura
  rr(c, -f * 0.1, y + lid - f * 0.06, f * 0.2, f * 0.22, f * 0.04);
  c.fill(); c.lineWidth = f * 0.02; c.strokeStyle = '#7a5300'; c.stroke();
  c.fillStyle = '#3a2a00'; c.beginPath(); c.arc(0, y + lid + f * 0.04, f * 0.03, 0, TAU); c.fill();
  sparkle(c, f, W * 0.38, y + lid * 0.2, t, 0.09);
}

function portal(c, f, W, H, t) {
  const rx = W / 2, ry = H / 2;
  c.save();
  c.shadowColor = '#b46bff'; c.shadowBlur = f * 0.4;
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU);
  c.fillStyle = rad(c, 0, 0, 0, Math.max(rx, ry), ['#ffffff', '#d7a8ff', '#7b2cf0', '#2a0a6b']); c.fill();
  c.restore();
  c.save();
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU); c.clip();
  c.scale(rx / ry, 1);
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = `rgba(255,255,255,${0.55 - i * 0.15})`; c.lineWidth = f * 0.06;
    c.beginPath();
    for (let a = 0; a < TAU * 1.5; a += 0.15) {
      const r = (a / (TAU * 1.5)) * ry, ang = a + t * 3 + (i * TAU) / 3;
      const px = Math.cos(ang) * r, py = Math.sin(ang) * r;
      if (a) c.lineTo(px, py); else c.moveTo(px, py);
    }
    c.stroke();
  }
  c.restore();
  c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, TAU);
  c.lineWidth = f * 0.06; c.strokeStyle = '#e8ccff'; c.stroke();
}

function bullseye(c, f, W, H, t) {
  const r = W / 2;
  const cols = ['#ff4d5e', '#ffffff', '#ff4d5e', '#ffffff', '#ff4d5e'];
  cols.forEach((col, i) => {
    c.beginPath(); c.arc(0, 0, r * (1 - i * 0.2), 0, TAU);
    c.fillStyle = col; c.fill();
  });
  c.beginPath(); c.arc(0, 0, r, 0, TAU); c.lineWidth = f * 0.04; c.strokeStyle = '#a3162a'; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.4)';
  c.beginPath(); c.ellipse(-r * 0.4, -r * 0.45, r * 0.25, r * 0.12, -0.6, 0, TAU); c.fill();
  sparkle(c, f, r * 0.7, -r * 0.7, t, 0.08);
}

function bomb(c, f, W, H, t) {
  const r = W * 0.42;
  c.beginPath(); c.arc(0, f * 0.06, r, 0, TAU);
  c.fillStyle = rad(c, -r * 0.35, -r * 0.25 + f * 0.06, r * 0.05, r * 1.1, ['#8d93a8', '#3a3f52', '#14161f']); c.fill();
  rr(c, -f * 0.11, -r - f * 0.04 + f * 0.06, f * 0.22, f * 0.16, f * 0.04);
  c.fillStyle = '#5c6275'; c.fill();
  c.strokeStyle = '#c9a26a'; c.lineWidth = f * 0.04; c.lineCap = 'round';
  c.beginPath(); c.moveTo(0, -r - f * 0.02); c.quadraticCurveTo(f * 0.15, -r - f * 0.2, f * 0.22, -r - f * 0.12); c.stroke();
  const fl = 0.7 + 0.3 * Math.sin(t * 21);
  c.fillStyle = rad(c, f * 0.24, -r - f * 0.14, 0, f * 0.12 * fl, ['#ffffff', '#ffe066', '#ff7a1a', 'rgba(255,80,0,0)']);
  c.beginPath(); c.arc(f * 0.24, -r - f * 0.14, f * 0.13 * fl, 0, TAU); c.fill();
  c.fillStyle = 'rgba(255,255,255,.35)';
  c.beginPath(); c.ellipse(-r * 0.4, -r * 0.3 + f * 0.06, r * 0.22, r * 0.12, -0.7, 0, TAU); c.fill();
}

function tree(c, f, W, H, t) {
  const x = -W / 2, y = -H / 2, sway = Math.sin(t * 1.5) * f * 0.03;
  rr(c, -f * 0.12, y + H * 0.5, f * 0.24, H * 0.5, f * 0.06);
  c.fillStyle = lin(c, -f * 0.12, 0, f * 0.12, 0, ['#8a5a2b', '#6b421d', '#4f2f12']); c.fill();
  const blobs = [[0, -0.2, 0.42], [-0.28, 0.02, 0.3], [0.28, 0.02, 0.3], [0, 0.1, 0.32]];
  c.fillStyle = '#2e8b2a';
  for (const [bx, by, br] of blobs) { c.beginPath(); c.arc(bx * W + sway, by * H + y + H * 0.35, br * W + f * 0.03, 0, TAU); c.fill(); }
  for (const [bx, by, br] of blobs) {
    c.beginPath(); c.arc(bx * W + sway, by * H + y + H * 0.35, br * W, 0, TAU);
    c.fillStyle = rad(c, bx * W - br * W * 0.3 + sway, by * H + y + H * 0.3 - br * W * 0.3, 0, br * W * 1.2, ['#9be86a', '#4cbf3a', '#2b8a28']);
    c.fill();
  }
  c.fillStyle = '#ff5a5a';
  for (const [ax, ay] of [[-0.2, 0.05], [0.18, -0.1], [0.05, 0.18]]) { c.beginPath(); c.arc(ax * W + sway, ay * H + y + H * 0.35, f * 0.05, 0, TAU); c.fill(); }
}

// ---------- catálogo ----------
// w, h: ancho y alto en "fs"; flat: se apoya en el piso (sombra abajo); draw(c, f, W, H, t)
export const ART = {
  piso: { name: 'Piso de pasto', w: 2.6, h: 0.8, draw: (c, f, W, H) => grassPlatform(c, f, W, H, 1) },
  suelo: { name: 'Suelo largo', w: 8.6, h: 1, draw: (c, f, W, H) => grassPlatform(c, f, W, H, 7) },
  piedra: { name: 'Piso de piedra', w: 2.6, h: 0.7, draw: stonePlatform },
  hielo: { name: 'Piso de hielo', w: 2.6, h: 0.55, draw: icePlatform },
  madera: { name: 'Puente de madera', w: 2.6, h: 0.42, draw: woodPlatform },
  nube: { name: 'Nube', w: 2.3, h: 0.7, draw: cloudPlatform },
  ladrillo: { name: 'Ladrillos', w: 1, h: 1, draw: brickBlock },
  pared: { name: 'Pared de laberinto', w: 1, h: 1, draw: mazeWall },
  caja: { name: 'Caja', w: 1, h: 1, draw: crate },
  lava: { name: 'Lava', w: 2.6, h: 0.6, draw: (c, f, W, H, t) => liquid(c, f, W, H, t, ['#fff176', '#ff9f1a', '#ff4d1a', '#b3200b'], 'rgba(255,120,0,.9)') },
  agua: { name: 'Agua', w: 2.6, h: 0.6, draw: (c, f, W, H, t) => liquid(c, f, W, H, t, ['#bff3ff', '#4cc3ff', '#1f7be0', '#14479e'], null) },
  pinchos: { name: 'Pinchos', w: 1.4, h: 0.55, draw: spikes },
  trampolin: { name: 'Trampolín', w: 1.3, h: 0.6, draw: trampoline },
  moneda: { name: 'Moneda', w: 0.7, h: 0.7, draw: coin },
  gema: { name: 'Gema', w: 0.65, h: 0.65, draw: gem },
  rubi: { name: 'Rubí', w: 0.65, h: 0.65, draw: (c, f, W, H, t) => gem(c, f, W, H, t, ['#ffc2d6', '#ff3d7f', '#a8124a']) },
  corazon: { name: 'Corazón', w: 0.7, h: 0.65, draw: heart },
  bandera: { name: 'Meta', w: 1, h: 1.4, draw: flag },
  cofre: { name: 'Cofre', w: 1, h: 0.8, draw: chest },
  portal: { name: 'Portal', w: 0.9, h: 1.3, draw: portal },
  diana: { name: 'Blanco', w: 0.9, h: 0.9, draw: bullseye },
  bomba: { name: 'Bomba', w: 0.85, h: 0.85, draw: bomb },
  arbol: { name: 'Árbol', w: 1.4, h: 1.8, draw: tree },
};

const FLAT = new Set(['piso', 'suelo', 'piedra', 'hielo', 'madera', 'ladrillo', 'pared', 'caja', 'lava', 'agua', 'pinchos', 'trampolin', 'bandera', 'cofre', 'arbol']);

/**
 * Casi todo se puede estirar en el escenario, a lo largo y a lo alto ('wh'), salvo las monedas y los
 * diamantes (las cosas para juntar, que tienen que verse siempre iguales).
 * El objeto guarda cuánto está estirado en sw (largo) y sh (alto): 1 = como viene.
 */
const NO_STRETCH = new Set(['moneda', 'gema', 'rubi']);
/** Emojis que no se estiran (monedas y diamantes); los demás se agrandan a lo largo y a lo alto. */
const NO_STRETCH_EMOJI = new Set(['🪙', '💎', '💰']);
export const stretchOf = (costume) => {
  if (typeof costume !== 'string' || !costume) return '';
  if (costume[0] === '#') { const k = costume.slice(1); return ART[k] && !NO_STRETCH.has(k) ? 'wh' : ''; }
  return NO_STRETCH_EMOJI.has(costume.replace(/\uFE0F/g, '')) ? '' : 'wh';
};
export const STRETCH_LIMITS = { w: [0.3, 12], h: [0.4, 8] };

/** Devuelve la pieza si el disfraz es un dibujo ("#piso"), o null si es un emoji. */
export function artOf(costume) {
  if (typeof costume !== 'string' || costume[0] !== '#') return null;
  return ART[costume.slice(1)] || null;
}
export const isArt = (costume) => !!artOf(costume);
export const ART_KEYS = Object.keys(ART).map((k) => '#' + k);

/** Dibuja la pieza centrada en (0, 0) del contexto. f = tamaño del objeto en píxeles. */
export function drawArt(c, costume, f, t = performance.now() / 1000, maxW = Infinity, sw = 1, sh = 1) {
  const a = artOf(costume);
  if (!a) return false;
  const st = stretchOf(costume);
  if (!st.includes('w')) sw = 1;
  if (!st.includes('h')) sh = 1;
  const W = Math.min(a.w * sw, maxW) * f, H = a.h * sh * f;
  c.save();
  if (FLAT.has(costume.slice(1))) groundShadow(c, W * 1.05, H / 2 + f * 0.04);
  c.lineJoin = 'round';
  a.draw(c, f, W, H, t);
  c.restore();
  return true;
}

// ---------- dibujos guardados como imagen ----------
// Dibujar una pieza (degradés, curvas, sombras) cuesta mucho más que pegar una imagen: con 100 pisos y
// monedas el juego iba a la mitad de velocidad. Por eso cada pieza se dibuja una sola vez en un canvas
// aparte y después se pega con drawImage. Las animadas guardan una tira de cuadros de un PERIOD.
const ANIMATED = new Set(['nube', 'pared', 'lava', 'agua', 'trampolin', 'moneda', 'gema', 'rubi', 'corazon', 'bandera', 'cofre', 'portal', 'diana', 'bomba', 'arbol']);
const CACHE_BUDGET = 96e6; // bytes de imágenes guardadas, en total
const ENTRY_BUDGET = 8e6; // bytes de cuadros por pieza animada
const cache = new Map(); // clave → { cv, bytes } (en orden de uso: la primera es la más vieja)
let cacheBytes = 0;

export function bitmapCached(key, w, h, paint) {
  let e = cache.get(key);
  if (e) { cache.delete(key); cache.set(key, e); return e.cv; }
  const cv = document.createElement('canvas');
  cv.width = Math.max(1, w); cv.height = Math.max(1, h);
  paint(cv.getContext('2d'));
  e = { cv, bytes: cv.width * cv.height * 4 };
  cache.set(key, e);
  cacheBytes += e.bytes;
  for (const [k, old] of cache) {
    if (cacheBytes <= CACHE_BUDGET) break;
    cache.delete(k); cacheBytes -= old.bytes;
  }
  return cv;
}

/** Cuánto agranda el contexto (pantallas con más píxeles, zoom), redondeado para reusar las imágenes. */
export function scaleOf(c) {
  const m = c.getTransform();
  return Math.max(0.5, Math.min(6, Math.round(Math.max(Math.hypot(m.a, m.b), Math.hypot(m.c, m.d)) * 4) / 4));
}

/** Como drawArt, pero pegando la pieza ya dibujada (mucho más rápido cuando hay muchas). */
export function drawArtCached(c, costume, f, t, sw = 1, sh = 1) {
  const a = artOf(costume);
  if (!a) return false;
  const st = stretchOf(costume);
  if (!st.includes('w')) sw = 1;
  if (!st.includes('h')) sh = 1;
  const W = a.w * sw * f, H = a.h * sh * f;
  // margen para la sombra del piso, los brillos y el resplandor (lava, portal)
  const px = f * 0.6 + W * 0.03, py = f * 0.6 + W * 0.06;
  const q = scaleOf(c);
  const cw = Math.ceil((W + 2 * px) * q), ch = Math.ceil((H + 2 * py) * q);
  if (cw * ch > 6e6) return drawArt(c, costume, f, t, Infinity, sw, sh); // gigante: se dibuja directo
  const name = costume.slice(1);
  const frames = ANIMATED.has(name) ? Math.max(12, Math.min(96, Math.floor(ENTRY_BUDGET / (cw * ch * 4)))) : 1;
  const fi = frames > 1 ? Math.floor((((t % PERIOD) + PERIOD) % PERIOD) / PERIOD * frames) % frames : 0;
  const key = `${costume}|${f.toFixed(2)}|${sw.toFixed(3)}|${sh.toFixed(3)}|${q}|${fi}/${frames}`;
  const cv = bitmapCached(key, cw, ch, (o) => {
    o.scale(q, q);
    o.translate(px + W / 2, py + H / 2);
    drawArt(o, costume, f, (fi * PERIOD) / frames, Infinity, sw, sh);
  });
  c.drawImage(cv, -W / 2 - px, -H / 2 - py, cw / q, ch / q);
  return true;
}

/** Dibuja la pieza para que entre en una caja de size x size (íconos de la interfaz). */
export function drawArtIcon(c, costume, size, t = 0) {
  const a = artOf(costume);
  if (!a) return;
  // las piezas largas se muestran más cortitas, así se ven bien en un cuadradito
  const w = Math.min(a.w, 1.5);
  const f = (size * 0.84) / Math.max(w, a.h * 1.1);
  c.save();
  c.translate(size / 2, size / 2);
  drawArt(c, costume, f, t, w);
  c.restore();
}
