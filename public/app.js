// HOWS LIFE? — frontend (vanilla JS). Alur: pesan → bayar(soon) → syarat → undang → waiting → vote → roda → foto bergiliran → edit → hasil
const $ = s => document.querySelector(s);
const THEMES = {
  office: { name: '🏢 Kantor', bg: ['#dbe9ff', '#f4f8ff'], ink: '#14305e', tile: '#fff', decor: ['💼', '☕', '📎', '💻', '📈'], stickers: ['💼', '☕', '💻', '📎', '📊', '😮‍💨', '🫠', '📅', '🥱', '🍱', '📞', '🧾'] },
  world: { name: '🌍 Beda negara', bg: ['#d8f5e3', '#fff6d6'], ink: '#0d4f3c', tile: '#fff', decor: ['✈️', '🌍', '🧳', '🗺️', '📍'], stickers: ['✈️', '🌍', '🧳', '🗺️', '📍', '🛂', '🌏', '🌎', '🏙️', '🕐', '🥐', '🍜'] },
  beach: { name: '🏖️ Pantai', bg: ['#ffe29a', '#ff9fb2'], ink: '#7a2540', tile: '#fffaf0', decor: ['🌴', '🐚', '☀️', '🌊', '🍉'], stickers: ['🌴', '🐚', '☀️', '🌊', '🍉', '🕶️', '🏄', '🍹', '🦀', '🐠', '⛱️', '🩴'] },
  cafe: { name: '☕ Kafe', bg: ['#f1dcc4', '#fff4e6'], ink: '#5a3720', tile: '#fffdf8', decor: ['☕', '🥐', '🍰', '🍪', '🫘'], stickers: ['☕', '🥐', '🍰', '🍪', '🧋', '📖', '🎧', '🍩', '🥤', '🍵', '🧁', '🥞'] },
  retro: { name: '📼 Retro', bg: ['#ff7eb6', '#7afcff'], ink: '#2b1055', tile: '#fff', decor: ['📼', '💿', '🕹️', '⭐', '📺'], stickers: ['📼', '💿', '🕹️', '⭐', '📺', '📻', '☎️', '💾', '🎞️', '🪩', '✌️', '🔥'] },
  night: { name: '🌙 Malam', bg: ['#1b1b3a', '#4a3a7a'], ink: '#ffffff', tile: '#2a2a52', decor: ['🌙', '⭐', '✨', '🦉', '🪐'], stickers: ['🌙', '⭐', '✨', '🦉', '🪐', '🌃', '💤', '🍿', '🎮', '🛌', '🔮', '🌠'] }
};
const COMMON = ['❤️', '😂', '🔥', '🎉', '👍', '🥹', '😎', '💀', '🙏', '✨', '🤝', '🍕'];
const COUNTRIES = [['', '— Negara —'], ['🇮🇩', '🇮🇩 Indonesia'], ['🇸🇬', '🇸🇬 Singapura'], ['🇲🇾', '🇲🇾 Malaysia'], ['🇯🇵', '🇯🇵 Jepang'], ['🇰🇷', '🇰🇷 Korea'], ['🇦🇺', '🇦🇺 Australia'], ['🇳🇿', '🇳🇿 Selandia Baru'], ['🇳🇱', '🇳🇱 Belanda'], ['🇩🇪', '🇩🇪 Jerman'], ['🇬🇧', '🇬🇧 Inggris'], ['🇫🇷', '🇫🇷 Prancis'], ['🇺🇸', '🇺🇸 Amerika'], ['🇨🇦', '🇨🇦 Kanada'], ['🇦🇪', '🇦🇪 UEA'], ['🇸🇦', '🇸🇦 Saudi'], ['🇨🇳', '🇨🇳 Tiongkok'], ['🇹🇭', '🇹🇭 Thailand'], ['🇮🇳', '🇮🇳 India'], ['🇧🇷', '🇧🇷 Brasil']];

