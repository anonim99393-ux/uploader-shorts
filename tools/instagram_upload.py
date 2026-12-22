#!/usr/bin/env python3
"""Post a finished video to the owner's Instagram as a Reel (Instagram API with Instagram Login). Stdlib only.

  connect: trade the code from instagram-callback.html (env IG_CODE) for a long-lived token -> --token-file
  post:    publish the video found at --video-url (a public URL Meta downloads) with --caption-file
Env: IG_APP_ID, IG_APP_SECRET, IG_REDIRECT_URI (connect only); IG_ACCESS_TOKEN (post: a token from the Meta
dashboard, used when --token-file is empty).
The account must be an Instagram professional account (Creator or Business). The long-lived token lasts 60 days and
is refreshed on every post, so it stays alive as long as something is posted at least once every ~2 months.
"""
import argparse, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

GRAPH = os.environ.get('IG_GRAPH', 'https://graph.instagram.com')
VER = os.environ.get('IG_VERSION', 'v21.0')
FB_GRAPH = os.environ.get('IG_FB_GRAPH', 'https://graph.facebook.com')


def die(msg):
    print('ERROR: ' + msg, file=sys.stderr); sys.exit(1)


def mask(*vals):
    if os.environ.get('GITHUB_ACTIONS'):
        for v in vals:
            if v: print('::add-mask::' + str(v))


def env(name):
    v = os.environ.get(name, '').strip()
    if not v: die(f'{name} is not set')
    return v


def call(method, url, fields=None, timeout=120, quiet=False):
    data = None
    if fields is not None and method == 'GET':
        url += ('&' if '?' in url else '?') + urllib.parse.urlencode(fields)
    elif fields is not None:
        data = urllib.parse.urlencode(fields).encode()
    req = urllib.request.Request(url, data=data, method=method,
                                 headers={'Content-Type': 'application/x-www-form-urlencoded'} if data else {})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e:
        raw = e.read()
        try:
            err = json.loads(raw).get('error', {})
            msg = err.get('error_user_msg') or err.get('message') or raw[:300]
            text = f'{url.split("?")[0]} -> HTTP {e.code}: {msg} (code {err.get("code")}, subcode {err.get("error_subcode")})'
        except (ValueError, AttributeError):
            text = f'{url.split("?")[0]} -> HTTP {e.code}: {raw[:300]!r}'
        if quiet: sys.exit(1)
        die(text)


def save(path, tok):
    mask(tok.get('access_token'))
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f: json.dump(tok, f)


def connect(a):
    code = urllib.parse.unquote(env('IG_CODE')).split('#')[0].strip()   # Instagram appends "#_" to the code
    mask(code)
    j = call('POST', 'https://api.instagram.com/oauth/access_token', {
        'client_id': env('IG_APP_ID'), 'client_secret': env('IG_APP_SECRET'), 'grant_type': 'authorization_code',
        'redirect_uri': env('IG_REDIRECT_URI'), 'code': code})
    j = (j.get('data') or [j])[0]
    short = j['access_token']; mask(short)
    perms = j.get('permissions') or ''
    if 'instagram_business_content_publish' not in str(perms):
        print('note: instagram_business_content_publish not listed in the granted permissions: ' + str(perms))
    long = call('GET', GRAPH + '/access_token', {'grant_type': 'ig_exchange_token', 'client_secret': env('IG_APP_SECRET'),
                                                  'access_token': short})
    tok = {'access_token': long['access_token'], 'expires_at': int(time.time()) + int(long.get('expires_in', 0)),
           'refreshed_at': int(time.time())}
    mask(tok['access_token'])
    me = call('GET', f'{GRAPH}/{VER}/me', {'fields': 'user_id,username,account_type', 'access_token': tok['access_token']})
    tok.update(user_id=str(me.get('user_id') or me.get('id')), username=me.get('username'))
    save(a.token_file, tok)
    print(f'Instagram connected: @{me.get("username")} ({me.get("account_type")}); token valid ~{long.get("expires_in", 0) // 86400} days')


def clean_token(raw):
    """A token pasted into a secret may carry quotes, spaces, line breaks or an 'access_token=' prefix: keep the token."""
    raw = raw.strip().strip('"\'')
    if 'access_token=' in raw: raw = raw.split('access_token=', 1)[1].split('&')[0]
    return re.sub(r'\s+', '', raw)


def graph_for(token):
    # Instagram-login tokens (IG...) go to graph.instagram.com; Facebook / system-user tokens (EAA...) to graph.facebook.com.
    return FB_GRAPH if token.startswith('EAA') else GRAPH


