const REPO = 'anonim99393-ux/uploader-shorts';
const API = `https://api.github.com/repos/${REPO}`;
// 🔐 The GitHub token lives on this phone only encrypted with the owner's password (see the login part below); after
// login it is in this variable, plus one encrypted copy for a refresh (sessSave); lockNow() clears both.
let LOCKED = true, TOKEN = '';
function askToken() { lockNow(); return false; }   // every button already has the token once logged in
function dropBadToken(status) {   // 401 = token expired or revoked: log out, log in again with a new token
  if (status !== 401 || LOCKED) return;
  TOKEN = ''; PASS = null; LOCKED = true; sessDrop(); localStorage.removeItem('gp_vault'); localStorage.removeItem('gp_bio');
  localStorage.setItem('gp_why', 'Token GitHub kedaluwarsa atau dicabut. Masuk lagi pakai token baru.');
  setTimeout(() => location.reload(), 2500);
}
// Every button that changes something runs a workflow on main (the token only needs Actions: Read and write).
const dispatch = (wf, inputs) => working(async () => {
  const r = await gh(`/actions/workflows/${wf}/dispatches`, {method: 'POST', body: JSON.stringify({ref: 'main', ...(inputs ? {inputs} : {})})});
  if (r.status === 204) return;
  dropBadToken(r.status);
  throw new Error(r.status === 401 ? 'Token salah atau kedaluwarsa, sudah dihapus. Coba lagi lalu tempel token baru.'
    : r.status === 404 ? 'Workflow belum ada di main (perubahan app belum di-merge?)'
    : 'GitHub menolak (HTTP ' + r.status + '): cek izin token Actions: Read and write');
});
// While something is being sent (a button's workflow, a manual upload) the app does not lock.
let WORK = 0;
async function working(fn) { WORK++; try { return await fn(); } finally { WORK--; TOUCHED = Date.now(); } }
const gh = async (path, opt = {}) => { if (LOCKED) throw new Error('App terkunci'); return fetch(API + path, {cache: 'no-store', ...opt, headers: {Accept: 'application/vnd.github+json',
  ...(TOKEN ? {Authorization: 'Bearer ' + TOKEN} : {}), ...(opt.headers || {})}}); };
const POLL = 60e3;

// ---- 🗄️ The database (Cloudflare D1 behind the gp-api Worker), 22 Dec 2026: one call instead of a dozen to GitHub.
// Everything still also goes to Git, and whenever the database is off ("db_mode": "git" in cloud/config.json), cannot be
// reached or has old numbers, the app reads and writes Git exactly as before (every db... function then gives null).
let CFG = null, PASS = null, SAVED = 0, DBDOWN = 0, DBMEMO = null, TRAT = '';
// The last good copy stays on this phone: when it cannot be read the app must not fall back to Git once Git is let go.
const cfg = () => CFG ||= fetch('cloud/config.json', {cache: 'no-store'}).then(r => { if (!r.ok) throw 0; return r.json(); }).then(c => { store('gp_cfg', c); return c; })
  .catch(() => { CFG = null; return store('gp_cfg') || {}; }).then(c => { GITON = c.git_write !== false; return c; });
let GITON = true;   // "git_write" in cloud/config.json: false = the database is the only place, nothing reads or writes the Git branches
const DBERR = 'Database lagi nggak bisa dihubungi. Belum ada yang berubah, coba lagi sebentar.';
let DBAT = 0;       // when the database last answered (for the badges)
const nowIso = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
// The last numbers stay on this phone (they are public anyway, in the repo), so the app shows them the moment the owner is
// in, and only the changes come over the network after that.
function saveLast(d) {
  if (!DATA || Date.now() - SAVED < 3e3) return; SAVED = Date.now();
  try { localStorage.setItem('gp_last', JSON.stringify({sha: SHA, stats: DATA, trends: TRENDS, trat: TRAT, posted: d.posted, replied: d.replied, pins: d.pins, ideas: d.ideas})); }
  catch { localStorage.removeItem('gp_last'); }   // storage full: just slower
}
function showLast() {
  try {
    const l = JSON.parse(localStorage.getItem('gp_last') || 'null'); if (!l || !l.stats || DATA) return;
    DATA = l.stats; SHA = l.sha; TRENDS = l.trends; TRAT = l.trat || ''; LOG = {posted: l.posted, replied: l.replied, pins: l.pins}; IDEAS = l.ideas; IDEASHA = JSON.stringify(l.ideas);
    renderHome(DATA); renderVideo(); renderUploads(DATA); renderTrends(); renderIdeas(); renderComments(); renderToday(); renderPins(); stamp();
  } catch { DATA = null; SHA = null; localStorage.removeItem('gp_last'); }
}
async function dbPass() {   // the Worker checks the GitHub token with GitHub once and gives a 12-hour pass (memory only)
  const c = await cfg();
  if (LOCKED || !TOKEN || (GITON && (c.db_mode || 'git') === 'git') || !c.api_url || Date.now() < DBDOWN) return null;
  if (!PASS || (PASS.exp && PASS.exp < Date.now() + 6e4)) PASS = fetch(c.api_url + '/login', {method: 'POST', body: JSON.stringify({token: TOKEN}), signal: AbortSignal.timeout(12e3)})
    .then(async r => { if (!r.ok) throw new Error('HTTP ' + r.status); return PASS = await r.json(); });
  try { return {url: c.api_url, pass: (await PASS).pass}; } catch { PASS = null; DBDOWN = Date.now() + 60e3; return null; }
}
async function db(path, body) {
  for (let i = 0; i < 2; i++) {
    const p = await dbPass(); if (!p) return null;
    try {
      const r = await fetch(p.url + path, {method: body ? 'POST' : 'GET', cache: 'no-store', signal: AbortSignal.timeout(12e3),
        headers: {Authorization: 'Bearer ' + p.pass}, ...(body ? {body: JSON.stringify(body)} : {})});
      if (r.status === 401) { PASS = null; continue; }
      if (r.ok) return await r.json();
      if (r.status === 400) return null;
    } catch {}
    break;
  }
  DBDOWN = Date.now() + 60e3; return null;
}
function dbAll() {   // everything the app shows; calls within 4 seconds share one answer
  if (DBMEMO && Date.now() - DBMEMO.t < 4e3) return DBMEMO.p;
  const have = DATA && String(SHA).startsWith('db:') ? SHA.slice(3) : '';
  const p = db(`/app?stats=${encodeURIComponent(have)}&trends=${encodeURIComponent(TRENDS ? TRAT : '')}`).then(d => {
    if (!d) return null;
    if (GITON && (!d.at.stats || Date.now() - new Date(d.at.stats) > 3 * 36e5)) { DBDOWN = Date.now() + 5 * 6e4; return null; }   // the copying stopped: Git is fresher
    DBAT = Date.now(); setTimeout(paintSrc); return d; });
  DBMEMO = {t: Date.now(), p}; return p;
}
// The waiting videos: [{v: name, d: its post.json, blob: git's id of the video}]
async function queueItems() {
  const d = await dbAll(); if (d) return d.queue.map(q => ({v: q.video, d: q.post, blob: q.blob}));
  if (!GITON) throw new Error(DBERR);
  const br = await gh('/branches/post-queue'); if (!br.ok) return [];
  const c = (await br.json()).commit, tree = (await (await gh(`/git/trees/${c.sha}?recursive=1`)).json()).tree || [];
  return Promise.all(tree.filter(t => /^queue\/[^/]+\.mp4\.post\.json$/i.test(t.path)).map(async t => {   // the .mp4 itself is in R2, or next to it (older videos)
    const v = t.path.slice(6, -10); let d = {};
    try { const r = await fetch(`https://raw.githubusercontent.com/${REPO}/${c.sha}/${t.path}`); if (r.ok) d = await r.json(); } catch {}
    return {v, d, blob: d.r2?.blob || tree.find(x => x.path === 'queue/' + v)?.sha}; }));
}
// A picture that does not load becomes its placeholder (data-fb = class, data-fbs = style, data-fbt = text)
document.addEventListener('error', e => { const i = e.target; if (i.tagName !== 'IMG' || !i.dataset.fb) return;
  const el = document.createElement(i.dataset.fb === 'badge' ? 'span' : 'div'); el.className = i.dataset.fb;
  el.style.cssText = i.dataset.fbs || ''; el.textContent = i.dataset.fbt || ''; i.replaceWith(el); }, true);
const PL = {
  youtube:   {label:'YouTube',   short:'YT', color:'var(--yt)', fl:'Subscriber', pl:'Video'},
  instagram: {label:'Instagram', short:'IG', color:'var(--ig)', fl:'Followers',  pl:'Post'},
  tiktok:    {label:'TikTok',    short:'TT', color:'var(--tt)', fl:'Followers',  pl:'Video'},
  facebook:  {label:'Facebook',  short:'FB', color:'var(--fb)', fl:'Followers',  pl:'Video'},
};
const WORKFLOWS = [['post-all.yml','Upload semua platform'],['comment-reply.yml','Auto-balas komentar'],['stats.yml','Statistik dashboard'],
                   ['idea.yml','Kotak ide'],['comment-delete.yml','Hapus balasan bot'],['push-subscribe.yml','Notifikasi app'],
                   ['comment-ideas.yml','Ide dari komentar'],['comment-manual.yml','Balas komentar manual'],['reminders.yml','Pengingat']];
// The owner's daily targets, set with − / + in Pengaturan: Shorts and long videos apart (owner, 1 Jan 2027). The daily
// production reads them from the database (state.json: "target", "target_long"), so they must really arrive there.
const GOALMAX = 50, goalGet = (k, d) => { const v = localStorage.getItem('gp_' + k); return /^\d+$/.test(v || '') ? Math.min(GOALMAX, +v) : d; };
let TARGET = goalGet('target', 7), TARGET_LONG = goalGet('target_long', 0);
const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dec1 = x => x.toFixed(1).replace('.0', '').replace('.', document.documentElement.lang === 'en' ? '.' : ',');   // 33,3 rb (Indonesian comma)
const fmt = n => n == null ? '—' : n >= 1e6 ? dec1(n/1e6) + ' jt' : n >= 1e4 ? dec1(n/1e3) + ' rb' : n.toLocaleString('id-ID');
const ago = iso => { if (!iso) return ''; const m = (Date.now() - new Date(iso)) / 6e4;
  return m < 60 ? Math.max(1, Math.round(m)) + ' mnt lalu' : m < 1440 ? Math.round(m/60) + ' jam lalu' : Math.round(m/1440) + ' hari lalu'; };
const tgl = iso => iso ? new Date(iso).toLocaleString('id-ID', {day:'numeric', month:'short', hour:'2-digit', minute:'2-digit'}) : '';
const safeUrl = u => /^https:\/\//.test(u || '') ? u : '#';
const ext = u => `href="${esc(safeUrl(u))}" target="_blank" rel="noopener"`;
// Real platform logos (inline SVG: no image host needed). LOGO(platform, px, state) — state ok/bad/run adds a corner badge, wait greys it out.
const TTP = 'M12.525.02c1.31-.02 2.61-.01 3.91-.02.08 1.53.63 3.09 1.75 4.17 1.12 1.11 2.7 1.62 4.24 1.79v4.03c-1.44-.05-2.89-.35-4.2-.97-.57-.26-1.1-.59-1.62-.93-.01 2.92.01 5.84-.02 8.75-.08 1.4-.54 2.79-1.35 3.94-1.31 1.92-3.58 3.17-5.91 3.21-1.43.08-2.86-.31-4.08-1.03-2.02-1.19-3.44-3.37-3.65-5.71-.02-.5-.03-1-.01-1.49.18-1.9 1.12-3.72 2.58-4.96 1.66-1.44 3.98-2.13 6.15-1.72.02 1.48-.04 2.96-.04 4.44-.99-.32-2.15-.23-3.02.37-.63.41-1.11 1.04-1.36 1.75-.21.51-.15 1.07-.14 1.61.24 1.64 1.82 3.02 3.5 2.87 1.12-.01 2.19-.66 2.77-1.61.19-.33.4-.67.41-1.06.1-1.79.06-3.57.07-5.36.01-4.03-.01-8.05.02-12.07z';
const SVG = {
  youtube: '<svg viewBox="0 0 24 24"><rect y="3.5" width="24" height="17" rx="5" fill="#ff0000"/><path d="M9.7 8.1v7.8l6.7-3.9z" fill="#fff"/></svg>',
  instagram: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6.5" fill="url(#igg)"/><rect x="5" y="5" width="14" height="14" rx="4.2" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" stroke-width="1.9"/><circle cx="16.4" cy="7.6" r="1.05" fill="#fff"/></svg>',
  facebook: '<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6.5" fill="#0866ff"/><path d="M15.6 24v-8.6h2.9l.4-3.4h-3.3V9.9c0-1 .3-1.6 1.7-1.6h1.8v-3a24 24 0 0 0-2.6-.1c-2.6 0-4.4 1.6-4.4 4.5V12H9.2v3.4h2.9V24z" fill="#fff"/></svg>',
  tiktok: `<svg viewBox="0 0 24 24"><rect width="24" height="24" rx="6.5" fill="#000"/><g transform="translate(5.2 4.6) scale(.6)"><path d="${TTP}" fill="#25f4ee" transform="translate(-1 -1)"/><path d="${TTP}" fill="#fe2c55" transform="translate(1 1)"/><path d="${TTP}" fill="#fff"/></g></svg>`,
};
const LOGO = (k, px = 28, st = '', href = '') => `<${href ? `a ${ext(href)}` : 'span'} class="lg ${st}" style="width:${px}px;height:${px}px" title="${esc(PL[k]?.label || QPL[k] || k)}">${SVG[k] || ''}${st && st !== 'wait' ? `<b>${{ok: '✓', bad: '✕', run: '…'}[st]}</b>` : ''}</${href ? 'a' : 'span'}>`;
const PLATS = ['youtube', 'tiktok', 'instagram', 'facebook'];   // platforms with numbers in the app (Facebook Page since 23 Dec 2026)
const UPL = PLATS;                                              // platforms a video is uploaded to
const tile = (k, st) => `<div class="tile ${st}">${LOGO(k, 30, st)}${PL[k]?.label || QPL[k] || k}${{ok: ' ✓', bad: ' ✕', run: ' …'}[st] || ''}</div>`;
const nice = v => String(v || '').replace(/\.mp4$/i, '').replace(/[-_]+/g, ' ');
// Every time in the app follows the phone's own clock and time zone (owner, 29 Dec 2026; it was always WIB before).
const hm = iso => new Date(iso).toLocaleTimeString('id-ID', {hour: '2-digit', minute: '2-digit'});
const zone = () => {   // WIB / WITA / WIT, or GMT+8 and the like outside Indonesia
  const z = Intl.DateTimeFormat().resolvedOptions().timeZone, id = {'Asia/Jakarta': 'WIB', 'Asia/Pontianak': 'WIB', 'Asia/Makassar': 'WITA', 'Asia/Ujung_Pandang': 'WITA', 'Asia/Jayapura': 'WIT'}[z];
  if (id) return id;
  const m = -new Date().getTimezoneOffset(), a = Math.abs(m); return 'GMT' + (m < 0 ? '-' : '+') + Math.floor(a / 60) + (a % 60 ? ':' + String(a % 60).padStart(2, '0') : '');
};
// Viewers' hours are counted in WIB (most of them live there); hOwn(19) = what the owner's clock says when it is 19.00 WIB
const hOwn = h => { const n = new Date(Date.now() + 7 * 36e5); return hm(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), h - 7)); };
const hoursOwn = hs => hs.map(hOwn).sort().join(', ');
const reportAt = () => { const n = new Date(), d = new Date(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + (8 - n.getUTCDay()) % 7, 0, 47)); return d.toLocaleDateString('id-ID', {weekday: 'long'}) + ' ' + hm(d) + ' ' + zone(); };   // ai.yml: Monday 07.47 WIB
const NOW = () => `<span class="nowt">${hm(Date.now())} ${zone()}</span>`;
const when = iso => { const d = ownDay(iso), t = ownDay(new Date().toISOString()), m = ownDay(new Date(Date.now() + 864e5).toISOString());
  return d === t ? 'Hari ini ' + hm(iso) : d === m ? 'Besok ' + hm(iso) : tgl(iso); };
const COVERS = ['#ff8a1f,#8a2be2', '#00a3a3,#1d3b8a', '#e8502f,#7a1f5c', '#2f80ed,#00b894', '#f7b733,#fc4a1a', '#6a4ce2,#ec4647'];
const cover = v => { let h = 0; for (const c of v) h = (h * 31 + c.charCodeAt(0)) >>> 0; return `linear-gradient(135deg,${COVERS[h % COVERS.length]})`; };
function updAct() {   // PERLU AKSI counter + the calm line when nothing needs doing
  const n = $('queue').querySelectorAll('.actc').length + $('actq').querySelectorAll('.actc').length;
  $('n-act').textContent = n;
  $('act0').innerHTML = n ? '' : '<div class="calm">✨ Aman, nggak ada upload yang gagal.</div>';
}
let DATA = null, SHA = null, busy = false, VTAB = 'best';
let LOG = null, LOGSHA = null, QUEUE = null, IDEAS = null, IDEASHA = null, RUNNING = [], extrasAt = 0;
const RANGE = {youtube: 30, instagram: 30, tiktok: 30, facebook: 30};
// A chart tooltip is centred on x but kept inside its card: one that stuck out past the screen edge made the phone
// zoom the whole app out (owner, 21 Dec 2026).
function placeTip(tip, x) {
  const half = tip.offsetWidth / 2, max = tip.offsetParent ? tip.offsetParent.clientWidth : innerWidth;
  tip.style.left = Math.max(half, Math.min(max - half, x)) + 'px';
}
const store = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || 'null') : localStorage.setItem(k, JSON.stringify(v));
const dayTx = d => new Date(d).toLocaleDateString('id-ID', {day: 'numeric', month: 'short', timeZone: 'UTC'});   // '2026-12-29' is a day, not a moment: the same in every time zone
const ownDay = iso => new Date(iso).toLocaleDateString('en-CA');   // the owner's calendar day, on the phone's clock
const vidId = u => ((u || '').match(/(?:shorts\/|watch\?v=|youtu\.be\/|\/reel\/|\/p\/|\/videos\/)([\w-]+)/) || [])[1];

function toast(t, ms = 3500) { const el = $('toast'); el.textContent = t; el.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => el.style.display = 'none', ms); }

// ---- navigation: the screen lives in the URL hash, so Android's back button works ----
function show(s) {
  const jump = s === 'status', toAi = s === 'ai';   // the old Status screen now sits at the bottom of Upload; #ai = the AI report card
  if (toAi) s = 'home';
  if (jump) s = 'upload';
  if (!['home','video','upload','ide','komen','set'].includes(s)) s = 'home';
  if (s === 'set') renderSettings();
  document.querySelectorAll('section').forEach(x => x.classList.toggle('on', x.id === 's-' + s));
  document.querySelectorAll('#nav button').forEach(b => b.classList.toggle('on', b.dataset.s === s));
  document.body.classList.toggle('dk', s === 'upload');
  if (jump) { $('riwayat').open = true; $('status').scrollIntoView(); } else if (toAi) setTimeout(() => $('aiweek').scrollIntoView({block: 'center'}), 60); else window.scrollTo(0, 0);
  if (!LOCKED && TOKEN && ['home', 'ide', 'upload'].includes(s)) aiLoad();
  if (s !== 'home' && s !== 'video') loadExtras();
  if (s === 'upload') loadQueue(true);
}
$('nav').onclick = e => { const b = e.target.closest('button'); if (b) location.hash = b.dataset.s; };
window.addEventListener('hashchange', () => show(location.hash.slice(1)));

function delta(hist, key) {   // change against the point from ~7 days ago
  if (!hist || hist.length < 2) return '';
  const last = hist[hist.length - 1], base = hist.find(x => (new Date(last.d) - new Date(x.d)) / 864e5 <= 7) || hist[0];
  if (base === last || last[key] == null || base[key] == null) return '';
  const d = last[key] - base[key], days = Math.round((new Date(last.d) - new Date(base.d)) / 864e5);
  return `<span class="delta ${d > 0 ? 'up' : d < 0 ? 'down' : ''}">${d > 0 ? '▲ +' : d < 0 ? '▼ −' : '± '}${fmt(Math.abs(d))} dalam ${days} hari</span>`;
}

function spark(el, hist, key, color, label, days) {
  const cut = days ? Date.now() - days * 864e5 : 0;
  const pts = (hist || []).filter(x => x[key] != null && new Date(x.d) >= cut);
  if (pts.length < 2) { el.innerHTML = `<div class="cap">Grafik ${label.toLowerCase()} muncul setelah ada data 2 hari.</div>`; return; }
  const W = 300, H = 84, P = 6, vals = pts.map(p => p[key]);
  let lo = Math.min(...vals), hi = Math.max(...vals); if (hi === lo) { hi += 1; lo -= 1; }
  const X = i => P + i * (W - 2*P) / (pts.length - 1), Y = v => H - P - (v - lo) * (H - 2*P) / (hi - lo);
  const d = pts.map((p, i) => `${i ? 'L' : 'M'}${X(i).toFixed(1)},${Y(p[key]).toFixed(1)}`).join('');
  const gain = vals[vals.length - 1] - vals[0], per = gain / Math.max(1, (new Date(pts[pts.length-1].d) - new Date(pts[0].d)) / 864e5);
  el.innerHTML = `<div class="cap">${esc(label)} ${pts.length} hari: ${gain >= 0 ? '+' : '−'}${fmt(Math.abs(gain))}
      (rata-rata ${per >= 0 ? '+' : '−'}${Math.abs(per) < 10 ? Math.abs(per).toFixed(1).replace('.', ',') : fmt(Math.round(Math.abs(per)))}/hari) — sentuh grafik buat lihat angkanya</div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${esc(label)}: ${fmt(vals[0])} ke ${fmt(vals[vals.length-1])}">
      <line x1="0" x2="${W}" y1="${H-P}" y2="${H-P}" stroke="var(--grid)"/>
      <path d="${d}" fill="none" stroke="${color}" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
      <line class="cross" y1="0" y2="${H}" stroke="var(--mute)" stroke-width="1" vector-effect="non-scaling-stroke" style="display:none"/>
      <circle class="pt" r="5" fill="${color}" stroke="var(--card)" stroke-width="2" style="display:none"/>
      <rect width="${W}" height="${H}" fill="transparent"/>
    </svg><div class="tip"></div>`;
  const svg = el.querySelector('svg'), tip = el.querySelector('.tip'), cross = el.querySelector('.cross'), pt = el.querySelector('.pt');
  const on = e => {
    const r = svg.getBoundingClientRect(), x = ((e.touches ? e.touches[0].clientX : e.clientX) - r.left) / r.width * W;
    const i = Math.max(0, Math.min(pts.length - 1, Math.round((x - P) / ((W - 2*P) / (pts.length - 1)))));
    cross.setAttribute('x1', X(i)); cross.setAttribute('x2', X(i)); cross.style.display = '';
    pt.setAttribute('cx', X(i)); pt.setAttribute('cy', Y(pts[i][key])); pt.style.display = '';
    tip.textContent = `${dayTx(pts[i].d)}: ${fmt(pts[i][key])}`;
    tip.style.display = 'block'; placeTip(tip, X(i) / W * r.width); tip.style.top = (svg.offsetTop + Y(pts[i][key]) / H * r.height) + 'px';
  };
  const off = () => { tip.style.display = cross.style.display = pt.style.display = 'none'; };
  svg.addEventListener('touchstart', on, {passive:true}); svg.addEventListener('touchmove', on, {passive:true});
  svg.addEventListener('mousemove', on); svg.addEventListener('touchend', () => setTimeout(off, 1500)); svg.addEventListener('mouseleave', off);
}

// ---- Ringkasan ----
// The whole upload log, newest first. stats.json only holds its last 60 rows, so many uploads to one platform pushed the others out.
const uploadLog = () => [...(LOG?.posted || DATA?.posted || [])].sort((a, b) => String(b.at || '').localeCompare(String(a.at || '')));
function renderHome(d) {
  const P = d.platforms || {}, posted = uploadLog();
  $('hfol').innerHTML = Object.keys(PL).map(k => { const f = P[k]?.followers, g = gainDays(d.history?.[k], 'f', 7);
    return `<div><b>${fmt(f)}</b><span>${PL[k].label}</span><i>${f == null ? 'belum terbaca' : g == null ? '&nbsp;' : (g >= 0 ? '▲ +' : '▼ −') + fmt(Math.abs(g)) + ' / 7 hari'}</i></div>`; }).join('');
  renderTokWarn(d); renderYpp(d); renderWeek(d);
  $('cards').innerHTML = Object.keys(PL).map(k => {
    const p = P[k] || {}, c = PL[k], h = d.history?.[k], mine = posted.filter(x => x.platform === k);
    const head = `<div class="plat">${p.avatar ? `<img src="${esc(safeUrl(p.avatar))}" alt="" referrerpolicy="no-referrer" data-fb="badge" data-fbs="background:${c.color}" data-fbt="${c.short}">`
        : `<span class="badge" style="background:${c.color}">${c.short}</span>`}
      <div style="min-width:0"><div class="p">${c.label}</div><a class="n" ${ext(p.url)}>${esc(p.name || c.label)}</a></div></div>`;
    const ttOld = k === 'tiktok' && p.followers == null;   // TikTok numbers not readable (old connection): upload log
    const vl = p.views_scope ? `Views ${p.views_scope}` : 'Total views';
    const body = ttOld
      ? `<div class="main">${mine.length}</div><div class="mainl">Video diupload lewat uploader</div>
         <div class="row2"><div class="mini"><div class="v">${esc(ago(mine[0]?.at) || '—')}</div><div class="l">Upload terakhir</div></div>
         <a class="mini" ${ext(p.url)} style="text-decoration:none"><div class="v">Buka ↗</div><div class="l">Profil TikTok</div></a></div>`
      : `<div class="main">${fmt(p.followers)}</div><div class="mainl">${c.fl}</div>${delta(h, 'f')}
         <div class="row2"><div class="mini"><div class="v">${p.views != null ? fmt(p.views) : mine.length}</div><div class="l">${p.views != null ? vl : 'Upload tercatat'}</div></div>
         <div class="mini"><div class="v">${fmt(p.posts)}</div><div class="l">${c.pl}</div></div></div>
         ${p.watch_hours != null || p.shares != null ? `<div class="row2">
           ${p.watch_hours != null ? `<div class="mini"><div class="v">${fmtH(p.watch_hours)}</div><div class="l">Jam tonton</div></div>` : ''}
           ${p.shares != null ? `<div class="mini"><div class="v">${fmt(p.shares)}</div><div class="l">Dibagikan${p.views_scope ? ' · ' + esc(p.views_scope) : ''}</div></div>` : ''}</div>` : ''}
         ${p.likes != null ? `<div class="row2"><div class="mini"><div class="v">${fmt(p.likes)}</div><div class="l">Total likes</div></div>
         <a class="mini" ${ext(p.url)} style="text-decoration:none"><div class="v">Buka ↗</div><div class="l">Profil</div></a></div>` : ''}`;
    return `<div class="card">${head}${body}
      ${p.error ? `<div class="msg err">⚠️ ${esc(p.error)}${p.stale_since ? ` — angka dari ${esc(tgl(p.stale_since))}` : ''}</div>` : ''}
      ${p.note ? `<div class="msg note">ℹ️ ${esc(p.note)}</div>` : ''}
      ${!ttOld ? `<div class="rng" data-k="${k}">${[[7,'7 hari'],[30,'30 hari'],[0,'Semua']].map(([n, t]) =>
          `<button data-n="${n}" class="${RANGE[k] === n ? 'on' : ''}">${t}</button>`).join('')}</div><div class="spark" id="sp-${k}"></div>` : ''}</div>`;
  }).join('');
  const draw = k => { const el = $('sp-' + k); if (el) spark(el, d.history?.[k], 'f', PL[k].color, PL[k].fl, RANGE[k]); };
  Object.keys(PL).forEach(draw);
  $('cards').querySelectorAll('.rng').forEach(g => g.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    RANGE[g.dataset.k] = +b.dataset.n; g.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); draw(g.dataset.k);
  });
  renderSum(d); renderDaily(d); renderTraffic(d);
  renderToday();
}


// change of a history value over the last n days (null when there is no point that old)
function gainDays(hist, key, n, back = 0) {
  const h = (hist || []).filter(x => x[key] != null); if (!h.length) return null;
  const day = i => new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
  const at = d0 => { let v = null; for (const x of h) if (x.d <= d0) v = x[key]; return v; };
  const a = at(day(back)), b = at(day(back + n));
  return a == null || b == null || !h.some(x => x.d <= day(back + n)) ? null : a - b;
}

// ---- Ringkasan > connections that run out soon (TikTok 1 year, Instagram 60 days) or broke (YouTube) ----
function renderTokWarn(d) {
  const T = d.tokens || {}, items = [];
  const page = {tiktok: 'tiktok-callback.html', instagram: 'instagram-callback.html', youtube: 'youtube-callback.html'};
  for (const k of ['tiktok', 'instagram']) {
    if (!T[k]?.expires_at) continue;
    const left = Math.round((new Date(T[k].expires_at) - Date.now()) / 864e5);
    if (left <= 14) items.push([k, left > 0 ? `Sambungan ${PL[k].label} habis ${left} hari lagi` : `Sambungan ${PL[k].label} sudah habis`]);
  }
  if (T.youtube?.broken) items.push(['youtube', 'Sambungan YouTube putus']);
  const fbw = T.facebook?.broken ? `<div class="card msg err" style="margin-top:0">⚠️ <b>Sambungan Facebook putus</b>: upload ke Facebook bisa gagal.
    <div class="small">Bikin token baru di Pengguna sistem (business.facebook.com), lalu ganti secret FB_PAGE_TOKEN di GitHub.</div></div>` : '';
  $('tokwarn').innerHTML = fbw + items.map(([k, t]) => `<div class="card msg err" style="margin-top:0">⚠️ <b>${esc(t)}</b>: upload ke ${PL[k].label} bisa gagal.
    <a class="btn" href="${page[k]}">🔗 Sambungkan ulang ${PL[k].label}</a></div>`).join('');
}

