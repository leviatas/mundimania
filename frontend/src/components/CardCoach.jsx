import { useEffect, useRef, useState } from 'react';
import { cardData } from '../blocks/expand.js';
import { EASY_BLOCKS } from '../blocks/defs.js';
import { contextOf } from '../challenges.js';

/** El nombre de una tarjeta, como se lee en el bloque ("🦘 soy de plataformas"). */
const cardName = (type) => (EASY_BLOCKS.find((d) => d.type === type)?.msg || type).split(/[:%·]/)[0].trim();

const STEPS = {
  open: { emoji: '🔍', title: 'Abrí la tarjeta' },
  change: { emoji: '✏️', title: 'Cambiá algo de adentro' },
  close: { emoji: '📦', title: 'Achicala de nuevo' },
  done: { emoji: '🎉', title: '¡Listo!' },
};
const ORDER = ['open', 'change', 'close', 'done'];

/**
 * Tutorial cortito para los desafíos que se resuelven adentro de una tarjeta: muestra dónde tocar
 * 🔍 abrir, qué bloque cambiar y dónde tocar 📦 achicar. Avanza solo cuando el chico lo hace.
 *
 * c: el desafío (con c.card = { types, where?, add?, look, say }).
 * prepare(): elige el objeto que tiene la tarjeta (o se la agrega) y devuelve true si la encontró.
 */
export default function CardCoach({ c, editorRef, getProject, prepare, onClose }) {
  const spec = c.card;
  const [step, setStep] = useState('open');
  const [rect, setRect] = useState(null);
  const [name, setName] = useState(cardName(spec.types[0]));
  const centered = useRef('');

  useEffect(() => { prepare(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // mirar el área de bloques: ¿la tarjeta está cerrada o abierta? ¿ya lo cambió?
  useEffect(() => {
    const iv = setInterval(() => {
      const ws = editorRef.current?.workspace?.();
      if (!ws) return;
      const tops = ws.getTopBlocks(true);
      const isMine = (type, fields) => spec.types.includes(type) && (!spec.where || spec.where(fields));
      const fieldsOf = (b) => Object.fromEntries(b.inputList.flatMap((i) => i.fieldRow).filter((f) => f.name).map((f) => [f.name, f.getValue()]));
      const card = tops.find((b) => isMine(b.type, fieldsOf(b)));
      const hats = tops.filter((b) => { const d = cardData({ data: b.data }); return d?.card && isMine(d.card.type, d.card.fields); });
      const open = hats.length > 0;
      if (card) setName(cardName(card.type));
      else if (open) setName(cardName(cardData({ data: hats[0].data }).card.type));

      let s = step;
      if (s === 'open' && open) s = 'change';
      if (s === 'change') {
        let ok = false;
        try { ok = !!c.check(contextOf(getProject())); } catch { ok = false; }
        if (ok) s = 'close';
        else if (!open && card) s = 'open'; // la achicó antes de cambiar: hay que volver a abrirla
      }
      if (s === 'close' && !open && card) s = 'done';
      if (s !== step) { setStep(s); return; }

      // a qué apuntar
      let block = null, field = null;
      if (s === 'open' && card) { block = card; field = card.getField('CARD_OPEN_BTN'); }
      if (s === 'change' && open) {
        const inside = hats.flatMap((h) => h.getDescendants(false));
        block = inside.find((b) => b.type === spec.look) || hats[0];
      }
      if (s === 'close' && open) { block = hats[0]; field = hats[0].getField('CARD_CLOSE_BTN'); }
      if (!block) { setRect(null); return; }
      // que se vea: se centra una vez por paso
      const key = s + block.id;
      if (centered.current !== key) {
        centered.current = key;
        try {
          // la tarjeta o el bloque de arriba (con su botón) a la vista; el bloque a cambiar, al centro
          if (s === 'change' && block !== hats[0]) ws.centerOnBlock(block.id);
          else ws.scrollBoundsIntoView(block.getBoundingRectangleWithoutChildren(), 40);
        } catch { /* nada */ }
      }
      const el = field?.getSvgRoot?.() || block.getSvgRoot?.();
      const r = el?.getBoundingClientRect();
      setRect(r && r.width ? { x: r.left, y: r.top, w: r.width, h: r.height } : null);
    }, 250);
    return () => clearInterval(iv);
  }, [step, spec, c, editorRef, getProject]);

  const texts = {
    open: `Esta es la tarjeta "${name}": hace un montón de cosas juntas. Tocá el botón 🔍 abrir que tiene en la punta para ver los bloques de verdad que tiene adentro.`,
    change: `¡Se abrió! Estos son sus bloques de verdad. ${spec.say}`,
    close: '¡Muy bien! Ahora tocá 📦 achicar (en la punta del bloque de arriba) para que vuelva a ser una tarjeta y no ocupe tanto lugar. Tus cambios quedan guardados adentro.',
    done: 'La tarjeta ahora tiene ✏️ porque guarda tus cambios. Cuando quieras verlos o cambiar más cosas, tocá 🔍 abrir. ¡Probá tu juego con ▶!',
  };
  const st = STEPS[step];
  const n = ORDER.indexOf(step);
  const pad = 6;
  // la tarjetita del tutorial no tiene que tapar lo que señala: se va al otro lado
  const W = typeof window !== 'undefined' ? window.innerWidth : 1200, H = typeof window !== 'undefined' ? window.innerHeight : 800;
  const narrow = W < 700;
  const place = !rect ? {} : narrow
    ? (rect.y > H / 2 ? { top: 64, bottom: 'auto' } : {})
    : (rect.x + rect.w / 2 > W / 2 ? { left: 16, right: 'auto' } : {});
  return (
    <>
      {rect && step !== 'done' && (
        <div className="tut-ring" style={{ left: rect.x - pad, top: rect.y - pad, width: rect.w + pad * 2, height: rect.h + pad * 2 }} />
      )}
      <div className={`tut-card coach-card ${step === 'done' ? 'is-done' : ''}`} role="dialog" aria-label={st.title} style={place}>
        <div className="tut-head">
          <span className="tut-emoji">{st.emoji}</span>
          <span className="tut-titles"><small>{c.icon} {c.title} · paso {Math.min(n + 1, 3)} de 3</small><h3>{st.title}</h3></span>
          <button className="tut-x" onClick={onClose} aria-label="Cerrar">✕</button>
        </div>
        <div className="tut-bar"><span style={{ width: `${(n / 3) * 100}%` }} /></div>
        <p>{texts[step]}</p>
        <div className="tut-actions">
          {step === 'change' && <button className="btn-ghost" onClick={() => setStep('close')}>Ya lo cambié →</button>}
          {step === 'done'
            ? <button className="btn-primary" onClick={onClose}>¡Genial!</button>
            : <button className="tut-skip" onClick={onClose}>Salir</button>}
        </div>
      </div>
    </>
  );
}
