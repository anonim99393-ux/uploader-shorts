#!/usr/bin/env python3
"""Sets up the Cloudflare side of Proyek GP: R2 lifecycle + CORS on the bucket, the D1 database and its tables.
Safe to run again: it creates only what is missing and never drops anything. Stdlib only; run by cloud-setup.yml.
Env: CLOUDFLARE_API_TOKEN. The repo is public, so account and database ids are masked in the log."""
import json, os, sys, urllib.error, urllib.request

API, BUCKET, DB = 'https://api.cloudflare.com/client/v4', 'gp-video', 'gp-db'
HERE = os.path.dirname(os.path.abspath(__file__))
TOKEN = os.environ.get('CLOUDFLARE_API_TOKEN', '').strip()


def call(method, path, body=None, ok404=False):
    r = urllib.request.Request(API + path, method=method, data=None if body is None else json.dumps(body).encode(),
                               headers={'Authorization': 'Bearer ' + TOKEN, 'Content-Type': 'application/json', 'User-Agent': 'gp-setup'})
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
accounts = call('GET', '/accounts') or []
for a in accounts: mask(a['id'])
print(f'token: jalan, {len(accounts)} akun')
if not accounts: sys.exit('GAGAL: token tidak melihat akun mana pun (cek Account Resources)')
acc = next((a['id'] for a in accounts if call('GET', f"/accounts/{a['id']}/r2/buckets/{BUCKET}", ok404=True)), None)
if not acc: sys.exit(f'GAGAL: bucket {BUCKET} tidak ditemukan')
b = f'/accounts/{acc}/r2/buckets/{BUCKET}'
print(f'bucket {BUCKET}: ada')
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
if public or custom: sys.exit('GAGAL: bucket masih publik')
print('BERES')