// ---- Ringkasan > this week vs last week ----
function renderWeek(d) {
  const P = d.platforms || {}, H = d.history || {}, rows = [];
  const daily = P.youtube?.daily || [];
  const wsum = (key, from, to) => daily.slice(from, to).reduce((a, r) => a + (r[key] || 0), 0);
  if (daily.length >= 14) {
    const n = daily.length;
    rows.push(['👁 Views YT', wsum('v', n - 7), wsum('v', n - 14, n - 7), fmt]);
    if (daily.some(r => r.w != null)) rows.push(['⏱ Jam tonton YT', wsum('w', n - 7), wsum('w', n - 14, n - 7), v => fmtH(Math.round(v * 10) / 10)]);
    if (daily.some(r => r.s != null)) rows.push(['↗ Dibagikan YT', wsum('s', n - 7), wsum('s', n - 14, n - 7), fmt]);
  } else {
    const a = gainDays(H.youtube, 'v', 7), b = gainDays(H.youtube, 'v', 7, 7);
    if (a != null && b != null) rows.push(['👁 Views YT', a, b, fmt]);
  }
  for (const k of Object.keys(PL)) {
    const a = gainDays(H[k], 'f', 7), b = gainDays(H[k], 'f', 7, 7);
    if (a != null && b != null) rows.push([`👥 ${PL[k].fl} ${PL[k].short}`, a, b, fmt]);
  }
  const ch = (a, b) => { if (!b) return a > 0 ? '<span class="ch up">▲ baru</span>' : '<span class="ch mute">—</span>';
    const p = Math.round((a - b) / Math.abs(b) * 100);
    return `<span class="ch ${p > 0 ? 'up' : p < 0 ? 'down' : 'mute'}">${p > 0 ? '▲' : p < 0 ? '▼' : '='} ${Math.abs(p)}%</span>`; };
  $('week').innerHTML = `<div class="mainl" style="font-weight:700;color:var(--ink)">📅 Minggu ini vs minggu lalu ${SRC('stat')}</div><div class="mute small">👥 = pengikut baru selama 7 hari.</div>` + (rows.length
    ? `<table class="wk"><tr><th></th><th>7 hari ini</th><th>7 hari lalu</th><th></th></tr>${rows.map(([l, a, b, f]) =>
        `<tr><td>${l}</td><td>${f(a)}</td><td class="mute">${f(b)}</td><td>${ch(a, b)}</td></tr>`).join('')}</table>`
    : '<div class="mute small" style="margin-top:6px">Muncul setelah ada data 2 minggu (angkanya dicatat tiap hari).</div>');
}

// ---- Video > Terbaik: which WIB upload hour got the most views (YouTube, videos older than 2 days) ----
function bestHours() {
  const vids = (DATA.platforms?.youtube?.recent || []).filter(r => r.views != null && r.at && Date.now() - new Date(r.at) > 2 * 864e5);
  if (vids.length < 4) return `<h2>⏰ Jam upload terbaik</h2><div class="card mute small">Muncul setelah ada minimal 4 video YouTube yang umurnya lewat 2 hari.</div>`;
  const by = {};
  for (const r of vids) { const h = hourWib(r.at); (by[h] ||= []).push(r.views); }
  const rows = Object.entries(by).map(([h, v]) => [+h, Math.round(v.reduce((a, b) => a + b, 0) / v.length), v.length]).sort((a, b) => b[1] - a[1]);
  const max = rows[0][1] || 1, hh = h => hOwn(h) + '–' + hOwn(h + 1);
  return `<h2>⏰ Jam upload terbaik</h2><div class="card">${rows.slice(0, 6).map(([h, avg, n]) => `<div class="barrow">
      <div class="lb"><span>${hh(h)} ${zone()}</span><b>${fmt(avg)} views <span class="mute small">(${n} video)</span></b></div>
      <div class="bar"><i style="width:${Math.max(3, avg / max * 100).toFixed(0)}%;background:var(--yt)"></i></div></div>`).join('')}
    <div class="mute small">Rata-rata views video YouTube menurut jam upload (${vids.length} video). Makin banyak video, makin bisa dipercaya.</div>
    ${rows[0][2] >= 2 ? `<div class="goodl">💡 Jam paling rame: <b>${hh(rows[0][0])} ${zone()}</b>. Coba taruh jadwal antrean di jam ini (tab Upload).</div>` : ''}</div>`;
}


// ---- Video > Terbaik: videos people watch longest (retention) and that bring the most subscribers ----
function leaders(all) {
  const t = r => esc((r.title || '').replace(/\s*#shorts\b/i, ''));
  const list = (rows, val, unit) => rows.map((r, i) => `<a class="barrow" style="display:block;text-decoration:none" ${ext(r.url)}>
      <div class="lb"><span style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i + 1}. ${t(r)}</span><b>${val(r)}${unit}</b></div></a>`).join('');
  let h = '';
  const ret = all.filter(r => r.retention != null && r.views >= 20).sort((a, b) => b.retention - a.retention).slice(0, 5);
  if (ret.length) {
    const avg = all.filter(r => r.retention != null).reduce((a, r, _, xs) => a + r.retention / xs.length, 0);
    h += `<h2>🎯 Paling lama ditonton</h2><div class="card">${list(ret, r => String(r.retention).replace('.', ','), '%')}
      <div class="mute small">Rata-rata bagian video yang ditonton (lebih dari 100% = diulang). Rata-rata channel: ${String(Math.round(avg)).replace('.', ',')}%.
        Lihat hook di video-video ini: itu yang bikin orang bertahan.</div></div>`;
  }
  const subs = all.filter(r => r.subs > 0).sort((a, b) => b.subs - a.subs).slice(0, 5);
  if (subs.length) h += `<h2>➕ Paling banyak ngasih subscriber</h2><div class="card">${list(subs, r => fmt(r.subs), ' subs')}</div>`;
  if (!h && all.length) h = `<h2>🎯 Retensi & subscriber per video</h2><div class="card mute small">${esc(DATA.platforms?.youtube?.note || 'Muncul setelah YouTube Analytics tersambung.')}</div>`;
  return h;
}

// ---- Ringkasan > where YouTube viewers come from (last 28 days) ----
const TRAFFIC = {SHORTS: 'Feed Shorts', YT_SEARCH: 'Pencarian YouTube', SUBSCRIBER: 'Beranda & subscriber', YT_CHANNEL: 'Halaman channel',
  RELATED_VIDEO: 'Video terkait', BROWSE: 'Beranda / jelajah', EXT_URL: 'Link dari luar', NO_LINK_OTHER: 'Langsung / lainnya', HASHTAGS: 'Halaman hashtag',
  PLAYLIST: 'Playlist', NOTIFICATION: 'Notifikasi', END_SCREEN: 'Layar akhir', YT_OTHER_PAGE: 'Halaman YouTube lain', SOUND_PAGE: 'Halaman suara',
  SHORTS_CONTENT_LINKS: 'Link di Shorts', ANNOTATION: 'Anotasi', CAMPAIGN_CARD: 'Kartu', VIDEO_REMIXES: 'Remix', LIVE_REDIRECT: 'Live', YT_PLAYLIST_PAGE: 'Halaman playlist'};
function renderTraffic(d) {
  const tr0 = d.platforms?.youtube?.traffic || [], el = $('traffic');
  if (!tr0.length) { el.style.display = 'none'; return; }
  el.style.display = '';
  const total = tr0.reduce((a, r) => a + r.v, 0) || 1, top = tr0.slice(0, 6), rest = tr0.slice(6).reduce((a, r) => a + r.v, 0);
  const rows = [...top.map(r => [TRAFFIC[r.k] || r.k, r.v]), ...(rest ? [['Lainnya', rest]] : [])];
  el.innerHTML = `<div class="mainl" style="font-weight:700;color:var(--ink)">🚦 Dari mana penonton YouTube (28 hari) ${SRC('stat')}</div>` + rows.map(([n, v]) => `<div class="barrow hbar" title="${esc(n)}: ${fmt(v)} views">
      <div class="lb"><span>${esc(n)}</span><b>${Math.round(v / total * 100)}% <span class="mute small">(${fmt(v)})</span></b></div>
      <div class="bar"><i style="width:${Math.max(2, v / total * 100).toFixed(1)}%;background:var(--yt)"></i></div></div>`).join('')
    + `<div class="mute small">Feed Shorts besar = algoritma lagi dorong. Pencarian/hashtag besar = judul & hashtag ngaruh.</div>`;
}

// ---- Ringkasan > views & shares per account, as bars (no grand total: the owner wants each account on its own) ----
const fmtH = h => h == null ? '—' : (h >= 100 ? fmt(Math.round(h)) : String(h).replace('.', ',')) + ' jam';
const SUM_PL = ['youtube', 'instagram', 'facebook'];   // TikTok joins once its read scopes pass TikTok's review
function renderSum(d) {
  const P = d.platforms || {};
  const group = (key, title) => {
    const list = SUM_PL.filter(k => P[k]?.[key] != null);
    if (!list.length) return `<div class="mute small" style="margin-top:10px">${title}: belum terbaca.</div>`;
    const max = Math.max(1, ...list.map(k => P[k][key]));
    return `<div class="mainl" style="margin-top:12px;font-weight:700;color:var(--ink)">${title}</div>` + list.map(k => `<div class="barrow hbar" title="${PL[k].label}: ${fmt(P[k][key])}">
        <div class="lb"><span>${PL[k].label}${P[k].views_scope ? ` <span class="mute small">(${esc(P[k].views_scope)})</span>` : ''}</span><b>${fmt(P[k][key])}</b></div>
        <div class="bar"><i style="width:${Math.max(2, P[k][key] / max * 100).toFixed(1)}%;background:${PL[k].color}"></i></div></div>`).join('');
  };
  const wh = ['youtube', ...SUM_PL.filter(k => k !== 'youtube' && P[k]?.watch_hours != null)];   // accounts whose watch time can be read
  $('sum').innerHTML = `<div class="mainl" style="font-weight:700;color:var(--ink)">📈 Per akun ${SRC('stat')}</div>
    ${group('views', '👁 Views')}
    <div class="mainl" style="margin-top:12px;font-weight:700;color:var(--ink)">⏱ Jam tonton</div>
    ${wh.map(k => `<div class="barrow"><div class="lb"><span>${PL[k].label}</span><b>${P[k]?.watch_hours != null ? fmtH(P[k].watch_hours) : 'belum terbaca'}</b></div></div>`).join('')}
    ${group('shares', '↗ Dibagikan')}
    <div class="mute small">YouTube, Instagram & Facebook = semua video. TikTok menyusul setelah review TikTok selesai.</div>`;
}

// ---- Ringkasan > daily bar chart (YouTube Analytics; without it: daily views from the saved history) ----
let DMET = 'v';
function renderDaily(d) {
  const yt = d.platforms?.youtube || {};
  let rows = (yt.daily || []).map(r => ({d: r.d, v: r.v, w: r.w, s: r.s})), src = 'YouTube Analytics (data telat ±2 hari)';
  if (!rows.length) {   // views per day = difference of the channel total between saved days
    const h = (d.history?.youtube || []).filter(x => x.v != null);
    rows = h.slice(1).map((x, i) => ({d: x.d, v: Math.max(0, x.v - h[i].v)})).slice(-28); src = 'selisih total views harian';
  }
  const mets = [['v', 'Views'], ['w', 'Jam tonton'], ['s', 'Dibagikan']].filter(([k]) => rows.some(r => r[k] != null));
  if (!mets.some(([k]) => k === DMET)) DMET = 'v';
  if (rows.length < 2) { $('daily').innerHTML = `<div class="mainl" style="font-weight:700;color:var(--ink)">📊 Grafik harian YouTube ${SRC('stat')}</div>
      <div class="mute small" style="margin-top:6px">Grafik batang muncul setelah ada data 2 hari${yt.note ? '. ' + esc(yt.note) : '.'}</div>`; return; }
  const name = Object.fromEntries(mets)[DMET], val = r => r[DMET] ?? 0, fv = v => DMET === 'w' ? fmtH(Math.round(v * 10) / 10) : fmt(v);
  const W = 300, H = 150, T = 14, B = 2, n = rows.length, gap = 2, bw = (W - gap * (n - 1)) / n, max = Math.max(1, ...rows.map(val));
  const Y = v => H - B - v / max * (H - T - B), tg = dayTx;
  const bar = (r, i) => { const x = i * (bw + gap), y = Y(val(r)), h = H - B - y, rr = Math.min(4, bw / 2, h);   // rounded top, flat on the baseline
    return h <= 0 ? '' : `<path d="M${x.toFixed(1)},${(H - B).toFixed(1)}V${(y + rr).toFixed(1)}Q${x.toFixed(1)},${y.toFixed(1)} ${(x + rr).toFixed(1)},${y.toFixed(1)}H${(x + bw - rr).toFixed(1)}Q${(x + bw).toFixed(1)},${y.toFixed(1)} ${(x + bw).toFixed(1)},${(y + rr).toFixed(1)}V${(H - B).toFixed(1)}Z" fill="var(--yt)" data-i="${i}"/>`; };
  const total = rows.reduce((a, r) => a + val(r), 0);
  $('daily').innerHTML = `<div class="mainl" style="font-weight:700;color:var(--ink)">📊 Grafik harian YouTube · ${name} ${SRC('stat')}</div>
    ${mets.length > 1 ? `<div class="rng" id="dmet">${mets.map(([k, t]) => `<button data-m="${k}" class="${k === DMET ? 'on' : ''}">${t}</button>`).join('')}</div>` : ''}
    <div class="mute small" style="margin-top:6px">${n} hari: ${fv(total)} · tertinggi ${fv(max)} — sentuh batang buat lihat angkanya</div>
    <div class="bars"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${name} harian YouTube, ${n} hari, total ${fv(total)}">
      <line x1="0" x2="${W}" y1="${T}" y2="${T}" stroke="var(--grid)" stroke-dasharray="3 3"/>
      <line x1="0" x2="${W}" y1="${H - B}" y2="${H - B}" stroke="var(--grid)"/>
      ${rows.map(bar).join('')}<rect id="dsel" fill="none" stroke="var(--ink)" stroke-width="1.5" rx="3" style="display:none"/></svg>
      <div class="tip" id="dtip"></div>
      <div class="ax"><span>${tg(rows[0].d)}</span><span>${tg(rows[n - 1].d)}</span></div></div>
    <details class="tbl"><summary>Lihat tabel</summary><table>${rows.slice().reverse().map(r => `<tr><td>${tg(r.d)}</td><td>${fv(val(r))}</td></tr>`).join('')}</table></details>
    <div class="mute small">Sumber: ${src}.</div>`;
  if ($('dmet')) $('dmet').onclick = e => { const b = e.target.closest('button'); if (b) { DMET = b.dataset.m; renderDaily(d); } };
  const svg = $('daily').querySelector('svg'), tip = $('dtip'), sel = $('dsel');
  const on = e => { const r = svg.getBoundingClientRect(), t = e.touches ? e.touches[0] : e;
    const i = Math.max(0, Math.min(n - 1, Math.floor((t.clientX - r.left) / r.width * n))), x = i * (bw + gap), y = Y(val(rows[i]));
    sel.setAttribute('x', x - 1); sel.setAttribute('y', Math.min(y, H - B - 4) - 1); sel.setAttribute('width', bw + 2); sel.setAttribute('height', Math.max(4, H - B - y) + 2); sel.style.display = '';
    tip.textContent = `${tg(rows[i].d)}: ${fv(val(rows[i]))}`;
    tip.style.display = 'block'; placeTip(tip, (x + bw / 2) / W * r.width); tip.style.top = (svg.offsetTop + Math.min(y, H - B - 4) / H * r.height) + 'px'; };
  const off = () => { tip.style.display = sel.style.display = 'none'; };
  svg.addEventListener('touchstart', on, {passive: true}); svg.addEventListener('touchmove', on, {passive: true});
  svg.addEventListener('mousemove', on); svg.addEventListener('touchend', () => setTimeout(off, 1500)); svg.addEventListener('mouseleave', off);
}

// ---- Video ----
// 🔍 search (owner asked 21 Dec 2026: more videos = hard to find one). Every word must appear in the title / caption
// or format; accents, case and "#shorts" are ignored. On 🏆 Terbaik a search looks through every platform at once.
let VQ = '';
const fold = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const vqWords = () => fold(VQ).split(/\s+/).filter(Boolean);
const vqMatch = r => { const w = vqWords(), hay = fold(`${(r.title || '').replace(/#shorts\b/i, '')} ${r.format || ''}`); return w.every(x => hay.includes(x)); };
const vqMark = t => { t = String(t); const w = vqWords(), low = fold(t);
  if (!w.length || low.length !== t.length) return esc(t);   // accented letters change the length: no highlight rather than a wrong one
  const on = new Array(t.length).fill(false);
  for (const x of w) for (let k = low.indexOf(x); k >= 0; k = low.indexOf(x, k + 1)) on.fill(true, k, k + x.length);
  let h = '', k = 0; while (k < t.length) { let e = k; while (e < t.length && on[e] === on[k]) e++;
    h += on[k] ? `<mark class="q">${esc(t.slice(k, e))}</mark>` : esc(t.slice(k, e)); k = e; }
  return h; };
function vidRows(k) {
  const p = DATA?.platforms?.[k] || {};
  let rows = p.recent || [];
  if (k === 'tiktok' && !rows.length) rows = uploadLog().filter(x => x.platform === 'tiktok').map(x => ({title: x.video.replace(/\.mp4$/, ''), url: x.link, at: x.at}));
  return rows.map(r => ({...r, pl: k}));
}
function vidCard(r, i, withPl) {
  return `<div class="card"><a class="vid" ${ext(r.url)}>
      ${r.thumb ? `<img src="${esc(safeUrl(r.thumb))}" alt="" loading="lazy" referrerpolicy="no-referrer" data-fb="ph">` : '<div class="ph"></div>'}
      <div style="min-width:0;flex:1"><div class="t">${vqMark(r.title || '(tanpa judul)')}</div>
        <div class="w">${withPl ? `<span class="plb">${LOGO(r.pl, 16)}${esc(PL[r.pl]?.label || r.pl)}</span>` : ''}${esc(ago(r.at))}${r.privacy && r.privacy !== 'public' ? ' · ' + esc(r.privacy) : ''}${r.format ? ' · ' + vqMark(r.format) : ''}</div>
        <div class="stats">${r.views != null ? `<span>👁 ${fmt(r.views)}</span>` : ''}${r.likes != null ? `<span>❤️ ${fmt(r.likes)}</span>` : ''}${r.comments != null ? `<span>💬 ${fmt(r.comments)}</span>` : ''}${r.shares != null ? `<span>↗ ${fmt(r.shares)}</span>` : ''}${r.watch_hours != null ? `<span>⏱ ${fmtH(r.watch_hours)}</span>` : ''}${r.retention != null ? `<span title="rata-rata bagian video yang ditonton">📈 ${String(r.retention).replace('.', ',')}% ditonton</span>` : ''}${r.subs != null ? `<span>➕ ${fmt(r.subs)} subs</span>` : ''}
          ${r.views == null && r.likes == null ? '<span class="mute small">Buka ↗</span>' : ''}</div></div></a>
      ${r.pl === 'youtube' && r.views != null ? `<button class="vana" data-i="${i}">🔍 ${DATA.platforms.youtube.curves?.[ytId(r)] ? 'Titik kabur & analisa' : 'Analisa video'}</button><div class="vpanel" id="vp-${i}"></div>` : ''}</div>`;
}
// Pages of 30 (owner, 25 Dec 2026: the list was too long). Another platform or search starts at page 1; new numbers coming
// in keep the page.
const VPER = 30;
let VPAGE = 0;
function pager(n) {   // ‹ 1 … 4 5 6 … 10 ›
  if (n < 2) return '';
  const near = [...new Set([0, VPAGE - 1, VPAGE, VPAGE + 1, n - 1])].filter(i => i >= 0 && i < n), b = (i, t, lab, off) =>
    `<button type="button" data-pg="${i}" aria-label="${lab}" ${i === VPAGE && !off ? 'class="on" aria-current="page"' : ''} ${off ? 'disabled' : ''}>${t}</button>`;
  return `<div class="pager" role="navigation" aria-label="Halaman video">${b(VPAGE - 1, '‹', 'Halaman sebelumnya', !VPAGE)}${near.map((i, k) => (k && i - near[k - 1] > 1 ? '<span class="mute">…</span>' : '') + b(i, i + 1, 'Halaman ' + (i + 1))).join('')}${b(VPAGE + 1, '›', 'Halaman berikutnya', VPAGE >= n - 1)}</div>`;
}
function renderVideo() {
  $('seg').innerHTML = [['best', 'Terbaik'], ...Object.keys(PL).map(k => [k, PL[k].label])]
    .map(([k, t]) => `<button data-k="${k}" class="${k === VTAB ? 'on' : ''}"><span class="ic">${k === 'best' ? '🏆' : LOGO(k, 20)}</span>${t}</button>`).join('');
  $('seg').querySelectorAll('button').forEach(b => b.onclick = () => { VTAB = b.dataset.k; VPAGE = 0; renderVideo(); });
  $('vqx').style.display = VQ ? '' : 'none';
  if (!DATA) return;
  const q = vqWords().length > 0;
  if (VTAB === 'best' && !q) return renderBest();
  const all = VTAB === 'best' ? PLATS.flatMap(vidRows).sort((a, b) => String(b.at || '').localeCompare(String(a.at || ''))) : vidRows(VTAB);
  const p = DATA.platforms?.[VTAB] || {};
  if (!all.length) { $('vids').innerHTML = `<div class="empty">Belum ada video${p.error ? '<br>' + esc(p.error) : ''}.</div>`; return; }
  const rows = q ? all.filter(vqMatch) : all, withPl = VTAB === 'best';
  const hit = q ? `<div class="vhit">${rows.length ? `${fmt(rows.length)} / ${fmt(all.length)} video cocok` : ''}${withPl ? ' · semua platform' : ' · ' + esc(PL[VTAB].label)}</div>` : '';
  if (!rows.length) { $('vids').innerHTML = `<div class="empty">Nggak ada video yang cocok sama "${esc(VQ.trim())}".<br><span class="small">Coba kata lain${withPl ? '' : ', atau cari di 🏆 Terbaik buat semua platform'}.</span></div>`; return; }
  const pages = Math.ceil(rows.length / VPER); VPAGE = Math.max(0, Math.min(VPAGE, pages - 1));
  const from = VPAGE * VPER, page = rows.slice(from, from + VPER);
  $('vids').innerHTML = hit + (pages > 1 ? `<div class="vhit">Halaman ${VPAGE + 1} dari ${pages} · video ${from + 1}–${from + page.length} dari ${fmt(rows.length)}</div>` : '')
    + page.map((r, i) => vidCard(r, i, withPl)).join('') + pager(pages);
  $('vids').querySelectorAll('[data-pg]').forEach(b => b.onclick = () => { VPAGE = +b.dataset.pg; renderVideo(); window.scrollTo(0, 0); });
  $('vids').querySelectorAll('.vana').forEach(b => b.onclick = () => { const el = $('vp-' + b.dataset.i), on = !el.innerHTML;
    el.innerHTML = on ? videoPanel(page[+b.dataset.i]) : ''; b.classList.toggle('on', on); if (on) trTree(el); });
}
{ let t; const go = () => { clearTimeout(t); t = setTimeout(renderVideo, 150); };
  $('vq').addEventListener('input', e => { VQ = e.target.value; VPAGE = 0; go(); });
  $('vq').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); if (e.key === 'Escape') { e.target.value = VQ = ''; VPAGE = 0; renderVideo(); } });
  $('vqx').onclick = () => { $('vq').value = VQ = ''; VPAGE = 0; renderVideo(); $('vq').focus(); }; }

// ---- 🏁 Target YPP (owner asked 21 Dec 2026): progress to YouTube's Partner Program, from stats.json ypp + history.
// Step 1 (fan funding, Shopping): 500 subs + 3 public uploads in 90 days + 3 M Shorts views in 90 days (or 3,000 hours).
// Step 2 (ad revenue sharing): 1,000 subs + 10 M Shorts views in 90 days (or 4,000 hours of long videos in 12 months).
// YouTube counts only "qualified" views, so the numbers here are estimates; YouTube Studio > Earn has the real ones.
const YPP_STEPS = [{n: 'Tahap 1', what: 'Super Thanks, membership, Shopping', subs: 500, views: 3e6, hours: 3000, ups: 3},
                   {n: 'Tahap 2', what: 'bagi hasil iklan (monetisasi)', subs: 1000, views: 10e6, hours: 4000, ups: 0}];
function renderYpp(d) {
  const y = d.platforms?.youtube || {}, q = y.ypp, el = $('ypp');
  if (y.followers == null) { el.style.display = 'none'; return; }
  el.style.display = '';
  const subs = y.followers, sv = q?.shorts_views_90, lh = q?.long_hours_365, ups = q?.uploads_90;
  const subsDay = (() => { for (const n of [14, 7, 3]) { const g = gainDays(d.history?.youtube, 'f', n); if (g != null) return g / n; }
    const h = (d.history?.youtube || []).filter(x => x.f != null), days = h.length > 1 ? (new Date(h[h.length - 1].d) - new Date(h[0].d)) / 864e5 : 0;
    return days >= 1 ? (h[h.length - 1].f - h[0].f) / days : null; })();
  const daily = (y.daily || []).slice(-14), viewsDay = daily.length >= 7 ? daily.reduce((a, x) => a + (x.v || 0), 0) / daily.length : null;
  const eta = (left, perDay) => left <= 0 ? '✅' : !perDay || perDay <= 0 ? 'belum bisa dihitung' : (() => {
    const days = Math.ceil(left / perDay), t = new Date(Date.now() + days * 864e5);
    return days > 730 ? 'lebih dari 2 tahun lagi' : `±${fmt(days)} hari lagi (${t.toLocaleDateString('id-ID', {day: 'numeric', month: 'short', year: 'numeric'})})`; })();
  const bar = (v, max, color) => `<div class="bar"><i style="width:${Math.max(2, Math.min(100, (v || 0) / max * 100)).toFixed(1)}%;background:${color}"></i></div>`;
  const row = (label, v, max, txt, sub) => `<div class="barrow"><div class="lb"><span>${label}</span><b>${txt}</b></div>
    ${bar(v, max, v >= max ? 'var(--ok)' : 'var(--accent)')}${sub ? `<div class="mute small">${sub}</div>` : ''}</div>`;
  const step = YPP_STEPS.find(s => !(subs >= s.subs && (sv ?? 0) >= s.views && (!s.ups || (ups ?? 0) >= s.ups))) || null;
  el.innerHTML = `<h2 style="margin:0 0 6px">🏁 Target YPP ${SRC('stat')}</h2>
    ${step ? `<div class="mute small">Lagi ngejar <b>${step.n}</b>: ${step.what}.</div>` : '<div class="goodl">🎉 Semua syarat kelihatan udah lewat. Cek YouTube Studio > Hasilkan uang buat daftar.</div>'}
    ${YPP_STEPS.map(s => `<details class="ypp" ${s === step ? 'open' : ''}><summary><b>${s.n}</b> <span class="mute small">· ${s.what}</span></summary>
      ${row('👥 Subscriber', subs, s.subs, `${fmt(subs)} / ${fmt(s.subs)}`, subs >= s.subs ? '' : 'Perkiraan tembus: ' + eta(s.subs - subs, subsDay)
          + (subsDay != null ? ` · rata-rata +${String(Math.round(subsDay * 10) / 10).replace('.', ',')}/hari` : ''))}
      ${sv != null ? row('👁 Views Shorts 90 hari', sv, s.views, `${fmt(sv)} / ${fmt(s.views)}`, sv >= s.views ? ''
          : `Butuh ±${fmt(Math.ceil(s.views / 90))} views/hari. Sekarang ±${viewsDay == null ? '—' : fmt(Math.round(viewsDay))}/hari.`) : ''}
      ${s.ups && ups != null ? row('🎬 Upload publik 90 hari', ups, s.ups, `${fmt(ups)}${q.uploads_capped ? '+' : ''} / ${s.ups}`, '') : ''}
      ${lh != null ? `<div class="mute small" style="margin-top:6px">Atau jalur video panjang: ${fmt(lh)} / ${fmt(s.hours)} jam tonton (12 bulan).</div>` : ''}
    </details>`).join('')}
    ${q ? '' : '<div class="msg note">ℹ️ Views Shorts 90 hari muncul setelah statistik berikutnya jalan (butuh izin YouTube Analytics).</div>'}
    <div class="mute small" style="margin-top:8px">Angka perkiraan: YouTube cuma ngitung views yang "memenuhi syarat". Angka resmi ada di YouTube Studio > Hasilkan uang.</div>`;
}

