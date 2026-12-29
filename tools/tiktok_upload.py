#!/usr/bin/env python3
"""Send a finished video to the owner's TikTok: posted directly with its caption ("post"), or to the inbox as a draft ("draft").

Standard library only. Runs in GitHub Actions; secrets come from the environment and are never printed.

  python3 tools/tiktok_upload.py auth-url --client-key KEY --redirect URI
  python3 tools/tiktok_upload.py connect --token-file tok.json          # env: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET, TIKTOK_CODE, TIKTOK_REDIRECT_URI
  python3 tools/tiktok_upload.py draft VIDEO.mp4 --token-file tok.json  # env: TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET
  python3 tools/tiktok_upload.py post VIDEO.mp4 --caption-file cap.txt --privacy SELF_ONLY --token-file tok.json

Direct posting needs the video.publish scope. Until TikTok has audited the app, it only accepts SELF_ONLY (private).
  python3 tools/tiktok_upload.py status PUBLISH_ID --token-file tok.json

The token file holds the OAuth tokens; the workflow keeps it encrypted between runs.
"""
import argparse, http.client, json, os, secrets, sys, time, urllib.error, urllib.parse, urllib.request

API = os.environ.get('TIKTOK_API_BASE', 'https://open.tiktokapis.com')   # override only for local tests
AUTH = 'https://www.tiktok.com/v2/auth/authorize/'
SCOPES = 'user.info.basic,user.info.profile,user.info.stats,video.list,video.upload,video.publish'   # read scopes: app GP stats
MB = 1024 * 1024
BUSY = 'server TikTok lagi gangguan'   # post_report.py looks for these words: the video was not sent yet, so it is tried again by itself


class Unaudited(Exception):
    """Direct posting refused: an app TikTok has not audited may only post to private accounts."""


class ServerError(Exception):
    """TikTok answered HTTP 5xx."""


def die(msg):
    print('ERROR: ' + msg, file=sys.stderr); sys.exit(1)


def mask(*vals):
    # hide secrets from GitHub Actions logs, even if something echoes them by mistake
    if os.environ.get('GITHUB_ACTIONS'):
        for v in vals:
            if v: print('::add-mask::' + str(v))


def env(name):
    v = os.environ.get(name, '').strip()
    if not v: die(f'{name} is not set')
    return v


def call(method, url, body=None, headers=None, form=False, timeout=120, early=0):
    """early = how many tries, only for calls made before the video is sent: a TikTok server error (HTTP 5xx) or a lost
    connection there ends in BUSY. Never use it once the file is on its way: a later try could post the video twice."""
    for left in range(early - 1, -1, -1):   # BUSY's words only in the final error, never in the line about another try
        try: return call_once(method, url, body, headers, form, timeout, True)
        except (ServerError, OSError, http.client.HTTPException) as e:
            why = f'{method} {url.split("?")[0]} -> {e or type(e).__name__}'
            if left: print(f'TikTok belum jawab, dicoba lagi: {why}'); time.sleep(float(os.environ.get('TT_RETRY', 10)))
    if early: die(f'{BUSY} ({why}). Videonya belum dikirim')
    return call_once(method, url, body, headers, form, timeout)


def call_once(method, url, body, headers, form, timeout, early=False):
    headers = dict(headers or {})
    data = None
    if body is not None:
        if form:
            data = urllib.parse.urlencode(body).encode(); headers['Content-Type'] = 'application/x-www-form-urlencoded'
        else:
            data = json.dumps(body).encode(); headers['Content-Type'] = 'application/json; charset=UTF-8'
    req = urllib.request.Request(url, data=data, method=method, headers=headers)
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            raw = r.read()
    except urllib.error.HTTPError as e:
        raw = e.read()
        if early and e.code >= 500: raise ServerError(f'HTTP {e.code}: {raw[:200]!r}')
        try: j = json.loads(raw)
        except Exception: die(f'{method} {url.split("?")[0]} -> HTTP {e.code}: {raw[:300]!r}')
        return j
    return json.loads(raw) if raw else {}


def api_error(j, what):
    # Content Posting API: {"data": ..., "error": {"code": "ok", ...}}; OAuth: {"error": "...", "error_description": "..."}
    err = j.get('error')
    if isinstance(err, dict):
        if err.get('code') not in (None, '', 'ok'):
            die(f'{what}: {err.get("code")} - {err.get("message")} (log_id {err.get("log_id")})')
    elif err:
        die(f'{what}: {err} - {j.get("error_description", "")}')


