#!/usr/bin/env python3
"""Post the owner's own reply to a comment the auto-reply bot skipped (from the app's Komentar tab). Stdlib only.

  REPLY_TEXT="..." python3 tools/comment_manual.py --platform youtube --comment-id ID --yt-token yt.json --ig-token ig.json --fb-token fb.json --log replied.json

Only comments in the bot's history (post-log/replied.json) are accepted. The history entry then holds the reply, with
"manual": true, so the app shows it like the bot's replies (and it can be deleted the same way).
"""
import argparse, json, os, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comment_reply import http, err_text, yt_access, clean, fb_page, fb_reply, Fail, YT   # noqa: E402


def die(msg):
    print('ERROR: ' + msg, file=sys.stderr); sys.exit(1)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--platform', required=True, choices=['youtube', 'instagram', 'facebook'])
    ap.add_argument('--comment-id', required=True)
    ap.add_argument('--yt-token'); ap.add_argument('--ig-token'); ap.add_argument('--fb-token'); ap.add_argument('--log', required=True)
    a = ap.parse_args()
    text = ' '.join(clean(os.environ.get('REPLY_TEXT', '')).split())[:500]
    if not text: die('balasan kosong')
    log = json.load(open(a.log))
    hit = [h for h in log.get('history') or [] if h.get('p') == a.platform and h.get('cid') == a.comment_id]
    if not hit: die('komentar ini tidak ada di catatan auto-balas')
    h = hit[-1]
    if h.get('reply') and not h.get('deleted'): die('komentar ini sudah dibalas')
    if a.platform == 'youtube':
        access = yt_access(a.yt_token)
        st, j = http(YT + 'comments?part=snippet', {'snippet': {'parentId': a.comment_id, 'textOriginal': text}},
                     {'Authorization': 'Bearer ' + access}, 'POST')
    elif a.platform == 'facebook':
        try: tok, base = fb_page(a.fb_token)
        except Fail as e: die(str(e))
        st, j = fb_reply(tok, base, a.comment_id, text)
    else:
        import instagram_upload as ig
        tok = ig.fresh(a.ig_token)
        st, j = http(f'{tok["graph"]}/{ig.VER}/{a.comment_id}/replies',
                     urllib.parse.urlencode({'message': text, 'access_token': tok['access_token']}).encode(),
                     {'Content-Type': 'application/x-www-form-urlencoded'}, 'POST')
    if st != 200: die(f'gagal membalas (HTTP {st}: {err_text(j)})')
    h.update(reply=text, rid=j.get('id', ''), why='', manual=True)
    h.pop('deleted', None)
    done = set(log.get(a.platform) or []); done.add(a.comment_id); log[a.platform] = sorted(done)
    json.dump(log, open(a.log, 'w'), indent=0)
    print('dibalas:', text)


if __name__ == '__main__':
    main()