const LS = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} }, del: k => { try { localStorage.removeItem(k); } catch {} } };
let me = JSON.parse(LS.get('hl_session') || 'null'); // {code,pid}
let S = null, items = [], imgs = {}, stream = null, selected = null, drag = null, boxes = [];
let pendingShot = null, spinState = { code: null, done: false };

// ---------- helpers ----------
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
const show = id => { document.querySelectorAll('.screen').forEach(s => s.classList.add('hidden')); $(id).classList.remove('hidden'); };
const uid = () => Math.random().toString(36).slice(2, 10);
const photoSrc = p => p.photoUrl || `/api/rooms/${S.code}/photo/${p.id}?v=${p.photoV}`;
const inviteUrl = code => `${location.origin}${location.pathname}?room=${code}`;
document.querySelectorAll('#myCountry').forEach(s => s.innerHTML = COUNTRIES.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''));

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
async function poll() {
  clearTimeout(poll.t);
  if (!me) return;
  try {
    const r = await fetch(`/api/rooms/${me.code}?since=${S ? S.rev : 0}`);
    if (r.status === 404) { LS.del('hl_session'); me = null; S = null; show('#s-home'); toast('Room tidak ditemukan'); return; }
    const j = await r.json();
    if (!j.unchanged && !drag) { S = j; items = S.items.map(i => ({ ...i })); render(); }
  } catch { /* offline: coba lagi */ }
  poll.t = setTimeout(poll, 1500);
}
poll.now = () => { clearTimeout(poll.t); poll.t = setTimeout(poll, 150); };

function render() {
  $('#roomTag').textContent = 'Room ' + S.code; $('#roomTag').classList.remove('hidden');
  const f = { lobby: renderWait, vote: renderVote, spin: renderSpin, shoot: renderShoot, edit: renderEdit, result: renderResult }[S.phase];
  if (S.phase !== 'shoot') stopCam();
  f();
}

// ---------- waiting room ----------
function peopleGrid(list) {
  return list.map(p => `<div class="person ${p.id === me.pid ? 'me' : ''}">
    <div class="ph" style="${p.photoV ? `background-image:url(${photoSrc(p)})` : ''}">${p.photoV ? '' : '👤'}</div>
    ${esc(p.name)}${p.id === S.admin ? ' 👑' : ''}<small>${esc((p.country || '') + ' ' + (p.place || ''))}</small></div>`).join('');
}
function renderWait() {
  show('#s-wait');
  $('#waitCount').textContent = `${S.people.length}/${S.max}`;
  $('#people').innerHTML = peopleGrid(S.people);
  $('#adminBox').classList.toggle('hidden', !isAdmin()); $('#waitAdmin').classList.toggle('hidden', isAdmin());
  if (isAdmin() && document.activeElement !== $('#modeSel')) $('#modeSel').value = S.editMode;
  const mine = S.people.find(p => p.id === me.pid);
  if (mine && document.activeElement !== $('#myPlace') && !$('#myPlace').value) { $('#myPlace').value = mine.place; $('#myCountry').value = mine.country; }
}
const saveProfile = () => act({ type: 'profile', place: $('#myPlace').value, country: $('#myCountry').value });
$('#myPlace').onchange = saveProfile; $('#myCountry').onchange = saveProfile;
$('#copyBtn').onclick = () => copy($('#inviteLink').value);
$('#modeSel').onchange = e => act({ type: 'settings', editMode: e.target.value });
$('#toVoteBtn').onclick = () => { saveProfile(); act({ type: 'start_vote' }); };

