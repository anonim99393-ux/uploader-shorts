// gp-api (Cloudflare Worker): the only door to the gp-video bucket and the gp-db database for whoever has GP_API_KEY
// (tools/post_all.sh, tools/gp_db.py). Without that secret every request is refused. No raw SQL comes in, only these:
//   GET  /health                          -> {"ok": true}
//   PUT  /video/<git blob id>/<name>.mp4  -> stores queue/<git blob id>/<name>.mp4; R2 checks the bytes (X-Content-Sha256)
//   POST /claim   {content_id, platform, video, run_id, force}   before an upload; one winner per video + platform
//   POST /result  {content_id, platform, repost_no, run_id, ok, link, error, format, publish_at}   after it
//   POST /sync    copies of the Git branches (tools/gp_db.py sync); only the parts that are sent are touched
//   GET  /dump    everything in the database (tools/gp_db.py check compares it with Git)
//   GET  /queue   the waiting videos (the scheduler)
//   GET  /ready   ok only when the database really answers      GET /posted?content_id=<id>  where this video is already up
//   POST /delta   {rows: {table: [...]}, del: {table: [...]}}: only what one workflow changed (once Git is let go:
//                 "git_write": false in cloud/config.json; /sync is then refused, a stale Git copy must not come back)
// The app (app.html) has no key: POST /login {token} asks GitHub whether that token's user runs the repo, and answers
// with a pass for 12 hours that opens only PUT /video and these. The GitHub token is not stored or logged:
//   GET  /app?stats=<updated_at>&trends=<updated_at>   all the app shows, in the shapes of the Git files
//   GET  /app/ai  the AI's answers
//   POST /app/queue {edits: [{video, post_at | start, edited}]} or {add: {...}}      POST /app/state {captions, target, target_long}   POST /app/tiktok {video, action: first | skip}
//   POST /app/ideas {action: add, text} or {action: done | undo | delete, id}   the idea box; answers with the whole box
// Videos cannot be read, listed or deleted here.
const REPO = 'anonim99393-ux/uploader-shorts', APP = 'https://anonim99393-ux.github.io';
const CORS = {'Access-Control-Allow-Origin': APP, 'Access-Control-Allow-Methods': 'GET, POST, PUT', 'Vary': 'Origin',
  'Access-Control-Allow-Headers': 'authorization, content-type, x-content-sha256', 'Access-Control-Max-Age': '86400'};
const json = (status, body) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const sha = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const cut = (v, n) => v == null || v === '' ? null : String(v).slice(0, n);
const PLATFORMS = ['youtube', 'tiktok', 'instagram', 'facebook'];

async function allowed(req, key) {
  const got = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  return !!key && key.length >= 32 && crypto.subtle.timingSafeEqual(await sha(got), await sha(key));
}

// ---- the app's pass: "<expires>.<HMAC>", made from GP_API_KEY (a new key ends every pass) ----
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
async function sign(env, exp) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.GP_API_KEY), {name: 'HMAC', hash: 'SHA-256'}, false, ['sign']);
  return hex(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode('app:' + exp)));
}
async function passOk(req, env) {
  const m = (req.headers.get('Authorization') || '').match(/^Bearer (\d{13})\.([0-9a-f]{64})$/);
  return !!m && +m[1] > Date.now() && !!env.GP_API_KEY && crypto.subtle.timingSafeEqual(await sha(m[2]), await sha(await sign(env, m[1])));
}
async function login(req, env) {
  const t = String((await req.json().catch(() => ({})))?.token || '');
  if (!env.GP_API_KEY || !/^(github_pat_|ghp_|gho_|ghu_)[A-Za-z0-9_]{20,255}$/.test(t)) return json(401, {error: 'unauthorized'});
  const r = await fetch('https://api.github.com/repos/' + REPO, {headers: {Authorization: 'Bearer ' + t, Accept: 'application/vnd.github+json', 'User-Agent': 'gp-api'}});
  if (!r.ok || (await r.json()).permissions?.admin !== true) return json(r.status >= 500 ? 502 : 401, {error: 'unauthorized'});
  const exp = Date.now() + 12 * 36e5;
  return json(200, {pass: exp + '.' + await sign(env, exp), exp});
}

