import { useEffect, useRef, useState } from 'react';
import VoiceButton from './VoiceButton.jsx';

const COMPACT = '(max-width: 899px), (max-height: 520px)';
const RUN = ['.stage-bar .btn-run', '.top-actions .btn-run'];
const TOOLBOX = ['.blocklyToolboxDiv', '.blocklyToolbox'];
/** Una categoría de la paleta (en celular se llama con la palabra corta). */
const CAT = (...names) => [() => [...document.querySelectorAll('.blocklyToolboxCategory')]
  .find((e) => names.some((n) => e.textContent.includes(n))), ...TOOLBOX];
const WORK = ['.blocklyFlyout', '.blockly-host'];

// ---------- leer los programas guardados de un objeto ----------
const tops = (sp) => sp?.blocks?.blocks?.blocks || [];
/** Todos los bloques que cuelgan de `b` (los de abajo y los de adentro), incluido él. */
function flat(b, out = []) {
  if (!b) return out;
  out.push(b);
  for (const inp of Object.values(b.inputs || {})) flat(inp.block, out);
  flat(b.next?.block, out);
  return out;
}
/** ¿Tiene un programa que empieza con `hat` (y campos `fields`) y que contiene un bloque `type` (que cumple `ok`)? */
const hasScript = (sp, hat, fields, type, ok = () => true) => tops(sp).some((t) => t.type === hat
  && Object.entries(fields || {}).every(([k, v]) => t.fields?.[k] === v)
  && (!type || flat(t.next?.block).some((b) => b.type === type && ok(b))));
const numIn = (b, name) => Number((b.inputs?.[name]?.block || b.inputs?.[name]?.shadow)?.fields?.NUM);

/**
 * Pasos. check(ctx) → true cuando el chico lo logró (y se pasa solo al siguiente).
 * ctx: { cat, catId, others, project, eng, ws, catLive, jumped }
 */
const STEPS = [
  { emoji: '🎓', title: 'Tu primer juego',
    text: 'Vamos a hacer, paso a paso, un juego donde un gato camina, salta y junta una estrella. Para eso empezamos un proyecto nuevo. Si querés conservar el que tenés, cerrá esto y guardalo antes con 💾.',
    start: true },
  { emoji: '⚡', title: 'Abrí los Eventos', view: 'code', target: CAT('Eventos'),
    text: 'La paleta de la izquierda tiene los bloques ordenados por colores. Tocá la categoría ⚡ Eventos.',
    check: ({ ws }) => /Eventos/.test(ws?.getToolbox?.()?.getSelectedItem?.()?.getName?.() || '') },
  { emoji: '🧩', title: 'Arrastrá un bloque', view: 'code', target: WORK,
    text: 'Arrastrá el bloque "al presionar tecla espacio" hasta la zona de trabajo (el espacio grande con puntitos) y soltalo.',
    check: ({ cat }) => tops(cat).some((t) => t.type === 'ev_key') },
  { emoji: '▾', title: 'Elegí la tecla', view: 'code', target: ['.blockly-host'],
    text: 'Tocá el triangulito ▾ que está al lado de "espacio" y elegí "→ derecha".',
    check: ({ cat }) => hasScript(cat, 'ev_key', { KEY: 'right' }) },
  { emoji: '🏃', title: 'Encastrá un movimiento', view: 'code', target: CAT('Movimiento', 'Mover'),
    text: 'Abrí 🏃 Movimiento y arrastrá "sumar 10 a x" justo debajo del evento. Cuando está por pegarse aparece una sombra gris: soltalo y queda encastrado.',
    check: ({ cat }) => hasScript(cat, 'ev_key', { KEY: 'right' }, 'mo_change_x') },
  { emoji: '⬅️', title: 'Ahora para la izquierda', view: 'code', target: ['.blockly-host'],
    text: 'Armá otro igual: "al presionar tecla ← izquierda" con "sumar -10 a x" abajo. Tocá el número 10 para escribir -10 (con el menos adelante).',
    check: ({ cat }) => hasScript(cat, 'ev_key', { KEY: 'left' }, 'mo_change_x', (b) => numIn(b, 'V') < 0) },
  { emoji: '▶️', title: '¡A probar!', view: 'stage', target: RUN,
    text: 'Tocá ▶ y mové al gato con las flechas ← → del teclado (en tablet y celular aparecen flechas en la pantalla). Cuando quieras parar, tocá ■.',
    check: ({ eng, catLive, cat }) => eng?.running && catLive && Math.abs(catLive.x - cat.x) >= 5 },
  { emoji: '🪐', title: 'Física: que tenga peso', view: 'code', target: CAT('Física'),
    text: 'Traé "al hacer clic en ▶" de ⚡ Eventos y encastrale abajo "activar física con gravedad 1" de 🪐 Física. Con física, el gato cae y se apoya en el piso.',
    check: ({ cat }) => hasScript(cat, 'ev_flag', null, 'ph_enable') },
  { emoji: '🦘', title: 'Hacelo saltar', view: 'code', target: CAT('Física'),
    text: 'Armá otro programa: "al presionar tecla ↑ arriba" y abajo "saltar con fuerza 15" (está en 🪐 Física).',
    check: ({ cat }) => hasScript(cat, 'ev_key', { KEY: 'up' }, 'ph_jump') },
  { emoji: '🎮', title: 'Probá saltar', view: 'stage', target: RUN,
    text: 'Tocá ▶ y apretá ↑ para saltar. Probá caminar y saltar al mismo tiempo.',
    check: ({ eng, jumped }) => eng?.running && jumped },
  { emoji: '🗺️', title: 'Un mundo más grande', view: 'sprites', target: ['.stage-size'],
    text: 'El escenario puede medir varias pantallas. En "Tamaño del escenario", tocá + en ➡️ ancho para que mida 2 o 3 pantallas.',
    check: ({ project }) => (project.stage?.w || 1) >= 2 },
  { emoji: '🎥', title: 'Que la cámara lo siga', view: 'code', target: CAT('Efectos'),
    text: 'En ✨ Efectos buscá "cámara sigue a este objeto sí" y encastralo debajo de "activar física". Así la pantalla acompaña al gato cuando camina lejos.',
    check: ({ cat }) => hasScript(cat, 'ev_flag', null, 'fx_camera') },
  { emoji: '⭐', title: 'Agregá una estrella', view: 'sprites', target: ['.sprite-add'],
    text: 'Tocá ➕ Nuevo y elegí la ⭐ (está en la pestaña Naturaleza). Después arrastrala en el escenario hasta donde quieras que esté.',
    check: ({ others }) => others.length > 0 },
  { emoji: '💥', title: 'Programá la estrella', view: 'code', target: ['.who-btn'],
    text: 'Fijate que arriba diga "Programando a" la estrella. Arrastrá "al chocar con" (⚡ Eventos) y en su ▾ elegí Gato. Abajo encastrá "sumar 1 puntos" (🎮 Juego) y después "esconder" (🎨 Apariencia).',
    check: ({ others, catId }) => others.some((s) => hasScript(s, 'ev_hit', { TARGET: catId }, 'gm_score_change')) },
  { emoji: '🏆', title: '¡A jugar!', view: 'stage', target: RUN,
    text: 'Tocá ▶ y llevá al gato hasta la estrella. ¡Cuando la toque vas a sumar un punto!',
    check: ({ eng }) => eng?.running && eng.score >= 1 },
  { emoji: '🎉', title: '¡Hiciste tu primer juego!', end: true,
    text: 'Si no sabés qué hace un bloque, mantenelo apretado (o clic derecho en la compu) y elegí "📖 ¿Qué hace este bloque?". En ❓ tenés el manual completo y podés repetir este tutorial cuando quieras.' },
];

