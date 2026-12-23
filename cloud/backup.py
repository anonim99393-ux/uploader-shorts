#!/usr/bin/env python3
"""Backups of the gp-db database (Cloudflare D1). Stdlib only; run by .github/workflows/db-backup.yml. Guide: cloud/BACKUP.md

  backup                  export every table to backup/gp-db/<time>.json.gz in the R2 bucket (deleted after 30 days);
                          --out FILE also keeps it here. Refuses an export that does not load or lost upload records.
  test [--file KEY]       prove a backup (default: the newest) can be restored: into a new, separate database, compare
                          every row, try a double upload record, then delete that test database. gp-db is not touched.
  restore --file KEY --confirm "PULIHKAN gp-db"
                          put a backup back into gp-db: a backup of the present state first, upload records gp-db still
                          has are kept, waiting videos come back on hold, and the tables are swapped in one step.
  list                    the backups there are
Env: CLOUDFLARE_API_TOKEN, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY."""
import argparse, datetime as dt, gzip, json, os, re, sqlite3, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, os.path.join(HERE, '..', 'tools'))
import r2   # noqa: E402

API = os.environ.get('CF_API', 'https://api.cloudflare.com/client/v4')
DB, PREFIX, CONFIRM = 'gp-db', 'backup/gp-db/', 'PULIHKAN gp-db'
NEEDED = ('post_queue', 'post_log', 'stats', 'ideas', 'app_state', 'captions', 'comments_seen')


class Stop(Exception): pass


def call(method, path, body=None):
    url = f"{API}/accounts/{r2.env('R2_ACCOUNT_ID')}/d1/database{path}"
    r = urllib.request.Request(url, method=method, data=None if body is None else json.dumps(body, ensure_ascii=False).encode(),
                               headers={'Authorization': 'Bearer ' + r2.env('CLOUDFLARE_API_TOKEN'), 'Content-Type': 'application/json', 'User-Agent': 'gp-backup'})
    for i in range(4):
        try:
            with urllib.request.urlopen(r, timeout=120) as x: return json.load(x).get('result')
        except urllib.error.HTTPError as e:
            why = f'HTTP {e.code} {e.read()[:300].decode(errors="replace")}'
            if e.code < 500 and e.code != 429: break
        except (urllib.error.URLError, OSError) as e: why = str(e)
        if method == 'POST' and body and not str(body.get('sql', '')).lstrip().upper().startswith('SELECT'): break   # never repeat a write blindly
        time.sleep(5 * (i + 1))
    raise Stop(f'D1 {method} {path[-12:]}: {why}')


def find(name): return next((d['uuid'] for d in call('GET', f'?name={name}') or [] if d['name'] == name), None)
def run(db, sql, params=None): return [x.get('results') or [] for x in call('POST', f'/{db}/query', {'sql': sql, **({'params': params} if params else {})})]


