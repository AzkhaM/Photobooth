// HOWS LIFE? — frontend (vanilla JS).
// Alur: splash → pesan → bayar(soon) → syarat → undang → waiting → pilih desain (swipe) → roda → foto bergiliran (dicetak) → edit → cetak hasil
const $ = s => document.querySelector(s);
const FONT = "Fredoka, system-ui, sans-serif";

// ---------- desain strip ----------
const ST = {
  office: ['💼', '☕', '💻', '📎', '📊', '😮‍💨', '🫠', '📅', '🥱', '🍱', '📞', '🧾'],
  cute: ['🎀', '🍓', '🐰', '🧸', '💖', '🌸', '🍒', '🫧', '🍰', '🐻', '✨', '🩷'],
  world: ['✈️', '🌍', '🧳', '🗺️', '📍', '🛂', '🌏', '🌎', '🏙️', '🕐', '🥐', '🍜'],
  beach: ['🌴', '🐚', '☀️', '🌊', '🍉', '🕶️', '🏄', '🍹', '🦀', '🐠', '⛱️', '🩴'],
  retro: ['📼', '💿', '🕹️', '⭐', '📺', '📻', '☎️', '💾', '🎞️', '🪩', '✌️', '🔥'],
  night: ['🌙', '⭐', '✨', '🦉', '🪐', '🌃', '💤', '🍿', '🎮', '🛌', '🔮', '🌠']
};
const DESIGNS = {
  classic: { name: 'Kantor Classic', desc: 'Strip vertikal rapi, bingkai membulat', bg: ['#cfe3ff', '#f2f7ff'], pattern: 'dots', pc: '#5b8def22', ink: '#14305e', back: '#fff', layout: 'strip', shape: 'round', decor: ['💼', '☕', '📎', '💻'], stickers: ST.office },
  snapo: { name: 'Snapo Blob', desc: 'Foto bentuk blob dengan garis warna-warni', bg: ['#fbf7ef', '#fbf7ef'], pattern: 'none', ink: '#e63b2e', back: '#fffdf8', layout: 'strip', shape: 'blob', outlines: ['#e63b2e', '#2a3fb0', '#c9a227', '#1e5b45'], decor: [], stickers: ST.retro },
  pinky: { name: 'Pink Cutie', desc: 'Gingham pink, grid manis ala Moshicam', bg: ['#ffd3e2', '#ffeaf1'], pattern: 'gingham', pc: '#ff6fa544', ink: '#7a2a4a', back: '#fff7fa', layout: 'grid', shape: 'round', outlines: ['#ff6fa5'], decor: ['🎀', '🍓', '🧸'], stickers: ST.cute },
  lovely: { name: 'Lovely Heart', desc: 'Semua foto berbentuk hati 💗', bg: ['#ffb3cf', '#ffd9e6'], pattern: 'dots', pc: '#ffffff88', ink: '#8a1c4d', back: '#fff', layout: 'grid', shape: 'heart', outlines: ['#e63b7a'], decor: ['💖', '🌸', '🫧'], stickers: ST.cute },
  film: { name: 'Mono Film', desc: 'Hitam-putih, gulungan film klasik', bg: ['#161616', '#2a2a2a'], pattern: 'none', ink: '#ffffff', back: '#0b0b0b', perf: true, mono: true, layout: 'strip', shape: 'rect', decor: [], stickers: ST.retro },
  scrap: { name: 'Scrapbook', desc: 'Polaroid miring di papan magnet', bg: ['#b9bcc2', '#e3e5e8'], pattern: 'magnet', ink: '#26262b', back: '#fff', layout: 'polaroid', shape: 'rect', decor: [], stickers: ST.retro },
  world: { name: 'Beda Negara', desc: 'Lengkungan arch, vibes traveling', bg: ['#d3f5e0', '#fff4cf'], pattern: 'dots', pc: '#0d4f3c14', ink: '#0d4f3c', back: '#fffef8', layout: 'grid', shape: 'arch', decor: ['✈️', '🌍', '🧳', '📍'], stickers: ST.world },
  beach: { name: 'Pantai Sore', desc: 'Foto bulat, warna sunset', bg: ['#ffe29a', '#ff9fb2'], pattern: 'none', ink: '#7a2540', back: '#fffaf0', layout: 'strip', shape: 'circle', outlines: ['#ff7a59', '#ffb703', '#2ec4b6'], decor: ['🌴', '🐚', '☀️', '🍉'], stickers: ST.beach },
  night: { name: 'Malam Bintang', desc: 'Gelap, bintang, nuansa cozy', bg: ['#1b1b3a', '#4a3a7a'], pattern: 'stars', pc: '#ffffff55', ink: '#ffffff', back: '#2a2a52', layout: 'grid', shape: 'round', outlines: ['#ffd86b'], decor: ['🌙', '⭐', '✨', '🪐'], stickers: ST.night }
};
const COMMON = ['❤️', '😂', '🔥', '🎉', '👍', '🥹', '😎', '💀', '🙏', '✨', '🤝', '🍕'];

