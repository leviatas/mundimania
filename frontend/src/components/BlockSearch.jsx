import { useEffect, useMemo, useRef, useState } from 'react';
import { BLOCKS, EASY_BLOCKS } from '../blocks/defs.js';
import { DOCS } from '../blocks/docs.js';
import { blockLabel, blockPlace } from '../blocks/setup.js';
import { BlockPreview, VAR_BLOCKS } from './Manual.jsx';
import Modal from './Modal.jsx';

const norm = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const ALL = [...BLOCKS, ...VAR_BLOCKS, ...EASY_BLOCKS];

/** Los bloques (de ese modo) que tienen todas las palabras de q, en el texto del bloque o en su explicación. */
function useResults(mode, q) {
  const index = useMemo(() => ALL.map((d) => {
    const place = blockPlace(d.type, mode);
    const label = blockLabel(d.type);
    return place && { d, place, l: norm(label), doc: norm(DOCS[d.type]?.d) };
  }).filter(Boolean), [mode]);
  return useMemo(() => {
    const words = norm(q).split(/\s+/).filter(Boolean);
    if (!words.length) return null;
    const inLabel = (x) => words.every((w) => x.l.includes(w));
    const inAny = (x) => words.every((w) => x.l.includes(w) || x.doc.includes(w));
    // primero los que lo dicen en el bloque, después los que lo dicen en la explicación; los de Pro (estando en Fácil) al final
    const score = (x) => (inLabel(x) ? 0 : 2) + (x.place.pro ? 1 : 0);
    return index.filter(inAny).sort((a, b) => score(a) - score(b));
  }, [index, q]);
}

function ResultList({ q, results, max, onPick }) {
  if (!results) return null;
  return (
    <>
      {results.length === 0 && <p className="block-search-none">No hay bloques con “{q}”. Probá con otra palabra.</p>}
      {results.slice(0, max).map((x) => (
        <button key={x.d.type} role="option" aria-selected="false" className="block-search-item" onClick={() => onPick(x)}
          title={DOCS[x.d.type]?.d || ''}>
          <BlockPreview d={x.d} />
          <small>📍 {x.place.pro ? '🧩 Pro: ' : ''}{x.place.icon} {x.place.name}{x.place.group ? ` (${x.place.group})` : ''}</small>
        </button>
      ))}
      {results.length > max && <p className="block-search-none">…y {results.length - max} más. Escribí otra palabra para achicar la lista.</p>}
    </>
  );
}

/**
 * 🔎 Buscador de bloques de la barra de "Programando a": escribís unas palabras y muestra los bloques que las tienen.
 * Al tocar uno, onShow(type, place) lo señala en la paleta.
 */
export default function BlockSearch({ mode, onShow }) {
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const boxRef = useRef(null);
  const results = useResults(mode, q);
  // se cierra al tocar afuera
  useEffect(() => {
    if (!open) return undefined;
    const off = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', off);
    return () => document.removeEventListener('pointerdown', off);
  }, [open]);
  // la lista va debajo del buscador, pero siempre adentro de la pantalla (en celular el buscador está a la izquierda)
  useEffect(() => {
    if (!open) return undefined;
    const place = () => {
      const r = boxRef.current?.getBoundingClientRect();
      if (!r) return;
      const w = Math.min(420, window.innerWidth - 16);
      setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, window.innerWidth - w - 8)), width: w });
    };
    place();
    window.addEventListener('resize', place);
    return () => window.removeEventListener('resize', place);
  }, [open]);
  const pick = (x) => { setOpen(false); onShow(x.d.type, x.place); };

  return (
    <div className="block-search" ref={boxRef}>
      <input type="search" value={q} placeholder="🔎 Buscar" aria-label="Buscar bloques (Ctrl + F)" title="Buscar bloques (Ctrl + F)"
        onChange={(e) => { setQ(e.target.value); setOpen(true); }} onFocus={() => setOpen(true)}
        onKeyDown={(e) => {
          if (e.key === 'Escape') { setOpen(false); e.currentTarget.blur(); }
          if (e.key === 'Enter' && results?.[0]) pick(results[0]);
        }} />
      {open && results && (
        <div className="block-search-pop" role="listbox" style={pos || undefined}>
          <ResultList q={q} results={results} max={12} onPick={pick} />
        </div>
      )}
    </div>
  );
}

/** El mismo buscador en una ventana (se abre con Ctrl + F). */
export function BlockSearchModal({ mode, onShow, onClose }) {
  const [q, setQ] = useState('');
  const results = useResults(mode, q);
  const pick = (x) => { onClose(); onShow(x.d.type, x.place); };
  return (
    <Modal title="🔎 Buscar bloques" onClose={onClose}>
      <input type="search" className="block-search-big" autoFocus value={q} placeholder="Escribí lo que querés que haga: saltar, sonido, tecla…"
        aria-label="Buscar bloques" onChange={(e) => setQ(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter' && results?.[0]) pick(results[0]); }} />
      {results
        ? <div className="block-search-list" role="listbox"><ResultList q={q} results={results} max={40} onPick={pick} /></div>
        : <p className="block-search-none">Tocá un bloque de la lista y te muestro dónde está en la paleta para que lo arrastres. 👆</p>}
    </Modal>
  );
}
