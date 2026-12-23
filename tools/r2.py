#!/usr/bin/env python3
"""Cloudflare R2 (S3 API) through signed URLs. Stdlib only.
Env: R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY; the account and bucket come from cloud/config.json (or R2_ACCOUNT_ID, R2_BUCKET).
A queued video in R2 has "r2": {"key", "blob", "sha256", "size"} in its queue/<video>.post.json (tools/post_all.sh).
  python3 tools/r2.py get --post post.json --out v.mp4    download it and check its bytes (exit 3: not an R2 video);
                                                          from done/ when it was already posted everywhere
  python3 tools/r2.py link --post post.json               a link Instagram can download for 2 hours
  python3 tools/r2.py done --post post.json               posted everywhere: move it to done/ (deleted after 3 days)
  python3 tools/r2.py selftest     put / get / delete a small file in test/, and check that strangers are refused
A signed URL opens the file for whoever holds it until it expires: never print one (the logs are public)."""
import argparse, datetime as dt, hashlib, hmac, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request


CONFIG = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'cloud', 'config.json')


def env(k, d=''):
    v = os.environ.get(k, '').strip()
    if not v and k in ('R2_ACCOUNT_ID', 'R2_BUCKET'):
        with open(CONFIG) as f: v = json.load(f).get(k.lower(), '')
    return v or d


def signed_url(method, key, seconds=900, headers=None, query=None):
    """A URL that allows this one method on this one key (key '' = the bucket list) for so many seconds.
    headers: x-amz-* headers that must be sent along, exactly like this."""
    heads = {**(headers or {}), 'host': f"{env('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com"}; names = ';'.join(sorted(heads))
    host = heads['host']
    path = '/' + urllib.parse.quote(f"{env('R2_BUCKET', 'gp-video')}/{key}" if key or query else '', safe='/-_.~').rstrip('/')
    path = path or '/'
    now = dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ'); scope = f'{now[:8]}/auto/s3/aws4_request'
    q = urllib.parse.urlencode(sorted({**(query or {}), 'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': f"{env('R2_ACCESS_KEY_ID')}/{scope}",
                                       'X-Amz-Date': now, 'X-Amz-Expires': str(seconds), 'X-Amz-SignedHeaders': names}.items()), quote_via=urllib.parse.quote)
    canon = f'{method}\n{path}\n{q}\n' + ''.join(f'{h}:{heads[h]}\n' for h in sorted(heads)) + f'\n{names}\nUNSIGNED-PAYLOAD'
    k = ('AWS4' + env('R2_SECRET_ACCESS_KEY')).encode()
    for part in (now[:8], 'auto', 's3', 'aws4_request'): k = hmac.new(k, part.encode(), hashlib.sha256).digest()
    msg = f'AWS4-HMAC-SHA256\n{now}\n{scope}\n{hashlib.sha256(canon.encode()).hexdigest()}'
    return f'https://{host}{path}?{q}&X-Amz-Signature={hmac.new(k, msg.encode(), hashlib.sha256).hexdigest()}'


def fetch(method, url, data=None, headers=None):   # (status, body)
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=data, method=method, headers={'User-Agent': 'gp-r2', **(headers or {})}), timeout=300) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()
    except (urllib.error.URLError, OSError) as e: return 0, str(e).encode()


def put_file(key, path, ctype='application/octet-stream'):   # any size up to 5 GB, streamed
    with open(path, 'rb') as f:
        r = urllib.request.Request(signed_url('PUT', key, 3600), data=f, method='PUT', headers={'User-Agent': 'gp-r2', 'Content-Type': ctype, 'Content-Length': str(os.path.getsize(path))})
        with urllib.request.urlopen(r, timeout=1800) as x: return x.status


def listing(prefix):   # [(key, size)], oldest name first (at most 1000)
    s, b = fetch('GET', signed_url('GET', '', query={'list-type': '2', 'prefix': prefix}))
    if s != 200: raise RuntimeError(f'R2: daftar {prefix} tidak bisa dibaca (HTTP {s})')
    return sorted((k.decode(), int(n)) for k, n in re.findall(rb'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>', b, re.S))


def move(key, new):
    src = {'x-amz-copy-source': f"/{env('R2_BUCKET', 'gp-video')}/{key}"}
    s, b = fetch('PUT', signed_url('PUT', new, headers=src), b'', src)
    if s != 200 or b'<Error>' in b: return s or 1
    s, _ = fetch('DELETE', signed_url('DELETE', key)); return 0 if s == 204 else s


def r2_of(path):   # the "r2" part of a queued post.json, checked
    with open(path) as f: r = json.load(f).get('r2')
    if not r: sys.exit(3)
    if not re.fullmatch(r'queue/[0-9a-f]{40}/[A-Za-z0-9._-]+\.mp4', str(r.get('key'))) or r.get('blob') != r['key'].split('/')[1]:
        sys.exit('r2 di post.json tidak sah')
    return r


def cmd_get(a):
    r = r2_of(a.post); s = b = None
    for key in (r['key'], 'done/' + r['key'][6:]):   # done/: already posted everywhere, now sent to a new platform
        for i in range(3):
            s, b = fetch('GET', signed_url('GET', key))
            if s == 200 or s == 404: break
            time.sleep(5 * (i + 1))
        if s != 404: break
    if s != 200: sys.exit(f'R2: video tidak bisa diambil (HTTP {s})')
    if hashlib.sha1(b'blob %d\0' % len(b) + b).hexdigest() != r['blob']: sys.exit('R2: isi video tidak cocok dengan catatannya')
    with open(a.out, 'wb') as f: f.write(b)
    print(f'video diambil dari R2 ({len(b) / 1e6:.1f} MB, isi cocok)')


