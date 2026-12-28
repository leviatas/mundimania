// Mundimanía API: guarda, comparte y lista proyectos de bloques.
// Sin dependencias externas: node:http + node:sqlite (Node 22.13+ / 24).
import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = process.env.DATA_DIR || './data';
const MAX_BODY = Number(process.env.MAX_BODY_BYTES || 3 * 1024 * 1024);
const GALLERY_ENABLED = (process.env.GALLERY_ENABLED ?? 'true') !== 'false';
const CREATE_LIMIT_PER_HOUR = Number(process.env.CREATE_LIMIT_PER_HOUR || 60);

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'mundimania.db'));
db.exec(`
  PRAGMA journal_mode = WAL;
  CREATE TABLE IF NOT EXISTS projects (
    id TEXT PRIMARY KEY,
    edit_token_hash TEXT NOT NULL,
    title TEXT NOT NULL,
    author TEXT NOT NULL DEFAULT '',
    data TEXT NOT NULL,
    thumbnail TEXT,
    shared INTEGER NOT NULL DEFAULT 0,
    likes INTEGER NOT NULL DEFAULT 0,
    plays INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX IF NOT EXISTS idx_projects_gallery ON projects(shared, updated_at);
  CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
`);

const q = {
  insert: db.prepare(`INSERT INTO projects (id, edit_token_hash, title, author, data, thumbnail, shared)
                      VALUES (?, ?, ?, ?, ?, ?, ?)`),
  get: db.prepare(`SELECT id, title, author, data, thumbnail, shared, likes, plays, created_at, updated_at
                   FROM projects WHERE id = ?`),
  token: db.prepare(`SELECT edit_token_hash FROM projects WHERE id = ?`),
  update: db.prepare(`UPDATE projects SET title = ?, author = ?, data = ?, thumbnail = ?, shared = ?,
                      updated_at = datetime('now') WHERE id = ?`),
  // guardado automático: no cambia si está publicado y, si no llega imagen, deja la que tenía
  autosave: db.prepare(`UPDATE projects SET title = ?, author = ?, data = ?, thumbnail = COALESCE(?, thumbnail),
                        updated_at = datetime('now') WHERE id = ?`),
  shared: db.prepare(`SELECT shared FROM projects WHERE id = ?`),
  del: db.prepare(`DELETE FROM projects WHERE id = ?`),
  gallery: db.prepare(`SELECT id, title, author, thumbnail, likes, plays, updated_at FROM projects
                       WHERE shared = 1 ORDER BY updated_at DESC LIMIT ? OFFSET ?`),
  galleryTop: db.prepare(`SELECT id, title, author, thumbnail, likes, plays, updated_at FROM projects
                          WHERE shared = 1 ORDER BY likes DESC, plays DESC LIMIT ? OFFSET ?`),
  like: db.prepare(`UPDATE projects SET likes = likes + 1 WHERE id = ?`),
  play: db.prepare(`UPDATE projects SET plays = plays + 1 WHERE id = ?`),
};

const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const newId = () => crypto.randomBytes(6).toString('base64url'); // 8 caracteres
const newToken = () => crypto.randomBytes(24).toString('base64url');

// Filtro muy básico para títulos/nombres visibles en la galería (público infantil).
const BAD_WORDS = (process.env.BAD_WORDS ||
  'puta,puto,mierda,concha,pija,verga,boludo,pelotudo,forro,culo,coger,sexo,fuck,shit,bitch,dick,porn,nazi')
  .split(',').map((w) => w.trim()).filter(Boolean);
