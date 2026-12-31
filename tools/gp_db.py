#!/usr/bin/env python3
"""The gp-db database (Cloudflare D1, through the gp-api Worker), next to the Git branches. Stdlib only.
Fail-safe (22-23 Dec 2026, owner): when the database cannot be reached nothing is uploaded. The old Git log is never used
instead, it could be behind and post a video twice; the video waits and goes on by itself when the database is back.
Switches in cloud/config.json on main:
  "git_write": true   everything is written to Git and copied here (sync). false = Git is let go: the workflows get the data
                      branches from the database (state: a throw-away local repository in place of "origin"), work on them
                      as always, and send back only what they changed (sync).
  "db_mode": "git"    emergency only, while git_write is true: no database at all, Git's own log decides.
Env: GP_API_KEY (or injected by the environment's proxy). Exit 12 = the database cannot be reached.

  claim PLATFORM --blob SHA --video NAME --state claim.json [--force]
        right before an upload. exit 0: go ahead; 10: already posted (prints "uploaded: <link>" like the uploaders do);
        11: another run holds it, or one died half-way: look on the platform first; 12: database down, do not upload
  posted --blob SHA --out done.json      {platform: link} where this video is already up. exit 3: db_mode is "git"
  result --state claim.json --res res/x.json --outcome success|failure|cancelled --post post.json
  results --dir res                      the same again for every platform (post-all's last job), when one did not get through
  ready   exit 0 when the database answers
  due --commit SHA   the queued video whose time has come (post-scheduled.yml): Git's queue, with the times the owner
        changed in the app when those are newer. exit 0 prints its name, or nothing; 12: database down, wait
  waiting --commit SHA   "VIDEO PLATFORM" of the next one to try again now: a video that waits for room in TikTok's drafts
        ("tiktok_wait", one at a time) or for Facebook's spam limit ("facebook_wait", worked out from the upload log)
  state [--dir DIR]   git_write false: the data branches, made from the database (nothing to do while it is true)
  sha SHA             the commit to read the queue from: SHA, or the tag "gpq" of that local repository
  get NAME            one file from the database, e.g. ideas.json, posted.json, queue/x.mp4.post.json
  to-git              rollback: write the database back to the real Git branches (before git_write goes to true again)
  sync  copy the Git branches into the database         check  compare both, exit 1 when they differ
  selftest  the anti-double rules, with a made-up video ("tes-db.mp4")
"""
import argparse, datetime as dt, glob, json, os, shutil, subprocess, sys, tempfile, threading, time, urllib.error, urllib.request

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
with open(os.path.join(ROOT, 'cloud', 'config.json')) as f: CFG = json.load(f)
PLATFORMS = ('youtube', 'tiktok', 'instagram', 'facebook')
REPLY_ON = ('youtube', 'instagram', 'facebook')   # platforms the comment bot answers on
GIT = {'on': True, 'off': False}.get(os.environ.get('GP_GIT_WRITE', ''), CFG.get('git_write') is not False)   # the variable is for tests and post_all.sh
TMP = os.environ.get('RUNNER_TEMP') or tempfile.gettempdir()
REMOTE = os.environ.get('GP_ORIGIN') or 'origin'
BASE = os.environ.get('GP_BASE') or os.path.join(TMP, 'gp-base.json')   # what "state" handed out, to know what changed


class Down(Exception): pass


def api(method, path, body=None, tries=3):
    key = os.environ.get('GP_API_KEY', '').strip()
    heads = {'Content-Type': 'application/json', 'User-Agent': 'gp-db', **({'Authorization': 'Bearer ' + key} if key else {})}
    why = ''
    for i in range(tries):
        if i: time.sleep(min(60, 3 * i) * float(os.environ.get('GP_WAIT', 1)))   # GP_WAIT: tests
        try:
            r = urllib.request.Request((os.environ.get('GP_API_URL') or CFG['api_url']) + path, method=method, headers=heads, data=None if body is None else json.dumps(body, ensure_ascii=False).encode())
            with urllib.request.urlopen(r, timeout=40) as x: return json.load(x)
        except urllib.error.HTTPError as e:
            why = f'HTTP {e.code} {e.read()[:200].decode(errors="replace")}'
            if e.code in (400, 409): break
        except (urllib.error.URLError, OSError, ValueError) as e: why = str(e)
    raise Down(why)


