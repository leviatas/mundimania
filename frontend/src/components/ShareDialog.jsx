import { useState } from 'react';
import Modal from './Modal.jsx';

export default function ShareDialog({ project, serverId, onClose, onSave, onChangeMeta }) {
  const [shared, setShared] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [copied, setCopied] = useState(null);

  const base = `${location.origin}${location.pathname}`;
  const playLink = savedId && `${base}#/play/${savedId}`;
  const editLink = savedId && `${base}#/p/${savedId}`;

  const save = async () => {
    setBusy(true); setError(null);
    try { setSavedId(await onSave({ shared })); }
    catch (e) { setError(e.message === 'too_many' ? 'Guardaste muchas veces seguidas, esperá un ratito.' : 'No se pudo guardar. ¿Hay internet?'); }
    finally { setBusy(false); }
  };

  const copy = async (text, which) => {
    try { await navigator.clipboard.writeText(text); setCopied(which); } catch { window.prompt('Copiá el enlace:', text); }
  };

  return (
    <Modal title="💾 Guardar y compartir" onClose={onClose}>
      <label className="field">
        <span>Nombre del proyecto</span>
        <input value={project.title} maxLength={60} onChange={(e) => onChangeMeta({ title: e.target.value })} />
      </label>
      <label className="field">
        <span>Tu apodo (no pongas tu nombre real 😉)</span>
        <input value={project.author} maxLength={30} onChange={(e) => onChangeMeta({ author: e.target.value })} placeholder="ej: DragónVeloz" />
      </label>
      <label className="check">
        <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
        <span>Publicar en la galería de la comunidad</span>
      </label>
      <button className="btn-primary big" onClick={save} disabled={busy}>
        {busy ? 'Guardando…' : serverId ? 'Guardar cambios' : 'Guardar en la nube'}
      </button>
      {error && <p className="error">{error}</p>}
      {savedId && (
        <div className="share-links">
          <p>✅ ¡Guardado! Compartí estos enlaces:</p>
          <div className="link-row">
            <span>🎮 Para jugar</span>
            <input readOnly value={playLink} onFocus={(e) => e.target.select()} />
            <button onClick={() => copy(playLink, 'play')}>{copied === 'play' ? '✔' : '📋'}</button>
          </div>
          <div className="link-row">
            <span>🧩 Para ver bloques</span>
            <input readOnly value={editLink} onFocus={(e) => e.target.select()} />
            <button onClick={() => copy(editLink, 'edit')}>{copied === 'edit' ? '✔' : '📋'}</button>
          </div>
          {navigator.share && (
            <button className="btn-primary" onClick={() => navigator.share({ title: project.title, text: '¡Mirá el juego que hice!', url: playLink }).catch(() => {})}>
              📤 Compartir…
            </button>
          )}
        </div>
      )}
    </Modal>
  );
}
