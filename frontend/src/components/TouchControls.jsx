import { useEffect, useRef, useState } from 'react';

// Controles en pantalla para jugar en tablet y celular.
// Cada zona (flechas y botones A/B) sigue a todos los dedos a la vez: se puede mantener una flecha
// y tocar A o B, y deslizar el dedo de una flecha a otra sin levantarlo.

const REACH = 24; // un dedo que cae en el hueco entre botones cuenta para el más cercano (px)

export default function TouchControls({ mode, engineRef }) {
  const rootRef = useRef(null);
  const fingers = useRef(new Map()); // pointerId -> tecla
  const held = useRef(new Set());
  const [pressed, setPressed] = useState(() => new Set());

  const keyAt = (x, y) => {
    let best = null, bestD = REACH;
    for (const el of rootRef.current?.querySelectorAll('[data-k]') || []) {
      const r = el.getBoundingClientRect();
      const dx = Math.max(r.left - x, 0, x - r.right), dy = Math.max(r.top - y, 0, y - r.bottom);
      const d = Math.hypot(dx, dy);
      if (d < bestD) { best = el.dataset.k; bestD = d; }
    }
    return best;
  };

  const sync = () => {
    const now = new Set([...fingers.current.values()].filter(Boolean));
    const eng = engineRef.current;
    for (const k of held.current) if (!now.has(k)) eng?.setKey(k, false);
    for (const k of now) if (!held.current.has(k)) eng?.setKey(k, true);
    held.current = now;
    setPressed(now);
  };

  const onDown = (e) => {
    e.preventDefault();
    e.currentTarget.setPointerCapture?.(e.pointerId);
    fingers.current.set(e.pointerId, keyAt(e.clientX, e.clientY));
    sync();
  };
  const onMove = (e) => {
    if (!fingers.current.has(e.pointerId)) return;
    const k = keyAt(e.clientX, e.clientY);
    if (k !== fingers.current.get(e.pointerId)) { fingers.current.set(e.pointerId, k); sync(); }
  };
  const onUp = (e) => {
    if (fingers.current.delete(e.pointerId)) sync();
  };

  // al desaparecer los controles (o si la ventana pierde el foco) se sueltan todas las teclas
  useEffect(() => {
    const releaseAll = () => { fingers.current.clear(); sync(); };
    window.addEventListener('blur', releaseAll);
    return () => {
      window.removeEventListener('blur', releaseAll);
      for (const k of held.current) engineRef.current?.setKey(k, false);
      held.current = new Set();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const zone = {
    onPointerDown: onDown, onPointerMove: onMove, onPointerUp: onUp, onPointerCancel: onUp,
    onLostPointerCapture: onUp, onContextMenu: (e) => e.preventDefault(),
  };
  const key = (k, label, className) => (
    <div key={k} data-k={k} role="button" aria-label={k} className={`tc-key ${className} ${pressed.has(k) ? 'is-down' : ''}`}>{label}</div>
  );

  return (
    <div ref={rootRef} className={`touch-controls tc-${mode}`}>
      <div className="tc-dpad tc-zone" {...zone}>
        {mode === 'pad' && key('up', '▲', 'tc-up')}
        {key('left', '◀', 'tc-left')}
        {key('right', '▶', 'tc-right')}
        {mode === 'pad' && key('down', '▼', 'tc-down')}
      </div>
      <div className="tc-actions tc-zone" {...zone}>
        {key('space', 'A', 'tc-a')}
        {mode === 'pad' && key('z', 'B', 'tc-b')}
      </div>
    </div>
  );
}
