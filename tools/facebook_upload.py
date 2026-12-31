#!/usr/bin/env python3
"""Post a finished video to the owner's Facebook Page as a Reel (Graph API, Page Reels). Stdlib only.

  post: upload VIDEO with --caption-file to the Page; prints "uploaded: <link>"
  info: check the token and print the Page it posts to (no upload)
  connect: trade the code from facebook-callback.html (env FB_CODE) for a never-expiring Page token -> --token-file
           (needs FB_APP_ID, FB_APP_SECRET; FB_REDIRECT_URI = the callback page's address)
Env: FB_PAGE_TOKEN (secret) = a long-lived USER token (Access Token Debugger, "Extend Access Token") with
     pages_show_list, pages_read_engagement, pages_manage_posts (+ pages_manage_engagement for auto-replies),
     or a Page token. FB_PAGE_ID (repo variable, optional) picks the Page when the account has several.
     FB_APP_ID + FB_APP_SECRET (optional): a short-lived user token is then extended here automatically.
The Page token got from a long-lived user token never expires; it is saved in --token-file (the workflow keeps it
encrypted in the "facebook" release), so posting keeps working after the 60-day user token runs out.
Every video is sent as a Reel first (Meta's docs say 3-90 seconds; longer ones are tried anyway); when Facebook refuses
the Reel, it is posted as a normal Page video (that needs a permission newer Meta apps may not offer).
"""
import argparse, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
VER = os.environ.get('FB_VERSION', 'v24.0')
GRAPH = os.environ.get('FB_GRAPH', 'https://graph.facebook.com')
RUPLOAD = os.environ.get('FB_RUPLOAD', 'https://rupload.facebook.com')
REEL_MAX = 90


class Fail(Exception):
    pass


def die(msg):
    print('ERROR: ' + msg, file=sys.stderr); sys.exit(1)


def mask(*vals):
    if os.environ.get('GITHUB_ACTIONS'):
        for v in vals:
            if v: print('::add-mask::' + str(v))


