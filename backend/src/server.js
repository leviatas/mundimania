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
`);

const q = {
  insert: db.prepare(`INSERT INTO projects (id, edit_token_hash, title, author, data, thumbnail, shared)
                      VALUES (?, ?, ?, ?, ?, ?, ?)`),
  get: db.prepare(`SELECT id, title, author, data, thumbnail, shared, likes, plays, created_at, updated_at
                   FROM projects WHERE id = ?`),
  token: db.prepare(`SELECT edit_token_hash FROM projects WHERE id = ?`),
  update: db.prepare(`UPDATE projects SET title = ?, author = ?, data = ?, thumbnail = ?, shared = ?,
                      updated_at = datetime('now') WHERE id = ?`),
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