// ---- Video > YouTube: 🔍 per video: where viewers drop off (audience curve) and why a video got few views,
// by comparing it with the channel's best videos (top quarter by views): retention, length, upload hour, format, title.
const ytId = r => (String(r.url || '').match(/shorts\/([\w-]+)/) || [])[1];
const median = xs => { const s = xs.filter(x => x != null).sort((a, b) => a - b); return s.length ? (s.length % 2 ? s[s.length >> 1] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : null; };
const durOf = r => r.avg_sec && r.retention ? r.avg_sec / (r.retention / 100) : null;
const hourWib = iso => +new Date(iso).toLocaleString('en-GB', {hour: '2-digit', hour12: false, timeZone: 'Asia/Jakarta'}) % 24;
const nf = (x, d = 0) => String(Math.round(x * 10 ** d) / 10 ** d).replace('.', ',');
function curveSvg(c, dur) {
  const p = (c?.p || []).filter(x => x[1] != null); if (p.length < 4) return '';
  const W = 320, H = 130, top = Math.max(1, ...p.map(x => x[1])) * 1.05;
  const X = x => 8 + x * (W - 16), Y = y => 10 + (1 - y / top) * (H - 30);
  const pts = p.map(([x, y]) => `${X(x).toFixed(1)},${Y(y).toFixed(1)}`).join(' ');
  let drop = null; for (let i = 1; i < p.length; i++) { const dd = p[i - 1][1] - p[i][1]; if (!drop || dd > drop.dd) drop = {i, dd}; }
  const dx = drop ? X(p[drop.i][0]) : 0, sec = x => dur ? Math.round(x * dur) + ' dtk' : Math.round(x * 100) + '%';
  return `<svg class="curve" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Kurva penonton">
    <line x1="8" x2="${W - 8}" y1="${Y(1)}" y2="${Y(1)}" stroke="var(--grid)" stroke-dasharray="4 4"/>
    <text x="10" y="${Y(1) - 3}" font-size="10" fill="var(--mute)">100%</text>
    <polygon points="${X(p[0][0])},${H - 20} ${pts} ${X(p[p.length - 1][0])},${H - 20}" fill="var(--yt)" opacity=".15"/>
    <polyline points="${pts}" fill="none" stroke="var(--yt)" stroke-width="2.5" stroke-linejoin="round"/>
    ${drop && drop.dd > 0.05 ? `<line x1="${dx}" x2="${dx}" y1="10" y2="${H - 20}" stroke="var(--bad)" stroke-dasharray="3 3"/><text x="${Math.min(dx + 4, W - 90)}" y="22" font-size="10" fill="var(--bad)">paling banyak kabur</text>` : ''}
    <text x="8" y="${H - 5}" font-size="10" fill="var(--mute)">0</text><text x="${W / 2}" y="${H - 5}" font-size="10" fill="var(--mute)" text-anchor="middle">${sec(0.5)}</text>
    <text x="${W - 8}" y="${H - 5}" font-size="10" fill="var(--mute)" text-anchor="end">${sec(1)}</text></svg>`;
}
function analyzeVideo(r) {
  const all = (DATA.platforms?.youtube?.recent || []).filter(x => x.views != null && x.at && Date.now() - new Date(x.at) > 2 * 864e5 && x.privacy !== 'private');
  const c = DATA.platforms?.youtube?.curves?.[ytId(r)], dur = durOf(r), out = [];
  const young = Date.now() - new Date(r.at) < 2 * 864e5;
  if (all.length < 4) return {head: 'Analisa muncul setelah ada minimal 4 video YouTube yang umurnya lewat 2 hari.', items: [], c, dur};
  const top = all.slice().sort((a, b) => b.views - a.views).slice(0, Math.max(2, Math.ceil(all.length / 4)));
  const med = median(all.map(x => x.views)), ratio = med ? r.views / med : 1;
  const head = young ? `Video masih baru (${esc(ago(r.at))}), angkanya belum stabil.`
    : ratio < 0.6 ? `Views ${fmt(r.views)}: di bawah rata-rata channel (tengah-tengahnya ${fmt(Math.round(med))}). Ini yang beda dari video laris:`
    : ratio > 1.5 ? `Views ${fmt(r.views)}: di atas rata-rata channel (${fmt(Math.round(med))}) 🔥 Ini yang bikin jalan:` : `Views ${fmt(r.views)}: sekitar rata-rata channel (${fmt(Math.round(med))}).`;
  const add = (bad, icon, text) => out.push({bad, icon, text});
  // 1. how much of the video people watch
  const tRet = median(top.map(x => x.retention));
  if (r.retention != null && tRet != null) {
    if (r.retention < tRet - 8) add(true, '📉', `Rata-rata cuma ${nf(r.retention, 1)}% video yang ditonton, video laris ${nf(tRet, 1)}%. Penonton cepat geser.`);
    else if (r.retention >= tRet) add(false, '📈', `${nf(r.retention, 1)}% video ditonton, setara/lebih bagus dari video laris (${nf(tRet, 1)}%).`);
  }
  // 2. the curve: the start (hook) and the steepest drop
  const p = (c?.p || []).filter(x => x[1] != null);
  if (p.length >= 4) {
    const at10 = p.find(x => x[0] >= 0.1) || p[1], rel = (p.find(x => x[0] >= 0.05) || p[1])[2];
    if (rel != null && rel < 0.35) add(true, '🪝', `Awal video di bawah rata-rata Shorts sejenis (skor ${nf(rel * 100)}/100). Hook di detik pertama kurang nahan.`);
    else if (rel != null && rel > 0.65) add(false, '🪝', `Awal video lebih nahan dari Shorts sejenis (skor ${nf(rel * 100)}/100): hook-nya kerja.`);
    let drop = null; for (let i = 1; i < p.length; i++) { const dd = p[i - 1][1] - p[i][1]; if (!drop || dd > drop.dd) drop = {i, dd}; }
    if (drop && drop.dd > 0.08) { const x = p[drop.i][0];
      add(true, '🏃', `Penonton paling banyak kabur di ${dur ? 'detik ±' + Math.round(x * dur) : '±' + Math.round(x * 100) + '% video'} (${nf(drop.dd * 100)}% penonton pergi). Cek adegan di situ: kepanjangan, jeda, atau kurang jelas?`); }
    if (at10[1] != null && at10[1] < 0.6) add(true, '⏩', `Di ${dur ? 'detik ±' + Math.round(at10[0] * dur) : '10% video'} tinggal ${nf(at10[1] * 100)}% penonton.`);
    if (p[p.length - 1][1] > 0.9) add(false, '🔁', 'Banyak yang nonton sampai habis / nonton ulang: endingnya kuat.');
  }
  // 3. length
  const tDur = median(top.map(durOf));
  if (dur && tDur && dur > tDur * 1.3 && dur - tDur > 8) add(true, '⏱️', `Durasi ±${Math.round(dur)} dtk, video laris rata-rata ±${Math.round(tDur)} dtk. Coba lebih padat.`);
  // 4. upload hour
  const h = hourWib(r.at), ph = peakHours().hours;
  if (!ph.includes(h) && !ph.includes((h + 23) % 24)) add(true, '🕒', `Diupload jam ${hm(r.at)} ${zone()}, di luar jam rame (${hoursOwn(ph)}).`);
  else add(false, '🕒', `Diupload jam ${hm(r.at)} ${zone()}, pas jam rame.`);
  // 5. format
  if (r.format) {
    const by = {}; all.forEach(x => x.format && (by[x.format] ||= []).push(x.views));
    const avg = f => by[f] && by[f].length >= 2 ? by[f].reduce((a, b) => a + b, 0) / by[f].length : null;
    const mine = avg(r.format), best = Object.keys(by).filter(f => avg(f) != null).sort((a, b) => avg(b) - avg(a))[0];
    if (mine != null && best && best !== r.format && avg(best) > mine * 1.5)
      add(true, '🎭', `Format "${esc(r.format)}" rata-rata ${fmt(Math.round(mine))} views; "${esc(best)}" rata-rata ${fmt(Math.round(avg(best)))}.`);
    else if (best === r.format) add(false, '🎭', `"${esc(r.format)}" lagi jadi format paling laris di channel.`);
  }
  // 6. title
  const len = s => (s || '').replace(/\s*#shorts\b/i, '').length, tLen = median(top.map(x => len(x.title)));
  if (tLen && len(r.title) > Math.max(60, tLen * 1.4)) add(true, '✏️', `Judul ${len(r.title)} huruf, video laris rata-rata ${Math.round(tLen)} huruf. Judul pendek lebih kebaca di feed.`);
  // 7. likes per view
  const lr = x => x.likes != null && x.views ? x.likes / x.views : null, tLr = median(top.map(lr));
  if (lr(r) != null && tLr && lr(r) < tLr * 0.5) add(true, '❤️', `Like per penonton ${nf(lr(r) * 100, 1)}%, video laris ${nf(tLr * 100, 1)}%. Ajakan like/komen di video ini kurang kena?`);
  return {head, items: out, c, dur};
}
function videoPanel(r) {
  const a = analyzeVideo(r), bad = a.items.filter(x => x.bad), good = a.items.filter(x => !x.bad);
  return `${a.c?.p?.length ? `<div class="mul" style="margin-top:4px">⏱️ Titik penonton kabur</div>${curveSvg(a.c, a.dur)}
      <div class="mute small">Garis = berapa persen penonton yang masih nonton di tiap bagian video (bisa lewat 100% kalau ditonton ulang).</div>`
    : `<div class="mute small">⏱️ Kurva penonton muncul ±1 hari setelah upload (dari YouTube Analytics).</div>`}
    <div class="mul">🔍 ${esc(a.head)}</div>
    ${bad.map(x => `<div class="fd bad">${x.icon} ${x.text}</div>`).join('')}${good.map(x => `<div class="fd ok">${x.icon} ${x.text}</div>`).join('')}
    ${a.items.length && !bad.length ? '<div class="fd">Nggak ada yang jelek mencolok. Shorts kadang sepi karena algoritma: coba topik serupa dengan hook yang beda.</div>' : ''}`;
}

// ---- ✨ AI (owner asked 21 Dec 2026), answered by Gemini: the app runs ai.yml with a fresh id, the workflow writes
// the answer into ai.json on the "ai" branch (tools/ai_ask.py), and the app waits for that id there (±1 minute).
// 💬 Tanya AI + 🩺 rapor mingguan (Ringkasan), ✍️ teks upload (Upload manual), 💡 kembangin ide (Ide). Shared by every
// device, because ai.json is in the repo — which is public, so questions and answers are too.
let AIDB = null, AISHA = null, aiAt = 0;
const AIWAIT = {};   // id -> {kind, q, ref, t}: asked, no answer yet
const AIFRESH = new Set();   // answered while the app was open: shown unfolded
async function aiLoad(force) {
  if (!force && Date.now() - aiAt < 60e3 && AIDB) return; aiAt = Date.now();
  try {
    await cfg(); const d = GITON ? null : await db('/app/ai'); if (!GITON && !d) return;
    const [sha, v] = d ? [d.updated_at || '', d] : await branchFile('ai', 'ai.json');
    if (!AIDB || sha !== AISHA) { AISHA = sha; AIDB = v || {}; aiRender(); } aiSweep();
  } catch {}
}
// 🗑️ Deleted answers disappear here at once; ai.yml then takes them out of ai.json for every device, a few taps in one run.
// What is still there later (GitHub dropped the run) is asked again. Never while a question waits: the runs share a queue.
let AIDELT = 0, AIDELAT = 0;
function aiSweep() {
  const there = new Set([...(AIDB?.items || []), AIDB?.weekly || {}].map(x => x.id)), left = (store('aiHidden') || []).filter(id => there.has(id)); store('aiHidden', left);
  if ((left.length || aiWeekNew()) && Date.now() - AIDELAT > 3 * 6e4) { clearTimeout(AIDELT); AIDELT = setTimeout(aiDelFlush, 2500); }
}
async function aiDelFlush() {
  const ids = (store('aiHidden') || []).slice(0, 40), ref = aiWeekNew(); if (!(ids.length || ref) || LOCKED) return;
  if (Object.keys(AIWAIT).length) { AIDELT = setTimeout(aiDelFlush, 15e3); return; }
  AIDELAT = Date.now();
  try { await dispatch('ai.yml', {kind: 'delete', text: ids.join(' '), ...(ref ? {ref} : {})}); } catch (e) { toast('Belum kesimpen di HP/web lain: ' + e.message, 5000); }
}
$('ailist').addEventListener('click', e => {
  const b = e.target.closest('[data-aidel]'); if (!b) return;
  const all = b.dataset.aidel === '*', hid = store('aiHidden') || [], asks = (AIDB?.items || []).filter(x => x.kind === 'ask' && !hid.includes(x.id));
  if (all && !confirm(`Hapus ${asks.length - 1} jawaban di arsip? Jawaban terbaru tetap ada.`)) return;
  store('aiHidden', [...hid, ...(all ? asks.slice(1).map(x => x.id) : [b.dataset.aidel])]);
  aiRender(); toast('Jawaban dihapus 🗑️'); clearTimeout(AIDELT); AIDELT = setTimeout(aiDelFlush, 2500);
});
// 🩺 Reports already read (owner, 25 Dec 2026): "week_done" in ai.json = the time of the newest one put away, so it and all
// older ones sit in the archive on every device. Kept here first, sent with the 🗑️ run; a newer report shows up by itself.
const aiWeekDone = () => [store('aiWeekDone') || '', AIDB?.week_done || ''].sort()[1];
const aiWeekNew = () => { const d = store('aiWeekDone') || ''; return AIDB && d > (AIDB.week_done || '') ? d : ''; };
function aiWeeks() {   // every report still there, newest first
  const hid = store('aiHidden') || [], its = (AIDB?.items || []).filter(x => x.kind === 'weekly' && x.out), w = AIDB?.weekly;
  return [...(w?.out && !its.some(x => x.at === w.at) ? [w] : []), ...its].filter(x => !hid.includes(x.id)).sort((a, b) => a.at < b.at ? 1 : -1);
}
$('aiweek').addEventListener('click', e => {
  const b = e.target.closest('[data-wkdone],[data-wkdel]'); if (!b) return;
  const all = aiWeeks(), done = aiWeekDone(), arch = all.filter((x, i) => i || x.at <= done), del = b.dataset.wkdel;
  if (del === '*' && !confirm(`Hapus ${arch.length} rapor di arsip?`)) return;
  const go = del === '*' ? arch : del ? all.filter(x => x.id === del) : [];
  // deleting the newest one also puts the older ones away: they must not come back as "the" report
  const at = b.dataset.wkdone || (go.includes(all[0]) ? all[0].at : ''); if (at > done) store('aiWeekDone', at);
  if (go.length) store('aiHidden', [...(store('aiHidden') || []), ...go.map(x => x.id).filter(Boolean)]);
  aiRender(); toast(del ? 'Rapor dihapus 🗑️' : 'Rapor masuk arsip 📁'); clearTimeout(AIDELT); AIDELT = setTimeout(aiDelFlush, 2500);
});
const aiItem = id => (AIDB?.items || []).find(x => x.id === id);
async function aiRun(kind, inputs = {}) {
  if (!TOKEN) { askToken('AI'); throw new Error('Masuk dulu pakai token GitHub.'); }
  const id = kind[0] + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), clean = {};
  for (const [k, v] of Object.entries(inputs)) if (v) clean[k] = String(v);
  await dispatch('ai.yml', {kind, id, ...clean});
  AIWAIT[id] = {kind, q: clean.text || '', ref: clean.ref || '', t: Date.now()}; aiRender();
  try {
    for (let k = 0; k < 45; k++) {
      await new Promise(r => setTimeout(r, k < 2 ? 15e3 : 5e3));
      await aiLoad(true); const it = aiItem(id); if (it) { AIFRESH.add(id); return it; }
    }
    throw new Error('AI belum jawab setelah 4 menit. Cek "AI Gemini" di tab Actions GitHub.');
  } finally { delete AIWAIT[id]; aiRender(); }
}
const aiWaitOf = kind => Object.entries(AIWAIT).filter(([, w]) => w.kind === kind);
const aiTxt = t => esc(t).replace(/\n/g, '<br>');
function aiRender() {
  // 💬 Tanya AI
  // short on purpose (owner, 23 Dec 2026): one line per question, tap to read; only an answer that just came is open.
  // The newest stays on top, the rest waits in the archive.
  const hid = store('aiHidden') || [], asks = (AIDB?.items || []).filter(x => x.kind === 'ask' && !hid.includes(x.id));
  const qa = x => `<details class="aiqa" ${AIFRESH.has(x.id) ? 'open' : ''}><summary class="q">🙋 ${esc(x.q)} <span class="mute small">· ${esc(ago(x.at))}</span></summary>
      ${x.err ? `<div class="e small">⚠️ ${esc(x.err)}</div>` : `<div class="a">${aiTxt(x.a)}</div>`}
      <div class="acts"><button class="act bad" type="button" data-aidel="${esc(x.id)}">🗑️ Hapus</button></div></details>`;
  const arch = $('ailist').querySelector('.aiarch')?.open;
  $('ailist').innerHTML = aiWaitOf('ask').map(([, w]) => `<div class="aiqa"><div class="q">🙋 ${esc(w.q)}</div><div class="a mute"><span class="aidot">✨</span> AI lagi mikir… ±1 menit</div></div>`).join('')
    + asks.slice(0, 1).map(qa).join('')
    + (asks.length > 1 ? `<details class="aiarch" ${arch ? 'open' : ''}><summary class="mute small">📁 Arsip jawaban (${asks.length - 1})</summary>${asks.slice(1).map(qa).join('')}
        <div class="acts"><button class="act bad" type="button" data-aidel="*">🗑️ Hapus semua arsip</button></div></details>` : '')
    + '<div class="mute small" style="margin-top:10px">ℹ️ Pertanyaan &amp; jawaban kesimpen di repo (publik). Jangan nulis hal rahasia.</div>';
  // 🩺 Rapor mingguan
  const weeks = aiWeeks(), done = aiWeekDone(), w = weeks[0]?.at > done ? weeks[0] : null, old = weeks.slice(w ? 1 : 0), busyW = aiWaitOf('weekly').length;
  const wErr = (AIDB?.items || []).find(x => x.kind === 'weekly');
  const li = (arr, ic) => arr?.length ? `<ul class="ailist">${arr.map(x => `<li>${ic} ${esc(x)}</li>`).join('')}</ul>` : '';
  const bin = x => x.id ? `<button class="act bad" type="button" data-wkdel="${esc(x.id)}">🗑️ Hapus</button>` : '';
  const rep = ({out: o, at}) => `<div style="display:flex;gap:14px;align-items:center;margin-top:10px"><div class="aiscore">${o.score ?? '?'}<span class="mute" style="font-size:1rem">/10</span></div>
        <div style="flex:1"><b>${esc(o.headline)}</b><div class="mute small">${esc(tgl(at))}</div></div></div>
        ${o.good?.length ? '<div class="mul">👍 Yang jalan</div>' + li(o.good, '') : ''}${o.bad?.length ? '<div class="mul">👎 Yang kurang</div>' + li(o.bad, '') : ''}
        <div class="mul">💡 Saran minggu depan</div>${li(o.tips, '')}`;
  const warch = $('aiweek').querySelector('.aiarch')?.open;
  $('aiweek').innerHTML = `<h2 style="margin:0">🩺 Rapor mingguan AI</h2>
    ${w ? rep(w) + `<div class="acts"><button class="act" type="button" data-wkdone="${esc(w.at)}">✅ Selesai, arsipkan</button>${bin(w)}</div>`
      : `<div class="mute small" style="margin-top:6px">${old.length || done ? 'Nggak ada rapor baru. Yang berikutnya dibikin otomatis tiap ' + reportAt() + ' (plus notifikasi).' : 'Belum ada rapor. Dibikin otomatis tiap ' + reportAt() + ' (plus notifikasi), atau pencet tombol di bawah.'}</div>`}
    ${wErr?.err && wErr.at > (w?.at || done) ? `<div class="e small" style="color:var(--bad);margin-top:6px">⚠️ Rapor terakhir gagal: ${esc(wErr.err)}</div>` : ''}
    <div class="acts"><button class="act sec" id="aiwgo" ${busyW ? 'disabled' : ''}>${busyW ? '<span class="aidot">✨</span> Lagi dibikin… ±1 menit' : '🔄 Bikin rapor sekarang'}</button></div>
    ${old.length ? `<details class="aiarch" style="margin-top:12px" ${warch ? 'open' : ''}><summary class="mute small">📁 Arsip rapor (${old.length})</summary>${old.map(x => `<details class="aiqa"><summary class="q">🩺 ${x.out.score ?? '?'}/10 <span class="mute small">· ${esc(tgl(x.at))}</span></summary>${rep(x)}<div class="acts">${bin(x)}</div></details>`).join('')}
      ${old.length > 1 ? '<div class="acts"><button class="act bad" type="button" data-wkdel="*">🗑️ Hapus semua arsip</button></div>' : ''}</details>` : ''}`;
  $('aiwgo').onclick = () => aiRun('weekly').catch(e => toast(e.message, 6000));
  if ($('ideas') && IDEAS) renderIdeas();
  trTree($('aicard')); trTree($('aiweek'));
}
function aiPlan(id) {   // 💡 the newest plan for idea `id`, or the waiting note
  if (aiWaitOf('idea').some(([, w]) => w.ref === id)) return '<div class="aipl"><span class="aidot">✨</span> AI lagi ngembangin ide ini… ±1 menit</div>';
  const x = (AIDB?.items || []).find(i => i.kind === 'idea' && i.ref === id); if (!x) return '';
  if (x.err) return `<div class="aipl"><span style="color:var(--bad)">⚠️ ${esc(x.err)}</span></div>`;
  const o = x.out || {};
  return `<details class="aipl" ${AIFRESH.has(x.id) ? 'open' : ''}><summary><b>✨ Rencana dari AI</b>${o.format ? ` <span class="fmt" style="margin:0 0 0 6px">${esc(o.format)}</span>` : ''}</summary>
    ${o.hook ? `<div style="margin-top:8px">🪝 <b>${esc(o.hook)}</b></div>` : ''}
    ${o.outline?.length ? `<ol>${o.outline.map(t => `<li>${esc(t)}</li>`).join('')}</ol>` : ''}
    ${o.title ? `<div style="margin-top:6px">🎬 Judul: ${esc(o.title)}</div>` : ''}
    ${o.why ? `<div class="mute small" style="margin-top:6px">${esc(o.why)}</div>` : ''}
    ${o.check?.length ? `<div class="small" style="margin-top:6px">🔎 Cek dulu: ${o.check.map(esc).join(' · ')}</div>` : ''}</details>`;
}
{
  const chips = ['Kenapa views minggu ini naik/turun?', 'Format apa yang harus gua bikin besok?', 'Jam upload paling bagus kapan?', 'Video mana yang paling layak dicontoh?', 'Kapan kira-kira tembus 500 subscriber?'];
  $('aichips').innerHTML = chips.map(c => `<button class="aichip" type="button">${esc(c)}</button>`).join('');
  $('aichips').querySelectorAll('button').forEach(b => b.onclick = () => { $('aiq').value = b.textContent; $('aigo').click(); });
  $('aigo').onclick = async () => {
    const q = $('aiq').value.trim(); if (q.length < 3) { $('aiq').focus(); return; }
    $('aigo').disabled = true;
    try { const p = aiRun('ask', {text: q}); $('aiq').value = ''; $('aigo').disabled = false; await p; }
    catch (e) { toast(e.message, 6000); $('aigo').disabled = false; }
  };
  $('aiq').addEventListener('keydown', e => { if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) $('aigo').click(); });
  $('mu-ai').onclick = async () => {
    const topic = ($('mu-topic').value.trim() || $('mu-title').value.trim()), msg = $('mu-aimsg'), b = $('mu-ai');
    if (topic.length < 3) { msg.textContent = 'Ketik dulu topik videonya.'; $('mu-topic').focus(); return; }
    const filled = ['mu-title', 'mu-desc', 'mu-tags', 'mu-tt-cap', 'mu-ig-cap'].some(i => $(i).value.trim() && !(i === 'mu-title' && !$('mu-topic').value.trim()));
    if (filled && !confirm('Judul / deskripsi / caption yang udah lu isi bakal diganti tulisan AI. Lanjut?')) return;
    b.disabled = true; msg.innerHTML = '<span class="aidot">✨</span> AI lagi nulis… ±1 menit';
    try {
      const it = await aiRun('caption', {text: topic, format: $('mu-format').value});
      if (it.err) throw new Error(it.err);
      const o = it.out || {};
      $('mu-title').value = o.title || ''; $('mu-desc').value = o.desc || ''; $('mu-tags').value = (o.tags || []).join(', ');
      $('mu-tt-cap').value = o.tiktok || ''; $('mu-ig-cap').value = o.ig || '';
      if (o.format && [...$('mu-format').options].some(x => x.value === o.format)) $('mu-format').value = o.format;
      msg.textContent = '✅ Udah diisi. Baca lagi & cek faktanya sebelum kirim ke antrean.';
    } catch (e) { msg.textContent = '⚠️ ' + e.message; }
    b.disabled = false;
  };
}

// ---- Ide > 📈 Lagi rame: Google Trends Indonesia with Gemini's format + angle (trends.json on the stats branch) ----
let TRENDS = null;
function renderTrends() {
  const t = TRENDS, el = $('trends'); if (!el) return;
  if (!t || !t.items) { el.innerHTML = `<div class="card"><div class="setl">📈 Lagi rame di Indonesia ${SRC('trend')}</div><div class="mute small" style="margin-top:6px">Belum ada data. Diambil tiap 3 jam${TOKEN ? ', atau tekan 🔄.' : '.'}</div>
    ${TOKEN ? '<div class="acts"><button class="act sec" id="trgo">🔄 Ambil sekarang</button></div>' : ''}</div>`; bindTrends(); return; }
  const fit = t.items.filter(x => x.fit), rest = t.items.filter(x => !x.fit);
  const card = (x, i) => `<div class="tr"><div class="trq">${esc(x.q)} ${x.traffic ? `<span class="mute small">· ${esc(x.traffic)} pencarian</span>` : ''}</div>
    ${x.fit ? `<div class="trf">🎭 ${esc(x.format || '')}</div><div>${esc(x.angle || '')}</div>${x.hook ? `<div class="mute small">🪝 “${esc(x.hook)}”</div>` : ''}` : x.why ? `<div class="mute small">${esc(x.why)}</div>` : ''}
    ${x.news?.[0] ? `<a class="mute small" style="display:block;margin-top:4px" ${ext(x.news[0].url)}>📰 ${esc(x.news[0].title)}${x.news[0].source ? ' — ' + esc(x.news[0].source) : ''}</a>` : ''}
    ${x.fit ? `<button class="act sec" data-tr="${i}" style="margin-top:8px">➕ Jadikan ide</button>` : ''}</div>`;
  el.innerHTML = `<div class="card"><div class="pinhd"><div><div class="setl">📈 Lagi rame di Indonesia ${SRC('trend')}</div>
      <div class="mute small">Google Trends · ${esc(ago(t.at))}${fit.length ? ` · ${fit.length} cocok buat channel` : ''}</div></div>
      ${TOKEN ? '<button class="act sec" id="trgo" aria-label="Ambil sekarang">🔄</button>' : ''}</div>
    ${t.note ? `<div class="msg note">ℹ️ ${esc(t.note)}</div>` : ''}
    ${fit.map(x => card(x, t.items.indexOf(x))).join('') || (t.items.some(x => 'fit' in x) ? '<div class="mute small" style="margin-top:8px">Nggak ada topik yang cocok buat channel saat ini.</div>' : '')}
    ${rest.length ? `<details style="margin-top:8px"><summary>${t.items.some(x => 'fit' in x) ? 'Topik lain (nggak cocok)' : 'Semua topik'} (${rest.length})</summary>${rest.map(x => card(x, t.items.indexOf(x))).join('')}</details>` : ''}</div>`;
  bindTrends();
}
function bindTrends() {
  const go = $('trgo'); if (go) go.onclick = async () => { go.disabled = true;
    try { await dispatch('trends.yml'); toast('Lagi ngambil topik terbaru… ±1 menit', 5000); setTimeout(() => { SHA = null; load(); }, 70e3); }
    catch (e) { toast(e.message, 6000); go.disabled = false; } };
  $('trends').querySelectorAll('button[data-tr]').forEach(b => b.onclick = async () => {
    const x = TRENDS.items[+b.dataset.tr], text = `[${x.format}] ${x.angle} (lagi rame: ${x.q})`.slice(0, 480);
    if (!TOKEN && !askToken('Kotak ide')) return;
    b.disabled = true;
    try { await ideaAdd(text); b.textContent = '✅ Masuk kotak ide'; }
    catch (e) { toast(e.message, 6000); b.disabled = false; }
  });
}

// ---- Upload: one card per video, a chip per platform ----
// One row per video on the day of its FIRST upload: a platform added later (e.g. old videos sent to Facebook) only adds
// its logo to that row (owner, 23 Dec 2026). Needs the full log (LOG): stats.json keeps just the last 60 uploads.
function renderUploads(d) {
  const groups = videoList();
  const today = ownDay(new Date().toISOString()), tod = groups.filter(g => g.at && ownDay(g.at) === today), old = groups.filter(g => !tod.includes(g));
  const row = g => `<div class="rw"><div class="grow"><div class="t">${esc(nice(g.video))}</div><div class="w">${esc(g.at ? (tod.includes(g) ? hm(g.at) : tgl(g.at)) : '')}</div></div>
      <div class="lgs">${UPL.map(k => g.list.find(x => x.platform === k)).filter(Boolean).map(x => LOGO(x.platform, 30, '', x.link)).join('')}</div></div>`;
  const open = $('ups').querySelector('details.rwall')?.open ? ' open' : '';   // stays open when the list is refreshed
  $('n-done').textContent = tod.length;
  $('ups').innerHTML = (tod.length ? `<div class="rowl">${tod.map(row).join('')}</div>` : '<div class="card mute small">Belum ada yang selesai hari ini.</div>')
    + (old.length ? `<details class="rwall"${open}><summary>Lihat semua riwayat (${old.length}) →</summary><div class="rowl">${old.map(row).join('')}</div></details>` : '');
  const r = d.replied || {};
  $('replied').innerHTML = `<div class="mainl">Komentar dibalas otomatis</div>
    <div class="row2"><div class="mini"><div class="v">${r.youtube ?? 0}</div><div class="l">YouTube</div></div>
    <div class="mini"><div class="v">${r.instagram ?? 0}</div><div class="l">Instagram</div></div></div>`;
}

// ---- Video > Terbaik: most-viewed YouTube videos of the last 7 days, and which format pulls the most views ----
function renderBest() {
  const all = (DATA.platforms?.youtube?.recent || []).filter(r => r.views != null && (r.privacy || 'public') === 'public');
  if (!all.length) { $('vids').innerHTML = '<div class="empty">Belum ada video YouTube dengan angka views.</div>'; return; }
  const week = all.filter(r => Date.now() - new Date(r.at) < 7 * 864e5);
  const pool = week.length ? week : all, top = [...pool].sort((a, b) => b.views - a.views).slice(0, 5);
  const medal = ['🥇', '🥈', '🥉', '4', '5'];
  const fm = r => r.format ? `<span class="fmt">${esc(r.format)}${r.format_guess ? ' ?' : ''}</span>` : '';
  let html = `<h2>${week.length ? 'Video terbaik 7 hari terakhir' : 'Video terbaik (belum ada video minggu ini)'}</h2>` + top.map((r, i) => `<a class="card vid" ${ext(r.url)}>
      <div class="rk">${medal[i]}</div>
      ${r.thumb ? `<img src="${esc(safeUrl(r.thumb))}" alt="" loading="lazy" referrerpolicy="no-referrer" style="width:64px;height:113px" data-fb="ph" data-fbs="width:64px;height:113px">` : ''}
      <div style="min-width:0;flex:1"><div class="t">${esc((r.title || '').replace(/\s*#shorts\b/i, ''))}</div>
        <div class="w">${esc(ago(r.at))}</div>
        <div class="stats"><span>👁 ${fmt(r.views)}</span>${r.likes != null ? `<span>❤️ ${fmt(r.likes)}</span>` : ''}${r.comments != null ? `<span>💬 ${fmt(r.comments)}</span>` : ''}</div>${fm(r)}</div></a>`).join('');
  // per format: average views of videos older than a day (a fresh video has not had its chance yet)
  const old = all.filter(r => Date.now() - new Date(r.at) > 864e5), ripe = old.length >= 5 ? old : all, by = {};
  for (const r of ripe) (by[r.format || 'Lainnya'] ||= []).push(r.views);
  const rows = Object.entries(by).map(([f, v]) => [f, Math.round(v.reduce((a, b) => a + b, 0) / v.length), v.length]).sort((a, b) => b[1] - a[1]);
  if (rows.length) {
    const max = rows[0][1] || 1;
    html += `<h2>Format paling disukai</h2><div class="card">${rows.map(([f, avg, n]) => `<div class="barrow">
        <div class="lb"><span>${esc(f)}</span><b>${fmt(avg)} views <span class="mute small">(${n} video)</span></b></div>
        <div class="bar"><i style="width:${Math.max(3, avg / max * 100).toFixed(0)}%"></i></div></div>`).join('')}
      <div class="mute small">Rata-rata views per video YouTube (${ripe.length} video${ripe === old ? ' yang umurnya lewat 1 hari' : ''}). Format bertanda ? ditebak dari judul;
        isi "format" di post.json biar pasti.</div>
      ${rows[0][2] >= 2 ? `<div class="goodl">💡 Paling laku sekarang: <b>${esc(rows[0][0])}</b>. Coba bikin lagi, tapi jangan dua kali berturut-turut.</div>` : ''}</div>`;
  }
  html += leaders(all);
  html += bestHours();
  $('vids').innerHTML = html;
}