// ---------- state & helpers ----------
const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} } };
let me = JSON.parse(LS.get('hl_session') || 'null'); // {code,pid}
let S = null, items = [], imgs = {}, stream = null, selected = null, drag = null, boxes = [];
let pendingShot = null, spinState = { code: null, done: false };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function toast(m) { const t = $('#toast'); t.textContent = m; t.classList.remove('hidden'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.add('hidden'), 2800); }
async function post(path, data) {
  const r = await fetch(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'Error'); return j;
}
const act = data => post(`/api/rooms/${me.code}/action`, { pid: me.pid, ...data }).then(r => { poll.now(); return r; }).catch(e => { toast(e.message); });
const isAdmin = () => S && S.admin === me.pid;
const canEdit = () => S && S.phase === 'edit' && (S.editMode === 'collab' || isAdmin());
const curId = () => S && S.phase === 'shoot' ? S.order[S.turn] : null;
const nameOf = id => (S.people.find(p => p.id === id) || {}).name || '?';
const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden')); $(id).classList.remove('hidden'); window.scrollTo(0, 0); };
const uid = () => Math.random().toString(36).slice(2, 10);
const photoSrc = p => p.photoUrl || `/api/rooms/${S.code}/photo/${p.id}?v=${p.photoV}`;
const inviteUrl = code => `${location.origin}${location.pathname}?room=${code}`;
const dsg = () => DESIGNS[S && S.theme] || DESIGNS.classic;
const placeOf = p => p.place || 'kepo';

// ---------- splash ----------
document.querySelectorAll('.logoBig span').forEach((s, i) => s.style.setProperty('--i', i));
function closeSplash() { const s = $('#splash'); if (!s) return; s.classList.add('out'); setTimeout(() => s.remove(), 600); }
$('#splashGo').onclick = closeSplash; $('#splash').onclick = closeSplash;
if (me) $('#splash').remove(); else setTimeout(closeSplash, 4200);

// ---------- home & order wizard ----------
const urlCode = new URLSearchParams(location.search).get('room');
if (urlCode) { $('#joinForm [name=code]').value = urlCode.toUpperCase(); $('#orderCard').classList.add('hidden'); $('#joinTitle').textContent = '🙋 Kamu diundang!'; }
$('#startOrder').onclick = () => { show('#s-order'); step(1); };
$('[name=max]').oninput = e => $('#maxVal').textContent = e.target.value;
let order = {};
function step(n) {
  ['o1', 'o2', 'o3', 'o4'].forEach((id, i) => $('#' + id).classList.toggle('hidden', i !== n - 1));
  [...$('#steps').children].forEach((li, i) => { li.className = i === n - 1 ? 'on' : i < n - 1 ? 'done' : ''; });
}
$('#o1').onsubmit = e => {
  e.preventDefault(); order = Object.fromEntries(new FormData(e.target));
  $('#summary').innerHTML = `👤 ${esc(order.name)}<br>🏷️ ${esc(order.title || 'HOWS LIFE?')}<br>👥 ${order.max} peserta<br>🎨 Edit: ${order.editMode === 'solo' ? 'admin saja' : 'ramai-ramai'}<br>💰 Total: <b>Rp 0</b> (beta)`;
  step(2);
};
document.querySelectorAll('[data-back]').forEach(b => b.onclick = () => step(+b.dataset.back.slice(1)));
$('#payNext').onclick = () => step(3);
$('#agree').onchange = e => $('#createBtn').disabled = !e.target.checked;
$('#createBtn').onclick = async () => {
  try {
    me = await post('/api/rooms', order); saveSession();
    $('#o4code').textContent = me.code; $('#o4link').value = inviteUrl(me.code);
    $('#o4wa').href = 'https://wa.me/?text=' + encodeURIComponent(`Yuk ikut photobooth "${order.title}" — how's life? Gabung di: ${inviteUrl(me.code)} (kode ${me.code})`);
    step(4);
  } catch (err) { toast(err.message); }
};
$('#o4copy').onclick = () => copy($('#o4link').value);
$('#o4go').onclick = enter;
function copy(t) { try { navigator.clipboard.writeText(t); } catch {} toast('Link disalin!'); }
$('#joinForm').onsubmit = async e => {
  e.preventDefault(); const f = Object.fromEntries(new FormData(e.target)); const code = f.code.trim().toUpperCase();
  try { const r = await post(`/api/rooms/${code}/join`, { name: f.name }); me = { code, pid: r.pid }; saveSession(); enter(); } catch (err) { toast(err.message); }
};
function saveSession() { LS.set('hl_session', JSON.stringify(me)); try { history.replaceState(null, '', '?room=' + me.code); } catch {} }
function enter() {
  $('#roomTag').textContent = 'Room ' + me.code; $('#roomTag').classList.remove('hidden');
  $('#inviteLink').value = inviteUrl(me.code); S = null; spinState = { code: me.code, done: false }; poll();
}
$('#newBtn').onclick = () => { LS.del('hl_session'); location.href = location.pathname; };

// ---------- polling ----------
let seenInit = false; const seenPhoto = {}, pendingReveal = {}, revealAt = {};
async function poll() {
  clearTimeout(poll.t);
  if (!me) return;
  try {
    const r = await fetch(`/api/rooms/${me.code}?since=${S ? S.rev : 0}`);
    if (r.status === 404) { LS.del('hl_session'); me = null; S = null; show('#s-home'); toast('Room tidak ditemukan'); return; }
    const j = await r.json();
    if (!j.unchanged && !drag) { S = j; items = S.items.map(i => ({ ...i })); trackPhotos(); render(); }
  } catch { /* offline: coba lagi */ }
  poll.t = setTimeout(poll, 1500);
}
poll.now = () => { clearTimeout(poll.t); poll.t = setTimeout(poll, 150); };
function trackPhotos() { // foto baru masuk → animasi "dicetak"
  S.people.forEach(p => {
    if (p.photoV && seenPhoto[p.id] !== p.photoV) { if (seenInit) pendingReveal[p.id] = true; seenPhoto[p.id] = p.photoV; }
  });
  seenInit = true;
}
function render() {
  $('#roomTag').textContent = 'Room ' + S.code; $('#roomTag').classList.remove('hidden');
  if (S.phase !== 'shoot') stopCam();
  ({ lobby: renderWait, vote: renderVote, spin: renderSpin, shoot: renderShoot, edit: renderEdit, result: renderResult }[S.phase])();
}

