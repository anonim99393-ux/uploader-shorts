// gp-api (Cloudflare Worker): the only door to the gp-video bucket and the gp-db database for whoever has GP_API_KEY
// (tools/post_all.sh, tools/gp_db.py). Without that secret every request is refused. No raw SQL comes in, only these:
//   GET  /health                          -> {"ok": true}
//   PUT  /video/<git blob id>/<name>.mp4  -> stores queue/<git blob id>/<name>.mp4; R2 checks the bytes (X-Content-Sha256)
//   POST /claim   {content_id, platform, video, run_id, force}   before an upload; one winner per video + platform
//   POST /result  {content_id, platform, repost_no, run_id, ok, link, error, format, publish_at}   after it
//   POST /sync    copies of the Git branches (tools/gp_db.py sync); only the parts that are sent are touched
//   GET  /dump    everything in the database (tools/gp_db.py check compares it with Git)
// Videos cannot be read, listed or deleted here.
const json = (status, body) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const sha = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));
const now = () => new Date().toISOString().replace(/\.\d+Z$/, 'Z');
const cut = (v, n) => v == null || v === '' ? null : String(v).slice(0, n);
const PLATFORMS = ['youtube', 'tiktok', 'instagram'];

async function allowed(req, key) {
  const got = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  return !!key && key.length >= 32 && crypto.subtle.timingSafeEqual(await sha(got), await sha(key));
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
function upsert(table, cols, keys, extra = '') {
  const rest = cols.filter(c => !keys.includes(c));
  return `INSERT INTO ${table} (${cols.join(', ')}) ${from(cols)} ON CONFLICT (${keys.join(', ')}) DO UPDATE SET `
    + rest.map(c => `${c} = excluded.${c}`).join(', ') + extra + ' WHERE ' + rest.map(c => `${table}.${c} IS NOT excluded.${c}`).join(' OR ');
}
const gone = (table, key) => `DELETE FROM ${table} WHERE ${key} NOT IN (SELECT json_extract(value, '$.${key}') FROM json_each(?1))`;
const SYNC = {
  post_queue: [upsert('post_queue', ['video', 'content_id', 'storage', 'r2_key', 'size_bytes', 'post_json', 'post_at', 'started_at', 'status'], ['video'],
      ", version = post_queue.version + 1, updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now')"),
    "UPDATE post_queue SET status = 'done', updated_at = strftime('%Y-%m-%dT%H:%M:%SZ', 'now') WHERE status != 'done' AND video NOT IN (SELECT json_extract(value, '$.video') FROM json_each(?1))"],
  post_log: [upsert('post_log', ['content_id', 'platform', 'repost_no', 'video', 'status', 'link', 'format', 'publish_at', 'at'], ['content_id', 'platform', 'repost_no'])],
  stats: [upsert('stats', ['name', 'json', 'updated_at'], ['name'])],
  ideas: [upsert('ideas', ['id', 'text', 'src', 'from_text', 'done', 'at'], ['id']), gone('ideas', 'id')],
  app_state: [upsert('app_state', ['key', 'value', 'at'], ['key']), gone('app_state', 'key')],
  captions: [upsert('captions', ['video', 'tiktok_caption', 'at'], ['video']), gone('captions', 'video')],
  // history (json) covers only the last 100 comments: an id that left it keeps the json it had
  comments_seen: [`INSERT INTO comments_seen (purpose, platform, comment_id, json) ${from(['purpose', 'platform', 'comment_id', 'json'])}
    ON CONFLICT (purpose, platform, comment_id) DO UPDATE SET json = excluded.json WHERE excluded.json IS NOT NULL AND comments_seen.json IS NOT excluded.json`],
};
async function sync(db, b) {
  const names = Object.keys(b);
  if (!names.length || names.some(n => !SYNC[n] || !Array.isArray(b[n]))) return json(400, {error: 'unknown or empty parts'});
  const st = names.flatMap(n => SYNC[n].map(q => [n, db.prepare(q).bind(JSON.stringify(b[n]))]));
  const res = await db.batch(st.map(x => x[1])), changed = {};   // one transaction: all of it or nothing
  res.forEach((r, i) => { changed[st[i][0]] = (changed[st[i][0]] || 0) + (r.meta?.changes || 0); });
  return json(200, {ok: true, changed});
}

async function dump(db) {
  const names = Object.keys(SYNC), res = await db.batch(names.map(n => db.prepare(`SELECT * FROM ${n}`)));
  return json(200, Object.fromEntries(names.map((n, i) => [n, res[i].results])));
}

export default {
  async fetch(req, env) {
    if (!await allowed(req, env.GP_API_KEY)) return json(401, {error: 'unauthorized'});
    const path = new URL(req.url).pathname, op = req.method + ' ' + path;
    const m = path.match(/^\/video\/([0-9a-f]{40})\/([A-Za-z0-9._-]{1,120}\.mp4)$/);
    if (req.method === 'PUT' && m) return putVideo(req, env, m);
    try {
      if (op === 'GET /health') return json(200, {ok: true});
      if (op === 'GET /dump') return await dump(env.DB);
      const post = {'POST /claim': claim, 'POST /result': result, 'POST /sync': sync}[op];
      if (!post) return json(404, {error: 'not found'});
      let b; try { b = await req.json(); } catch { return json(400, {error: 'not JSON'}); }
      return b && typeof b === 'object' ? await post(env.DB, b) : json(400, {error: 'not an object'});
    } catch (e) { return json(500, {error: 'database: ' + e.message}); }
  },
};
