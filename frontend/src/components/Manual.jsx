import { useEffect, useMemo, useRef, useState } from 'react';
import Modal from './Modal.jsx';
import { BLOCKS as PRO_BLOCKS, CATEGORIES, EASY_BLOCKS, EASY_CATEGORIES } from '../blocks/defs.js';

const BLOCKS = [...PRO_BLOCKS, ...EASY_BLOCKS];
import { DOCS, CONCEPTS } from '../blocks/docs.js';
import { canSpeak, say, hush } from '../speech.js';

const VAR_COLOUR = '#FF8C1A';
export const VAR_BLOCKS = [
  { type: 'variables_set', cat: 'variables', kind: 'stmt', parts: ['fijar', { dd: 'mi variable' }, 'a', { num: 0 }] },
  { type: 'math_change', cat: 'variables', kind: 'stmt', parts: ['sumar a', { dd: 'mi variable' }, { num: 1 }] },
  { type: 'variables_get', cat: 'variables', kind: 'num', parts: ['mi variable'] },
];
const SECTIONS = [
  { id: 'basics', icon: '💡', name: 'Ideas básicas', colour: '#5b6bff' },
  ...CATEGORIES.slice(0, 7),
  { id: 'variables', icon: '📦', name: 'Variables', colour: VAR_COLOUR },
  ...CATEGORIES.slice(7),
  ...EASY_CATEGORIES.map((c) => ({ ...c, name: `⭐ ${c.name}` })),
];
const colourOf = Object.fromEntries(SECTIONS.map((s) => [s.id, s.colour]));

const norm = (t) => String(t).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Convierte la definición de un bloque en partes para dibujarlo (texto, huecos, listas). */
function partsOf(d) {
  if (d.parts) return d.parts;
  const out = [];
  for (const tok of d.msg.split(/(%\d+)/)) {
    const m = tok.match(/^%(\d+)$/);
    if (!m) { if (tok.trim()) out.push(tok.trim()); continue; }
    const a = d.args?.[Number(m[1]) - 1];
    if (!a) continue;
    if (a.type === 'field_dropdown') {
      let opts = a.options;
      if (typeof opts === 'function') { try { opts = opts(); } catch { opts = [['…']]; } }
      out.push({ dd: opts?.[0]?.[0] ?? '…' });
    } else if (a.type === 'field_input') out.push({ txt: a.text });
    else if (a.type === 'field_variable') out.push({ dd: a.variable });
    else if (a.type === 'field_number') out.push({ num: a.value });
    else if (a.type === 'input_value' && a._shadow?.type === 'math_number') out.push({ num: a._shadow.fields.NUM });
    else if (a.type === 'input_value' && a._shadow?.type === 'text') out.push({ txt: a._shadow.fields.TEXT });
    else if (a.type === 'input_value') out.push({ bool: true });
    else if (a.type === 'input_statement') out.push({ stmt: true });
  }
  return out;
}

export function BlockPreview({ d }) {
  const parts = partsOf(d);
  const head = parts.filter((p) => !p.stmt);
  const mouths = parts.filter((p) => p.stmt).length;
  return (
    <span className={`bp bp-${d.kind} ${mouths ? 'bp-c' : ''}`} style={{ '--c': colourOf[d.cat] }}>
      <span className="bp-row">
        {head.map((p, i) => typeof p === 'string' ? <span key={i}>{p}</span>
          : p.num !== undefined ? <span key={i} className="bp-num">{p.num}</span>
          : p.txt !== undefined ? <span key={i} className="bp-txt">{p.txt}</span>
          : p.dd !== undefined ? <span key={i} className="bp-dd">{p.dd} ▾</span>
          : <span key={i} className="bp-bool" />)}
      </span>
      {Array.from({ length: mouths }, (_, i) => <span key={i} className="bp-mouth" />)}
    </span>
  );
}

const ALL = [...BLOCKS, ...VAR_BLOCKS].filter((d) => DOCS[d.type]);
const textOf = (d) => partsOf(d).map((p) => (typeof p === 'string' ? p : p.dd ?? p.txt ?? p.num ?? '')).join(' ');