function clean(text, max) {
  let t = String(text ?? '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, max);
  for (const w of BAD_WORDS) t = t.replace(new RegExp(w, 'gi'), '★'.repeat(w.length));
  return t;
}

// Nombres que no se pueden publicar en la galería de la comunidad (título, apodo ni nombres de objetos).
// Se guardan como hash para no dejarlos escritos en el código público; se pueden sumar más con
// BLOCKED_NAMES=nombre1,nombre2 en el .env. Se comparan palabra por palabra, sin mayúsculas ni tildes,
// con letras repetidas juntas (Kaaate), números como letras (K4t3), letras sueltas (K a t e) y k = c.
const NAME_SALT = 'mundimania-nombres:';
const canonName = (w) => w.replace(/(.)\1+/g, '$1').replace(/k/g, 'c');
const nameHash = (w) => sha(NAME_SALT + canonName(w)).slice(0, 24);
const BLOCKED_NAMES = new Set([
  'f3a09ae20b0721a1dcb71d48', '86bc7aba364e8ed307968741', 'c41fd2b7af09d96f2de5c9c1',
  '7ea5fb3df2b34a7ede76c762', '7fb05b2aa9593824ffc57a4c', 'c0984f864b66fa36a51c63b5',
  ...(process.env.BLOCKED_NAMES || '').split(',').map((w) => w.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''))
    .filter(Boolean).map(nameHash),
]);
function hasBlockedName(text) {
  const base = String(text ?? '').replace(/([a-z\u00e0-\u00ff])([A-Z])/g, '$1 $2') // camelCase: ElJuegoDeKate
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const leet = base.replace(/[4@]/g, 'a').replace(/3/g, 'e').replace(/[1!|]/g, 'i').replace(/0/g, 'o').replace(/[5$]/g, 's').replace(/7/g, 't');
  for (const t of [base, leet]) {
    const words = t.split(/[^a-z]+/).filter(Boolean);
    if (words.some((w) => BLOCKED_NAMES.has(nameHash(w)))) return true;
    // letras sueltas seguidas: "K a t e", "D.i.d.i"
    let run = '';
    for (const w of [...words, '--']) {
      if (w.length === 1) { run += w; continue; }
      if (run.length >= 3 && BLOCKED_NAMES.has(nameHash(run))) return true;
      run = '';
    }
  }
  return false;
}
/** Para publicar: qué nombre no se puede usar (o null si está todo bien). */
function blockedField(body) {
  if (hasBlockedName(body.title)) return { field: 'title' };
  if (hasBlockedName(body.author)) return { field: 'author' };
  const d = body.data || {};
  for (const l of [d, ...(Array.isArray(d.levels) ? d.levels : [])]) {
    for (const sp of (Array.isArray(l?.sprites) ? l.sprites : [])) {
      if (hasBlockedName(sp?.name)) return { field: 'sprite', sprite: String(sp.name).slice(0, 40) };
    }
  }
  return null;
}

// ---------- código de invitación ----------
// La página solo se usa con el código de invitación. El admin (con su código) lo puede ver y cambiar:
// el nuevo queda en la tabla settings. Como el repositorio es público, los códigos por defecto no
// están escritos acá: solo su huella (scrypt), igual que los nombres bloqueados. Se pueden cambiar
// con INVITE_CODE y ADMIN_CODE en el .env. Se comparan sin mayúsculas, tildes ni espacios.
const normCode = (s) => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, '');
const codeHash = (s) => crypto.scryptSync(normCode(s), 'mundimania-codigo:', 32).toString('hex');
const DEFAULT_INVITE_HASH = process.env.INVITE_CODE ? codeHash(process.env.INVITE_CODE)
  : 'b68defbd084fc5e7c4a2fdd2b27c63839dbd1b5be38f8cc21ae1c6dc6b72cdba';
const ADMIN_HASH = process.env.ADMIN_CODE ? codeHash(process.env.ADMIN_CODE)
  : 'f25dae59379e61e861d247fc658e36262dc6caf9cbd0536e5154b012da254aca';