// ---- Ringkasan > Hari ini: how many uploaded today (WIB), last upload, format rotation ----
function fmtName(f) {   // a format typed in post.json -> the app's own spelling of it, when it is one of them
  if (!f) return null;
  const names = [...(DATA?.formats?.rotation || []), ...(DATA?.formats?.other || [])];
  return names.find(n => n.toLowerCase() === String(f).trim().toLowerCase()) || String(f).trim();
}
function videoList() {   // one entry per video (any platform), newest first, with its format when known
  const posted = (LOG?.posted || DATA?.posted || []), by = new Map();
  const fmtOf = {};
  for (const k of PLATS) for (const r of DATA?.platforms?.[k]?.recent || []) { const id = vidId(r.url); if (id && r.format) fmtOf[id] = r.format; }
  for (const x of posted) {
    const key = x.blob || x.video, g = by.get(key) || {video: x.video, at: x.at, format: null, plats: [], list: []};
    if ((x.at || '') < (g.at || '')) g.at = x.at;
    g.format ||= fmtOf[vidId(x.link)] || fmtName(x.format) || null;
    g.plats.push(x.platform); g.list.push(x); by.set(key, g);
  }
  const newest = (a, b) => (b.at || '').localeCompare(a.at || '');
  for (const g of by.values()) g.list.sort(newest);
  return [...by.values()].sort(newest);
}
function renderToday() {
  if (!DATA) return;
  const vids = videoList(), today = ownDay(new Date()), now = vids.filter(v => v.at && ownDay(v.at) === today), n = now.length;
  // a long video (over 3 minutes) has a watch?v= link on YouTube, a Short a /shorts/ one (tools/youtube_upload.py)
  const long = now.filter(v => v.list.some(x => x.platform === 'youtube' && /watch\?v=/.test(x.link || ''))).length, short = n - long;
  const last = vids[0], lines = [], both = TARGET_LONG > 0 || long > 0, goal = TARGET + TARGET_LONG;
  const miss = [Math.max(0, TARGET - short), Math.max(0, TARGET_LONG - long)], left = miss[0] + miss[1];
  if (!left) lines.push(`<div class="goodl">🎯 Target hari ini tercapai: ${n} video! Mantap.</div>`);
  else if (both) lines.push(`<div class="goodl">🎯 Kurang ${[miss[0] && miss[0] + ' video short', miss[1] && miss[1] + ' video panjang'].filter(Boolean).join(' + ')} lagi hari ini.</div>`);
  else lines.push(`<div class="goodl">🎯 Kurang ${left} video lagi buat target ${TARGET} hari ini.</div>`);
  const f = vids.slice(0, 2).map(v => v.format);
  if (f[0] && f[0] === f[1]) lines.push(`<div class="warnl">🔁 Dua video terakhir formatnya sama (${esc(f[0])}). Video berikutnya ganti format ya.</div>`);
  // the same names stats_collect.py uses (DATA.formats), so a format guessed from a title matches the rotation list
  const ROT = DATA.formats?.rotation || ['Skit Raka', 'Mitos vs fakta', 'Tebak-tebakan', 'Dialog Raka vs Raka 2027', 'Eksperimen "kalau X…"', 'Countdown "N hal…"', 'Gimana X dibangun?'];
  const recentF = new Set(vids.slice(0, 6).map(v => v.format).filter(Boolean)), fresh = ROT.filter(x => !recentF.has(x));
  if (fresh.length) lines.push(`<div class="mute small" style="margin-top:10px">💡 Format gilir yang belum dipakai di 6 video terakhir: ${fresh.map(esc).join(', ')}</div>`);
  $('today').innerHTML = `<div class="mainl">📅 Hari ini · ${NOW()} ${SRC('live')}</div>
    <div class="row2"><div class="mini"><div class="v">${both ? short : n} / ${TARGET}</div><div class="l">${both ? 'Video short' : 'Video diupload'}</div></div>
      ${both ? `<div class="mini"><div class="v">${long} / ${TARGET_LONG}</div><div class="l">Video panjang</div></div>`
             : `<div class="mini"><div class="v">${last ? esc(ago(last.at)) : '—'}</div><div class="l">Upload terakhir</div></div>`}</div>
    <div class="bar" style="margin-top:12px"><i style="width:${goal ? ((goal - left) / goal * 100).toFixed(0) : 100}%"></i></div>${lines.join('')}
    ${both && last ? `<div class="mute small" style="margin-top:8px">Upload terakhir: ${esc(ago(last.at))}</div>` : ''}`;
}

// ---- Live data that changes between stats runs: upload log + reply log (post-log), retry queue, ideas ----
async function branchFile(branch, file) {   // [commit sha, parsed file] or [null, null] when the branch does not exist
  const b = await gh('/branches/' + branch);
  if (b.status === 404) return [null, null];
  if (!b.ok) throw new Error('HTTP ' + b.status);
  const sha = (await b.json()).commit.sha, r = await fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/${file}`);
  return [sha, r.ok ? await r.json() : null];
}
async function ideasNow() {   // [version, list]
  const d = await dbAll(); if (d) return [JSON.stringify(d.ideas), d.ideas];
  if (!GITON) throw new Error(DBERR);
  const [sha, list] = await branchFile('ideas', 'ideas.json'); return [sha, Array.isArray(list) ? list : []];
}
async function loadExtras(force) {
  if (LOCKED) return;
  if (!force && Date.now() - extrasAt < (TOKEN ? 45e3 : 300e3)) return;   // without a token GitHub allows 60 calls an hour
  extrasAt = Date.now(); const all = await dbAll();
  if (all) { LOG = {posted: all.posted, replied: all.replied, pins: all.pins}; LOGSHA = null; }
  else if (GITON) try {
    const b = await gh('/branches/post-log');
    if (b.ok) {
      const sha = (await b.json()).commit.sha;
      if (sha !== LOGSHA) {
        const [p, r, pn] = await Promise.all(['posted.json', 'replied.json', 'pins.json'].map(f => fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/${f}`).then(x => x.ok ? x.json() : null).catch(() => null)));
        LOG = {posted: Array.isArray(p) ? p : [], replied: r && typeof r === 'object' ? r : {}, pins: Array.isArray(pn) ? pn : []}; LOGSHA = sha;
      }
    }
  } catch {}
  try {
    const runs = (await (await gh('/actions/workflows/post-all.yml/runs?per_page=5')).json()).workflow_runs || [];
    RUNNING = runs.filter(r => r.status !== 'completed');
    const list = [];
    for (const {v: video, d: post, blob} of await queueItems()) {
      const want = UPL.filter(k => post[k]);
      const done = new Set((LOG?.posted || DATA?.posted || []).filter(x => (blob && x.blob === blob) || x.video === video).map(x => x.platform));
      const waiting = (post.post_at && !post.started) || (post.started && Date.now() - new Date(post.started) < 30 * 6e4);   // scheduled, or upload just started
      if (!waiting) list.push({video, missing: want.filter(k => !done.has(k) && !(k === 'tiktok' && post.tiktok_wait) && !(k === 'facebook' && post.facebook_wait)), done: [...done]});   // TikTok waiting for room in the drafts is no failure
    }
    QUEUE = list;
  } catch { QUEUE = QUEUE || null; }
  try { const [sha, list] = await ideasNow(); IDEASHA = sha; IDEAS = list; } catch {}
  try { if (all) stateApply(all.state); else if (GITON) await stateLoad(); } catch {}
  renderQueue(); renderIdeas(); renderComments(); renderToday(); renderPins(); if (DATA) renderUploads(DATA);
}

// ---- 🔄 Shared between the APK, the phone app and the web (owner, 21 Dec 2026): captions copied / removed and the daily
// target live in state.json on the "app-state" branch (written by app-state.yml, read here with the other data).
// Theme, language, text size, notifications and the login stay per phone/browser on purpose.
function stateApply(st) {
  if (!st) return;
  const cp = store('pinCopied') || {}, hd = store('pinHidden') || {};
  for (const [v, c] of Object.entries(st.captions || {})) {
    if (c.copied > (+cp[v + 'tiktok-cap'] || 0)) cp[v + 'tiktok-cap'] = c.copied;
    if (c.hidden > (+hd[v] || 0)) hd[v] = c.hidden;
  }
  store('pinCopied', cp); store('pinHidden', hd); stateResend(st, cp, hd);
  for (const k of GOALS) goalApply(k, st[k]);
  renderGoals();
}
// ---- 🎯 The daily targets. A tap counts at once on this phone, but "tersimpan" is only said once the database has it
// (owner, 31 Dec 2026: 8 chosen here, the database still said 10). gp_<k>_at = when it was chosen, gp_<k>_ok = the choice
// the database is known to have. One that did not arrive is sent again, also after the app was closed.
const GOALS = ['target', 'target_long'], goalAt = (k, x = 'at') => +localStorage.getItem(`gp_${k}_${x}`) || 0;
let GOALBAD = false;   // the last try did not get through
function goalKeep(k, v, at, ok) {
  if (k === 'target') TARGET = v; else TARGET_LONG = v;
  localStorage.setItem('gp_' + k, v); localStorage.setItem(`gp_${k}_at`, at); if (ok) localStorage.setItem(`gp_${k}_ok`, at);
}
function goalSet(k, v) {
  v = Math.max(0, Math.min(GOALMAX, v)); if (v === (k === 'target' ? TARGET : TARGET_LONG)) return;
  const at = Math.max(Date.now(), goalAt(k) + 1);   // newer than the last known choice, even on a phone whose clock runs behind
  goalKeep(k, v, at); GOALBAD = false; stateSave({[k]: {v, at}}); renderGoals(); renderToday();
}
function goalApply(k, t) {   // t = what the database has
  const at = goalAt(k), has = t && Number.isInteger(t.v);
  if (has && t.at >= at) return goalKeep(k, t.v, t.at, true);
  if (at && Date.now() - at > (GITON ? 12e4 : 1e4) && !STATE_PATCH && !STATE_BUSY) stateSave({[k]: {v: goalGet(k, 0), at}});
}
function renderGoals() {
  for (const k of GOALS) {
    const v = k === 'target' ? TARGET : TARGET_LONG, el = $('g-' + k); if (document.activeElement !== el || !/^\d+$/.test(el.value)) el.value = v;
    document.querySelectorAll(`#o-target [data-g="${k}"]`).forEach(b => b.disabled = +b.dataset.d < 0 ? v <= 0 : v >= GOALMAX);
  }
  const open = GOALS.some(k => goalAt(k) > goalAt(k, 'ok')), st = $('goal-st');
  const [c, x] = !open ? (GOALS.some(k => goalAt(k, 'ok')) ? ['ok', '✅ Tersimpan. Produksi ikut angka ini.'] : ['', ''])
    : GOALBAD ? ['bad', '⚠️ Belum tersimpan. Dicoba lagi otomatis.'] : ['', '⏳ Menyimpan…'];
  st.className = 'goalst ' + c; if (st.textContent !== tr(x)) st.textContent = tr(x);
}
$('o-target').onclick = e => { const b = e.target.closest('button[data-g]'); if (!b) return;
  document.activeElement?.blur?.(); goalSet(b.dataset.g, (b.dataset.g === 'target' ? TARGET : TARGET_LONG) + +b.dataset.d); };
for (const k of GOALS) {
  $('g-' + k).oninput = e => { if (/^\d+$/.test(e.target.value) && +e.target.value <= GOALMAX) goalSet(k, +e.target.value); };
  $('g-' + k).onchange = e => { if (/^\d+$/.test(e.target.value)) goalSet(k, +e.target.value); e.target.value = k === 'target' ? TARGET : TARGET_LONG; };
  $('g-' + k).onkeydown = e => { if (e.key === 'Enter') e.target.blur(); };
}
// A save can get lost on its way (the app is left right after the tap, no signal, GitHub refuses): what this phone/browser
// knows and the shared state does not is sent again. Taps younger than 2 minutes may still be under way; older than 3 days
// = the caption is not listed anywhere any more.
let RESENT = 0;
function stateResend(st, cp, hd) {
  const now = Date.now(), captions = {}; if (now - RESENT < 5 * 6e4) return;
  const add = (v, k, t) => { if (/^[A-Za-z0-9._-]{1,120}$/.test(v) && t > now - 3 * 864e5 && t < now - 12e4 && t > (st.captions?.[v]?.[k] || 0)) (captions[v] ||= {})[k] = t; };
  for (const [k, t] of Object.entries(cp)) if (k.endsWith('tiktok-cap')) add(k.slice(0, -10), 'copied', +t || 0);
  for (const [v, t] of Object.entries(hd)) add(v, 'hidden', +t || 0);
  if (Object.keys(captions).length) { RESENT = now; stateSave({captions}); }
}
async function stateLoad() { const [, st] = await branchFile('app-state', 'state.json'); stateApply(st); }
let STATE_PATCH = null, STATE_T = 0, STATE_BUSY = 0;
function stateSave(patch) {   // quick taps within 2 seconds go to GitHub as one run
  const m = STATE_PATCH || {};
  for (const [v, c] of Object.entries(patch.captions || {})) m.captions = {...(m.captions || {}), [v]: {...((m.captions || {})[v] || {}), ...c}};
  for (const k of GOALS) if (patch[k]) m[k] = patch[k];
  STATE_PATCH = m; clearTimeout(STATE_T); STATE_T = setTimeout(stateFlush, 2000);
}
async function stateFlush() {
  const p = STATE_PATCH; STATE_PATCH = null; clearTimeout(STATE_T); if (!p || !TOKEN) return;
  STATE_BUSY++; const goals = GOALS.filter(k => p[k]);
  const saved = db('/app/state', p).then(r => {
    STATE_BUSY--; if (goals.length) GOALBAD = !r;
    // the answer says what the database has now; a choice made while this was on its way stays
    for (const k of goals) if (r?.[k] && goalAt(k) <= p[k].at) goalKeep(k, r[k].v, r[k].at, true);
    if (goals.length) { renderGoals(); renderToday(); } return r; });
  if (!GITON) { if (!await saved && !LOCKED) { toast('Belum kesimpan buat HP/web lain, dicoba lagi', 5000); if (!STATE_PATCH) { STATE_PATCH = p; STATE_T = setTimeout(stateFlush, 30e3); } } return; }
  try { await dispatch('app-state.yml', {patch: JSON.stringify(p)}); }
  catch (e) { toast('Belum kesimpan buat HP/web lain: ' + e.message, 5000); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) stateFlush(); });   // app closed right after a tap

// ---- Upload > Pin comment & TikTok caption to paste by hand (no platform has an API for pinning) ----
function renderPins() {
  // A tap counts only when it came after TikTok got the video ("at"): one copied or removed while the drafts were still
  // full comes back once its draft is there (26 Dec 2026).
  const since = Object.fromEntries((LOG?.pins || []).map(x => [x.video, +new Date(x.at) || 0]));
  const fresh = (m, suf) => Object.fromEntries(Object.entries(m || {}).filter(([k, t]) => +t > (since[suf ? k.slice(0, -suf.length) : k] || 0)));
  const copied = fresh(store('pinCopied'), 'tiktok-cap');
  // 🗑️ owner (21 Dec 2026): a caption can be thrown away by hand, and a copied one goes by itself 30 minutes after
  // copying (time to paste it). Only hidden on this phone/browser; nothing in the repo is deleted.
  const hidden = fresh(store('pinHidden'), '');
  const gone = x => hidden[x.video] || (copied[x.video + 'tiktok-cap'] && Date.now() - (+copied[x.video + 'tiktok-cap'] || 0) > 30 * 6e4);
  // Owner (29 Dec 2026): only captions whose video is really in TikTok, and 5 at most, like TikTok's drafts. The others are
  // kept back: the next one shows once its video is there and one of these 5 is gone (removed, or 30 minutes after copying).
  const inTT = new Set((LOG?.posted || []).filter(e => e.platform === 'tiktok').map(e => e.video));
  const ready = (LOG?.pins || []).filter(x => x.tiktok_caption && inTT.has(x.video) && Date.now() - new Date(x.at) < 3 * 864e5 && !gone(x));
  const list = ready.slice(0, 5).reverse(), kept = ready.length - list.length;
  // owner (20 Dec 2026): pin comments are not used any more, only the TikTok caption of each new video
  const itemsOf = x => x.tiktok_caption ? [['tiktok-cap', 'tiktok', 'Caption', x.tiktok_caption]] : [];
  const left = list.reduce((n, x) => n + itemsOf(x).filter(([k]) => !copied[x.video + k]).length, 0);
  $('pinwrap').style.display = list.length ? '' : 'none'; $('n-pin').textContent = left;
  $('pins').innerHTML = list.length ? `<div class="rowl">${list.map((x, i) => `<div class="rw" style="display:block">
      <div class="pinhd"><div><div class="t">${esc(nice(x.video))}</div><div class="w">${esc(ago(x.at))}${copied[x.video + 'tiktok-cap'] ? ' · hilang sendiri 30 menit setelah disalin' : ''}</div></div>
      <button class="pindel" data-del="${i}" title="Hapus" aria-label="Hapus">🗑️</button></div>
      <div class="cp">${itemsOf(x).map(([k, p, label], j) => `<button class="${copied[x.video + k] ? 'done' : ''}" data-i="${i}" data-j="${j}">${LOGO(p, 24)}${copied[x.video + k] ? '✓ Udah disalin' : 'Salin caption TikTok'}</button>`).join('')}</div>
      <div class="pintx">${esc(x.tiktok_caption)}</div>
    </div>`).join('')}</div>${kept ? `<div class="mute small" style="margin-top:8px">📦 Masih ada ${kept} caption lagi, muncul setelah yang di atas dihapus.</div>` : ''}` : '';
  $('pins').querySelectorAll('button[data-i]').forEach(b => b.onclick = async () => {
    const x = list[+b.dataset.i], [k, , , t] = itemsOf(x)[+b.dataset.j];
    try { await navigator.clipboard.writeText(t); } catch {
      const ta = document.createElement('textarea'); ta.value = t; document.body.appendChild(ta); ta.select(); document.execCommand('copy'); ta.remove();
    }
    const now = Date.now(); store('pinCopied', {...(store('pinCopied') || {}), [x.video + k]: now});
    stateSave({captions: {[x.video]: {copied: now}}});
    toast('Disalin 👍 Tempel di caption TikTok, lalu posting.'); renderPins();
  });
  $('pins').querySelectorAll('button[data-del]').forEach(b => b.onclick = () => {
    const x = list[+b.dataset.del];
    const h = store('pinHidden') || {}; h[x.video] = Date.now();
    for (const k in h) if (Date.now() - h[k] > 7 * 864e5) delete h[k];   // older than the 3-day list: no need to keep
    store('pinHidden', h); stateSave({captions: {[x.video]: {hidden: h[x.video]}}}); toast('Caption dihapus 🗑️'); renderPins();
  });
}
setInterval(() => { if (document.visibilityState === 'visible') renderPins(); }, 6e4);   // copied captions leave by themselves

// ---- App notifications (Web Push): the phone subscribes, push-subscribe.yml stores it; workflows then notify here
// instead of Telegram (tools/push.py) ----
const pushOK = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window && location.protocol === 'https:';
const b64u = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - s.length % 4) % 4)), c => c.charCodeAt(0));
async function pushState() {   // 'on' | 'off' | 'blocked' | 'unsupported'
  if (!pushOK()) return 'unsupported';
  if (Notification.permission === 'denied') return 'blocked';
  try { const reg = await navigator.serviceWorker.getRegistration(); const sub = reg && await reg.pushManager.getSubscription();
        return sub && store('pushOn') === sub.endpoint ? 'on' : 'off'; } catch { return 'off'; }
}
async function renderPush() {
  const st = await pushState();
  const ios = /iPhone|iPad/.test(navigator.userAgent) && !matchMedia('(display-mode: standalone)').matches;
  const msg = {on: '✅ Nyala di HP ini. Laporan upload, komentar, dan angka naik masuk sebagai notifikasi, bukan Telegram.',
    off: 'Mati. Laporan masih lewat Telegram.',
    blocked: /Android/.test(navigator.userAgent)
      ? '🚫 Notifikasi diblokir buat app ini. Buka Pengaturan HP → Aplikasi → Pantau GP → Notifikasi → nyalakan, lalu buka app lagi. (Kalau dibuka lewat Chrome: ikon gembok/⋮ di alamat → Izin → Notifikasi → Izinkan.)'
      : '🚫 Notifikasi diblokir di pengaturan HP/browser buat app ini. Izinkan dulu, lalu buka app lagi.',
    unsupported: ios ? 'Di iPhone, notifikasi cuma bisa dari app yang dipasang: Share → Add to Home Screen, lalu buka dari ikonnya.'
      : 'Browser ini nggak bisa notifikasi. Buka app dari ikon di layar utama (Chrome).'}[st];
  $('pushset').innerHTML = `<div class="mainl">🔔 Notifikasi app</div><div style="margin-top:6px">${msg}</div>
    <div class="acts">${st === 'off' ? '<button class="act" id="pushon">🔔 Nyalakan notifikasi</button>' : ''}
      ${st === 'on' ? '<button class="act sec" id="pushtest">Kirim tes</button><button class="act bad" id="pushoff">Matikan</button>' : ''}</div>`;
  $('pushcard').innerHTML = st === 'off' ? `<div class="card ok-card"><div class="mainl">🔔 Biar nggak numpuk di Telegram</div>
    <div style="margin:6px 0 2px">Nyalakan notifikasi app: laporan upload, komentar yang dilewati bot, dan angka naik langsung muncul di HP.</div>
    <div class="acts"><button class="act" id="pushon2">Nyalakan notifikasi</button></div></div>` : '';
  for (const id of ['pushon', 'pushon2']) if ($(id)) $(id).onclick = pushOn;
  if ($('pushoff')) $('pushoff').onclick = pushOff;
  if ($('pushtest')) $('pushtest').onclick = async () => { try { await dispatch('push-subscribe.yml', {action: 'test'}); toast('Tes dikirim, muncul dalam ±30 detik'); } catch (e) { toast(e.message, 6000); } };
}
async function pushOn() {
  // Ask the phone for permission first, straight from the tap: on Android Chrome a permission request that comes after
  // the token dialogs (confirm/prompt) is often turned down automatically.
  const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
  if (perm !== 'granted') {
    toast(perm === 'denied' ? 'HP menolak izin notifikasi buat app ini. Lihat cara ngizinin di kartu Notifikasi (⚙️ Pengaturan).'
      : 'Izin notifikasi belum dikasih. Tekan lagi lalu pilih "Izinkan".', 7000);
    return renderPush();
  }
  if (!TOKEN && !askToken('Notifikasi')) return;
  try {
    toast('Nyiapin notifikasi… (pertama kali bisa ±1 menit)', 60000);
    let [, v] = await branchFile('push', 'vapid.json');
    if (!v?.publicKey) {   // first time: the workflow makes the key pair, then we wait for the public key
      await dispatch('push-subscribe.yml', {action: 'setup'});
      for (let i = 0; i < 24 && !v?.publicKey; i++) { await new Promise(ok => setTimeout(ok, 5000)); [, v] = await branchFile('push', 'vapid.json').catch(() => [null, null]); }
      if (!v?.publicKey) throw new Error('Kunci notifikasi belum siap, coba lagi sebentar lagi');
    }
    const reg = await navigator.serviceWorker.ready;
    let sub = await reg.pushManager.getSubscription();
    if (sub && store('pushKey') !== v.publicKey) { await sub.unsubscribe(); sub = null; }
    sub ||= await reg.pushManager.subscribe({userVisibleOnly: true, applicationServerKey: b64u(v.publicKey)});
    await dispatch('push-subscribe.yml', {action: 'subscribe', sub: JSON.stringify(sub)});
    store('pushOn', sub.endpoint); store('pushKey', v.publicKey);
    toast('Notifikasi nyala ✅ Notif tes bakal muncul sebentar lagi.', 6000);
  } catch (e) { toast('Gagal nyalain notifikasi: ' + e.message, 8000); }
  renderPush();
}
async function pushOff() {
  if (!confirm('Matikan notifikasi di HP ini? Laporan balik lewat Telegram.')) return;
  if (!TOKEN && !askToken('Notifikasi')) return;
  try {
    const reg = await navigator.serviceWorker.ready, sub = await reg.pushManager.getSubscription();
    if (sub) { await dispatch('push-subscribe.yml', {action: 'unsubscribe', sub: sub.endpoint}); await sub.unsubscribe(); }
    store('pushOn', null); toast('Notifikasi dimatikan');
  } catch (e) { toast(e.message, 6000); }
  renderPush();
}

// ---- Upload > Perlu diulang: a video still on the queue, minus the platforms it already reached ----
let FAILV = new Set();   // videos loadQueue already shows as failed (with the run's log): not shown twice
function renderQueue() {
  const items = (QUEUE || []).filter(q => q.missing.length), run = RUNNING.length;
  const html = items.filter(q => !FAILV.has(q.video)).map(q => `<div class="actc">
      <div class="t">${esc(nice(q.video))}</div><div class="w">Belum ke semua platform</div>
      <div class="tiles">${UPL.filter(k => q.done.includes(k) || q.missing.includes(k)).map(k => tile(k, q.missing.includes(k) ? 'bad' : 'ok')).join('')}</div>
      ${q.missing.map(p => `<button class="bigb" data-v="${esc(q.video)}" data-p="${p}" ${run ? 'disabled' : ''}>🔁 Ulangi ${PL[p]?.label || p} aja</button>`).join('')}
      ${q.missing.length > 1 ? `<button class="bigb sec" data-v="${esc(q.video)}" data-p="${q.missing.join(',')}" ${run ? 'disabled' : ''}>Ulangi semua</button>` : ''}
      ${run ? '<div class="warnl">⏳ Upload lagi jalan. Tombol nyala lagi kalau udah selesai.</div>' : ''}</div>`).join('');
  $('queue').innerHTML = html; updAct();
  $('needfix').innerHTML = items.length ? `<a class="card alert" href="#upload" style="display:block;text-decoration:none">
      <div class="mainl">⚠️ ${items.length} video gagal ke sebagian platform</div><b>Buka tab Upload buat ulangi →</b></a>` : '';
  $('queue').querySelectorAll('button[data-p]').forEach(b => b.onclick = async () => {
    const plats = b.dataset.p.split(',').map(p => PL[p]?.label || p).join(' + ');
    if (!confirm(`Ulangi upload "${b.dataset.v}" ke ${plats}?`)) return;
    if (!TOKEN && !askToken('Tombol ulangi')) return;
    try {
      await retryPost(b.dataset.v, b.dataset.p); RUNNING = [{status: 'queued'}]; renderQueue(); loadQueue(true);
      toast('Upload diulang ✅ Hasilnya muncul di sini, biasanya ±1 menit.', 6000);
    } catch (e) { toast(e.message, 6000); }
  });
}

// ---- Ide ----
// ✅ ↩️ 🗑 show at once and are written straight to the database (owner, 26 Dec 2026: the hourglass took too long). Only when
// the database does not answer does a workflow do it (15-40 s a tap, one after another). Until the list from the server
// agrees, the taps on this phone are laid over it; not there after 10 minutes = not saved, with a message.
async function ideaSend(body) {   // true: it is in the database now; false: handed to the workflow
  const r = await working(() => db('/app/ideas', body));
  if (!r?.ideas) { await dispatch('idea.yml', body); return false; }
  IDEAS = r.ideas; IDEASHA = JSON.stringify(r.ideas); DBMEMO = null; return true;
}
async function ideaAdd(text) {
  const now = await ideaSend({action: 'add', text});
  if (!now) { store('ideaPending', [...(store('ideaPending') || []), {text, t: Date.now()}]); pollIdeas(); }
  renderIdeas(); return now;
}
const ideaIs = (i, a) => a === 'delete' ? !i : !!i && !!i.done === (a === 'done');
function ideasView() {
  if (!IDEAS) return [];
  const all = store('ideaDo') || {}, keep = {}; let lost = 0;
  for (const [id, d] of Object.entries(all)) {
    const age = Date.now() - d.t, ok = ideaIs(IDEAS.find(i => i.id === id), d.a);
    if (age < 3 * 6e4 || (!ok && age < 10 * 6e4)) keep[id] = d; else if (!ok) lost++;
  }
  if (Object.keys(keep).length !== Object.keys(all).length) store('ideaDo', keep);
  if (lost) toast('Perubahan ide belum kesimpan, coba lagi', 6000);
  return IDEAS.filter(i => keep[i.id]?.a !== 'delete').map(i => keep[i.id] ? {...i, done: keep[i.id].a === 'done'} : i);
}
function renderIdeas() {
  const pend = (store('ideaPending') || []).filter(p => Date.now() - p.t < 10 * 6e4 && !(IDEAS || []).some(i => i.text === p.text));
  store('ideaPending', pend);
  const all = ideasView(), open = all.filter(i => !i.done).reverse(), done = all.filter(i => i.done).reverse();
  const row = i => `<div class="card idea ${i.done ? 'done' : ''}"><div class="tx">${esc(i.text)}<div class="mute small">${i.src === 'komentar' ? '💬 dari komentar · ' : ''}${esc(tgl(i.at))}</div>
      ${(i.from || []).map(f => `<a class="mute small" style="display:block;margin-top:4px" ${ext(f.url)}>“${esc(f.text)}” — ${esc(f.author || '')}</a>`).join('')}
      ${i.done ? '' : aiPlan(i.id)}</div>
      <div style="display:flex;flex-direction:column;gap:6px">
        ${i.done ? '' : `<button class="act sec" data-ai="${esc(i.id)}" aria-label="Kembangin pakai AI" title="Kembangin pakai AI" ${aiWaitOf('idea').some(([, w]) => w.ref === i.id) ? 'disabled' : ''}>✨</button>`}
        <button class="act sec" data-a="${i.done ? 'undo' : 'done'}" data-id="${esc(i.id)}" aria-label="${i.done ? 'Balikin' : 'Udah dibikin'}">${i.done ? '↩️' : '✅'}</button>
        <button class="act bad" data-a="delete" data-id="${esc(i.id)}" aria-label="Hapus">🗑</button></div></div>`;
  $('ideas').innerHTML = (IDEAS === null && !pend.length ? '<div class="empty">Memuat…</div>' : '')
    + pend.map(p => `<div class="card idea"><div class="tx">${esc(p.text)}<div class="mute small">⏳ lagi disimpan…</div></div></div>`).join('')
    + open.map(row).join('')
    + (IDEAS && !open.length && !pend.length ? '<div class="empty">Belum ada ide. Ketik di atas, nanti muncul di sini.</div>' : '')
    + (done.length ? `<details><summary>Udah dibikin (${done.length})</summary>${done.map(row).join('')}</details>` : '');
  $('ideas').querySelectorAll('button[data-ai]').forEach(b => b.onclick = () => {
    const i = (IDEAS || []).find(x => x.id === b.dataset.ai); if (!i) return;
    aiRun('idea', {text: i.text.slice(0, 600), ref: i.id}).catch(e => toast(e.message, 6000));
  });
  $('ideas').querySelectorAll('button[data-a]').forEach(b => b.onclick = async () => {
    if (b.dataset.a === 'delete' && !confirm('Hapus ide ini?')) return;
    if (!TOKEN && !askToken('Kotak ide')) return;
    const {a, id} = b.dataset, t = Date.now();
    store('ideaDo', {...(store('ideaDo') || {}), [id]: {a, t}}); renderIdeas();
    try { if (await ideaSend({action: a, id})) renderIdeas(); }
    catch (e) { const d = store('ideaDo') || {}; if (d[id]?.t === t) { delete d[id]; store('ideaDo', d); } renderIdeas(); toast(e.message, 6000); }
  });
}
function pollIdeas() {   // a new idea: the workflow takes ~15-25 s; look again a few times, until every new one is in the list
  [20, 35, 55, 90].forEach(s => setTimeout(async () => {
    if (!(store('ideaPending') || []).length) return;
    try { const [sha, list] = await ideasNow(); if (sha !== IDEASHA) { IDEASHA = sha; IDEAS = list; renderIdeas(); } } catch {}
  }, s * 1000));
}
$('ideasave').onclick = async () => {
  const text = $('ideatx').value.replace(/\s+/g, ' ').trim();
  if (!text) { toast('Ketik idenya dulu ya'); return; }
  if (!TOKEN && !askToken('Kotak ide')) return;
  $('ideasave').disabled = true;
  try {
    const now = await ideaAdd(text);
    $('ideatx').value = ''; toast('Ide disimpan 👍' + (now ? '' : ' (muncul permanen dalam ±30 detik)'));
  } catch (e) { toast(e.message, 6000); }
  $('ideasave').disabled = false;
};

