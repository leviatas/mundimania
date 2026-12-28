import { useEffect, useState } from 'react';
import { checkInvite, forgetInvite, saveInvite, storedInvite } from '../invite.js';

/**
 * 🔑 La puerta de entrada: hasta que no se pone el código de invitación, no se ve la página.
 * Si ya se puso en este navegador, se revisa sin preguntar (por si el admin lo cambió).
 */
export default function InviteGate({ children }) {
  // 'checking': revisando el guardado · 'ask': hay que ponerlo · 'ok': adelante
  const [state, setState] = useState(() => (storedInvite() ? 'checking' : 'ask'));
  const [code, setCode] = useState('');
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (state !== 'checking') return;
    checkInvite(storedInvite())
      .then((ok) => { if (!ok) forgetInvite(); setState(ok ? 'ok' : 'ask'); if (!ok) setMsg('El código cambió: pedile el nuevo a quien te invitó.'); })
      // sin conexión: si ya lo habían puesto bien, se puede seguir usando
      .catch(() => setState('ok'));
  }, [state]);
  // si la API dice que el código ya no sirve (lo cambió el admin), se vuelve a pedir
  useEffect(() => {
    const again = () => { setMsg('El código cambió: pedile el nuevo a quien te invitó.'); setState('ask'); };
    window.addEventListener('mundimania:invite', again);
    return () => window.removeEventListener('mundimania:invite', again);
  }, []);

  if (state === 'ok') return children;
  if (state === 'checking') return <div className="gate"><div className="gate-card"><p className="gate-wait">🧩 Cargando…</p></div></div>;

  const enter = async (e) => {
    e.preventDefault();
    if (!code.trim() || busy) return;
    setBusy(true);
    setMsg('');
    try {
      if (await checkInvite(code)) { saveInvite(code.trim()); setState('ok'); return; }
      setMsg('Ese código no es. Fijate bien cómo se escribe.');
    } catch (err) {
      setMsg(err.status === 429 ? 'Muchos intentos seguidos. Esperá un ratito y probá de nuevo.' : 'No me pude conectar. Revisá internet y probá de nuevo.');
    } finally { setBusy(false); }
  };
  return (
    <div className="gate">
      <form className="gate-card" onSubmit={enter}>
        <h1>🧩 Mundi<span>manía</span></h1>
        <p>Para entrar necesitás el <b>código de invitación</b>.</p>
        <input autoFocus value={code} onChange={(e) => setCode(e.target.value)} placeholder="Código de invitación"
          aria-label="Código de invitación" autoComplete="off" autoCapitalize="off" spellCheck="false" />
        {msg && <p className="gate-msg" role="alert">{msg}</p>}
        <button className="btn-primary" type="submit" disabled={busy || !code.trim()}>{busy ? 'Revisando…' : '🔑 Entrar'}</button>
      </form>
    </div>
  );
}