def save_tokens(path, j):
    mask(j.get('access_token'), j.get('refresh_token'))
    now = int(time.time())
    tok = {'access_token': j['access_token'], 'refresh_token': j['refresh_token'], 'open_id': j.get('open_id'),
           'scope': j.get('scope'), 'access_expires_at': now + int(j.get('expires_in', 0)),
           'refresh_expires_at': now + int(j.get('refresh_expires_in', 0))}
    fd = os.open(path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f: json.dump(tok, f)
    return tok


def load_tokens(path):
    if not os.path.exists(path): die(f'token file {path} not found: run the connect step first')
    tok = json.load(open(path)); mask(tok.get('access_token'), tok.get('refresh_token'))
    return tok


def oauth(fields, early=0):
    j = call('POST', API + '/v2/oauth/token/', fields, {'Cache-Control': 'no-cache'}, form=True, early=early)
    api_error(j, 'token request'); return j


def fresh_access(path):
    """Refresh the access token every run (it lives 24 h); keep whatever refresh token TikTok returns."""
    tok = load_tokens(path)
    if tok['refresh_expires_at'] and tok['refresh_expires_at'] < time.time() + 86400:
        die('refresh token is (almost) expired: run the connect step again')
    j = oauth({'client_key': env('TIKTOK_CLIENT_KEY'), 'client_secret': env('TIKTOK_CLIENT_SECRET'),
               'grant_type': 'refresh_token', 'refresh_token': tok['refresh_token']}, early=3)
    tok = save_tokens(path, j)
    days = (tok['refresh_expires_at'] - time.time()) / 86400
    print(f'access token refreshed; refresh token valid for {days:.0f} more days')
    return tok['access_token']


def cmd_auth_url(a):
    q = {'client_key': a.client_key, 'scope': a.scopes, 'response_type': 'code', 'redirect_uri': a.redirect,
         'state': secrets.token_urlsafe(12)}
    print(AUTH + '?' + urllib.parse.urlencode(q))


def cmd_connect(a):
    code = urllib.parse.unquote(env('TIKTOK_CODE'))   # the callback page may hand over the raw, %-encoded value
    mask(code)
    j = oauth({'client_key': env('TIKTOK_CLIENT_KEY'), 'client_secret': env('TIKTOK_CLIENT_SECRET'), 'code': code,
               'grant_type': 'authorization_code', 'redirect_uri': env('TIKTOK_REDIRECT_URI')})
    tok = save_tokens(a.token_file, j)
    print(f'connected. scopes: {tok["scope"]}')
    if 'video.upload' not in (tok['scope'] or ''): die('the video.upload scope was not granted')
    if 'video.publish' not in (tok['scope'] or ''): print('note: video.publish not granted - direct posting will not work, drafts will')
    miss = [s for s in ('user.info.stats', 'video.list') if s not in (tok['scope'] or '')]
    if miss: print('note: not granted: ' + ', '.join(miss) + ' - the app GP cannot show TikTok followers/views (add them to the TikTok app, then connect again)')


def chunks_for(size):
    # TikTok rules: a file under 5 MB, or up to 64 MB, may go in one chunk; otherwise chunks of 5-64 MB,
    # count = floor(size / chunk) and the last chunk takes the remainder.
    if size <= 64 * MB: return size, 1
    c = 10 * MB; return c, size // c


def send_file(path, init_url, extra, auth):
    """Start an upload at init_url, PUT the file in chunks, return the publish_id."""
    if not os.path.isfile(path): die(f'{path} not found')
    size = os.path.getsize(path)
    csize, n = chunks_for(size)
    body = dict(extra, source_info={'source': 'FILE_UPLOAD', 'video_size': size, 'chunk_size': csize, 'total_chunk_count': n})
    j = call('POST', init_url, body, auth, early=1)   # one try: a lost answer may have opened an upload already
    err = j.get('error') if isinstance(j.get('error'), dict) else {}
    if err.get('code') == 'unaudited_client_can_only_post_to_private_accounts':
        raise Unaudited(err.get('message', ''))
    if err.get('code') == 'spam_risk_too_many_pending_share':   # post_report.py looks for these words and lets it wait
        die('draf TikTok penuh: TikTok cuma nerima 5 draf yang belum diposting')
    api_error(j, 'init upload')
    pid, url = j['data']['publish_id'], j['data']['upload_url']
    print(f'publish_id {pid}: uploading {size / MB:.1f} MB in {n} chunk(s)')
    with open(path, 'rb') as f:
        for i in range(n):
            start = i * csize; end = size - 1 if i == n - 1 else start + csize - 1
            f.seek(start); part = f.read(end - start + 1)
            req = urllib.request.Request(url, data=part, method='PUT', headers={
                'Content-Type': 'video/mp4', 'Content-Length': str(len(part)), 'Content-Range': f'bytes {start}-{end}/{size}'})
            try:
                with urllib.request.urlopen(req, timeout=600) as r: code = r.status
            except urllib.error.HTTPError as e:
                die(f'chunk {i + 1}/{n} failed: HTTP {e.code} {e.read()[:300]!r}')
            print(f'  chunk {i + 1}/{n} sent (HTTP {code})')
    return pid


def cmd_draft(a):
    auth = {'Authorization': 'Bearer ' + fresh_access(a.token_file)}
    poll(send_file(a.video, API + '/v2/post/publish/inbox/video/init/', {}, auth), auth)


def cmd_post(a):
    caption = open(a.caption_file, encoding='utf-8').read().strip() if a.caption_file else ''
    if len(caption) > 2200: die(f'caption is {len(caption)} characters; TikTok allows 2200')
    auth = {'Authorization': 'Bearer ' + fresh_access(a.token_file)}
    j = call('POST', API + '/v2/post/publish/creator_info/query/', {}, auth, early=3)
    api_error(j, 'creator info')
    info = j.get('data', {})
    opts = info.get('privacy_level_options') or []
    print(f'account @{info.get("creator_username")}; privacy options: {", ".join(opts)}; max {info.get("max_video_post_duration_sec")} s')
    if a.privacy not in opts: die(f'privacy {a.privacy} is not allowed for this account (allowed: {", ".join(opts)})')
    post_info = {'title': caption, 'privacy_level': a.privacy, 'is_aigc': a.ai_label,
                 'disable_comment': bool(info.get('comment_disabled')), 'disable_duet': bool(info.get('duet_disabled')),
                 'disable_stitch': bool(info.get('stitch_disabled'))}
    try:
        poll(send_file(a.video, API + '/v2/post/publish/video/init/', {'post_info': post_info}, auth), auth)
    except Unaudited:
        if not a.draft_fallback:
            die('init upload: unaudited_client_can_only_post_to_private_accounts (the app is not audited by TikTok yet '
                'and the account is public)')
        # Until TikTok audits the app, a public account can still get the video as a draft in its TikTok inbox.
        print('direct post refused (app not audited yet, account is public): sending it to the TikTok inbox as a draft')
        poll(send_file(a.video, API + '/v2/post/publish/inbox/video/init/', {}, auth), auth)
        print(f'uploaded: https://www.tiktok.com/@{info.get("creator_username")} (draft di inbox TikTok)')
        return
    print(f'uploaded: https://www.tiktok.com/@{info.get("creator_username")} ({a.privacy})')


def poll(pid, auth, tries=40):
    last = None
    for _ in range(tries):
        j = call('POST', API + '/v2/post/publish/status/fetch/', {'publish_id': pid}, auth)
        api_error(j, 'status')
        d = j.get('data', {}); st = d.get('status')
        if st != last: print('status: ' + str(st)); last = st
        if st == 'SEND_TO_USER_INBOX':
            print('DONE: the video is in the TikTok inbox. Open the TikTok notification to add the caption and post it.'); return
        if st == 'PUBLISH_COMPLETE': print('DONE: published.'); return
        if st == 'FAILED': die('TikTok rejected the upload: ' + str(d.get('fail_reason')))
        time.sleep(float(os.environ.get("TT_POLL", 6)))
    print('still processing; check again later with: status ' + pid)


def cmd_status(a):
    poll(a.publish_id, {'Authorization': 'Bearer ' + fresh_access(a.token_file)}, tries=1)


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest='cmd', required=True)
    x = s.add_parser('auth-url'); x.add_argument('--client-key', required=True); x.add_argument('--redirect', required=True); x.add_argument('--scopes', default=SCOPES)
    x = s.add_parser('connect'); x.add_argument('--token-file', required=True)
    x = s.add_parser('draft'); x.add_argument('video'); x.add_argument('--token-file', required=True)
    x = s.add_parser('post'); x.add_argument('video'); x.add_argument('--token-file', required=True)
    x.add_argument('--caption-file'); x.add_argument('--privacy', default='SELF_ONLY',
                   choices=['SELF_ONLY', 'MUTUAL_FOLLOW_FRIENDS', 'FOLLOWER_OF_CREATOR', 'PUBLIC_TO_EVERYONE'])
    x.add_argument('--no-ai-label', dest='ai_label', action='store_false', help='do not mark the post as AI-generated')
    x.add_argument('--draft-fallback', action='store_true', help='if direct posting is refused (app not audited), send a draft to the inbox')
    x = s.add_parser('status'); x.add_argument('publish_id'); x.add_argument('--token-file', required=True)
    a = p.parse_args()
    {'auth-url': cmd_auth_url, 'connect': cmd_connect, 'draft': cmd_draft, 'post': cmd_post, 'status': cmd_status}[a.cmd](a)


if __name__ == '__main__':
    main()