// ---- Komentar: what the auto-reply bot answered (or skipped), with a button to delete a reply that misses ----
function renderComments() {
  const hist = [...(LOG?.replied?.history || [])].reverse(), gone = store('cmDeleting') || {}, sending = store('cmSending') || {};
  if (!LOG) { $('cms').innerHTML = '<div class="empty">Memuat…</div>'; return; }
  const err = ['youtube', 'instagram', 'facebook'].map(k => LOG.replied?.[k + '_error'] ? `<div class="msg err">⚠️ ${PL[k].label}: ${esc(LOG.replied[k + '_error'])}</div>` : '').join('');
  if (!hist.length) {
    $('cms').innerHTML = err + `<div class="empty">Belum ada catatan komentar.<br>Mulai dari run auto-balas berikutnya (tiap jam),
      komentar yang dibalas bot muncul di sini.<br><br>Total dibalas sejauh ini: YouTube ${(LOG.replied?.youtube || []).length}, Instagram ${(LOG.replied?.instagram || []).length}, Facebook ${(LOG.replied?.facebook || []).length}</div>`;
    return;
  }
  // On top only what may need the owner: comments the bot skipped in the last 3 days. Everything answered (and older skips)
  // waits folded in the archive, one line each (owner, 23 Dec 2026: the answered ones cluttered the screen).
  const box = $('cms'), wasOpen = new Set([...box.querySelectorAll('details[open]')].map(d => d.dataset.k)), typed = {};
  box.querySelectorAll('textarea.mrep').forEach(t => { if (t.value) typed[t.dataset.cid] = t.value; });
  const card = h => {
    const key = h.p + ':' + h.rid, del = h.deleted, wait = !del && gone[key] && Date.now() - gone[key] < 5 * 6e4;
    return `<div class="card cm">
      <div class="plat" style="margin-bottom:6px"><span class="badge" style="background:${PL[h.p]?.color || '#888'};width:36px;height:36px;font-size:.8rem">${PL[h.p]?.short || '?'}</span>
        <div style="min-width:0"><div class="who">${esc(h.author)}</div><div class="mute small">${esc(ago(h.at))}${h.title ? ' · ' + esc(h.title.slice(0, 60)) : ''}</div></div></div>
      <div class="q">${esc(h.text)}</div>
      ${h.reply ? `<div class="re ${del ? 'del' : ''}">${h.manual ? '✍️' : '🤖'} ${esc(h.reply)}</div>` : `<div class="warnl">⏭️ Dilewati bot: ${esc(h.why || '-')}</div>`}
      ${!h.reply && h.cid ? (sending[h.p + ':' + h.cid] && Date.now() - sending[h.p + ':' + h.cid] < 5 * 6e4 ? '<div class="mute small" style="margin-top:8px">⏳ Balasan lu lagi dikirim… (±30 detik)</div>'
        : `<textarea class="mrep" maxlength="300" placeholder="Tulis balasan lu sendiri…" data-p="${esc(h.p)}" data-cid="${esc(h.cid)}" style="margin-top:10px;min-height:70px"></textarea>
        <div class="acts"><button class="act" data-send="${esc(h.p)}|${esc(h.cid)}">✍️ Kirim balasan</button></div>`) : ''}
      <div class="acts">${h.url ? `<a class="act sec" ${ext(h.url)}>Buka ↗</a>` : ''}
        ${h.reply && h.rid ? (del ? '<span class="mute small" style="align-self:center">🗑 Balasan udah dihapus</span>'
          : wait ? '<span class="mute small" style="align-self:center">⏳ Lagi dihapus…</span>'
          : `<button class="act bad" data-p="${esc(h.p)}" data-rid="${esc(h.rid)}">🗑 Hapus balasan di ${esc(PL[h.p]?.label || h.p)}</button>`) : ''}</div></div>`;
  };
  const need = hist.filter(h => !h.reply && Date.now() - new Date(h.at) < 3 * 864e5), rest = hist.filter(h => !need.includes(h));
  const kOf = h => h.p + ':' + (h.cid || h.rid || h.at), fold = h => `<details class="cmf" data-k="${esc(kOf(h))}" ${wasOpen.has(kOf(h)) ? 'open' : ''}><summary><span class="cml">${h.reply ? h.deleted ? '🗑' : '✅' : '⏭️'} <b class="who">${esc(h.author)}</b> <span class="q">${esc(h.text)}</span></span></summary>${card(h)}</details>`;
  box.innerHTML = err + (need.length ? need.map(card).join('') : '<div class="calm">✨ Aman, nggak ada komentar yang perlu lu jawab.</div>')
    + (rest.length ? `<details class="card cmarch" data-k="arch" ${wasOpen.has('arch') ? 'open' : ''}><summary>📁 Arsip komentar (${rest.length})</summary>${rest.map(fold).join('')}</details>` : '');
  box.querySelectorAll('textarea.mrep').forEach(t => { if (typed[t.dataset.cid]) t.value = typed[t.dataset.cid]; });   // a redraw keeps a half-written reply
  $('cms').querySelectorAll('button[data-send]').forEach(b => b.onclick = async () => {
    const [p, cid] = b.dataset.send.split('|'), ta = b.closest('.cm').querySelector('textarea.mrep'), text = ta.value.trim();
    if (!text) return toast('Tulis balasannya dulu ya');
    if (/https?:\/\/|www\./i.test(text)) return toast('Link nggak bisa dikirim lewat sini');
    if (!TOKEN && !askToken('Balas komentar')) return;
    try {
      await dispatch('comment-manual.yml', {platform: p, comment_id: cid, text});
      store('cmSending', {...(store('cmSending') || {}), [p + ':' + cid]: Date.now()}); toast('Balasan dikirim ✍️ muncul di sini sebentar lagi'); renderComments(); setTimeout(() => loadExtras(true), 40e3); setTimeout(() => loadExtras(true), 80e3);
    } catch (e) { toast(e.message, 6000); }
  });
  $('cms').querySelectorAll('button[data-rid]').forEach(b => b.onclick = async () => {
    if (!confirm('Hapus balasan bot ini dari ' + (PL[b.dataset.p]?.label || b.dataset.p) + '?')) return;
    if (!TOKEN && !askToken('Hapus balasan')) return;
    try {
      await dispatch('comment-delete.yml', {platform: b.dataset.p, reply_id: b.dataset.rid});
      store('cmDeleting', {...(store('cmDeleting') || {}), [b.dataset.p + ':' + b.dataset.rid]: Date.now()}); renderComments();
      toast('Balasan lagi dihapus… (±30 detik)'); setTimeout(() => loadExtras(true), 40e3);
    } catch (e) { toast(e.message, 6000); }
  });
}

// ---- Status ----
async function renderRuns() {
  let all = null;
  try { all = (await (await gh('/actions/runs?per_page=40&exclude_pull_requests=true')).json()).workflow_runs; } catch {}
  $('runs').innerHTML = WORKFLOWS.map(([f, name]) => {
    const r = all?.find(x => (x.path || '').endsWith('/' + f));
    if (!all) return `<div class="wf"><div class="nm">${name}</div><div class="mute">tidak terbaca</div></div>`;
    if (!r) return `<div class="wf"><div class="nm">${name}</div><div class="mute">belum pernah jalan</div></div>`;
    const st = r.status !== 'completed' ? ['run', '⏳ jalan'] : r.conclusion === 'success' ? ['ok', '✅ sukses'] : r.conclusion === 'skipped' ? ['', '⏭️ dilewati'] : ['bad', '❌ gagal'];
    return `<a class="wf" ${ext(r.html_url)}><div><div class="nm">${name}</div><div class="ago">${esc(ago(r.updated_at))}</div></div><div class="st ${st[0]}">${st[1]}</div></a>`;
  }).join('');
}


// ---- Upload queue: videos waiting on post-queue, their time (post_at), post now, and the result of each upload ----
const QPL = {youtube:'YouTube', tiktok:'TikTok', instagram:'Instagram', facebook:'Facebook'};
const b64 = t => btoa(unescape(encodeURIComponent(t)));
// The time boxes show and read the phone's own time, like every other time in the app.
const toLocalInput = iso => { const t = new Date(iso || Date.now() + 36e5); return new Date(+t - t.getTimezoneOffset() * 6e4).toISOString().slice(0, 16); };
const fromInput = v => new Date(v.slice(0, 16) + ':00');
let QBUSY = false, QAGAIN = false, QLOADED = 0, QEDIT = 0, QITEMS = [], QTAKEN = [];   // QEDIT: owner is picking a time, don't redraw
// 🔥 Busy hours (WIB): the best upload hours from this channel's own YouTube views (at least 2 videos in that hour),
// filled up with the usual busy hours of Indonesian viewers (morning commute, lunch, after school/work, evening).
const PEAK_DEF = [6, 7, 12, 16, 17, 19, 20, 21];
const PEAK_MORE = [18, 13, 22, 8, 15, 11, 9, 14, 10];   // next-busiest, used to reach the daily target
function peakHours() {
  const by = {};
  for (const r of (DATA?.platforms?.youtube?.recent || [])) {
    if (r.views == null || !r.at || Date.now() - new Date(r.at) < 2 * 864e5) continue;
    const h = hourWib(r.at);
    if (h >= 6 && h <= 22) (by[h] ||= []).push(r.views);
  }
  const top = Object.entries(by).filter(([, v]) => v.length >= 2)
    .map(([h, v]) => [+h, v.reduce((a, b) => a + b, 0) / v.length]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(x => x[0]);
  // at least as many hours as the daily target (owner 21 Dec 2026: 8 busy hours were fewer than 10 videos/day), filled from the next-busiest hours
  const hrs = [...new Set([...top, ...PEAK_DEF, ...PEAK_MORE])].slice(0, Math.max(10, Math.min(17, TARGET + TARGET_LONG)));
  return {hours: hrs.sort((a, b) => a - b), data: top.length > 0};
}
// the first time at WIB hour h, from 10 minutes from now, at least 60 minutes away from every time in taken (ms)
function peakAt(h, taken) {
  const n = new Date(Date.now() + 7 * 36e5), from = Date.now() + 10 * 6e4;
  for (let day = 0; day < 14; day++) {
    const t = Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate() + day, h - 7, 0);
    if (t >= from && taken.every(x => Math.abs(x - t) >= 60 * 6e4)) return t;
  }
  return null;
}
const peakChips = taken => peakHours().hours.map(h => peakAt(h, taken)).filter(Boolean).sort((a, b) => a - b).slice(0, 4)
  .map(t => { const iso = new Date(t).toISOString(); return `<button class="chip" data-a="pick" data-t="${iso}">🔥 ${when(iso).replace(/^Hari ini /, '')}</button>`; }).join('');
function renderTokBox() {
  $('tokbox').innerHTML = TOKEN ? '' : `<div class="card tokin"><div class="mainl">Biar bisa atur jadwal dan upload dari sini, simpan token GitHub di HP ini
    (fine-grained, repo <b>uploader-shorts</b>, izin <b>Contents</b> + <b>Actions</b>: Read and write). Token cuma disimpan di HP ini.</div>
    <input type="password" id="tokin" placeholder="github_pat_..." autocomplete="off"><div class="acts"><button class="pri" id="toksave">Simpan token</button></div></div>`;
  if (!TOKEN) $('toksave').onclick = () => lockNow();
}
async function putPost(video, edit, msg) {
  const path = `/contents/queue/${encodeURIComponent(video)}.post.json`;
  const cur = await gh(path + '?ref=post-queue');
  if (!cur.ok) throw new Error('video sudah tidak di antrean (HTTP ' + cur.status + ')');
  const f = await cur.json(), d = JSON.parse(decodeURIComponent(escape(atob(f.content.replace(/\n/g, '')))));
  edit(d);
  const r = await gh(path, {method: 'PUT', body: JSON.stringify({message: msg, content: b64(JSON.stringify(d, null, 1)), sha: f.sha, branch: 'post-queue'})});
  if (!r.ok) throw Object.assign(new Error('GitHub menolak (HTTP ' + r.status + '): cek izin token Contents: Read and write'), {code: r.status});
}
// Change queued videos: straight on the post-queue branch when the token may write files (Contents), else through the
// queue-edit.yml workflow, which needs only the Actions permission (owner's token had no Contents, 21 Dec 2026).
// edits: [{video, post_at: ISO | null}] or [{video, start: true}]. Returns 'wf' when it only went through the workflow.
// A new time goes to the database first, where the scheduler sees it at once; "edited" tells which copy is newer.
let QVIA_WF = localStorage.getItem('gp_qwf') === '1';
const queueEdit = list => working(async () => {
  const edited = nowIso(), edits = list.map(e => ({...e, edited})), start = edits.some(e => e.start);
  const res = start ? null : await db('/app/queue', {edits}), saved = res?.changed.length === edits.length;
  DBMEMO = null;
  if (!GITON) {   // the database only: it says itself when an upload has begun already
    const ok = (start ? await db('/app/queue', {edits}) : res)?.changed;
    if (!ok) throw new Error(DBERR);
    if (ok.length < edits.length) throw new Error('video ini sudah mulai diupload');
    if (start) for (const e of edits) await runPost(e.video);
    DBMEMO = null; return 'db';
  }
  let how; try { how = await queueEditGit(edits); } catch (e) { if (!saved) throw e; how = 'db'; }
  if (start) await db('/app/queue', {edits});
  DBMEMO = null; return saved ? 'db' : how;
});
async function queueEditGit(edits) {
  if (!QVIA_WF) try {
    for (const e of edits) {
      await putPost(e.video, d => { if (d.started) throw new Error('video ini sudah mulai diupload');
        if (e.start) d.started = new Date().toISOString().replace(/\.\d+Z$/, 'Z'); else if (e.post_at) d.post_at = e.post_at; else delete d.post_at; d.edited = e.edited; },
        (e.start ? 'Start ' : 'Jadwal ') + e.video);
      if (e.start) await runPost(e.video);
    }
    return 'direct';
  } catch (err) { if (err.code !== 403 && err.code !== 404) throw err; QVIA_WF = true; localStorage.setItem('gp_qwf', '1'); }
  await dispatch('queue-edit.yml', {edits: JSON.stringify(edits)});
  return 'wf';
}
// R2 deletes a waiting video 30 days after it was sent (cloud/r2-lifecycle.json): days left, or null (old video in Git).
const r2Left = d => d.r2?.at ? Math.floor((+new Date(d.r2.at) + 30 * 864e5 - Date.now()) / 864e5) : null;
function r2Warn(d) {
  const n = r2Left(d); if (n === null) return '';
  const late = d.post_at && new Date(d.post_at) > +new Date(d.r2.at) + 29.5 * 864e5;
  if (n > 7 && !late) return '';
  return `<div class="card msg err" style="margin:0 0 10px;padding:10px 12px">⚠️ ${n < 0 ? 'File videonya udah terhapus otomatis (lewat 30 hari).'
    : late ? 'Jadwalnya lewat dari batas simpan 30 hari. Pilih jam yang lebih cepat.' : `File video kehapus otomatis ${n < 1 ? 'hari ini' : n + ' hari lagi'}. Upload sebelum itu.`}</div>`;
}
const viaWf = how => how === 'wf' ? ' · berubah ±1 menit lagi' : '';
async function runPost(video, platforms = 'all') {
  const r = await gh('/actions/workflows/post-all.yml/dispatches', {method: 'POST', body: JSON.stringify({ref: 'main', inputs: {video, platforms}})});
  if (r.status !== 204) throw new Error('GitHub menolak (HTTP ' + r.status + '): cek izin token Actions: Read and write');
}
async function jobsOf(run) {
  try { const j = await (await gh(`/actions/runs/${run.id}/jobs`)).json();
    const out = {}; for (const x of j.jobs || []) { const k = Object.keys(QPL).find(p => x.name.toLowerCase().startsWith(p)); if (k) out[k] = x; } return out;
  } catch { return {}; }
}
const jobChip = (k, x) => !x ? '' : `<span>${x.status !== 'completed' ? '⏳' : x.conclusion === 'success' ? '✅' : x.conclusion === 'skipped' ? '⏭️' : '❌'} ${QPL[k]}</span>`;
const failedOf = jobs => Object.keys(QPL).filter(k => jobs[k] && jobs[k].status === 'completed' && !['success', 'skipped'].includes(jobs[k].conclusion));
// 🔁 A retry the owner pressed (26 Dec 2026: "loading-nya kelamaan"): the run takes about a minute on GitHub, but its result was
// only looked up once a minute and never said out loud. Its card now stays where it is, shows the step it is at (looked up
// every 4 seconds) and says how it ended the moment that is known. RETRY: video -> step; TRIED: video -> when it last failed.
const RETRY = {}, TRIED = {};
const retryStep = (v, t) => { RETRY[v] = t; const el = [...$('actq').querySelectorAll('[data-rt]')].find(x => x.dataset.rt === v); if (el) el.textContent = t; };
async function retryPost(v, plats) {
  const from = Date.now(), ks = plats.split(','), names = ks.map(k => QPL[k] || k).join(' + ');
  RETRY[v] = '⏳ Ngirim perintah…';
  try { await runPost(v, plats); } catch (e) { delete RETRY[v]; throw e; }
  retryStep(v, '⏳ Nyiapin mesin upload… biasanya ±1 menit');
  watchRetry(v, ks, names, from);
}
async function watchRetry(v, ks, names, from) {
  let ok = null, told = false; const tell = () => { if (!told) { told = true; toast(ok ? `✅ ${nice(v)}: berhasil ke ${names}` + (ks.includes('tiktok') ? '. Cek inbox TikTok' : '')
    : `${nice(v)}: ${names} belum berhasil, cek kartunya`, 8000); } };
  while (!LOCKED && Date.now() - from < 12 * 6e4) {
    await new Promise(f => setTimeout(f, 4000));
    try {
      const runs = (await (await gh('/actions/workflows/post-all.yml/runs?per_page=12')).json()).workflow_runs || [];
      const run = runs.find(x => x.display_title === 'Upload ' + v && +new Date(x.created_at) > from - 15e3); if (!run) continue;   // the phone's clock may be a little ahead
      const jobs = await jobsOf(run), mine = ks.map(k => jobs[k]).filter(Boolean), ended = mine.length === ks.length && mine.every(x => x.status === 'completed');
      if (ended) { ok = mine.every(x => ['success', 'skipped'].includes(x.conclusion)); if (ok) tell(); }
      if (run.status === 'completed') { if (ok === null) ok = run.conclusion === 'success'; break; }
      retryStep(v, ended ? (ok ? '✅ Berhasil, lagi dicatat…' : '⚠️ Belum berhasil, lagi nyatet alasannya…') : mine.some(x => x.status === 'in_progress') ? `📤 Lagi ngirim ke ${names}…` : '⏳ Nyiapin mesin upload…');
    } catch {}
  }
  if (LOCKED) { delete RETRY[v]; return; }
  retryStep(v, ok ? '✅ Berhasil' : '⚠️ Belum berhasil'); delete RETRY[v];
  if (ok === false) TRIED[v] = Date.now(); else delete TRIED[v];
  if (ok !== null) tell(); DBMEMO = null; if (Date.now() - QEDIT > 5 * 6e4) await loadQueue(true); loadExtras(true);
}
// 📥 TikTok's drafts are full (5 unposted ones in 24 hours): one card for every video that waits, in the order in which they
// get a place. gp_db.py waiting (tt_rank) has the same order: ⬆️ tapped by the owner, then videos with a last day
// ("best_before"), then the oldest; a video whose day is over comes last. One video tries every 30 minutes, not all of them.
const wibDay = () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10);
const ttRank = d => { const b = d.best_before; return d.tiktok_first ? '0' + d.tiktok_first : b && b >= wibDay() ? '1' + b : b ? '3' + b : '2' + (d.tiktok_wait.since || ''); };
function ttCard(list) {
  if (!list.length) return '';
  list.sort((a, b) => { const x = ttRank(a.d) + a.v, y = ttRank(b.d) + b.v; return x < y ? -1 : x > y ? 1 : 0; });
  const next = list.map(x => x.d.tiktok_wait.next || '').sort().pop();
  // TikTok counts 5 drafts in 24 hours: the 5th newest one that arrived is a day old = a place at the latest
  const got = (LOG?.posted || []).filter(x => x.platform === 'tiktok').map(x => +new Date(x.at)).sort((a, b) => b - a)[4], free = got && got + 864e5 > Date.now() ? new Date(got + 864e5).toISOString() : null;
  return `<div class="actc" data-v="${esc(list[0].v)}"><div class="t">${tr(`📥 Draf TikTok penuh: ${list.length} video nunggu`)}</div>
    <div class="small" style="margin:8px 0">Posting atau hapus draf di inbox TikTok, nanti masuk satu-satu dari yang paling atas.${next && new Date(next) > Date.now() ? ` Dicoba lagi sendiri ±${esc(hm(next))}.` : ''}${free ? ` Kalau didiemin, tempat kosong paling lambat ±${esc(when(free))}.` : ''}</div>
    ${TOKEN ? '<button class="bigb" data-a="retry" data-now="1" data-p="tiktok">🔁 Udah diposting, coba sekarang</button>' : ''}
    ${list.map(({v, d, title}, i) => `<div class="ttw" data-v="${esc(v)}"><div class="t">${i + 1}. ${esc(title)}</div>
      <div class="w">Nunggu dari ${esc(when(d.tiktok_wait.since))}${d.best_before ? (d.best_before >= wibDay() ? ` · 📅 enaknya tayang sampai ${esc(dayTx(d.best_before))}` : ' · ⌛ momennya udah lewat') : ''}${TRIED[v] ? ` · ❌ barusan dicoba ${esc(hm(new Date(TRIED[v]).toISOString()))}, masih penuh` : ''}</div>
      ${TOKEN ? `<div class="chips2">${i ? '<button data-a="ttfirst">⬆️ Duluin</button>' : '<button class="on" disabled>⬆️ Paling dulu</button>'}<button data-a="ttskip">⏭️ Lewati TikTok</button></div>` : ''}</div>`).join('')}</div>`;
}
// Facebook's spam limit on the Page: gp_db.py waiting sends these again one at a time, with hours in between
function fbCard(list) {
  if (!list.length) return '';
  const next = list.map(x => x.d.facebook_wait.next || '').sort().pop();
  return `<div class="actc"><div class="t">${tr(`⏳ Facebook lagi dibatasi: ${list.length} video nunggu`)}</div>
    <div class="small" style="margin:8px 0">Kebanyakan posting dalam sehari. Diulang sendiri satu-satu dengan jeda${next && new Date(next) > Date.now() ? `, paling cepat ±${esc(when(next))}` : ''}. Lu nggak perlu ngapa-ngapain.</div>
    ${list.map(({v, title}) => `<div class="ttw" data-v="${esc(v)}"><div class="t">${esc(title)}</div>${TOKEN ? '<div class="chips2"><button data-a="retry" data-p="facebook">🔁 Coba Facebook sekarang</button></div>' : ''}</div>`).join('')}</div>`;
}
async function ttDo(v, action) {   // straight into the database, like a new time
  const r = await working(() => db('/app/tiktok', {video: v, action})); DBMEMO = null;
  if (!r) throw new Error(DBERR); if (!r.ok) throw new Error(r.why || 'belum berhasil, coba lagi');
}
async function loadQueue(force) {
  if (LOCKED) return;
  if (QBUSY) { QAGAIN ||= !!force; return; }   // asked again while it was looking: once more right after
  if (!force && Date.now() - QLOADED < 50e3) return;
  if (!force && Date.now() - QEDIT < 5 * 6e4) return;   // the owner is picking a time: a redraw would wipe it
  QBUSY = true; QLOADED = Date.now(); renderTokBox();
  try {
    const runsR = await gh('/actions/workflows/post-all.yml/runs?per_page=12');
    if (runsR.status === 403) throw new Error('batas cek GitHub habis, simpan token biar lebih longgar');
    const runs = (await runsR.json()).workflow_runs || [];
    const vidOf = r => (r.display_title || '').replace(/^Upload /, '');
    // queue
    const items = await queueItems();
    items.sort((a, b) => (a.d.post_at || '9').localeCompare(b.d.post_at || '9'));
    const qh = [], ah = [], fv = new Set(), full = [], fbw = []; QITEMS = []; QTAKEN = [];
    for (const {v, d} of items) {
      const run = runs.find(r => vidOf(r) === v);
      let jobs = {}, failed = [], badge = d.post_at ? '⏰ ' + when(d.post_at) : '🕓 Belum dijadwal', going = false;
      if (d.started && run && new Date(run.created_at) >= new Date(d.started) - 12e4) {
        jobs = await jobsOf(run); failed = failedOf(jobs);
        if (run.status === 'completed' && d.failed?.length) failed = d.failed.filter(k => QPL[k] && !(k === 'facebook' && d.facebook_wait));   // with what an earlier run left open
        if (run.status !== 'completed') { badge = '⏳ Lagi diupload…'; going = true; }
        else if (!failed.length) { badge = '✅ Selesai'; going = true; }
      } else if (d.started && d.failed?.length && !d.tiktok_wait && !d.facebook_wait) continue;   // over, its run is no longer among the newest 12: renderQueue shows it under Perlu aksi
      else if (d.started) { badge = '⏳ Mulai diupload ' + hm(d.started); going = true; }
      else if (d.post_at && new Date(d.post_at) <= Date.now()) badge = '⏰ Waktunya tiba · nunggu giliran';
      const title = (d.youtube?.title || d.tiktok?.caption || nice(v)).replace(/\s*#shorts\b/i, '');
      const jst = k => !jobs[k] ? 'wait' : jobs[k].status !== 'completed' ? 'run' : ['success', 'skipped'].includes(jobs[k].conclusion) ? 'ok' : 'bad';
      if (RETRY[v]) { fv.add(v);
        ah.push(`<div class="actc" data-v="${esc(v)}"><div class="t">${esc(title)}</div><div class="w" data-rt="${esc(v)}">${esc(RETRY[v])}</div></div>`); continue; }
      const idle = !(run && run.status !== 'completed');
      if (d.facebook_wait && idle) { fbw.push({v, d, title}); if (!(d.failed || []).some(k => k !== 'facebook' && QPL[k])) { fv.add(v); continue; } }
      const rest = (d.failed || []).filter(k => k !== 'tiktok' && QPL[k] && !(k === 'facebook' && d.facebook_wait));
      if (d.tiktok_wait && idle && d.tiktok_wait.why !== 'busy' && !rest.length) { full.push({v, d, title}); fv.add(v); continue; }   // one card for all of them, below
      if (d.tiktok_wait && idle) {   // the drafts in TikTok are full: tried again by itself
        const busy = d.tiktok_wait.why === 'busy'; fv.add(v);
        ah.push(`<div class="actc" data-v="${esc(v)}"><div class="t">${esc(title)}</div><div class="w">${busy ? '⏳ TikTok nunggu: server TikTok lagi gangguan' : '📥 TikTok nunggu: draf lu udah penuh (maks 5)'}</div>
          ${TRIED[v] ? `<div class="small" style="margin-top:6px">❌ Barusan dicoba ${esc(hm(new Date(TRIED[v]).toISOString()))}: ${busy ? 'server TikTok masih gangguan' : 'kata TikTok drafnya masih penuh'}</div>` : ''}
          <div class="small" style="margin:8px 0">${busy ? 'Videonya belum dikirim ke TikTok.' : 'Posting atau hapus draf di inbox TikTok.'} Dicoba lagi sendiri ±${esc(hm(d.tiktok_wait.next))}, lalu tiap 30 menit.${rest.length ? '' : ' Platform lain udah beres.'}</div>
          ${TOKEN ? '<button class="bigb" data-a="retry" data-now="1" data-p="tiktok">🔁 ' + (busy ? 'Coba sekarang' : 'Udah diposting, coba sekarang') + '</button>' + rest.map(k => `<button class="bigb sec" data-a="retry" data-p="${k}">🔁 Ulangi ${QPL[k]} aja</button>`).join('') : ''}</div>`);
        continue;
      }
      if (run && failed.length && run.status === 'completed') {
        fv.add(v);
        ah.push(`<div class="actc" data-v="${esc(v)}"><div class="t">${esc(title)}</div><div class="w">${esc(tgl(run.created_at))} · gagal ke ${failed.map(k => QPL[k]).join(', ')}</div>
          <div class="tiles">${UPL.filter(k => jobs[k]).map(k => tile(k, jst(k))).join('')}</div>
          ${TOKEN ? failed.map(k => `<button class="bigb" data-a="retry" data-p="${k}">🔁 Ulangi ${QPL[k]} aja</button>`).join('')
            + (failed.length > 1 ? `<button class="bigb sec" data-a="retry" data-p="${failed.join(',')}">🔁 Ulangi yang gagal</button>` : '') : ''}
          <a class="bigb sec" ${ext(run.html_url)}>📄 Lihat alasan gagal</a></div>`);
        continue;
      }
      const others = items.filter(x => x.v !== v && x.d.post_at).map(x => +new Date(x.d.post_at));
      if (going) { if (d.post_at) QTAKEN.push(+new Date(d.post_at)); } else QITEMS.push({v, at: d.post_at, title});
      qh.push(`<div class="sc" data-v="${esc(v)}"><div class="cv" style="background:${cover(v)}"><span class="when">${esc(badge)}</span><div class="t">${esc(title)}</div></div>
        <div class="bd">${going ? '' : r2Warn(d)}${Object.keys(jobs).length ? `<div class="tiles">${UPL.filter(k => k !== 'facebook' || jobs[k]).map(k => tile(k, jst(k))).join('')}</div>` : ''}
        ${TOKEN && !going ? `<input type="datetime-local" min="${toLocalInput(new Date().toISOString())}" value="${toLocalInput(d.post_at)}">
        <div class="chips">${peakChips(others)}</div>
        <div class="acts sq"><button data-a="save">💾 Simpan</button><button class="pri" data-a="now">🚀 Upload</button>
          ${d.post_at && !d.started ? '<button data-a="hold">⏸ Tahan</button>' : ''}</div>` : ''}
        ${!TOKEN ? '<div class="mute small">Simpan token GitHub (di atas) buat ubah jam / upload sekarang.</div>' : ''}</div></div>`);
    }
    FAILV = fv; $('actq').innerHTML = ttCard(full) + ah.join('') + fbCard(fbw); renderQueue();
    $('n-sch').textContent = qh.length;
    renderPeak();
    $('sched').innerHTML = qh.length ? qh.join('') : '<div class="card mute small" style="flex:1">Antrean kosong: semua video sudah terupload.</div>';
    $('sched').querySelectorAll('.sc').forEach(c => c.classList.toggle('solo', qh.length === 1));
    // recent results
    const recent = runs.slice(0, 6);
    const rows = await Promise.all(recent.map(async r => ({r, jobs: await jobsOf(r)})));
    $('results').innerHTML = rows.length ? rows.map(({r, jobs}) => { const f = failedOf(jobs);
      const st = r.status !== 'completed' ? ['run', '⏳ jalan'] : f.length || r.conclusion !== 'success' ? ['bad', '❌ ada yang gagal'] : ['ok', '✅ sukses'];
      return `<a class="card" style="display:block;text-decoration:none" ${ext(r.html_url)}><div class="up-v">${esc(vidOf(r).replace(/\.mp4$/, '') || 'Upload')}</div>
        <div class="mute small">${esc(tgl(r.created_at))}</div><div class="q-st ${st[0]}">${st[1]}</div><div class="lgs" style="margin-top:8px">${UPL.filter(k => jobs[k]).map(k => LOGO(k, 28, jobs[k].status !== 'completed' ? 'run' : ['success', 'skipped'].includes(jobs[k].conclusion) ? 'ok' : 'bad')).join('')}</div></a>`; }).join('')
      : '<div class="empty">Belum ada upload.</div>';
  } catch (e) { $('sched').innerHTML = `<div class="card msg err">Gagal memuat antrean: ${esc(e.message)}</div>`; }
  QBUSY = false; if (QAGAIN) { QAGAIN = false; return loadQueue(true); }
}
$('sched').onclick = $('actq').onclick = async e => {
  const b = e.target.closest('button[data-a]'); if (!b) return;
  const card = b.closest('[data-v]'), v = card.dataset.v, a = b.dataset.a;
  if (a === 'pick') { const i = card.querySelector('input'); i.value = toLocalInput(b.dataset.t); QEDIT = Date.now();
    card.querySelectorAll('.chip').forEach(x => x.classList.toggle('on', x === b)); card.querySelector('[data-a=save]').classList.add('pri');
    toast('Jam dipilih, tekan 💾 Simpan'); return; }
  card.querySelectorAll('button').forEach(x => x.disabled = true);
  let wait = false;
  try {
    if (a === 'save') { const val = card.querySelector('input').value; if (!val) throw new Error('isi tanggal & jam dulu');
      const t = fromInput(val); if (t < Date.now() - 6e4) throw new Error('jamnya udah lewat');
      const how = await queueEdit([{video: v, post_at: t.toISOString().replace(/\.\d+Z$/, 'Z')}]); wait = how === 'wf';
      QEDIT = 0; card.querySelector('.when').textContent = '⏰ ' + when(t.toISOString());
      toast('Jadwal disimpan: ' + tgl(t.toISOString()) + ' ' + zone() + ' ✅' + viaWf(how), 5000); }
    if (a === 'hold') { const how = await queueEdit([{video: v, post_at: null}]); wait = how === 'wf';
      toast('Jadwal dibatalkan, video tetap di antrean' + viaWf(how), 5000); }
    if (a === 'retry') { const plats = b.dataset.p.split(',').map(k => QPL[k] || k).join(' + ');
      if (!b.dataset.now && !confirm(`Upload ulang ke ${plats} aja? Platform lain nggak diulang.`)) throw new Error('batal');
      b.textContent = '⏳ Bentar…'; await retryPost(v, b.dataset.p); loadQueue(true); return; }
    if (a === 'ttfirst') { await ttDo(v, 'first'); toast('Video ini masuk TikTok paling dulu ⬆️'); loadQueue(true); return; }
    if (a === 'ttskip') { if (!confirm('Lewati TikTok buat video ini? Di TikTok nggak bakal diupload, platform lain nggak berubah.')) throw new Error('batal');
      await ttDo(v, 'skip'); toast('TikTok dilewati buat video ini ⏭️'); loadQueue(true); loadExtras(true); return; }
    if (a === 'now') { if (!confirm('Upload video ini sekarang ke YouTube, TikTok, Instagram, dan Facebook?')) throw new Error('batal');
      const how = await queueEdit([{video: v, start: true}]); wait = how === 'wf';
      toast('Upload dimulai 🚀 hasilnya muncul di sini' + viaWf(how), 5000); }
    setTimeout(() => loadQueue(true), wait ? 45e3 : 2500);
  } catch (err) { if (err.message !== 'batal') toast(err.message, 6000); card.querySelectorAll('button').forEach(x => x.disabled = false); if (a === 'retry') b.textContent = '🔁 Coba lagi'; }
};

// ---- ➕ Upload manual (owner asked 21 Dec 2026): a video from the phone / laptop goes to the same queue as Claude's
// videos (queue/<name> + queue/<name>.post.json on post-queue), then post-all.yml uploads it now or at its time.
// Writing files needs the token's Contents permission (Read and write): a file cannot go through a workflow input.
const MU_FORMATS = ['Skit Raka', 'Mitos vs fakta', 'Tebak-tebakan', 'Dialog Raka vs Raka 2027', 'Eksperimen "kalau X…"', 'Countdown "N hal…"',
  'Gimana X dibangun?', 'Kenapa…? (penjelasan)', 'Proses pembuatan', 'Tips & trik', 'Lainnya'];
let MU_WHEN = 'peak', MU_LONG = false;
$('mu-format').innerHTML = MU_FORMATS.map(f => `<option>${esc(f)}</option>`).join('');
const muPeak = () => { const t = peakHours().hours.map(h => peakAt(h, [...QTAKEN, ...QITEMS.filter(x => x.at).map(x => +new Date(x.at))])).filter(Boolean).sort((a, b) => a - b)[0];
  return t ? new Date(t).toISOString().replace(/\.\d+Z$/, 'Z') : null; };
function muHint() {
  $('mu-at').style.display = MU_WHEN === 'pick' ? '' : 'none';
  const p = MU_WHEN === 'peak' && muPeak();
  $('mu-whenhint').textContent = MU_WHEN === 'peak' ? (p ? 'Jam rame berikutnya yang kosong: ' + when(p) + ' ' + zone() : '')
    : MU_WHEN === 'now' ? 'Langsung diupload begitu file selesai terkirim.' : 'Jam bisa diubah lagi nanti di kartu antrean.';
  ['yt', 'tt', 'ig', 'fb'].forEach(k => $('mu-' + k + 'box').style.display = $('mu-' + k).checked ? '' : 'none');
  $('mu-go').textContent = MU_WHEN === 'now' ? '🚀 Upload sekarang' : '⬆️ Kirim ke antrean'; $('mu-long').style.display = MU_LONG ? '' : 'none';
}
const muWhen = w => { MU_WHEN = w; $('mu-when').querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.w === w)); };
// Over 3 minutes = a normal YouTube video, not a Short (owner 22 Dec 2026): it goes out at once, to YouTube only, and
// takes no busy hour. Only the starting choice: everything can still be changed. A short file puts the usual choice back.
function muLong(on) {
  if (on !== MU_LONG) { MU_LONG = on; muWhen(on ? 'now' : 'peak'); $('mu-yt').checked = true; $('mu-tt').checked = $('mu-ig').checked = $('mu-fb').checked = !on; }
  muHint();
}
$('mu-when').onclick = e => { const b = e.target.closest('button'); if (!b) return; muWhen(b.dataset.w);
  if (MU_WHEN === 'pick' && !$('mu-at').value) $('mu-at').value = toLocalInput(muPeak()); muHint(); };
