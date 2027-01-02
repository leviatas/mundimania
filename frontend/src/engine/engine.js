// Motor de ejecución: escenario, objetos, hilos (programas), física, partículas.
import { getBackground, isImageBg, W, H, EMOJI_FONT } from './backgrounds.js';
import { bodyProfile, bodyExtents, drawBody } from './bodies.js';
import { playSound, playNote, speak, setVolume, audioUnlock, stopSpeech } from './audio.js';
import { drawCritter } from './critters.js';
import { drawSticker, isLiving } from './sticker.js';
import { createEasy } from './easy.js';
import { artOf, drawArtCached, bitmapCached, scaleOf, stretchOf, STRETCH_LIMITS } from './art.js';

const STOP = Object.freeze({ __stop: true });
const MAX_CLONES = 300;
const SPARK = 28; // tamaño más grande de los emojis de una explosión
const BASE_FONT = 56;
// El juego avanza siempre 60 pasos por segundo, sin importar cuántos cuadros por segundo muestre la pantalla.
const STEP_MS = 1000 / 60;
const MAX_CATCH_UP = 3; // pasos seguidos, como mucho, para alcanzar el tiempo real si la pantalla se atrasa
// Ritmo de saltos y caídas: con menos de 1 se sube y se baja más suave, llegando a la misma altura.
const AIR_PACE = 0.75;
// emojis que ya vienen dibujados mirando a la izquierda: hay que espejarlos al revés que al resto
const LEFT_FACING = new Set(['🦔', '🐢', '🐊', '🐘', '🐌']);
const RAINBOW = ['#ff4d4d', '#ff9f1a', '#ffd93d', '#2ecc71', '#3d8bff', '#9b59ff'];

