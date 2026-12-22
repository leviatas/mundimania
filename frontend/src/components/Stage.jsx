import { useEffect, useRef, useState } from 'react';
import { Engine } from '../engine/engine.js';
import TouchControls from './TouchControls.jsx';

const isTouch = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

export default function Stage({ engineRef, project, level = 0, selectedId, running, onRun, onStop, callbacks, full, setFull, editable = true,
  onUndo, onRedo, canUndo, canRedo, onCopySprite, onDeleteSprite, canDeleteSprite = true }) {
  const canvasRef = useRef(null);
  const [controls, setControls] = useState('none');
  const [ask, setAsk] = useState(null); // {q, resolve}
  const [answer, setAnswer] = useState('');
  const [zoom, setZoom] = useState(1);
  const [intro, setIntro] = useState(null); // {text, lines}: cómo se juega, con el juego en pausa
  const [menu, setMenu] = useState(null); // {id, x, y}: menú del clic derecho sobre un objeto
  const cbRef = useRef(callbacks);
  cbRef.current = callbacks;

  useEffect(() => {
    const eng = new Engine(canvasRef.current, {
      onRunChange: (r) => cbRef.current.onRunChange?.(r),
      onError: (m) => cbRef.current.onError?.(m),
      onSpriteMoved: (id, x, y, dir) => cbRef.current.onSpriteMoved?.(id, x, y, dir),
      onSpriteResized: (id, patch) => cbRef.current.onSpriteResized?.(id, patch),
      onSelect: (id) => cbRef.current.onSelect?.(id),
      onSpriteMenu: (id, x, y) => setMenu({ id, x, y }),
      onControls: (m) => setControls(m),
      onZoom: (z) => setZoom(z),
      onIntro: (v) => setIntro(v),
      onAsk: (q) => new Promise((resolve) => { setAnswer(''); setAsk({ q, resolve }); }),
    });
    engineRef.current = eng;
    if (import.meta.env.DEV) window.__engine = eng; // para pruebas automáticas
    return () => { eng.destroy(); engineRef.current = null; };
  }, [engineRef]);

  useEffect(() => { engineRef.current?.setProject(project, level); }, [project, level, engineRef]);
  useEffect(() => { if (engineRef.current) engineRef.current.selectedId = selectedId; }, [selectedId, engineRef]);
  useEffect(() => { if (engineRef.current) engineRef.current.editable = editable; }, [editable, engineRef]);
  useEffect(() => { if (!running) { setAsk(null); setIntro(null); } else setMenu(null); }, [running]);

  // el menú se cierra al tocar afuera, con ESC o si cambia la pantalla
  useEffect(() => {
    if (!menu) return undefined;
    const close = (e) => { if (!(e.target instanceof Element) || !e.target.closest('.sprite-menu')) setMenu(null); };
    const esc = (e) => { if (e.key === 'Escape') setMenu(null); };
    const off = () => setMenu(null);
    document.addEventListener('pointerdown', close, true);
    document.addEventListener('keydown', esc);
    window.addEventListener('resize', off);
    window.addEventListener('blur', off);
    return () => {
      document.removeEventListener('pointerdown', close, true);
      document.removeEventListener('keydown', esc);
      window.removeEventListener('resize', off);
      window.removeEventListener('blur', off);
    };
  }, [menu]);
  const menuDo = (fn) => { const id = menu?.id; setMenu(null); if (id) fn?.(id); };

  // En computadora se juega con el teclado: los botones táctiles solo aparecen en pantallas táctiles.
  const effective = !isTouch ? 'none' : controls === 'auto' ? 'pad' : controls;

  // Pantalla completa de verdad donde el navegador lo permite (Android, tablets); en iPhone queda la versión CSS.
  const toggleFull = () => {
    const next = !full;
    setFull(next);
    const d = document;
    try {
      if (next && isTouch && !d.fullscreenElement && d.documentElement.requestFullscreen) {
        d.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
      } else if (!next && d.fullscreenElement) d.exitFullscreen().catch(() => {});
    } catch { /* sin soporte */ }
  };
  useEffect(() => {
    const onFs = () => { if (!document.fullscreenElement && full && editable) setFull(false); };
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, [full, setFull, editable]);

  const submitAsk = (e) => {
    e.preventDefault();
    ask?.resolve(answer);
    setAsk(null);
  };

  return (
    <div className={`stage-wrap ${full ? 'is-full' : ''}`}>
      <div className="stage-bar">
        <button className="btn-run" onClick={onRun} title="Empezar" aria-label="Empezar">▶</button>
        <button className="btn-stop" onClick={onStop} title="Detener" aria-label="Detener">■</button>
        <span className="stage-title">{project?.title}{project?.levels?.length > 0 && !running ? ` · Nivel ${level + 1}` : ''}</span>
        {onUndo && !running && !full && (
          <span className="stage-undo">
            <button onClick={onUndo} disabled={!canUndo} title="Deshacer el último cambio del escenario" aria-label="Deshacer en el escenario">↶</button>
            <button onClick={onRedo} disabled={!canRedo} title="Rehacer" aria-label="Rehacer en el escenario">↷</button>
          </span>
        )}
        <button className="btn-ghost" onClick={toggleFull} title="Pantalla completa" aria-label="Pantalla completa">
          {full ? '🗗' : '⛶'}
        </button>
      </div>
      <div className="stage-box">
        <canvas ref={canvasRef} className="stage-canvas" />
        {!running && editable && !full && <div className="stage-hint">
          {project?.stage && (project.stage.w > 1 || project.stage.h > 1)
            ? 'Arrastrá los objetos o el fondo para moverte'
            : 'Arrastrá los objetos para ubicarlos'}
          {isTouch ? ' · Pellizcá para acercar' : ' · Ctrl + rueda para acercar'}
        </div>}
        {!running && Math.abs(zoom - 1) > 0.001 && (
          <button className="stage-zoom" onClick={() => engineRef.current?.resetZoom()} title="Volver al tamaño normal">
            🔍 {Math.round(zoom * 100)}%
          </button>
        )}
        {intro && running && (
          <div className="intro-box" role="dialog" aria-label="Cómo se juega">
            <div className="intro-card">
              {intro.text && <p className="intro-text">{intro.text}</p>}
              {intro.lines.length > 0 && (
                <ul className="intro-lines">
                  {intro.lines.map((l, i) => (
                    <li key={i}><span className="intro-who">{l.costume?.startsWith('#') ? '🎮' : l.costume} {l.who}</span> {l.help}</li>
                  ))}
                </ul>
              )}
              <button className="intro-go" autoFocus onClick={() => engineRef.current?.beginPlay()}>¡A jugar! ▶</button>
            </div>
          </div>
        )}
        {ask && (
          <form className="ask-box" onSubmit={submitAsk}>
            <input autoFocus value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder={ask.q} maxLength={100} />
            <button type="submit">✔</button>
          </form>
        )}
      </div>
      {menu && !running && (
        <div className="sprite-menu" role="menu" onContextMenu={(e) => e.preventDefault()}
          style={{ left: Math.min(menu.x, window.innerWidth - 170), top: Math.min(menu.y, window.innerHeight - 100) }}>
          <button role="menuitem" autoFocus onClick={() => menuDo(onCopySprite)}>📋 Copiar</button>
          <button role="menuitem" className="danger" disabled={!canDeleteSprite} onClick={() => menuDo(onDeleteSprite)}
            title={canDeleteSprite ? 'Eliminar este objeto' : 'Tiene que quedar al menos un objeto'}>🗑️ Eliminar</button>
        </div>
      )}
      {running && effective !== 'none' && <TouchControls mode={effective} engineRef={engineRef} />}
    </div>
  );
}