// ---------- waiting room ----------
function renderWait() {
  show0('#s-wait');
  $('#waitCount').textContent = `${S.people.length}/${S.max}`;
  $('#people').innerHTML = S.people.map(p => `<div class="person ${p.id === me.pid ? 'me' : ''}">
    <div class="ph">${p.id === S.admin ? '👑' : '🙂'}</div>${esc(p.name)}<small>${esc(placeOf(p))}</small></div>`).join('');
  $('#adminBox').classList.toggle('hidden', !isAdmin()); $('#waitAdmin').classList.toggle('hidden', isAdmin());
  if (isAdmin() && document.activeElement !== $('#modeSel')) $('#modeSel').value = S.editMode;
  const mine = S.people.find(p => p.id === me.pid);
  if (mine && document.activeElement !== $('#myPlace') && !$('#myPlace').value) $('#myPlace').value = mine.place;
}
function show0(id) { if ($(id).classList.contains('hidden')) show(id); } // jangan scroll-reset tiap polling
const saveProfile = () => act({ type: 'profile', place: $('#myPlace').value });
$('#myPlace').onchange = saveProfile;
$('#copyBtn').onclick = () => copy($('#inviteLink').value);
$('#modeSel').onchange = e => act({ type: 'settings', editMode: e.target.value });
$('#toVoteBtn').onclick = () => { saveProfile(); act({ type: 'start_vote' }); };