['mu-yt', 'mu-tt', 'mu-ig', 'mu-fb'].forEach(id => $(id).onchange = muHint);
$('manual').addEventListener('toggle', () => { if (!$('manual').open) return; muHint();
  if (!TOKEN) $('mu-msg').textContent = 'Simpan token GitHub dulu (di atas) buat upload manual.'; });
$('mu-file').onchange = () => { const f = $('mu-file').files[0]; $('mu-info').textContent = '';
  if (!f) return;
  const v = document.createElement('video'); v.preload = 'metadata'; v.src = URL.createObjectURL(f);
  v.onloadedmetadata = () => { URL.revokeObjectURL(v.src); if ($('mu-file').files[0] !== f) return;
    muLong(v.duration > 180);
    $('mu-info').textContent = `${(f.size / 1e6).toFixed(1)} MB · ${Math.round(v.duration)} detik · ${v.videoWidth}×${v.videoHeight}`
      + (v.duration <= 180 && v.videoWidth > v.videoHeight ? ' · ⚠️ video mendatar, Shorts/TikTok paling bagus vertikal' : ''); };
  if (!$('mu-title').value) $('mu-title').value = f.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').slice(0, 91);
};
const fileB64 = f => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = () => no(new Error('file nggak kebaca')); r.readAsDataURL(f); });
// git's id of a file ("blob <size>\0" + bytes, SHA-1): the anti-double log (posted.json) knows videos by it
async function gitBlobId(f) {
  const b = new Uint8Array(await f.arrayBuffer()), h = new TextEncoder().encode(`blob ${b.length}\0`), all = new Uint8Array(h.length + b.length);
  all.set(h); all.set(b, h.length);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-1', all))].map(x => x.toString(16).padStart(2, '0')).join('');
}
function postBlobXhr(data, onp) { return new Promise((ok, no) => { const x = new XMLHttpRequest(); x.open('POST', API + '/git/blobs');
  x.setRequestHeader('Accept', 'application/vnd.github+json'); x.setRequestHeader('Authorization', 'Bearer ' + TOKEN);
  x.upload.onprogress = e => e.lengthComputable && onp(e.loaded / e.total);
  x.onload = () => x.status === 201 ? ok(JSON.parse(x.responseText).sha) : no(Object.assign(new Error('GitHub menolak file (HTTP ' + x.status + ')'), {code: x.status}));
  x.onerror = () => no(new Error('koneksi putus waktu kirim file, coba lagi')); x.send(JSON.stringify({content: data, encoding: 'base64'})); }); }
const ghJson = async (path, body) => { const r = await gh(path, body ? {method: 'POST', body: JSON.stringify(body)} : {});
  if (!r.ok) throw Object.assign(new Error('GitHub menolak (HTTP ' + r.status + ')'), {code: r.status}); return r.json(); };
// The video goes to R2 through the Worker (its bytes are checked there); null = not possible now, use GitHub instead.
async function r2Put(f, blob, name, onp) {
  const p = (await cfg()).store_mode === 'r2' && await dbPass(); if (!p) return null;
  const sha256 = [...new Uint8Array(await crypto.subtle.digest('SHA-256', await f.arrayBuffer()))].map(x => x.toString(16).padStart(2, '0')).join('');
  return new Promise(ok => { const x = new XMLHttpRequest(); x.open('PUT', `${p.url}/video/${blob}/${name}`);
    x.setRequestHeader('Authorization', 'Bearer ' + p.pass); x.setRequestHeader('X-Content-Sha256', sha256); x.setRequestHeader('Content-Type', 'video/mp4');
    x.upload.onprogress = e => e.lengthComputable && onp(e.loaded / e.total);
    x.onload = () => { try { ok(x.status === 200 ? {key: JSON.parse(x.responseText).key, blob, sha256, size: f.size, at: nowIso()} : null); } catch { ok(null); } };
    x.onerror = () => ok(null); x.send(f); });
}
$('mu-go').onclick = () => working(async () => {
  const msg = t => $('mu-msg').textContent = t, prog = $('mu-prog'), f = $('mu-file').files[0];
  if (!TOKEN) return msg('Simpan token GitHub dulu (di atas) buat upload manual.');
  const on = {youtube: $('mu-yt').checked, tiktok: $('mu-tt').checked, instagram: $('mu-ig').checked, facebook: $('mu-fb').checked};
  try {
    if (!f) throw new Error('pilih file videonya dulu');
    if (!/\.mp4$/i.test(f.name) && f.type !== 'video/mp4') throw new Error('file harus .mp4');
    if (f.size > 95e6) throw new Error('file lebih dari 95 MB, kecilin dulu (GitHub maks ~95 MB)');
    if (!on.youtube && !on.tiktok && !on.instagram && !on.facebook) throw new Error('pilih minimal satu platform');
    const title = $('mu-title').value.trim(), desc = $('mu-desc').value.trim(), tt = $('mu-tt-cap').value.trim(), ig = $('mu-ig-cap').value.trim() || tt, fbc = $('mu-fb-cap').value.trim() || ig;
    if (on.youtube && !title) throw new Error('judul YouTube masih kosong');
    if (on.youtube && /[<>]/.test(title + desc)) throw new Error('judul/deskripsi YouTube nggak boleh pakai tanda < atau >');
    if (on.tiktok && !tt) throw new Error('caption TikTok masih kosong');
    if (on.instagram && !ig) throw new Error('caption Instagram masih kosong');
    if (on.facebook && !fbc) throw new Error('caption Facebook masih kosong');
    let at = null;
    if (MU_WHEN === 'peak') { at = muPeak(); if (!at) throw new Error('nggak nemu jam rame yang kosong, pilih jam sendiri'); }
    if (MU_WHEN === 'pick') { const t = fromInput($('mu-at').value); if (!$('mu-at').value || isNaN(t)) throw new Error('isi tanggal & jam dulu');
      if (t < Date.now() - 6e4) throw new Error('jamnya udah lewat'); at = t.toISOString().replace(/\.\d+Z$/, 'Z'); }
    const slug = (title || f.name.replace(/\.[^.]+$/, '')).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'video';
    const name = `${slug}-${new Date(Date.now() + 7 * 36e5).toISOString().slice(5, 16).replace(/[-T:]/g, '')}.mp4`;
    $('mu-go').disabled = true; prog.style.display = ''; prog.value = 2;
    msg('Ngecek anti-dobel…');
    const blobId = await gitBlobId(f);
    let log = [];
    try { log = (await dbAll())?.posted || GITON && await (await fetch(`https://raw.githubusercontent.com/${REPO}/post-log/posted.json?t=${Date.now()}`, {cache: 'no-store'})).json(); } catch {}
    const dup = UPL.filter(k => on[k] && Array.isArray(log) && log.some(e => e.platform === k && e.blob === blobId));
    if (dup.length && !confirm(`Video yang sama persis udah pernah diupload ke ${dup.map(k => QPL[k]).join(', ')}. Platform itu bakal dilewati (anti-dobel). Lanjut?`)) throw new Error('batal');
    const post = {format: $('mu-format').value};
    if (on.youtube) post.youtube = {title, description: desc, tags: $('mu-tags').value.split(',').map(x => x.trim()).filter(Boolean), privacy: 'public'};
    if (on.tiktok) post.tiktok = {caption: tt};
    if (on.instagram) post.instagram = {caption: ig};
    if (on.facebook) post.facebook = {caption: fbc};
    if (at) post.post_at = at;
    if (MU_WHEN === 'now') post.started = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    msg('Ngirim video… jangan tutup app');
    const r2 = await r2Put(f, blobId, name, x => { prog.value = 5 + x * 85; }); let vsha = null;
    if (r2) post.r2 = r2;
    else if (!GITON) throw new Error('Penyimpanan video lagi nggak bisa dihubungi. Belum ada yang masuk antrean, coba lagi sebentar.');
    else { msg('Ngirim video lewat GitHub… jangan tutup app'); vsha = await postBlobXhr(await fileB64(f), x => { prog.value = 5 + x * 85; }); }
    prog.value = 92; msg('Masukin ke antrean…');
    if (GITON) {
      const jsha = (await ghJson('/git/blobs', {content: b64(JSON.stringify(post, null, 1)), encoding: 'base64'})).sha;
      for (let i = 0; ; i++) {   // the scheduler may commit to post-queue at the same moment: try again on top of it
        const ref = await gh('/git/ref/heads/post-queue'), parent = ref.ok ? (await ref.json()).object.sha : null;
        const base = parent ? (await ghJson(`/git/commits/${parent}`)).tree.sha : null;
        const tree = await ghJson('/git/trees', {...(base ? {base_tree: base} : {}), tree: [
          ...(vsha ? [{path: 'queue/' + name, mode: '100644', type: 'blob', sha: vsha}] : []), {path: `queue/${name}.post.json`, mode: '100644', type: 'blob', sha: jsha}]});
        const c = await ghJson('/git/commits', {message: 'Queue ' + name + ' (upload manual dari app)', tree: tree.sha, parents: parent ? [parent] : []});
        const r = parent ? await gh('/git/refs/heads/post-queue', {method: 'PATCH', body: JSON.stringify({sha: c.sha})})
          : await gh('/git/refs', {method: 'POST', body: JSON.stringify({ref: 'refs/heads/post-queue', sha: c.sha})});
        if (r.ok) break;
        if (i >= 2 || r.status !== 422) throw Object.assign(new Error('GitHub menolak (HTTP ' + r.status + ')'), {code: r.status});
      }
    }
    prog.value = 97; const added = await db('/app/queue', {add: {video: name, blob: blobId, post}}); DBMEMO = null;
    if (!GITON && !added) throw new Error(DBERR);
    if (MU_WHEN === 'now') await runPost(name);
    prog.value = 100;
    toast(MU_WHEN === 'now' ? 'Upload dimulai 🚀 hasilnya muncul di tab Upload' : 'Masuk antrean ✅ diupload ' + when(at) + ' ' + zone(), 6000);
    msg('✅ ' + (MU_WHEN === 'now' ? 'Lagi diupload ke ' : 'Dijadwal ' + when(at) + ' ' + zone() + ' ke ') + UPL.filter(k => on[k]).map(k => QPL[k]).join(', ') + '.');
    ['mu-file', 'mu-title', 'mu-desc', 'mu-tags', 'mu-tt-cap', 'mu-ig-cap', 'mu-fb-cap'].forEach(id => $(id).value = ''); $('mu-info').textContent = ''; muLong(false);
    setTimeout(() => loadQueue(true), 2500);
  } catch (e) {
    if (e.message === 'batal') msg('');
    else msg('❌ ' + (e.code === 403 || e.code === 404
      ? 'Token GitHub di sini belum boleh nambah file. Upload manual butuh izin Contents: Read and write di token GitHub.'
      : e.message));
  }
  $('mu-go').disabled = false; setTimeout(() => prog.style.display = 'none', 1500);
});

['focusin', 'input', 'change'].forEach(ev => $('sched').addEventListener(ev, e => { if (e.target.matches('input')) QEDIT = Date.now(); }));
// 🔥 All to busy hours: the button opens a list where the owner ticks which videos move (22 Dec 2026). Unticked ones keep
// their time, and the others stay clear of it. PEAK = null (closed) | {off: unticked videos, plan: [[video, new time]], busy}.
let PEAK = null;
function peakPlan() {
  const hours = peakHours().hours, off = QITEMS.filter(x => PEAK.off.has(x.v)), plan = [];
  const taken = [...QTAKEN, ...off.filter(x => x.at).map(x => +new Date(x.at))];
  for (const it of QITEMS.filter(x => !PEAK.off.has(x.v)).sort((a, b) => (a.at || '9').localeCompare(b.at || '9'))) {
    const t = hours.map(h => peakAt(h, taken)).filter(Boolean).sort((a, b) => a - b)[0];
    if (!t) break; taken.push(t); plan.push([it.v, new Date(t).toISOString().replace(/\.\d+Z$/, 'Z')]);
  }
  return plan;
}
function renderPeak() {
  if (PEAK?.busy) return;
  if (!TOKEN || !QITEMS.length) { PEAK = null; $('peakbar').innerHTML = ''; return; }
  const pk = peakHours(), hint = `<div class="mute small" style="margin:6px 4px 0">Sekarang ${NOW()}. Jam rame: ${hoursOwn(pk.hours)} ${zone()}
      ${pk.data ? '(dari views video lu + jam rame umum)' : '(jam rame umum penonton Indonesia; nanti ikut data views lu)'}. Atau pilih jam sendiri di kartu.</div>`;
  if (!PEAK) { $('peakbar').innerHTML = `<button class="bigb sec" id="peakall">🔥 Atur ${QITEMS.length > 1 ? 'semua' : ''} ke jam rame penonton</button>` + hint; return; }
  PEAK.plan = peakPlan();
  const to = Object.fromEntries(PEAK.plan), n = PEAK.plan.length, on = QITEMS.filter(x => !PEAK.off.has(x.v)).length;
  $('peakbar').innerHTML = `<div class="rowl pkl"><label class="rw"><input type="checkbox" id="pk-all"><b class="grow">Centang semua</b><span class="mute small">${on} / ${QITEMS.length}</span></label>
    ${QITEMS.map(x => { const old = x.at ? when(x.at) : 'Belum dijadwal', off = PEAK.off.has(x.v);
      return `<label class="rw${off ? ' off' : ''}"><input type="checkbox" data-v="${esc(x.v)}"${off ? '' : ' checked'}><span class="grow"><span class="t">${esc(x.title)}</span>
        <span class="w">${off ? `${esc(old)} · nggak diubah` : !to[x.v] ? 'nggak ada jam rame yang kosong' : to[x.v] === x.at ? `${esc(old)} · udah pas` : `${esc(old)} → <b>${esc(when(to[x.v]))}</b>`}</span></span></label>`; }).join('')}</div>
    <div class="pkb"><button class="bigb sec" id="pk-no">Batal</button><button class="bigb" id="pk-ok"${n ? '' : ' disabled'}>💾 Simpan (${n} video)</button></div>` + hint;
  const all = $('pk-all'); all.checked = on === QITEMS.length; all.indeterminate = on > 0 && on < QITEMS.length;
}
$('peakbar').onchange = e => {
  if (!PEAK || PEAK.busy) return;
  const v = e.target.dataset.v;
  if (e.target.id === 'pk-all') PEAK.off = new Set(e.target.checked ? [] : QITEMS.map(x => x.v));
  else if (e.target.checked) PEAK.off.delete(v); else PEAK.off.add(v);
  renderPeak(); (v ? [...$('peakbar').querySelectorAll('input[data-v]')].find(x => x.dataset.v === v) : $('pk-all'))?.focus({preventScroll: true});
};
$('peakbar').onclick = async e => {
  const id = e.target.closest('button')?.id;
  if (id === 'peakall') { PEAK = {off: new Set()}; return renderPeak(); }
  if (id === 'pk-no') { PEAK = null; return renderPeak(); }
  if (id !== 'pk-ok' || PEAK.busy) return;
  const plan = PEAK.plan; let how = '';
  if (plan.some(([, t]) => +new Date(t) < Date.now() + 6e4)) { renderPeak(); return toast('Jamnya baru aja lewat, udah gua hitung ulang. Cek lagi lalu Simpan.', 5000); }
  PEAK.busy = true; $('peakbar').querySelectorAll('button,input').forEach(x => x.disabled = true);
  try { how = await queueEdit(plan.map(([video, post_at]) => ({video, post_at})));
    QEDIT = 0; PEAK = null; toast(`${plan.length} video dijadwal ke jam rame ✅` + viaWf(how), 5000); }
  catch (err) { PEAK.busy = false; toast(err.message, 6000); }
  renderPeak(); setTimeout(() => loadQueue(true), how === 'wf' ? 45e3 : 2500);
};

// Where a block's data comes from: "Live" is read from the database at every look, "Berkala" was fetched from the platforms
// earlier. One look at the clock beside it tells how old it is.
function srcOf(k) {   // [class, text]
  if (k === 'trend') return ['per', 'Berkala · 3 jam' + (TRENDS?.at ? ' · ' + hm(TRENDS.at) : '')];
  if (k === 'stat') { const at = DATA?.updated_at; return [!at || Date.now() - new Date(at) > 45 * 6e4 ? 'late' : 'per', 'Berkala · 15 mnt' + (at ? ' · ' + hm(at) : '')]; }
  const now = DBAT && Date.now() - DBAT < 3 * 6e4, at = DBAT ? ' · ' + hm(new Date(DBAT).toISOString()) : '';
  return now ? ['on', 'Live · D1' + at] : !DBAT && !DBDOWN ? ['', ''] : ['late', GITON ? 'Cadangan · Git' : 'D1 mati · terakhir' + at];
}
const SRC = k => { const [c, x] = srcOf(k); return `<span class="src ${c}" data-src="${k}">${tr(x)}</span>`; };
function paintSrc() {
  document.querySelectorAll('.nowt').forEach(e => { const y = hm(Date.now()) + ' ' + zone(); if (e.textContent !== y) e.textContent = y; });
  document.querySelectorAll('.src').forEach(e => { const [c, x] = srcOf(e.dataset.src), y = tr(x); if (e.textContent !== y) e.textContent = y; e.className = 'src ' + c; });
}
function stamp() {
  setTimeout(paintSrc);
  if (DATA) $('upd').textContent = 'Diperbarui ' + ago(DATA.updated_at);
  const on = !!DATA && Date.now() - new Date(DATA.updated_at) < 30 * 6e4;
  $('live').classList.toggle('on', on);
}

// The newest commit of the "stats" branch, then the file at exactly that commit: never a cached old copy.
async function load() {
  if (LOCKED) return SHA;
  renderRuns();
  try {
    const all = await dbAll();
    if (all) {
      LOG = {posted: all.posted, replied: all.replied, pins: all.pins}; LOGSHA = null;   // before the drawing: the TikTok list comes from it
      if (all.stats) { DATA = all.stats; SHA = 'db:' + all.at.stats; renderHome(DATA); renderVideo(); renderUploads(DATA); }
      if (all.trends) { TRENDS = all.trends; TRAT = all.at.trends; renderTrends(); }
      setTimeout(() => saveLast(all), 500);
      stamp(); loadExtras(); return SHA;
    }
    if (!GITON) throw new Error('database lagi nggak bisa dihubungi' + (DATA ? ', ini data terakhir' : ''));
    const b = await gh('/branches/stats');
    if (b.status === 404) throw new Error('belum ada data');
    if (b.status === 403) throw new Error('batas cek GitHub habis, coba lagi nanti');
    const sha = (await b.json()).commit.sha;
    if (sha !== SHA) {
      const res = await fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/stats.json`);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      DATA = await res.json(); SHA = sha;
      renderHome(DATA); renderVideo(); renderUploads(DATA);
      fetch(`https://raw.githubusercontent.com/${REPO}/${sha}/trends.json`).then(r => r.ok ? r.json() : null)
        .then(t => { TRENDS = t; TRAT = ''; renderTrends(); }).catch(() => renderTrends());
    }
    stamp(); loadExtras();
  } catch (e) {
    $('upd').textContent = navigator.onLine === false ? 'Offline — nyambung lagi otomatis' : 'Gagal memuat: ' + e.message;
  }
  return SHA;
}

// ⚡ = read the database again, now (GET /app, no-store): a second, not a workflow. The numbers of the platforms themselves
// are fetched by stats.yml every 15 minutes (owner, 23 Dec 2026).
$('now').onclick = async () => {
  if (busy) return;
  if (!TOKEN) return askToken();
  busy = true; $('now').disabled = true; $('now').classList.add('spin');
  DBDOWN = 0; DBMEMO = null; const all = await dbAll();
  await load(); loadExtras(true); if (location.hash === '#upload') loadQueue(true);
  toast(all ? `⚡ Data terbaru dari database, ${hm(new Date().toISOString())}. Angka platform terakhir diambil ${DATA ? hm(DATA.updated_at) : '-'} (tiap 15 menit).`
    : GITON ? 'Database lagi nggak bisa dihubungi, ini data dari Git.' : DBERR, 5000);
  busy = false; $('now').disabled = false; $('now').classList.remove('spin');
};


