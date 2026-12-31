#!/usr/bin/env python3
"""Sets up the Cloudflare side of Proyek GP: R2 lifecycle + CORS on the bucket, the D1 database and its tables.
Safe to run again: it creates only what is missing and drops nothing but post_log and app_state after copying them into a new table (once, to add Facebook / the target for long videos). Stdlib only; run by cloud-setup.yml.
Env: CLOUDFLARE_API_TOKEN. The repo and its logs are public: the account id may show (it is no key), keys never."""
import json, os, re, subprocess, sys, urllib.error, urllib.request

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
# post_log made before Facebook was added only allows youtube/tiktok/instagram: SQLite cannot change a CHECK, so the
# table is copied into a new one (same columns, same rows, ids kept) and swapped in. Rows are counted before the swap.
old = call('POST', q, {'sql': "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'post_log'"})[0]['results']
if old and "'facebook'" not in old[0]['sql']:
    new = re.search(r'CREATE TABLE IF NOT EXISTS post_log \((.*?)\n\);', load('schema.sql'), re.S).group(1)
    cols = 'id, content_id, platform, repost_no, video, status, link, format, publish_at, error, run_id, at'
    call('POST', q, {'sql': f'DROP TABLE IF EXISTS post_log_new; CREATE TABLE post_log_new ({new}\n); '
                            f'INSERT INTO post_log_new ({cols}) SELECT {cols} FROM post_log;'})
    n = [call('POST', q, {'sql': f'SELECT count(*) AS n FROM {t}'})[0]['results'][0]['n'] for t in ('post_log', 'post_log_new')]
    if n[0] != n[1]: sys.exit(f'GAGAL: salinan post_log tidak lengkap ({n[1]} dari {n[0]} baris); tabel lama tidak diubah')
    call('POST', q, {'sql': 'DROP TABLE post_log; ALTER TABLE post_log_new RENAME TO post_log; '
                            'CREATE INDEX IF NOT EXISTS post_log_at ON post_log (at);'})
    print(f'post_log: Facebook ditambahkan ({n[0]} baris catatan upload ikut dipindah)')
# the same for app_state, made before the target for long videos (1 Jan 2027). The last step copies once more, so a choice
# made in between is kept.
old = call('POST', q, {'sql': "SELECT sql FROM sqlite_master WHERE type = 'table' AND name = 'app_state'"})[0]['results']
if old and "'target:long:v'" not in old[0]['sql']:
    new = re.search(r'CREATE TABLE IF NOT EXISTS app_state \((.*?)\n\);', load('schema.sql'), re.S).group(1)
    copy = 'INSERT OR REPLACE INTO app_state_new (key, value, at) SELECT key, value, at FROM app_state;'
    call('POST', q, {'sql': f'DROP TABLE IF EXISTS app_state_new; CREATE TABLE app_state_new ({new}\n); {copy}'})
    n = [call('POST', q, {'sql': f'SELECT count(*) AS n FROM {t}'})[0]['results'][0]['n'] for t in ('app_state', 'app_state_new')]
    if n[0] > n[1]: sys.exit(f'GAGAL: salinan app_state tidak lengkap ({n[1]} dari {n[0]} baris); tabel lama tidak diubah')
    call('POST', q, {'sql': f'{copy} DROP TABLE app_state; ALTER TABLE app_state_new RENAME TO app_state;'})
    print(f'app_state: target video panjang ditambahkan ({n[0]} baris ikut dipindah)')
call('POST', q, {'sql': "DELETE FROM post_log WHERE video = 'tes-db.mp4'"})   # left by gp_db.py selftest
if sys.argv[1:] == ['cleanup']: sys.exit()
rows = call('POST', q, {'sql': "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY name"})[0]['results']
print('tabel:', ', '.join(r['name'] for r in rows))

# the Worker (cloud/worker.js), with the bucket and its key bound to it
def git_write():   # the switch counts only as it stands on main: trying a branch must not turn anything off or on
    r = subprocess.run('git fetch -q origin main && git show FETCH_HEAD:cloud/config.json', shell=True, capture_output=True, text=True, cwd=HERE)
    if r.returncode: sys.exit('GAGAL: cloud/config.json di main tidak bisa dibaca')
    return json.loads(r.stdout).get('git_write') is not False


w = f'/accounts/{acc}/workers'; key = os.environ.get('GP_API_KEY', '').strip()
if key and len(key) < 32: sys.exit('GAGAL: GP_API_KEY terlalu pendek (minimal 32 karakter)')
meta = {'main_module': 'worker.js', 'compatibility_date': '2026-12-01',
        'bindings': [{'type': 'r2_bucket', 'name': 'VIDEOS', 'bucket_name': BUCKET}, {'type': 'd1', 'name': 'DB', 'id': db['uuid']},
                     {'type': 'plain_text', 'name': 'GIT_WRITE', 'text': 'on' if git_write() else 'off'}]
        + ([{'type': 'secret_text', 'name': 'GP_API_KEY', 'text': key}] if key else [])}
sep = 'gp' + os.urandom(12).hex()
form = (f'--{sep}\r\nContent-Disposition: form-data; name="metadata"\r\nContent-Type: application/json\r\n\r\n{json.dumps(meta)}\r\n'
        f'--{sep}\r\nContent-Disposition: form-data; name="worker.js"; filename="worker.js"\r\n'
        f'Content-Type: application/javascript+module\r\n\r\n{load("worker.js")}\r\n--{sep}--\r\n').encode()
call('PUT', f'{w}/scripts/gp-api', form, ctype='multipart/form-data; boundary=' + sep)
sub = (call('GET', w + '/subdomain', ok404=True) or {}).get('subdomain')
if not sub: sub = call('PUT', w + '/subdomain', {'subdomain': 'gabutproduktif'})['subdomain']
call('POST', f'{w}/scripts/gp-api/subdomain', {'enabled': True, 'previews_enabled': False})
print('git_write di main:', 'on' if git_write() else 'off')
print(f'worker: https://gp-api.{sub}.workers.dev', '(kunci terpasang)' if key else '(GP_API_KEY belum ada: menolak semua permintaan)')
if public or custom: sys.exit('GAGAL: bucket masih publik')
print('BERES')
