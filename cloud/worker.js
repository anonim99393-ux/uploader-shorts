// gp-api (Cloudflare Worker): the only door to the gp-video bucket for whoever has GP_API_KEY (tools/post_all.sh).
//   GET /health                          -> {"ok": true}
//   PUT /video/<git blob id>/<name>.mp4  -> stores queue/<git blob id>/<name>.mp4; R2 checks the bytes against X-Content-Sha256
// It cannot read, list or delete videos. Without the GP_API_KEY secret every request is refused.
const json = (status, body) => new Response(JSON.stringify(body), {status, headers: {'Content-Type': 'application/json', 'Cache-Control': 'no-store'}});
const sha = t => crypto.subtle.digest('SHA-256', new TextEncoder().encode(t));

async function allowed(req, key) {
  const got = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
  return !!key && key.length >= 32 && crypto.subtle.timingSafeEqual(await sha(got), await sha(key));
}

export default {
  async fetch(req, env) {
    if (!await allowed(req, env.GP_API_KEY)) return json(401, {error: 'unauthorized'});
    const path = new URL(req.url).pathname;
    if (req.method === 'GET' && path === '/health') return json(200, {ok: true});
    const m = path.match(/^\/video\/([0-9a-f]{40})\/([A-Za-z0-9._-]{1,120}\.mp4)$/);
    if (req.method !== 'PUT' || !m) return json(404, {error: 'not found'});
    const sha256 = req.headers.get('X-Content-Sha256') || '', size = +req.headers.get('Content-Length');
    if (!/^[0-9a-f]{64}$/.test(sha256)) return json(400, {error: 'X-Content-Sha256 missing'});
    if (!size || size > 99e6) return json(413, {error: 'size must be 1 byte to 99 MB'});
    const key = `queue/${m[1]}/${m[2]}`;
    try {
      const o = await env.VIDEOS.put(key, req.body, {sha256, httpMetadata: {contentType: 'video/mp4'}});
      return json(200, {key: o.key, size: o.size});
    } catch (e) { return json(400, {error: 'not stored: ' + e.message}); }
  },
};