def find_user(tok):
    g, acc = tok['graph'], tok['access_token']
    if g == GRAPH:
        me = call('GET', f'{g}/{VER}/me', {'fields': 'user_id,username', 'access_token': acc})
        return str(me.get('user_id') or me.get('id')), me.get('username')
    uid = os.environ.get('IG_USER_ID', '').strip()
    if not uid:   # a Facebook token: find the Instagram account linked to one of its Pages
        for pg in call('GET', f'{g}/{VER}/me/accounts', {'fields': 'instagram_business_account', 'access_token': acc}).get('data', []):
            if pg.get('instagram_business_account'): uid = pg['instagram_business_account']['id']; break
    if not uid: die('could not find the Instagram account id: set the repo variable IG_USER_ID')
    info = call('GET', f'{g}/{VER}/{uid}', {'fields': 'username', 'access_token': acc})
    return uid, info.get('username')


def fresh(path):
    """Load the token (saved file, else the IG_ACCESS_TOKEN secret); refresh 60-day Instagram tokens once a day at most."""
    if os.path.exists(path) and os.path.getsize(path):
        tok = json.load(open(path))
    elif os.environ.get('IG_ACCESS_TOKEN', '').strip():   # token made in the Meta dashboard, kept as a repo secret
        tok = {'access_token': clean_token(os.environ['IG_ACCESS_TOKEN']), 'refreshed_at': 0}
        mask(tok['access_token'])
        t = tok['access_token']
        print(f'token from IG_ACCESS_TOKEN: {len(t)} characters, starts with {t[:3]!r}')
    else:
        die('no Instagram token: add the IG_ACCESS_TOKEN secret (or run instagram-connect)')
    mask(tok.get('access_token'))
    tok.setdefault('graph', graph_for(tok['access_token']))
    if not tok.get('user_id'):
        tok['user_id'], tok['username'] = find_user(tok)
        print(f'account @{tok["username"]} (id {tok["user_id"]}) via {tok["graph"]}')
        save(path, tok)
    if tok.get('expires_at') and tok['expires_at'] < time.time():
        die('the Instagram token has expired: make a new one in the Meta dashboard and replace IG_ACCESS_TOKEN')
    if tok['graph'] == GRAPH and time.time() - tok.get('refreshed_at', 0) > 86400:
        try:
            j = call('GET', GRAPH + '/refresh_access_token', {'grant_type': 'ig_refresh_token', 'access_token': tok['access_token']},
                     quiet=True)
            tok.update(access_token=j['access_token'], expires_at=int(time.time()) + int(j.get('expires_in', 0)),
                       refreshed_at=int(time.time()))
            save(path, tok)
            print(f'token refreshed; valid {int(j.get("expires_in", 0)) // 86400} more days')
        except SystemExit:
            print('token not refreshed (not needed for a token that never expires); using it as is')
            tok['refreshed_at'] = int(time.time()); save(path, tok)
    return tok


def post(a):
    tok = fresh(a.token_file); acc = tok['access_token']; uid = tok['user_id']; GRAPH = tok['graph']
    caption = open(a.caption_file, encoding='utf-8').read().strip() if a.caption_file else ''
    if len(caption) > 2200: die(f'caption is {len(caption)} characters; Instagram allows 2200')
    j = call('POST', f'{GRAPH}/{VER}/{uid}/media', {'media_type': 'REELS', 'video_url': a.video_url, 'caption': caption,
                                                    'share_to_feed': 'true', 'access_token': acc})
    cid = j['id']; print(f'container {cid} created; Instagram is fetching and processing the video')
    st = None
    for _ in range(int(os.environ.get('IG_TRIES', 60))):          # up to ~10 minutes
        time.sleep(float(os.environ.get('IG_POLL', 10)))
        s = call('GET', f'{GRAPH}/{VER}/{cid}', {'fields': 'status_code,status', 'access_token': acc})
        if s.get('status_code') != st: st = s.get('status_code'); print('status: ' + str(st))
        if st == 'FINISHED': break
        if st in ('ERROR', 'EXPIRED'): die('Instagram could not process the video: ' + str(s.get('status')))
    else:
        die('Instagram is still processing the video after 10 minutes; nothing was published')
    m = call('POST', f'{GRAPH}/{VER}/{uid}/media_publish', {'creation_id': cid, 'access_token': acc})
    try: link = call('GET', f'{GRAPH}/{VER}/{m["id"]}', {'fields': 'permalink', 'access_token': acc}).get('permalink', '')
    except SystemExit: link = ''   # it IS published: failing here would make a retry post it twice
    print(f'uploaded: {link or "https://www.instagram.com/" + str(tok.get("username") or "")} (@{tok.get("username")})')


if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('cmd', choices=['connect', 'post'])
    p.add_argument('--video-url')
    p.add_argument('--caption-file')
    p.add_argument('--token-file', required=True)
    a = p.parse_args()
    if a.cmd == 'post' and not a.video_url: die('--video-url is required')
    connect(a) if a.cmd == 'connect' else post(a)