// ---------- strip renderer (dipakai stage, preview swipe, hasil) ----------
function sampleAvatar(name, hue) {
  const c = document.createElement('canvas'); c.width = 240; c.height = 300; const x = c.getContext('2d');
  const g = x.createLinearGradient(0, 0, 240, 300); g.addColorStop(0, `hsl(${hue},75%,78%)`); g.addColorStop(1, `hsl(${hue + 40},70%,58%)`);
  x.fillStyle = g; x.fillRect(0, 0, 240, 300);
  x.fillStyle = '#ffffffaa'; x.beginPath(); x.arc(120, 125, 46, 0, 7); x.fill(); x.beginPath(); x.ellipse(120, 285, 86, 96, 0, 0, 7); x.fill();
  x.fillStyle = '#fff'; x.font = `700 34px ${FONT}`; x.textAlign = 'center'; x.fillText((name || '?')[0].toUpperCase(), 120, 136);
  return c;
}
function buildLayout(d, n) {
  const M = 50, headH = 150, footH = 100, L = { tiles: [], backs: [] };
  if (d.layout === 'strip') {
    const cols = n <= 4 ? 1 : n <= 8 ? 2 : 3, imgW = cols === 1 ? 420 : cols === 2 ? 340 : 280, imgH = Math.round(imgW * .85);
    const pad = 26, capH = 74, gapY = 14, cw = imgW + pad * 2, colGap = 40, rowsPer = Math.ceil(n / cols), th = imgH + capH, backH = pad + rowsPer * (th + gapY) - gapY + pad;
    for (let i = 0; i < n; i++) {
      const col = Math.floor(i / rowsPer), row = i % rowsPer, x0 = M + col * (cw + colGap), y0 = headH + pad + row * (th + gapY);
      L.tiles.push({ ix: x0 + pad, iy: y0, iw: imgW, ih: imgH, cx: x0 + cw / 2, cy: y0 + imgH + 30, rot: 0 });
    }
    for (let c = 0; c < cols; c++) L.backs.push({ x: M + c * (cw + colGap), y: headH, w: cw, h: backH });
    L.W = M * 2 + cols * cw + (cols - 1) * colGap; L.H = headH + backH + footH; L.small = cols > 1;
  } else {
    const pol = d.layout === 'polaroid', cols = [1, 1, 2, 3, 2, 3, 3, 4, 4, 3, 5][n] || 2;
    const imgW = cols <= 2 ? 400 : cols === 3 ? 300 : cols === 4 ? 240 : 200, imgH = Math.round(imgW * (pol ? 1 : 1.2));
    const pad = pol ? 16 : 14, capH = pol ? 88 : 74, gap = pol ? 36 : 26, cw = imgW + pad * 2, ch = pad + imgH + capH, rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols), inRow = Math.min(cols, n - r * cols), off = (cols - inRow) * (cw + gap) / 2;
      const x0 = M + off + c * (cw + gap), y0 = headH + r * (ch + gap);
      L.tiles.push({ ix: x0 + pad, iy: y0 + pad, iw: imgW, ih: imgH, cx: x0 + cw / 2, cy: y0 + pad + imgH + 32, rot: pol ? (((i * 37) % 11) - 5) * 0.011 : 0, card: { x: x0, y: y0, w: cw, h: ch } });
    }
    L.W = M * 2 + cols * cw + (cols - 1) * gap; L.H = headH + rows * (ch + gap) - gap + footH + (pol ? 20 : 0); L.small = cols > 3;
  }
  return L;
}
function shapePath(c, shape, x, y, w, h) {
  c.beginPath();
  if (shape === 'round') c.roundRect(x, y, w, h, Math.min(w, h) * .09);
  else if (shape === 'circle') c.ellipse(x + w / 2, y + h / 2, w / 2, h / 2, 0, 0, Math.PI * 2);
  else if (shape === 'arch') { const r = w / 2; c.moveTo(x, y + h); c.lineTo(x, y + r); c.arc(x + r, y + r, r, Math.PI, 0); c.lineTo(x + w, y + h); c.closePath(); }
  else if (shape === 'heart') { const cx = x + w / 2; c.moveTo(cx, y + h * .97); c.bezierCurveTo(x - w * .12, y + h * .55, x + w * .02, y - h * .02, cx, y + h * .28); c.bezierCurveTo(x + w * .98, y - h * .02, x + w * 1.12, y + h * .55, cx, y + h * .97); c.closePath(); }
  else if (shape === 'blob') {
    const f = [1, .9, 1.04, .88, 1, .86, 1.05, .92], N = f.length, pts = f.map((k, i) => { const a = i / N * Math.PI * 2 - Math.PI / 2; return [x + w / 2 + Math.cos(a) * w / 2 * k, y + h / 2 + Math.sin(a) * h / 2 * k]; });
    const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; let m = mid(pts[N - 1], pts[0]); c.moveTo(m[0], m[1]);
    for (let i = 0; i < N; i++) { const p = pts[i], q = mid(p, pts[(i + 1) % N]); c.quadraticCurveTo(p[0], p[1], q[0], q[1]); } c.closePath();
  } else c.rect(x, y, w, h);
}
function drawBg(c, d, W, H, seedBase = 7) {
  const g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, d.bg[0]); g.addColorStop(1, d.bg[1]); c.fillStyle = g; c.fillRect(0, 0, W, H);
  let seed = seedBase; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  if (d.pattern === 'dots') { c.fillStyle = d.pc; for (let y = 20; y < H; y += 44) for (let x = (y / 44 % 2) * 22 + 20; x < W; x += 44) { c.beginPath(); c.arc(x, y, 6, 0, 7); c.fill(); } }
  if (d.pattern === 'gingham') { c.fillStyle = d.pc; for (let x = 0; x < W; x += 56) c.fillRect(x, 0, 28, H); for (let y = 0; y < H; y += 56) c.fillRect(0, y, W, 28); }
  if (d.pattern === 'stars') { c.fillStyle = d.pc; c.font = '20px serif'; for (let i = 0; i < 70; i++) c.fillText('✦', rnd() * W, rnd() * H); }
  if (d.pattern === 'magnet') { c.fillStyle = '#00000010'; for (let y = 0; y < H; y += 4) c.fillRect(0, y, W, 1.5); }
  if (d.decor.length) { c.globalAlpha = .4; for (let i = 0; i < 24; i++) { c.font = `${30 + rnd() * 40}px serif`; c.fillText(d.decor[i % d.decor.length], rnd() * W, rnd() * H); } c.globalAlpha = 1; }
}
// tiles: [{name, sub, img, prog, cur, label}]  → return {W,H}
function renderStrip(cv, d, tiles, meta) {
  const L = buildLayout(d, Math.max(1, tiles.length)), c = cv.getContext('2d');
  if (cv.width !== L.W || cv.height !== L.H) { cv.width = L.W; cv.height = L.H; }
  drawBg(c, d, L.W, L.H);
  c.textAlign = 'center'; c.textBaseline = 'middle';
  L.backs.forEach(b => {
    c.save(); c.shadowColor = '#0004'; c.shadowBlur = 16; c.shadowOffsetY = 6; c.fillStyle = d.back; c.beginPath(); c.roundRect(b.x, b.y, b.w, b.h, 18); c.fill(); c.restore();
    if (d.perf) { c.fillStyle = '#e9e9e9'; for (let y = b.y + 14; y < b.y + b.h - 20; y += 34) { c.beginPath(); c.roundRect(b.x + 6, y, 11, 18, 3); c.fill(); c.beginPath(); c.roundRect(b.x + b.w - 17, y, 11, 18, 3); c.fill(); } }
  });
  c.fillStyle = d.ink; c.font = `700 ${Math.min(76, L.W / 7)}px ${FONT}`; c.fillText((meta.title || '').toUpperCase(), L.W / 2, 78);
  tiles.forEach((t, i) => {
    const g = L.tiles[i], pcol = d.outlines ? d.outlines[i % d.outlines.length] : null;
    c.save();
    if (g.rot) { const cx = g.card.x + g.card.w / 2, cy = g.card.y + g.card.h / 2; c.translate(cx, cy); c.rotate(g.rot); c.translate(-cx, -cy); }
    if (g.card) {
      c.save(); c.shadowColor = '#0005'; c.shadowBlur = 14; c.shadowOffsetY = 7; c.fillStyle = d.back; c.beginPath(); c.roundRect(g.card.x, g.card.y, g.card.w, g.card.h, d.layout === 'polaroid' ? 6 : 20); c.fill(); c.restore();
      if (d.layout === 'polaroid') { c.fillStyle = '#ffd86bdd'; c.fillRect(g.card.x + g.card.w / 2 - 44, g.card.y - 14, 88, 28); }
    }
    // foto
    c.save(); shapePath(c, d.shape, g.ix, g.iy, g.iw, g.ih); c.clip();
    const prog = t.prog == null ? 1 : t.prog;
    if (t.img) {
      const k = Math.max(g.iw / t.img.width, g.ih / t.img.height), sw = g.iw / k, sh = g.ih / k;
      c.save(); if (prog < 1) { c.beginPath(); c.rect(g.ix, g.iy, g.iw, g.ih * prog); c.clip(); }
      if (d.mono) c.filter = 'grayscale(1) contrast(1.1)';
      c.drawImage(t.img, (t.img.width - sw) / 2, (t.img.height - sh) / 2, sw, sh, g.ix, g.iy, g.iw, g.ih); c.restore();
      if (prog < 1) { c.fillStyle = `rgba(255,255,255,${(1 - prog) * .7})`; c.fillRect(g.ix, g.iy, g.iw, g.ih * prog); c.fillStyle = '#ff6fa5'; c.fillRect(g.ix, g.iy + g.ih * prog - 3, g.iw, 6); }
    } else { c.fillStyle = d.mono || d.pattern === 'stars' ? '#ffffff14' : '#00000012'; c.fillRect(g.ix, g.iy, g.iw, g.ih); }
    c.restore();
    if (!t.img) { c.fillStyle = d.ink; c.globalAlpha = .6; c.font = `600 ${L.small ? 20 : 26}px ${FONT}`; c.fillText(t.label || '', g.ix + g.iw / 2, g.iy + g.ih / 2); c.globalAlpha = 1; }
    if (pcol) { c.save(); shapePath(c, d.shape, g.ix, g.iy, g.iw, g.ih); c.lineWidth = 10; c.strokeStyle = pcol; c.stroke(); c.restore(); }
    if (t.cur) { c.save(); shapePath(c, d.shape, g.ix - 6, g.iy - 6, g.iw + 12, g.ih + 12); c.lineWidth = 7; c.setLineDash([16, 10]); c.strokeStyle = '#ff6fa5'; c.stroke(); c.restore(); }
    // caption
    const cardInk = d.layout === 'polaroid' ? '#26262b' : d.ink, fs = L.small ? 24 : 30;
    c.fillStyle = cardInk; c.font = `700 ${fs}px ${FONT}`; c.fillText(t.name, g.cx, g.cy);
    c.globalAlpha = .7; c.font = `500 ${fs * .68}px ${FONT}`; c.fillText('📍 ' + t.sub, g.cx, g.cy + fs * .95); c.globalAlpha = 1;
    c.restore();
  });
  c.fillStyle = d.ink; c.globalAlpha = .75; c.font = `600 24px ${FONT}`; c.textAlign = 'center';
  c.fillText(meta.footer || '', L.W / 2, L.H - 44); c.globalAlpha = 1;
  return { W: L.W, H: L.H };
}