async function putVideo(req, env, m) {
  const sha256 = req.headers.get('X-Content-Sha256') || '', size = +req.headers.get('Content-Length');
  if (!/^[0-9a-f]{64}$/.test(sha256)) return json(400, {error: 'X-Content-Sha256 missing'});
  if (!size || size > 99e6) return json(413, {error: 'size must be 1 byte to 99 MB'});
  try {
    const o = await env.VIDEOS.put(`queue/${m[1]}/${m[2]}`, req.body, {sha256, httpMetadata: {contentType: 'video/mp4'}});
    return json(200, {key: o.key, size: o.size});
  } catch (e) { return json(400, {error: 'not stored: ' + e.message}); }
}

const badUpload = b => !/^[0-9a-f]{40}$/.test(b.content_id || '') || !PLATFORMS.includes(b.platform) || !b.run_id;

// Anti-double: UNIQUE (content_id, platform, repost_no) lets exactly one caller in. A failed upload may be claimed
// again; a posted one, or one still claimed (running, or it died half-way), may not. force = the owner wants it again.
async function claim(db, b) {
  if (badUpload(b) || !b.video) return json(400, {error: 'bad claim'});
  const head = 'INSERT INTO post_log (content_id, platform, repost_no, video, status, run_id, at) ';
  const row = b.force
    ? await db.prepare(head + `SELECT ?1, ?2, COALESCE(MAX(repost_no) + 1, 0), ?3, 'claimed', ?4, ?5 FROM post_log
        WHERE content_id = ?1 AND platform = ?2 RETURNING repost_no`).bind(b.content_id, b.platform, b.video, b.run_id, now()).first()
    : await db.prepare(head + `VALUES (?1, ?2, 0, ?3, 'claimed', ?4, ?5) ON CONFLICT (content_id, platform, repost_no) DO UPDATE
        SET status = 'claimed', video = excluded.video, run_id = excluded.run_id, at = excluded.at, error = NULL
        WHERE post_log.status = 'failed' RETURNING repost_no`).bind(b.content_id, b.platform, b.video, b.run_id, now()).first();
  if (row) return json(200, {ok: true, repost_no: row.repost_no});
  return json(200, {ok: false, ...await db.prepare('SELECT status, link, at, video, run_id FROM post_log WHERE content_id = ?1 AND platform = ?2 AND repost_no = 0')
    .bind(b.content_id, b.platform).first()});
}

async function result(db, b) {
  if (badUpload(b)) return json(400, {error: 'bad result'});
  const row = await db.prepare(`UPDATE post_log SET status = ?5, link = ?6, error = ?7, format = ?8, publish_at = ?9, at = ?10
    WHERE content_id = ?1 AND platform = ?2 AND repost_no = ?3 AND run_id = ?4 AND status = 'claimed' RETURNING id`)
    .bind(b.content_id, b.platform, b.repost_no | 0, b.run_id, b.ok ? 'posted' : 'failed', cut(b.link, 500), b.ok ? null : cut(b.error, 400),
      cut(b.format, 40), cut(b.publish_at, 30), now()).first();
  return json(200, {ok: !!row});
}

