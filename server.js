// HOWS LIFE? - server tanpa dependency. State room disimpan di memori (prototype).
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = process.env.PORT || 3000;
const PUBLIC = path.join(__dirname, 'public');
const rooms = new Map();

const E = require('./lib/engine');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };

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
const reply = (res, r) => r.error ? send(res, r.status, { error: r.error }) : send(res, 200, r);

async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // api rooms [code] [action]
  if (req.method === 'POST' && parts.length === 2) {
    const { room, pid } = E.createRoom(await body(req));
    rooms.set(room.code, room);
    return send(res, 200, { code: room.code, pid });
  }
  const r = rooms.get((parts[2] || '').toUpperCase());
  if (!r) return send(res, 404, { error: 'Room tidak ditemukan' });
  if (req.method === 'GET' && parts.length === 3) {
    if (Number(url.searchParams.get('since')) === r.rev) return send(res, 200, { unchanged: true });
    return send(res, 200, E.pub(r));
  }
  if (req.method === 'GET' && parts[3] === 'photo') {
    const p = r.people.find(x => x.id === parts[4]);
    if (!p || !p.photo) return send(res, 404, 'no photo', 'text/plain');
    res.writeHead(200, { 'Content-Type': 'image/jpeg', 'Cache-Control': 'public, max-age=3600' });
    return res.end(Buffer.from(p.photo.split(',')[1], 'base64'));
  }
  if (req.method !== 'POST') return send(res, 405, { error: 'method' });
  const b = await body(req);
  if (parts[3] === 'join') return reply(res, E.join(r, b));
  if (parts[3] === 'action') return reply(res, E.act(r, b));
  send(res, 404, { error: 'not found' });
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
