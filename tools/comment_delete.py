#!/usr/bin/env python3
"""Delete one auto-reply the owner flagged in the monitoring app (app.html, "Komentar" tab). Stdlib only.

  python3 tools/comment_delete.py --platform youtube --reply-id ID --yt-token yt.json --ig-token ig.json --fb-token fb.json --log replied.json

Only a reply that the auto-reply bot itself wrote can be deleted: the id must be in the log's "history" (written by
comment_reply.py), so the button cannot be used to delete anything else. The history entry is then marked deleted.
Env: YT_CLIENT_ID, YT_CLIENT_SECRET, IG_* as in instagram_upload.py, FB_* as in facebook_upload.py.
"""
import argparse, json, os, sys, urllib.parse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comment_reply import http, err_text, yt_access, fb_page, Fail, YT   # noqa: E402


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--platform', required=True, choices=['youtube', 'instagram', 'facebook'])
    ap.add_argument('--reply-id', required=True)
    ap.add_argument('--yt-token'); ap.add_argument('--ig-token'); ap.add_argument('--fb-token')
    ap.add_argument('--log', required=True)
    a = ap.parse_args()
    try: log = json.load(open(a.log))
    except Exception: log = {}
    hist = log.get('history') if isinstance(log, dict) and isinstance(log.get('history'), list) else []
    entry = next((h for h in hist if h.get('p') == a.platform and h.get('rid') == a.reply_id), None)
    if not entry:
        sys.exit(f'balasan {a.reply_id} tidak ada di catatan auto-balas: yang bisa dihapus cuma balasan bot')
    if entry.get('deleted'):
        print('sudah dihapus sebelumnya'); return

    if a.platform == 'youtube':
        access = yt_access(a.yt_token)
        st, j = http(YT + 'comments?' + urllib.parse.urlencode({'id': a.reply_id}),
                     headers={'Authorization': 'Bearer ' + access}, method='DELETE')
        ok = st in (200, 204) or st == 404   # 404: already gone (deleted by hand)
    elif a.platform == 'facebook':
        try: tok, base = fb_page(a.fb_token)
        except Fail as e: sys.exit(str(e))
        st, j = http(f'{base}/{a.reply_id}?' + urllib.parse.urlencode({'access_token': tok['access_token']}), method='DELETE')
        ok = st == 200 or (j.get('error') or {}).get('error_subcode') == 33   # 33: already gone (deleted by hand)
    else:
        import instagram_upload as ig
        tok = ig.fresh(a.ig_token)
        st, j = http(f'{tok["graph"]}/{ig.VER}/{a.reply_id}?' + urllib.parse.urlencode({'access_token': tok['access_token']}),
                     method='DELETE')
        ok = st == 200 or st == 404
    if not ok:
        sys.exit(f'gagal menghapus di {a.platform} (HTTP {st}: {err_text(j)})')
    entry['deleted'] = True
    json.dump(log, open(a.log, 'w'), indent=0)
    print(f'{a.platform}: balasan ke {entry.get("author")} dihapus: {entry.get("reply")}')


if __name__ == '__main__':
    main()