// ---------- vote ----------
function renderVote() {
  show('#s-vote');
  const voted = S.people.filter(p => p.vote).length, mine = (S.people.find(p => p.id === me.pid) || {}).vote;
  $('#voteHint').textContent = `${voted}/${S.people.length} sudah vote. Tema dengan suara terbanyak menang (seri → diundi).`;
  $('#themeGrid').innerHTML = Object.entries(THEMES).map(([k, t]) => `<div class="tcard ${mine === k ? 'mine' : ''}" data-t="${k}" style="background:linear-gradient(135deg,${t.bg[0]},${t.bg[1]});color:${t.ink === '#ffffff' ? '#fff' : t.ink}">
    <span class="emo">${t.decor.slice(0, 3).join('')}</span>${t.name}${S.votes[k] ? `<span class="votes">${S.votes[k]}</span>` : ''}</div>`).join('');
  $('#closeVote').classList.toggle('hidden', !isAdmin());
}
$('#themeGrid').onclick = e => { const c = e.target.closest('.tcard'); if (c) act({ type: 'vote', theme: c.dataset.t }); };
$('#closeVote').onclick = () => act({ type: 'close_vote' });

// ---------- spin wheel ----------
const wheel = $('#wheel'), wx = wheel.getContext('2d');
const WCOL = ['#ff4f8b', '#ffd23f', '#3a86ff', '#2ec4b6', '#ff9f1c', '#9b5de5', '#06d6a0', '#ef476f', '#118ab2', '#f78c6b'];
const wheelSegs = () => [...S.people].sort((a, b) => a.id < b.id ? -1 : 1);
function drawWheel(rot) {
  const segs = wheelSegs(), n = segs.length, R = 180, a = 2 * Math.PI / n;
  wx.clearRect(0, 0, 380, 380); wx.save(); wx.translate(190, 190); wx.rotate(rot);
  segs.forEach((p, i) => {
    wx.beginPath(); wx.moveTo(0, 0); wx.arc(0, 0, R, -Math.PI / 2 + i * a, -Math.PI / 2 + (i + 1) * a); wx.closePath();
    wx.fillStyle = WCOL[i % WCOL.length]; wx.fill(); wx.strokeStyle = '#1d1b2f'; wx.lineWidth = 3; wx.stroke();
    wx.save(); wx.rotate(-Math.PI / 2 + (i + .5) * a); wx.fillStyle = '#fff'; wx.font = '800 20px system-ui'; wx.textAlign = 'right'; wx.shadowColor = '#0008'; wx.shadowBlur = 4;
    wx.fillText(p.name.slice(0, 12), R - 14, 7); wx.restore();
  });
  wx.beginPath(); wx.arc(0, 0, 22, 0, 7); wx.fillStyle = '#fff'; wx.fill(); wx.stroke(); wx.restore();
}
function showOrder() {
  $('#orderList').innerHTML = S.order.map(id => `<li>${esc(nameOf(id))}</li>`).join('');
  $('#orderList').classList.remove('hidden');
  $('#startShoot').classList.toggle('hidden', !isAdmin()); $('#spinWait').textContent = isAdmin() ? '' : 'Menunggu admin memulai sesi foto…';
}
function renderSpin() {
  show('#s-spin');
  $('#themeWon').textContent = THEMES[S.theme].name;
  $('#spinBtn').classList.toggle('hidden', !isAdmin() || !!S.order);
  if (!S.order) {
    $('#orderList').classList.add('hidden'); $('#startShoot').classList.add('hidden');
    $('#spinWait').textContent = isAdmin() ? '' : 'Menunggu admin memutar roda…'; drawWheel(0); return;
  }
  const segs = wheelSegs(), n = segs.length, idx = segs.findIndex(p => p.id === S.order[0]);
  const final = 6 * 2 * Math.PI - (idx + .5) * 2 * Math.PI / n;
  if (spinState.done) { drawWheel(final); showOrder(); return; }
  if (spinState.running) return;
  spinState.running = true; $('#spinWait').textContent = 'Berputar…'; $('#orderList').classList.add('hidden'); $('#startShoot').classList.add('hidden');
  const t0 = performance.now(), D = 5000;
  (function frame(t) {
    const k = Math.min(1, (t - t0) / D), ease = 1 - Math.pow(1 - k, 4);
    drawWheel(final * ease);
    if (k < 1) requestAnimationFrame(frame); else { spinState.done = true; spinState.running = false; if (S.phase === 'spin') showOrder(); }
  })(t0);
}
$('#spinBtn').onclick = () => act({ type: 'spin' });
$('#startShoot').onclick = () => act({ type: 'start_shoot' });

