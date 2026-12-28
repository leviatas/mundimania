import { useState } from 'react';
import Modal from './Modal.jsx';
import { adminLogin, adminSetInvite, saveInvite } from '../invite.js';

/** 🛠️ Modo admin (se abre tocando la versión): con el código de admin se ve y se cambia el código de invitación. */
export default function AdminDialog({ onClose }) {
  const [admin, setAdmin] = useState('');
  const [info, setInfo] = useState(null); // { invite } cuando entró
  const [next, setNext] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async (f) => {
    setBusy(true); setMsg('');
    try { await f(); } catch (e) {
      setMsg(e.status === 429 ? 'Muchos intentos seguidos. Esperá un ratito.' : e.message === 'invalid_invite' ? 'El código tiene que tener entre 4 y 40 letras o números.' : 'No me pude conectar con el servidor.');
    } finally { setBusy(false); }
  };
  const login = (e) => { e.preventDefault(); run(async () => {
    const r = await adminLogin(admin);
    if (!r.ok) { setMsg('Ese no es el código de admin.'); return; }
    setInfo({ invite: r.invite });
  }); };
  const change = (e) => { e.preventDefault(); run(async () => {
    const invite = await adminSetInvite(admin, next.trim());
    saveInvite(invite); // este navegador sigue adentro con el nuevo
    setInfo({ invite }); setNext('');
    setMsg('✅ Listo: desde ahora se entra con el código nuevo. Los que tenían el viejo lo van a tener que poner otra vez.');
  }); };

  return (
    <Modal title="🛠️ Modo admin" onClose={onClose}>
      {!info ? (
        <form className="admin-form" onSubmit={login}>
          <label>Código de admin
            <input type="password" autoFocus value={admin} onChange={(e) => setAdmin(e.target.value)} autoComplete="off" />
          </label>
          {msg && <p className="gate-msg" role="alert">{msg}</p>}
          <button className="btn-primary" disabled={busy || !admin}>Entrar</button>
        </form>
      ) : (
        <form className="admin-form" onSubmit={change}>
          <p>Código de invitación actual: <b>{info.invite ?? 'el de siempre'}</b></p>
          <label>Código nuevo
            <input autoFocus value={next} onChange={(e) => setNext(e.target.value)} autoComplete="off" placeholder="Por ejemplo: Verano2027" />
          </label>
          <small>Se compara sin mayúsculas, tildes ni espacios. Al cambiarlo, quienes tenían el viejo lo tienen que poner de nuevo.</small>
          {msg && <p className="gate-msg" role="status">{msg}</p>}
          <button className="btn-primary" disabled={busy || next.trim().length < 4}>Cambiar el código de invitación</button>
        </form>
      )}
    </Modal>
  );
}