// One statement per table (rows come as one JSON list), and only rows that really changed are written.
const from = cols => 'SELECT ' + cols.map(c => `json_extract(value, '$.${c}')`).join(', ') + ' FROM json_each(?1) WHERE true';
function upsert(table, cols, keys, extra = '', only = '1') {
  const rest = cols.filter(c => !keys.includes(c));
  return `INSERT INTO ${table} (${cols.join(', ')}) ${from(cols)} ON CONFLICT (${keys.join(', ')}) DO UPDATE SET `
    + rest.map(c => `${c} = excluded.${c}`).join(', ') + extra + ` WHERE (${only}) AND (` + rest.map(c => `${table}.${c} IS NOT excluded.${c}`).join(' OR ') + ')';
}
const gone = (table, key) => `DELETE FROM ${table} WHERE ${key} NOT IN (SELECT json_extract(value, '$.${key}') FROM json_each(?1))`;
const SYNC = {
  post_queue: [upsert('post_queue', ['video', 'content_id', 'storage', 'r2_key', 'size_bytes', 'post_json', 'post_at', 'started_at', 'status'], ['video'],
      ", version = post_queue.version + 1, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')",
      // a time the owner just changed in the app ("edited") is not undone by a Git copy that does not have it yet
      "post_queue.status = 'done' OR excluded.started_at IS NOT NULL OR COALESCE(json_extract(excluded.post_json, '$.edited'), '') > COALESCE(json_extract(post_queue.post_json, '$.edited'), '') OR (post_queue.started_at IS NULL AND COALESCE(json_extract(excluded.post_json, '$.edited'), '') >= COALESCE(json_extract(post_queue.post_json, '$.edited'), ''))"),
    "UPDATE post_queue SET status = 'done', updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE status != 'done' AND video NOT IN (SELECT json_extract(value, '$.video') FROM json_each(?1))"],
  post_log: [upsert('post_log', ['content_id', 'platform', 'repost_no', 'video', 'status', 'link', 'format', 'publish_at', 'at'], ['content_id', 'platform', 'repost_no'])],
  stats: [upsert('stats', ['name', 'json', 'updated_at'], ['name'], '', 'excluded.updated_at >= stats.updated_at')],
  ideas: [upsert('ideas', ['id', 'text', 'src', 'from_text', 'done', 'at'], ['id']), gone('ideas', 'id')],
  app_state: [upsert('app_state', ['key', 'value', 'at'], ['key'], '', 'excluded.at >= app_state.at'),   // younger than 10 minutes: maybe not in Git yet
    gone('app_state', 'key') + " AND at < (strftime('%s', 'now') - 600) * 1000"],
  captions: [upsert('captions', ['video', 'tiktok_caption', 'at'], ['video']), gone('captions', 'video')],
  // history (json) covers only the last 100 comments: an id that left it keeps the json it had
  comments_seen: [`INSERT INTO comments_seen (purpose, platform, comment_id, json) ${from(['purpose', 'platform', 'comment_id', 'json'])}
    ON CONFLICT (purpose, platform, comment_id) DO UPDATE SET json = excluded.json WHERE excluded.json IS NOT NULL AND comments_seen.json IS NOT excluded.json`],
};
// b.at = {part: time of the Git commit it was read from}: a slower, older copy never overwrites a newer one.
async function sync(db, {at = {}, ...b}) {
  const marks = Object.fromEntries((await db.prepare('SELECT part, at FROM sync_marks').all()).results.map(r => [r.part, r.at])), old = [];
  for (const n of Object.keys(b)) if (at[n] && at[n] < (marks[n] || '')) { delete b[n]; old.push(n); }
  const names = Object.keys(b);
  if (!names.length && old.length) return json(200, {ok: true, changed: {}, old});
  if (!names.length || names.some(n => !SYNC[n] || !Array.isArray(b[n]))) return json(400, {error: 'unknown or empty parts'});
  const st = names.flatMap(n => SYNC[n].map(q => [n, db.prepare(q).bind(JSON.stringify(b[n]))]));
  for (const n of names) if (at[n]) st.push(['', db.prepare('INSERT INTO sync_marks (part, at) VALUES (?1, ?2) ON CONFLICT (part) DO UPDATE SET at = excluded.at').bind(n, String(at[n]))]);
  const res = await db.batch(st.map(x => x[1])), changed = {};   // one transaction: all of it or nothing
  res.forEach((r, i) => { changed[st[i][0]] = (changed[st[i][0]] || 0) + (r.meta?.changes || 0); });
  delete changed['']; return json(200, {ok: true, changed, old});
}

// ---- the app ----
const VIDEO = /^[A-Za-z0-9._-]{1,120}\.mp4$/, ISO = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/;
// fbspam = when Facebook last refused this video for its spam limit (nothing was sent then): it waits 6 hours ("facebook_wait", the same in tools/gp_db.py)
const waiting = db => db.prepare(`SELECT video, content_id, post_json, post_at, started_at, (SELECT l.at FROM post_log l WHERE l.content_id = post_queue.content_id AND l.platform = 'facebook'
  AND l.status = 'failed' AND l.error LIKE '%batas anti-spam%' ORDER BY l.repost_no DESC LIMIT 1) AS fbspam FROM post_queue WHERE status != 'done' ORDER BY post_at`);
const queueOut = rows => rows.map(r => { const p = JSON.parse(r.post_json);
  return {video: r.video, blob: r.content_id, post: {...p, post_at: r.post_at || undefined, started: r.started_at || undefined,
    facebook_wait: r.fbspam && p.failed?.includes('facebook') ? {since: r.fbspam, next: new Date(Date.parse(r.fbspam) + 6 * 36e5).toISOString().replace(/\.\d+Z$/, 'Z')} : undefined}}; });
