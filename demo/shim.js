// MODE DEMO: backend palsu di dalam browser (satu viewer saja, tanpa server).
window.HL_DEMO = {
  showImage(url) {
    const o = document.createElement('div');
    o.style.cssText = 'position:fixed;inset:0;background:#000d;z-index:99;display:grid;place-items:center;padding:16px;overflow:auto';
    o.innerHTML = `<div style="text-align:center;color:#fff;font:600 14px system-ui"><p>Tekan lama / klik kanan gambar untuk menyimpan</p><img src="${url}" style="max-width:92vw;max-height:78vh;border-radius:8px"><p><button class="btn" id="hlClose">Tutup</button></p></div>`;
    document.body.appendChild(o); o.querySelector('#hlClose').onclick = () => o.remove();
  }
};
(() => {
  const rooms = {}; const THEMES = ['office', 'world', 'beach', 'cafe', 'retro', 'night'];
  const rid = (n = 6) => Math.random().toString(36).slice(2, 2 + n).toUpperCase();
  const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
  const touch = r => r.rev++;
  const pub = r => ({ code: r.code, rev: r.rev, title: r.title, theme: r.theme, max: r.max, editMode: r.editMode, phase: r.phase, admin: r.admin, items: r.items,
    people: r.people.map(p => ({ id: p.id, name: p.name, place: p.place, country: p.country, photoV: p.photoV, photoUrl: p.photo })) });
  const out = (code, obj) => new Response(JSON.stringify(obj), { status: code, headers: { 'Content-Type': 'application/json' } });

  function avatar(name, hue) { // foto dummy
    const c = document.createElement('canvas'); c.width = 480; c.height = 600; const x = c.getContext('2d');
    const g = x.createLinearGradient(0, 0, 480, 600); g.addColorStop(0, `hsl(${hue},70%,70%)`); g.addColorStop(1, `hsl(${hue + 50},70%,45%)`);
    x.fillStyle = g; x.fillRect(0, 0, 480, 600);
    x.fillStyle = '#fff9'; x.beginPath(); x.arc(240, 250, 90, 0, 7); x.fill(); x.beginPath(); x.ellipse(240, 560, 170, 190, 0, 0, 7); x.fill();
    x.fillStyle = '#fff'; x.font = '900 60px system-ui'; x.textAlign = 'center'; x.fillText(name[0].toUpperCase(), 240, 272);
    return c.toDataURL('image/jpeg', .8);
  }
  const FRIENDS = [['Dina', 'Amsterdam', '🇳🇱'], ['Bayu', 'Tokyo', '🇯🇵'], ['Sari', 'Kantor Sudirman', '🇮🇩'], ['Joko', 'Sydney', '🇦🇺'], ['Lia', 'Singapore', '🇸🇬'], ['Tono', 'Berlin', '🇩🇪']];

  async function handle(parts, method, b, q) {
    if (method === 'POST' && parts.length === 2) {
      const r = { code: rid(5), rev: 1, title: clean(b.title, 40) || 'HOWS LIFE?', theme: THEMES.includes(b.theme) ? b.theme : 'office',
        max: Math.min(10, Math.max(2, parseInt(b.max) || 4)), editMode: b.editMode === 'solo' ? 'solo' : 'collab', phase: 'lobby', items: [], people: [], admin: null };
      const p = { id: rid(10), name: clean(b.name, 20) || 'Admin', place: '', country: '', photo: null, photoV: 0 };
      r.people.push(p); r.admin = p.id; rooms[r.code] = r; return out(200, { code: r.code, pid: p.id });
    }
    const r = rooms[(parts[2] || '').toUpperCase()];
    if (!r) return out(404, { error: 'Room tidak ditemukan (mode demo: room hilang kalau halaman di-refresh)' });
    if (method === 'GET') return out(200, +q.get('since') === r.rev ? { unchanged: true } : pub(r));
    if (parts[3] === 'join') {
      if (!clean(b.name, 20)) return out(400, { error: 'Nama wajib diisi' });
      if (r.people.length >= r.max) return out(403, { error: 'Room penuh' });
      const p = { id: rid(10), name: clean(b.name, 20), place: '', country: '', photo: null, photoV: 0 }; r.people.push(p); touch(r); return out(200, { pid: p.id });
    }
    const me = r.people.find(x => x.id === b.pid); if (!me) return out(403, { error: 'Bukan peserta' });
    const isAdmin = me.id === r.admin, canEdit = r.phase === 'edit' && (r.editMode === 'collab' || isAdmin);
    switch (b.type) {
      case 'profile': me.place = clean(b.place, 24); me.country = clean(b.country, 4); break;
      case 'photo': if (!/^data:image\/jpeg/.test(b.data || '')) return out(400, { error: 'Foto tidak valid' }); me.photo = b.data; me.photoV++; break;
      case 'settings': if (!isAdmin) return out(403, { error: 'Hanya admin' });
        if (THEMES.includes(b.theme)) r.theme = b.theme; if (b.editMode) r.editMode = b.editMode; break;
      case 'phase': if (!isAdmin) return out(403, { error: 'Hanya admin' });
        if (b.phase === 'edit' && !r.people.some(p => p.photo)) return out(400, { error: 'Belum ada yang foto' });
        r.phase = b.phase; break;
      case 'demo_fill': { // tambah teman dummy sampai penuh
        let i = 0; while (r.people.length < r.max && i < FRIENDS.length) {
          const [n, pl, c] = FRIENDS[i++]; if (r.people.some(p => p.name === n)) continue;
          r.people.push({ id: rid(10), name: n, place: pl, country: c, photo: avatar(n, Math.random() * 360 | 0), photoV: 1 });
        } break; }
      case 'item': {
        if (!canEdit) return out(403, { error: 'Kamu tidak punya akses edit' });
        const it = b.item || {}, id = clean(it.id, 16);
        if (b.op === 'remove') r.items = r.items.filter(x => x.id !== id);
        else { const next = { id, kind: it.kind === 'text' ? 'text' : 'sticker', text: clean(it.text, 80), color: clean(it.color, 9) || '#fff',
          x: Math.min(1, Math.max(0, +it.x || 0)), y: Math.min(1, Math.max(0, +it.y || 0)), size: Math.min(.5, Math.max(.02, +it.size || .1)), by: me.name };
          const i = r.items.findIndex(x => x.id === id); if (i >= 0) r.items[i] = next; else r.items.push(next); }
        break; }
      default: return out(400, { error: 'unknown' });
    }
    touch(r); return out(200, { ok: true, rev: r.rev });
  }
  const real = window.fetch;
  window.fetch = (u, o = {}) => {
    const url = new URL(u, location.href);
    if (!url.pathname.startsWith('/api/')) return real(u, o);
    return handle(url.pathname.split('/').filter(Boolean), (o.method || 'GET').toUpperCase(), o.body ? JSON.parse(o.body) : {}, url.searchParams);
  };
  history.replaceState = () => {}; // sandbox artifact: jangan ubah URL
  window.addEventListener('DOMContentLoaded', () => {
    const bar = document.createElement('div');
    bar.style.cssText = 'background:#1d1b2f;color:#fff;padding:8px 14px;font:600 13px system-ui;text-align:center';
    bar.innerHTML = 'MODE DEMO — semua berjalan di browsermu (tanpa server). Kamera dimatikan di sini: pakai <b>Upload</b>. <button id="fillBtn" style="margin-left:8px;border:0;border-radius:8px;padding:4px 10px;font-weight:800;cursor:pointer">+ Isi teman dummy</button>';
    document.body.prepend(bar);
    bar.querySelector('#fillBtn').onclick = () => { if (typeof me !== 'undefined' && me && me.code) act({ type: 'demo_fill' }); else toast('Buat room dulu'); };
  });
})();
