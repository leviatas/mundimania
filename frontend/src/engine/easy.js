// Comportamientos completos de los "súper bloques" del modo Fácil.
// Cada función es un programa entero (por ejemplo "me muevo con las flechas")
// que corre en el objeto s. Los valores que llegan de los bloques pueden venir
// de un proyecto ajeno: siempre se validan y lo desconocido se ignora.
import { playSound } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, def, lo, hi) => { const n = Number(v); return clamp(Number.isFinite(n) ? n : def, lo, hi); };
const rand = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rand(a, b + 1));

/** Preguntas para los juegos didácticos. */
export function makeQuestion(topic) {
  switch (topic) {
    case 'sub': { const a = ri(2, 20), b = ri(1, a); return { q: `¿Cuánto es ${a} − ${b}?`, a: String(a - b) }; }
    case 'mul': { const a = ri(2, 10), b = ri(1, 10); return { q: `¿Cuánto es ${a} × ${b}?`, a: String(a * b) }; }
    case 'div': { const b = ri(2, 10), r = ri(1, 10); return { q: `¿Cuánto es ${b * r} ÷ ${b}?`, a: String(r) }; }
    case 'next': { const st = ri(1, 30), k = ri(2, 5); return { q: `¿Qué número sigue? ${st}, ${st + k}, ${st + 2 * k}, …`, a: String(st + 3 * k) }; }
    case 'double': { const a = ri(2, 50); return { q: `¿Cuál es el doble de ${a}?`, a: String(a * 2) }; }
    case 'spell': {
      const W = [['🐱', 'gato'], ['🐶', 'perro'], ['🌳', 'arbol'], ['☀️', 'sol'], ['🍎', 'manzana'], ['🐟', 'pez'], ['🏠', 'casa'], ['🌙', 'luna'], ['🐸', 'rana'], ['🍌', 'banana'], ['🚗', 'auto'], ['⭐', 'estrella']];
      const [e, w] = W[ri(0, W.length - 1)];
      return { q: `¿Cómo se escribe ${e}?`, a: w };
    }
    case 'count': { const n = ri(2, 9), e = ['⭐', '🍎', '🐟', '🎈', '🌸'][ri(0, 4)]; return { q: `¿Cuántos hay? ${e.repeat(n)}`, a: String(n) }; }
    default: { const a = ri(1, 10), b = ri(1, 10); return { q: `¿Cuánto es ${a} + ${b}?`, a: String(a + b) }; }
  }
}