def call(method, url, fields=None, data=None, headers=None, timeout=120):
    if fields is not None and method == 'GET':
        url += ('&' if '?' in url else '?') + urllib.parse.urlencode(fields)
    elif fields is not None:
        data = urllib.parse.urlencode(fields).encode()
        headers = {**(headers or {}), 'Content-Type': 'application/x-www-form-urlencoded'}
    req = urllib.request.Request(url, data=data, method=method, headers=headers or {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            err = json.loads(raw).get('error', {})
            msg = err.get('error_user_msg') or err.get('message') or raw[:300]
            raise Fail(f'{url.split("?")[0]} -> HTTP {e.code}: {msg} (code {err.get("code")}, subcode {err.get("error_subcode")})')
        except (ValueError, AttributeError):
            raise Fail(f'{url.split("?")[0]} -> HTTP {e.code}: {raw[:300]!r}')


def clean_token(raw):
    raw = raw.strip().strip('"\'')
    if 'access_token=' in raw: raw = raw.split('access_token=', 1)[1].split('&')[0]
    return re.sub(r'\s+', '', raw)


def save(path, tok):
    mask(tok.get('access_token'))
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f: json.dump(tok, f)


def debug(token):
    try:
        return call('GET', f'{GRAPH}/{VER}/debug_token', {'input_token': token, 'access_token': token}).get('data', {})
    except Fail:
        return {}


def page_from_secret():
    """Turn the FB_PAGE_TOKEN secret into {access_token (Page), page_id, page_name, expires_at}."""
    raw = os.environ.get('FB_PAGE_TOKEN', '').strip()
    if not raw: raise Fail('Facebook belum disambungkan: isi secret FB_PAGE_TOKEN')
    t = clean_token(raw); mask(t)
    info = debug(t)
    kind, exp = info.get('type'), int(info.get('expires_at') or 0)
    print(f'token from FB_PAGE_TOKEN: {len(t)} characters, type {kind or "?"}, '
          + ('never expires' if not exp else f'expires in {max(0, exp - int(time.time())) // 3600} hours'))
    if info and not info.get('is_valid', True):
        raise Fail('token FB_PAGE_TOKEN sudah tidak berlaku: bikin token baru dan ganti secret FB_PAGE_TOKEN')
    app_id, app_secret = os.environ.get('FB_APP_ID', '').strip(), os.environ.get('FB_APP_SECRET', '').strip()
    if kind == 'USER' and exp and exp - time.time() < 7 * 86400 and app_id and app_secret:
        j = call('GET', f'{GRAPH}/{VER}/oauth/access_token', {'grant_type': 'fb_exchange_token', 'client_id': app_id,
                                                             'client_secret': app_secret, 'fb_exchange_token': t})
        t = j['access_token']; mask(t); print('user token extended to a long-lived one')
    want = os.environ.get('FB_PAGE_ID', '').strip()
    if kind != 'PAGE':
        try:
            pages = call('GET', f'{GRAPH}/{VER}/me/accounts', {'fields': 'id,name,access_token', 'limit': 100,
                                                               'access_token': t}).get('data', [])
        except Fail as e:
            if kind == 'USER': raise
            pages = None; print(f'not a user token ({e}); using it as a Page token')
        if pages is not None:
            if not pages:
                raise Fail('akun Facebook ini tidak mengelola Page apa pun (atau izin pages_show_list belum dicentang)')
            pg = next((p for p in pages if p['id'] == want), None) if want else pages[0]
            if not pg: raise Fail(f'Page {want} (variabel FB_PAGE_ID) tidak ada di akun ini: ' +
                                  ', '.join(f'{p["name"]} ({p["id"]})' for p in pages))
            if len(pages) > 1 and not want:
                print('several Pages: ' + ', '.join(f'{p["name"]} ({p["id"]})' for p in pages) +
                      f'; using {pg["name"]}. Set the repo variable FB_PAGE_ID to pick another.')
            mask(pg['access_token'])
            pexp = int(debug(pg['access_token']).get('expires_at') or 0)
            if pexp: print('note: this Page token expires (the user token was short-lived): extend the user token '
                           'in the Access Token Debugger and replace FB_PAGE_TOKEN')
            return {'access_token': pg['access_token'], 'page_id': pg['id'], 'page_name': pg['name'], 'expires_at': pexp}
    me = call('GET', f'{GRAPH}/{VER}/me', {'fields': 'id,name', 'access_token': t})
    if want and me['id'] != want: raise Fail(f'token ini untuk Page {me["name"]} ({me["id"]}), bukan FB_PAGE_ID {want}')
    return {'access_token': t, 'page_id': me['id'], 'page_name': me.get('name'), 'expires_at': exp}


def src_id():
    """Which FB_PAGE_TOKEN secret a saved Page token came from (a short hash, never the token)."""
    import hashlib
    raw = os.environ.get('FB_PAGE_TOKEN', '').strip()
    return hashlib.sha256(clean_token(raw).encode()).hexdigest()[:16] if raw else None


def fresh(path):
    """The saved Page token if it still works, else a new one from the FB_PAGE_TOKEN secret (saved to path)."""
    if path and os.path.exists(path) and os.path.getsize(path):
        try:
            tok = json.load(open(path)); mask(tok['access_token'])
            want = os.environ.get('FB_PAGE_ID', '').strip()
            sc = debug(tok['access_token']).get('scopes') or []
            if src_id() and tok.get('src') not in (None, src_id()):
                print('FB_PAGE_TOKEN was replaced: making the Page token again from it')
            elif sc and 'pages_manage_posts' not in sc:
                print('saved Page token cannot post (no pages_manage_posts): making a new one from FB_PAGE_TOKEN')
            elif (not want or want == tok['page_id']) and not (tok.get('expires_at') and tok['expires_at'] < time.time() + 600):
                call('GET', f'{GRAPH}/{VER}/{tok["page_id"]}', {'fields': 'id', 'access_token': tok['access_token']})
                return tok
        except (Fail, ValueError, KeyError) as e:
            print(f'saved Page token not usable ({e}); making a new one from FB_PAGE_TOKEN')
    tok = page_from_secret(); tok['src'] = src_id()
    print(f'Page: {tok["page_name"]} (id {tok["page_id"]})')
    if path: save(path, tok)
    return tok


def reel(tok, video, caption):
    pid, acc = tok['page_id'], tok['access_token']
    j = call('POST', f'{GRAPH}/{VER}/{pid}/video_reels', {'upload_phase': 'start', 'access_token': acc})
    vid = j['video_id']; print(f'reel {vid} started; uploading the file')
    size = os.path.getsize(video)
    with open(video, 'rb') as f: body = f.read()
    r = call('POST', f'{RUPLOAD}/video-upload/{VER}/{vid}', data=body, timeout=900,
             headers={'Authorization': 'OAuth ' + acc, 'offset': '0', 'file_size': str(size),
                      'Content-Type': 'application/octet-stream'})
    if not r.get('success'): raise Fail(f'upload ke Facebook tidak berhasil: {r}')
    call('POST', f'{GRAPH}/{VER}/{pid}/video_reels', {'upload_phase': 'finish', 'video_id': vid, 'video_state': 'PUBLISHED',
                                                      'description': caption, 'access_token': acc})
    last = None
    for _ in range(int(os.environ.get('FB_TRIES', 60))):   # up to ~10 minutes
        time.sleep(float(os.environ.get('FB_POLL', 10)))
        # the Reel is with Facebook now: a question that fails must not read as "refused" (it would be posted a second time)
        try: s = call('GET', f'{GRAPH}/{VER}/{vid}', {'fields': 'status', 'access_token': acc}).get('status', {})
        except (Fail, OSError) as e: print(f'status not readable, asking again: {e}'); continue
        pub = (s.get('publishing_phase') or {}).get('status')
        state = f'{s.get("video_status")} / processing {(s.get("processing_phase") or {}).get("status")} / publishing {pub}'
        if state != last: last = state; print('status: ' + state)
        if s.get('video_status') == 'error' or 'error' in (pub, (s.get('processing_phase') or {}).get('status')):
            errs = [p.get('errors') for p in s.values() if isinstance(p, dict) and p.get('errors')]
            raise Fail(f'Facebook gagal memproses video: {errs or s}')
        if pub == 'complete' or s.get('video_status') == 'published': break
    else:
        print('note: Facebook is still processing after 10 minutes; it will appear on the Page once done')
    return f'https://www.facebook.com/reel/{vid}'


def long_video(tok, video, caption):
    """A video over 90 seconds cannot be a Reel: post it as a normal Page video (one multipart request)."""
    import uuid
    b = uuid.uuid4().hex
    parts = []
    for k, v in (('description', caption), ('access_token', tok['access_token'])):
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode())
    with open(video, 'rb') as f:
        parts.append(f'--{b}\r\nContent-Disposition: form-data; name="source"; filename="{os.path.basename(video)}"\r\n'
                     f'Content-Type: video/mp4\r\n\r\n'.encode() + f.read() + b'\r\n')
    parts.append(f'--{b}--\r\n'.encode())
    j = call('POST', f'https://graph-video.facebook.com/{VER}/{tok["page_id"]}/videos', data=b''.join(parts), timeout=900,
             headers={'Content-Type': f'multipart/form-data; boundary={b}'})
    return f'https://www.facebook.com/{tok["page_id"]}/videos/{j["id"]}'


def connect(a):
    """Code from the Facebook Login for Business dialog -> user token -> 60-day user token -> Page token (never expires)."""
    code = urllib.parse.unquote(os.environ.get('FB_CODE', '')).split('#')[0].strip(); mask(code)
    app_id, secret = os.environ.get('FB_APP_ID', '').strip(), os.environ.get('FB_APP_SECRET', '').strip()
    redirect = os.environ.get('FB_REDIRECT_URI', '').strip()
    if not (code and app_id and secret and redirect): raise Fail('perlu FB_CODE, FB_APP_ID, FB_APP_SECRET dan FB_REDIRECT_URI')
    j = call('GET', f'{GRAPH}/{VER}/oauth/access_token', {'client_id': app_id, 'client_secret': secret,
                                                         'redirect_uri': redirect, 'code': code})
    short = j['access_token']; mask(short)
    j = call('GET', f'{GRAPH}/{VER}/oauth/access_token', {'grant_type': 'fb_exchange_token', 'client_id': app_id,
                                                         'client_secret': secret, 'fb_exchange_token': short})
    user = j['access_token']; mask(user)
    src, old = src_id(), os.environ.get('FB_PAGE_TOKEN', '')
    os.environ['FB_PAGE_TOKEN'] = user          # page_from_secret() turns the user token into the Page token
    os.environ.pop('FB_APP_SECRET', None)       # already long-lived: no second exchange
    tok = page_from_secret(); tok['src'] = src
    os.environ['FB_PAGE_TOKEN'] = old           # later runs see the secret again: same source, so this token is kept
    save(a.token_file, tok)
    print(f'Facebook connected: Page "{tok["page_name"]}" (id {tok["page_id"]}), '
          + ('never expires' if not tok.get('expires_at') else 'expires ' + time.strftime('%Y-%m-%d', time.gmtime(tok['expires_at']))))


def post(a):
    import mp4info
    caption = open(a.caption_file, encoding='utf-8').read().strip() if a.caption_file else ''
    tok = fresh(a.token_file)
    d = mp4info.duration(a.video) or 0
    try:
        if d > REEL_MAX: print(f'video is {d:.0f} s (Reels officially allow {REEL_MAX}): trying it as a Reel anyway')
        link = reel(tok, a.video, caption)
    except Fail as e:
        if '(code 368' in str(e):   # Facebook's spam limit on the Page: a second try at once can only make it last longer
            raise Fail(f'Facebook lagi membatasi posting (batas anti-spam). Tunggu beberapa jam, baru ulangi. {e}')
        print(f'Reel refused ({e}); posting it as a normal Page video')
        try:
            link = long_video(tok, a.video, caption)
        except Fail as e2:
            raise Fail(f'Reel ditolak: {e} | video biasa ditolak: {e2}')
    print(f'uploaded: {link} ({tok["page_name"]})')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('cmd', choices=['post', 'info', 'connect'])
    p.add_argument('video', nargs='?')
    p.add_argument('--caption-file')
    p.add_argument('--token-file', required=True)
    a = p.parse_args()
    try:
        if a.cmd == 'connect': connect(a); a.cmd = 'info'
        if a.cmd == 'info':
            t = fresh(a.token_file)
            sc = debug(t['access_token']).get('scopes') or []
            print('permissions on the Page token: ' + (', '.join(sc) or 'unknown'))
            miss = [x for x in ('pages_manage_posts', 'pages_read_engagement', 'pages_show_list') if sc and x not in sc]
            if miss: die('token belum punya izin ' + ', '.join(miss) + ': bikin token baru dengan izin itu dicentang')
            print(f'OK: posting to Page "{t["page_name"]}" (id {t["page_id"]})')
        else:
            if not a.video or not os.path.exists(a.video): die('video file missing')
            post(a)
    except Fail as e:
        die(str(e))