const fmt = (v) => {
  if (typeof v === 'number') return Number.isInteger(v) ? String(v) : String(+v.toFixed(2));
  if (v === true) return 'verdadero';
  if (v === false) return 'falso';
  return v == null ? '' : String(v);
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/** Mundo del proyecto: la pantalla inicial más lo que se agranda hacia la derecha (w) y hacia arriba (h). */
export const STAGE_MAX = { w: 5, h: 3 };
export const stageSize = (p) => ({
  w: clamp(Math.round(p?.stage?.w) || 1, 1, STAGE_MAX.w),
  h: clamp(Math.round(p?.stage?.h) || 1, 1, STAGE_MAX.h),
});
/** Lo que se arma en un nivel: el 1 está arriba del proyecto, los demás en project.levels. */
const levelOf = (p, i) => (i > 0 && p?.levels?.[i - 1]) || p;
const levelsIn = (p) => 1 + (p?.levels?.length || 0);
const worldOf = (p) => {
  const { w, h } = stageSize(p);
  return { minX: -W / 2, maxX: -W / 2 + W * w, minY: -H / 2, maxY: -H / 2 + H * h };
};
const NONE = [];
const KEY_LABEL = { left: '⬅️', right: '➡️', up: '⬆️', down: '⬇️', space: 'ESPACIO' };
/** Cómo se maneja un objeto, sacado de su programa (para el cartel del principio). */
function helpFromCode(code) {
  if (code.includes('E.ez.cpu(') || code.includes('E.ez.fighter(s, "cpu"')) return 'Lo maneja la compu: ¡ganale!';
  const keys = [...new Set([...code.matchAll(/E\.keyDown\("([a-z0-9]+)"|E\.on\("key:([a-z0-9]+)"/g)].map((m) => m[1] || m[2]))];
  const order = ['left', 'right', 'up', 'down', 'space'];
  keys.sort((a, b) => (order.indexOf(a) + 1 || 99) - (order.indexOf(b) + 1 || 99));
  const parts = [];
  if (keys.length) parts.push(`teclas ${keys.map((k) => KEY_LABEL[k] || k.toUpperCase()).join(' ')}`);
  if (/E\.ez\.approach\(s, "_pointer_"/.test(code)) parts.push('👆 seguí con el dedo o el mouse');
  return parts.join(' · ');
}
const wrapDir = (d) => {
  let r = ((((d + 180) % 360) + 360) % 360) - 180;
  if (r === -180) r = 180;
  return r;
};

class Sprite {
  constructor(engine, data, { isClone = false, templateId = data.id } = {}) {
    this.E = engine;
    this.templateId = templateId;
    this.name = data.name;
    this.isClone = isClone;
    this.run = engine.runId;
    this.costumes = [...(data.costumes?.length ? data.costumes : ['❓'])];
    this.costume = data.costume || 0;
    this._x = data.x || 0;
    this._y = data.y || 0;
    this.dir = data.dir ?? 90;
    this.size = data.size ?? 100;
    this.sw = Number(data.sw) > 0 ? Number(data.sw) : 1; // piezas estiradas: largo y alto (1 = como vienen)
    this.sh = Number(data.sh) > 0 ? Number(data.sh) : 1;
    this.visible = data.visible ?? true;
    this.rotation = data.rotation || 'lr';
    this.body = ['on', 'off'].includes(data.body) ? data.body : 'auto';
    this.anim = { phase: 0, amt: 0, lx: this._x ?? 0, ly: 0, ldir: this.dir, facing: this.dir < 0 ? -1 : 1, air: false, t: 0 };
    this.effects = { color: 0, ghost: 0, brightness: 0, ...(data.effects || {}) };
    this.sayText = ''; this.sayThink = false;
    this.vx = data.vx || 0; this.vy = data.vy || 0;
    this.physics = data.physics || false; this.gravity = data.gravity ?? 1;
    this.bounciness = data.bounciness ?? 0; this.friction = data.friction ?? 0.2;
    this.solid = data.solid || false; this.onGround = false;
    this.trail = false; this.trailColor = '#3d8bff'; this.trailWidth = data.trailWidth || 4;
    this.instrument = data.instrument || 'triangle';
    this.deleted = false;
    this.running = new Set();
    this.hitState = new Map();
    this.home = { x: this._x, y: this._y }; // donde empezó (para "volver a donde empecé")
    this.seed = Math.random() * 10; // para que las piezas animadas no se muevan todas iguales
    this.hpMax = 0; this.hp = 0;
  }

  get x() { return this._x; }
  set x(v) { const o = this._x; this._x = Number.isFinite(v) ? v : 0; if (this.trail) this.E.penLine(this, o, this._y); }
  get y() { return this._y; }
  set y(v) { const o = this._y; this._y = Number.isFinite(v) ? v : 0; if (this.trail) this.E.penLine(this, this._x, o); }
  setPos(x, y) {
    const ox = this._x, oy = this._y;
    this._x = Number.isFinite(x) ? x : 0; this._y = Number.isFinite(y) ? y : 0;
    if (this.trail) this.E.penLine(this, ox, oy);
  }

  // pared y caja empujable: al cambiar, se rehacen las listas del cuadro (ver Engine.withProp)
  get wall() { return !!this._wall; }
  set wall(v) { if (!!v !== !!this._wall) { this._wall = !!v; this.E._flFrame = -1; } }
  get pushable() { return !!this._pushable; }
  set pushable(v) { if (!!v !== !!this._pushable) { this._pushable = !!v; this.E._flFrame = -1; } }
  get half() { return (BASE_FONT * this.size) / 100 * 0.42; }
  /** Cuerpo dibujado (si el disfraz es solo una cabeza) o null. */
  get profile() { const k = this.costumes[this.costume]; return artOf(k) ? null : bodyProfile(k, this.body); }
  /** Pieza dibujada ("#piso", "#moneda"…) o null si el disfraz es un emoji. */
  get art() { return artOf(this.costumes[this.costume]); }
  /** '' si no se puede estirar; 'w' a lo largo; 'wh' a lo largo y a lo alto. */
  get stretch() {
    const st = stretchOf(this.costumes[this.costume]);
    return st && !this.art && this.profile ? '' : st; // un emoji con cuerpo dibujado no se estira
  }
  /** Media anchura y media altura de la figura (con cuerpo, si tiene). */
  get ext() {
    // se pide muchísimas veces por cuadro (choques, pisos, paredes): se recalcula solo si cambió algo
    const k = this.costumes[this.costume], c = this._extKey;
    if (c && c[0] === k && c[1] === this.size && c[2] === this.sw && c[3] === this.sh && c[4] === this.body) return this._ext;
    this._extKey = [k, this.size, this.sw, this.sh, this.body];
    this._ext = this.extNow();
    return this._ext;
  }
  extNow() {
    const a = this.art;
    if (a) {
      const fs = (BASE_FONT * this.size) / 100, st = this.stretch;
      return { hw: (a.w * fs * (st.includes('w') ? this.sw : 1)) / 2, hh: (a.h * fs * (st.includes('h') ? this.sh : 1)) / 2 };
    }
    const p = this.profile;
    if (!p) {
      const h = this.half, st = this.stretch;
      return { hw: h * (st.includes('w') ? this.sw : 1), hh: h * (st.includes('h') ? this.sh : 1) };
    }
    const fs = (BASE_FONT * this.size) / 100, e = bodyExtents(p);
    return { hw: e.hw * fs * 0.92, hh: e.hh * fs * 0.92 };
  }
  bbox() {
    const { hw, hh } = this.ext;
    return { l: this._x - hw, r: this._x + hw, b: this._y - hh, t: this._y + hh };
  }
  setBody(v) { this.body = v === true || v === 'on' ? 'on' : v === false || v === 'off' ? 'off' : 'auto'; }
  /** Avanza la animación del cuerpo según cuánto se movió desde el último cuadro. */
  stepAnim(running) {
    const a = this.anim;
    const cx = this._carry?.x || 0;
    const dx = this._x - a.lx - cx, dy = this._y - a.ly;
    let d = Math.hypot(dx, dy);
    if (d > 60) d = 0; // un salto de posición (teletransporte) no es caminar
    a.lx = this._x; a.ly = this._y;
    a.t = performance.now() / 1000;
    const wasAir = a.air;
    a.air = running && this.physics && !this.onGround;
    // para pasar suave de una pose a otra y flexionarse al aterrizar
    a.airK = clamp((a.airK || 0) + (a.air ? 0.2 : -0.25), 0, 1);
    a.land = wasAir && !a.air && (a.vy || 0) < -4 ? 1 : (a.land || 0) * 0.82;
    a.vy = a.air ? this.vy : 0;
    const walking = a.air ? 0 : Math.min(1, d / 1.5);
    a.amt += (walking - a.amt) * (walking > a.amt ? 0.35 : 0.12);
    if (a.amt < 0.01) a.amt = 0;
    const scale = 100 / Math.max(20, this.size);
    a.phase = (a.phase + Math.min(d, 20) * 0.16 * scale) % (Math.PI * 2);
    // mirar hacia donde camina (estilo izquierda-derecha)
    if (this.dir !== a.ldir) { a.facing = this.dir < 0 ? -1 : 1; a.ldir = this.dir; }
    else if (Math.abs(dx) > 0.4 && d <= 60) a.facing = dx < 0 ? -1 : 1;
  }

  // --- tiempo ---
  frame() {
    if (this.deleted || this.run !== this.E.runId) return Promise.reject(STOP);
    return new Promise((res, rej) => this.E.waiters.push({ res, rej, s: this }));
  }
  async wait(secs) {
    const end = performance.now() + Math.max(0, secs) * 1000;
    do { await this.frame(); } while (performance.now() < end);
  }

  // --- movimiento ---
  move(n) {
    const r = ((90 - this.dir) * Math.PI) / 180;
    this.setPos(this._x + n * Math.cos(r), this._y + n * Math.sin(r));
  }
  turn(d) { this.dir = wrapDir(this.dir + d); }
  goto(x, y) { this.setPos(x, y); }
  gotoTarget(t) {
    const p = this.E.targetPos(t, this);
    if (p) this.setPos(p.x, p.y);
  }
  async glide(secs, x, y) {
    const sx = this._x, sy = this._y, t0 = performance.now(), dur = Math.max(0.01, secs) * 1000;
    for (;;) {
      const k = Math.min(1, (performance.now() - t0) / dur);
      this.setPos(sx + (x - sx) * k, sy + (y - sy) * k);
      if (k >= 1) break;
      await this.frame();
    }
  }
  pointTowards(t) {
    const p = this.E.targetPos(t, this);
    if (!p) return;
    const dx = p.x - this._x, dy = p.y - this._y;
    if (dx || dy) this.dir = wrapDir(90 - (Math.atan2(dy, dx) * 180) / Math.PI);
  }
  bounceOnEdge() {
    const { minX, maxX, minY, maxY } = this.E.world, { hw, hh } = this.ext;
    let { dir } = this;
    if (this._x - hw < minX) { this._x = minX + hw; dir = -dir; }
    if (this._x + hw > maxX) { this._x = maxX - hw; dir = -dir; }
    if (this._y - hh < minY) { this._y = minY + hh; dir = 180 - dir; }
    if (this._y + hh > maxY) { this._y = maxY - hh; dir = 180 - dir; }
    this.dir = wrapDir(dir);
  }
  keepInside() {
    const { minX, maxX, minY, maxY } = this.E.world, { hw, hh } = this.ext;
    this.setPos(clamp(this._x, minX + hw, maxX - hw), clamp(this._y, minY + hh, maxY - hh));
  }
  setRotation(s) { this.rotation = ['lr', 'all', 'none'].includes(s) ? s : 'lr'; }

  // --- apariencia ---
  say(text, think = false) { this.sayText = fmt(text).slice(0, 140); this.sayThink = think; }
  async sayFor(text, secs) { this.say(text); await this.wait(secs); this.say(''); }
  setCostume(e) {
    const v = fmt(e).trim();
    if (!v) return;
    const i = this.costumes.indexOf(v);
    if (i >= 0) this.costume = i;
    else if (/^\d+$/.test(v) && this.costumes[+v - 1]) this.costume = +v - 1;
    else { this.costumes.push(v); this.costume = this.costumes.length - 1; }
  }
  nextCostume() { this.costume = (this.costume + 1) % this.costumes.length; }
  setEffect(fx, v) { if (fx in this.effects) this.effects[fx] = fx === 'ghost' ? clamp(v, 0, 100) : v; }
  changeEffect(fx, v) { if (fx in this.effects) this.setEffect(fx, this.effects[fx] + v); }
  clearEffects() { this.effects = { color: 0, ghost: 0, brightness: 0 }; }

  // --- sonido ---
  async note(midi, secs) { playNote(midi, secs, this.instrument); await this.wait(secs); }

  // --- sensores ---
  touching(t) {
    if (!this.visible) return false;
    const a = this.bbox();
    if (t === '_edge_') {
      const w = this.E.world;
      return a.l <= w.minX || a.r >= w.maxX || a.b <= w.minY || a.t >= w.maxY;
    }
    if (t === '_pointer_') {
      const p = this.E.pointer;
      return p.x >= a.l && p.x <= a.r && p.y >= a.b && p.y <= a.t;
    }
    for (const o of this.E.byTemplate(t)) {
      if (o === this || !o.visible || o.deleted) continue;
      const b = o.bbox();
      // un poquito de margen para que el choque se sienta "justo"
      const m = 0.8;
      if (a.l * m + a.r * (1 - m) <= b.r && a.r * m + a.l * (1 - m) >= b.l &&
          a.b * m + a.t * (1 - m) <= b.t && a.t * m + a.b * (1 - m) >= b.b) return true;
    }
    return false;
  }
  distanceTo(t) {
    const p = this.E.targetPos(t, this);
    return p ? Math.hypot(p.x - this._x, p.y - this._y) : 0;
  }
  async ask(q) {
    this.say(q);
    let done = false;
    this.E.ask(q).then((ans) => { this.E.answer = ans; done = true; });
    while (!done) await this.frame();
    this.say('');
  }

  // --- clones ---
  clone(target) {
    const src = target === '_self_' ? this : this.E.sprites.find((s) => s.templateId === target && !s.isClone);
    if (src) this.E.makeClone(src);
  }
  async deleteClone() {
    if (!this.isClone) return;
    this.E.removeSprite(this);
    throw STOP;
  }

  // --- física ---
  enablePhysics(g) { this.physics = true; this.gravity = g; }
  jump(f) {
    if (!this.physics) this.enablePhysics(1);
    if (this.onGround) { this.vy = f; this.onGround = false; }
  }

  // --- rastro ---
  setTrail(on, color) { this.trail = on; this.trailColor = color; }
}

export class Engine {
  constructor(canvas, cb = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.cb = cb;
    this.runId = 0;
    this.running = false;
    this.sprites = [];
    this.waiters = [];
    this.handlers = new Map(); // templateId -> Map(event -> [fn])
    this.vars = {};
    this.pointer = { x: 0, y: 0, down: false };
    this.keys = new Set();
    this.keyTaps = {};
    this.particles = [];
    this.pen = document.createElement('canvas');
    this.penCtx = this.pen.getContext('2d');
    this.editCam = { x: 0, y: 0 };
    this.editZoom = 1;
    this.editLevel = 0; // nivel que se está armando
    this.levelIdx = 0;  // nivel que se está jugando
    this.pendingLevel = null; // acercar/alejar la vista mientras se arma (pellizco o ctrl+rueda)
    this.selectedId = null;
    this.editable = true;
    this.tiltXY = { x: 0, y: 0 };
    this.resetWorldState();
    this.stepAcc = 0;
    this._catchUp = new MessageChannel(); // deja correr los programas entre un paso y el siguiente
    this._catchUp.port1.onmessage = () => { this._stepping = false; this.pump(); };
    this._raf = requestAnimationFrame(this.tick);
    this._bindPointer();
  }

  /** Objetos, fondo y tamaño del nivel que se ve: el que se juega, o el que se arma. */
  get design() {
    return levelOf(this.project, this.editing ? this.editLevel : this.levelIdx);
  }

  resetWorldState() {
    this.background = this.design?.background || 'cielo';
    this.livesSet = false; this.expected = ''; this.pendingLevel = null; this.levelSeq = null; this.iris = null;
    this.score = 0; this.lives = 3; this.level = 1;
    this.hud = { score: false, lives: false, level: false };
    this.banner = null; this.flashColor = null; this.flashUntil = 0;
    this.shakeMag = 0;
    this.endIntro();
    this.cam = { x: 0, y: 0 }; this.followed = null;
    this.applyWorld();
    this.timerStart = performance.now();
    this.answer = '';
    this.particles = [];
    this.penCtx.clearRect(0, 0, this.pen.width, this.pen.height); this.penUsed = false;
  }

  /** Ajusta el mundo al tamaño del escenario del proyecto (y la hoja del lápiz para que lo cubra entero). */
  applyWorld() {
    this.baseWorld = worldOf(this.design);
    this.world = { ...this.baseWorld };
    const b = this.baseWorld;
    const big = b.maxX - b.minX > W || b.maxY - b.minY > H;
    this.penScale = big ? 1 : 2;
    const pw = (b.maxX - b.minX) * this.penScale, ph = (b.maxY - b.minY) * this.penScale;
    if (this.pen.width !== pw || this.pen.height !== ph) { this.pen.width = pw; this.pen.height = ph; }
  }

  get bigWorld() {
    const b = this.baseWorld;
    return b.maxX - b.minX > W || b.maxY - b.minY > H;
  }

  /** El zoom solo se usa mientras se arma: al jugar la vista siempre es la normal. */
  get editing() { return !this.running && !this.halted; }
  get zoom() { return this.editing ? this.editZoom : 1; }
  get zoomRange() {
    const b = this.baseWorld;
    return { min: Math.min(1, W / (b.maxX - b.minX), H / (b.maxY - b.minY)), max: 3 };
  }
  /** Se puede recorrer la vista si el escenario es grande o si está acercada. */
  get canPan() { return this.bigWorld || this.editZoom > 1.001; }

  /** Cambia el zoom dejando quieto el punto del escenario que está debajo de (fx, fy), en fracciones del lienzo. */
  zoomAt(z, fx = 0.5, fy = 0.5) {
    const { min, max } = this.zoomRange;
    const old = this.editZoom;
    z = clamp(z, min, max);
    if (Math.abs(z - 1) < 0.04) z = 1; // se engancha en el tamaño normal
    const wx = this.editCam.x + fx * W / old, wy = this.editCam.y - fy * H / old;
    this.editZoom = z;
    this.panTo(wx - fx * W / z, wy + fy * H / z);
    this.cb.onZoom?.(z);
  }
  resetZoom() { this.zoomAt(1); }

  /** Transforma el contexto del lápiz para dibujar con las mismas cuentas que el escenario. */
  penTransform(c) {
    const k = this.penScale, b = this.baseWorld;
    c.setTransform(k, 0, 0, k, k * (-W / 2 - b.minX), k * (b.maxY - H / 2));
  }

  // ---------- proyecto ----------
  setProject(project, level = this.editLevel) {
    this.project = project;
    this.editLevel = clamp(level | 0, 0, levelsIn(project) - 1);
    if (!this.running && !this.halted) {
      const b = this.baseWorld, n = worldOf(this.design);
      if (!b || b.maxX !== n.maxX || b.maxY !== n.maxY) this.applyWorld();
      this.buildFromDesign();
    }
  }

  buildFromDesign(resetVars = true) {
    const p = this.project, d = this.design;
    if (!p) return;
    this.sprites = d.sprites.map((x) => new Sprite(this, x));
    this.background = d.background || 'cielo';
    if (resetVars) this.vars = Object.fromEntries((p.variables || []).map((v) => [v, 0]));
  }

  get levelCount() { return levelsIn(this.project); }

  /**
   * Pide pasar a otro nivel. Si no hay más niveles, se gana.
   * Con door (y who): la puerta se abre, el personaje entra, se cierra y recién ahí cambia el nivel.
   * Siempre hay una transición: un círculo que se cierra sobre la puerta (o el centro) y se vuelve a abrir.
   */
  requestLevel(i, door = null, who = null) {
    if (!this.running || this.pendingLevel !== null || this.levelSeq) return;
    const isDoor = !!door && (/🚪|puerta|door/i.test(door.costumes[door.costume] || '') || /puerta|door/i.test(door.name || ''));
    const t0 = performance.now();
    const seq = { i, door, who, isDoor, t0 };
    // tiempos (ms desde el principio) de cada parte
    const open = door ? (isDoor ? 450 : 0) : 0;
    const walk = who ? 750 : 0;
    const close = isDoor ? 400 : 0;
    seq.tOpen = open; seq.tWalk = open + walk; seq.tClose = open + walk + close; seq.tEnd = seq.tClose + 550;
    if (who) {
      seq.from = { x: who.x, y: who.y };
      const { hh } = who.ext;
      // con física queda parado en el piso de la puerta; si no, va al centro
      seq.to = { x: door.x, y: who.physics ? door.y - door.ext.hh + hh : door.y };
      who.vx = 0; who.vy = 0;
      if (Math.abs(door.x - who.x) > 2) { who.anim.facing = door.x < who.x ? -1 : 1; }
    }
    if (isDoor) playSound('puerta_abre');
    this.levelSeq = seq;
  }

  /** Un cuadro de la animación de la puerta; al terminar cambia de nivel. */
  stepLevelSeq() {
    const q = this.levelSeq, t = performance.now() - q.t0;
    const ease = (x) => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); };
    if (q.door) {
      // cuánto está abierta la puerta (0 cerrada, 1 abierta)
      q.swing = t < q.tOpen ? ease(t / q.tOpen) : t < q.tWalk ? 1 : q.isDoor ? 1 - ease((t - q.tWalk) / (q.tClose - q.tWalk)) : 0;
      if (q.isDoor && t >= q.tClose && !q.closed) { q.closed = true; playSound('puerta_cierra'); }
    }
    if (q.who && !q.who.deleted) {
      const k = q.tWalk > q.tOpen ? (t - q.tOpen) / (q.tWalk - q.tOpen) : 1;
      const e = ease(k);
      q.who.setPos(q.from.x + (q.to.x - q.from.x) * e, q.from.y + (q.to.y - q.from.y) * e);
      // al llegar se mete: se achica un poco y se va desvaneciendo
      q.fade = clamp((k - 0.55) / 0.45, 0, 1);
    }
    // círculo que se cierra sobre la puerta
    if (t >= q.tClose) {
      const c = q.door || this.followed;
      this.iris = { x: c ? c.x : this.cam.x, y: c ? c.y : this.cam.y, k: 1 - ease((t - q.tClose) / (q.tEnd - q.tClose)) };
    }
    if (t >= q.tEnd) {
      this.levelSeq = null;
      this.iris = { x: 0, y: 0, k: 0, opening: performance.now() };
      if (q.i < this.levelCount) playSound('pasar');
      this.enterLevel(q.i);
      if (!this.running) this.iris = null; // se ganó: se ve el cartel sin cortina
    }
  }

  /** Cambia de nivel en pleno juego: se conservan los puntos, las vidas y las variables. */
  enterLevel(i) {
    if (i >= this.levelCount) { this.api.win(); return; }
    this.stopThreads();
    this.levelIdx = Math.max(0, i);
    this.level = this.levelIdx + 1;
    this.hud.level = true;
    this.cam = { x: 0, y: 0 }; this.followed = null;
    this.particles = [];
    this.applyWorld();
    this.penCtx.clearRect(0, 0, this.pen.width, this.pen.height); this.penUsed = false;
    this.buildFromDesign(false);
    this.banner = { text: `🏁 Nivel ${this.level}`, color: '#fff', until: performance.now() + 1500 };
    playSound('ganar');
    this.fire('flag', (s) => !s.isClone);
  }

  // ---------- ejecución ----------
  start(codes, level = 0) {
    audioUnlock();
    this.stopThreads();
    this.halted = false;
    this.running = true; // así "design" ya mira el nivel que se juega
    this.levelIdx = clamp(level | 0, 0, this.levelCount - 1);
    this.resetWorldState();
    this.buildFromDesign();
    this.handlers = new Map();
    this.controls = this.project?.controls || 'auto';
    if (this.levelCount > 1) { this.level = this.levelIdx + 1; this.hud.level = true; }
    const usesTilt = Object.values(codes).some((c) => c.includes('E.tilt('));
    if (usesTilt) this.enableTilt();

    for (const [tid, code] of Object.entries(codes)) {
      const evs = new Map();
      this.handlers.set(tid, evs);
      const E = Object.create(this.api);
      E.on = (ev, fn) => { if (!evs.has(ev)) evs.set(ev, []); evs.get(ev).push(fn); };
      try {
        // eslint-disable-next-line no-new-func
        new Function('E', 'V', '"use strict";\n' + code)(E, this.vars);
      } catch (e) {
        const all = [this.project.sprites, ...(this.project.levels || []).map((l) => l.sprites)].flat();
        this.cb.onError?.(`Error en ${all.find((s) => s.id === tid)?.name}: ${e.message}`);
      }
    }
    this.helpFor = new Map(Object.entries(codes).map(([tid, code]) => [tid, helpFromCode(code)]));
    this.running = true;
    this.cb.onRunChange?.(true);
    this.cb.onControls?.(this.controls);
    this.fire('flag', (s) => !s.isClone);
  }

  stopThreads() {
    this.runId++;
    const w = this.waiters;
    this.waiters = [];
    for (const x of w) x.rej(STOP);
    stopSpeech();
  }

  /** Detiene los programas pero deja todo como quedó (fin del juego, "detener todo"). */
  halt() {
    this.stopThreads();
    this.running = false;
    this.halted = true;
    this.endIntro();
    this.cb.onRunChange?.(false);
    this.cb.onZoom?.(1); // la vista quedó como en el juego
  }

  /** Botón ■: detiene y vuelve al diseño original. */
  stop() {
    this.stopThreads();
    this.running = false;
    this.halted = false;
    this.resetWorldState();
    this.buildFromDesign();
    this.cb.onRunChange?.(false);
    this.cb.onControls?.('none');
    this.cb.onZoom?.(this.editZoom);
  }

  fire(event, filter = () => true, only = null) {
    const list = only ? [only] : [...this.sprites];
    for (const s of list) {
      if (s.deleted || !filter(s)) continue;
      const fns = this.handlers.get(s.templateId)?.get(event);
      if (!fns) continue;
      for (const fn of fns) this.runThread(fn, s);
    }
  }

  runThread(fn, s) {
    if (s.running.has(fn)) return; // ya está corriendo: no lo dupliquemos
    s.running.add(fn);
    Promise.resolve()
      .then(() => fn(s))
      .catch((e) => {
        if (e !== STOP) {
          console.error(e);
          this.cb.onError?.(`${s.name}: ${e.message}`);
        }
      })
      .finally(() => s.running.delete(fn));
  }

  makeClone(src) {
    if (this.sprites.filter((s) => s.isClone).length >= MAX_CLONES) return;
    const c = new Sprite(this, {
      ...src, id: src.templateId, x: src.x, y: src.y, costumes: src.costumes,
      effects: { ...src.effects },
    }, { isClone: true, templateId: src.templateId });
    const i = this.sprites.indexOf(src);
    this.sprites.splice(i < 0 ? this.sprites.length : i, 0, c);
    this.fire('clone', () => true, c);
    return c;
  }

  /** Disparo de los súper bloques: un objeto chiquito que viaja derecho y desaparece al salir de la vista. */
  spawnShot(from, emoji, vx, vy) {
    if (this.sprites.filter((s) => s.isShot).length >= 40) return;
    const sh = new Sprite(this, { id: '_shot_', name: 'disparo', costumes: [emoji], x: from.x, y: from.y, size: 45, body: 'off', rotation: 'none' },
      { isClone: true, templateId: '_shot_' });
    sh.isShot = true;
    sh.vx = vx; sh.vy = vy;
    this.sprites.push(sh);
  }

  /** Borra los disparos que están tocando a este objeto. */
  removeShotsTouching(s) {
    const a = s.bbox();
    for (const o of [...this.sprites]) {
      if (!o.isShot) continue;
      const b = o.bbox();
      if (a.l <= b.r && a.r >= b.l && a.b <= b.t && a.t >= b.b) this.removeSprite(o);
    }
  }

  /** Lo que se ve ahora del mundo (en coordenadas del escenario). */
  get view() {
    return { minX: this.cam.x - W / 2, maxX: this.cam.x + W / 2, minY: this.cam.y - H / 2, maxY: this.cam.y + H / 2 };
  }

  removeSprite(s) {
    s.deleted = true;
    const i = this.sprites.indexOf(s);
    if (i >= 0) this.sprites.splice(i, 1);
    if (this.followed === s) this.followed = null;
  }

  targetPos(t, self) {
    if (t === '_pointer_') return this.pointer;
    if (t === '_random_') {
      const w = this.world;
      return { x: Math.round(w.minX + Math.random() * (w.maxX - w.minX)), y: Math.round(w.minY + Math.random() * (w.maxY - w.minY)) };
    }
    const o = this.sprites.find((s) => s.templateId === t && !s.isClone && s !== self) ||
      this.sprites.find((s) => s.templateId === t && s !== self);
    return o ? { x: o.x, y: o.y } : null;
  }

  // ---------- explicación antes de empezar ----------
  /** Pone el juego en pausa y muestra cómo se juega, hasta que toquen "¡A jugar!". */
  showIntro(text) {
    if (!this.running) return;
    this.intro = { text: String(text ?? '').slice(0, 300), shown: false };
  }
  /** Qué teclas usa cada personaje que maneja alguien (lo anotan las tarjetas de jugador). */
  introLines() {
    return this.sprites
      .map((s) => ({ s, help: s.help || this.helpFor?.get(s.templateId) }))
      .filter(({ s, help }) => help && s.visible && !s.deleted && !s.isClone)
      .map(({ s, help }) => ({ who: s.name, costume: s.costumes[s.costume], help }));
  }
  /** Sale de la pausa del principio: recién ahí arranca el juego (y el tiempo). */
  beginPlay() {
    if (!this.intro) return;
    this.endIntro();
    this.timerStart = performance.now();
  }
  endIntro() {
    if (!this.intro) return;
    this.intro = null;
    this.cb?.onIntro?.(null);
  }

  // ---------- entrada ----------
  setKey(key, down) {
    // con la explicación en pantalla el juego está en pausa: ESPACIO o ENTER arrancan, el resto no cuenta
    if (this.intro && this.running) {
      if (down && (key === 'space' || key === 'enter')) this.beginPlay();
      if (down) return;
    }
    if (down) {
      if (this.keys.has(key)) return;
      this.keys.add(key);
      this.keyTaps[key] = (this.keyTaps[key] || 0) + 1; // para no perder toques más rápidos que un cuadro
      if (this.running) { this.fire('key:' + key); this.fire('key:any'); }
    } else this.keys.delete(key);
  }

  enableTilt() {
    const listen = () => {
      if (this._tiltOn) return;
      this._tiltOn = true;
      window.addEventListener('deviceorientation', (e) => {
        this.tiltXY = { x: clamp(e.gamma || 0, -90, 90), y: clamp(e.beta || 0, -180, 180) };
      });
    };
    const D = window.DeviceOrientationEvent;
    if (D && typeof D.requestPermission === 'function') D.requestPermission().then((r) => r === 'granted' && listen()).catch(() => {});
    else listen();
  }

  toStage(ev) {
    const r = this.canvas.getBoundingClientRect(), z = this.zoom;
    return {
      x: ((ev.clientX - r.left) / r.width) * W / z - W / 2 + this.cam.x,
      y: H / 2 - ((ev.clientY - r.top) / r.height) * H / z + this.cam.y,
    };
  }

  spriteAt(p) {
    for (let i = this.sprites.length - 1; i >= 0; i--) {
      const s = this.sprites[i];
      if (!s.visible) continue;
      const b = s.bbox();
      if (p.x >= b.l && p.x <= b.r && p.y >= b.b && p.y <= b.t) return s;
    }
    return null;
  }

  /** Dónde se dibujan las manijas para estirar el piso elegido (modo edición). */
  stretchHandles() {
    if (this.running || this.halted || !this.selectedId) return [];
    const s = this.sprites.find((x) => x.templateId === this.selectedId);
    const st = s?.visible ? s.stretch : '';
    if (!st) return [];
    const b = s.bbox(), out = [{ s, edge: 'r', x: b.r, y: s.y }, { s, edge: 'l', x: b.l, y: s.y }];
    if (st.includes('h')) out.push({ s, edge: 't', x: s.x, y: b.t }, { s, edge: 'b', x: s.x, y: b.b });
    return out;
  }

  /** La manija que hay debajo del dedo o el mouse (con un margen generoso para los dedos). */
  handleAt(ev) {
    const hs = this.stretchHandles();
    if (!hs.length) return null;
    const p = this.toStage(ev), r = this.canvas.getBoundingClientRect();
    const rad = ((ev.pointerType === 'touch' ? 22 : 12) * W) / (r.width * this.editZoom);
    let best = null, bd = rad;
    for (const h of hs) { const d = Math.hypot(h.x - p.x, h.y - p.y); if (d <= bd) { best = h; bd = d; } }
    return best;
  }

  /** Estira el piso hacia el punto p dejando quieto el borde de enfrente. */
  resizeTo(r, p) {
    const s = r.s, a = s.art;
    if (!s.stretch) return;
    // tamaño sin estirar: el de la pieza dibujada o, en un emoji (la puerta), el cuadrado del emoji
    const fs = (BASE_FONT * s.size) / 100, bw = a ? a.w * fs : s.half * 2, bh = a ? a.h * fs : s.half * 2;
    const [wMin, wMax] = STRETCH_LIMITS.w, [hMin, hMax] = STRETCH_LIMITS.h;
    const round = (v) => Math.round(v * 100) / 100;
    if (r.edge === 'r' || r.edge === 'l') {
      const want = r.edge === 'r' ? p.x - r.l : r.r - p.x;
      s.sw = round(clamp(want / bw, wMin, wMax));
      const w = bw * s.sw;
      s.setPos(Math.round(r.edge === 'r' ? r.l + w / 2 : r.r - w / 2), s.y);
    } else {
      const want = r.edge === 't' ? p.y - r.b : r.t - p.y;
      s.sh = round(clamp(want / bh, hMin, hMax));
      const h = bh * s.sh;
      s.setPos(s.x, Math.round(r.edge === 't' ? r.b + h / 2 : r.t - h / 2));
    }
  }

  _bindPointer() {
    const c = this.canvas;
    c.style.touchAction = 'none';
    let drag = null, pan = null, pinch = null;
    let resize = null; // estirando un piso desde una manija (modo edición)
    let held = null; // caja empujable que se está arrastrando con el dedo o el mouse mientras se juega
    const letGo = () => {
      if (!held) return;
      const s = held.s;
      s._held = false;
      held = null;
      // si en el juego hay gravedad, la caja que soltaste se cae (como cuando la empujan)
      if (this.running && !s.deleted && !s.physics && this.sprites.some((o) => o !== s && o.physics && o.gravity > 0)) {
        s.enablePhysics(1); s.friction = 1;
      }
    };
    const touches = new Map(); // dedos apoyados: pointerId -> {x, y} en pantalla
    const frac = (x, y) => { const r = c.getBoundingClientRect(); return { fx: (x - r.left) / r.width, fy: (y - r.top) / r.height }; };
    const startPan = (x, y) => { pan = { cx: x, cy: y, x: this.editCam.x, y: this.editCam.y }; };
    const startPinch = () => {
      const [a, b] = [...touches.values()];
      const m = frac((a.x + b.x) / 2, (a.y + b.y) / 2);
      pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: this.editZoom, fx: m.fx, fy: m.fy };
    };
    this._onDown = (ev) => {
      if (ev.pointerType === 'mouse' && ev.button === 2) return; // el clic derecho abre el menú (contextmenu)
      audioUnlock();
      touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const p = this.toStage(ev);
      Object.assign(this.pointer, p, { down: true });
      if (this.running) {
        const s = this.spriteAt(p);
        if (s?.pushable && !held) {
          // las cajas empujables también se arrastran con el dedo
          held = { s, id: ev.pointerId, dx: s.x - p.x, dy: s.y - p.y };
          s._held = true; s.vx = 0; s.vy = 0;
          c.setPointerCapture?.(ev.pointerId);
          c.style.cursor = 'grabbing';
        }
        if (s) this.fire('tap', () => true, s);
        else this.fire('stagetap');
        return;
      }
      if (this.halted) return;
      c.setPointerCapture?.(ev.pointerId);
      if (touches.size === 2) {
        // segundo dedo: pellizco para acercar o alejar (si estaba arrastrando un objeto, vuelve a su lugar)
        if (drag) { drag.s.setPos(drag.x0, drag.y0); drag = null; }
        if (resize) { // vuelve como estaba
          const r = resize;
          r.s.sw = r.sw0; r.s.sh = r.sh0; r.s.setPos((r.l + r.r) / 2, (r.b + r.t) / 2);
          resize = null;
        }
        pan = null;
        startPinch();
        return;
      }
      if (touches.size > 2) return;
      const hd = this.editable ? this.handleAt(ev) : null;
      if (hd) {
        const { s, edge } = hd, b = s.bbox();
        resize = { s, edge, l: b.l, r: b.r, b: b.b, t: b.t, sw0: s.sw, sh0: s.sh };
        this.cb.onSelect?.(s.templateId);
        return;
      }
      const s = this.spriteAt(p);
      if (s && this.editable) {
        drag = { s, dx: s.x - p.x, dy: s.y - p.y, x0: s.x, y0: s.y };
        this.cb.onSelect?.(s.templateId);
      } else if (this.canPan) startPan(ev.clientX, ev.clientY); // arrastrar el fondo recorre el escenario
    };
    this._onMove = (ev) => {
      if (touches.has(ev.pointerId)) touches.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      const p = this.toStage(ev);
      this.pointer.x = p.x; this.pointer.y = p.y;
      if (held) {
        if (!this.running || held.s.deleted) { letGo(); c.style.cursor = ''; return; }
        if (ev.pointerId === held.id) this.moveHeld(held.s, p.x + held.dx, p.y + held.dy);
        return;
      }
      if (resize) { this.resizeTo(resize, p); return; }
      if (!this.running && !drag && !pan && !pinch && ev.pointerType === 'mouse') {
        // flechitas sobre las manijas de los pisos
        const hd = this.editable ? this.handleAt(ev) : null;
        const cur = hd ? (hd.edge === 'l' || hd.edge === 'r' ? 'ew-resize' : 'ns-resize') : '';
        if (c.style.cursor !== cur) c.style.cursor = cur;
      }
      if (this.running) {
        // manito sobre las cajas que se pueden arrastrar
        const cur = this.spriteAt(p)?.pushable ? 'grab' : '';
        if (c.style.cursor !== cur) c.style.cursor = cur;
        return;
      }
      if (pinch && touches.size >= 2) {
        const [a, b] = [...touches.values()];
        const m = frac((a.x + b.x) / 2, (a.y + b.y) / 2);
        const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        // el punto que estaba entre los dedos sigue entre los dedos (también sirve para correr la vista con dos dedos)
        this.zoomAt(pinch.z * d / pinch.d, pinch.fx, pinch.fy);
        const z = this.editZoom;
        this.panTo(this.editCam.x - (m.fx - pinch.fx) * W / z, this.editCam.y + (m.fy - pinch.fy) * H / z);
        pinch.fx = m.fx; pinch.fy = m.fy;
      } else if (drag) {
        const w = this.baseWorld;
        drag.s.setPos(Math.round(clamp(p.x + drag.dx, w.minX, w.maxX)), Math.round(clamp(p.y + drag.dy, w.minY, w.maxY)));
      } else if (pan) {
        const k = W / (c.getBoundingClientRect().width * this.editZoom);
        this.panTo(pan.x - (ev.clientX - pan.cx) * k, pan.y + (ev.clientY - pan.cy) * k);
      }
    };
    this._onWheel = (ev) => {
      if (this.running || this.halted) return;
      if (ev.ctrlKey || ev.metaKey) {
        // ctrl+rueda (y el pellizco del touchpad) acerca o aleja donde está el mouse
        ev.preventDefault();
        const { fx, fy } = frac(ev.clientX, ev.clientY);
        this.zoomAt(this.editZoom * Math.exp(-ev.deltaY * 0.01), fx, fy);
        return;
      }
      if (!this.canPan) return;
      ev.preventDefault();
      const dx = ev.shiftKey ? ev.deltaY : ev.deltaX, dy = ev.shiftKey ? 0 : ev.deltaY;
      const k = 0.6 / this.editZoom;
      this.panTo(this.editCam.x + dx * k, this.editCam.y - dy * k);
    };
    this._onUp = (ev) => {
      if (!touches.delete(ev.pointerId)) return;
      if (held && held.id === ev.pointerId) { letGo(); c.style.cursor = ''; }
      if (pinch) {
        if (touches.size < 2) {
          pinch = null;
          // queda un dedo: sigue recorriendo con ese
          const rest = [...touches.values()][0];
          if (rest && this.canPan) startPan(rest.x, rest.y);
        } else startPinch();
        return;
      }
      if (touches.size) return;
      this.pointer.down = false;
      pan = null;
      if (resize) {
        const r = resize, s = r.s;
        resize = null;
        if (s.sw !== r.sw0 || s.sh !== r.sh0) this.cb.onSpriteResized?.(s.templateId, { x: s.x, y: s.y, sw: s.sw, sh: s.sh });
        return;
      }
      if (drag) {
        // queda mirando hacia donde lo arrastraste (izquierda o derecha)
        const s = drag.s, mx = s.x - drag.x0;
        let dir = s.dir;
        if (s.rotation === 'lr' && Math.abs(mx) >= 4 && (mx < 0) !== (s.dir < 0)) dir = mx < 0 ? -90 : 90;
        if (dir !== s.dir) { s.dir = dir; s.anim.facing = dir < 0 ? -1 : 1; s.anim.ldir = dir; }
        this.cb.onSpriteMoved?.(s.templateId, s.x, s.y, dir);
        drag = null;
      }
    };
    // clic derecho sobre un objeto (modo edición): menú para copiarlo o borrarlo
    this._onMenu = (ev) => {
      ev.preventDefault();
      if (this.running || !this.editable || drag || resize || pan || pinch) return;
      const s = this.spriteAt(this.toStage(ev));
      if (!s) return;
      this.cb.onSelect?.(s.templateId);
      this.cb.onSpriteMenu?.(s.templateId, ev.clientX, ev.clientY);
    };
    c.addEventListener('pointerdown', this._onDown);
    c.addEventListener('pointermove', this._onMove);
    c.addEventListener('contextmenu', this._onMenu);
    c.addEventListener('wheel', this._onWheel, { passive: false });
    window.addEventListener('pointerup', this._onUp);
    window.addEventListener('pointercancel', this._onUp);
  }

  destroy() {
    this.stopThreads();
    this.destroyed = true;
    this._catchUp.port1.close();
    cancelAnimationFrame(this._raf);
    this.canvas.removeEventListener('pointerdown', this._onDown);
    this.canvas.removeEventListener('pointermove', this._onMove);
    this.canvas.removeEventListener('wheel', this._onWheel);
    this.canvas.removeEventListener('contextmenu', this._onMenu);
    window.removeEventListener('pointerup', this._onUp);
    window.removeEventListener('pointercancel', this._onUp);
  }

  // ---------- efectos ----------
  penLine(s, ox, oy) {
    this.penUsed = true;
    const c = this.penCtx;
    c.save();
    this.penTransform(c);
    c.strokeStyle = s.trailColor === 'rainbow' ? RAINBOW[Math.floor(performance.now() / 120) % RAINBOW.length] : s.trailColor;
    c.lineWidth = s.trailWidth;
    c.lineCap = 'round';
    c.beginPath();
    c.moveTo(ox + W / 2, H / 2 - oy);
    c.lineTo(s.x + W / 2, H / 2 - s.y);
    c.stroke();
    c.restore();
  }

  explode(s, emoji, n = 18) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
      this.particles.push({ x: s.x, y: s.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, decay: 0.02 + Math.random() * 0.02,
        emoji: fmt(emoji) || '✨', size: SPARK / 2 + Math.random() * (SPARK / 2), g: 0.08 });
    }
  }

  confetti() {
    for (let i = 0; i < 90; i++) {
      this.particles.push({ x: this.cam.x + (Math.random() - 0.5) * W, y: this.cam.y + H / 2 + Math.random() * 60,
        vx: (Math.random() - 0.5) * 3, vy: -Math.random() * 2, life: 1, decay: 0.004 + Math.random() * 0.004,
        color: RAINBOW[i % RAINBOW.length], size: 5 + Math.random() * 5, g: 0.05, spin: Math.random() * 6 });
    }
  }

  get api() {
    if (this._api) return this._api;
    const E = this;
    this._api = {
      n: (x) => { const v = typeof x === 'boolean' ? +x : Number(x); return Number.isFinite(v) ? v : 0; },
      s: (x) => fmt(x),
      wrapDir,
      math: (op, a, b) => ({ add: a + b, sub: a - b, mul: a * b, div: b === 0 ? 0 : a / b, mod: b === 0 ? 0 : ((a % b) + b) % b }[op] ?? 0),
      random: (a, b) => {
        const lo = Math.min(a, b), hi = Math.max(a, b);
        return Number.isInteger(lo) && Number.isInteger(hi) ? lo + Math.floor(Math.random() * (hi - lo + 1)) : lo + Math.random() * (hi - lo);
      },
      cmp: (op, a, b) => {
        const na = Number(a), nb = Number(b);
        const numeric = a !== '' && b !== '' && Number.isFinite(na) && Number.isFinite(nb);
        const x = numeric ? na : String(a).toLowerCase(), y = numeric ? nb : String(b).toLowerCase();
        return { lt: x < y, gt: x > y, eq: x === y, ne: x !== y, ge: x >= y, le: x <= y }[op] ?? false;
      },
      fn: (f, a) => ({ abs: Math.abs(a), sqrt: Math.sqrt(Math.max(0, a)), sin: +Math.sin((a * Math.PI) / 180).toFixed(10),
        cos: +Math.cos((a * Math.PI) / 180).toFixed(10), floor: Math.floor(a), ceil: Math.ceil(a) }[f] ?? 0),
      broadcast: (m) => E.fire('msg:' + m),
      toFront: (s) => { E.sprites.splice(E.sprites.indexOf(s), 1); E.sprites.push(s); },
      toBack: (s) => { E.sprites.splice(E.sprites.indexOf(s), 1); E.sprites.unshift(s); },
      setBackground: (b) => { E.background = b; },
      sound: (n) => playSound(n),
      speak: (t) => speak(fmt(t)),
      setVolume: (v) => setVolume(v),
      stopAll: () => E.halt(),
      // con s: también cuenta un toque más rápido que un cuadro (se apretó y se soltó en el medio)
      keyDown: (k, s) => {
        if (k === 'any') return E.keys.size > 0;
        if (!s) return E.keys.has(k);
        const n = E.keyTaps[k] || 0, seen = (s._taps ||= {});
        const was = seen[k] ?? n;
        seen[k] = n;
        return E.keys.has(k) || n > was;
      },
      get pointer() { return E.pointer; },
      timer: () => +((performance.now() - E.timerStart) / 1000).toFixed(2),
      resetTimer: () => { E.timerStart = performance.now(); },
      get answer() { return E.answer; },
      countOf: (t, me) => {
        const id = t === '_self_' && me ? me.templateId : t;
        return E.sprites.filter((s) => s.templateId === id && s.isClone).length;
      },
      tilt: (axis) => Math.round(E.tiltXY[axis] || 0),
      explode: (s, e) => E.explode(s, e),
      confetti: () => E.confetti(),
      shake: (m) => { E.shakeMag = Math.max(E.shakeMag, clamp(m, 0, 40)); },
      stamp: (s) => { E.penUsed = true; E.drawSprite(E.penCtx, s, true); },
      clearPen: () => { E.penCtx.clearRect(0, 0, E.pen.width, E.pen.height); E.penUsed = false; },
      flash: (c) => { E.flashColor = c === 'rainbow' ? RAINBOW[Math.floor(Math.random() * RAINBOW.length)] : c; E.flashUntil = performance.now() + 250; },
      follow: (s) => {
        E.followed = s;
        // con escenario de una sola pantalla se mantiene el mundo amplio de siempre; si lo agrandaron, se usa ese tamaño
        E.world = s && !E.bigWorld ? { minX: -2000, maxX: 2000, minY: -H / 2, maxY: 1000 } : { ...E.baseWorld };
      },
      addScore: (v) => { E.score += v; E.hud.score = true; },
      setScore: (v) => { E.score = v; E.hud.score = true; },
      getScore: () => E.score,
      addLives: (v) => { E.lives += v; E.hud.lives = true; },
      setLives: (v) => { E.lives = v; E.hud.lives = true; },
      getLives: () => E.lives,
      // "ir al nivel N": si el proyecto tiene ese nivel armado, se pasa a él; si no, solo cambia el número
      setLevel: (v) => {
        const i = Math.round(v) - 1;
        if (E.levelCount > 1 && i >= 0 && i < E.levelCount && i !== E.levelIdx) { E.requestLevel(i); return; }
        E.level = v; E.hud.level = true;
      },
      nextLevel: (door, who) => E.requestLevel(E.levelIdx + 1, door, who),
      // la puerta lleva al siguiente nivel, a uno elegido (1, 2, …) o a ganar (pasar "después del último")
      goThroughDoor: (door, who, dest) => {
        const n = Math.round(Number(dest));
        const i = dest === 'win' ? E.levelCount
          : Number.isFinite(n) && n >= 1 && n <= E.levelCount ? n - 1
            : E.levelIdx + 1;
        E.requestLevel(i, door, who);
      },
      getLevel: () => E.level,
      win: () => { E.banner = { text: '¡GANASTE! 🏆', color: '#ffd93d', until: Infinity }; E.confetti(); playSound('ganar'); E.halt(); },
      lose: () => { E.banner = { text: '💀 FIN DEL JUEGO', color: '#ff6b6b', until: Infinity }; playSound('perder'); E.halt(); },
      setControls: (m) => { E.controls = m; E.cb.onControls?.(m); },
      ez: createEasy(E, STOP),
      intro: (t) => E.showIntro(t),
      banner: (t, secs) => { E.banner = { text: fmt(t), color: '#fff', until: performance.now() + secs * 1000 }; },
    };
    return this._api;
  }

  ask(q) {
    return this.cb.onAsk ? this.cb.onAsk(fmt(q)) : Promise.resolve(window.prompt(fmt(q)) || '');
  }

  // ---------- listas por cuadro ----------
  // Con muchos objetos, revisar "¿toco a X?" o "¿hay una pared acá?" recorriendo todos los objetos cada
  // vez se vuelve lento (cada uno contra todos). Estas listas se arman una vez por cuadro.
  frameLists() {
    if (this._flFrame !== this.frameNo || this._flCount !== this.sprites.length) {
      this._flFrame = this.frameNo; this._flCount = this.sprites.length;
      this._fl = { byT: null };
    }
    return this._fl;
  }
  /** Los objetos (y sus copias) que salieron de ese objeto del proyecto. */
  byTemplate(t) {
    const fl = this.frameLists();
    if (!fl.byT) {
      fl.byT = new Map();
      for (const o of this.sprites) {
        const l = fl.byT.get(o.templateId);
        if (l) l.push(o); else fl.byT.set(o.templateId, [o]);
      }
    }
    return fl.byT.get(t) || NONE;
  }
  /** Los objetos visibles que tienen esa propiedad (wall, pushable, solid…). */
  withProp(prop) {
    const fl = this.frameLists();
    return (fl[prop] ||= this.sprites.filter((o) => o[prop] && o.visible && !o.deleted));
  }

  // ---------- bucle principal ----------
  tick = (now) => {
    this._raf = requestAnimationFrame(this.tick);
    const dt = now - (this._lastTick ?? now - STEP_MS);
    this._lastTick = now;
    // en pantallas de 60 cuadros, un paso justo por cuadro (aunque el reloj varíe un poquito)
    this.stepAcc = Math.min(this.stepAcc + (Math.abs(dt - STEP_MS) < 3 ? STEP_MS : dt), STEP_MS * MAX_CATCH_UP);
    if (this._stepping) return;
    // al armar se dibuja en todos los cuadros, así arrastrar se ve fluido
    if (!this.pump() && this.editing) { this.updateCamera(); this.render(); }
  };

  /** Da los pasos que correspondan según el tiempo que pasó; solo se dibuja el último. */
  pump() {
    if (this.destroyed || this.stepAcc < STEP_MS - 1) return false;
    this.stepAcc = Math.max(0, this.stepAcc - STEP_MS);
    const more = this.stepAcc >= STEP_MS - 1;
    if (more) { this._stepping = true; this._catchUp.port2.postMessage(0); }
    this.step(!more);
    return true;
  }

  /** Un paso del juego. */
  step(draw) {
    this.frameNo = (this.frameNo || 0) + 1;
    if (this.running && this.intro) {
      // en pausa: se dibuja todo quieto y no avanza ningún programa
      if (!this.intro.shown) { this.intro.shown = true; this.cb.onIntro?.({ text: this.intro.text, lines: this.introLines() }); }
      for (const sp of this.sprites) sp.stepAnim(false);
      this.updateCamera();
      if (draw) this.render();
      return;
    }
    if (this.running && this.levelSeq) {
      // pasando de nivel: todo queda quieto mientras se ve la puerta
      this.stepLevelSeq();
      for (const sp of this.sprites) sp.stepAnim(false);
      this.updateCamera();
      if (draw) this.render();
      return;
    }
    if (this.running && this.pendingLevel !== null) {
      const i = this.pendingLevel;
      this.pendingLevel = null;
      this.enterLevel(i);
    }
    if (this.running) {
      this.stepPhysics();
      this.checkHits();
      this.dropLostShots();
    }
    for (const sp of this.sprites) sp.stepAnim(this.running);
    this.stepParticles();
    this.updateCamera();
    if (draw) this.render();
    if (this.running) {
      const w = this.waiters;
      this.waiters = [];
      for (const x of w) (x.s.deleted ? x.rej(STOP) : x.res());
    }
  }

  updateCamera() {
    if (this.followed && !this.followed.deleted) {
      const w = this.world;
      const tx = clamp(this.followed.x, w.minX + W / 2, w.maxX - W / 2);
      const ty = clamp(this.followed.y, w.minY + H / 2, w.maxY - H / 2);
      this.cam.x += (tx - this.cam.x) * 0.15;
      this.cam.y += (ty - this.cam.y) * 0.15;
    } else if (!this.running && !this.halted) {
      const { min, max } = this.zoomRange;
      if (this.editZoom < min || this.editZoom > max) this.editZoom = clamp(this.editZoom, min, max);
      this.panTo(this.editCam.x, this.editCam.y);
      this.cam.x = this.editCam.x; this.cam.y = this.editCam.y;
    }
  }

  /** Centro de lo que se está viendo en el modo edición (para poner ahí los objetos nuevos). */
  viewCenter() {
    const z = this.editZoom;
    return { x: Math.round(this.editCam.x - W / 2 + W / (2 * z)), y: Math.round(this.editCam.y + H / 2 - H / (2 * z)) };
  }

  /** Mueve la vista del modo edición sin salirse del escenario. */
  panTo(x, y) {
    // editCam: esquina de arriba a la izquierda de la vista, contada desde la pantalla inicial
    const b = this.baseWorld, z = this.editZoom;
    const fit = (v, lo, hi) => (hi >= lo ? clamp(v, lo, hi) : (lo + hi) / 2); // si sobra lugar, queda centrado
    this.editCam.x = fit(x, b.minX + W / 2, b.maxX + W / 2 - W / z);
    this.editCam.y = fit(y, b.minY - H / 2 + H / z, b.maxY - H / 2);
  }

  stepPhysics() {
    const w = this.world;
    // objetos sin física que tienen velocidad se mueven primero (así llevan a los que están arriba)
    for (const s of this.sprites) if (!s.physics && (s.vx || s.vy)) s.setPos(s.x + s.vx, s.y + s.vy);
    const solids = this.sprites.filter((s) => s.solid && s.visible && !s.deleted);
    // las cajas que caen se apoyan también sobre los personajes (no los atraviesan)
    const chars = this.sprites.filter((s) => s.physics && !s.solid && s.visible && !s.deleted && !s.isShot);
    // cuánto se movió cada plataforma desde el cuadro anterior (con velocidad, deslizar, ir a…)
    for (const p of solids) {
      const m = p._lastPhys;
      p._moved = m && m.run === this.runId ? { x: p.x - m.x, y: p.y - m.y } : { x: 0, y: 0 };
      if (Math.abs(p._moved.x) > 60 || Math.abs(p._moved.y) > 60) p._moved = { x: 0, y: 0 }; // saltó de lugar
    }
    for (const s of this.sprites) {
      if (!s.physics || s.deleted) continue;
      if (s._held) { s.vx = 0; s.vy = 0; s.onGround = false; continue; } // la tiene agarrada el dedo
      s._carry = null;
      s.onIce = false;
      const { hw, hh } = s.ext;
      const prevBottom = s.y - hh, wasOnGround = s.onGround;
      // en el primer cuadro, si quedó medio hundido en un piso (lo pusieron un poco bajo), se apoya arriba
      const first = s._physRun !== this.runId;
      s._physRun = this.runId;
      s.vy = clamp(s.vy - s.gravity * AIR_PACE, -40, 40);
      s.vx = clamp(s.vx, -40, 40);
      let nx = s.x + s.vx;
      let ny = s.y + s.vy * AIR_PACE;
      s.onGround = false;
      if (ny - hh <= w.minY) {
        ny = w.minY + hh;
        s.vy = Math.abs(s.vy) > 2.5 ? -s.vy * s.bounciness : 0;
        s.onGround = true;
      }
      if (ny + hh >= w.maxY) { ny = w.maxY - hh; s.vy = -Math.abs(s.vy) * s.bounciness; }
      if (nx - hw <= w.minX) { nx = w.minX + hw; s.vx = Math.abs(s.vx) * s.bounciness; }
      if (nx + hw >= w.maxX) { nx = w.maxX - hw; s.vx = -Math.abs(s.vx) * s.bounciness; }
      for (const p of s.pushable ? solids.concat(chars) : solids) {
        if (p === s) continue;
        const pb = p.bbox();
        const mv = p.physics || !p._moved ? { x: 0, y: 0 } : p._moved;
        // se compara con donde estaba la plataforma antes de moverse en este cuadro
        const overlapX = nx + hw * 0.7 > pb.l - mv.x && nx - hw * 0.7 < pb.r - mv.x;
        if (!overlapX) continue;
        // aterrizar arriba de la plataforma (y viajar con ella si se mueve)
        // (si la plataforma baja, el que estaba parado baja pegado a ella)
        const drop = wasOnGround ? Math.max(0, -mv.y) : 0;
        if (s.vy <= 0 && (prevBottom >= pb.t - mv.y - 1 || (first && s.y > pb.t)) && ny - hh <= pb.t + drop) {
          ny = pb.t + hh;
          s.vy = Math.abs(s.vy) > 2.5 ? -s.vy * s.bounciness : 0;
          s.onGround = true;
          if (p.slippery) s.onIce = true;
          if (mv.x) { nx += mv.x; s._carry = { x: mv.x }; }
        } else if (s.vy > 0 && s.y + hh <= pb.b + 1 && ny + hh >= pb.b) {
          // golpe de cabeza
          ny = pb.b - hh;
          s.vy = 0;
        }
      }
      if (nx !== s.x && !s.pushable) nx = this.pushBoxes(s, nx, ny, hw, hh, solids);
      nx = this.blockWalls(s, nx, ny, hw, hh, solids);
      // en el hielo casi no hay rozamiento: sigue de largo un rato
      if (s.onGround) s.vx *= s.onIce ? 0.95 : 1 - s.friction;
      if (Math.abs(s.vx) < 0.05) s.vx = 0;
      s.setPos(nx, ny);
    }
    for (const p of solids) p._lastPhys = { x: p.x, y: p.y, run: this.runId };
  }

  /**
   * Lleva la caja que se arrastra hacia (tx, ty) de a pasitos, sin meterla en pisos, paredes,
   * otras cajas ni personajes, y sin sacarla del mundo (lo que ya tocaba no la frena).
   */
  moveHeld(p, tx, ty) {
    const { hw, hh } = p.ext, w = this.world, m = 3;
    tx = clamp(tx, w.minX + hw, w.maxX - hw);
    ty = clamp(ty, w.minY + hh, w.maxY - hh);
    const others = this.sprites.filter((o) => o !== p && (o.solid || o.physics) && o.visible && !o.deleted && !o.isShot);
    const at = (x, y) => ({ l: x - hw + m, r: x + hw - m, b: y - hh + m, t: y + hh - m });
    const hit = (a, b) => a.l < b.r && a.r > b.l && a.b < b.t && a.t > b.b;
    const fits = (x, y) => {
      const now = at(p.x, p.y), next = at(x, y);
      return !others.some((o) => { const b = o.bbox(); return hit(next, b) && !hit(now, b); });
    };
    for (let i = 0; i < 60; i++) {
      const dx = clamp(tx - p.x, -6, 6), dy = clamp(ty - p.y, -6, 6);
      let moved = false;
      if (Math.abs(dx) >= 0.5 && fits(p.x + dx, p.y)) { p.setPos(p.x + dx, p.y); moved = true; }
      if (Math.abs(dy) >= 0.5 && fits(p.x, p.y + dy)) { p.setPos(p.x, p.y + dy); moved = true; }
      if (!moved) break;
    }
    p.vx = 0; p.vy = 0;
  }

  /** ¿Se puede correr la caja a x sin meterse en otro piso, pared o caja, ni salirse del mundo? */
  boxFits(p, x, solids) {
    const { hw, hh } = p.ext, w = this.world, m = 3;
    if (x - hw < w.minX || x + hw > w.maxX) return false;
    const at = (cx) => ({ l: cx - hw + m, r: cx + hw - m, b: p.y - hh + m, t: p.y + hh - m });
    const hit = (a, b) => a.l < b.r && a.r > b.l && a.b < b.t && a.t > b.b;
    const now = at(p.x), next = at(x);
    // lo que ya estaba tocando (por ejemplo el piso donde está apoyada) no la frena
    return !solids.some((o) => o !== p && hit(next, o.bbox()) && !hit(now, o.bbox()));
  }

  /**
   * Un personaje con física que camina contra una caja empujable la corre
   * (y la caja pasa a tener gravedad, así se cae si se queda sin piso).
   * Si la caja no puede moverse, el personaje se frena contra ella.
   */
  pushBoxes(s, nx, ny, hw, hh, solids) {
    const dir = Math.sign(nx - s.x), side = hw * 0.7;
    for (const p of solids) {
      if (!p.pushable || p === s) continue;
      const pb = p.bbox();
      // solo de costado: no cuenta si está parado arriba o la toca con la cabeza
      if (ny - hh >= pb.t - 4 || ny + hh <= pb.b + 4) continue;
      // tiene que estar entrando por el lado hacia donde camina
      if (dir > 0 ? !(s.x < p.x && nx + side > pb.l) : !(s.x > p.x && nx - side < pb.r)) continue;
      const need = dir > 0 ? nx + side - pb.l : nx - side - pb.r;
      // empujar cuesta: la caja avanza un poco más lento que el que camina
      const d = need * 0.6;
      if (Math.abs(d) > 0.01 && this.boxFits(p, p.x + d, solids)) {
        p.setPos(p.x + d, p.y);
        if (!p.physics) { p.enablePhysics(1); p.friction = 1; }
      }
      const edge = dir > 0 ? p.bbox().l - side : p.bbox().r + side;
      nx = dir > 0 ? Math.min(nx, edge) : Math.max(nx, edge);
      if (Math.sign(s.vx) === dir) s.vx = 0;
    }
    return nx;
  }

  /**
   * Las paredes no se atraviesan: además de pararse arriba o chocarlas con la cabeza, frenan de
   * costado al que llega caminando o saltando (y si quedó metido, lo sacan por el lado más cercano).
   */
  blockWalls(s, nx, ny, hw, hh, solids) {
    const side = hw * 0.7;
    for (const p of solids) {
      if (!p.wall || p === s) continue;
      const pb = p.bbox();
      // solo de costado: no cuenta si está parado arriba o la toca con la cabeza
      if (ny - hh >= pb.t - 2 || ny + hh <= pb.b + 2) continue;
      if (nx + side <= pb.l || nx - side >= pb.r) continue;
      if (s.x < p.x) { nx = Math.min(nx, pb.l - side); if (s.vx > 0) s.vx = 0; }
      else { nx = Math.max(nx, pb.r + side); if (s.vx < 0) s.vx = 0; }
    }
    return nx;
  }

  dropLostShots() {
    const v = this.view, m = 80;
    for (const s of [...this.sprites]) {
      if (s.isShot && (s.x < v.minX - m || s.x > v.maxX + m || s.y < v.minY - m || s.y > v.maxY + m)) this.removeSprite(s);
    }
  }

  checkHits() {
    for (const s of [...this.sprites]) {
      if (s.deleted) continue;
      const evs = this.handlers.get(s.templateId);
      if (!evs) continue;
      for (const ev of evs.keys()) {
        if (!ev.startsWith('hit:')) continue;
        const t = ev.slice(4);
        const now = s.touching(t);
        const before = s.hitState.get(t) || false;
        s.hitState.set(t, now);
        if (now && !before) this.fire(ev, () => true, s);
      }
    }
  }

  stepParticles() {
    for (const p of this.particles) {
      p.vy -= p.g; p.x += p.vx; p.y += p.vy; p.life -= p.decay;
    }
    this.particles = this.particles.filter((p) => p.life > 0);
    if (this.particles.length > 1500) this.particles.splice(0, this.particles.length - 1500);
  }

  // ---------- dibujo ----------
  drawSprite(c, s, onPen = false) {
    let fs = (BASE_FONT * s.size) / 100;
    c.save();
    if (onPen) this.penTransform(c);
    c.translate(W / 2 + s.x, H / 2 - s.y);
    const now = performance.now();
    // la piña: el luchador se estira un poquito hacia adelante
    if (!onPen && now < (s._punchUntil || 0)) c.scale(1.12, 1.12);
    const prof = s.profile;
    if (s.rotation === 'all') c.rotate(((s.dir - 90) * Math.PI) / 180);
    else if (s.rotation === 'lr' && (s.anim.facing < 0) !== LEFT_FACING.has(s.costumes[s.costume])) c.scale(-1, 1);
    c.globalAlpha = 1 - clamp(s.effects.ghost, 0, 100) / 100;
    const f = [];
    if (s.effects.color) f.push(`hue-rotate(${(s.effects.color * 3.6) % 360}deg)`);
    // un golpe recibido lo hace brillar un instante
    const bright = s.effects.brightness + (!onPen && now < (s._hurtUntil || 0) ? 60 : 0);
    if (bright) f.push(`brightness(${clamp(100 + bright, 0, 300)}%)`);
    if (f.length) c.filter = f.join(' ');
    // mientras cambia de tamaño (latidos, crecer) se achica una imagen ya hecha en vez de dibujar una por cuadro
    if (s._drawnSize !== undefined && s._drawnSize !== s.size) s._resizing = now + 400;
    s._drawnSize = s.size;
    if (now < (s._resizing || 0)) {
      const big = 2 ** (Math.ceil(Math.log2(fs) * 2) / 2);
      c.scale(fs / big, fs / big);
      fs = big;
    }
    if (s.art) {
      drawArtCached(c, s.costumes[s.costume], fs, performance.now() / 1000 + (s.seed || 0), s.sw, s.sh);
      c.restore();
      return;
    }
    if (prof) {
      c.scale(0.92, 0.92);
      drawBody(c, prof, fs, s.costumes[s.costume], s.anim);
      c.restore();
      return;
    }
    const st = s.stretch; // la puerta estirada: el emoji se agranda a lo largo y a lo alto
    if (st) c.scale(st.includes('w') ? s.sw : 1, st.includes('h') ? s.sh : 1);
    // el emoji (con su sombrita suave, para que no parezca pegado al fondo) se dibuja una vez y se pega como imagen
    const em = s.costumes[s.costume] ?? '❓';
    if (drawCritter(c, em, fs, s.anim, now / 1000 + s.seed, s.rotation === 'all')) { c.restore(); return; }
    const q = scaleOf(c), side = fs * 1.7;
    const alive = isLiving(em);
    if (alive) { // los personajes se hamacan al caminar y respiran cuando están quietos
      const a = s.anim, k = Math.abs(Math.sin(a.phase)) * a.amt, br = Math.sin(a.t * 3 + s.seed) * 0.015 * (1 - a.amt);
      if (s.rotation !== 'all') c.rotate(Math.sin(a.phase) * 0.09 * a.amt);
      c.translate(0, fs * 0.42); c.scale(1 - k * 0.03 - br, 1 + k * 0.05 + br); c.translate(0, -fs * 0.42);
    }
    const cv = bitmapCached(`emoji|${em}|${fs.toFixed(2)}|${q}|${onPen ? 0 : 1}`, Math.ceil(side * q), Math.ceil(side * q), (o) => {
      o.scale(q, q);
      o.translate(side / 2, side / 2);
      if (alive) { o.setTransform(1, 0, 0, 1, 0, 0); drawSticker(o, em, (side * q) / 2, (side * q) / 2, fs * q); return; }
      if (!onPen) { o.shadowColor = 'rgba(20,20,60,.28)'; o.shadowBlur = fs * 0.12 * q; o.shadowOffsetY = fs * 0.05 * q; }
      o.font = `${fs}px ${EMOJI_FONT}`;
      o.textAlign = 'center';
      o.textBaseline = 'middle';
      o.fillStyle = '#222';
      o.fillText(em, 0, fs * 0.06);
    });
    c.drawImage(cv, -side / 2, -side / 2, side, side);
    c.restore();
  }

  /** La puerta abriéndose: el hueco con luz, el personaje que entra y la hoja de la puerta que gira. */
  drawDoorScene(c, q) {
    const d = q.door, who = q.who && !q.who.deleted && q.who.visible ? q.who : null;
    const { hw, hh } = d.ext, sw = q.swing || 0;
    const x = W / 2 + d.x, y = H / 2 - d.y;
    if (q.isDoor && sw > 0) {
      // el hueco de la puerta: oscuro con luz dorada que viene del otro nivel
      const w = hw * 1.5, h = hh * 1.85;
      c.save();
      c.beginPath(); c.roundRect(x - w / 2, y - h / 2, w, h, [w * 0.25, w * 0.25, 2, 2]);
      const g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
      g.addColorStop(0, '#2a1a0f'); g.addColorStop(1, '#120a05');
      c.fillStyle = g; c.fill();
      c.clip();
      const r = c.createRadialGradient(x, y + h * 0.15, 2, x, y + h * 0.15, h * 0.75);
      r.addColorStop(0, `rgba(255, 236, 150, ${0.95 * sw})`); r.addColorStop(0.5, `rgba(255, 196, 80, ${0.45 * sw})`); r.addColorStop(1, 'rgba(255, 170, 40, 0)');
      c.fillStyle = r; c.fillRect(x - w, y - h, w * 2, h * 2);
      c.restore();
    }
    if (who) {
      const ghost = who.effects.ghost, size = who.size, f = q.fade || 0;
      who.effects.ghost = Math.max(ghost, f * 100);
      who.size = size * (1 - 0.25 * f);
      this.drawSprite(c, who);
      who.effects.ghost = ghost; who.size = size;
    }
    if (!q.isDoor || sw <= 0) { this.drawSprite(c, d); return; }
    // la hoja gira sobre la bisagra de la izquierda (se ve cada vez más angosta)
    c.save();
    c.translate(x - hw, y);
    c.transform(1 - 0.82 * sw, -0.12 * sw, 0, 1, 0, 0);
    c.translate(-(x - hw), -y);
    this.drawSprite(c, d);
    c.restore();
  }

  /** Cortina circular de la transición entre niveles (se cierra sobre la puerta y se abre en el nivel nuevo). */
  drawIris(c) {
    const ir = this.iris;
    let k = ir.k, cx = W / 2 + ir.x - this.cam.x, cy = H / 2 - ir.y + this.cam.y;
    if (ir.opening != null) {
      const t = (performance.now() - ir.opening) / 600;
      if (t >= 1) { this.iris = null; return; }
      k = t * t * (3 - 2 * t);
      cx = W / 2; cy = H / 2;
    }
    const R = Math.hypot(W, H) * (ir.opening != null ? 0.6 : 1.1) * k;
    c.save();
    c.fillStyle = '#16123a';
    c.beginPath();
    c.rect(0, 0, W, H);
    if (R > 0.5) c.arc(cx, cy, R, 0, Math.PI * 2, true);
    c.fill('evenodd');
    if (R > 0.5) {
      c.strokeStyle = 'rgba(255, 217, 61, .85)'; c.lineWidth = 5;
      c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
  }

  /** Barra de energía arriba de los luchadores (y de los que aguantan varios golpes). */
  drawHpBar(c, s) {
    const { hw, hh } = s.ext;
    const w = Math.max(44, Math.min(90, hw * 2)), h = 9;
    const x = W / 2 + s.x - w / 2, y = H / 2 - s.y - hh - 16;
    const k = clamp(s.hp / s.hpMax, 0, 1);
    c.save();
    c.fillStyle = 'rgba(20,20,40,.55)';
    c.beginPath(); c.roundRect(x - 2, y - 2, w + 4, h + 4, 7); c.fill();
    if (k > 0) {
      const g = c.createLinearGradient(0, y, 0, y + h);
      const [a, b] = k > 0.5 ? ['#7dff8a', '#22b84a'] : k > 0.25 ? ['#ffe066', '#f2a100'] : ['#ff8a8a', '#e0253a'];
      g.addColorStop(0, a); g.addColorStop(1, b);
      c.fillStyle = g;
      c.beginPath(); c.roundRect(x, y, w * k, h, 5); c.fill();
      c.fillStyle = 'rgba(255,255,255,.45)';
      c.beginPath(); c.roundRect(x + 2, y + 1, Math.max(0, w * k - 4), 3, 2); c.fill();
    }
    if (s.isFighter) {
      c.font = 'bold 11px Nunito, system-ui, sans-serif';
      c.textAlign = 'center'; c.textBaseline = 'bottom';
      c.lineWidth = 3; c.strokeStyle = 'rgba(20,20,40,.7)'; c.strokeText(s.name, x + w / 2, y - 3);
      c.fillStyle = '#fff'; c.fillText(s.name, x + w / 2, y - 3);
    }
    c.restore();
  }

  drawBubble(c, s) {
    const text = s.sayText;
    c.save();
    c.font = 'bold 14px Nunito, system-ui, sans-serif';
    const words = text.split(' ');
    const lines = [];
    let line = '';
    for (const wd of words) {
      const t = line ? line + ' ' + wd : wd;
      if (c.measureText(t).width > 150 && line) { lines.push(line); line = wd; } else line = t;
    }
    lines.push(line);
    const bw = Math.max(40, ...lines.map((l) => c.measureText(l).width)) + 20;
    const bh = lines.length * 18 + 14;
    const { hw, hh } = s.ext;
    let bx = W / 2 + s.x + hw * 0.5;
    let by = H / 2 - s.y - hh - bh - 6;
    bx = clamp(bx, this.cam.x + 4, this.cam.x + W - bw - 4);
    by = Math.max(4 - this.cam.y, by);
    c.fillStyle = '#fff';
    c.strokeStyle = '#b8bed6';
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(bx, by, bw, bh, 12);
    c.fill(); c.stroke();
    if (!s.sayThink) {
      c.beginPath();
      c.moveTo(bx + 12, by + bh - 1); c.lineTo(bx + 4, by + bh + 10); c.lineTo(bx + 24, by + bh - 1);
      c.fill();
    } else {
      c.beginPath(); c.arc(bx + 8, by + bh + 8, 4, 0, Math.PI * 2); c.fill(); c.stroke();
    }
    c.fillStyle = '#333';
    c.textBaseline = 'top';
    lines.forEach((l, i) => c.fillText(l, bx + 10, by + 8 + i * 18));
    c.restore();
  }

  render() {
    const cv = this.canvas;
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const cw = Math.round(cv.clientWidth * dpr), ch = Math.round(cv.clientHeight * dpr);
    if (!cw || !ch) return;
    if (cv.width !== cw || cv.height !== ch) { cv.width = cw; cv.height = ch; }
    const c = this.ctx;
    const k = cw / W;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, cw, ch);
    c.setTransform(k, 0, 0, k, 0, 0);

    // fondo (con desplazamiento tipo "parallax" si la cámara se mueve)
    const bg = getBackground(this.background);
    if ((this.cam.x || this.cam.y) && !isImageBg(this.background)) {
      const ox = ((-this.cam.x * 0.5) % W + W) % W;
      c.drawImage(bg, ox - W, 0, W, H);
      c.drawImage(bg, ox, 0, W, H);
    } else c.drawImage(bg, 0, 0, W, H);

    c.save();
    let sx = 0, sy = 0;
    if (this.shakeMag > 0.3) {
      sx = (Math.random() - 0.5) * this.shakeMag; sy = (Math.random() - 0.5) * this.shakeMag;
      this.shakeMag *= 0.88;
    } else this.shakeMag = 0;
    const z = this.zoom;
    if (z !== 1) {
      c.scale(z, z);
      if (z < 1) { // alejada: se ve todo el escenario y un borde suave alrededor
        const b = this.baseWorld;
        c.fillStyle = 'rgba(30,30,70,0.35)';
        c.fillRect(0, 0, W / z, H / z);
        c.save();
        c.translate(-this.cam.x, this.cam.y);
        const bx = W / 2 + b.minX, by = H / 2 - b.maxY, bw = b.maxX - b.minX, bh = b.maxY - b.minY;
        for (let x = bx; x < bx + bw; x += W) for (let y = by; y < by + bh; y += H) c.drawImage(bg, x, y, W, H);
        c.restore();
      }
    }
    c.translate(-this.cam.x + sx, this.cam.y + sy);
    if (this.penUsed) { const b = this.baseWorld; c.drawImage(this.pen, W / 2 + b.minX, H / 2 - b.maxY, b.maxX - b.minX, b.maxY - b.minY); }
    const seq = this.levelSeq;
    // lo que queda fuera de la pantalla no se dibuja (en los mundos grandes es casi todo)
    // (con zoom z, en pantalla x = z·(W/2 + x - cam.x) e y = z·(H/2 - y + cam.y))
    const vx0 = this.cam.x - W / 2 - 60, vx1 = this.cam.x - W / 2 + W / z + 60;
    const vy0 = this.cam.y + H / 2 - H / z - 60, vy1 = this.cam.y + H / 2 + 60;
    const onScreen = (s) => { const b = s.bbox(); return b.r >= vx0 && b.l <= vx1 && b.t >= vy0 && b.b <= vy1; };
    for (const s of this.sprites) {
      if (!s.visible || !onScreen(s)) continue;
      if (seq && s === seq.who && seq.door) continue; // se dibuja junto con la puerta
      if (seq && s === seq.door) this.drawDoorScene(c, seq);
      else this.drawSprite(c, s);
    }
    for (const s of this.sprites) if (s.visible && s.hpMax) this.drawHpBar(c, s);

    // selección en modo edición
    if (!this.running && !this.halted && this.selectedId) {
      const s = this.sprites.find((x) => x.templateId === this.selectedId);
      if (s) {
        const { hw, hh } = s.ext;
        c.strokeStyle = 'rgba(77,97,255,0.8)';
        c.setLineDash([6, 4]);
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(W / 2 + s.x - hw - 6, H / 2 - s.y - hh - 6, hw * 2 + 12, hh * 2 + 12, 10);
        c.stroke();
        c.setLineDash([]);
        // manijas para estirar los pisos
        const k = 1 / this.zoom;
        for (const h of this.stretchHandles()) {
          const side = h.edge === 'l' || h.edge === 'r';
          const hx = W / 2 + h.x + (h.edge === 'r' ? 6 : h.edge === 'l' ? -6 : 0);
          const hy = H / 2 - h.y + (h.edge === 'b' ? 6 : h.edge === 't' ? -6 : 0);
          const w = (side ? 12 : 26) * k, hgt = (side ? 26 : 12) * k;
          c.fillStyle = '#fff'; c.strokeStyle = '#4d61ff'; c.lineWidth = 2.5 * k;
          c.beginPath(); c.roundRect(hx - w / 2, hy - hgt / 2, w, hgt, 6 * k); c.fill(); c.stroke();
          c.strokeStyle = 'rgba(77,97,255,.55)'; c.lineWidth = 1.5 * k;
          c.beginPath();
          if (side) { c.moveTo(hx, hy - 6 * k); c.lineTo(hx, hy + 6 * k); } else { c.moveTo(hx - 6 * k, hy); c.lineTo(hx + 6 * k, hy); }
          c.stroke();
        }
      }
    }

    const sparkQ = scaleOf(c);
    for (const p of this.particles) {
      c.globalAlpha = clamp(p.life, 0, 1);
      if (p.emoji) {
        // escribir un emoji en un tamaño nuevo es lentísimo (cada brillito tiene el suyo): se dibuja uno y se achica
        const side = SPARK * 1.7;
        const cv = bitmapCached(`chispa|${p.emoji}|${sparkQ}`, Math.ceil(side * sparkQ), Math.ceil(side * sparkQ), (o) => {
          o.scale(sparkQ, sparkQ);
          o.font = `${SPARK}px ${EMOJI_FONT}`;
          o.textAlign = 'center'; o.textBaseline = 'middle';
          o.fillStyle = '#222';
          o.fillText(p.emoji, side / 2, side / 2);
        });
        const d = p.size * 1.7;
        c.drawImage(cv, W / 2 + p.x - d / 2, H / 2 - p.y - d / 2, d, d);
      } else {
        c.fillStyle = p.color;
        c.save();
        c.translate(W / 2 + p.x, H / 2 - p.y);
        c.rotate(p.life * (p.spin || 0));
        c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        c.restore();
      }
    }
    c.globalAlpha = 1;
    for (const s of this.sprites) if (s.visible && s.sayText) this.drawBubble(c, s);
    c.restore();

    // HUD
    this.drawHud(c);
    if (!this.running && !this.halted && (this.bigWorld || this.editZoom !== 1)) this.drawMiniMap(c);

    if (this.flashColor && performance.now() < this.flashUntil) {
      c.globalAlpha = (this.flashUntil - performance.now()) / 250 * 0.6;
      c.fillStyle = this.flashColor;
      c.fillRect(0, 0, W, H);
      c.globalAlpha = 1;
    }

    if (this.iris) this.drawIris(c);

    if (this.banner) {
      if (performance.now() > this.banner.until) this.banner = null;
      else {
        c.save();
        c.fillStyle = 'rgba(20,20,50,0.55)';
        c.fillRect(0, H / 2 - 45, W, 90);
        c.font = '900 40px Nunito, system-ui, sans-serif';
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.lineWidth = 6; c.strokeStyle = '#1b1b3a';
        c.strokeText(this.banner.text, W / 2, H / 2 + 2);
        c.fillStyle = this.banner.color;
        c.fillText(this.banner.text, W / 2, H / 2 + 2);
        c.restore();
      }
    }
  }

  /** Mapita abajo a la derecha: todo el escenario, la parte que se ve y dónde está cada objeto. */
  drawMiniMap(c) {
    const b = this.baseWorld, ww = b.maxX - b.minX, wh = b.maxY - b.minY;
    const k = Math.min(110 / ww, 70 / wh);
    const mw = ww * k, mh = wh * k, mx = W - mw - 10, my = H - mh - 10;
    c.save();
    c.fillStyle = 'rgba(20,20,50,0.45)';
    c.beginPath(); c.roundRect(mx - 3, my - 3, mw + 6, mh + 6, 6); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.fillRect(mx, my, mw, mh);
    c.fillStyle = '#ffd93d';
    for (const s of this.sprites) {
      if (!s.visible) continue;
      c.beginPath(); c.arc(mx + (s.x - b.minX) * k, my + (b.maxY - s.y) * k, 2, 0, Math.PI * 2); c.fill();
    }
    c.strokeStyle = '#fff'; c.lineWidth = 1.5;
    const z = this.zoom;
    c.strokeRect(mx + (this.cam.x - W / 2 - b.minX) * k, my + (b.maxY - H / 2 - this.cam.y) * k, (W / z) * k, (H / z) * k);
    c.restore();
  }

  drawHud(c) {
    c.save();
    c.font = 'bold 13px Nunito, system-ui, sans-serif';
    c.textBaseline = 'middle';
    let y = 8;
    for (const [k, v] of Object.entries(this.vars)) {
      const label = `${k}: `, val = fmt(v);
      const w1 = c.measureText(label).width, w2 = Math.max(20, c.measureText(val).width + 12);
      c.fillStyle = 'rgba(255,255,255,0.9)';
      c.beginPath(); c.roundRect(8, y, w1 + w2 + 16, 24, 8); c.fill();
      c.fillStyle = '#444'; c.fillText(label, 14, y + 12);
      c.fillStyle = '#FF8C1A';
      c.beginPath(); c.roundRect(14 + w1, y + 3, w2, 18, 6); c.fill();
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.fillText(val, 14 + w1 + w2 / 2, y + 12); c.textAlign = 'left';
      y += 28;
      if (y > H - 30) break;
    }
    const right = [];
    if (this.hud.score) right.push(`⭐ ${fmt(this.score)}`);
    if (this.hud.lives) right.push(this.lives > 0 && this.lives <= 6 ? '❤️'.repeat(this.lives) : `❤️ ${fmt(this.lives)}`);
    if (this.hud.level) right.push(`🏁 Nivel ${fmt(this.level)}`);
    c.font = `900 18px Nunito, system-ui, ${EMOJI_FONT}`;
    c.textAlign = 'right';
    right.forEach((t, i) => {
      const w = c.measureText(t).width + 18;
      c.fillStyle = 'rgba(20,20,50,0.55)';
      c.beginPath(); c.roundRect(W - 8 - w, 8 + i * 32, w, 28, 10); c.fill();
      c.fillStyle = '#fff';
      c.fillText(t, W - 17, 23 + i * 32);
    });
    c.restore();
  }

  snapshot(width = 240) {
    const cv = document.createElement('canvas');
    cv.width = width; cv.height = Math.round((width * H) / W);
    const c = cv.getContext('2d');
    c.drawImage(this.canvas, 0, 0, cv.width, cv.height);
    try { return cv.toDataURL('image/jpeg', 0.7); } catch { return null; }
  }
}
