import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import VoiceButton from './VoiceButton.jsx';

const LS_TOUR = 'mundimania:tour-done';
export const tourDone = () => { try { return !!localStorage.getItem(LS_TOUR); } catch { return true; } };
export const markDone = () => { try { localStorage.setItem(LS_TOUR, '1'); } catch { /* sin espacio */ } };

/**
 * Pasos del recorrido. `target`: selectores CSS (se usa el primero que se vea).
 * `view`: pestaña que hay que mostrar en celular/tablet vertical antes de señalar.
 */
const STEPS = [
  { emoji: '👋', title: '¡Bienvenido a Mundimanía!',
    text: 'Acá creás juegos y animaciones encastrando bloques, como un rompecabezas. Te muestro cómo se usa en un minuto.' },
  { target: ['.blocklyToolboxDiv', '.blocklyToolbox'], view: 'code', emoji: '🧰', title: 'Los bloques',
    text: 'Están ordenados por colores. Tocá una categoría y arrastrá el bloque que quieras a la zona de trabajo.' },
  { target: ['.blockly-host'], view: 'code', emoji: '🧩', title: 'La zona de trabajo',
    text: 'Encastrá los bloques uno debajo del otro. Todo programa empieza con un bloque amarillo de ⚡ Eventos, como "al hacer clic en ▶". Para borrar un bloque, arrastralo al tacho.' },
  { target: ['.who-btn'], view: 'code', emoji: '🐱', title: '¿A quién programás?',
    text: 'Cada objeto tiene sus propios bloques. Tocá acá para elegir a cuál le estás programando.' },
  { target: ['.copy-tools'], view: 'code', emoji: '📋', title: 'Copiar y pegar programas',
    text: 'Con 📋 copiás todos los programas de este objeto. Después elegí otro objeto (¡o abrí otro proyecto!) y tocá 📥 para que haga lo mismo.' },
  { target: ['.stage-bar .btn-run', '.top-actions .btn-run'], view: 'stage', emoji: '▶️', title: 'Probar',
    text: 'Tocá ▶ para que tu programa arranque y ■ para frenarlo. ⛶ lo pone en pantalla completa.' },
  { target: ['.stage-box'], view: 'stage', emoji: '🎮', title: 'El escenario',
    text: 'Acá pasa todo. Antes de empezar, arrastrá los objetos para ubicarlos. En tablet y celular aparecen flechas y botones para jugar.' },
  { target: ['.sprite-list'], view: 'sprites', emoji: '🦊', title: 'Objetos y fondos',
    text: 'Agregá personajes con ➕, cambiales el nombre, el tamaño, los disfraces y elegí el fondo. Con 🧍 les ponés o sacás el cuerpo.' },
  { target: ['.stage-size'], view: 'sprites', emoji: '🗺️', title: 'Escenario más grande',
    text: 'Con + y − en "Tamaño del escenario" el mundo crece varias pantallas a lo ancho y a lo alto. Arrastrá el fondo para recorrerlo y usá el bloque "cámara sigue a este objeto" para que la pantalla siga al personaje.' },
  { target: ['.btn-top[aria-label="Proyectos"]'], emoji: '📂', title: 'Proyectos y ejemplos',
    text: 'Abrí ejemplos para inspirarte, mirá lo que hicieron otros chicos o empezá un proyecto nuevo.' },
  { target: ['.btn-top[aria-label="Guardar"]'], emoji: '💾', title: 'Guardar y compartir',
    text: 'Tu trabajo se guarda solo en este dispositivo. Con 💾 lo subís y te da un link para compartirlo.' },
  { emoji: '🚀', title: '¡A crear!',
    text: 'Tocá ❓ arriba cuando quieras: ahí está el tutorial para hacer tu primer juego paso a paso, este recorrido y el manual con todos los bloques.' },
];

const visible = (el) => {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return r.width > 4 && r.height > 4 && r.bottom > 0 && r.right > 0 && r.top < innerHeight && r.left < innerWidth
    && getComputedStyle(el).visibility !== 'hidden';
};
/** Si lo que hay que señalar quedó fuera de la vista (p. ej. abajo en el panel), lo trae a la vista. */
const reveal = (sels) => {
  for (const s of sels || []) {
    const el = [...document.querySelectorAll(s)].find((e) => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4; });
    if (el) { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
  }
};
const findTarget = (sels) => {
  for (const s of sels || []) {
    const el = [...document.querySelectorAll(s)].find(visible);
    if (el) return el;
  }
  return null;
};

