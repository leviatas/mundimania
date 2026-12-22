import { useState } from 'react';
import Modal from './Modal.jsx';
import { ownerKey } from '../project.js';

/** Por qué no se puede publicar: hay un nombre que no se permite en la galería de la comunidad. */
function blockedMsg(info = {}) {
  const where = info.field === 'title' ? 'el nombre del proyecto'
    : info.field === 'author' ? 'tu apodo'
    : `el nombre del objeto “${info.sprite || ''}”`;
  return `🚫 Para publicar en la comunidad, cambiá ${where}: tiene un nombre que no se puede usar. `
    + '(Si no lo publicás en la galería, lo podés guardar igual.)';
}

export default function ShareDialog({ project, serverId, onClose, onSave, onChangeMeta }) {
  const [shared, setShared] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [savedId, setSavedId] = useState(null);
  const [copied, setCopied] = useState(null);

  const base = `${location.origin}${location.pathname}`;
  const playLink = savedId && `${base}#/play/${savedId}`;
  const editLink = savedId && `${base}#/p/${savedId}`;
  const key = savedId && ownerKey(savedId);
  const keyLink = key && `${base}#/p/${savedId}?llave=${key}`;
  const [showKey, setShowKey] = useState(false);

  const save = async () => {
    setBusy(true); setError(null);
    try { setSavedId(await onSave({ shared })); }
    catch (e) { setError(e.message === 'blocked_name' ? blockedMsg(e.info)
      : e.message === 'too_many' ? 'Guardaste muchas veces seguidas, esperá un ratito.'
      : e.message === 'too_large' ? 'El proyecto quedó muy pesado (¿muchas imágenes de fondo?). Sacá alguna y probá de nuevo.'
      : 'No se pudo guardar. ¿Hay internet?'); }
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
          <p className="share-note">🔒 Con estos enlaces los demás pueden jugar y mirar tus bloques, pero no cambiar tu proyecto: si guardan, se hace una copia de ellos.</p>
          {keyLink && (showKey ? (
            <div className="share-key">
              <p>🔑 <b>Enlace con permiso para editar.</b> Quien lo abra puede cambiar <b>tu</b> proyecto. Usalo para seguir desde otro dispositivo, o dáselo solo a alguien de confianza.</p>
              <div className="link-row">
                <span>🔑 Para editar</span>
                <input readOnly value={keyLink} onFocus={(e) => e.target.select()} />
                <button onClick={() => copy(keyLink, 'key')}>{copied === 'key' ? '✔' : '📋'}</button>
              </div>
            </div>
          ) : (
            <button className="btn-link" onClick={() => setShowKey(true)}>🔑 Dar permiso para editar (por ejemplo, para seguir en otro dispositivo)</button>
          ))}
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
