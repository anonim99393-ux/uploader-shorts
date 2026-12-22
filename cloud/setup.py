#!/usr/bin/env python3
"""Sets up the Cloudflare side of Proyek GP: R2 lifecycle + CORS on the bucket, the D1 database and its tables.
Safe to run again: it creates only what is missing and never drops anything. Stdlib only; run by cloud-setup.yml.
Env: CLOUDFLARE_API_TOKEN. The repo and its logs are public: the account id may show (it is no key), keys never."""
import json, os, re, sys, urllib.error, urllib.request

API, BUCKET, DB = 'https://api.cloudflare.com/client/v4', 'gp-video', 'gp-db'
HERE = os.path.dirname(os.path.abspath(__file__))
TOKEN = os.environ.get('CLOUDFLARE_API_TOKEN', '').strip()


def call(method, path, body=None, ok404=False, ctype='application/json'):
    r = urllib.request.Request(API + path, method=method, data=body if body is None or isinstance(body, bytes) else json.dumps(body).encode(),
                               headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': ctype, 'User-Agent': 'gp-setup'})
    try:
        with urllib.request.urlopen(r, timeout=60) as x: return json.load(x).get('result')
    except urllib.error.HTTPError as e:
        if ok404 and e.code == 404: return None
        try: why = '; '.join(f"{x.get('code')} {x.get('message')}" for x in json.load(e).get('errors', []))
        except Exception: why = ''
        sys.exit(f'GAGAL {method} {path.split("/", 3)[-1]}: HTTP {e.code} {why}')


def mask(v):
    print('::add-mask::' + v, flush=True); return v


def load(name):
    with open(os.path.join(HERE, name)) as f: return f.read()


if not TOKEN: sys.exit('GAGAL: secret CLOUDFLARE_API_TOKEN kosong')
if not re.fullmatch(r'[A-Za-z0-9_-]{38,}', TOKEN) or re.fullmatch(r'[0-9a-f]+', TOKEN):   # says what is wrong, never the value
    print('bentuk secret:', 'panjang', len(TOKEN), '| ada spasi/baris baru:', bool(re.search(r'\s', TOKEN)), '| ada kata curl:', 'curl' in TOKEN,
          '| ada kata Bearer:', 'bearer' in TOKEN.lower(), '| ada tanda kutip:', bool(re.search('["\']', TOKEN)),
          '| cuma hex:', bool(re.fullmatch(r'[0-9a-f]+', TOKEN)), '| ada karakter aneh:', bool(re.search(r'[^\x20-\x7e\s]', TOKEN)))
    sys.exit('GAGAL: isi CLOUDFLARE_API_TOKEN bukan bentuk API token Cloudflare')
accounts = call('GET', '/accounts') or []
print(f'token: jalan, {len(accounts)} akun')
if not accounts: sys.exit('GAGAL: token tidak melihat akun mana pun (cek Account Resources)')
acc = next((a['id'] for a in accounts if call('GET', f"/accounts/{a['id']}/r2/buckets/{BUCKET}", ok404=True)), None)
if not acc: sys.exit(f'GAGAL: bucket {BUCKET} tidak ditemukan')
if os.environ.get('GITHUB_ENV'):
    with open(os.environ['GITHUB_ENV'], 'a') as f: f.write(f'R2_ACCOUNT_ID={acc}\n')   # for the next step (tools/r2.py)
b = f'/accounts/{acc}/r2/buckets/{BUCKET}'
print(f'bucket {BUCKET}: ada, r2_account_id: {acc}')   # an id, not a key: goes in cloud/config.json
public = (call('GET', b + '/domains/managed', ok404=True) or {}).get('enabled')
custom = (call('GET', b + '/domains/custom', ok404=True) or {}).get('domains') or []
print('bucket publik:', 'YA, harus dimatikan!' if public or custom else 'tidak (privat)')

call('PUT', b + '/lifecycle', json.loads(load('r2-lifecycle.json')))
print('lifecycle:', ', '.join(r['id'] for r in call('GET', b + '/lifecycle')['rules']))
call('PUT', b + '/cors', json.loads(load('r2-cors.json')))
print('cors:', ', '.join(r.get('id', '?') for r in call('GET', b + '/cors')['rules']))

d1 = f'/accounts/{acc}/d1/database'
db = next((d for d in call('GET', f'{d1}?name={DB}') or [] if d['name'] == DB), None)
print(f'database {DB}:', 'sudah ada' if db else 'dibuat')
db = db or call('POST', d1, {'name': DB, 'primary_location_hint': 'apac'})
q = f"{d1}/{mask(db['uuid'])}/query"
call('POST', q, {'sql': load('schema.sql')})
rows = call('POST', q, {'sql': "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY name"})[0]['results']
print('tabel:', ', '.join(r['name'] for r in rows))

# the Worker (cloud/worker.js), with the bucket and its key bound to it
w = f'/accounts/{acc}/workers'; key = os.environ.get('GP_API_KEY', '').strip()
if key and len(key) < 32: sys.exit('GAGAL: GP_API_KEY terlalu pendek (minimal 32 karakter)')
meta = {'main_module': 'worker.js', 'compatibility_date': '2026-12-01',
        'bindings': [{'type': 'r2_bucket', 'name': 'VIDEOS', 'bucket_name': BUCKET}]
        + ([{'type': 'secret_text', 'name': 'GP_API_KEY', 'text': key}] if key else [])}
sep = 'gp' + os.urandom(12).hex()
form = (f'--{sep}\r\nContent-Disposition: form-data; name="metadata"\r\nContent-Type: application/json\r\n\r\n{json.dumps(meta)}\r\n'
        f'--{sep}\r\nContent-Disposition: form-data; name="worker.js"; filename="worker.js"\r\n'
        f'Content-Type: application/javascript+module\r\n\r\n{load("worker.js")}\r\n--{sep}--\r\n').encode()
def probe(method, path, body=None, ctype='application/json'):   # (status, short answer) without stopping
    r = urllib.request.Request(API + path, method=method, data=body, headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': ctype, 'User-Agent': 'gp-setup'})
    try:
        with urllib.request.urlopen(r, timeout=60) as x: return x.status, 'ok'
    except urllib.error.HTTPError as e: return e.code, e.read()[:900].decode(errors='replace')


def plain():   # the same upload without the bucket: tells a Workers permission from a binding permission
    m = json.dumps({'main_module': 'worker.js', 'compatibility_date': '2026-12-01', 'bindings': []})
    return re.sub(rb'(name="metadata".*?\r\n\r\n).*?\r\n', lambda x: x.group(1) + m.encode() + b'\r\n', form, count=1, flags=re.S)


if probe('GET', f'{w}/scripts')[0] != 200 or os.environ.get('GP_DIAG'):
    print('cek izin: baca Workers', probe('GET', f'{w}/scripts'), '| subdomain', probe('GET', f'{w}/subdomain'))
    print('cek izin: daftar izin akun', probe('GET', f'/accounts/{acc}/tokens/permission_groups')[0], '| akun', probe('GET', f'/accounts/{acc}')[0], '| pengaturan Workers', probe('GET', f'{w}/account-settings'))
    print('cek izin: token', probe('GET', '/user/tokens/verify')[0], '| token akun', probe('GET', f'/accounts/{acc}/tokens/verify')[0], '| hapus Worker yang tidak ada', probe('DELETE', f'{w}/scripts/gp-tidak-ada'))
    print('cek izin: tulis Worker tanpa bucket', probe('PUT', f'{w}/scripts/gp-api', plain(), 'multipart/form-data; boundary=' + sep))
call('PUT', f'{w}/scripts/gp-api', form, ctype='multipart/form-data; boundary=' + sep)
sub = (call('GET', w + '/subdomain', ok404=True) or {}).get('subdomain')
if not sub: sub = call('PUT', w + '/subdomain', {'subdomain': 'gabutproduktif'})['subdomain']
call('POST', f'{w}/scripts/gp-api/subdomain', {'enabled': True, 'previews_enabled': False})
print(f'worker: https://gp-api.{sub}.workers.dev', '(kunci terpasang)' if key else '(GP_API_KEY belum ada: menolak semua permintaan)')
if public or custom: sys.exit('GAGAL: bucket masih publik')
print('BERES')