// ---- ⚙️ Pengaturan: theme, language, text size, daily target, notifications, GitHub token (all kept on this phone) ----
const setGet = k => localStorage.getItem('gp_' + k);
function setPick(id, cur, fn) {
  const el = $(id); el.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === String(cur)));
  el.onclick = e => { const b = e.target.closest('button'); if (b) { fn(b.dataset.v); renderSettings(); } };
}
function renderSettings() {
  const h = document.documentElement;
  setPick('o-theme', setGet('theme') || 'auto', v => { localStorage.setItem('gp_theme', v); if (v === 'auto') delete h.dataset.theme; else h.dataset.theme = v; });
  setPick('o-lang', setGet('lang') || 'id', v => { localStorage.setItem('gp_lang', v); location.reload(); });
  setPick('o-size', setGet('size') || 'normal', v => { localStorage.setItem('gp_size', v); if (v === 'big') h.dataset.size = 'big'; else delete h.dataset.size; fitTop(); });
  // when the daily production (Claude's scheduled task, 16.38 in Jakarta) reads the targets, on the phone's own clock
  const n = new Date(Date.now() + 7 * 36e5), at = hm(Date.UTC(n.getUTCFullYear(), n.getUTCMonth(), n.getUTCDate(), 9, 38));
  $('goal-when').textContent = tr(`Jumlah video yang diproduksi tiap hari. Ganti sebelum jam ${at} biar kepakai buat video besok.`);
  renderGoals();
  renderAccount();
  $('appinfo').innerHTML = `Selain target video, pengaturan ini cuma disimpan di HP/browser ini.`;
}
// ---- 🔐 Login (owner asked 21 Dec 2026: a login page, so nobody else can mess with the channel) ----
// Nothing in the app shows until the owner logs in. Logging in the first time takes the GitHub token and a password:
// the token must belong to the owner of this repo (checked with GitHub), and it is stored on this phone only
// encrypted with the password (PBKDF2-SHA-256, 600 000 rounds, AES-GCM; an older vault with 310 000 is upgraded at the
// next password login). The password itself is never stored.
// Later logins: the password only. The app locks, and the token leaves memory, after 5 minutes without a touch (in the
// app or away from it). A refresh within those 5 minutes stays logged in (owner, 23 Dec 2026).
// 5 wrong passwords: wait 30 s, doubling each time (max 15 min). Forgot the password = log in again with the token.
// What it guards: everything that changes something needs the token, and without the password the token cannot be
// read from the phone. (The numbers themselves are also in the public repo on GitHub.)
const LK_ITER = 600000, OWNER = REPO.split('/')[0];
const lkB64 = u => btoa(String.fromCharCode(...u)), unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function lkKey(pw, salt, n) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: n, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
async function lkSeal(tok, pw, user) {
  const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await lkKey(pw, salt, LK_ITER), new TextEncoder().encode(tok)));
  localStorage.setItem('gp_vault', JSON.stringify({v: 2, n: LK_ITER, s: lkB64(salt), i: lkB64(iv), c: lkB64(ct), u: user}));
}
async function lkOpen(pw) {   // the token, or null when the password is wrong
  const v = JSON.parse(localStorage.getItem('gp_vault') || 'null'); if (!v) return null;
  const n = v.n || 310000; let tok;
  try { tok = new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(v.i)}, await lkKey(pw, unb64(v.s), n), unb64(v.c))); }
  catch { return null; }
  if (n < LK_ITER) await lkSeal(tok, pw, v.u).catch(() => {});
  return tok;
}
const lkUser = () => (JSON.parse(localStorage.getItem('gp_vault') || 'null') || {}).u || OWNER;
async function lkCheckToken(t) {   // GitHub login of the token, or throws why it is refused
  if (!/^(github_pat_|ghp_|gho_|ghu_)[A-Za-z0-9_]{20,}$/.test(t)) throw new Error('Itu bukan token GitHub. Token diawali github_pat_…');
  const h = {Accept: 'application/vnd.github+json', Authorization: 'Bearer ' + t};
  const u = await fetch('https://api.github.com/user', {headers: h, cache: 'no-store'}).catch(() => null);
  if (!u) throw new Error('Nggak bisa nyambung ke GitHub. Cek internet lalu coba lagi.');
  if (u.status === 401) throw new Error('Token salah atau sudah kedaluwarsa.');
  if (!u.ok) throw new Error('GitHub lagi menolak (HTTP ' + u.status + '). Coba lagi sebentar.');
  const me = (await u.json()).login || '';
  if (me.toLowerCase() !== OWNER.toLowerCase()) throw new Error(`Token ini punya @${me}, bukan pemilik channel. Akses ditolak.`);
  const r = await fetch(API, {headers: h, cache: 'no-store'});
  if (!r.ok) throw new Error('Token ini nggak dikasih akses ke repo channel. Pilih repo-nya waktu bikin token.');
  return me;
}
const LK_TOK = '<label for="lk-tok">Token GitHub</label><input id="lk-tok" type="password" placeholder="github_pat_..." autocomplete="off" spellcheck="false">';
const LK_PW = (id, l, ac) => `<label for="${id}">${l}</label><input id="${id}" type="password" autocomplete="${ac}" minlength="8">`;
let LK = {mode: 'login'};
function lkMsg(t, bad) { $('lkmsg').textContent = t || ''; $('lkmsg').classList.toggle('bad', !!bad); }
function lkShake() { $('lkform').classList.add('shake'); setTimeout(() => $('lkform').classList.remove('shake'), 400); }
function lkWait() {   // too many wrong passwords: the form waits
  const left = Math.ceil(((+localStorage.getItem('gp_lku') || 0) - Date.now()) / 1e3);
  $('lkgo').disabled = left > 0;
  if (left > 0) { lkMsg(`Kebanyakan salah. Coba lagi ${left} detik`, true); clearTimeout(lkWait.t); lkWait.t = setTimeout(lkWait, 1000); return true; }
  return false;
}
function lkShow(mode) {   // login | setup (first time / forgot password) | repass | retoken
  LK = {mode};
  const old = localStorage.getItem('ghTok');   // a token saved by the older app, before login existed
  document.documentElement.classList.toggle('pinset', mode === 'repass' || mode === 'retoken');
  $('lktitle').textContent = {login: 'Masuk', setup: 'Masuk ke Pantau GP', repass: 'Ganti kata sandi', retoken: 'Ganti token GitHub'}[mode];
  $('lkfields').innerHTML = {
    login: (bioOn() && bioCan() ? '<button type="button" class="lk-bio" id="lkbio">👆 Masuk pakai sidik jari</button><div class="lk-or">atau</div>' : '')
      + `<label>Akun</label><input value="@${esc(lkUser())}" disabled>` + LK_PW('lk-pw', 'Kata sandi', 'current-password'),
    setup: (old ? '' : LK_TOK) + LK_PW('lk-pw', 'Bikin kata sandi (min. 8 karakter)', 'new-password') + LK_PW('lk-pw2', 'Ulangi kata sandi', 'new-password'),
    repass: LK_PW('lk-old', 'Kata sandi sekarang', 'current-password') + LK_PW('lk-pw', 'Kata sandi baru (min. 8 karakter)', 'new-password') + LK_PW('lk-pw2', 'Ulangi kata sandi baru', 'new-password'),
    retoken: LK_TOK + LK_PW('lk-old', 'Kata sandi sekarang', 'current-password')}[mode];
  const hr = new Date().getHours();
  $('lkhi').textContent = hr < 4 ? 'Masih melek, bro? 🌙' : hr < 11 ? 'Pagi, bro ☀️' : hr < 15 ? 'Siang, bro 🌤️' : hr < 18 ? 'Sore, bro 🌇' : 'Malam, bro 🌙';
  $('lkpl').innerHTML = ['youtube', 'instagram', 'tiktok', 'facebook'].map(k => LOGO(k, 30)).join('');
  $('lkgo').textContent = mode === 'login' || mode === 'setup' ? 'Masuk' : 'Simpan';
  $('lknote').innerHTML = mode === 'setup' ? (old ? 'Token lama ditemukan di HP ini. Bikin kata sandi buat ngunci token itu. ' : '')
      + 'Token cuma disimpan di HP/browser ini, terkunci pakai kata sandi lu. Kata sandi nggak disimpan di mana pun, jadi jangan lupa. Cuma token punya pemilik channel yang bisa masuk.'
    : mode === 'login' ? 'Bukan lu? App ini cuma bisa dibuka pemilik channel.' : '';
  $('lkforgot').style.visibility = mode === 'login' ? 'visible' : 'hidden';
  $('lkcancel').style.visibility = mode === 'repass' || mode === 'retoken' || (mode === 'setup' && localStorage.getItem('gp_vault')) ? 'visible' : 'hidden';
  $('lkforgot').parentNode.style.display = [$('lkforgot'), $('lkcancel')].some(b => b.style.visibility === 'visible') ? '' : 'none';
  lkMsg(localStorage.getItem('gp_why') || ''); localStorage.removeItem('gp_why');
  if (mode === 'login') lkWait(); else $('lkgo').disabled = false;
  if ($('lkbio')) { $('lkbio').onclick = bioLogin; if (!document.hidden) setTimeout(bioLogin, 300); return; }   // fingerprint first
  const first = $('lkfields').querySelector('input:not([disabled])'); if (first) setTimeout(() => first.focus(), 50);
}
// The refresh copy: the token encrypted with a key the browser never gives out (not extractable, in IndexedDB), the
// ciphertext in this tab's sessionStorage, good for 5 minutes after the last touch. A closed tab or a lock ends it.
const sessDb = fn => new Promise((ok, no) => { const o = indexedDB.open('gp', 1); o.onupgradeneeded = () => o.result.createObjectStore('keys'); o.onerror = () => no(o.error);
  o.onsuccess = () => { const db = o.result, t = db.transaction('keys', 'readwrite'), r = fn(t.objectStore('keys')); t.oncomplete = () => { db.close(); ok(r && r.result); }; t.onerror = t.onabort = () => { db.close(); no(t.error); }; }; });
