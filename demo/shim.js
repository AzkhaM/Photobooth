// MODE DEMO: backend palsu di dalam browser (satu viewer). Logika room = lib/engine.js yang sama dengan server.
window.HL_DEMO = {
  showImage(url) {
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:99;display:grid;place-items:center;padding:16px;overflow:auto';
    o.innerHTML = `<div style="text-align:center;color:#fff;font:600 14px system-ui"><p>Tekan lama / klik kanan gambar untuk menyimpan</p><img src="${url}" style="max-width:92vw;max-height:78vh;border-radius:8px"><p><button class="btn" id="hlClose">Tutup</button></p></div>`;
    document.body.appendChild(o); o.querySelector('#hlClose').onclick = () => o.remove();
  }
};
(() => {
  const E = window.HLEngine, rooms = {};
  const out = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { 'Content-Type': 'application/json' } });
  const reply = r => r.error ? out(r.status, { error: r.error }) : out(200, r);

  function avatar(name, hue) {
    const c = document.createElement('canvas'); c.width = 480; c.height = 600; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 480, 600); g.addColorStop(0, `hsl(${hue},70%,70%)`); g.addColorStop(1, `hsl(${hue + 50},70%,45%)`);
    x.fillStyle = g; x.fillRect(0, 0, 480, 600);
    x.fillStyle = '#fff9'; x.beginPath(); x.arc(240, 250, 90, 0, 7); x.fill(); x.beginPath(); x.ellipse(240, 560, 170, 190, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = '900 60px system-ui'; x.textAlign = 'center'; x.fillText(name[0].toUpperCase(), 240, 272);
    return c.toDataURL('image/jpeg', .8);
  }
  const FRIENDS = [['Dina', 'Amsterdam', '🇳🇱'], ['Bayu', 'Tokyo', '🇯🇵'], ['Sari', 'Kantor Sudirman', '🇮🇩'], ['Joko', 'Sydney', '🇦🇺'], ['Lia', 'Singapore', '🇸🇬'], ['Tono', 'Berlin', '🇩🇪'], ['Maya', 'Seoul', '🇰🇷'], ['Eko', 'Dubai', '🇦🇪'], ['Nina', 'Paris', '🇫🇷']];

  // teman dummy: ikut vote dan foto otomatis saat gilirannya
  function bots(r) {
    const T = E.THEMES;
    if (r.phase === 'vote') r.people.filter(p => p.bot && !p.vote && !p.voting).forEach(p => { p.voting = true;
      setTimeout(() => { E.act(r, { pid: p.id, type: 'vote', theme: T[Math.random() * T.length | 0] }); }, 1000 + Math.random() * 2500); });
    if (r.phase === 'shoot') { const p = r.people.find(x => x.id === r.order[r.turn]);
      if (p && p.bot && p.shotTurn !== r.turn) { p.shotTurn = r.turn;
        setTimeout(() => { E.act(r, { pid: p.id, type: 'photo', data: avatar(p.name, Math.random() * 360 | 0) }); bots(r); }, 2500); } }
  }
  function handle(parts, method, b, q) {
    if (method === 'POST' && parts.length === 2) { const { room, pid } = E.createRoom(b); rooms[room.code] = room; return out(200, { code: room.code, pid }); }
    const r = rooms[(parts[2] || '').toUpperCase()];
    if (!r) return out(404, { error: 'Room tidak ditemukan (mode demo: room hilang kalau halaman di-refresh)' });
    if (method === 'GET') return out(200, +q.get('since') === r.rev ? { unchanged: true } : E.pub(r, true));
    if (parts[3] === 'join') return reply(E.join(r, b));
    if (b.type === 'demo_fill') {
      if (r.phase !== 'lobby') return out(400, { error: 'Hanya bisa di waiting room' });
      for (const [n, pl, c] of FRIENDS) { if (r.people.length >= r.max) break; if (r.people.some(p => p.name === n)) continue;
        const j = E.join(r, { name: n }); const p = r.people.find(x => x.id === j.pid); Object.assign(p, { place: pl, country: c, bot: true }); }
      r.rev++; return out(200, { ok: true });
    }
    const res = E.act(r, b); bots(r); return reply(res);
  }
  const real = window.fetch;
  window.fetch = (u, o = {}) => {
    const url = new URL(u, location.href);
    if (!url.pathname.startsWith('/api/')) return real(u, o);
    return Promise.resolve(handle(url.pathname.split('/').filter(Boolean), (o.method || 'GET').toUpperCase(), o.body ? JSON.parse(o.body) : {}, url.searchParams));
  };
  window.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.style.cssText = 'background:#1d1b2f;color:#fff;padding:8px 14px;font:600 13px system-ui;text-align:center';
    bar.innerHTML = 'MODE DEMO — jalan di browsermu, tanpa server. Kamera dimatikan: pakai <b>Upload</b>. <button id="fillBtn" style="margin-left:8px;border:0;border-radius:8px;padding:4px 10px;font-weight:800;cursor:pointer">+ Isi teman dummy</button>';
    document.body.prepend(bar);
    bar.querySelector('#fillBtn').onclick = () => { if (typeof me !== 'undefined' && me && me.code) act({ type: 'demo_fill' }); else toast('Buat room dulu (Pesan tiket)'); };
  });
})();