const visible = (el) => {
  const r = el?.getBoundingClientRect();
  return r && r.width > 4 && r.height > 4 && r.bottom > 0 && r.top < innerHeight && getComputedStyle(el).visibility !== 'hidden';
};
/** Si lo que hay que señalar quedó fuera de la vista (p. ej. abajo en el panel), lo trae a la vista. */
const reveal = (sels) => {
  for (const s of sels || []) {
    const el = (typeof s === 'function' ? [s()] : [...document.querySelectorAll(s)]).find((e) => { const r = e?.getBoundingClientRect(); return r && r.width > 4 && r.height > 4; });
    if (el) { el.scrollIntoView({ block: 'nearest', inline: 'nearest' }); return; }
  }
};
const findTarget = (sels) => {
  for (const s of sels || []) {
    const el = (typeof s === 'function' ? [s()] : [...document.querySelectorAll(s)]).find(visible);
    if (el) return el;
  }
  return null;
};

/**
 * Tutorial interactivo: una tarjeta que no tapa la pantalla, señala dónde tocar y
 * avanza sola cuando el chico hizo lo pedido.
 */
export default function Tutorial({ project, engineRef, editorRef, setView, onStart, onManual, onClose }) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState(false); // el paso actual se cumplió
  const [mini, setMini] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [open, setOpen] = useState(false); // la abrió a mano mientras juega // mientras el juego anda, la tarjeta se achica para no tapar
  const [ring, setRing] = useState(null);
  const [catId, setCatId] = useState(null);
  const projRef = useRef(project);
  projRef.current = project;
  const step = STEPS[i];

  const go = (n) => { setDone(false); setOpen(false); setI(n); };

  // cambiar a la pestaña correcta en celular
  useEffect(() => {
    if (step.view && window.matchMedia(COMPACT).matches) setView(step.view);
  }, [step, setView]);

  useEffect(() => {
    const t = setTimeout(() => reveal(step.target), 300);
    return () => clearTimeout(t);
  }, [step]);

  // un salto dura muy poco: lo vigilamos cuadro a cuadro
  const jumpedRef = useRef(false);
  useEffect(() => {
    jumpedRef.current = false;
    let raf;
    const watch = () => {
      const c = engineRef.current?.sprites?.find((x) => x.templateId === catId && !x.isClone);
      if (engineRef.current?.running && c?.physics && c.vy > 2) jumpedRef.current = true;
      raf = requestAnimationFrame(watch);
    };
    raf = requestAnimationFrame(watch);
    return () => cancelAnimationFrame(raf);
  }, [i, catId, engineRef]);

  // revisar el progreso y ubicar el señalador
  useEffect(() => {
    const tick = () => {
      setPlaying(!!engineRef.current?.running);
      const el = mini ? null : findTarget(step.target);
      if (el) {
        const r = el.getBoundingClientRect();
        setRing({ l: r.left - 5, t: r.top - 5, w: r.width + 10, h: r.height + 10 });
      } else setRing(null);
      if (!step.check || done) return;
      const p = projRef.current;
      const cat = p.sprites.find((s) => s.id === catId);
      if (!cat) return;
      const eng = engineRef.current;
      const ctx = {
        project: p, cat, eng, catId, jumped: jumpedRef.current,
        others: p.sprites.filter((s) => s.id !== catId),
        ws: editorRef.current?.workspace?.(),
        catLive: eng?.sprites?.find((s) => s.templateId === catId && !s.isClone),
      };
      let ok = false;
      try { ok = !!step.check(ctx); } catch { ok = false; }
      if (ok) setDone(true);
    };
    tick();
    const t = setInterval(tick, 300);
    return () => clearInterval(t);
  }, [step, done, catId, mini, engineRef, editorRef]);

  // cuando se cumple, festejar un ratito y pasar al siguiente
  useEffect(() => {
    if (!done) return;
    const t = setTimeout(() => go(i + 1), 1300);
    return () => clearTimeout(t);
  }, [done, i]);

  const begin = () => {
    const id = onStart();
    if (!id) return; // el usuario no quiso reemplazar su proyecto
    setCatId(id);
    go(1);
  };

  // la tarjeta va abajo, salvo que tape lo que señalamos más que si fuera arriba
  const cardRef = useRef(null);
  const atTop = (() => {
    if (!ring) return false;
    const h = cardRef.current?.offsetHeight || 220, w = cardRef.current?.offsetWidth || 420;
    const compact = window.matchMedia(COMPACT).matches;
    const left = compact ? 0 : innerWidth - 16 - w;
    if (ring.l + ring.w < left) return false; // no se cruzan de costado
    const over = (a, b) => Math.max(0, Math.min(ring.t + ring.h, b) - Math.max(ring.t, a));
    const bottomEdge = innerHeight - (compact && innerHeight > 520 ? 72 : 16);
    return over(64, 64 + h) < over(bottomEdge - h, bottomEdge);
  })();
  const speech = done ? '¡Muy bien!' : `${step.title}. ${step.text}`;

  return (
    <>
      {ring && !done && !playing && <div className="tut-ring" style={{ left: ring.l, top: ring.t, width: ring.w, height: ring.h }} />}
      {mini || (playing && !done && !step.end && !open) ? (
        <button data-step={step.title} className={`tut-mini ${atTop || playing ? 'at-top' : ''}`} onClick={() => { setMini(false); setOpen(true); }}>
          🎓 Paso {i} de {STEPS.length - 2} · ver
        </button>
      ) : (
        <div ref={cardRef} data-step={done ? "¡Muy bien!" : step.title} className={`tut-card ${atTop ? 'at-top' : ''} ${done ? 'is-done' : ''}`} role="dialog" aria-label="Tutorial">
          <div className="tut-head">
            <span className="tut-emoji">{done ? '✅' : step.emoji}</span>
            <div className="tut-titles">
              {!step.start && !step.end && <small>Paso {i} de {STEPS.length - 2}</small>}
              <h3>{done ? '¡Muy bien!' : step.title}</h3>
            </div>
            <VoiceButton text={speech} />
            {!step.start && <button className="tut-x" onClick={() => setMini(true)} aria-label="Achicar el tutorial" title="Achicar el tutorial">▁</button>}
            <button className="tut-x" onClick={onClose} aria-label="Cerrar el tutorial" title="Cerrar el tutorial">✕</button>
          </div>
          {!done && <p>{step.text}</p>}
          <div className="tut-bar"><span style={{ width: `${(i / (STEPS.length - 1)) * 100}%` }} /></div>
          <div className="tut-actions">
            {step.start && <>
              <button className="btn-ghost" onClick={onClose}>Ahora no</button>
              <span style={{ flex: 1 }} />
              <button className="btn-primary" onClick={begin}>¡Empecemos!</button>
            </>}
            {!step.start && !step.end && <>
              {i > 1 && <button className="btn-ghost" onClick={() => go(i - 1)}>Atrás</button>}
              <span style={{ flex: 1 }} />
              {!done && <button className="btn-ghost tut-skip" onClick={() => go(i + 1)}>Saltar paso ⏭</button>}
            </>}
            {step.end && <>
              <button className="btn-ghost" onClick={() => { onClose(); onManual(); }}>📖 Ver el manual</button>
              <span style={{ flex: 1 }} />
              <button className="btn-primary" onClick={onClose}>¡Listo!</button>
            </>}
          </div>
        </div>
      )}
    </>
  );
}