export default function Tour({ onClose, setView }) {
  const [i, setI] = useState(0);
  const [rect, setRect] = useState(null);
  const step = STEPS[i];
  const last = i === STEPS.length - 1;

  const measure = useCallback(() => {
    const el = findTarget(step.target);
    if (!el) { setRect(null); return; }
    const r = el.getBoundingClientRect();
    const pad = 6;
    const l = Math.max(4, r.left - pad), t = Math.max(4, r.top - pad);
    setRect({ l, t, w: Math.min(innerWidth - 4, r.right + pad) - l, h: Math.min(innerHeight - 4, r.bottom + pad) - t });
  }, [step]);

  // en pantallas chicas, cambiar a la pestaña donde está lo que señalamos
  useLayoutEffect(() => {
    if (step.view && window.matchMedia('(max-width: 899px), (max-height: 520px)').matches) setView(step.view);
  }, [step, setView]);

  useEffect(() => {
    measure();
    const t = setTimeout(() => { reveal(step.target); measure(); }, 250); // después de cambiar de pestaña
    window.addEventListener('resize', measure);
    return () => { clearTimeout(t); window.removeEventListener('resize', measure); };
  }, [measure]);

  const close = () => { markDone(); onClose(); };
  useEffect(() => {
    const k = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight' || e.key === 'Enter') { e.preventDefault(); last ? close() : setI((n) => n + 1); }
      if (e.key === 'ArrowLeft') setI((n) => Math.max(0, n - 1));
    };
    window.addEventListener('keydown', k, true);
    return () => window.removeEventListener('keydown', k, true);
  });

  // La tarjeta va del lado donde entra (abajo, arriba, al costado); si no entra en ningún lado, abajo de la pantalla.
  const cardRef = useRef(null);
  useLayoutEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    el.removeAttribute('style');
    if (!rect) { el.className = 'tour-card tour-center'; return; }
    const W = Math.min(360, innerWidth - 24);
    el.style.width = W + 'px';
    const H = el.getBoundingClientRect().height, gap = 14, m = 12;
    const below = innerHeight - (rect.t + rect.h), above = rect.t, right = innerWidth - (rect.l + rect.w), left = rect.l;
    const clampX = (x) => Math.min(Math.max(m, x), innerWidth - W - m);
    const clampY = (y) => Math.min(Math.max(m, y), innerHeight - H - m);
    let x, y;
    if (below >= H + gap + m) { x = clampX(rect.l); y = rect.t + rect.h + gap; }
    else if (above >= H + gap + m) { x = clampX(rect.l); y = rect.t - gap - H; }
    else if (right >= W + gap + m) { x = rect.l + rect.w + gap; y = clampY(rect.t); }
    else if (left >= W + gap + m) { x = rect.l - gap - W; y = clampY(rect.t); }
    else { x = clampX((innerWidth - W) / 2); y = innerHeight - H - m; } // encima, abajo de todo
    el.className = 'tour-card';
    el.style.left = x + 'px';
    el.style.top = y + 'px';
  });

  return (
    <div className="tour" role="dialog" aria-modal="true" aria-label="Guía de Mundimanía">
      {rect
        ? <div className="tour-hole" style={{ left: rect.l, top: rect.t, width: rect.w, height: rect.h }} />
        : <div className="tour-dim" />}
      <div className="tour-card" ref={cardRef} key={i}>
        <div className="tour-emoji">{step.emoji}</div>
        <div className="tour-voice"><VoiceButton text={`${step.title}. ${step.text}`} /></div>
        <h3>{step.title}</h3>
        <p>{step.text}</p>
        <div className="tour-dots">{STEPS.map((_, j) => <span key={j} className={j === i ? 'is-on' : ''} />)}</div>
        <div className="tour-actions">
          {!last && <button className="tour-skip" onClick={close}>Saltar</button>}
          <span style={{ flex: 1 }} />
          {i > 0 && <button className="btn-ghost tour-back" onClick={() => setI(i - 1)}>Atrás</button>}
          <button className="btn-primary" autoFocus onClick={() => (last ? close() : setI(i + 1))}>
            {last ? '¡Empezar!' : i === 0 ? 'Mostrame' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  );
}
