// Controles en pantalla para jugar en tablet y celular.
function Key({ k, label, engineRef, className = '' }) {
  const set = (down) => (e) => {
    e.preventDefault();
    if (down) e.currentTarget.setPointerCapture?.(e.pointerId);
    engineRef.current?.setKey(k, down);
  };
  return (
    <button
      className={`tc-key ${className}`}
      onPointerDown={set(true)}
      onPointerUp={set(false)}
      onPointerCancel={set(false)}
      onLostPointerCapture={set(false)}
      onContextMenu={(e) => e.preventDefault()}
      aria-label={k}
    >
      {label}
    </button>
  );
}

export default function TouchControls({ mode, engineRef }) {
  return (
    <div className={`touch-controls tc-${mode}`}>
      <div className="tc-dpad">
        {mode === 'pad' && <Key k="up" label="▲" engineRef={engineRef} className="tc-up" />}
        <Key k="left" label="◀" engineRef={engineRef} className="tc-left" />
        <Key k="right" label="▶" engineRef={engineRef} className="tc-right" />
        {mode === 'pad' && <Key k="down" label="▼" engineRef={engineRef} className="tc-down" />}
      </div>
      <div className="tc-actions">
        <Key k="space" label="A" engineRef={engineRef} className="tc-a" />
        {mode === 'pad' && <Key k="z" label="B" engineRef={engineRef} className="tc-b" />}
      </div>
    </div>
  );
}