const qs = {
  get: db.prepare('SELECT value FROM settings WHERE key = ?'),
  set: db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value'),
};
/** El código que puso el admin (o null: el de siempre). */
const savedInvite = () => qs.get.get('invite')?.value ?? null;
const sameHash = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
// scrypt es lento a propósito: los códigos que ya se revisaron se recuerdan (se borra al cambiar el código)
let okCodes = new Map();
function isInvite(code) {
  const n = normCode(code);
  if (!n || n.length > 60) return false;
  if (okCodes.has(n)) return okCodes.get(n);
  const saved = savedInvite();
  const ok = saved !== null ? sameHash(n, normCode(saved)) : sameHash(codeHash(n), DEFAULT_INVITE_HASH);
  if (okCodes.size > 500) okCodes = new Map();
  okCodes.set(n, ok);
  return ok;
}
const isAdmin = (code) => !!normCode(code) && normCode(code).length <= 60 && sameHash(codeHash(code), ADMIN_HASH);
// para que no se pueda probar código tras código: 20 intentos fallidos cada 15 minutos por IP
const fails = new Map();
const tooManyFails = (ip) => { const f = fails.get(ip); return !!f && Date.now() - f.start < 900_000 && f.count >= 20; };
function failed(ip) {
  const now = Date.now();
  const f = fails.get(ip);
  if (!f || now - f.start > 900_000) fails.set(ip, { start: now, count: 1 }); else f.count++;
  if (fails.size > 10_000) fails.clear();
}
/** El código que manda la página en cada pedido (va con encodeURIComponent por si tiene tildes). */
function inviteOf(req) {
  try { return decodeURIComponent(String(req.headers['x-invite'] || '')); } catch { return ''; }
}

// ---------- pase para jugar (el QR) ----------
// Un enlace con pase deja cargar y jugar UN proyecto sin el código de invitación (y nada más: no se
// puede guardar, ver la galería ni abrir otro proyecto). El pase es una firma del id con un secreto
// del servidor: PLAY_SECRET en el .env o, si no está, uno al azar que se guarda en la base.
const PLAY_SECRET = process.env.PLAY_SECRET || qs.get.get('play_secret')?.value || (() => {
  const v = crypto.randomBytes(32).toString('hex');
  qs.set.run('play_secret', v);
  return v;
})();
// Cada proyecto tiene una "generación" de pase (pass_gen): anular el QR la sube, y los QR viejos dejan de andar.
if (!db.prepare('PRAGMA table_info(projects)').all().some((c) => c.name === 'pass_gen')) {
  db.exec('ALTER TABLE projects ADD COLUMN pass_gen INTEGER NOT NULL DEFAULT 0');
}
const qp = {
  gen: db.prepare('SELECT pass_gen FROM projects WHERE id = ?'),
  bump: db.prepare('UPDATE projects SET pass_gen = pass_gen + 1 WHERE id = ?'),
};
const passOf = (id, gen = qp.gen.get(id)?.pass_gen ?? 0) => crypto.createHmac('sha256', PLAY_SECRET)
  .update(gen ? `pase:${id}:${gen}` : 'pase:' + id).digest('base64url').slice(0, 22); // gen 0: como los primeros QR
function hasPass(req, id) {
  const p = String(req.headers['x-play-pass'] || '');
  return !!id && p.length === 22 && sameHash(p, passOf(id));
}

function validThumb(t) {
  if (t == null || t === '') return null;
  if (typeof t !== 'string' || t.length > 200_000) return null;
  return /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(t) ? t : null;
}

function validData(d) {
  if (!d || typeof d !== 'object' || !Array.isArray(d.sprites)) return null;
  if (d.sprites.length > 60) return null;
  // niveles 2, 3…: cada uno con sus objetos (mismo tope que el nivel 1)
  if (d.levels !== undefined) {
    if (!Array.isArray(d.levels) || d.levels.length > 9) return null;
    if (!d.levels.every((l) => l && typeof l === 'object' && Array.isArray(l.sprites) && l.sprites.length <= 60)) return null;
  }
  return JSON.stringify(d);
}

// Límite simple de creación por IP (detrás de Cloudflare usamos CF-Connecting-IP).
const buckets = new Map();
function allowCreate(ip) {
  const now = Date.now();
  const b = buckets.get(ip) || { start: now, count: 0 };
  if (now - b.start > 3600_000) { b.start = now; b.count = 0; }
  b.count++;
  buckets.set(ip, b);
  return b.count <= CREATE_LIMIT_PER_HOUR;
}
setInterval(() => {
  const now = Date.now();
  for (const [k, b] of buckets) if (now - b.start > 3600_000) buckets.delete(k);
}, 600_000).unref();

const likedRecently = new Map(); // `${ip}:${id}` -> ts (evita likes repetidos)