GOALS = {'target': 'target', 'target:long:v': 'target_long'}   # app_state key -> name in state.json: Shorts / long videos a day


def on(): return not GIT or CFG.get('db_mode', 'git') != 'git'


# ---- anti-double claims ----
SPAM, FB_DAY = 'batas anti-spam', 10   # facebook_upload.py's words for error 368; it came after the busiest days (28-29 Dec 2026)
when = lambda v: dt.datetime.fromisoformat(v.replace('Z', '+00:00'))
DOWN = 'database mati'   # post_report.py and post-all.yml look for these words


def cmd_ready(a): api('GET', '/ready', tries=2)


def cmd_posted(a):
    if not on(): sys.exit(3)
    rows = api('GET', '/posted?content_id=' + a.blob, tries=8)['rows']
    with open(a.out, 'w') as f: json.dump({r['platform']: f"{r['link'] or 'tanpa link'} ({r['at'][:16].replace('T', ' ')}, file {r['video']})" for r in rows}, f)


def cmd_claim(a):
    if os.path.exists(a.state): os.remove(a.state)
    if not on(): return
    run = f"{os.environ.get('GITHUB_RUN_ID', 'lokal')}-{os.environ.get('GITHUB_RUN_ATTEMPT', '1')}"
    me = {'content_id': a.blob, 'platform': a.platform, 'video': a.video, 'run_id': run, 'force': a.force}
    try: r = api('POST', '/claim', me, tries=8)   # about a minute and a half
    except Down as e:
        print(f'ERROR: {DOWN} ({e}). Belum diupload; videonya tetap di antrean dan dicoba lagi otomatis'); sys.exit(12)
    # an answer lost on the way: the second try finds this run's own claim
    if r.get('ok') or (r.get('status') == 'claimed' and r.get('run_id') == run):
        with open(a.state, 'w') as f: json.dump({**me, 'repost_no': r.get('repost_no', 0)}, f)
        print('database: klaim upload dicatat'); return
    if r.get('status') == 'posted':
        print(f"uploaded: {r.get('link') or 'tanpa-link'} (sudah pernah, {r.get('at')}, tidak diulang)"); sys.exit(10)
    print(f"ERROR: upload video ini ke {a.platform} pernah dimulai ({r.get('at')}) dan belum tercatat selesai. Cek dulu di {a.platform}: "
          'kalau belum tayang, jalankan lagi dengan force'); sys.exit(11)


def cmd_result(a):
    if not on() or not os.path.exists(a.state): return
    if a.outcome not in ('success', 'failure'): print('upload dihentikan di tengah: klaim dibiarkan, cek dulu sebelum diulang'); return
    with open(a.state) as f: me = json.load(f)
    with open(a.res) as f: r = json.load(f)
    post = {}
    if a.post and os.path.exists(a.post):
        with open(a.post) as f: post = json.load(f)
    pub = (post.get('youtube') or {}).get('publish_at') if me['platform'] == 'youtube' else None
    if a.res.endswith('.json'):   # for post-all's last job, should the next line fail
        with open(a.res[:-5] + '.claim', 'w') as f: json.dump({'claim': me, 'pub': pub, 'format': post.get('format')}, f)
    try: print('database: hasil dicatat' if api('POST', '/result', {**me, 'ok': bool(r.get('ok')), 'link': r.get('link'), 'error': r.get('error'),
                                                                   'format': post.get('format'), 'publish_at': pub}, tries=8)['ok'] else 'database: klaim sudah tidak ada')
    except Down as e: print(f'database: hasil belum tercatat ({e}); dicoba lagi di akhir')


