// Comportamientos completos de los "súper bloques" del modo Fácil.
// Cada función es un programa entero (por ejemplo "me muevo con las flechas")
// que corre en el objeto s. Los valores que llegan de los bloques pueden venir
// de un proyecto ajeno: siempre se validan y lo desconocido se ignora.
import { playSound } from './audio.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const num = (v, def, lo, hi) => { const n = Number(v); return clamp(Number.isFinite(n) ? n : def, lo, hi); };
const rand = (a, b) => a + Math.random() * (b - a);

export function createEasy(E, STOP) {
  const key = (k) => E.keys.has(k);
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

  /** Desaparecer: los clones se borran; el original se esconde. */
  async function vanish(s) {
    if (s.isClone) { E.removeSprite(s); throw STOP; }
    s.visible = false;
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

  // ---------- acciones (al chocar / al tocarlo) ----------
  async function act(s, action) {
    switch (action) {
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
      case 'lose': api().lose(); return;
      case 'hello': playSound('pop'); await s.sayFor('¡Hola!', 1.5); return;
      case 'jump':
        playSound('salto');
        if (s.physics) s.jump(14);
        else { const y0 = s.y; for (let i = 0; i < 16; i++) { s.y = y0 + Math.sin((i / 15) * Math.PI) * 40; await s.frame(); } s.y = y0; }
        return;
      default:
    }
  }

  return {
    // ---------- jugador ----------
    async player(s, mode, speed) {
      const v = num(speed, 6, 0, 40);
      if (mode === 'lr') api().setControls('lr');
      else if (mode === 'free') api().setControls('pad');
      for (;;) {
        if (mode === 'pointer') {
          const p = E.pointer, dx = p.x - s.x, dy = p.y - s.y, d = Math.hypot(dx, dy);
          if (d > 2) { const k = Math.min(1, (v * 1.6) / d); s.setPos(s.x + dx * k, s.y + dy * k); face(s, Math.abs(dx) > 3 ? dx : 0); }
        } else {
          const dx = (key('right') ? 1 : 0) - (key('left') ? 1 : 0);
          const dy = mode === 'lr' ? 0 : (key('up') ? 1 : 0) - (key('down') ? 1 : 0);
          if (dx || dy) { s.setPos(s.x + dx * v, s.y + dy * v); face(s, dx); }
          s.keepInside();
        }
        await s.frame();
      }
    },

    async platformer(s, speed, jump) {
      const v = num(speed, 6, 0, 30), j = num(jump, 16, 0, 40);
      api().setControls('pad');
      s.enablePhysics(1);
      s.friction = 0.3;
      for (;;) {
        const dx = (key('right') ? 1 : 0) - (key('left') ? 1 : 0);
        if (dx) { s.vx = dx * v; face(s, dx); } else if (!s.onGround) s.vx *= 0.85;
        if ((key('up') || key('space')) && s.onGround) { playSound('salto'); s.jump(j); }
        await s.frame();
      }
    },

    async shooter(s, emoji, where) {
      const e = String(emoji || '💨').slice(0, 8);
      let wasDown = false, next = 0;
      for (;;) {
        const down = key('space') || key('z');
        if (down && (!wasDown || performance.now() > next) && s.visible) {
          next = performance.now() + 280;
          const sp = 12;
          if (where === 'up') E.spawnShot(s, e, 0, sp);
          else E.spawnShot(s, e, s.dir < 0 ? -sp : sp, 0);
          playSound('laser');
        }
        wasDown = down;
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
            s.x += sx * v;
            break;
          case 'updown':
            if ((sy < 0 && b.b <= w.minY) || (sy > 0 && b.t >= w.maxY)) sy = -sy;
            s.y += sy * v;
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

    platform(s) { s.solid = true; },

    // ---------- choques y toques ----------
    async touch(s, target, action) {
      if (!s.visible) return;
      if (target === '_shot_') E.removeShotsTouching(s);
      await act(s, action);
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
      api().setLives(num(n, 3, 1, 99));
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
      if (result === 'lose') api().lose(); else api().win();
      await s.frame();
    },
    background(s, bg) { api().setBackground(String(bg)); },
    async say(s, text) { await s.sayFor(text, 3); },
  };
}