function send(res, status, body) {
  const json = JSON.stringify(body);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(json);
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(Object.assign(new Error('too_large'), { status: 413 })); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch { reject(Object.assign(new Error('bad_json'), { status: 400 })); }
    });
    req.on('error', reject);
  });
}

function checkToken(id, req) {
  const row = q.token.get(id);
  if (!row) return 'not_found';
  const tok = req.headers['x-edit-token'];
  if (typeof tok !== 'string' || !tok) return 'forbidden';
  const a = Buffer.from(sha(tok));
  const b = Buffer.from(row.edit_token_hash);
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? 'ok' : 'forbidden';
}

function clientIp(req) {
  return req.headers['cf-connecting-ip'] || req.headers['x-real-ip'] || req.socket.remoteAddress || '?';
}

async function handle(req, res) {
  const url = new URL(req.url, 'http://x');
  const parts = url.pathname.replace(/\/+$/, '').split('/').filter(Boolean); // ['api', ...]
  if (parts[0] !== 'api') return send(res, 404, { error: 'not_found' });
  const [, resource, id, action] = parts;

  if (resource === 'health') return send(res, 200, { ok: true });

  // ¿este código de invitación sirve?
  if (resource === 'invite' && req.method === 'POST') {
    const ip = clientIp(req);
    if (tooManyFails(ip)) return send(res, 429, { error: 'too_many' });
    const body = await readBody(req);
    const ok = isInvite(body.code);
    if (!ok) failed(ip);
    return send(res, 200, { ok });
  }

  // modo admin: POST /api/admin { admin } da el código actual; PUT /api/admin/invite { admin, invite } lo cambia
  if (resource === 'admin') {
    const ip = clientIp(req);
    if (tooManyFails(ip)) return send(res, 429, { error: 'too_many' });
    const body = await readBody(req);
    if (!isAdmin(body.admin)) { failed(ip); return send(res, 403, { error: 'forbidden' }); }
    if (!id && req.method === 'POST') return send(res, 200, { ok: true, invite: savedInvite() });
    if (id === 'invite' && req.method === 'PUT') {
      const invite = String(body.invite ?? '').replace(/[\u0000-\u001f]/g, '').trim();
      if (normCode(invite).length < 4 || invite.length > 40) return send(res, 400, { error: 'invalid_invite' });
      qs.set.run('invite', invite);
      okCodes = new Map();
      return send(res, 200, { ok: true, invite });
    }
    return send(res, 404, { error: 'not_found' });
  }

  // con el pase del QR: solo cargar ese proyecto y contar que se jugó
  if (resource === 'projects' && req.headers['x-play-pass'] && !isInvite(inviteOf(req))) {
    const ip = clientIp(req);
    if (tooManyFails(ip)) return send(res, 429, { error: 'too_many' });
    if (!hasPass(req, id)) { failed(ip); return send(res, 401, { error: 'pass' }); }
    if (!action && req.method === 'GET') {
      const row = q.get.get(id);
      if (!row) return send(res, 404, { error: 'not_found' });
      return send(res, 200, { id: row.id, title: row.title, author: row.author, data: JSON.parse(row.data) });
    }
    if (action === 'play' && req.method === 'POST') { q.play.run(id); return send(res, 200, { ok: true }); }
    return send(res, 403, { error: 'pass_only_play' });
  }

  // todo lo demás, solo con el código de invitación
  if (!isInvite(inviteOf(req))) {
    const ip = clientIp(req);
    if (tooManyFails(ip)) return send(res, 429, { error: 'too_many' });
    failed(ip);
    return send(res, 401, { error: 'invite' });
  }

  if (resource === 'gallery' && req.method === 'GET') {
    if (!GALLERY_ENABLED) return send(res, 200, { items: [], enabled: false });
    const limit = Math.min(Math.max(Number(url.searchParams.get('limit')) || 24, 1), 60);
    const offset = Math.max(Number(url.searchParams.get('offset')) || 0, 0);
    const stmt = url.searchParams.get('sort') === 'top' ? q.galleryTop : q.gallery;
    return send(res, 200, { items: stmt.all(limit, offset), enabled: true });
  }

  if (resource !== 'projects') return send(res, 404, { error: 'not_found' });

  if (!id && req.method === 'POST') {
    if (!allowCreate(clientIp(req))) return send(res, 429, { error: 'too_many' });
    const body = await readBody(req);
    const data = validData(body.data);
    if (!data) return send(res, 400, { error: 'invalid_project' });
    const bad = GALLERY_ENABLED && body.shared && blockedField(body);
    if (bad) return send(res, 400, { error: 'blocked_name', ...bad });
    const pid = newId();
    const token = newToken();
    q.insert.run(pid, sha(token), clean(body.title, 60) || 'Sin título', clean(body.author, 30),
      data, validThumb(body.thumbnail), GALLERY_ENABLED && body.shared ? 1 : 0);
    return send(res, 201, { id: pid, editToken: token });
  }

  if (id && !action && req.method === 'GET') {
    const row = q.get.get(id);
    if (!row) return send(res, 404, { error: 'not_found' });
    return send(res, 200, { ...row, data: JSON.parse(row.data), shared: !!row.shared });
  }

  if (id && !action && req.method === 'PUT') {
    const st = checkToken(id, req);
    if (st !== 'ok') return send(res, st === 'not_found' ? 404 : 403, { error: st });
    const body = await readBody(req);
    const data = validData(body.data);
    if (!data) return send(res, 400, { error: 'invalid_project' });
    if (body.autosave) {
      const shared = !!q.shared.get(id)?.shared;
      const bad = GALLERY_ENABLED && shared && blockedField(body);
      if (bad) return send(res, 400, { error: 'blocked_name', ...bad });
      q.autosave.run(clean(body.title, 60) || 'Sin título', clean(body.author, 30), data, validThumb(body.thumbnail), id);
      return send(res, 200, { id, shared });
    }
    const bad = GALLERY_ENABLED && body.shared && blockedField(body);
    if (bad) return send(res, 400, { error: 'blocked_name', ...bad });
    q.update.run(clean(body.title, 60) || 'Sin título', clean(body.author, 30), data,
      validThumb(body.thumbnail), GALLERY_ENABLED && body.shared ? 1 : 0, id);
    return send(res, 200, { id });
  }

  if (id && !action && req.method === 'DELETE') {
    const st = checkToken(id, req);
    if (st !== 'ok') return send(res, st === 'not_found' ? 404 : 403, { error: st });
    q.del.run(id);
    return send(res, 200, { ok: true });
  }

  // ¿esta llave sirve para editar el proyecto? (para el enlace con permiso que da el creador)
  if (id && action === 'check' && req.method === 'POST') {
    const st = checkToken(id, req);
    if (st === 'not_found') return send(res, 404, { error: st });
    return send(res, 200, { ok: st === 'ok' });
  }

  // el pase para el QR "solo para jugar": solo lo pide el dueño (con la llave de edición).
  // POST /pass da el de ahora; POST /pass/revoke anula los QR repartidos y da uno nuevo.
  if (id && action === 'pass' && req.method === 'POST') {
    const st = checkToken(id, req);
    if (st !== 'ok') return send(res, st === 'not_found' ? 404 : 403, { error: st });
    if (parts[4] === 'revoke') qp.bump.run(id);
    return send(res, 200, { pass: passOf(id) });
  }

  if (id && action === 'like' && req.method === 'POST') {
    const key = `${clientIp(req)}:${id}`;
    const last = likedRecently.get(key);
    if (!last || Date.now() - last > 86400_000) {
      likedRecently.set(key, Date.now());
      if (likedRecently.size > 50_000) likedRecently.clear();
      q.like.run(id);
    }
    return send(res, 200, { ok: true });
  }

  if (id && action === 'play' && req.method === 'POST') {
    q.play.run(id);
    return send(res, 200, { ok: true });
  }

  return send(res, 404, { error: 'not_found' });
}

const server = http.createServer((req, res) => {
  handle(req, res).catch((err) => {
    if (!err.status) console.error(err);
    if (!res.headersSent) send(res, err.status || 500, { error: err.message || 'error' });
  });
});
server.listen(PORT, () => console.log(`Mundimanía API escuchando en :${PORT}`));

const shutdown = () => server.close(() => { db.close(); process.exit(0); });
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