def cmd_results(a):   # a result already written is left alone by the database
    for p in glob.glob(os.path.join(a.dir, '*.claim')):
        with open(p) as f: c = json.load(f)
        with open(p[:-6] + '.json') as f: r = json.load(f)
        ok = api('POST', '/result', {**c['claim'], 'ok': bool(r.get('ok')), 'link': r.get('link'), 'error': r.get('error'), 'format': c['format'], 'publish_at': c['pub']}, tries=20)['ok']
        if ok: print(f"database: hasil {c['claim']['platform']} baru tercatat sekarang")


# ---- copy of the Git branches ----
def git(*args):
    r = subprocess.run(['git', '-C', ROOT, *args], capture_output=True, text=True)
    if r.returncode: raise RuntimeError(f'git {args[0]}: {r.stderr.strip()[:200]}')
    return r.stdout


def branch(name):   # its commit, or None when the branch really does not exist; no video is downloaded
    if not git('ls-remote', REMOTE, 'refs/heads/' + name).strip(): return None
    git('fetch', '-q', '--depth', '1', '--filter=blob:none', REMOTE, 'refs/heads/' + name)
    return git('rev-parse', 'FETCH_HEAD').strip()


def utc(v):
    if not v: return None
    return dt.datetime.fromisoformat(str(v).replace('Z', '+00:00')).astimezone(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')


def read(commit, path, default):
    if not commit or path not in git('ls-tree', '--name-only', commit).split('\n'): return default
    return json.loads(git('show', f'{commit}:{path}'))


def from_git():
    out, marks, c = {}, {}, branch('post-queue'); rows = []
    stamp = lambda commit: utc(git('show', '-s', '--format=%cI', commit).strip()) if commit else dt.datetime.now(dt.timezone.utc).strftime('%Y-%m-%dT%H:%M:%SZ')
    marks['post_queue'] = stamp(c)
    ids = {l.split('\t')[1]: l.split()[2] for l in git('ls-tree', '-r', c).splitlines()} if c else {}
    for p in ids:
        if not p.startswith('queue/') or not p.endswith('.mp4.post.json'): continue
        v = p[6:-10]; d = json.loads(git('show', f'{c}:{p}')); r2 = d.get('r2') or {}
        blob = r2.get('blob') or ids.get('queue/' + v)
        if not blob: print(f'{v}: tidak ada videonya, dilewati'); continue
        at = d.get('post_at')
        rows.append({'video': v, 'content_id': blob, 'storage': 'r2' if r2 else 'git', 'r2_key': r2.get('key'), 'size_bytes': r2.get('size'),
                     'post_json': json.dumps({k: x for k, x in d.items() if k != 'facebook_wait'}, ensure_ascii=False), 'post_at': utc(at) if at != 'auto' else None,
                     'started_at': utc(d.get('started')), 'status': 'started' if d.get('started') else 'queued'})
    out['post_queue'] = rows
    c = branch('post-log')
    if c:
        n, rows = {}, []
        for e in read(c, 'posted.json', []):
            k = (e['blob'], e['platform']); n[k] = n.get(k, -1) + 1
            rows.append({'content_id': e['blob'], 'platform': e['platform'], 'repost_no': n[k], 'video': e['video'], 'status': 'posted',
                         'link': e.get('link') or None, 'format': e.get('format'), 'publish_at': utc(e.get('publish_at')), 'at': utc(e['at'])})
        out['post_log'] = rows
        marks['captions'] = stamp(c)
        out['captions'] = list({x['video']: {'video': x['video'], 'tiktok_caption': x['tiktok_caption'], 'at': utc(x['at'])}
                                for x in read(c, 'pins.json', []) if x.get('tiktok_caption')}.values())
        rep = read(c, 'replied.json', {}); hist = {(h.get('p'), str(h.get('cid'))): h for h in rep.get('history', []) if h.get('cid')}
        out['comments_seen'] = [{'purpose': 'reply', 'platform': p, 'comment_id': str(i), 'json': json.dumps(hist[p, str(i)], ensure_ascii=False) if (p, str(i)) in hist else None}
                                for p, i in dict.fromkeys([(p, str(i)) for p in REPLY_ON for i in rep.get(p, [])] + list(hist))]
        # what is wrong with an account, told to the owner once: "" = nothing
        out['comments_seen'] += [{'purpose': 'reply', 'platform': p, 'comment_id': '_error', 'json': json.dumps(rep.get(p + '_error') or '', ensure_ascii=False)} for p in REPLY_ON]
    c = branch('ideas')
    if c:
        marks['ideas'] = stamp(c)
        out['ideas'] = [{'id': str(i['id']), 'text': i['text'], 'src': i.get('src'), 'from_text': i['from'] if isinstance(i.get('from'), str) else json.dumps(i['from'], ensure_ascii=False) if i.get('from') else None,
                         'done': int(bool(i.get('done'))), 'at': utc(i['at'])} for i in read(c, 'ideas.json', [])]
        out.setdefault('comments_seen', []).extend({'purpose': 'idea', 'platform': s.split(':', 1)[0], 'comment_id': s.split(':', 1)[1], 'json': None}
                                                   for s in read(c, 'comment_seen.json', []) if ':' in s)
    c = branch('app-state')
    if c:
        s = read(c, 'state.json', {})
        out['app_state'] = [{'key': f'caption:{v}:{k}', 'value': 1, 'at': int(x)} for v, o in (s.get('captions') or {}).items() for k, x in o.items() if k in ('copied', 'hidden')]
        out['app_state'] += [{'key': k, 'value': int(s[n]['v']), 'at': int(s[n]['at'])} for k, n in GOALS.items() if s.get(n)]
    docs = []
    for b, names in (('stats', ('stats', 'trends')), ('ai', ('ai',))):
        c = branch(b)
        for name in names:
            d = read(c, name + '.json', None)
            if d is not None: docs.append({'name': name, 'json': json.dumps(d, ensure_ascii=False), 'updated_at': utc(d.get('updated_at') or d.get('at')) or '1970-01-01T00:00:00Z'})
    if docs: out['stats'] = docs
    return out, marks


# ---- Git let go: the same branches, made from the database ----
def key(t, r): return json.dumps([r[k] for k in KEYS[t]])


def to_files(d):   # {branch: {file: text}} from GET /dump, the reverse of from_git
    J = lambda v: json.dumps(v, ensure_ascii=False, indent=1); clean = lambda o: {k: v for k, v in o.items() if v is not None}; q = {}
    # refused by Facebook's spam limit before anything was sent: waits 6 hours. Never stored, the log has it (the same in cloud/worker.js)
    spam = {r['content_id']: r['at'] for r in d['post_log'] if r['platform'] == 'facebook' and r['status'] == 'failed' and SPAM in (r.get('error') or '')}
    for r in d['post_queue']:
        if r['status'] == 'done': continue
        p = json.loads(r['post_json']); p.update(post_at=r['post_at'], started=r['started_at']); at = spam.get(r['content_id'])
        if at and 'facebook' in (p.get('failed') or []): p['facebook_wait'] = {'since': at, 'next': (when(at) + dt.timedelta(hours=6)).strftime('%Y-%m-%dT%H:%M:%SZ')}
        q[f"queue/{r['video']}.post.json"] = J(clean(p))
    log = sorted((r for r in d['post_log'] if r['status'] == 'posted'), key=lambda r: (r['at'], r['repost_no'], r['id']))
    seen = d['comments_seen']; rep = {}
    for p in REPLY_ON:
        rep[p] = [r['comment_id'] for r in seen if r['purpose'] == 'reply' and r['platform'] == p and r['comment_id'] != '_error']
        e = next((json.loads(r['json'] or '""') for r in seen if r['platform'] == p and r['comment_id'] == '_error'), '')
        if e: rep[p + '_error'] = e
    rep['history'] = sorted((json.loads(r['json']) for r in seen if r['purpose'] == 'reply' and r['json'] and r['comment_id'] != '_error'), key=lambda h: str(h.get('at')))[-100:]
    st = {'captions': {}}
    for r in d['app_state']:
        if r['key'] in GOALS: st[GOALS[r['key']]] = {'v': r['value'], 'at': r['at']}
        else: _, v, k = r['key'].split(':'); st['captions'].setdefault(v, {})[k] = r['at']
    ideas = [clean({'id': i['id'], 'text': i['text'], 'at': i['at'], 'done': bool(i['done']), 'src': i['src'], 'from': None if i['from_text'] is None else
                    json.loads(i['from_text']) if i['from_text'][:1] == '[' else i['from_text']}) for i in sorted(d['ideas'], key=lambda i: (i['at'], i['id']))]
    doc = {r['name']: r['json'] for r in d['stats']}
    return {'post-queue': q, 'app-state': {'state.json': J(st)}, 'ai': {'ai.json': doc.get('ai', '{}')},
            'stats': {n + '.json': doc[n] for n in ('stats', 'trends') if n in doc},
            'ideas': {'ideas.json': J(ideas), 'comment_seen.json': J([f"{r['platform']}:{r['comment_id']}" for r in sorted((r for r in seen if r['purpose'] == 'idea'), key=lambda r: r['at'])])},
            'post-log': {'posted.json': J([clean({'video': r['video'], 'blob': r['content_id'], 'platform': r['platform'], 'link': r['link'], 'at': r['at'], 'format': r['format'], 'publish_at': r['publish_at']}) for r in log]),
                         'replied.json': J(rep), 'pins.json': J([{'video': r['video'], 'at': r['at'], 'tiktok_caption': r['tiktok_caption']} for r in sorted(d['captions'], key=lambda r: r['at'])])}}


def commit(repo, files, parent=None):
    who = {'GIT_AUTHOR_NAME': 'gp-db', 'GIT_AUTHOR_EMAIL': 'gp-db@localhost', 'GIT_COMMITTER_NAME': 'gp-db', 'GIT_COMMITTER_EMAIL': 'gp-db@localhost'}
    with tempfile.TemporaryDirectory() as tmp:
        env = {**os.environ, **who, 'GIT_INDEX_FILE': os.path.join(tmp, 'i')}
        g = lambda *x, i=None: subprocess.run(['git', '-C', repo, *x], input=i, capture_output=True, text=True, check=True, env=env).stdout.strip()
        for p, text in files.items(): g('update-index', '--add', '--cacheinfo', f"100644,{g('hash-object', '-w', '--stdin', i=text)},{p}")
        return g('commit-tree', g('write-tree'), *(['-p', parent] if parent else []), '-m', 'From the database')


def cmd_state(a):
    global REMOTE
    if GIT: return
    d = a.dir or os.path.join(TMP, 'gp-state.git'); files = to_files(api('GET', '/dump', tries=8)); shutil.rmtree(d, ignore_errors=True)
    subprocess.run(['git', 'init', '-q', '--bare', d], check=True)
    for k in ('uploadpack.allowFilter', 'uploadpack.allowAnySHA1InWant'): subprocess.run(['git', '-C', d, 'config', k, 'true'], check=True)
    for b, f in files.items():
        if not f: continue   # an empty queue has no branch, as always
        c = commit(d, f); subprocess.run(['git', '-C', d, 'update-ref', 'refs/heads/' + b, c], check=True)
        if b == 'post-queue': subprocess.run(['git', '-C', d, 'update-ref', 'refs/tags/gpq', c], check=True)
    if a.dir: REMOTE = 'file://' + d
    else: git('remote', 'set-url', 'origin', 'file://' + d)   # in a workflow, after the checkout: nothing else there needs the real one
    if files['post-queue']: git('fetch', '-q', '--force', REMOTE, 'refs/tags/gpq:refs/tags/gpq')
    with open(BASE, 'w') as f: json.dump(from_git()[0], f)
    print('data diambil dari database')


def cmd_sha(a): print(a.sha if GIT else 'gpq')


def cmd_get(a):
    f = {p: t for x in to_files(api('GET', '/dump')).values() for p, t in x.items()}
    if a.name not in f: sys.exit(f'{a.name} tidak ada. Yang ada: ' + ', '.join(sorted(f)))
    print(f[a.name])


def cmd_to_git(a):
    for b, files in to_files(api('GET', '/dump')).items():
        old = branch(b)
        if not files:
            if old: git('push', '-q', REMOTE, '--delete', b)
        else: git('push', '-q', REMOTE, commit(ROOT, files, old) + ':refs/heads/' + b)
        print(f'{b}: {len(files)} file ditulis ke Git')


def cmd_sync(a):
    if not on(): print('db_mode git: database tidak dipakai'); return
    data, at = from_git()
    if GIT:
        try: r = api('POST', '/sync', {**data, 'at': at})
        except Down as e:
            if '409' in str(e): raise
            print(f'database: belum disalin ({e}); ikut di penyalinan berikutnya'); return
        print('database disamakan dengan Git; baris berubah:', ', '.join(f'{k} {v}' for k, v in r['changed'].items() if v) or 'tidak ada'); return
    if not os.path.exists(BASE): sys.exit('GAGAL: data belum diambil dari database (gp_db.py state), jadi tidak ada yang dikirim')
    with open(BASE) as f: base = json.load(f)
    rows, gone = {}, {}
    for t, new in data.items():
        old = {key(t, r): r for r in base.get(t, [])}; now = {key(t, r): r for r in new}
        rows[t] = [r for k, r in now.items() if old.get(k) != r]
        if t in ('post_queue', 'ideas', 'captions', 'app_state'): gone[t] = [json.loads(k)[0] for k in old if k not in now]
    if not any(rows.values()) and not any(gone.values()): print('database: tidak ada yang berubah'); return
    r = api('POST', '/delta', {'rows': {t: v for t, v in rows.items() if v}, 'del': {t: v for t, v in gone.items() if v}}, tries=14)   # nothing else keeps it now: about 6 minutes
    with open(BASE, 'w') as f: json.dump(data, f)
    print('database: perubahan disimpan:', ', '.join(f'{k} {v}' for k, v in r['changed'].items() if v) or 'tidak ada')


def newer(g, d):   # the time that counts: Git's texts g, the database's d ("edited" = when the owner changed it)
    return d if d and (d.get('edited') or '') > (g.get('edited') or '') else g


def cmd_due(a):
    if not on(): sys.exit(3)   # db_mode git
    db = {r['video']: r['post'] for r in api('GET', '/queue', tries=2)}; now = dt.datetime.now(dt.timezone.utc); due = []
    for p in git('ls-tree', '--name-only', a.commit, 'queue/').split():
        if not p.endswith('.mp4.post.json'): continue
        v = p[6:-10]; g = json.loads(git('show', f'{a.commit}:{p}')); at = newer(g, db.get(v)).get('post_at')
        if g.get('started') or not at: continue
        when = dt.datetime.fromisoformat(at.replace('Z', '+00:00'))
        if when <= now: due.append((when, v))
    if due: print(min(due)[1])


def tt_rank(d, day):   # who gets the next place in TikTok's drafts: ⬆️ in the app, then a video with a last day, then the oldest; a day that is over = last (app.js ttRank)
    b = d.get('best_before')
    return '0' + d['tiktok_first'] if d.get('tiktok_first') else '1' + b if b and b >= day else '3' + b if b else '2' + (d['tiktok_wait'].get('since') or '')


def next_waiting(items, posted, now):   # items: {video: its post.json}
    """(video, platform) to try again now, or None. Drafts full = full for every video, so only one tries every 30 minutes
    (1 Jan 2027: 7 waiting videos made a failed run every 5 minutes); when it gets in, the next one follows at once.
    Facebook: one at a time, 6 hours after the last refusal, an hour after the last post, by day, and never more than FB_DAY posts in 24 hours."""
    ok = {v: d for v, d in items.items() if d.get('started') and not ((d.get('r2') or {}).get('at') and now - when(d['r2']['at']) > dt.timedelta(days=29))}
    wib = now + dt.timedelta(hours=7); nxt = lambda d, k: when(d[k]['next']) if d[k].get('next') else now
    tt = {v: d for v, d in ok.items() if d.get('tiktok_wait')}; full = {v: d for v, d in tt.items() if d['tiktok_wait'].get('why') != 'busy'}
    busy = [(nxt(d, 'tiktok_wait'), v) for v, d in tt.items() if v not in full and nxt(d, 'tiktok_wait') <= now]
    if busy: return min(busy)[1], 'tiktok'
    if full and max(nxt(d, 'tiktok_wait') for d in full.values()) <= now: return min(full, key=lambda v: tt_rank(full[v], wib.strftime('%Y-%m-%d')) + v), 'tiktok'
    fb = {v: d for v, d in ok.items() if d.get('facebook_wait')}; day = [when(x['at']) for x in posted if x.get('platform') == 'facebook' and now - when(x['at']) < dt.timedelta(days=1)]
    if fb and max(nxt(d, 'facebook_wait') for d in fb.values()) <= now and 6 <= wib.hour < 23 and len(day) < FB_DAY and not (day and now - max(day) < dt.timedelta(hours=1)):
        return min(fb, key=lambda v: (fb[v]['started'], v)), 'facebook'


def cmd_waiting(a):
    items = {p[6:-10]: json.loads(git('show', f'{a.commit}:{p}')) for p in git('ls-tree', '--name-only', a.commit, 'queue/').split() if p.endswith('.mp4.post.json')}
    if not any(d.get('tiktok_wait') or d.get('facebook_wait') for d in items.values()): return
    r = next_waiting(items, read(branch('post-log'), 'posted.json', []), dt.datetime.now(dt.timezone.utc))
    if r: print(*r)


KEYS = {'post_queue': ('video',), 'post_log': ('content_id', 'platform', 'repost_no'), 'captions': ('video',), 'ideas': ('id',),
        'app_state': ('key',), 'stats': ('name',), 'comments_seen': ('purpose', 'platform', 'comment_id')}


def cmd_check(a):
    if not GIT: api('GET', '/ready'); print('Git sudah dilepas: database berdiri sendiri, tidak ada yang dibandingkan'); return
    (want, _), have, bad = from_git(), api('GET', '/dump'), []
    have['post_queue'] = [r for r in have['post_queue'] if r['status'] != 'done']
    have['post_log'] = [r for r in have['post_log'] if r['status'] == 'posted']   # claims and failures are not in Git
    for t, rows in want.items():
        kt = lambda r: tuple(r[k] for k in KEYS[t])
        g, d = {kt(r): r for r in rows}, {kt(r): r for r in have[t]}
        miss = [k for k in g if k not in d]; extra = [k for k in d if k not in g] if t != 'comments_seen' else []
        diff = [k for k in g if k in d and any(g[k][c] != d[k].get(c) for c in g[k] if not (t == 'comments_seen' and g[k][c] is None))]
        ok = not (miss or extra or diff); print(('SAMA  ' if ok else 'BEDA  ') + f'{t}: Git {len(g)}, database {len(d)}')
        if not ok: bad.append(t); print('      kurang', miss[:5], 'lebih', extra[:5], 'isi beda', diff[:5])
    sys.exit('BEDA: ' + ', '.join(bad) if bad else print('BERES: database sama dengan Git'))


def cmd_selftest(a):
    bad = []; me = {'content_id': os.urandom(20).hex(), 'platform': 'youtube', 'video': 'tes-db.mp4'}
    def check(name, ok, got):
        print(('LOLOS ' if ok else 'GAGAL ') + name + ('' if ok else f' ({got})')); ok or bad.append(name)
    got = []; ts = [threading.Thread(target=lambda i=i: got.append(api('POST', '/claim', {**me, 'run_id': f'tes-{i}'}))) for i in range(6)]
    [t.start() for t in ts]; [t.join() for t in ts]
    wins = [g for g in got if g['ok']]; check('6 klaim barengan: cuma 1 yang menang', len(got) == 6 and len(wins) == 1, got)
    run = next(g for g in got if not g['ok'])['run_id']
    r = api('POST', '/result', {**me, 'repost_no': 0, 'run_id': run, 'ok': False, 'error': 'tes'}); check('hasil gagal dicatat', r['ok'], r)
    r = api('POST', '/claim', {**me, 'run_id': 'tes-ulang'}); check('yang gagal boleh diulang', r['ok'], r)
    r = api('POST', '/result', {**me, 'repost_no': 0, 'run_id': 'orang-lain', 'ok': True}); check('hasil dari run lain ditolak', not r['ok'], r)
    r = api('POST', '/result', {**me, 'repost_no': 0, 'run_id': 'tes-ulang', 'ok': True, 'link': 'https://contoh/1'}); check('hasil sukses dicatat', r['ok'], r)
    r = api('POST', '/claim', {**me, 'run_id': 'tes-3'}); check('yang sudah tayang ditolak, link lama dikasih', not r['ok'] and r['status'] == 'posted' and r['link'] == 'https://contoh/1', r)
    r = api('POST', '/claim', {**me, 'platform': 'tiktok', 'run_id': 'tes-4'}); check('platform lain tetap boleh', r['ok'], r)
    r = api('POST', '/claim', {**me, 'run_id': 'tes-5', 'force': True}); check('force dari owner jadi upload ke-2', r['ok'] and r['repost_no'] == 1, r)
    sys.exit('GAGAL: ' + ', '.join(bad) if bad else print('BERES'))


if __name__ == '__main__':
    p = argparse.ArgumentParser(); s = p.add_subparsers(dest='cmd', required=True)
    c = s.add_parser('claim'); c.add_argument('platform', choices=PLATFORMS); c.add_argument('--force', action='store_true')
    for o in ('--blob', '--video', '--state'): c.add_argument(o, required=True)
    c = s.add_parser('result'); c.add_argument('--post')
    for o in ('--state', '--res', '--outcome'): c.add_argument(o, required=True)
    s.add_parser('due').add_argument('--commit', required=True); s.add_parser('waiting').add_argument('--commit', required=True)
    c = s.add_parser('posted'); c.add_argument('--blob', required=True); c.add_argument('--out', required=True)
    c = s.add_parser('results'); c.add_argument('--dir', required=True)
    s.add_parser('state').add_argument('--dir'); s.add_parser('sha').add_argument('sha'); s.add_parser('get').add_argument('name')
    for n in ('ready', 'to-git', 'sync', 'check', 'selftest'): s.add_parser(n)
    a = p.parse_args()
    try: globals()['cmd_' + a.cmd.replace('-', '_')](a)
    except Down as e: print(f'GAGAL: {DOWN}: {e}', file=sys.stderr); sys.exit(12)
    except RuntimeError as e: sys.exit(f'GAGAL: {e}')