// ---------- vote: carousel swipe ----------
let carKey = '';
function renderVote() {
  show0('#s-vote');
  const n = S.people.length, key = S.code + n + S.people.map(p => p.name).join();
  const mine = (S.people.find(p => p.id === me.pid) || {}).vote, voted = S.people.filter(p => p.vote).length;
  $('#voteHint').textContent = `${voted}/${n} sudah vote · geser kiri-kanan, desain dengan suara terbanyak menang (seri → diundi)`;
  if (carKey !== key) { carKey = key; buildCarousel(); }
  document.querySelectorAll('.dcard').forEach(card => {
    const k = card.dataset.t, v = S.votes[k] || 0;
    card.classList.toggle('mine', mine === k);
    card.querySelector('.votes').textContent = v ? `${v} 🗳️` : ''; card.querySelector('.votes').classList.toggle('hidden', !v);
    card.querySelector('.pick').textContent = mine === k ? '✓ Pilihanmu' : 'Pilih desain ini';
  });
  $('#closeVote').classList.toggle('hidden', !isAdmin());
}
function buildCarousel() {
  const car = $('#carousel'), sample = S.people.map((p, i) => ({ name: p.name, sub: placeOf(p), img: sampleAvatar(p.name, (i * 67 + 330) % 360) }));
  car.innerHTML = Object.entries(DESIGNS).map(([k, d]) => `<article class="dcard" data-t="${k}"><span class="votes hidden"></span><canvas></canvas><h3>${d.name}</h3><p>${d.desc}</p><button class="btn pick">Pilih desain ini</button></article>`).join('');
  car.querySelectorAll('.dcard').forEach(card => renderStrip(card.querySelector('canvas'), DESIGNS[card.dataset.t], sample, { title: S.title, footer: `${sample.length} orang · how's life?` }));
  $('#dots').innerHTML = Object.keys(DESIGNS).map(() => '<i></i>').join('');
  car.scrollLeft = 0; markActive();
}
function markActive() {
  const car = $('#carousel'), cards = [...car.children], mid = car.scrollLeft + car.clientWidth / 2; let best = 0, bd = 1e9;
  cards.forEach((c, i) => { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
  cards.forEach((c, i) => c.classList.toggle('active', i === best)); [...$('#dots').children].forEach((d, i) => d.classList.toggle('on', i === best));
  markActive.i = best;
}
$('#carousel').onscroll = () => requestAnimationFrame(markActive);
const slide = dir => { const cards = [...$('#carousel').children], i = Math.min(cards.length - 1, Math.max(0, (markActive.i || 0) + dir)); cards[i].scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); };
$('#carL').onclick = () => slide(-1); $('#carR').onclick = () => slide(1);
$('#carousel').onclick = e => { const b = e.target.closest('.pick'); if (b) act({ type: 'vote', theme: b.closest('.dcard').dataset.t }); };
$('#closeVote').onclick = () => act({ type: 'close_vote' });

// ---------- spin wheel ----------
const wheel = $('#wheel'), wx = wheel.getContext('2d');
const WCOL = ['#ff6fa5', '#ffd86b', '#5b8def', '#4cd4b0', '#ff9f68', '#a77bff', '#7bd88f', '#ff8b8b', '#4fb6e8', '#f7b0d7'];
const wheelSegs = () => [...S.people].sort((a, b) => a.id < b.id ? -1 : 1);
function drawWheel(rot) {
  const segs = wheelSegs(), n = segs.length, R = 180, a = 2 * Math.PI / n;
  wx.clearRect(0, 0, 380, 380); wx.save(); wx.translate(190, 190); wx.rotate(rot);
  segs.forEach((p, i) => {
    wx.beginPath(); wx.moveTo(0, 0); wx.arc(0, 0, R, -Math.PI / 2 + i * a, -Math.PI / 2 + (i + 1) * a); wx.closePath();
    wx.fillStyle = WCOL[i % WCOL.length]; wx.fill(); wx.strokeStyle = '#2b2230'; wx.lineWidth = 3; wx.stroke();
    wx.save(); wx.rotate(-Math.PI / 2 + (i + .5) * a); wx.fillStyle = '#fff'; wx.font = `700 21px ${FONT}`; wx.textAlign = 'right'; wx.shadowColor = '#0008'; wx.shadowBlur = 4;
    wx.fillText(p.name.slice(0, 12), R - 14, 7); wx.restore();
  });
  wx.beginPath(); wx.arc(0, 0, 24, 0, 7); wx.fillStyle = '#fff'; wx.fill(); wx.strokeStyle = '#2b2230'; wx.stroke(); wx.restore();
}
function showOrder() {
  $('#orderList').innerHTML = S.order.map(id => `<li>${esc(nameOf(id))}</li>`).join(''); $('#orderList').classList.remove('hidden');
  $('#startShoot').classList.toggle('hidden', !isAdmin()); $('#spinWait').textContent = isAdmin() ? '' : 'Menunggu admin memulai sesi foto…';
}
function renderSpin() {
  show0('#s-spin'); $('#themeWon').textContent = dsg().name;
  $('#spinBtn').classList.toggle('hidden', !isAdmin() || !!S.order);
  if (!S.order) { $('#orderList').classList.add('hidden'); $('#startShoot').classList.add('hidden'); $('#spinWait').textContent = isAdmin() ? '' : 'Menunggu admin memutar roda…'; drawWheel(0); return; }
  const segs = wheelSegs(), n = segs.length, idx = segs.findIndex(p => p.id === S.order[0]), final = 6 * 2 * Math.PI - (idx + .5) * 2 * Math.PI / n;
  if (spinState.done) { drawWheel(final); showOrder(); return; }
  if (spinState.running) return;
  spinState.running = true; $('#spinWait').textContent = 'Berputar…'; $('#orderList').classList.add('hidden'); $('#startShoot').classList.add('hidden');
  const t0 = performance.now(), D = 5000;
  (function frame(t) {
    const k = Math.min(1, (t - t0) / D); drawWheel(final * (1 - Math.pow(1 - k, 4)));
    if (k < 1) requestAnimationFrame(frame); else { spinState.done = true; spinState.running = false; if (S.phase === 'spin') showOrder(); }
  })(t0);
}
$('#spinBtn').onclick = () => act({ type: 'spin' });
$('#startShoot').onclick = () => act({ type: 'start_shoot' });

// ---------- stage (canvas utama) ----------
const stage = document.createElement('canvas'); stage.id = 'stage';
function mountStage(sel, print, secs) {
  const slot = $(sel + ' .stageSlot'), fresh = stage.parentElement !== slot;
  if (fresh) slot.appendChild(stage);
  if (print && fresh) { slot.style.setProperty('--pt', secs + 's'); slot.classList.remove('print'); void slot.offsetWidth; slot.classList.add('print'); slot.onanimationend = () => slot.classList.remove('print'); }
}
function getImg(p) {
  const c = imgs[p.id]; if (c && c.v === p.photoV) return c.img.complete && c.img.naturalWidth ? c.img : null;
  const img = new Image(); img.onload = () => draw(); img.src = photoSrc(p); imgs[p.id] = { v: p.photoV, img }; return null;
}
let raf = 0;
function draw() {
  if (!S) return;
  const d = dsg(), final = S.phase === 'edit' || S.phase === 'result', list = final ? S.people.filter(p => p.photoV) : S.people, cur = curId(), now = performance.now();
  let animating = false;
  const tiles = list.map((p, i) => {
    const img = p.photoV ? getImg(p) : null;
    if (img && pendingReveal[p.id]) { revealAt[p.id] = now; delete pendingReveal[p.id]; }
    let prog = 1; if (revealAt[p.id] != null && !draw.exporting) { prog = Math.min(1, (now - revealAt[p.id]) / 1600); if (prog < 1) animating = true; }
    return { name: p.name, sub: placeOf(p), img, prog, cur: p.id === cur, label: p.id === cur ? '📸 sedang foto…' : `${i + 1}. menunggu giliran` };
  });
  const G = renderStrip(stage, d, tiles, { title: S.title, footer: `${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })} · life update dari ${list.length} orang` });
  const c = stage.getContext('2d'); boxes = []; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const it of items) {
    const px = it.x * G.W, py = it.y * G.H, fs = it.size * G.W; let w, h;
    c.save(); c.translate(px, py);
    if (it.kind === 'text') {
      c.font = `700 ${fs}px ${FONT}`; w = c.measureText(it.text).width; h = fs;
      c.lineWidth = fs / 6; c.lineJoin = 'round'; c.strokeStyle = 'rgba(0,0,0,.75)'; c.strokeText(it.text, 0, 0); c.fillStyle = it.color; c.fillText(it.text, 0, 0);
    } else { c.font = `${fs}px serif`; w = fs * 1.1; h = fs * 1.1; c.fillText(it.text, 0, 0); }
    c.restore(); boxes.push({ id: it.id, x: px - w / 2 - 6, y: py - h / 2 - 6, w: w + 12, h: h + 12 });
  }
  const sb = boxes.find(b => b.id === selected);
  if (sb && !draw.exporting && S.phase === 'edit') { c.save(); c.setLineDash([10, 8]); c.lineWidth = 3; c.strokeStyle = '#ff6fa5'; c.strokeRect(sb.x, sb.y, sb.w, sb.h); c.restore(); }
  if (animating && !raf) raf = requestAnimationFrame(() => { raf = 0; draw(); });
}
if (document.fonts && document.fonts.load) Promise.all(['500 20px Fredoka', '700 20px Fredoka'].map(f => document.fonts.load(f))).then(() => { if (S) draw(); if (carKey && S && S.phase === 'vote') { carKey = ''; renderVote(); } }).catch(() => {});