// ---------- shoot (bergiliran) ----------
function mountStage(sel) { $(sel + ' .stageSlot').appendChild(stage); }
function renderShoot() {
  show('#s-shoot'); mountStage('#s-shoot');
  const cur = curId(), mineTurn = cur === me.pid;
  $('#turnBanner').className = 'turnBanner' + (mineTurn ? ' me' : '');
  $('#turnBanner').textContent = mineTurn ? '📸 Giliranmu! Siap-siap senyum' : `⏳ Waiting for ${nameOf(cur)} to finish…`;
  $('#myTurn').classList.toggle('hidden', !mineTurn);
  const pos = S.order.indexOf(me.id);
  $('#waitTurn').textContent = mineTurn ? '' : pos > S.turn ? `Giliranmu ${pos - S.turn} orang lagi. Foto yang selesai langsung muncul di strip.` : 'Fotomu sudah masuk strip ✓';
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
  const sw = src.videoWidth || src.naturalWidth, sh = src.videoHeight || src.naturalHeight;
  const s = Math.max(480 / sw, 600 / sh), dw = sw * s, dh = sh * s;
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
  for (let n = 3; n > 0; n--) { c.textContent = n; await new Promise(r => setTimeout(r, 900)); }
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
  $('#sendBtn').disabled = true;
  const r = await act({ type: 'photo', data });
  $('#sendBtn').disabled = false;
  if (r) { resetShot(); stopCam(); }
};
$('#skipBtn').onclick = () => act({ type: 'skip' });