const sessSeen = () => { if (!LOCKED) sessionStorage.setItem('gp_at', TOUCHED); };
async function sessSave() {
  sessDrop();
  try {
    const id = lkB64(crypto.getRandomValues(new Uint8Array(12))), iv = crypto.getRandomValues(new Uint8Array(12)), tok = TOKEN;
    const k = await crypto.subtle.generateKey({name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
    const c = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, k, new TextEncoder().encode(tok)));
    await sessDb(s => { s.openCursor().onsuccess = e => { const x = e.target.result; if (x) { if (Date.now() - x.value.t > 12 * 36e5) x.delete(); x.continue(); } }; s.put({k, t: Date.now()}, id); });
    if (LOCKED || TOKEN !== tok) { sessDb(s => s.delete(id)).catch(() => {}); return; }   // locked meanwhile
    sessionStorage.setItem('gp_sess', JSON.stringify({id, i: lkB64(iv), c: lkB64(c)})); sessSeen();
  } catch {}   // no IndexedDB (private window): a refresh asks for the password, as before
}
function sessDrop() {
  const v = JSON.parse(sessionStorage.getItem('gp_sess') || 'null'); sessionStorage.removeItem('gp_sess'); sessionStorage.removeItem('gp_at');
  if (v) sessDb(s => s.delete(v.id)).catch(() => {});
}
async function sessResume() {   // true = still logged in after a refresh
  const v = JSON.parse(sessionStorage.getItem('gp_sess') || 'null'), age = Date.now() - (+sessionStorage.getItem('gp_at') || 0);
  if (!v) return false;
  try {
    if (age < 0 || age >= AWAY || !localStorage.getItem('gp_vault')) throw 0;
    const r = await sessDb(s => s.get(v.id));
    const tok = new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(v.i)}, r.k, unb64(v.c)));
    lkIn(tok, true); return true;
  } catch { sessDrop(); return false; }
}
function lkIn(tok, resumed) {   // logged in, until lockNow()
  ['gp_lkf', 'gp_lku', 'ghTok', 'gp_pinh', 'gp_pins', 'gp_pinf', 'gp_pinu'].forEach(k => localStorage.removeItem(k));   // old plain token / PIN go
  TOKEN = tok; LOCKED = false; TOUCHED = Date.now(); $('lkfields').innerHTML = '';
  document.documentElement.classList.remove('locked', 'pinset'); if (resumed) sessSeen(); else sessSave(); appStart();
}
// What the owner was typing (no secrets in these) survives a lock, in this tab only.
const DRAFTS = ['mu-title', 'mu-desc', 'mu-tags', 'mu-tt-cap', 'mu-ig-cap', 'mu-fb-cap', 'ideatx'];
const drafts = () => JSON.stringify(Object.fromEntries(DRAFTS.map(id => [id, $(id).value]).filter(x => x[1])));
let TOUCHED = 0, RELOAD = false;
function lockNow() {   // the token, the database pass and typed passwords go at once; the reload then empties the rest
  if (LOCKED && RELOAD) return;
  if (!LOCKED) sessionStorage.setItem('gp_draft', drafts());
  TOKEN = ''; PASS = null; DBMEMO = null; LOCKED = RELOAD = true; sessDrop();
  document.querySelectorAll('input[type=password]').forEach(i => { i.value = ''; });
  document.documentElement.classList.remove('pinset'); document.documentElement.classList.add('locked'); $('lkfields').innerHTML = '';
  if (document.hidden) setTimeout(() => location.reload(), 2500); else location.reload();   // hidden: let the last save go out
}
const lkVal = id => ($(id) ? $(id).value : '');
$('lkform').onsubmit = async e => {
  e.preventDefault(); if ($('lkgo').disabled) return;
  const m = LK.mode, pw = lkVal('lk-pw'), pw2 = lkVal('lk-pw2');
  const bad = t => { lkMsg(t, true); lkShake(); $('lkgo').disabled = false; };
  if ((m === 'setup' || m === 'repass') && pw.length < 8) return bad('Kata sandi minimal 8 karakter');
  if ((m === 'setup' || m === 'repass') && pw !== pw2) return bad('Kata sandi nggak sama');
  $('lkgo').disabled = true; lkMsg(m === 'login' ? 'Membuka…' : 'Ngecek…');
  try {
    if (m === 'login') {
      const tok = await lkOpen(pw);
      if (tok) return lkIn(tok);
      const f = (+localStorage.getItem('gp_lkf') || 0) + 1; localStorage.setItem('gp_lkf', f);
      if (f >= 5) localStorage.setItem('gp_lku', Date.now() + Math.min(900e3, 30e3 * 2 ** (f - 5)));
      $('lk-pw').value = ''; lkShake(); $('lkgo').disabled = false;
      if (!lkWait()) lkMsg(`Kata sandi salah (${f}x)`, true);
      return;
    }
    if (m === 'setup') {
      const tok = (lkVal('lk-tok') || localStorage.getItem('ghTok') || '').trim();
      const me = await lkCheckToken(tok);
      localStorage.removeItem('gp_bio');   // a new token: the fingerprint copy is of the old one
      await lkSeal(tok, pw, me); return lkIn(tok);
    }
    const cur = await lkOpen(lkVal('lk-old'));
    if (!cur) return bad('Kata sandi sekarang salah');
    if (m === 'repass') { await lkSeal(cur, pw, lkUser()); toast('🔐 Kata sandi diganti'); }
    if (m === 'retoken') {
      const tok = lkVal('lk-tok').trim(), me = await lkCheckToken(tok);
      await lkSeal(tok, lkVal('lk-old'), me); TOKEN = tok; PASS = null; sessSave();
      if (bioOn()) { localStorage.removeItem('gp_bio'); toast('🔑 Token diganti. Nyalain sidik jari lagi di sini.', 5000); } else toast('🔑 Token diganti');
    }
    document.documentElement.classList.remove('pinset'); renderAccount();
  } catch (err) { bad(err.message); if (m === 'setup' && localStorage.getItem('ghTok')) { localStorage.removeItem('ghTok'); lkShow('setup'); lkMsg(err.message, true); } }
};
$('lkcancel').onclick = () => { if (LOCKED) lkShow('login'); else document.documentElement.classList.remove('pinset'); };
$('lkforgot').onclick = () => {
  if (!confirm('Lupa kata sandi? Masuk lagi pakai token GitHub lu, lalu bikin kata sandi baru. Akun YouTube/TikTok/IG dan upload aman. Lanjut?')) return;
  lkShow('setup');
};
// ---- 👆 Fingerprint login (owner asked 21 Dec 2026). WebAuthn with the PRF extension: the phone's secure chip gives a
// secret only after the finger (or the phone's screen lock) checks out, and that secret is the AES key that locks a
// second copy of the token (gp_bio). Without the finger the copy cannot be read. Browsers without PRF (older Chrome,
// the APK's WebView) simply keep the password.
const bioRand = n => crypto.getRandomValues(new Uint8Array(n));
const bioCan = () => !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
const bioOn = () => !!localStorage.getItem('gp_bio');
async function bioSecret(rawId, salt) {
  const a = await navigator.credentials.get({publicKey: {challenge: bioRand(32), allowCredentials: [{type: 'public-key', id: rawId}],
    userVerification: 'required', timeout: 60000, extensions: {prf: {eval: {first: salt}}}}});
  const r = (a.getClientExtensionResults() || {}).prf;
  if (!r || !r.results || !r.results.first) throw new Error('HP/browser ini belum bisa ngunci token pakai sidik jari. Update Chrome, atau pakai kata sandi.');
  return crypto.subtle.importKey('raw', r.results.first, 'AES-GCM', false, ['encrypt', 'decrypt']);
}
async function bioEnable() {
  if (!TOKEN) throw new Error('Masuk dulu pakai kata sandi.');
  if (!bioCan()) throw new Error('Browser ini nggak dukung sidik jari. Pakai app yang dipasang dari Chrome.');
  const salt = bioRand(32);
  const cred = await navigator.credentials.create({publicKey: {rp: {name: 'Pantau GP'},
    user: {id: bioRand(16), name: lkUser(), displayName: 'Pantau GP @' + lkUser()}, challenge: bioRand(32),
    pubKeyCredParams: [{type: 'public-key', alg: -7}, {type: 'public-key', alg: -257}],
    authenticatorSelection: {authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred'},
    timeout: 60000, extensions: {prf: {eval: {first: salt}}}}});
  const ext = (cred.getClientExtensionResults() || {}).prf || {};
  if (!ext.enabled && !(ext.results && ext.results.first))
    throw new Error('HP/browser ini belum bisa ngunci token pakai sidik jari. Update Chrome, atau tetap pakai kata sandi.');
  const key = ext.results && ext.results.first ? await crypto.subtle.importKey('raw', ext.results.first, 'AES-GCM', false, ['encrypt'])
    : await bioSecret(cred.rawId, salt);   // most phones give the secret on the first use, not at creation
  const iv = bioRand(12), ct = new Uint8Array(await crypto.subtle.encrypt({name: 'AES-GCM', iv}, key, new TextEncoder().encode(TOKEN)));
  localStorage.setItem('gp_bio', JSON.stringify({v: 1, id: lkB64(new Uint8Array(cred.rawId)), s: lkB64(salt), i: lkB64(iv), c: lkB64(ct)}));
}
async function bioLogin() {
  const v = JSON.parse(localStorage.getItem('gp_bio') || 'null'); if (!v || bioLogin.busy) return;
  if (lkWait()) return;
  bioLogin.busy = true;
  lkMsg('Tempel jari lu…');
  try {
    const key = await bioSecret(unb64(v.id), unb64(v.s));
    const tok = new TextDecoder().decode(await crypto.subtle.decrypt({name: 'AES-GCM', iv: unb64(v.i)}, key, unb64(v.c)));
    lkIn(tok);
  } catch (e) {
    lkMsg(e.name === 'NotAllowedError' || e.name === 'AbortError' ? 'Sidik jari dibatalin. Ketuk tombol 👆 atau pakai kata sandi.'
      : e.name === 'OperationError' ? 'Sidik jari nggak cocok sama kunci di HP ini. Pakai kata sandi, lalu nyalain sidik jari lagi.'
      : e.message, e.name !== 'NotAllowedError' && e.name !== 'AbortError');
  } finally { bioLogin.busy = false; }
}
function renderAccount() {
  $('tokset').innerHTML = `<div class="setl">🔐 Akun & keamanan</div>
    <div class="seth">✅ Masuk sebagai <b>@${esc(lkUser())}</b>. Token GitHub disimpan terkunci pakai kata sandi, cuma di HP/browser ini.
      App terkunci sendiri kalau 5 menit nggak dipakai.</div>
    <div class="seth">👆 <b>Sidik jari:</b> ${bioOn() ? '✅ Nyala. Masuk cukup tempel jari; kata sandi tetap bisa dipakai.'
      : bioCan() ? 'Mati. Nyalain biar masuk cukup tempel jari, nggak usah ngetik kata sandi.' : 'Nggak bisa di browser/app ini (APK). Pakai app yang dipasang dari Chrome.'}</div>
    <div class="acts"><button class="act" id="aclock">🚪 Keluar</button><button class="act sec" id="acpass">✏️ Ganti kata sandi</button>
      ${bioOn() ? '<button class="act sec" id="acbio">👆 Matikan sidik jari</button>' : bioCan() ? '<button class="act" id="acbio">👆 Nyalain sidik jari</button>' : ''}
      <button class="act sec" id="actok">🔑 Ganti token</button></div>
    <div class="seth" style="margin-top:14px">Habis Keluar, masuk lagi cukup pakai kata sandi${bioOn() ? ' atau sidik jari' : ''}. Mau jual atau pinjemin HP? Hapus tokennya:</div>
    <div class="acts"><button class="act bad" id="acout">🗑️ Hapus token dari HP ini</button></div>`;
  $('aclock').onclick = lockNow;   // logging out keeps the encrypted token: back in with the password or a finger (owner, 1 Jan 2027)
  if ($('acbio')) $('acbio').onclick = async () => {
    if (bioOn()) { localStorage.removeItem('gp_bio'); toast('Sidik jari dimatikan'); renderAccount(); return; }
    try { await bioEnable(); toast('👆 Sidik jari nyala. Lain kali masuk cukup tempel jari.', 5000); }
    catch (e) { toast(e.name === 'NotAllowedError' ? 'Dibatalin' : e.message, 6000); }
    renderAccount();
  };
  $('acpass').onclick = () => lkShow('repass');
  $('actok').onclick = () => lkShow('retoken');
  $('acout').onclick = () => {
    if (!confirm('Hapus token dari HP ini? Lain kali harus masuk pakai token GitHub lagi, kata sandi dan sidik jari ikut kehapus. Kalau cuma mau logout, pakai tombol Keluar.')) return;
    ['gp_last', 'gp_vault', 'gp_bio', 'ghTok', 'gp_lkf', 'gp_lku'].forEach(k => localStorage.removeItem(k)); LOCKED = true; sessDrop(); sessionStorage.clear(); setTimeout(() => location.reload(), 150);
  };
}
// Locked after 5 minutes without a touch, in the app or away from it (owner, 23 Dec 2026: a quick look at another app must
// not lock it; the day before it locked at once). Never while something is being sent (WORK). The phone may freeze the
// timer in the background, so the time is checked again the moment the app comes back.
const AWAY = 5 * 6e4, lockIfOld = () => { if (!LOCKED && !WORK && Date.now() - TOUCHED >= AWAY) lockNow(); };
document.addEventListener('visibilitychange', () => {
  if (document.hidden) return sessSeen();
  if (RELOAD) location.reload();
  else if (LOCKED) { if (LK.mode === 'login' && bioOn() && bioCan()) bioLogin(); }
  else lockIfOld();
});
addEventListener('pageshow', lockIfOld);
addEventListener('pagehide', () => { if (!LOCKED) { sessSeen(); sessionStorage.setItem('gp_draft', drafts()); } });   // a refresh keeps what was typed
['pointerdown', 'keydown', 'wheel', 'touchmove'].forEach(t => addEventListener(t, () => { if (Date.now() - TOUCHED >= AWAY) lockIfOld(); TOUCHED = Date.now(); }, {passive: true, capture: true}));
setInterval(() => { lockIfOld(); sessSeen(); }, 10e3);
$('gear').onclick = () => { location.hash = location.hash === '#set' ? 'home' : 'set'; };

// ---- 🌐 English: the app is written in Indonesian; in English mode each piece of app text is swapped on screen.
// Video titles, comments, ideas and captions (the owner's own content) are left alone.
const LANG = setGet('lang') === 'en' ? 'en' : 'id';
const EN_PHRASES = [
  ['Target YPP', 'YPP goal'], ['Lagi ngejar', 'Working towards'], ['Perkiraan tembus:', 'Expected to reach:'], ['Views Shorts 90 hari', 'Shorts views, 90 days'],
  ['Upload publik 90 hari', 'Public uploads, 90 days'], ['belum bisa dihitung', 'cannot be estimated yet'], ['bagi hasil iklan (monetisasi)', 'ad revenue sharing (monetization)'],
  ['Titik penonton kabur', 'Where viewers drop off'], ['Titik kabur & analisa', 'Drop-off & analysis'], ['Analisa video', 'Analyze video'],
  ['Lagi rame di Indonesia', 'Trending in Indonesia'], ['Jadikan ide', 'Save as idea'], ['Topik lain (nggak cocok)', 'Other topics (not a fit)'], ['Masuk kotak ide', 'Saved to ideas'],
  ['Upload manual', 'Manual upload'], ['video dari HP / laptop', 'a video from your phone / laptop'], ['File video (.mp4, maks 95 MB)', 'Video file (.mp4, max 95 MB)'],
  ['Video panjang (lebih dari 3 menit): langsung diupload ke YouTube sebagai video biasa, bukan Shorts, dan nggak nunggu jadwal. Mau TikTok/Instagram atau jam lain? Tinggal ubah di bawah.',
   'Long video (over 3 minutes): uploaded to YouTube right away as a normal video, not a Short, without waiting for a slot. Want TikTok/Instagram or another time? Just change it below.'],
  ['Kirim ke antrean', 'Send to the queue'], ['Kapan diupload', 'When to upload'], ['Pilih jam', 'Pick a time'], ['Sekarang', 'Now'], ['Jam rame', 'Busy hour'],
  ['Kirim ke', 'Send to'], ['Judul YouTube', 'YouTube title'], ['Deskripsi YouTube', 'YouTube description'], ['(pisah koma)', '(comma separated)'],
  ['(kosong = sama dengan TikTok)', '(empty = same as TikTok)'], ['(#shorts ditambah otomatis kalau ≤ 3 menit)', '(#shorts added automatically if ≤ 3 minutes)'],
  ['Atur semua ke jam rame penonton', 'Move all to busy viewer hours'], ['Atur  ke jam rame penonton', 'Move to busy viewer hours'],
  ['Centang semua', 'Select all'], ['nggak diubah', 'not changed'], ['udah pas', 'already there'], ['nggak ada jam rame yang kosong', 'no free busy hour'],
  ['Jamnya baru aja lewat, udah gua hitung ulang. Cek lagi lalu Simpan.', 'That time just passed, so the times were worked out again. Check them, then Save.'],
  ['(dari views video lu + jam rame umum)', '(from your video views + usual busy hours)'],
  ['(jam rame umum penonton Indonesia; nanti ikut data views lu)', '(usual busy hours of Indonesian viewers; later from your views)'],
  ['Atau pilih jam sendiri di kartu.', 'Or pick your own time on the card.'], ['Jam rame:', 'Busy hours:'],
  ['Jam dipilih, tekan 💾 Simpan', 'Time picked, tap 💾 Save'], ['video ini sudah mulai diupload', 'this video has already started uploading'],
  ['video dijadwal ke jam rame ✅', 'videos scheduled at busy hours ✅'], [' · berubah ±1 menit lagi', ' · changes in about 1 minute'],
  ['Sambungkan ulang TikTok (halaman tiktok-callback) biar izin baca angka ikut:', 'Reconnect TikTok (tiktok-callback page) to grant the read scopes:'],
  ['Jam tonton & dibagikan YouTube: sambungkan ulang YouTube (izin baru "lihat YouTube Analytics").', 'YouTube watch time & shares: reconnect YouTube (new "view YouTube Analytics" permission).'],
  ['Jam tonton & dibagikan YouTube: aktifkan "YouTube Analytics API" di Google Cloud.', 'YouTube watch time & shares: turn on "YouTube Analytics API" in Google Cloud.'],
  ['Views & dibagikan Instagram: sambungkan ulang Instagram (izin baru "insights").', 'Instagram views & shares: reconnect Instagram (new "insights" permission).'],
  ['Angka TikTok belum terbaca. Daftar video dari catatan upload.', 'TikTok numbers not readable yet. Video list from the upload log.'],
  ['TikTok belum disambungkan. Daftar video dari catatan upload.', 'TikTok not connected. Video list from the upload log.'],
  ['izin TikTok kurang.', 'TikTok permission missing.'],
  ['YouTube belum disambungkan', 'YouTube not connected'],
  ['Instagram belum disambungkan', 'Instagram not connected'],
  ['angka dari', 'numbers from'],
  ['muncul setelah ada data 2 hari', 'appears after 2 days of data'],
  ['Muncul setelah ada minimal 4 video YouTube yang umurnya lewat 2 hari.', 'Appears once there are at least 4 YouTube videos older than 2 days.'],
  ['Rata-rata views video YouTube menurut jam upload', 'Average YouTube views by upload hour'],
  ['Makin banyak video, makin bisa dipercaya.', 'The more videos, the more reliable.'],
  ['Coba taruh jadwal antrean di jam ini (tab Upload).', 'Try scheduling the queue at this hour (Upload tab).'],
  ['Muncul setelah ada data 2 minggu (angkanya dicatat tiap hari).', 'Appears after 2 weeks of data (numbers are saved daily).'],
  ['upload ke', 'uploads to'], [' bisa gagal.', ' may fail.'],
  ['Sambungkan ulang', 'Reconnect'], ['sudah habis', 'has expired'], ['habis', 'expires in'], ['hari lagi', 'days'],
  ['Sambungan', 'Connection to'], ['putus', 'is broken'],
  ['Jam upload terbaik', 'Best upload hours'], ['Jam paling rame', 'Busiest hour'],
  ['Minggu ini vs minggu lalu', 'This week vs last week'], ['pengikut baru selama 7 hari.', 'new followers in 7 days.'], ['7 hari ini', 'last 7 days'], ['7 hari lalu', 'previous 7 days'],
  ['Pengikut per akun', 'Followers per account'], ['Subscriber baru', 'New subscribers'], ['Followers baru', 'New followers'], ['▲ baru', '▲ new'], ['/ 7 hari', '/ 7 days'],
  ['Tulis balasan lu sendiri…', 'Write your own reply…'], ['Kirim balasan', 'Send reply'], ['Tulis balasannya dulu ya', 'Write the reply first'],
  ['Link nggak bisa dikirim lewat sini', 'Links cannot be sent from here'], ['Balasan dikirim ✍️ muncul di sini sebentar lagi', 'Reply sent ✍️ it shows here shortly'],
  ['Balasan lu lagi dikirim… (±30 detik)', 'Sending your reply… (about 30 seconds)'], ['dari komentar', 'from comments'],
  ['Paling lama ditonton', 'Watched the longest'], ['Paling banyak ngasih subscriber', 'Brought the most subscribers'],
  ['Rata-rata bagian video yang ditonton (lebih dari 100% = diulang). Rata-rata channel:', 'Average share of the video watched (over 100% = replayed). Channel average:'],
  ['Lihat hook di video-video ini: itu yang bikin orang bertahan.', 'Look at the hooks in these videos: that is what keeps people watching.'],
  ['Retensi & subscriber per video', 'Retention & subscribers per video'], ['Muncul setelah YouTube Analytics tersambung.', 'Appears once YouTube Analytics is connected.'],
  ['Dari mana penonton YouTube (28 hari)', 'Where YouTube viewers come from (28 days)'],
  ['Feed Shorts besar = algoritma lagi dorong. Pencarian/hashtag besar = judul & hashtag ngaruh.', 'Big Shorts feed = the algorithm is pushing. Big search/hashtags = titles & hashtags matter.'],
  ['Feed Shorts', 'Shorts feed'], ['Pencarian YouTube', 'YouTube search'], ['Beranda & subscriber', 'Home & subscribers'], ['Halaman channel', 'Channel page'],
  ['Video terkait', 'Related videos'], ['Beranda / jelajah', 'Home / browse'], ['Link dari luar', 'External links'], ['Langsung / lainnya', 'Direct / other'],
  ['Halaman hashtag', 'Hashtag pages'], ['% ditonton', '% watched'],
  ['Ide dari komentar', 'Ideas from comments'], ['Balas komentar manual', 'Manual comment reply'], ['Pengingat', 'Reminders'],
  ['Selain target video, pengaturan ini cuma disimpan di HP/browser ini.', 'Except for the video targets, these settings are kept on this phone/browser only.'],
  ['Otomatis = ikut mode terang/gelap HP.', 'Auto = follows the phone\'s light/dark mode.'],
  ['Bahasa tulisan di app ini. Judul video & komentar tetap aslinya.', 'Language of the app text. Video titles & comments stay as they are.'],
  ['Jumlah video yang diproduksi tiap hari. Ganti sebelum jam', 'How many videos are made each day. Change it before'], ['biar kepakai buat video besok.', 'to use it for tomorrow\'s videos.'],
  ['✅ Tersimpan. Produksi ikut angka ini.', '✅ Saved. Production follows these numbers.'], ['⚠️ Belum tersimpan. Dicoba lagi otomatis.', '⚠️ Not saved yet. Trying again automatically.'], ['⏳ Menyimpan…', '⏳ Saving…'],
  ['Kurangi video short', 'Fewer Shorts'], ['Tambah video short', 'More Shorts'], ['Kurangi video panjang', 'Fewer long videos'], ['Tambah video panjang', 'More long videos'],
  ['Jumlah video short per hari', 'Shorts per day'], ['Jumlah video panjang per hari', 'Long videos per day'], ['Video short', 'Shorts'], ['Video panjang', 'Long videos'], ['video short', 'Shorts'], ['video panjang', 'long videos'], ['lagi hari ini.', 'more today.'],
  ['✅ Tersimpan di HP ini. Dipakai tombol ⚡, jadwal upload, kotak ide dan hapus balasan.', '✅ Saved on this phone. Used by ⚡, upload schedule, idea box and deleting replies.'],
  ['Belum ada. Tombol ⚡, jadwal upload, kotak ide dan hapus balasan bakal minta token pas dipakai.', 'Not set. ⚡, upload schedule, idea box and deleting replies will ask for it when used.'],
  ['YouTube, Instagram & Facebook = semua video. TikTok menyusul setelah review TikTok selesai.', 'YouTube, Instagram & Facebook = every video. TikTok follows once TikTok\'s review is done.'],
  ['Sambungan Facebook putus', 'Facebook connection broken'], ['upload ke Facebook bisa gagal.', 'uploads to Facebook may fail.'],
  ['Bikin token baru di Pengguna sistem (business.facebook.com), lalu ganti secret FB_PAGE_TOKEN di GitHub.', 'Make a new token under System users (business.facebook.com), then replace the FB_PAGE_TOKEN secret on GitHub.'],
  ['Tersimpan di repo. Pas lu minta bikin video, Claude ambil dari sini.', 'Saved in the repo. When you ask for a video, Claude picks from here.'],
  ['Ketik ide video yang kepikiran… (misal: kenapa kucing suka kardus?)', 'Type a video idea… (e.g. why do cats love boxes?)'],
  ['Angka diambil dari YouTube & Instagram tiap 10 menit, dan aplikasi ini mengecek data baru tiap menit.', 'Numbers are read from YouTube & Instagram every 10 minutes, and this app checks for new data every minute.'],
  ['Tombol ⚡, atur jadwal, ulangi upload, kotak ide dan hapus balasan butuh token GitHub sekali aja (izin Actions + Contents: Read and write), disimpan di HP ini saja.', '⚡, scheduling, retrying uploads, the idea box and deleting replies need a GitHub token once (Actions + Contents: Read and write), kept on this phone only.'],
  ['Antrean kosong: semua video sudah terupload', 'Queue empty: every video is uploaded'],
  ['Upload video ini sekarang ke YouTube, TikTok, Instagram, dan Facebook?', 'Upload this video to YouTube, TikTok, Instagram and Facebook now?'],
  ['Hapus token GitHub dari HP ini?', 'Remove the GitHub token from this phone?'],
  ['Tempel token GitHub (izin Actions: Read and write):', 'Paste a GitHub token (Actions: Read and write):'],
  ['butuh token GitHub (cukup sekali di HP/browser ini, disimpan di sini aja). Tempel token sekarang?', 'needs a GitHub token (once per phone/browser, kept here only). Paste it now?'],
  ['Token salah atau kedaluwarsa, sudah dihapus. Coba lagi lalu tempel token baru.', 'Wrong or expired token, removed. Try again and paste a new token.'],
  ['Workflow belum ada di main (perubahan app belum di-merge?)', 'Workflow not on main yet (app changes not merged?)'],
  ['cek izin token Actions: Read and write', 'check the token permission Actions: Read and write'],
  ['batas cek GitHub habis, simpan token biar lebih longgar', 'GitHub check limit reached, save a token for a higher limit'],
  ['batas cek GitHub habis, coba lagi nanti', 'GitHub check limit reached, try again later'],
  ['Data dicek ulang. Buat ambil angka baru saat itu juga, tekan ⚡ lagi lalu tempel token GitHub', 'Data rechecked. To fetch fresh numbers right now, press ⚡ again and paste a GitHub token'],
  ['Lagi ngambil angka terbaru… sekitar 30 detik', 'Fetching the latest numbers… about 30 seconds'],
  ['Angka terbaru udah masuk ✅', 'Latest numbers are in ✅'],
  ['Offline — nyambung lagi otomatis', 'Offline — reconnects automatically'],
  ['Grafik batang muncul setelah ada data 2 hari', 'The bar chart appears after 2 days of data'],
  ['muncul setelah ada data 2 hari', 'appears after 2 days of data'],
  ['sentuh batang buat lihat angkanya', 'touch a bar to see its number'],
  ['sentuh grafik buat lihat angkanya', 'touch the chart to see the numbers'],
  ['Format gilir yang belum dipakai di 6 video terakhir', 'Rotation formats not used in the last 6 videos'],
  ['Coba bikin lagi, tapi jangan dua kali berturut-turut', 'Make another, but not twice in a row'],
  ['Rata-rata views per video YouTube', 'Average views per YouTube video'],
  ['Belum ada video YouTube dengan angka views', 'No YouTube videos with view counts yet'],
  ['Belum ada ide. Ketik di atas, nanti muncul di sini', 'No ideas yet. Type above and they appear here'],
  ['Disalin 👍 Tempel di kolom komentar videonya, lalu sematkan', 'Copied 👍 Paste it as a comment on the video, then pin it'],
  ['Upload diulang ✅ Hasilnya muncul di tab Upload (sekitar 2–5 menit', 'Upload retried ✅ The result shows in the Upload tab (about 2–5 minutes'],
  ['Upload dimulai 🚀 hasilnya muncul di sini', 'Upload started 🚀 the result shows here'],
  ['Jadwal dibatalkan, video tetap di antrean', 'Schedule cancelled, the video stays in the queue'],
  ['Waktunya tiba, nunggu giliran (dicek tiap 15 menit)', 'Time reached, waiting for its turn (checked every 15 minutes)'],
  ['Upload lagi jalan. Tombol nyala lagi kalau udah selesai', 'An upload is running. The button comes back when it is done'],
  ['Ada upload yang lagi jalan…', 'An upload is running…'],
  ['Tes dikirim, muncul dalam ±30 detik', 'Test sent, shows in about 30 seconds'],
  ['Notifikasi nyala ✅ Notif tes bakal muncul sebentar lagi', 'Notifications on ✅ A test notification arrives shortly'],
  ['Matikan notifikasi di HP ini? Laporan balik lewat Telegram', 'Turn off notifications on this phone? Reports go back to Telegram'],
  ['Izin notifikasi belum dikasih. Tekan lagi lalu pilih "Izinkan"', 'Notification permission not given. Tap again and choose "Allow"'],
  ['Kunci notifikasi belum siap, coba lagi sebentar lagi', 'Notification key not ready, try again shortly'],
  ['Nyiapin notifikasi… (pertama kali bisa ±1 menit', 'Setting up notifications… (the first time can take about 1 minute'],
  ['Mati. Laporan masih lewat Telegram', 'Off. Reports still go through Telegram'],
  ['Nyala di HP ini. Laporan upload, komentar, dan angka naik masuk sebagai notifikasi, bukan Telegram', 'On for this phone. Upload reports, comments and rising numbers arrive as notifications, not Telegram'],
  ['Nyalakan notifikasi app: laporan upload, komentar yang dilewati bot, dan angka naik langsung muncul di HP', 'Turn on app notifications: upload reports, comments the bot skipped and rising numbers show up on the phone'],
  ['Biar nggak numpuk di Telegram', 'So Telegram does not pile up'],
  ['Balasan lagi dihapus… (±30 detik', 'Deleting the reply… (about 30 seconds'],
  ['Hapus balasan bot ini dari', 'Delete this bot reply from'],
  ['Belum ada catatan komentar', 'No comment log yet'],
  ['Belum ada catatan upload', 'No upload log yet'],
  ['Video diupload lewat uploader', 'Videos uploaded by the uploader'],
  ['Belum ke semua platform', 'Not on every platform yet'],
  ['video gagal ke sebagian platform', 'video failed on some platforms'],
  ['Buka tab Upload buat ulangi →', 'Open the Upload tab to retry →'],
  ['Cuma platform yang gagal yang diupload ulang; yang udah ✅ nggak diulang.', 'Only the failed platform is uploaded again; the ✅ ones are left alone.'],
  ['Ulangi yang gagal', 'Retry the failed ones'],
  ['Ulangi semua', 'Retry all'],
  ['Belum ke semua platform', 'Not on every platform yet'],
  ['Lihat alasan gagal (log)', 'See why it failed (log)'],
  ['Menunggu, belum dijadwal', 'Waiting, not scheduled'],
  ['Belum selesai, nanti muncul sendiri', 'Not finished, it will show up by itself'],
  ['Waktu tonton YouTube', 'YouTube watch time'],
  ['Grafik harian YouTube', 'YouTube daily chart'],
  ['Komentar & balasan bot', 'Comments & bot replies'],
  ['Komentar dibalas otomatis', 'Comments answered automatically'],
  ['Hasil upload terakhir', 'Latest upload results'],
  ['Antrean & jadwal', 'Queue & schedule'],
  ['Status otomatis', 'Automation status'],
  ['Kotak ide video', 'Video idea box'],
  ['Format paling disukai', 'Most liked formats'],
  ['Paling laku sekarang', 'Doing best now'],
  ['Video terbaik 7 hari terakhir', 'Best videos of the last 7 days'],
  ['Upload semua platform', 'Upload to every platform'],
  ['Statistik dashboard', 'Dashboard stats'],
  ['Auto-balas komentar', 'Comment auto-reply'],
  ['Hapus balasan bot', 'Delete bot reply'],
  ['Caption draf TikTok', 'TikTok draft caption'],
  ['Target video per hari', 'Videos per day target'],
  ['Ukuran tulisan', 'Text size'],
  ['Tinggal disalin', 'Ready to copy'],
  ['Simpan jadwal', 'Save schedule'],
  ['Batalkan jadwal', 'Cancel schedule'],
  ['Upload sekarang', 'Upload now'],
  ['Simpan ide', 'Save idea'],
  ['Ketik idenya dulu ya', 'Type the idea first'],
  ['Hapus ide ini?', 'Delete this idea?'],
  ['Jadwal disimpan', 'Schedule saved'],
  ['Ganti token', 'Change token'],
  ['Simpan token', 'Save token'],
  ['Hapus token', 'Remove token'],
  ['Token GitHub', 'GitHub token'],
  ['Buka versi web', 'Open the web version'],
  ['Dashboard Upload', 'Upload dashboard'],
  ['Notifikasi app', 'App notifications'],
  ['Nyalakan notifikasi', 'Turn on notifications'],
  ['Notifikasi dimatikan', 'Notifications off'],
  ['Gagal nyalain notifikasi', 'Could not turn on notifications'],
  ['Balasan udah dihapus', 'Reply deleted'],
  ['Hapus balasan', 'Delete reply'],
  ['Lagi dihapus…', 'Deleting…'],
  ['Lagi diupload…', 'Uploading…'],
  ['Mulai diupload', 'Upload started'],
  ['lagi disimpan…', 'saving…'],
  ['Nyiapin mesin upload… biasanya ±1 menit', 'Getting the uploader ready… usually about 1 minute'], ['Nyiapin mesin upload…', 'Getting the uploader ready…'],
  ['Ngirim perintah…', 'Sending the request…'], ['Lagi ngirim ke', 'Sending to'], ['Berhasil, lagi dicatat…', 'It worked, saving the result…'],
  ['Belum berhasil, lagi nyatet alasannya…', 'Not yet, saving the reason…'], ['belum berhasil, cek kartunya', 'did not work yet, see its card'],
  ['Barusan dicoba', 'Just tried at'], ['kata TikTok drafnya masih penuh', 'TikTok says the drafts are still full'], ['berhasil ke', 'worked on'], ['Cek inbox TikTok', 'Check your TikTok inbox'],
  ['Hasilnya muncul di sini, biasanya ±1 menit', 'The result shows here, usually in about 1 minute'],
  ['Perubahan ide belum kesimpan, coba lagi', 'The idea change was not saved, try again'],
  ['Dilewati bot', 'Skipped by the bot'],
  ['udah disalin', 'copied'],
  ['Gagal memuat antrean', 'Could not load the queue'],
  ['Gagal memuat', 'Could not load'],
  ['Memuat jadwal…', 'Loading schedule…'],
  ['Memuat…', 'Loading…'],
  ['Total pengikut', 'Total followers'],
  ['TikTok belum terbaca', 'TikTok not readable yet'],
  ['Per akun', 'Per account'],
  ['Jam tonton', 'Watch time'],
  ['Dibagikan', 'Shares'],
  ['Video diupload', 'Videos uploaded'],
  ['Upload terakhir', 'Last upload'],
  ['Upload tercatat', 'Uploads logged'],
  ['Profil TikTok', 'TikTok profile'],
  ['Target hari ini tercapai', 'Today\'s target reached'],
  ['hari ini', 'today'],
  ['Lihat tabel', 'Show table'],
  ['post terbaru', 'latest posts'],
  ['video terbaru', 'latest videos'],
  ['belum terbaca', 'not readable yet'],
  ['belum pernah jalan', 'never ran'],
  ['tidak terbaca', 'unreadable'],
  ['belum ada data', 'no data yet'],
  ['tanpa judul', 'untitled'],
  ['Belum ada video', 'No videos yet'],
  ['Belum ada upload', 'No uploads yet'],
  ['Sumber:', 'Source:'],
  ['data telat ±2 hari', 'data lags about 2 days'],
  ['selisih total views harian', 'daily change of total views'],
  ['tertinggi', 'highest'],
  ['Diperbarui', 'Updated'],
  ['Pengaturan', 'Settings'],
  ['Tampilan', 'Appearance'],
  ['Otomatis', 'Auto'],
  ['Terang', 'Light'],
  ['Gelap', 'Dark'],
  ['Bahasa', 'Language'],
  ['Besar', 'Large'],
  ['Ringkasan', 'Overview'],
  ['Komentar', 'Comments'],
  ['Terbaik', 'Best'],
  ['Selesai', 'Done'],
  ['sukses', 'success'],
  ['ada yang gagal', 'something failed'],
  ['Kunci PIN', 'PIN lock'], ['Masukin PIN yang sekarang', 'Enter your current PIN'], ['Masukin PIN', 'Enter PIN'], ['Bikin PIN baru', 'Create a new PIN'],
  ['Ketik sekali lagi buat ngecek', 'Type it once more to confirm'], ['PIN nggak sama. Ulangi bikin PIN baru', 'PINs do not match. Create it again'],
  ['Kebanyakan salah.', 'Too many wrong tries.'], ['PIN salah', 'Wrong PIN'], ['Coba lagi', 'Try again'], ['(4 angka)', '(4 digits)'],
  ['Lupa PIN?', 'Forgot PIN?'], ['Nyalakan PIN', 'Turn on PIN'], ['Kunci sekarang', 'Lock now'], ['Ganti PIN', 'Change PIN'], ['Matikan PIN', 'Turn off PIN'],
  ['Aman, nggak ada komentar yang perlu lu jawab.', 'All good, no comment needs your answer.'], ['Arsip komentar', 'Comment archive'], ['Hapus balasan di', 'Delete the reply on'],
  ['Hapus semua arsip', 'Delete the whole archive'], ['Arsip jawaban', 'Answer archive'], ['Jawaban dihapus', 'Answer deleted'], ['jawaban di arsip? Jawaban terbaru tetap ada.', 'answers in the archive? The newest one stays.'],
  ['App terkunci sendiri kalau 5 menit nggak dipakai.', 'The app locks itself after 5 minutes without use.'],
  ['Ngirim video lewat GitHub… jangan tutup app', 'Sending the video through GitHub… keep the app open'], ['Ngirim video… jangan tutup app', 'Sending the video… keep the app open'],
  ['Berkala · 15 mnt', 'Every 15 min'], ['Berkala · 3 jam', 'Every 3 hours'], ['Data terbaru dari database,', 'Latest data from the database,'], ['Angka platform terakhir diambil', 'Platform numbers last fetched'], ['(tiap 15 menit)', '(every 15 minutes)'],
  ['Database lagi nggak bisa dihubungi. Belum ada yang berubah, coba lagi sebentar.', 'The database cannot be reached. Nothing was changed, try again shortly.'], ['Database lagi nggak bisa dihubungi, ini data dari Git.', 'The database cannot be reached, this is from Git.'],
  ['TikTok nunggu: draf lu udah penuh (maks 5)', 'TikTok is waiting: your drafts are full (max 5)'], ['Draf TikTok penuh:', 'TikTok drafts are full:'], ['video nunggu', 'videos waiting'],
  ['Posting atau hapus draf di inbox TikTok, nanti masuk satu-satu dari yang paling atas.', 'Post or delete drafts in your TikTok inbox; they then go in one by one from the top.'], ['Kalau didiemin, tempat kosong paling lambat', 'If you leave it, there is room at the latest'],
  ['Nunggu dari', 'Waiting since'], ['enaknya tayang sampai', 'best posted by'], ['momennya udah lewat', 'its moment has passed'], ['barusan dicoba', 'just tried at'], ['masih penuh', 'still full'], ['Duluin', 'Move to top'], ['Paling dulu', 'First in line'], ['Lewati TikTok buat video ini? Di TikTok nggak bakal diupload, platform lain nggak berubah.', 'Skip TikTok for this video? It will not be uploaded to TikTok; the other platforms stay as they are.'], ['Lewati TikTok', 'Skip TikTok'],
  ['Video ini masuk TikTok paling dulu', 'This video goes to TikTok first'], ['TikTok dilewati buat video ini', 'TikTok is skipped for this video'], ['Facebook lagi dibatasi:', 'Facebook is limited:'], ['Kebanyakan posting dalam sehari. Diulang sendiri satu-satu dengan jeda', 'Too many posts in a day. Sent again one by one, with a pause'], ['paling cepat', 'earliest'], ['Lu nggak perlu ngapa-ngapain.', 'Nothing for you to do.'], ['Coba Facebook sekarang', 'Try Facebook now'], ['Posting atau hapus draf di inbox TikTok.', 'Post or delete drafts in your TikTok inbox.'], ['Dicoba lagi sendiri', 'Tried again by itself'],
  ['TikTok nunggu: server TikTok lagi gangguan', 'TikTok is waiting: its server has a problem'], ['server TikTok masih gangguan', 'the TikTok server still has a problem'], ['Videonya belum dikirim ke TikTok.', 'The video was not sent to TikTok yet.'], ['Coba sekarang', 'Try now'], [', lalu tiap 30 menit.', ', then every 30 minutes.'], ['Platform lain udah beres.', 'The other platforms are done.'], ['Udah diposting, coba sekarang', 'Posted them, try now'],
  ['File videonya udah terhapus otomatis (lewat 30 hari).', 'The video file was deleted automatically (over 30 days old).'], ['Jadwalnya lewat dari batas simpan 30 hari. Pilih jam yang lebih cepat.', 'The time is past the 30-day storage limit. Pick an earlier one.'],
  ['File video kehapus otomatis hari ini', 'The video file is deleted automatically today'], ['File video kehapus otomatis', 'The video file is deleted automatically in'], ['hari lagi. Upload sebelum itu.', 'days. Upload it before then.'], ['. Upload sebelum itu.', '. Upload it before then.'],
  ['Waktunya tiba · nunggu giliran', 'Time reached · waiting its turn'],
  ['✅ Nyala. App minta PIN tiap dibuka lagi atau ditinggal 5 menit.', '✅ On. The app asks for the PIN when reopened or after 5 minutes away.'],
  ['Mati. Nyalakan biar app cuma bisa dibuka pakai PIN 4 angka.', 'Off. Turn it on so the app only opens with a 4-digit PIN.'],
  ['🔒 PIN disimpan. App bakal minta PIN tiap dibuka.', '🔒 PIN saved. The app will ask for it each time it opens.'], ['PIN dimatikan', 'PIN turned off'],
  ['PERLU AKSI', 'NEEDS ACTION'], ['TERJADWAL', 'SCHEDULED'], ['CAPTION TIKTOK', 'TIKTOK CAPTION'], ['Salin caption TikTok', 'Copy TikTok caption'], ['Udah disalin', 'Copied'],
  ['Masih ada', 'There are'], ['caption lagi, muncul setelah yang di atas dihapus.', 'more captions, shown once those above are removed.'],
  ['Disalin 👍 Tempel di caption TikTok, lalu posting.', 'Copied 👍 Paste it as the TikTok caption, then post.'], ['SELESAI HARI INI', 'DONE TODAY'],
  ['Aman, nggak ada upload yang gagal.', 'All good, no failed uploads.'], ['Belum ada yang selesai hari ini.', 'Nothing finished today yet.'],
  ['Riwayat upload & status otomatis', 'Upload history & automation status'], ['Lihat semua riwayat', 'See full history'],
  ['Lihat alasan gagal', 'See why it failed'], ['Belum ke semua platform', 'Not on every platform yet'], ['Belum dijadwal', 'Not scheduled'],
  ['Lagi diupload…', 'Uploading…'], ['Mulai diupload', 'Upload started'], ['Waktunya tiba · dicek tiap 15 mnt', 'Time reached · checked every 15 min'],
  ['Simpan token GitHub (di atas) buat ubah jam / upload sekarang.', 'Save a GitHub token (above) to change the time / upload now.'],
  ['gagal ke', 'failed on'], ['lihat teks', 'show text'], ['Hari ini', 'Today'], ['Besok', 'Tomorrow'],
  ['Gagal', 'Failed'],
  ['gagal', 'failed'],
  ['dilewati', 'skipped'],
  ['jalan', 'running'],
  ['Salin', 'Copy'],
  ['Masuk pakai sidik jari', 'Log in with fingerprint'], ['Tempel jari lu…', 'Touch the sensor…'], ['Nyalain sidik jari', 'Turn on fingerprint'], ['Matikan sidik jari', 'Turn off fingerprint'], ['Sidik jari', 'Fingerprint'],
  ['Masih melek, bro?', 'Still up, bro?'], ['Pagi, bro', 'Morning, bro'], ['Siang, bro', 'Afternoon, bro'], ['Sore, bro', 'Afternoon, bro'], ['Malam, bro', 'Evening, bro'],
  ['Masuk ke Pantau GP', 'Log in to Pantau GP'], ['Masuk sebagai', 'Logged in as'], ['Token GitHub disimpan terkunci pakai kata sandi, cuma di HP/browser ini.', 'The GitHub token is kept locked with your password, on this phone/browser only.'], ['App minta kata sandi tiap dibuka lagi atau ditinggal 5 menit.', 'The app asks for the password when reopened or after 5 minutes away.'], ['Masuk', 'Log in'], ['Akun', 'Account'], ['Kata sandi sekarang', 'Current password'],
  ['Bikin kata sandi (min. 8 karakter)', 'Create a password (min. 8 characters)'], ['Ulangi kata sandi baru', 'Repeat the new password'], ['Ulangi kata sandi', 'Repeat the password'],
  ['Kata sandi baru (min. 8 karakter)', 'New password (min. 8 characters)'], ['Kata sandi', 'Password'], ['Token GitHub', 'GitHub token'],
  ['Lupa kata sandi?', 'Forgot password?'], ['Ganti kata sandi', 'Change password'], ['Ganti token GitHub', 'Change GitHub token'], ['Ganti token', 'Change token'],
  ['Kunci sekarang', 'Lock now'], ['Hapus token dari HP ini', 'Delete the token from this phone'], ['Habis Keluar, masuk lagi cukup pakai kata sandi', 'After logging out you only need your password'], ['atau sidik jari', 'or fingerprint'], ['Mau jual atau pinjemin HP? Hapus tokennya:', 'Selling or lending this phone? Delete the token:'], ['Keluar', 'Log out'], ['Akun & keamanan', 'Account & security'],
  ['Kata sandi salah', 'Wrong password'], ['Kata sandi nggak sama', 'Passwords do not match'], ['Kata sandi minimal 8 karakter', 'The password needs at least 8 characters'],
  ['Kebanyakan salah. Coba lagi', 'Too many wrong tries. Try again in'], ['Bukan lu? App ini cuma bisa dibuka pemilik channel.', 'Not you? Only the channel owner can open this app.'],
  ['Membuka…', 'Opening…'], ['Ngecek…', 'Checking…'], ['Simpan', 'Save'], ['hilang sendiri 30 menit setelah disalin', 'goes away 30 minutes after copying'], ['Caption dihapus 🗑️', 'Caption removed 🗑️'], ['Hapus', 'Delete'],
  ['Diupload', 'Uploads'],
  ['Kurang', 'Need'],
  ['lagi buat target', 'more for the target'],
  ['Buka ↗', 'Open ↗'],
  ['Tanya apa aja soal channel lu. AI jawab pakai angka asli channel, ±1 menit.', 'Ask anything about your channel. The AI answers from its real numbers, ±1 minute.'],
  ['Tanya AI', 'Ask AI'], ['Tanya', 'Ask'], ['Misal: kenapa views minggu ini turun?', 'E.g. why did views drop this week?'],
  ['Kenapa views minggu ini naik/turun?', 'Why did views go up/down this week?'], ['Format apa yang harus gua bikin besok?', 'Which format should I make tomorrow?'],
  ['Jam upload paling bagus kapan?', 'What is the best upload time?'], ['Video mana yang paling layak dicontoh?', 'Which video is worth copying?'],
  ['Kapan kira-kira tembus 500 subscriber?', 'When will I reach 500 subscribers?'], ['AI lagi mikir… ±1 menit', 'AI is thinking… ±1 minute'],
  ['Pertanyaan sebelumnya', 'Earlier questions'], ['Pertanyaan & jawaban kesimpen di repo (publik). Jangan nulis hal rahasia.', 'Questions & answers are saved in the (public) repo. Do not write anything secret.'],
  ['Selesai, arsipkan', 'Done, archive it'], ['Arsip rapor', 'Report archive'], ['Rapor dihapus', 'Report deleted'], ['Rapor masuk arsip', 'Report archived'], ['rapor di arsip?', 'reports in the archive?'],
  ['Nggak ada rapor baru. Yang berikutnya dibikin otomatis tiap', 'No new report. The next one is made every'], ['tiap Senin', 'every Monday'], ['otomatis tiap Minggu', 'automatically every Sunday'],
  ['Rapor mingguan AI', 'AI weekly report'], ['Yang jalan', 'What worked'], ['Yang kurang', 'What did not'], ['Saran minggu depan', 'Tips for next week'],
  ['Bikin rapor sekarang', 'Make a report now'], ['Lagi dibikin… ±1 menit', 'Being made… ±1 minute'], ['Rapor terakhir gagal:', 'The last report failed:'],
  ['Belum ada rapor. Dibikin otomatis tiap', 'No report yet. Made every'], ['(plus notifikasi), atau pencet tombol di bawah.', '(with a notification), or press the button below.'], ['(plus notifikasi).', '(with a notification).'],
  ['Bikinin teks pakai AI', 'Write the texts with AI'], ['Topik video, misal: kenapa kucing suka kardus', 'Video topic, e.g. why cats love boxes'],
  ['Isi judul, deskripsi, tags & caption', 'Fill title, description, tags & captions'], ['AI lagi nulis… ±1 menit', 'AI is writing… ±1 minute'],
  ['Format di bawah ikut dipakai kalau udah dipilih. Cek lagi faktanya sebelum kirim.', 'The format below is used if chosen. Check the facts before sending.'],
  ['Udah diisi. Baca lagi & cek faktanya sebelum kirim ke antrean.', 'Filled in. Read it again & check the facts before queueing.'], ['Ketik dulu topik videonya.', 'Type the video topic first.'],
  ['Rencana dari AI', 'AI plan'], ['AI lagi ngembangin ide ini… ±1 menit', 'AI is developing this idea… ±1 minute'], ['Kembangin pakai AI', 'Develop with AI'],
  ['Judul:', 'Title:'], ['Cek dulu:', 'Check first:'],
  ['Cari judul, caption, format…', 'Search title, caption, format…'], ['Hapus pencarian', 'Clear search'], ['Cari video', 'Search videos'],
  ['Halaman sebelumnya', 'Previous page'], ['Halaman berikutnya', 'Next page'], ['Halaman video', 'Video pages'],
  ['video cocok', 'videos match'], ['semua platform', 'all platforms'], ['Nggak ada video yang cocok sama', 'No video matches'],
  ['Coba kata lain', 'Try other words'], ['atau cari di 🏆 Terbaik buat semua platform', 'or search in 🏆 Best for every platform'],
  ['Mantap.', 'Nice.'],
];
const EN_EXACT = {'Batal': 'Cancel', 'Ide': 'Ideas', 'Udah': 'Done', 'Balikin': 'Restore', 'Tahan': 'Hold', 'Udah dibikin': 'Made', 'batal': 'cancelled',
                  'Subscriber': 'Subscribers', 'Normal': 'Normal', 'Video': 'Videos', 'Upload': 'Upload', 'Lainnya': 'Other', 'Post': 'Posts', 'Profil': 'Profile', 'Semua': 'All'};
const EN_RX = [[/Halaman (\d+) dari (\d+) · video (\d+)–(\d+) dari ([\d.,]+)/g, 'Page $1 of $2 · videos $3–$4 of $5'], [/^Halaman (\d+)$/g, 'Page $1'], [/Try again (\d+) detik/g, 'Try again in $1 s'], [/🔁 Ulangi (YouTube|TikTok|Instagram|Facebook)( aja)?/g, '🔁 Retry $1$2'], [/(YouTube|TikTok|Instagram|Facebook) aja\b/g, '$1 only'], [/(\d+) mnt lalu/g, '$1 min ago'], [/(\d+) jam lalu/g, '$1 h ago'], [/(\d+) hari lalu/g, '$1 d ago'],
  [/(\d[\d.,]*) rb\b/g, '$1K'], [/(\d[\d.,]*) jt\b/g, '$1M'], [/(\d[\d.,]*) jam\b/g, '$1 h'], [/(\d+) hari\b/g, '$1 days'],
  [/(\d+) video\b/g, '$1 videos'], [/\bbelum$/g, 'not yet'], [/\bdalam (\d+) hari\b/g, 'in $1 days'], [/\brata-rata\b/g, 'avg'], [/\/hari\b/g, '/day'], [/\bGrafik\b/g, 'Chart']];
const EN_SORTED = EN_PHRASES.slice().sort((a, b) => b[0].length - a[0].length);
function tr(t) {
  if (LANG !== 'en' || !t || !/[a-z]/i.test(t)) return t;
  const k = t.trim(); if (EN_EXACT[k]) return t.replace(k, EN_EXACT[k]);
  let o = t; for (const [a, b] of EN_SORTED) if (o.includes(a)) o = o.split(a).join(b);
  for (const [rx, b] of EN_RX) o = o.replace(rx, b);
  return o;
}
const KEEP = '.t,.up-v,.q,.re,.who,.pintx,.tx,.n,textarea,input,script,style,.tip';   // the owner's own content: never translated
function trTree(root) {
  if (LANG !== 'en') return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {acceptNode: n => n.parentElement?.closest(KEEP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT});
  for (let n; (n = w.nextNode());) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  (root.querySelectorAll ? root.querySelectorAll('[placeholder],[aria-label],[title]') : []).forEach(el => ['placeholder', 'aria-label', 'title'].forEach(a => {
    const v = el.getAttribute(a); if (v) { const t2 = tr(v); if (t2 !== v) el.setAttribute(a, t2); } }));
}
if (LANG === 'en') {
  const _c = window.confirm.bind(window), _p = window.prompt.bind(window);
  window.confirm = m => _c(tr(m)); window.prompt = (m, d) => _p(tr(m), d);
  new MutationObserver(ms => { for (const m of ms) {
    if (m.type === 'characterData') { const v = tr(m.target.nodeValue); if (v !== m.target.nodeValue && !m.target.parentElement?.closest(KEEP)) m.target.nodeValue = v; }
    else m.addedNodes.forEach(n => n.nodeType === 3 ? (!n.parentElement?.closest(KEEP) && (n.nodeValue = tr(n.nodeValue))) : n.nodeType === 1 && trTree(n));
  } }).observe(document.body, {childList: true, subtree: true, characterData: true});
  trTree(document.body);
}

if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('monitor-sw.js').catch(() => {});
// the header's real height (it changes with the phone's notch and font size) sets where the content starts
const fitTop = () => document.documentElement.style.setProperty('--toph', $('top').offsetHeight + 'px');
new ResizeObserver(fitTop).observe($('top')); fitTop();
function appStart() {   // right after login
  const dr = JSON.parse(sessionStorage.getItem('gp_draft') || '{}'); sessionStorage.removeItem('gp_draft');
  for (const id of DRAFTS) if (dr[id] && !$(id).value) $(id).value = dr[id];
  showLast(); fitTop(); show(location.hash.slice(1)); renderVideo(); paintSrc(); renderPush(); load(); aiRender(); aiLoad(true);
  setInterval(() => { if (!busy && !document.hidden) load(); }, POLL);
  setInterval(() => { if (!document.hidden && location.hash === '#upload') loadQueue(); }, 60e3);
  setInterval(() => DATA && stamp(), 30e3);
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && !busy) load(); });
window.addEventListener('online', () => load());
sessResume().then(ok => ok || lkShow(localStorage.getItem('gp_vault') ? 'login' : 'setup')); cfg();   // the switches are ready before the password is