def cmd_done(a):
    key = r2_of(a.post)['key']
    if fetch('HEAD', signed_url('HEAD', key))[0] == 404 and fetch('HEAD', signed_url('HEAD', 'done/' + key[6:]))[0] == 200:
        return print('R2: video sudah di done/')
    e = move(key, 'done/' + key[6:])
    sys.exit(f'R2: gagal memindah ke done/ (HTTP {e})') if e else print('R2: video dipindah ke done/, terhapus sendiri dalam 3 hari')


def selftest():
    for k, n in (('R2_ACCESS_KEY_ID', 32), ('R2_SECRET_ACCESS_KEY', 64)):
        if len(env(k)) != n: sys.exit(f'GAGAL: {k} panjangnya {len(env(k))}, harusnya {n}')
    key, data = f'test/{os.urandom(6).hex()}.bin', os.urandom(300_000); bad = []
    def check(name, ok, got):
        print(('LOLOS ' if ok else 'GAGAL ') + name + ('' if ok else f' (HTTP {got})')); ok or bad.append(name)
    s, b = fetch('PUT', signed_url('PUT', key), data); check('kirim file', s == 200, f'{s} {b[:200]!r}')
    url = signed_url('GET', key)
    s, b = fetch('GET', url); check('ambil lagi, isi sama persis', s == 200 and b == data, s)
    s, _ = fetch('GET', url.split('?')[0]); check('orang luar tanpa link ditolak', s in (400, 401, 403), s)
    s, _ = fetch('GET', url[:-4] + ('0000' if url[-4:] != '0000' else '1111')); check('link yang diubah ditolak', s == 403, s)
    s, _ = fetch('GET', signed_url('GET', '')); check('kunci tidak bisa melihat daftar semua bucket', s == 403, s)
    new = key[:-4] + '-2.bin'; e = move(key, new); check('pindah file', e == 0, e)
    s, _ = fetch('GET', signed_url('GET', key)); check('file lama hilang setelah dipindah', s == 404, s); key = new
    s, _ = fetch('DELETE', signed_url('DELETE', key)); check('hapus file', s == 204, s)
    s, _ = fetch('GET', signed_url('GET', key)); check('file sudah hilang', s == 404, s)
    sys.exit('GAGAL: ' + ', '.join(bad) if bad else print('BERES'))


def workertest():   # the gp-api Worker: strangers refused; a video sent with the key arrives unchanged
    with open(CONFIG) as f: api = json.load(f)['api_url']
    key, bad = env('GP_API_KEY'), []; auth = {'Authorization': 'Bearer ' + key}
    def check(name, ok, got):
        print(('LOLOS ' if ok else 'GAGAL ') + name + ('' if ok else f' (HTTP {got})')); ok or bad.append(name)
    for i in range(8):   # a new address or key needs a moment
        s, _ = fetch('GET', api + '/health', headers=auth if key else None)
        if s == (200 if key else 401): break
        time.sleep(5)
    if key: check('worker: kunci benar diterima', s == 200, s)
    s, _ = fetch('POST', api + '/login', b'{"token":"github_pat_bukantokenbeneran1234567890"}'); check('worker: login app dengan token palsu ditolak', s == 401, s)
    s, _ = fetch('GET', api + '/app', headers={'Authorization': 'Bearer 9999999999999.' + '0' * 64}); check('worker: izin app palsu ditolak', s == 401, s)
    s, _ = fetch('GET', api + '/health'); check('worker: tanpa kunci ditolak', s == 401, s)
    s, _ = fetch('GET', api + '/health', headers={'Authorization': 'Bearer salah'}); check('worker: kunci salah ditolak', s == 401, s)
    if key:
        data = os.urandom(300_000); blob = hashlib.sha1(b'blob %d\0' % len(data) + data).hexdigest(); path = f'{blob}/tes-worker.mp4'
        good = {**auth, 'X-Content-Sha256': hashlib.sha256(data).hexdigest(), 'Content-Type': 'video/mp4'}
        s, _ = fetch('PUT', f'{api}/video/{path}', data, {**good, 'X-Content-Sha256': '0' * 64}); check('worker: file rusak ditolak', s == 400, s)
        s, _ = fetch('PUT', f'{api}/video/{path}', data); check('worker: kirim tanpa kunci ditolak', s == 401, s)
        s, b = fetch('PUT', f'{api}/video/{path}', data, good); check('worker: kirim video', s == 200, f'{s} {b[:200]!r}')
        s, b = fetch('GET', signed_url('GET', 'queue/' + path)); check('worker: isi di R2 sama persis', s == 200 and b == data, s)
        s, _ = fetch('DELETE', signed_url('DELETE', 'queue/' + path)); check('worker: file tes dihapus', s == 204, s)
    else: print('GP_API_KEY belum ada: tes kirim dilewati')
    sys.exit('GAGAL: ' + ', '.join(bad) if bad else print('BERES'))


if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('cmd', choices=['get', 'link', 'done', 'selftest', 'workertest'])
    p.add_argument('--post'); p.add_argument('--out'); a = p.parse_args()
    if a.cmd == 'selftest': selftest()
    elif a.cmd == 'workertest': workertest()
    elif a.cmd == 'get': cmd_get(a)
    elif a.cmd == 'done': cmd_done(a)
    else: print(signed_url('GET', r2_of(a.post)['key'], 7200))