def export(db):
    objs = run(db, "SELECT type, name, sql FROM sqlite_master WHERE sql IS NOT NULL AND name NOT LIKE 'sqlite_%' AND name NOT LIKE '\\_cf%' ESCAPE '\\' ORDER BY type DESC, name")[0]
    names = [o['name'] for o in objs if o['type'] == 'table']
    rows = run(db, '; '.join(f'SELECT * FROM "{n}"' for n in names))   # one batch: every table at the same moment
    return {'format': 1, 'db': DB, 'at': dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ'), 'schema': [o['sql'] for o in objs], 'tables': dict(zip(names, rows))}


def loads(doc):   # the export as a real database in memory: rows per table, or Stop when something is wrong with it
    miss = [t for t in NEEDED if t not in doc['tables']]
    if miss: raise Stop('tabel hilang: ' + ', '.join(miss))
    c = sqlite3.connect(':memory:')
    try:
        for s in doc['schema']: c.execute(s)
        for t, rows in doc['tables'].items():
            for r in rows: c.execute(f'INSERT INTO "{t}" ({", ".join(r)}) VALUES ({", ".join("?" * len(r))})', list(r.values()))
        if c.execute('PRAGMA integrity_check').fetchone()[0] != 'ok': raise Stop('integrity_check gagal')
        x = c.execute('SELECT content_id, platform, repost_no FROM post_log LIMIT 1').fetchone()
        if x:
            try: c.execute("INSERT INTO post_log (content_id, platform, repost_no, video, status, at) VALUES (?, ?, ?, 'x', 'claimed', 'x')", x)
            except sqlite3.IntegrityError: pass
            else: raise Stop('UNIQUE anti-dobel hilang dari skema')
    except sqlite3.Error as e: raise Stop(f'export tidak bisa dimuat: {e}')
    return {t: len(r) for t, r in doc['tables'].items()}


def newest():
    k = [k for k, _ in r2.listing(PREFIX) if re.search(r'/\d{4}-\d\d-\d\dT\d{6}Z\.json\.gz$', k)]
    return k[-1] if k else None


def fetch(key):
    if not key.startswith(PREFIX): key = PREFIX + key
    s, b = r2.fetch('GET', r2.signed_url('GET', key))
    if s != 200: raise Stop(f'{key} tidak ada di R2 (HTTP {s})')
    return key, json.loads(gzip.decompress(b))


def save(doc, tag=''):
    key = PREFIX + tag + doc['at'].replace(':', '') + '.json.gz'; raw = gzip.compress(json.dumps(doc, ensure_ascii=False).encode(), 9)
    s, b = r2.fetch('PUT', r2.signed_url('PUT', key), raw)
    if s != 200: raise Stop(f'R2 menolak backup (HTTP {s})')
    if fetch(key)[1] != doc: raise Stop('backup di R2 tidak sama dengan yang dikirim')
    return key, raw


def insert(db, table, into, rows):   # as one JSON parameter: no size trouble with the big stats document
    if not rows: return
    cols = list(rows[0])
    for i in range(0, len(rows), 400):
        run(db, f'INSERT INTO "{into}" ({", ".join(cols)}) SELECT ' + ', '.join(f"json_extract(value, '$.{c}')" for c in cols) + ' FROM json_each(?1)',
            [json.dumps(rows[i:i + 400], ensure_ascii=False)])


def key_of(r): return json.dumps(r, sort_keys=True, ensure_ascii=False)
def same(a, b): return {t: sorted(map(key_of, r)) for t, r in a['tables'].items()} == {t: sorted(map(key_of, r)) for t, r in b['tables'].items()}


def cmd_backup(a):
    db = find(DB)
    if not db: raise Stop(f'database {DB} tidak ada')
    doc = export(db); n = loads(doc); last = newest()
    print('isi:', ', '.join(f'{t} {c}' for t, c in n.items()))
    warn = ''
    if last:
        old = len(fetch(last)[1]['tables']['post_log'])
        if n['post_log'] < old: warn = f'catatan upload menyusut dari {old} ke {n["post_log"]}'   # they are never deleted
    key, raw = save(doc)
    print(f'tersimpan: {key} ({len(raw) / 1024:.0f} KB), sudah dibaca ulang dan sama')
    if a.out:
        with open(a.out, 'wb') as f: f.write(raw)
    if warn: raise Stop(warn + ': backup lama jangan ditimpa, cek dulu')


def cmd_test(a):
    key, doc = fetch(a.file or newest() or ''); print('diuji:', key); name = 'gp-db-tes-' + os.urandom(4).hex()
    db = call('POST', '', {'name': name, 'primary_location_hint': 'apac'})['uuid']
    try:
        for s in doc['schema']: run(db, s)
        for t, rows in doc['tables'].items(): insert(db, t, t, rows)
        back = export(db)
        if not same(doc, back): raise Stop('isi database uji beda dengan backup')
        print('LOLOS semua baris sama:', sum(map(len, doc['tables'].values())), 'baris di', len(doc['tables']), 'tabel')
        x = doc['tables']['post_log'][0]
        try: insert(db, 'post_log', 'post_log', [{**{k: v for k, v in x.items() if k != 'id'}, 'video': 'dobel.mp4'}])
        except Stop as e:
            if 'UNIQUE' not in str(e): raise
            print('LOLOS catatan upload dobel ditolak database hasil pemulihan')
        else: raise Stop('database hasil pemulihan menerima catatan dobel')
    finally:
        call('DELETE', '/' + db); print('database uji dihapus:', name)


def cmd_restore(a):
    if a.confirm != CONFIRM: raise Stop(f'tulis persis di kolom konfirmasi: {CONFIRM}')
    if not a.file: raise Stop('pilih file backup-nya dulu (mode list)')
    key, doc = fetch(a.file); loads(doc); db = find(DB) or call('POST', '', {'name': DB, 'primary_location_hint': 'apac'})['uuid']
    keep = []
    try:
        now = export(db)
        if now['tables']:
            print('keadaan sekarang disimpan dulu:', save(now, 'sebelum-pulih-')[0])
            have = {(r['content_id'], r['platform'], r['repost_no']) for r in doc['tables']['post_log']}
            keep = [{k: v for k, v in r.items() if k != 'id'} for r in now['tables'].get('post_log', []) if (r['content_id'], r['platform'], r['repost_no']) not in have]
    except Stop as e:
        if not a.force: raise Stop(f'isi gp-db sekarang tidak bisa disimpan ({e}). Kalau memang sudah rusak, jalankan lagi dengan force')
    held = 0
    for r in doc['tables']['post_queue']:   # which of them went up after this backup is not known here: the owner decides
        if r['status'] != 'done': r.update(post_at=None, started_at=None, status='queued'); p = json.loads(r['post_json']); p.pop('started', None); p.pop('post_at', None); r['post_json'] = json.dumps(p, ensure_ascii=False); held += 1
    tables = [s for s in doc['schema'] if re.match(r'\s*CREATE TABLE', s, re.I)]; other = [s for s in doc['schema'] if s not in tables]; swap = []
    for t, rows in doc['tables'].items():
        sql = next(s for s in tables if re.match(rf'\s*CREATE TABLE\s+(IF NOT EXISTS\s+)?"?{t}"?\s*\(', s, re.I)); tmp = t + '__pulih'
        run(db, f'DROP TABLE IF EXISTS "{tmp}"'); run(db, re.sub(rf'(CREATE TABLE\s+(?:IF NOT EXISTS\s+)?)"?{t}"?', rf'\1"{tmp}"', sql, count=1, flags=re.I)); insert(db, t, tmp, rows)
        if t == 'post_log': insert(db, t, tmp, keep)
        got = run(db, f'SELECT COUNT(*) AS n FROM "{tmp}"')[0][0]['n']
        if got != len(rows) + (len(keep) if t == 'post_log' else 0): raise Stop(f'{t}: cuma {got} baris masuk; gp-db belum diubah')
        swap += [f'DROP TABLE IF EXISTS "{t}"', f'ALTER TABLE "{tmp}" RENAME TO "{t}"']
    run(db, ';\n'.join(swap + other))
    print(f'BERES: gp-db dipulihkan dari {key}; {len(keep)} catatan upload yang lebih baru tetap disimpan; {held} video di antrean DITAHAN.')
    print('Cek dulu di YouTube/TikTok/Instagram mana yang sudah naik, baru atur jam video lainnya di app.')


def cmd_list(a):
    for k, n in r2.listing(PREFIX): print(f'{k[len(PREFIX):]}  {n / 1024:.0f} KB')


if __name__ == '__main__':
    p = argparse.ArgumentParser(); p.add_argument('cmd', choices=['backup', 'test', 'restore', 'list'])
    p.add_argument('--file', default=''); p.add_argument('--confirm', default=''); p.add_argument('--force', action='store_true'); p.add_argument('--out')
    a = p.parse_args()
    try: globals()['cmd_' + a.cmd](a)
    except (Stop, RuntimeError) as e: sys.exit(f'GAGAL: {e}')