// ---------- canvas composition ----------
const stage = document.createElement('canvas'); stage.id = 'stage'; const ctx = stage.getContext('2d');
function layout(n) {
  const cols = [1, 1, 2, 3, 2, 3, 3, 4, 4, 3, 5][n] || 2, rows = Math.ceil(n / cols);
  const tw = cols <= 2 ? 460 : cols === 3 ? 340 : cols === 4 ? 270 : 220, th = Math.round(tw * 1.25);
  const m = 40, gap = 20, head = 130, foot = 80;
  return { cols, rows, tw, th, m, gap, head, foot, W: m * 2 + cols * tw + (cols - 1) * gap, H: head + foot + m + rows * th + (rows - 1) * gap };
}
function getImg(p) {
  const c = imgs[p.id]; if (c && c.v === p.photoV) return c.img.complete && c.img.naturalWidth ? c.img : null;
  const img = new Image(); img.onload = () => draw(); img.src = photoSrc(p); imgs[p.id] = { v: p.photoV, img }; return null;
}
function draw() {
  if (!S) return;
  const T = THEMES[S.theme], final = S.phase === 'edit' || S.phase === 'result';
  const list = final ? S.people.filter(p => p.photoV) : S.people, L = layout(Math.max(1, list.length)), cur = curId();
  if (stage.width !== L.W || stage.height !== L.H) { stage.width = L.W; stage.height = L.H; }
  const g = ctx.createLinearGradient(0, 0, L.W, L.H); g.addColorStop(0, T.bg[0]); g.addColorStop(1, T.bg[1]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, L.W, L.H);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  ctx.globalAlpha = .35; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (let i = 0; i < 26; i++) { ctx.font = `${30 + rnd() * 40}px serif`; ctx.fillText(T.decor[i % T.decor.length], rnd() * L.W, rnd() * L.H); }
  ctx.globalAlpha = 1;
  ctx.fillStyle = T.ink; ctx.font = '900 64px system-ui, sans-serif'; ctx.fillText(S.title.toUpperCase(), L.W / 2, L.head / 2 + 10);
  list.forEach((p, i) => {
    const c = i % L.cols, r = Math.floor(i / L.cols);
    const inRow = Math.min(L.cols, list.length - r * L.cols), off = (L.cols - inRow) * (L.tw + L.gap) / 2;
    const x = L.m + off + c * (L.tw + L.gap), y = L.head + r * (L.th + L.gap);
    ctx.save(); ctx.shadowColor = '#0004'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 6;
    ctx.fillStyle = T.tile; ctx.beginPath(); ctx.roundRect(x, y, L.tw, L.th, 18); ctx.fill(); ctx.restore();
    if (p.id === cur) { ctx.save(); ctx.lineWidth = 8; ctx.strokeStyle = '#ff4f8b'; ctx.beginPath(); ctx.roundRect(x, y, L.tw, L.th, 18); ctx.stroke(); ctx.restore(); }
    const pad = 12, ph = L.th - 84, img = p.photoV ? getImg(p) : null;
    ctx.save(); ctx.beginPath(); ctx.roundRect(x + pad, y + pad, L.tw - pad * 2, ph, 12); ctx.clip();
    if (img) { const bw = L.tw - pad * 2, k = Math.max(bw / img.width, ph / img.height), sw = bw / k, sh = ph / k;
      ctx.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x + pad, y + pad, bw, ph); }
    else { ctx.fillStyle = '#0001'; ctx.fillRect(x, y, L.tw, L.th); }
    ctx.restore();
    if (!img) { ctx.fillStyle = '#888'; ctx.font = '600 22px system-ui'; ctx.fillText(p.id === cur ? '📸 sedang foto…' : `${i + 1}. menunggu giliran`, x + L.tw / 2, y + ph / 2); }
    ctx.fillStyle = T.ink === '#ffffff' ? '#fff' : '#222'; ctx.font = `800 ${L.cols > 3 ? 18 : 24}px system-ui`;
    ctx.fillText((p.country ? p.country + ' ' : '') + p.name, x + L.tw / 2, y + L.th - 44);
    ctx.font = `500 ${L.cols > 3 ? 14 : 18}px system-ui`; ctx.globalAlpha = .7;
    ctx.fillText(p.place || '', x + L.tw / 2, y + L.th - 20); ctx.globalAlpha = 1;
  });
  ctx.fillStyle = T.ink; ctx.globalAlpha = .75; ctx.font = '600 24px system-ui';
  ctx.fillText(`${new Date().toLocaleDateString('id-ID', { dateStyle: 'long' })} · life update dari ${list.length} orang`, L.W / 2, L.H - 36); ctx.globalAlpha = 1;
  boxes = [];
  for (const it of items) {
    const px = it.x * L.W, py = it.y * L.H, fs = it.size * L.W; let w, h;
    ctx.save(); ctx.translate(px, py);
    if (it.kind === 'text') {
      ctx.font = `900 ${fs}px system-ui, sans-serif`; w = ctx.measureText(it.text).width; h = fs;
      ctx.lineWidth = fs / 6; ctx.lineJoin = 'round'; ctx.strokeStyle = 'rgba(0,0,0,.75)'; ctx.strokeText(it.text, 0, 0);
      ctx.fillStyle = it.color; ctx.fillText(it.text, 0, 0);
    } else { ctx.font = `${fs}px serif`; w = fs * 1.1; h = fs * 1.1; ctx.fillText(it.text, 0, 0); }
    ctx.restore();
    boxes.push({ id: it.id, x: px - w / 2 - 6, y: py - h / 2 - 6, w: w + 12, h: h + 12 });
  }
  const sb = boxes.find(b => b.id === selected);
  if (sb && !draw.exporting && S.phase === 'edit') { ctx.save(); ctx.setLineDash([10, 8]); ctx.lineWidth = 3; ctx.strokeStyle = '#ff4f8b'; ctx.strokeRect(sb.x, sb.y, sb.w, sb.h); ctx.restore(); }
}

