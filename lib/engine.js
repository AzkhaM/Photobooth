// Logika room HOWS LIFE? — dipakai server (Node) dan mode demo (browser).
// Fase: lobby -> vote -> spin -> shoot -> edit -> result
(function (root) {
  const THEMES = ['office', 'world', 'beach', 'cafe', 'retro', 'night'];
  const rid = (n = 6) => Array.from({ length: n }, () => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.random() * 32 | 0]).join('');
  const clean = (s, n) => String(s || '').replace(/[<>]/g, '').trim().slice(0, n);
  const err = (status, error) => ({ error, status });
  const touch = r => { r.rev++; r.updated = Date.now(); };
  const newPerson = name => ({ id: rid(10), name, place: '', country: '', vote: '', photo: null, photoV: 0 });

  function createRoom(b) {
    const r = {
      code: rid(5), rev: 1, updated: Date.now(),
      title: clean(b.title, 40) || 'HOWS LIFE?',
      theme: 'office',
      max: Math.min(10, Math.max(2, parseInt(b.max) || 4)),
      editMode: b.editMode === 'solo' ? 'solo' : 'collab',
      phase: 'lobby', items: [], people: [], admin: null, order: null, turn: 0, spun: false
    };
    const p = newPerson(clean(b.name, 20) || 'Admin');
    r.people.push(p); r.admin = p.id;
    return { room: r, pid: p.id };
  }

  function join(r, b) {
    const name = clean(b.name, 20);
    if (!name) return err(400, 'Nama wajib diisi');
    if (r.phase !== 'lobby') return err(403, 'Sesi sudah dimulai, tidak bisa join lagi');
    if (r.people.length >= r.max) return err(403, `Room penuh (maks ${r.max} orang)`);
    if (r.people.some(p => p.name.toLowerCase() === name.toLowerCase())) return err(400, 'Nama itu sudah dipakai di room ini');
    const p = newPerson(name); r.people.push(p); touch(r);
    return { pid: p.id };
  }

  function pub(r, inline) {
    let ppl = r.people;
    if (r.order) ppl = r.order.map(id => r.people.find(p => p.id === id));
    const votes = {}; r.people.forEach(p => { if (p.vote) votes[p.vote] = (votes[p.vote] || 0) + 1; });
    return {
      code: r.code, rev: r.rev, title: r.title, theme: r.theme, max: r.max, editMode: r.editMode, phase: r.phase,
      admin: r.admin, items: r.items, order: r.order, turn: r.turn, votes,
      people: ppl.map(p => ({ id: p.id, name: p.name, place: p.place, country: p.country, vote: p.vote, photoV: p.photoV, photoUrl: inline ? p.photo : undefined }))
    };
  }

  function act(r, b) {
    const me = r.people.find(x => x.id === b.pid);
    if (!me) return err(403, 'Bukan peserta room ini');
    const isAdmin = me.id === r.admin;
    const needAdmin = () => (isAdmin ? null : err(403, 'Hanya admin yang bisa'));
    const advance = () => { r.turn++; if (r.turn >= r.order.length) { r.phase = 'edit'; } };
    let e;
    switch (b.type) {
      case 'profile':
        me.place = clean(b.place, 24); me.country = clean(b.country, 4); break;
      case 'settings':
        if ((e = needAdmin())) return e;
        if (b.editMode === 'solo' || b.editMode === 'collab') r.editMode = b.editMode;
        break;
      case 'start_vote':
        if ((e = needAdmin())) return e;
        if (r.phase !== 'lobby') return err(400, 'Fase salah');
        if (r.people.length < 2) return err(400, 'Minimal 2 orang untuk mulai');
        r.phase = 'vote'; break;
      case 'vote':
        if (r.phase !== 'vote' || !THEMES.includes(b.theme)) return err(400, 'Voting tidak aktif');
        me.vote = b.theme; break;
      case 'close_vote': {
        if ((e = needAdmin())) return e;
        if (r.phase !== 'vote') return err(400, 'Fase salah');
        const tally = {}; r.people.forEach(p => { if (p.vote) tally[p.vote] = (tally[p.vote] || 0) + 1; });
        const top = Math.max(0, ...Object.values(tally));
        const pool = top ? Object.keys(tally).filter(k => tally[k] === top) : THEMES;
        r.theme = pool[Math.random() * pool.length | 0]; r.phase = 'spin'; r.order = null; break;
      }
      case 'spin': { // roda diputar sekali: urutan foto diacak di server
        if ((e = needAdmin())) return e;
        if (r.phase !== 'spin' || r.order) return err(400, 'Roda sudah diputar');
        const ids = r.people.map(p => p.id);
        for (let i = ids.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [ids[i], ids[j]] = [ids[j], ids[i]]; }
        r.order = ids; break;
      }
      case 'start_shoot':
        if ((e = needAdmin())) return e;
        if (r.phase !== 'spin' || !r.order) return err(400, 'Putar roda dulu');
        r.phase = 'shoot'; r.turn = 0; break;
      case 'photo': {
        if (r.phase !== 'shoot' || r.order[r.turn] !== me.id) return err(403, 'Bukan giliranmu');
        if (!/^data:image\/jpeg;base64,/.test(b.data || '')) return err(400, 'Foto tidak valid');
        me.photo = b.data; me.photoV++; advance(); break;
      }
      case 'skip':
        if ((e = needAdmin())) return e;
        if (r.phase !== 'shoot') return err(400, 'Fase salah');
        advance(); break;
      case 'item': {
        const canEdit = r.phase === 'edit' && (r.editMode === 'collab' || isAdmin);
        if (!canEdit) return err(403, 'Kamu tidak punya akses edit');
        const it = b.item || {}, id = clean(it.id, 16);
        if (b.op === 'remove') r.items = r.items.filter(x => x.id !== id);
        else {
          const next = {
            id, kind: it.kind === 'text' ? 'text' : 'sticker', text: clean(it.text, 80), color: clean(it.color, 9) || '#ffffff',
            x: Math.min(1, Math.max(0, +it.x || 0)), y: Math.min(1, Math.max(0, +it.y || 0)),
            size: Math.min(0.5, Math.max(0.02, +it.size || 0.1)), by: me.name
          };
          const i = r.items.findIndex(x => x.id === id);
          if (i >= 0) r.items[i] = next; else if (r.items.length < 200) r.items.push(next);
        }
        break;
      }
      case 'finish':
        if ((e = needAdmin())) return e;
        if (r.phase !== 'edit') return err(400, 'Fase salah');
        r.phase = 'result'; break;
      case 'back_edit':
        if ((e = needAdmin())) return e;
        if (r.phase !== 'result') return err(400, 'Fase salah');
        r.phase = 'edit'; break;
      default: return err(400, 'Aksi tidak dikenal');
    }
    touch(r);
    return { ok: true, rev: r.rev };
  }

  const api = { THEMES, createRoom, join, pub, act };
  if (typeof module !== 'undefined') module.exports = api; else root.HLEngine = api;
})(this);