// ---------- shoot (bergiliran) ----------
function renderShoot() {
  show0('#s-shoot'); mountStage('#s-shoot', true, 1.8);
  const cur = curId(), mineTurn = cur === me.pid;
  $('#turnBanner').className = 'turnBanner' + (mineTurn ? ' me' : '');
  $('#turnBanner').textContent = mineTurn ? '📸 Giliranmu! Siap-siap senyum' : `⏳ Waiting for ${nameOf(cur)} to finish…`;
  $('#myTurn').classList.toggle('hidden', !mineTurn);
  const pos = S.order.indexOf(me.pid);
  $('#waitTurn').textContent = mineTurn ? '' : pos > S.turn ? `Giliranmu ${pos - S.turn} orang lagi. Foto yang selesai langsung dicetak di strip.` : 'Fotomu sudah tercetak di strip ✓';
  $('#skipBtn').classList.toggle('hidden', !isAdmin());
  if (mineTurn) { if (!stream && !pendingShot) startCam(); } else { stopCam(); resetShot(); }
  draw();
}
async function startCam() {
  const msg = $('#camMsg');
  try {
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: 960, height: 1200 }, audio: false });
    $('#video').srcObject = stream; await $('#video').play(); msg.classList.add('hidden');
  } catch { msg.textContent = 'Kamera tidak bisa diakses. Izinkan kamera di browser, atau pakai tombol Upload.'; msg.classList.remove('hidden'); }
}
function stopCam() { if (stream) { stream.getTracks().forEach(t => t.stop()); stream = null; } }
function resetShot() {
  pendingShot = null; $('#shot').classList.add('hidden'); $('#video').classList.remove('hidden');
  $('#retakeBtn').classList.add('hidden'); $('#sendBtn').classList.add('hidden'); $('#snapBtn').classList.remove('hidden');
}
function cropToJpeg(src, mirror, filter) {
  const c = document.createElement('canvas'); c.width = 480; c.height = 600; const x = c.getContext('2d');
  const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight, s = Math.max(480 / sw, 600 / sh), dw = sw * s, dh = sh * s;
  if (filter && filter !== 'none') x.filter = filter;
  if (mirror) { x.translate(480, 0); x.scale(-1, 1); }
  x.drawImage(src, (480 - dw) / 2, (600 - dh) / 2, dw, dh);
  return c.toDataURL('image/jpeg', 0.85);
}
function previewShot(dataUrl) {
  pendingShot = dataUrl; $('#shot').src = dataUrl; $('#shot').style.transform = 'none';
  $('#shot').classList.remove('hidden'); $('#video').classList.add('hidden');
  $('#snapBtn').classList.add('hidden'); $('#retakeBtn').classList.remove('hidden'); $('#sendBtn').classList.remove('hidden');
}
$('#snapBtn').onclick = async () => {
  if (!stream) return toast('Kamera belum aktif — pakai Upload');
  const c = $('#count'); c.classList.remove('hidden'); $('#snapBtn').disabled = true;
  for (let n = 3; n > 0; n--) { c.textContent = n; c.style.animation = 'none'; void c.offsetWidth; c.style.animation = ''; await new Promise(r => setTimeout(r, 900)); }
  c.classList.add('hidden'); $('#snapBtn').disabled = false;
  previewShot(cropToJpeg($('#video'), true, $('#filter').value));
};
$('#retakeBtn').onclick = resetShot;
$('#fileIn').onchange = e => {
  const f = e.target.files[0]; if (!f) return;
  const img = new Image(); img.onload = () => previewShot(cropToJpeg(img, false, $('#filter').value)); img.src = URL.createObjectURL(f); e.target.value = '';
};
$('#sendBtn').onclick = async () => {
  const data = pendingShot; if (!data) return;
  $('#sendBtn').disabled = true; const r = await act({ type: 'photo', data }); $('#sendBtn').disabled = false;
  if (r) { resetShot(); stopCam(); }
};
$('#skipBtn').onclick = () => act({ type: 'skip' });

