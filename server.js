// HOWS LIFE? - server tanpa dependency. State room disimpan di memori (prototype).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const MAX_PEOPLE = 10;
const rooms = new Map();

const THEMES = ['office', 'world', 'beach', 'cafe', 'retro', 'night'];
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };

const rid = (n = 6) => crypto.randomBytes(n).toString('hex').slice(0, n).toUpperCase();
const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);

function send(res, code, obj, type = 'application/json') {
  res.writeHead(code, { 'Content-Type': type, 'Cache-Control': 'no-store' });
  res.end(type === 'application/json' ? JSON.stringify(obj) : obj);
}
function body(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > 2e6) { reject(new Error('too big')); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString() || '{}')); } catch (e) { reject(e); } });
  });
}
const touch = r => { r.rev++; r.updated = Date.now(); };

function publicState(r) {
  return {
    code: r.code, rev: r.rev, title: r.title, theme: r.theme, max: r.max,
    editMode: r.editMode, phase: r.phase, admin: r.admin, items: r.items,
    people: r.people.map(p => ({ id: p.id, name: p.name, place: p.place, country: p.country, photoV: p.photoV }))
  };
}

async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // api rooms [code] [action]
  if (req.method === 'POST' && parts.length === 2) { // create room
    const b = await body(req);
    const r = {
      code: rid(5), rev: 1, updated: Date.now(),
      title: clean(b.title, 40) || "HOWS LIFE?",
      theme: THEMES.includes(b.theme) ? b.theme : 'office',
      max: Math.min(MAX_PEOPLE, Math.max(2, parseInt(b.max) || 4)),
      editMode: b.editMode === 'solo' ? 'solo' : 'collab',
      phase: 'lobby', items: [], people: [], admin: null
    };
    const p = { id: rid(10), name: clean(b.name, 20) || 'Admin', place: '', country: '', photo: null, photoV: 0 };
    r.people.push(p); r.admin = p.id; rooms.set(r.code, r);
    return send(res, 200, { code: r.code, pid: p.id });
  }
  const r = rooms.get((parts[2] || '').toUpperCase());
  if (!r) return send(res, 404, { error: 'Room tidak ditemukan' });

  if (req.method === 'GET' && parts.length === 3) {
    if (Number(url.searchParams.get('since')) === r.rev) return send(res, 200, { unchanged: true });
    return send(res, 200, publicState(r));
  }
  if (req.method === 'GET' && parts[3] === 'photo') {
    const p = r.people.find(x => x.id === parts[4]);
    if (!p || !p.photo) return send(res, 404, 'no photo', 'text/plain');
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' });
    return res.end(p.photo);
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const b = await body(req);

  if (parts[3] === 'join') {
    const name = clean(b.name, 20);
    if (!name) return send(res, 400, { error: 'Nama wajib diisi' });
    if (r.people.length >= r.max) return send(res, 403, { error: `Room penuh (maks ${r.max} orang)` });
    const p = { id: rid(10), name, place: '', country: '', photo: null, photoV: 0 };
    r.people.push(p); touch(r);
    return send(res, 200, { pid: p.id });
  }
  if (parts[3] !== 'action') return send(res, 404, { error: 'not found' });

  const me = r.people.find(x => x.id === b.pid);
  if (!me) return send(res, 403, { error: 'Bukan peserta room ini' });
  const isAdmin = me.id === r.admin;
  const canEdit = r.phase === 'edit' && (r.editMode === 'collab' || isAdmin);
  const adminOnly = () => { if (!isAdmin) { send(res, 403, { error: 'Hanya admin' }); return false; } return true; };

  switch (b.type) {
    case 'profile':
      me.place = clean(b.place, 24); me.country = clean(b.country, 4); me.name = clean(b.name, 20) || me.name; break;
    case 'photo': {
      const m = /^data:image\/jpeg;base64,(.+)$/.exec(b.data || '');
      if (!m || r.phase !== 'lobby') return send(res, 400, { error: 'Foto tidak valid' });
      me.photo = Buffer.from(m[1], 'base64'); me.photoV++; break;
    }
    case 'settings':
      if (!adminOnly()) return;
      if (THEMES.includes(b.theme)) r.theme = b.theme;
      if (b.editMode === 'solo' || b.editMode === 'collab') r.editMode = b.editMode;
      if (b.title !== undefined) r.title = clean(b.title, 40) || r.title;
      break;
    case 'phase':
      if (!adminOnly()) return;
      if (b.phase === 'edit' && !r.people.some(p => p.photo)) return send(res, 400, { error: 'Belum ada yang foto' });
      if (b.phase === 'edit' || b.phase === 'lobby') r.phase = b.phase;
      break;
    case 'item': {
      if (!canEdit) return send(res, 403, { error: 'Kamu tidak punya akses edit' });
      const it = b.item || {};
      const id = clean(it.id, 16);
      if (b.op === 'remove') r.items = r.items.filter(x => x.id !== id);
      else {
        const next = {
          id, kind: it.kind === 'text' ? 'text' : 'sticker',
          text: clean(it.text, 80), color: clean(it.color, 9) || '#ffffff',
          x: Math.min(1, Math.max(0, +it.x || 0)), y: Math.min(1, Math.max(0, +it.y || 0)),
          size: Math.min(0.5, Math.max(0.02, +it.size || 0.1)), by: me.name
        };
        const i = r.items.findIndex(x => x.id === id);
        if (i >= 0) r.items[i] = next; else if (r.items.length < 200) r.items.push(next);
      }
      break;
    }
    default: return send(res, 400, { error: 'unknown action' });
  }
  touch(r);
  send(res, 200, { ok: true, rev: r.rev });
}

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    let f = url.pathname === '/' ? '/index.html' : url.pathname;
    f = path.normalize(path.join(PUBLIC, f));
    if (!f.startsWith(PUBLIC) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) f = path.join(PUBLIC, 'index.html');
    res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  } catch (e) { send(res, 400, { error: e.message }); }
}).listen(PORT, () => console.log(`HOWS LIFE? jalan di http://localhost:${PORT}`));

setInterval(() => { for (const [k, r] of rooms) if (Date.now() - r.updated > 6 * 3600e3) rooms.delete(k); }, 600e3);
