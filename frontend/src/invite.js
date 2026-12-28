// Código de invitación: la página solo se usa con él. Se revisa en el servidor (no está escrito en la página)
// y, una vez que se puso bien, queda guardado en este navegador para no pedirlo cada vez.
const LS_INVITE = 'mundimania:invite';

export const storedInvite = () => localStorage.getItem(LS_INVITE) || '';
export const saveInvite = (code) => localStorage.setItem(LS_INVITE, code);
export const forgetInvite = () => localStorage.removeItem(LS_INVITE);
/** Para mandar en cada pedido a la API (va codificado por si tiene tildes). */
export const inviteHeader = () => ({ 'X-Invite': encodeURIComponent(storedInvite()) });

async function post(path, body, method = 'POST') {
  const r = await fetch('/api' + path, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  const data = await r.json().catch(() => ({}));
  if (r.status === 429) throw Object.assign(new Error('too_many'), { status: 429 });
  if (!r.ok && r.status !== 403) throw Object.assign(new Error(data.error || `HTTP ${r.status}`), { status: r.status });
  return { status: r.status, ...data };
}

/** ¿Sirve este código? true / false (tira un error si no se pudo preguntar). */
export async function checkInvite(code) {
  return !!(await post('/invite', { code })).ok;
}

/** Modo admin: con el código de admin devuelve { ok, invite } (invite null = el de siempre). */
export async function adminLogin(admin) {
  const r = await post('/admin', { admin });
  return r.status === 403 ? { ok: false } : r;
}

/** Modo admin: cambia el código de invitación para todos. */
export async function adminSetInvite(admin, invite) {
  const r = await post('/admin/invite', { admin, invite }, 'PUT');
  if (r.status === 403) throw new Error('forbidden');
  return r.invite;
}