// ---------- edit ----------
function renderEdit() {
  show0('#s-edit'); mountStage('#s-edit', false);
  const ok = canEdit();
  $('#toolsBody').classList.toggle('hidden', !ok); $('#finishBtn').classList.toggle('hidden', !isAdmin());
  $('#editInfo').textContent = ok
    ? (S.editMode === 'collab' ? '👯 Mode ramai-ramai: semua peserta bisa edit, perubahan langsung terlihat.' : '🧑‍🎨 Mode admin: kamu yang mengedit.')
    : '👀 Admin sedang mengedit. Kamu bisa melihat hasilnya langsung.';
  if ($('#stickers').dataset.t !== S.theme) { $('#stickers').dataset.t = S.theme; $('#stickers').innerHTML = [...dsg().stickers, ...COMMON].map(s => `<button data-s="${s}">${s}</button>`).join(''); }
  if (selected && !items.find(i => i.id === selected)) selected = null;
  syncSel(); draw();
}
function syncSel() {
  const it = items.find(i => i.id === selected);
  $('#selBox').classList.toggle('hidden', !it || !canEdit());
  if (!it) return;
  $('#selSize').value = Math.round(it.size * 100); $('#selTextRow').classList.toggle('hidden', it.kind !== 'text');
  if (document.activeElement !== $('#selText')) $('#selText').value = it.text;
  $('#selColor').value = it.color;
}
const pushItem = it => post(`/api/rooms/${me.code}/action`, { pid: me.pid, type: 'item', op: 'put', item: it }).catch(e => toast(e.message));
const removeItem = id => post(`/api/rooms/${me.code}/action`, { pid: me.pid, type: 'item', op: 'remove', item: { id } }).catch(e => toast(e.message));
function addItem(it) { items.push(it); selected = it.id; syncSel(); draw(); pushItem(it); }
$('#stickers').onclick = e => {
  const s = e.target.dataset.s; if (!s || !canEdit()) return;
  addItem({ id: uid(), kind: 'sticker', text: s, color: '#fff', x: .3 + Math.random() * .4, y: .3 + Math.random() * .4, size: .1 });
};
$('#addTxt').onclick = () => {
  const t = $('#txtIn').value.trim(); if (!t || !canEdit()) return;
  addItem({ id: uid(), kind: 'text', text: t, color: $('#txtColor').value, x: .5, y: .5, size: .05 }); $('#txtIn').value = '';
};
const cur = () => items.find(i => i.id === selected);
$('#selSize').oninput = e => { const it = cur(); if (it) { it.size = e.target.value / 100; draw(); } };
$('#selSize').onchange = () => { const it = cur(); if (it) pushItem(it); };
$('#selText').oninput = e => { const it = cur(); if (it && e.target.value) { it.text = e.target.value; draw(); } };
$('#selText').onchange = () => { const it = cur(); if (it) pushItem(it); };
$('#selColor').onchange = e => { const it = cur(); if (it) { it.color = e.target.value; draw(); pushItem(it); } };
$('#delBtn').onclick = () => { const id = selected; if (!id) return; items = items.filter(i => i.id !== id); selected = null; syncSel(); draw(); removeItem(id); };
$('#finishBtn').onclick = () => act({ type: 'finish' });
function pos(e) { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) * stage.width / r.width, y: (e.clientY - r.top) * stage.height / r.height }; }
stage.onpointerdown = e => {
  if (!canEdit()) return;
  const p = pos(e), b = [...boxes].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  selected = b ? b.id : null; syncSel();
  if (b) { const it = cur(); drag = { it, dx: it.x - p.x / stage.width, dy: it.y - p.y / stage.height, last: 0 }; stage.setPointerCapture(e.pointerId); }
  draw();
};
stage.onpointermove = e => {
  if (!drag) return; const p = pos(e);
  drag.it.x = Math.min(1, Math.max(0, p.x / stage.width + drag.dx)); drag.it.y = Math.min(1, Math.max(0, p.y / stage.height + drag.dy)); draw();
  if (Date.now() - drag.last > 150) { drag.last = Date.now(); pushItem(drag.it); }
};
stage.onpointerup = () => { if (drag) { pushItem(drag.it); drag = null; } };

// ---------- result (animasi cetak) ----------
function renderResult() {
  show0('#s-result'); selected = null; mountStage('#s-result', true, 4.2);
  $('#backEdit').classList.toggle('hidden', !isAdmin()); draw();
  if (!renderResult.t) { renderResult.t = setTimeout(() => { $('#resTitle').textContent = '🎉 Strip kamu sudah jadi!'; }, 4300); }
}
$('#backEdit').onclick = () => { renderResult.t = null; $('#resTitle').textContent = '🖨️ Sedang mencetak…'; act({ type: 'back_edit' }); };
$('#dlBtn').onclick = () => {
  draw.exporting = true; draw();
  if (window.HL_DEMO) window.HL_DEMO.showImage(stage.toDataURL('image/png'));
  else { const a = document.createElement('a'); a.href = stage.toDataURL('image/png'); a.download = `hows-life-${S.code}.png`; a.click(); }
  draw.exporting = false; draw();
};

// ---------- boot ----------
if (me) { if (urlCode && urlCode.toUpperCase() !== me.code) me = null; else enter(); }