// ---------- edit ----------
function renderEdit() {
  show('#s-edit'); mountStage('#s-edit');
  const ok = canEdit();
  $('#toolsBody').classList.toggle('hidden', !ok);
  $('#finishBtn').classList.toggle('hidden', !isAdmin());
  $('#editInfo').textContent = ok
    ? (S.editMode === 'collab' ? '👯 Mode ramai-ramai: semua peserta bisa edit, perubahan langsung terlihat.' : '🧑‍🎨 Mode admin: kamu yang mengedit.')
    : '👀 Admin sedang mengedit. Kamu bisa melihat hasilnya langsung.';
  if ($('#stickers').dataset.t !== S.theme) {
    $('#stickers').dataset.t = S.theme;
    $('#stickers').innerHTML = [...THEMES[S.theme].stickers, ...COMMON].map(s => `<button data-s="${s}">${s}</button>`).join('');
  }
  if (selected && !items.find(i => i.id === selected)) selected = null;
  syncSel(); draw();
}
function syncSel() {
  const it = items.find(i => i.id === selected);
  $('#selBox').classList.toggle('hidden', !it || !canEdit());
  if (!it) return;
  $('#selSize').value = Math.round(it.size * 100);
  $('#selTextRow').classList.toggle('hidden', it.kind !== 'text');
  if (document.activeElement !== $('#selText')) $('#selText').value = it.text;
  $('#selColor').value = it.color;
}
const pushItem = it => post(`/api/rooms/${me.code}/action`, { pid: me.pid, type: 'item', op: 'put', item: it }).catch(e => toast(e.message));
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
$('#delBtn').onclick = () => { const id = selected; if (!id) return; items = items.filter(i => i.id !== id); selected = null; syncSel(); draw(); pushItem2(id); };
const pushItem2 = id => post(`/api/rooms/${me.code}/action`, { pid: me.pid, type: 'item', op: 'remove', item: { id } }).catch(e => toast(e.message));
$('#finishBtn').onclick = () => act({ type: 'finish' });

function pos(e) { const r = stage.getBoundingClientRect(); return { x: (e.clientX - r.left) * stage.width / r.width, y: (e.clientY - r.top) * stage.height / r.height }; }
stage.onpointerdown = e => {
  if (!canEdit()) return;
  const p = pos(e); const b = [...boxes].reverse().find(b => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  selected = b ? b.id : null; syncSel();
  if (b) { const it = cur(); drag = { it, dx: it.x - p.x / stage.width, dy: it.y - p.y / stage.height, last: 0 }; stage.setPointerCapture(e.pointerId); }
  draw();
};
stage.onpointermove = e => {
  if (!drag) return; const p = pos(e);
  drag.it.x = Math.min(1, Math.max(0, p.x / stage.width + drag.dx)); drag.it.y = Math.min(1, Math.max(0, p.y / stage.height + drag.dy));
  draw();
  if (Date.now() - drag.last > 150) { drag.last = Date.now(); pushItem(drag.it); }
};
stage.onpointerup = () => { if (drag) { pushItem(drag.it); drag = null; } };

// ---------- result ----------
function renderResult() {
  show('#s-result'); mountStage('#s-result'); selected = null;
  $('#backEdit').classList.toggle('hidden', !isAdmin()); draw();
}
$('#backEdit').onclick = () => act({ type: 'back_edit' });
$('#dlBtn').onclick = () => {
  draw.exporting = true; draw();
  if (window.HL_DEMO) window.HL_DEMO.showImage(stage.toDataURL('image/png'));
  else { const a = document.createElement('a'); a.href = stage.toDataURL('image/png'); a.download = `hows-life-${S.code}.png`; a.click(); }
  draw.exporting = false; draw();
};

// ---------- boot ----------
if (me) { if (urlCode && urlCode.toUpperCase() !== me.code) me = null; else enter(); }