const list = t => { try { const v = JSON.parse(t); return Array.isArray(v) ? v : undefined; } catch { return undefined; } };   // the comments an idea came from
const ideasAll = db => db.prepare('SELECT id, text, src, from_text, done, at FROM ideas ORDER BY at, id');
const clean = r => Object.fromEntries(Object.entries(r).filter(([, v]) => v != null));
const ideasOut = rows => rows.map(({from_text, done, ...i}) => clean({...i, from: list(from_text), done: !!done}));
async function appIdeas(db, b) {   // straight into the database: the workflow (idea.yml) took 15-40 s a tap (26 Dec 2026)
  let st;
  if (b.action === 'add') {
    const text = typeof b.text === 'string' ? b.text.replace(/\s+/g, ' ').trim().slice(0, 500) : '';
    if (!text) return json(400, {error: 'empty idea'});
    // the same idea still open is not added twice (a tap sent again)
    st = db.prepare('INSERT INTO ideas (id, text, done, at) SELECT ?1, ?2, 0, ?3 WHERE NOT EXISTS (SELECT 1 FROM ideas WHERE text = ?2 AND done = 0)').bind(String(Date.now()), text, now());
  } else {
    if (!/^\d{1,20}$/.test(b.id || '') || !['done', 'undo', 'delete'].includes(b.action)) return json(400, {error: 'bad idea'});
    st = b.action === 'delete' ? db.prepare('DELETE FROM ideas WHERE id = ?1').bind(b.id) : db.prepare('UPDATE ideas SET done = ?2 WHERE id = ?1').bind(b.id, b.action === 'done' ? 1 : 0);
  }
  return json(200, {ok: true, ideas: ideasOut((await db.batch([st, ideasAll(db)]))[1].results)});
}
const GOALS = {'target': 'target', 'target:long:v': 'target_long'};   // app_state key -> its name in state.json: Shorts / long videos a day
async function appData(db, q) {
  const [queue, log, caps, com, ideas, state, docs] = (await db.batch([waiting(db),
    db.prepare("SELECT video, content_id AS blob, platform, link, at, format, publish_at FROM post_log WHERE status = 'posted' ORDER BY at, id"),
    db.prepare('SELECT video, at, tiktok_caption FROM captions ORDER BY at'),
    db.prepare("SELECT platform, comment_id, json FROM comments_seen WHERE purpose = 'reply'"),
    ideasAll(db),
    db.prepare('SELECT key, value, at FROM app_state'),
    db.prepare("SELECT name, updated_at, CASE WHEN updated_at = CASE name WHEN 'stats' THEN ?1 ELSE ?2 END THEN NULL ELSE json END AS json FROM stats WHERE name IN ('stats', 'trends')")
      .bind(q.get('stats') || '', q.get('trends') || '')])).map(r => r.results);
  const replied = {youtube: [], instagram: []}, st = {captions: {}};
  for (const c of com) if (c.comment_id !== '_error') (replied[c.platform] ||= []).push(c.comment_id);
    else if (c.json && JSON.parse(c.json)) replied[c.platform + '_error'] = JSON.parse(c.json);
  replied.history = com.filter(c => c.json && c.comment_id !== '_error').map(c => JSON.parse(c.json)).sort((a, b) => String(a.at).localeCompare(String(b.at))).slice(-100);
  for (const s of state) {
    if (GOALS[s.key]) { st[GOALS[s.key]] = {v: s.value, at: s.at}; continue; }
    const i = s.key.lastIndexOf(':'), v = s.key.slice(8, i); (st.captions[v] ||= {})[s.key.slice(i + 1)] = s.at;
  }
  const doc = n => docs.find(d => d.name === n);
  const rest = JSON.stringify({queue: queueOut(queue), posted: log.map(clean), pins: caps, replied, state: st,
    ideas: ideasOut(ideas), at: {stats: doc('stats')?.updated_at, trends: doc('trends')?.updated_at}});
  // stats and trends go out as the text they are stored as (null = the app already has this one)
  return new Response(rest.slice(0, -1) + `,"stats":${doc('stats')?.json || 'null'},"trends":${doc('trends')?.json || 'null'}}`,
    {headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
}
async function appQueue(db, b) {
  if (b.add) {   // ➕ Upload manual, right after its post.json went to Git
    const a = b.add, p = a.post, r2 = p && p.r2;
    if (!VIDEO.test(a.video || '') || !/^[0-9a-f]{40}$/.test(a.blob || '') || !p || typeof p !== 'object' || (r2 && r2.key !== `queue/${a.blob}/${a.video}`)) return json(400, {error: 'bad video'});
    if ([p.post_at, p.started].some(t => t && !ISO.test(t))) return json(400, {error: 'bad time'});
    await db.prepare(SYNC.post_queue[0]).bind(JSON.stringify([{video: a.video, content_id: a.blob, storage: r2 ? 'r2' : 'git', r2_key: r2 ? r2.key : null, size_bytes: r2 ? r2.size | 0 : null,
      post_json: JSON.stringify(p), post_at: p.post_at || null, started_at: p.started || null, status: p.started ? 'started' : 'queued'}])).run();
    return json(200, {ok: true});
  }
  const ed = b.edits;
  if (!Array.isArray(ed) || !ed.length || ed.length > 30 || ed.some(e => !VIDEO.test(e?.video || '') || !ISO.test(e.edited || '') || Date.parse(e.edited) > Date.now() + 3e5 || (e.post_at && !ISO.test(e.post_at)))) return json(400, {error: 'bad edits'});
  const res = await db.batch(ed.map(e => db.prepare(`UPDATE post_queue SET version = version + 1, updated_at = ?2, post_json = json_set(post_json, '$.edited', ?2), `
    + (e.start ? "started_at = ?2, status = 'started'" : 'post_at = ?3') + ' WHERE video = ?1 AND started_at IS NULL AND status != \'done\' RETURNING video')
    .bind(...[e.video, e.edited, ...(e.start ? [] : [e.post_at || null])])));
  return json(200, {ok: true, changed: res.flatMap(r => r.results.map(x => x.video))});   // missing ones: started already, or not here yet
}
// A video that waits for room in TikTok's drafts (owner, 1 Jan 2027): "first" = it goes in before the others, "skip" = not to TikTok
async function appTiktok(db, b) {
  if (!VIDEO.test(b.video || '') || !['first', 'skip'].includes(b.action)) return json(400, {error: 'bad request'});
  const r = await db.prepare(`SELECT post_json, status, version, (SELECT 1 FROM post_log l WHERE l.content_id = post_queue.content_id AND l.platform = 'tiktok' AND l.status = 'claimed') AS busy
    FROM post_queue WHERE video = ?1 AND status != 'done'`).bind(b.video).first(), p = r && JSON.parse(r.post_json);
  if (!p?.tiktok_wait) return json(200, {ok: false, why: 'Video ini udah nggak nunggu TikTok. Muat ulang dulu.'});
  if (r.busy) return json(200, {ok: false, why: 'Video ini lagi dikirim ke TikTok. Tunggu sebentar.'});
  let status = r.status;
  if (b.action === 'first') p.tiktok_first = String(4e12 - Date.now());   // sorted as text: the last one tapped comes first
  else { delete p.tiktok; delete p.tiktok_wait; delete p.tiktok_first; p.tiktok_skipped = now();
    p.failed = (p.failed || []).filter(k => k !== 'tiktok'); if (!p.failed.length) { delete p.failed; status = 'done'; } }
  const w = await db.prepare('UPDATE post_queue SET post_json = ?2, status = ?3, version = version + 1, updated_at = ?4 WHERE video = ?1 AND version = ?5 RETURNING video').bind(b.video, JSON.stringify(p), status, now(), r.version).first();
  return json(200, w ? {ok: true} : {ok: false, why: 'Barusan berubah, coba lagi.'});
}
async function appState(db, b) {
  const st = [], max = Date.now() + 3e5, ok = t => Number.isInteger(t) && t > 0 && t <= max;
  const put = (k, v, at) => st.push(db.prepare('INSERT INTO app_state (key, value, at) VALUES (?1, ?2, ?3) ON CONFLICT (key) DO UPDATE SET value = excluded.value, at = excluded.at WHERE excluded.at > app_state.at').bind(k, v, at));
  for (const [v, c] of Object.entries(b.captions || {})) for (const k of ['copied', 'hidden']) if (VIDEO.test(v) && ok(c?.[k])) put(`caption:${v}:${k}`, 1, c[k]);
  // a phone whose clock runs ahead: its choice counts from now (it was refused before, and the app never knew)
  for (const [key, n] of Object.entries(GOALS)) { const t = b[n]; if (t && Number.isInteger(t.v) && t.v >= 0 && t.v <= 50 && Number.isInteger(t.at) && t.at > 0) put(key, t.v, Math.min(t.at, Date.now())); }
  if (!st.length || st.length > 200) return json(400, {error: 'nothing to save'});
  const has = (await db.batch([...st, db.prepare("SELECT key, value, at FROM app_state WHERE key IN ('target', 'target:long:v')")])).at(-1).results;
  return json(200, {ok: true, ...Object.fromEntries(has.map(r => [GOALS[r.key], {v: r.value, at: r.at}]))});   // what is stored now, so the app knows it arrived
}

const KEYS = {ideas: 'id', app_state: 'key', captions: 'video'};
async function delta(db, b) {
  const rows = b.rows || {}, del = b.del || {}, st = [];
  if (Object.entries({...rows, ...del}).some(([n, v]) => !SYNC[n] || !Array.isArray(v)) || Object.keys(del).some(n => !KEYS[n] && n !== 'post_queue')) return json(400, {error: 'unknown parts'});
  for (const [n, v] of Object.entries(rows)) if (v.length) st.push([n, db.prepare(SYNC[n][0]).bind(JSON.stringify(v))]);
  for (const [n, v] of Object.entries(del)) if (v.length) st.push([n, db.prepare(n === 'post_queue'
    ? "UPDATE post_queue SET status = 'done', updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE status != 'done' AND video IN (SELECT value FROM json_each(?1))"
    : `DELETE FROM ${n} WHERE ${KEYS[n]} IN (SELECT value FROM json_each(?1))`).bind(JSON.stringify(v))]);
  const res = st.length ? await db.batch(st.map(x => x[1])) : [], changed = {};
  res.forEach((r, i) => { changed[st[i][0]] = (changed[st[i][0]] || 0) + (r.meta?.changes || 0); });
  return json(200, {ok: true, changed});
}

async function posted(db, id) {
  if (!/^[0-9a-f]{40}$/.test(id || '')) return json(400, {error: 'content_id'});
  return json(200, {rows: (await db.prepare("SELECT platform, status, link, at, video, repost_no FROM post_log WHERE content_id = ?1 AND status = 'posted' ORDER BY at").bind(id).all()).results});
}

async function dump(db) {
  const names = Object.keys(SYNC), res = await db.batch(names.map(n => db.prepare(`SELECT * FROM ${n}`)));
  return json(200, Object.fromEntries(names.map((n, i) => [n, res[i].results])));
}

async function answer(req, env) {
  const url = new URL(req.url), path = url.pathname, op = req.method + ' ' + path;
  if (op === 'POST /login') return login(req, env);
  const key = await allowed(req, env.GP_API_KEY);
  if (!key && !await passOk(req, env)) return json(401, {error: 'unauthorized'});
  const m = path.match(/^\/video\/([0-9a-f]{40})\/([A-Za-z0-9._-]{1,120}\.mp4)$/);
  if (req.method === 'PUT' && m) return putVideo(req, env, m);
  if (op === 'GET /health') return json(200, {ok: true});
  if (op === 'GET /app') return appData(env.DB, url.searchParams);
  if (op === 'GET /app/ai') return new Response((await env.DB.prepare("SELECT json FROM stats WHERE name = 'ai'").first())?.json || '{}', {headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
  if (key && op === 'GET /ready') { await env.DB.prepare('SELECT id FROM post_log LIMIT 1').all(); return json(200, {ok: true}); }
  if (key && op === 'GET /posted') return posted(env.DB, url.searchParams.get('content_id'));
  if (key && op === 'POST /sync' && env.GIT_WRITE === 'off') return json(409, {error: 'Git sudah dilepas: ambil main terbaru dulu (git fetch origin main), lalu ulangi'});
  if (key && op === 'GET /dump') return dump(env.DB);
  if (key && op === 'GET /queue') return json(200, queueOut((await waiting(env.DB).all()).results));
  const post = {'POST /app/queue': appQueue, 'POST /app/state': appState, 'POST /app/tiktok': appTiktok, 'POST /app/ideas': appIdeas, ...(key ? {'POST /claim': claim, 'POST /result': result, 'POST /sync': sync, 'POST /delta': delta} : {})}[op];
  if (!post) return json(404, {error: 'not found'});
  let b; try { b = await req.json(); } catch { return json(400, {error: 'not JSON'}); }
  return b && typeof b === 'object' ? post(env.DB, b) : json(400, {error: 'not an object'});
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, {status: 204, headers: CORS});
    let r; try { r = await answer(req, env); } catch (e) { r = json(500, {error: 'database: ' + e.message}); }
    r = new Response(r.body, r); for (const [k, v] of Object.entries(CORS)) r.headers.set(k, v);
    return r;
  },
};
