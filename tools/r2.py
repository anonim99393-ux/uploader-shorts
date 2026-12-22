#!/usr/bin/env python3
"""Cloudflare R2 (S3 API) through signed URLs. Stdlib only.
Env: R2_ACCOUNT_ID, R2_BUCKET (default gp-video), R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY.
  python3 tools/r2.py selftest     put / get / delete a small file in test/, and check that strangers are refused
A signed URL opens the file for whoever holds it until it expires: never print one (the logs are public)."""
import datetime as dt, hashlib, hmac, os, sys, urllib.error, urllib.parse, urllib.request


def env(k, d=''): return os.environ.get(k, '').strip() or d


def signed_url(method, key, seconds=900):
    """A URL that allows this one method on this one key (key '' = the bucket list) for so many seconds."""
    host = f"{env('R2_ACCOUNT_ID')}.r2.cloudflarestorage.com"
    path = '/' + urllib.parse.quote(f"{env('R2_BUCKET', 'gp-video')}/{key}" if key else '', safe='/-_.~')
    now = dt.datetime.now(dt.timezone.utc).strftime('%Y%m%dT%H%M%SZ'); scope = f'{now[:8]}/auto/s3/aws4_request'
    q = urllib.parse.urlencode(sorted({'X-Amz-Algorithm': 'AWS4-HMAC-SHA256', 'X-Amz-Credential': f"{env('R2_ACCESS_KEY_ID')}/{scope}",
                                       'X-Amz-Date': now, 'X-Amz-Expires': str(seconds), 'X-Amz-SignedHeaders': 'host'}.items()), quote_via=urllib.parse.quote)
    canon = f'{method}\n{path}\n{q}\nhost:{host}\n\nhost\nUNSIGNED-PAYLOAD'
    k = ('AWS4' + env('R2_SECRET_ACCESS_KEY')).encode()
    for part in (now[:8], 'auto', 's3', 'aws4_request'): k = hmac.new(k, part.encode(), hashlib.sha256).digest()
    msg = f'AWS4-HMAC-SHA256\n{now}\n{scope}\n{hashlib.sha256(canon.encode()).hexdigest()}'
    return f'https://{host}{path}?{q}&X-Amz-Signature={hmac.new(k, msg.encode(), hashlib.sha256).hexdigest()}'


def fetch(method, url, data=None):   # (status, body)
    try:
        with urllib.request.urlopen(urllib.request.Request(url, data=data, method=method, headers={'User-Agent': 'gp-r2'}), timeout=300) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e: return e.code, e.read()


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
    s, _ = fetch('DELETE', signed_url('DELETE', key)); check('hapus file', s == 204, s)
    s, _ = fetch('GET', signed_url('GET', key)); check('file sudah hilang', s == 404, s)
    sys.exit('GAGAL: ' + ', '.join(bad) if bad else print('BERES'))


if __name__ == '__main__':
    selftest() if sys.argv[1:] == ['selftest'] else sys.exit(__doc__)
