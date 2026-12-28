import { useEffect, useMemo, useState } from 'react';
import qrcode from 'qrcode-generator';
import Modal from './Modal.jsx';
import { fetchPlayPass, guestPlayLink, revokePlayPass } from '../project.js';

/**
 * 📱 QR "solo para jugar": guarda el proyecto como está ahora y muestra un QR (y su enlace) con el que
 * cualquiera lo juega sin el código de invitación. Quien entra así no ve los bloques ni puede cambiar nada.
 */
export default function QrDialog({ project, onSave, onClose }) {
  const [link, setLink] = useState(null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);
  const [pid, setPid] = useState(null);
  const [revoked, setRevoked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    onSave()
      .then((id) => fetchPlayPass(id).then((pass) => { if (alive) { setPid(id); setLink(guestPlayLink(id, pass)); } }))
      .catch((e) => alive && setError(e.message === 'too_many' ? 'Guardaste muchas veces seguidas, esperá un ratito.'
        : e.message === 'too_large' ? 'El proyecto quedó muy pesado (¿muchas imágenes de fondo?). Sacá alguna y probá de nuevo.'
        : 'No se pudo guardar. ¿Hay internet?'));
    return () => { alive = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const img = useMemo(() => {
    if (!link) return null;
    const qr = qrcode(0, 'M');
    qr.addData(link);
    qr.make();
    return qr.createDataURL(8, 4);
  }, [link]);

  // 🚫 anular: los QR que ya se repartieron dejan de andar y queda uno nuevo
  const revoke = async () => {
    if (!window.confirm('¿Anular los QR de este juego que ya repartiste?\nVan a dejar de andar y se arma uno nuevo, para darlo solo a quien vos quieras.')) return;
    setBusy(true); setError(null);
    try { setLink(guestPlayLink(pid, await revokePlayPass(pid))); setRevoked(true); setCopied(false); }
    catch { setError('No se pudo anular el QR. ¿Hay internet?'); }
    finally { setBusy(false); }
  };

  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); } catch { window.prompt('Copiá el enlace:', link); }
  };

  return (
    <Modal title="📱 QR para jugar" onClose={onClose}>
      {!link && !error && <p>Guardando el proyecto…</p>}
      {error && <p className="error">{error}</p>}
      {link && (
        <div className="qr-box">
          <img className="qr-img" src={img} alt={`Código QR para jugar ${project.title}`} width={264} height={264} />
          <p className="share-note">🎮 Con este QR se puede <b>jugar</b> “{project.title}” <b>sin el código de invitación</b>.
            Quien entra así no ve los bloques ni puede cambiar nada.</p>
          <p className="share-note">✏️ Si después cambiás el juego y lo guardás, el QR muestra la versión nueva.</p>
          {revoked && <p className="qr-revoked" role="status">🚫 Listo: los QR anteriores ya no andan. Este es el nuevo.</p>}
          <div className="link-row">
            <span>🔗 Enlace</span>
            <input readOnly value={link} onFocus={(e) => e.target.select()} />
            <button onClick={copy}>{copied ? '✔' : '📋'}</button>
          </div>
          <div className="qr-actions">
            <a className="btn-ghost" href={img} download={`${(project.title || 'juego').replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'juego'}-QR.gif`}>⬇️ Bajar el QR</a>
            {navigator.share && (
              <button className="btn-primary" onClick={() => navigator.share({ title: project.title, text: '¡Jugá mi juego!', url: link }).catch(() => {})}>
                📤 Compartir…
              </button>
            )}
          </div>
          <button className="btn-link qr-revoke" onClick={revoke} disabled={busy}>
            {busy ? 'Anulando…' : '🚫 Anular los QR que ya repartí (y hacer uno nuevo)'}
          </button>
        </div>
      )}
    </Modal>
  );
}