/**
 * Manual de bloques: ideas básicas + todos los bloques con qué hacen y un ejemplo.
 * focus: tipo de bloque para mostrar resaltado. onUse(type): agrega el bloque al objeto actual.
 */
export default function Manual({ onClose, focus, onUse, mode }) {
  const home = mode === 'facil' ? EASY_CATEGORIES[0].id : 'basics';
  const startSec = focus ? (ALL.find((d) => d.type === focus)?.cat || home) : home;
  const [sec, setSec] = useState(startSec);
  const [q, setQ] = useState('');
  const listRef = useRef(null);

  const items = useMemo(() => {
    if (q.trim()) {
      const k = norm(q.trim());
      // primero los bloques cuyo texto coincide, después los que lo nombran en la explicación
      const hit = ALL.filter((d) => norm(textOf(d)).includes(k));
      return [...hit, ...ALL.filter((d) => !hit.includes(d) && norm(`${DOCS[d.type].d} ${DOCS[d.type].ej || ''}`).includes(k))];
    }
    return sec === 'basics' ? null : ALL.filter((d) => d.cat === sec);
  }, [q, sec]);

  useEffect(() => {
    if (!focus) return;
    const el = listRef.current?.querySelector(`[data-type="${focus}"]`);
    el?.scrollIntoView({ block: 'center' });
  }, [focus]);
  useEffect(() => () => hush(), []);
  // que se vea la pestaña elegida (en pantallas chicas las pestañas se deslizan)
  useEffect(() => {
    document.querySelector('.manual-tabs .is-sel')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [sec]);

  const speakDoc = (d) => say(`${textOf(d)}. ${DOCS[d.type].d} ${DOCS[d.type].ej ? 'Por ejemplo: ' + DOCS[d.type].ej : ''}`);

  return (
    <Modal title="📖 Manual de Mundimanía" onClose={onClose} wide>
      <div className="manual">
        <input className="manual-search" type="search" placeholder="🔎 Buscar un bloque (ej: saltar, puntos, tecla)…"
          value={q} onChange={(e) => setQ(e.target.value)} aria-label="Buscar en el manual" />
        <div className="manual-tabs" role="tablist">
          {SECTIONS.map((s) => (
            <button key={s.id} role="tab" aria-selected={!q && sec === s.id} className={!q && sec === s.id ? 'is-sel' : ''}
              style={{ '--c': s.colour }} onClick={() => { setQ(''); setSec(s.id); listRef.current?.scrollTo(0, 0); }}>
              {s.icon} {s.name}
            </button>
          ))}
        </div>
        <div className="manual-list" ref={listRef}>
          {!items && CONCEPTS.map((c) => (
            <div key={c.title} className="manual-concept">
              <span className="mc-emoji">{c.emoji}</span>
              <div>
                <h4>{c.title}{canSpeak && <button className="mi-say" onClick={() => say(`${c.title}. ${c.text}`)} aria-label={`Escuchar ${c.title}`}>🔊</button>}</h4>
                <p>{c.text}</p>
              </div>
            </div>
          ))}
          {items && !items.length && <p className="manual-empty">No encontré bloques con “{q}”. Probá con otra palabra.</p>}
          {items?.map((d) => (
            <div key={d.type} data-type={d.type} className={`manual-item ${d.type === focus ? 'is-focus' : ''}`}>
              <div className="mi-block"><BlockPreview d={d} /></div>
              <p className="mi-desc">{DOCS[d.type].d}</p>
              {DOCS[d.type].ej && <p className="mi-ej"><b>Ejemplo:</b> {DOCS[d.type].ej}</p>}
              <div className="mi-actions">
                {canSpeak && <button className="btn-small" onClick={() => speakDoc(d)} aria-label="Escuchar">🔊 Escuchar</button>}
                {onUse && BLOCKS.some((b) => b.type === d.type) && (
                  <button className="btn-small" onClick={() => onUse(d.type)}>➕ Usar este bloque</button>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </Modal>
  );
}