export function createEasy(E, STOP) {
  const key = (k) => E.keys.has(k);
  /** ¿Se apretó la tecla desde la última vez que preguntó este objeto? (cuenta cada toque) */
  const tapped = (s, k) => {
    const n = E.keyTaps[k] || 0, seen = (s._taps ||= {});
    const was = seen[k] ?? n;
    seen[k] = n;
    return n > was;
  };
  const api = () => E.api;
  /** Un punto al azar dentro de lo que se ve, sin pegarse a los bordes. */
  const randomInView = (m = 30) => {
    const v = E.view, w = E.world;
    return {
      x: rand(Math.max(v.minX, w.minX) + m, Math.min(v.maxX, w.maxX) - m),
      y: rand(Math.max(v.minY, w.minY) + m, Math.min(v.maxY, w.maxY) - m),
    };
  };
  const face = (s, dx) => { if (dx && s.rotation !== 'all') s.dir = dx < 0 ? -90 : 90; };
  const overlap = (a, b) => a.l < b.r && a.r > b.l && a.b < b.t && a.t > b.b;
  /** ¿El objeto está metido en una pared? (las paredes frenan a los que caminan sin física) */
  const inWall = (s) => {
    const a = s.bbox(), m = 3;
    const box = { l: a.l + m, r: a.r - m, b: a.b + m, t: a.t - m };
    return E.withProp('wall').some((o) => o !== s && o.wall && o.visible && !o.deleted && overlap(box, o.bbox()));
  };
  /** Las cajas empujables que está pisando (de costado) el objeto. */
  const boxesHit = (s) => {
    const a = s.bbox(), m = 3;
    const box = { l: a.l + m, r: a.r - m, b: a.b + m, t: a.t - m };
    return E.withProp('pushable').filter((o) => o !== s && o.pushable && o.visible && !o.deleted && overlap(box, o.bbox()));
  };
  /** ¿La caja puede ocupar ese lugar? (sin paredes, otras cajas ni salirse del mundo) */
  const blockers = (o) => {
    const a = o.bbox(), m = 3;
    const box = { l: a.l + m, r: a.r - m, b: a.b + m, t: a.t - m };
    return [...E.withProp('wall'), ...E.withProp('pushable')].filter((p) => p !== o && (p.wall || p.pushable) && p.visible && !p.deleted && overlap(box, p.bbox()));
  };
  /** Corre en un eje lo que lo frene: paredes y cajas (las empujables se empujan si hay lugar). */
  const move1 = (s, ax, d) => {
    s[ax] += d;
    let ok = !inWall(s);
    if (ok) for (const o of boxesHit(s)) {
      const before = blockers(o);
      o[ax] += d;
      const a = o.bbox(), w = E.world;
      const out = a.l < w.minX || a.r > w.maxX || a.b < w.minY || a.t > w.maxY;
      // lo que la caja ya tocaba antes de moverse no la frena
      if (out || blockers(o).some((p) => !before.includes(p))) { o[ax] -= d; ok = false; }
    }
    if (!ok) s[ax] -= d;
  };
  /** Mueve de a un eje, sin atravesar paredes. */
  const step = (s, dx, dy) => {
    if (dx) move1(s, 'x', dx);
    if (dy) move1(s, 'y', dy);
  };

  /** Un golpe (de un luchador o de un disparo) a un objeto con energía. */
  function damage(o, n, dir) {
    if (!o.hpMax || o.hp <= 0 || o._safe || o.deleted) return;
    o.hp = Math.max(0, o.hp - n);
    playSound(o.hp > 0 ? 'tambor' : 'explosion');
    E.explode(o, '💥', 5);
    E.api.shake(4);
    if (o.physics) { o.vx = dir * 9; o.vy = 7; o.onGround = false; } else step(o, dir * 24, 0);
    o._hurtUntil = performance.now() + 250;
    if (o.hp > 0) return;
    if (o.isFighter) return; // el luchador se encarga de su propio K.O.
    api().addScore(1);
    E.explode(o, o.costumes[o.costume] || '💥', 14);
    if (o.isClone) E.removeSprite(o); else o.visible = false;
  }

  /** Desaparecer: los clones se borran; el original se esconde. */
  async function vanish(s) {
    if (s.isClone) { E.removeSprite(s); throw STOP; }
    s.visible = false;
  }

  /** Sube de a poquito (rápido al principio, suave al final), para los que no tienen física. */
  async function rise(s, dist) {
    const n = 20, ease = (k) => 1 - (1 - k) * (1 - k);
    for (let i = 1; i <= n; i++) { s.y += dist * (ease(i / n) - ease((i - 1) / n)); await s.frame(); }
  }

  async function blink(s, secs) {
    s._safe = true;
    const end = performance.now() + secs * 1000;
    try {
      while (performance.now() < end) {
        s.effects.ghost = Math.floor(performance.now() / 100) % 2 ? 70 : 0;
        await s.frame();
      }
    } finally {
      s.effects.ghost = 0;
      s._safe = false;
    }
  }

  // ---------- portales ----------
  // El que acaba de llegar por un portal no se vuelve a mandar enseguida: si no, al aparecer arriba del
  // otro portal lo mandaría de vuelta (y así para siempre). Tiene que salir y volver a entrar.
  const justPorted = (o) => performance.now() - (o._portedAt || -1e9) < 400;
  /** Lleva a o hasta el objeto dest (si dest tiene copias, a la más cercana que no sea él). */
  function sendTo(o, dest) {
    let best = null, bd = Infinity;
    for (const d of E.byTemplate(String(dest))) {
      if (d === o || !d.visible || d.deleted || d.isShot) continue;
      const dd = Math.hypot(d.x - o.x, d.y - o.y);
      if (dd < bd) { best = d; bd = dd; }
    }
    if (!best) return false;
    o.setPos(best.x, best.y);
    return true;
  }
  /** Teletransporta a o: a un objeto, a un lugar al azar ('_random_') o a x, y. */
  function portTo(o, dest, x, y) {
    if (dest === '_xy_') o.setPos(Number(x) || 0, Number(y) || 0);
    else if (dest === '_random_') {
      for (let i = 0; i < 40; i++) {
        const p = randomInView(40);
        o.setPos(p.x, p.y);
        if (!inWall(o)) break;
      }
    } else if (!sendTo(o, dest)) return false;
    o.vx = 0; o.vy = 0; o.onGround = false;
    o._portedAt = performance.now();
    return true;
  }

  /** Viaje por un portal, con campana y chispitas donde estaba y donde aparece. */
  function travel(o, dest, x, y) {
    if (justPorted(o)) return;
    const from = { x: o.x, y: o.y };
    if (!portTo(o, dest, x, y)) return;
    playSound('campana');
    E.explode(from, '✨', 10);
    E.explode(o, '✨', 10);
  }

  // ---------- acciones (al chocar / al tocarlo) ----------
  /** La copia de "target" que está chocando con s (para las acciones "👉 al otro"). */
  function otherTouching(s, target) {
    const a = s.bbox();
    let best = null, bd = Infinity;
    for (const o of E.sprites) {
      if (o === s || o.templateId !== target || !o.visible || o.deleted) continue;
      const b = o.bbox();
      const d = Math.hypot(o.x - s.x, o.y - s.y);
      if (a.l <= b.r + 6 && a.r >= b.l - 6 && a.b <= b.t + 6 && a.t >= b.b - 6 && d < bd) { best = o; bd = d; }
    }
    return best;
  }


  // ---------- pelea (compartido por la tarjeta y por los bloques) ----------
  function fighterSetup(s, hp) {
    s.isFighter = true;
    s.hpMax = s.hp = num(hp, 10, 1, 99);
  }
  /** Una piña hacia donde mira: le saca energía al que esté cerca (con espera entre piña y piña). */
  function punch(s) {
    if (s._ko || !s.visible || s.deleted) return; // el que quedó K.O. ya no pega
    const now = performance.now();
    if (now < (s._punchReady || 0)) return;
    s._punchReady = now + 380;
    s._punchUntil = now + 160; // el dibujo se estira un poquito (lo hace el motor)
    playSound('pop');
    const dir = s.dir < 0 ? -1 : 1, reach = s.ext.hw + 34;
    for (const o of [...E.sprites]) {
      if (o === s || !o.hpMax || o.hp <= 0 || !o.visible || o.deleted) continue;
      const dx = o.x - s.x;
      if (Math.abs(o.y - s.y) > s.ext.hh + o.ext.hh * 0.6) continue;
      if ((dx * dir >= -8) && Math.abs(dx) <= reach + o.ext.hw) damage(o, 1, dir);
    }
  }
  /** Un cuadro de la compu peleando: se acerca al rival más cercano y le pega. */
  function cpuStep(s) {
    s._ctrl = 'cpu';
    if (!s.physics) s.enablePhysics(1);
    const now = performance.now();
    const foes = E.sprites.filter((o) => o !== s && o.isFighter && o.hp > 0 && o.visible && !o.deleted);
    const t = foes.sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0];
    if (!t) return;
    const dx = t.x - s.x;
    face(s, dx);
    if (Math.abs(dx) > s.ext.hw + t.ext.hw + 14) s.vx = Math.sign(dx) * 3.2;
    else if (now > (s._think || 0)) { s._think = now + 500 + Math.random() * 400; punch(s); }
    if (t.y > s.y + 40 && s.onGround && Math.random() < 0.03) s.jump(17);
  }
  /** Sin energía: el luchador cae y, si queda uno solo en pie, se termina la pelea. */
  function knockOut(s) {
    if (s._ko) return;
    s._ko = true;
    E.explode(s, '💫', 16); s.visible = false;
    const alive = E.sprites.filter((o) => o.isFighter && o.hp > 0 && o.visible && !o.deleted);
    if (alive.length <= 1) {
      const w = alive[0];
      if (w && w._ctrl === 'cpu') { api().lose(); E.banner = { text: `💀 Ganó ${w.name}`, color: '#ff6b6b', until: Infinity }; }
      else { api().win(); if (w) E.banner = { text: `¡Ganó ${w.name}! 🏆`, color: '#ffd93d', until: Infinity }; }
    }
  }

  // ---------- preguntas ----------
  const norm = (x) => String(x ?? '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ');

  // ---------- "que el otro haga…" ----------
  /** La copia de target que está tocando a s; con '_any_', cualquier objeto que lo toque. */
  function touchingOne(s, target) {
    return otherTouching(s, String(target));
  }

  async function act(s, action, other = null) {
    if (action.endsWith('_other') || action === 'hurt_other_boom') {
      const o = other;
      if (!o) return;
      switch (action) {
        case 'hurt_other_boom':
        case 'hurt_other':
          if (!o._safe) {
            api().addLives(-1); playSound('perder'); E.api.shake(8);
            if (api().getLives() <= 0) { api().lose(); return; }
            if (o.physics) { o.vy = 9; o.vx = (o.x < s.x ? -1 : 1) * 7; o.onGround = false; }
            blink(o, 1.2).catch(() => {});
          }
          if (action === 'hurt_other_boom') {
            playSound('explosion'); E.explode(s, s.costumes[s.costume] || '💥', 14);
            return vanish(s);
          }
          return;
        case 'reset_other':
          playSound('pop'); E.explode(o, '💨', 8);
          o.setPos(o.home.x, o.home.y); o.vx = 0; o.vy = 0;
          blink(o, 0.6).catch(() => {});
          return;
        case 'bounce_other':
          playSound('salto');
          if (o.physics) { o.vy = 24; o.onGround = false; } else rise(o, 60).catch(() => {});
          return;
        case 'teleport_other': {
          playSound('campana'); E.explode(o, '✨', 10);
          for (let i = 0; i < 40; i++) {
            const p = randomInView(40);
            o.setPos(p.x, p.y);
            if (!o.touching(s.templateId) && !inWall(o)) break;
          }
          o.vx = 0; o.vy = 0;
          return;
        }
        case 'heal_other':
          playSound('moneda'); E.explode(s, '💚', 8);
          if (o.hpMax) o.hp = Math.min(o.hpMax, o.hp + 3); else api().addLives(1);
          return vanish(s);
        default: return;
      }
    }
    switch (action) {
      case 'life':
        api().addLives(1); playSound('moneda'); E.explode(s, '💖', 8);
        return vanish(s);
      case 'coin':
        api().addScore(1); playSound('moneda'); E.explode(s, '✨', 8);
        return vanish(s);
      case 'coin_move': {
        api().addScore(1); playSound('moneda'); E.explode(s, '✨', 8);
        const p = randomInView(50);
        s.setPos(p.x, p.y); s.vx = 0; s.vy = 0;
        return;
      }
      case 'zap':
        api().addScore(1);
      // falls through
      case 'explode':
        playSound('explosion'); E.explode(s, s.costumes[s.costume] || '💥', 14); E.api.shake(6);
        return vanish(s);
      case 'hurt':
        if (s._safe) return;
        api().addLives(-1); playSound('perder'); E.api.shake(8);
        if (api().getLives() <= 0) { api().lose(); return; }
        return blink(s, 1.2);
      case 'reset':
        playSound('pop');
        s.setPos(s.home.x, s.home.y); s.vx = 0; s.vy = 0;
        return blink(s, 0.6);
      case 'win': E.explode(s, '🌟', 18); api().win(); return;
      case 'next': {
        // la puerta se abre, el personaje entra y se cierra (si el que tiene la tarjeta es el personaje, la puerta es el otro)
        const [door, who] = other && s.physics && !other.physics ? [other, s] : [s, other];
        api().nextLevel(door, who);
        return;
      }
      case 'lose': api().lose(); return;
      case 'hello': playSound('pop'); await s.sayFor('¡Hola!', 1.5); return;
      case 'superjump':
        playSound('salto');
        if (!s.physics) s.enablePhysics(1);
        s.vy = 24; s.onGround = false;
        return;
      case 'jump':
        playSound('salto');
        if (s.physics) s.jump(14);
        else { const y0 = s.y; for (let i = 0; i < 24; i++) { s.y = y0 + Math.sin((i / 23) * Math.PI) * 40; await s.frame(); } s.y = y0; }
        return;
      default:
    }
  }

  return {
    // ---------- jugador ----------
    async player(s, mode, speed) {
      const v = num(speed, 6, 0, 40);
      s.help = { lr: '⬅️ ➡️ moverse', ud: '⬆️ ⬇️ moverse', pointer: '👆 seguí con el dedo o el mouse' }[mode] || '⬅️ ⬆️ ➡️ ⬇️ moverse';
      if (mode === 'lr') api().setControls('lr');
      else if (mode === 'ud') api().setControls('pad');
      else if (mode === 'free') api().setControls('pad');
      for (;;) {
        if (mode === 'pointer') {
          const p = E.pointer, dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
          if (d > 2) { const k = Math.min(1, (v * 1.6) / d); step(s, dx * k, dy * k); face(s, Math.abs(dx) > 3 ? dx : 0); }
        } else {
          const dx = mode === 'ud' ? 0 : (key('right') ? 1 : 0) - (key('left') ? 1 : 0);
          const dy = mode === 'lr' ? 0 : (key('up') ? 1 : 0) - (key('down') ? 1 : 0);
          if (dx || dy) { step(s, dx * v, dy * v); face(s, dx); }
          s.keepInside();
        }
        await s.frame();
      }
    },

    async platformer(s, speed, jump, grav) {
      const v = num(speed, 6, 0, 30), j = num(jump, 16, 0, 40);
      // gravedad 1 (flota, cae despacio) … 5 (normal) … 10 (cae muy rápido)
      const g = num(grav, 5, 1, 10) / 5;
      s.help = '⬅️ ➡️ caminar · ⬆️ o ESPACIO saltar';
      api().setControls('pad');
      s.enablePhysics(g);
      s.friction = 0.3;
      for (;;) {
        const dx = (key('right') ? 1 : 0) - (key('left') ? 1 : 0);
        if (s.onIce) {
          // en el hielo cuesta arrancar y frenar: la velocidad cambia de a poquito
          if (dx) { s.vx += (dx * v - s.vx) * 0.06; face(s, dx); }
        } else if (dx) { s.vx = dx * v; face(s, dx); } else if (!s.onGround) s.vx *= 0.85;
        const up = tapped(s, 'up') | tapped(s, 'space');
        if ((up || key('up') || key('space')) && s.onGround) { playSound('salto'); s.jump(j); }
        await s.frame();
      }
    },

    async shooter(s, emoji, where) {
      const e = String(emoji || '💨').slice(0, 8);
      let next = 0;
      for (;;) {
        const tap = tapped(s, 'space') || tapped(s, 'z');
        const down = key('space') || key('z');
        if ((tap || (down && performance.now() > next)) && s.visible) {
          next = performance.now() + 280;
          const sp = 12;
          if (where === 'up') E.spawnShot(s, e, 0, sp);
          else E.spawnShot(s, e, s.dir < 0 ? -sp : sp, 0);
          playSound('laser');
        }
        await s.frame();
      }
    },

    camera(s) { api().follow(s); },

    // ---------- movimientos ----------
    async move(s, mode, speed) {
      const v = num(speed, 4, 0, 40);
      let sx = s.dir < 0 ? -1 : 1, sy = 1;
      if (mode === 'bounce') { s.dir = rand(20, 70) * (Math.random() < 0.5 ? -1 : 1) + (Math.random() < 0.5 ? 0 : 90); }
      let goal = null;
      for (;;) {
        const w = E.world, vw = E.view, b = s.bbox(), { hw, hh } = s.ext;
        switch (mode) {
          case 'patrol':
            if ((sx < 0 && b.l <= w.minX) || (sx > 0 && b.r >= w.maxX)) sx = -sx;
            { const x0 = s.x; step(s, sx * v, 0); if (s.x === x0) sx = -sx; }
            break;
          case 'updown':
            if ((sy < 0 && b.b <= w.minY) || (sy > 0 && b.t >= w.maxY)) sy = -sy;
            { const y0 = s.y; step(s, 0, sy * v); if (s.y === y0) sy = -sy; }
            break;
          case 'bounce':
            s.move(v); s.bounceOnEdge();
            break;
          case 'fall':
            s.y -= v;
            if (b.t < vw.minY) {
              if (s.isClone) { E.removeSprite(s); throw STOP; }
              s.setPos(rand(vw.minX + hw, vw.maxX - hw), vw.maxY + hh);
            }
            break;
          case 'left':
            s.x -= v; face(s, -1);
            if (b.r < vw.minX) {
              if (s.isClone) { E.removeSprite(s); throw STOP; }
              s.x = vw.maxX + hw;
            }
            break;
          case 'wander': {
            if (!goal || Math.hypot(goal.x - s.x, goal.y - s.y) <= v) goal = randomInView(40);
            const dx = goal.x - s.x, dy = goal.y - s.y, d = Math.hypot(dx, dy) || 1;
            s.setPos(s.x + (dx / d) * v, s.y + (dy / d) * v); face(s, dx);
            break;
          }
          default: return;
        }
        await s.frame();
      }
    },

    async chase(s, target, speed) {
      const v = num(speed, 2, 0, 30);
      for (;;) {
        const p = E.targetPos(String(target), s);
        if (p) {
          const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
          if (d > v) { s.setPos(s.x + (dx / d) * v, s.y + (dy / d) * v); face(s, Math.abs(dx) > 2 ? dx : 0); }
        }
        await s.frame();
      }
    },

    async spawn(s, secs, where) {
      if (s.isClone) return;
      const every = num(secs, 1, 0.2, 60);
      s.visible = false;
      for (;;) {
        await s.wait(every);
        if (api().countOf(s.templateId) >= 25) continue;
        const c = E.makeClone(s);
        if (!c) continue;
        const vw = E.view, p = randomInView(30), { hw, hh } = c.ext;
        if (where === 'top') c.setPos(p.x, vw.maxY - hh);
        else if (where === 'right') c.setPos(vw.maxX - hw, p.y);
        else c.setPos(p.x, p.y);
        c.home = { x: c.x, y: c.y };
        c.visible = true;
      }
    },

    async anim(s, kind) {
      const size0 = s.size;
      let off = 0, t = 0;
      if (kind === 'spin') s.rotation = 'all';
      for (;;) {
        t += 1 / 60;
        switch (kind) {
          case 'pulse': s.size = size0 * (1 + 0.1 * Math.sin(t * 7)); break;
          case 'float': { const n = Math.sin(t * 3) * 10; s.y += n - off; off = n; break; }
          case 'spin': s.dir = ((s.dir + 184) % 360) - 180; break;
          case 'costume': if (Math.round(t * 60) % 15 === 0) s.nextCostume(); break;
          case 'rainbow': s.changeEffect('color', 4); break;
          default: return;
        }
        await s.frame();
      }
    },

    platform(s, move) {
      s.solid = true;
      if (move === 'push') { s.pushable = true; s.rotation = 'none'; }
      if (move === 'ice') s.slippery = true;
    },
    wall(s) { s.wall = true; s.solid = true; },
    health(s, n) { s.hpMax = s.hp = num(n, 3, 1, 99); },

    // ---------- pelea ----------
    async fighter(s, ctrl, hp) {
      fighterSetup(s, hp);
      s.enablePhysics(1);
      s.friction = 0.35;
      const keys = ctrl === 'p2' ? { l: 'a', r: 'd', j: 'w', hit: 'f' } : { l: 'left', r: 'right', j: 'up', hit: 'space' };
      if (ctrl === 'p1') s.help = 'Jugador 1: ⬅️ ➡️ caminar · ⬆️ saltar · ESPACIO (botón A) pegar';
      else if (ctrl === 'p2') s.help = 'Jugador 2: A y D caminar · W saltar · F pegar';
      else s.help = 'Lo maneja la compu: ¡ganale!';
      if (ctrl === 'p1') api().setControls('pad');
      for (;;) {
        if (s.hp <= 0) { knockOut(s); return; }
        if (ctrl === 'cpu') cpuStep(s);
        else {
          const dx = (key(keys.r) ? 1 : 0) - (key(keys.l) ? 1 : 0);
          if (dx) { s.vx = dx * 5; face(s, dx); } else if (!s.onGround) s.vx *= 0.85;
          if (key(keys.j) && s.onGround) { playSound('salto'); s.jump(17); }
          const hit = tapped(s, keys.hit) || (ctrl === 'p1' && tapped(s, 'z'));
          if (hit) punch(s);
        }
        await s.frame();
      }
    },

    // ---------- preguntas (juegos didácticos) ----------
    async quiz(s, topic, onRight, onWrong, custom) {
      if (s._asking) return;
      s._asking = true;
      try {
        const q = custom ? { q: String(custom.q || '¿?').slice(0, 120), a: String(custom.a ?? '') } : makeQuestion(topic);
        await s.ask(q.q);
        if (norm(E.answer) === norm(q.a)) {
          playSound('ganar'); E.explode(s, '✅', 10);
          s.say('¡Muy bien! 🎉');
          await s.wait(0.8); s.say('');
          if (onRight === 'coin_move' || onRight === 'coin') return act(s, onRight);
          api().addScore(1);
        } else {
          playSound('perder');
          s.say(`Casi… era ${q.a}`);
          if (onWrong === 'hurt') {
            api().addLives(-1);
            if (api().getLives() <= 0) { api().lose(); return; }
          }
          await s.wait(1.6); s.say('');
        }
      } finally {
        s._asking = false;
      }
    },

    // ---------- choques y toques ----------
    async touch(s, target, action) {
      if (!s.visible) return;
      if (target === '_shot_') {
        E.removeShotsTouching(s);
        if (s.hpMax && s.hp > 1) { damage(s, 1, 0); return; }
      }
      await act(s, action, otherTouching(s, target));
    },
    tap: (s, action) => act(s, action),

    // ---------- reglas ----------
    async goal(s, points) {
      const n = num(points, 10, 1, 100000);
      api().setScore(0);
      api().banner(`¡Juntá ${n} ⭐ para ganar!`, 2);
      while (api().getScore() < n) await s.frame();
      api().win();
      await s.frame();
    },
    async lives(s, n) {
      // al pasar de nivel se siguen con las vidas que quedaban
      if (!E.livesSet) { api().setLives(num(n, 3, 1, 99)); E.livesSet = true; }
      while (api().getLives() > 0) await s.frame();
      api().lose();
      await s.frame();
    },
    async timer(s, secs, result) {
      const label = '⏱️ tiempo';
      let left = Math.round(num(secs, 30, 1, 3600));
      E.vars[label] = left;
      while (left > 0) {
        await s.wait(1);
        left--;
        E.vars[label] = left;
        if (left <= 3 && left > 0) playSound('tambor');
      }
      if (result === 'lose') api().lose(); else if (result === 'next') api().nextLevel(); else api().win();
      await s.frame();
    },
    background(s, bg) { api().setBackground(String(bg)); },
    async say(s, text) { await s.sayFor(text, 3); },
    /** Pausa el juego al empezar y explica cómo se juega; arranca al tocar "¡A jugar!". */
    async intro(s, text) { api().intro(text); await s.frame(); },
    async whenScore(s, action) {
      if (action === 'next') api().nextLevel();
      else if (action === 'lose') api().lose();
      else if (action === 'party') { E.confetti(); playSound('ganar'); api().banner('¡Muy bien! 🎉', 2); }
      else api().win();
      await s.frame();
    },

    // =====================================================================
    // Piezas de los bloques de Pro en las que se abren las tarjetas.
    // Cada una es UN paso (no tiene "por siempre" adentro): el bucle lo arma el chico.
    // =====================================================================
    /** Camina dx, dy sin atravesar paredes (y empuja cajas); mira hacia donde camina. */
    walk(s, dx, dy) {
      dx = num(dx, 0, -200, 200); dy = num(dy, 0, -200, 200);
      step(s, dx, dy); face(s, dx);
    },
    /** Camina n pasos hacia donde mira, sin atravesar paredes. Anota si se chocó (pared o borde). */
    walkFwd(s, n) {
      n = num(n, 0, -200, 200);
      const r = ((90 - s.dir) * Math.PI) / 180;
      let dx = n * Math.cos(r), dy = n * Math.sin(r);
      if (Math.abs(dx) < 1e-6) dx = 0;
      if (Math.abs(dy) < 1e-6) dy = 0;
      const x0 = s.x, y0 = s.y;
      step(s, dx, dy);
      const b = s.bbox(), w = E.world;
      const edge = (dx < 0 && b.l <= w.minX) || (dx > 0 && b.r >= w.maxX) || (dy < 0 && b.b <= w.minY) || (dy > 0 && b.t >= w.maxY);
      s._blocked = edge || (n !== 0 && Math.abs(s.x - x0) + Math.abs(s.y - y0) < 0.01);
    },
    blocked: (s) => !!s._blocked,
    /** Se acerca a un objeto (o al dedo) de a v pasos; con walls no atraviesa paredes. */
    approach(s, target, speed, walls) {
      const v = num(speed, 2, 0, 60);
      const p = E.targetPos(String(target), s);
      if (!p) return;
      const dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
      if (d <= 2) return;
      const k = Math.min(1, v / d);
      if (walls === 'block') step(s, dx * k, dy * k); else s.setPos(s.x + dx * k, s.y + dy * k);
      face(s, Math.abs(dx) > 2 ? dx : 0);
    },
    /** Un paso paseando: va hacia un punto al azar y, al llegar, elige otro. */
    wanderStep(s, speed) {
      const v = num(speed, 3, 0, 60);
      if (!s._goal || Math.hypot(s._goal.x - s.x, s._goal.y - s.y) <= v) s._goal = randomInView(40);
      const dx = s._goal.x - s.x, dy = s._goal.y - s.y, d = Math.hypot(dx, dy) || 1;
      s.setPos(s.x + (dx / d) * v, s.y + (dy / d) * v); face(s, dx);
    },
    /** ¿Se fue de lo que se ve por abajo / por la izquierda? */
    outOf(s, side) {
      const b = s.bbox(), vw = E.view;
      return side === 'left' ? b.r < vw.minX : b.t < vw.minY;
    },
    /** Vuelve a entrar por arriba (en un lugar al azar) o por la derecha. */
    reenter(s, side) {
      const vw = E.view, { hw, hh } = s.ext;
      if (side === 'right') s.x = vw.maxX + hw;
      else s.setPos(rand(vw.minX + hw, vw.maxX - hw), vw.maxY + hh);
    },
    /** Aparece en un lugar al azar de lo que se ve: arriba, a la derecha o en cualquier lugar. */
    place(s, where) {
      const vw = E.view, p = randomInView(30), { hw, hh } = s.ext;
      if (where === 'top') s.setPos(p.x, vw.maxY - hh);
      else if (where === 'right') s.setPos(vw.maxX - hw, p.y);
      else s.setPos(p.x, p.y);
      s.vx = 0; s.vy = 0;
      if (s.isClone) s.home = { x: s.x, y: s.y };
    },
    goHome(s) { s.setPos(s.home.x, s.home.y); s.vx = 0; s.vy = 0; },
    vanish,
    /** Parpadea unos segundos sin que lo lastimen; el programa sigue enseguida. */
    blink(s, secs) { blink(s, num(secs, 1, 0, 30)).catch(() => {}); },
    safe: (s) => !!s._safe,
    /** Un saltito: con física salta; sin física sube y baja sin activarla. */
    async hop(s, f) {
      const j = num(f, 14, 0, 40);
      if (s.physics) { s.jump(j); return; }
      const y0 = s.y;
      for (let i = 0; i < 24; i++) { s.y = y0 + Math.sin((i / 23) * Math.PI) * j * 3; await s.frame(); }
      s.y = y0;
    },
    /** Impulso hacia arriba (trampolín). Sin física, sube suave. */
    launch(s, f) {
      const v = num(f, 24, 0, 40);
      if (s.physics) { s.vy = v; s.onGround = false; } else rise(s, v * 2.5).catch(() => {});
    },
    /** Sale rebotado para atrás, lejos del que lo golpeó. */
    knockback(s) {
      if (!s.physics) return;
      const by = s._by;
      s.vy = 9; s.vx = (by && by.x > s.x ? -1 : 1) * 7; s.onGround = false;
    },
    /** Se teletransporta a un lugar libre (sin paredes ni otros objetos encima). */
    teleport(s) {
      const a0 = s.bbox();
      for (let i = 0; i < 40; i++) {
        const p = randomInView(40);
        s.setPos(p.x, p.y);
        const a = s.bbox();
        const busy = E.sprites.some((o) => o !== s && o !== s._by && o.visible && !o.deleted && !o.isShot && overlap(a, o.bbox()));
        if (!busy && !(s._by && overlap(a, s._by.bbox()))) break;
      }
      s.vx = 0; s.vy = 0;
      return a0;
    },
    /** Caminar con física: con velocidad 0 frena; en el hielo cuesta arrancar y frenar. */
    walkPhys(s, speed) {
      const v = num(speed, 0, -40, 40);
      if (!s.physics) s.enablePhysics(1);
      if (s.onIce) { if (v) { s.vx += (v - s.vx) * 0.06; face(s, v); } }
      else if (v) { s.vx = v; face(s, v); } else if (!s.onGround) s.vx *= 0.85;
    },
    /** Un disparo que sale de este objeto. */
    shoot(s, emoji, where) {
      if (!s.visible) return;
      const e = String(emoji || '💨').slice(0, 8), sp = 12;
      if (where === 'up') E.spawnShot(s, e, 0, sp);
      else E.spawnShot(s, e, s.dir < 0 ? -sp : sp, 0);
    },
    removeShot(s) { E.removeShotsTouching(s); },
    // pelea
    beFighter(s, hp) { fighterSetup(s, hp); },
    punch,
    cpu: cpuStep,
    ko: knockOut,
    hp: (s) => (s.hpMax ? s.hp : 0),
    hitMe(s) { damage(s, 1, 0); },
    heal(s, n) {
      const k = num(n, 3, 0, 99);
      if (s.hpMax) s.hp = Math.min(s.hpMax, s.hp + k); else api().addLives(1);
    },
    /**
     * Pasar por una puerta: la puerta se abre, entra el que la tocó y se va a dest:
     * 'next' (el siguiente nivel), 'win' (se gana el juego) o el número de un nivel.
     */
    /** Tarjeta 🌀: cuando entra target, lo manda a dest (un objeto, '_random_' o '_xy_' con x, y). */
    portal(s, target, dest, x, y) {
      if (!s.visible) return;
      const o = touchingOne(s, target);
      if (o) travel(o, String(dest), x, y);
    },
    /** Bloque "teletransportarme a…" (lo que arman las tarjetas 🌀 en modo Pro). */
    teleportTo(s, dest, x, y) { travel(s, String(dest), x, y); },
    door(s, target, dest = 'next') {
      if (!s.visible) return;
      const other = touchingOne(s, target);
      const [door, who] = other && s.physics && !other.physics ? [other, s] : [s, other];
      api().goThroughDoor(door, who, dest);
    },
    /**
     * "Que el otro haga…": corre los bloques de adentro sobre la copia de target que está tocando a s.
     * Si ese otro desaparece en el medio, sigue el programa de s.
     */
    async as(s, target, fn) {
      const o = touchingOne(s, target);
      if (!o) return;
      o._by = s;
      try { await fn(o); } catch (e) { if (e !== STOP || !o.deleted || s.deleted) throw e; }
      finally { if (o._by === s) o._by = null; }
    },
    // preguntas
    async askTopic(s, topic) {
      const q = makeQuestion(String(topic));
      E.expected = q.a;
      await s.ask(q.q);
    },
    async askCustom(s, q, a) {
      E.expected = String(a ?? '');
      await s.ask(String(q ?? '¿?').slice(0, 120));
    },
    right: () => norm(E.answer) === norm(E.expected),
    expected: () => E.expected ?? '',
    // reglas
    /** Las vidas con las que se empieza (al pasar de nivel se siguen con las que quedaban). */
    startLives(n) {
      if (E.livesSet) return;
      api().setLives(num(n, 3, 1, 99)); E.livesSet = true;
    },
  };
}
