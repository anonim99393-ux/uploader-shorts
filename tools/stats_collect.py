#!/usr/bin/env python3
"""Collect the channel's numbers for the monitoring app (app.html). Stdlib only.

  python3 tools/stats_collect.py --yt-token yt.json --ig-token ig.json --fb-token fb.json --posted posted.json \
      --replied replied.json --old stats.json --out stats.json

Writes one JSON file with, per platform: the account (name, followers, total views / posts), its latest videos with
views, likes and comments, and any error in plain Indonesian. Also keeps a daily history of followers and views
(last 120 days) so the page can draw a trend, the upload log (posted.json) and how many comments were auto-answered.
Writes --notify (a Telegram message) when YouTube subscribers or Instagram followers pass the highest count already
announced, with a line for milestones (10, 25, 50, 100, ...).
Read-only: it posts nothing. It saves no token, except the TikTok one: when its 24-hour access token has run out
(no upload for a day), it is refreshed here and written back to --tt-token so the workflow can store it again.
TikTok: needs the scopes user.info.stats (followers, likes, video count) and video.list (views per video); with an
older connection (upload scopes only) the page shows the upload log and a note to reconnect TikTok.
Facebook: the Page token uploads use (facebook_upload.py; permissions pages_read_engagement + read_insights).
Env: YT_CLIENT_ID, YT_CLIENT_SECRET (YouTube refresh token); FB_* as in facebook_upload.py; TIKTOK_CLIENT_KEY, TIKTOK_CLIENT_SECRET (TikTok refresh).
"""
import argparse, json, os, re, sys, time, urllib.parse
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comment_reply import http, err_text, yt_access, Fail   # noqa: E402

YT = 'https://www.googleapis.com/youtube/v3/'
YTA = 'https://youtubeanalytics.googleapis.com/v2/reports'
YT_DAYS = 28     # daily views / watch hours / shares for the app's bar chart
IG_VER = 'v21.0'
IG_PAGE, IG_PAGES = 100, 3   # Instagram posts per request, and how many requests: the newest 300 posts
IG_FRESH = 12    # the newest posts whose views and shares are read every run
IG_ROTATE = 13   # older posts read again per run, longest ago first (one request per post, on the same quota as uploads)
YT_RECENT = 300  # YouTube videos listed (newest first): the app's Video tab searches all of them, best-of-week and per-format averages use them
MILESTONES = [10, 25, 50, 100, 250, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000, 250000, 500000, 1000000]
VIEW_MILESTONES = [1000, 5000, 10000, 50000, 100000, 500000, 1000000]   # per video: "video X tembus 1.000 views"
DASHBOARD = 'https://anonim99393-ux.github.io/uploader-shorts/app.html'
CURVE_REFRESH = 6 * 3600   # a video's audience curve (where viewers drop off) is read again after 6 hours
CURVE_MAX_NEW = 4          # at most this many curves read per run (runs are every 10 minutes)
CURVE_VIDEOS = 15          # the newest videos that get a curve
OLD = {}                   # the previous stats.json (set by main): curves are kept from it


def num(x):
    try: return int(x)
    except (TypeError, ValueError): return None


def load(path, default):
    try:
        if path and os.path.exists(path) and os.path.getsize(path):
            return json.load(open(path))
    except (ValueError, OSError):
        pass
    return default


# ---------- YouTube ----------

def youtube(token_file):
    tok = load(token_file, None)
    if not tok or not tok.get('refresh_token'):
        return {'error': 'YouTube belum disambungkan'}
    access = yt_access(token_file)

    def get(path, **q):
        st, j = http(YT + path + '?' + urllib.parse.urlencode(q), headers={'Authorization': 'Bearer ' + access})
        if st != 200:
            raise Fail(f'YouTube {path} HTTP {st}: {err_text(j)}')
        return j

    ch = (get('channels', part='snippet,statistics,contentDetails', mine='true').get('items') or [None])[0]
    if not ch:
        raise Fail('akun Google ini tidak punya channel YouTube')
    s, sn = ch['statistics'], ch['snippet']
    out = {'name': sn.get('title'), 'handle': sn.get('customUrl'), 'url': f'https://www.youtube.com/channel/{ch["id"]}',
           'avatar': ((sn.get('thumbnails') or {}).get('default') or {}).get('url'),
           'followers': None if s.get('hiddenSubscriberCount') else num(s.get('subscriberCount')),
           'views': num(s.get('viewCount')), 'posts': num(s.get('videoCount')), 'recent': []}
    uploads = ch['contentDetails']['relatedPlaylists']['uploads']
    ids, page = [], None
    while len(ids) < YT_RECENT:   # 50 a page; each page costs 1 quota unit
        q = {'pageToken': page} if page else {}
        j = get('playlistItems', part='contentDetails', playlistId=uploads, maxResults=50, **q)
        ids += [i['contentDetails']['videoId'] for i in j.get('items', [])]
        page = j.get('nextPageToken')
        if not page: break
    ids = ids[:YT_RECENT]
    vids = []
    for k in range(0, len(ids), 50):   # videos.list takes at most 50 ids
        vids += get('videos', part='snippet,statistics,status', id=','.join(ids[k:k + 50])).get('items', [])
    if vids:
        for v in vids:
            st = v.get('statistics', {})
            out['recent'].append({'title': v['snippet'].get('title'), 'url': f'https://www.youtube.com/shorts/{v["id"]}',
                                  'thumb': ((v['snippet'].get('thumbnails') or {}).get('medium') or {}).get('url'),
                                  'at': v['snippet'].get('publishedAt'), 'privacy': v.get('status', {}).get('privacyStatus'),
                                  'views': num(st.get('viewCount')), 'likes': num(st.get('likeCount')),
                                  'comments': num(st.get('commentCount'))})
        out['recent'].sort(key=lambda r: r['at'] or '', reverse=True)
    yt_analytics(access, out)
    return out


def yt_analytics(access, out):
    """Watch time and shares (YouTube Analytics API, scope yt-analytics.readonly). Missing scope or API: a note, no error."""
    from datetime import date, timedelta
    today = date.today()

    def rep(**q):
        st, j = http(YTA + '?' + urllib.parse.urlencode({'ids': 'channel==MINE', 'endDate': today.isoformat(), **q}),
                     headers={'Authorization': 'Bearer ' + access})
        if st != 200:
            raw = json.dumps(j).lower()
            if 'insufficient' in raw or 'scope' in raw:
                raise Fail('Jam tonton & dibagikan YouTube: sambungkan ulang YouTube (izin baru "lihat YouTube Analytics").')
            if 'accessnotconfigured' in raw or 'has not been used' in raw or 'disabled' in raw:
                raise Fail('Jam tonton & dibagikan YouTube: aktifkan "YouTube Analytics API" di Google Cloud. Google: ' + err_text(j)[:300])
            raise Fail(f'YouTube Analytics HTTP {st}: {err_text(j)}')
        cols = [c['name'] for c in j.get('columnHeaders', [])]
        return [dict(zip(cols, r)) for r in j.get('rows') or []]

    try:
        tot = (rep(startDate='2005-04-23', metrics='views,estimatedMinutesWatched,shares') or [{}])[0]
        out['watch_hours'] = round((tot.get('estimatedMinutesWatched') or 0) / 60, 1)
        out['shares'] = num(tot.get('shares'))
        days = rep(startDate=(today - timedelta(days=YT_DAYS)).isoformat(), dimensions='day', sort='day',
                   metrics='views,estimatedMinutesWatched,shares')
        out['daily'] = [{'d': r['day'], 'v': num(r.get('views')), 'w': round((r.get('estimatedMinutesWatched') or 0) / 60, 2),
                         's': num(r.get('shares'))} for r in days]
        per = {r['video']: r for r in rep(startDate='2005-04-23', dimensions='video', sort='-views', maxResults=200,
                                           metrics='views,estimatedMinutesWatched,shares,averageViewPercentage,averageViewDuration,subscribersGained')}
        for r in out['recent']:
            m = re.search(r'shorts/([\w-]+)', r.get('url') or '')
            a = per.get(m.group(1)) if m else None
            if a:
                r['shares'] = num(a.get('shares'))
                r['watch_hours'] = round((a.get('estimatedMinutesWatched') or 0) / 60, 1)
                r['retention'] = round(a['averageViewPercentage'], 1) if a.get('averageViewPercentage') is not None else None   # % of the video watched
                r['avg_sec'] = num(a.get('averageViewDuration'))
                r['subs'] = num(a.get('subscribersGained'))
        # where viewers came from (last 28 days): Shorts feed, search, channel page, ...
        src = rep(startDate=(today - timedelta(days=YT_DAYS)).isoformat(), dimensions='insightTrafficSourceType',
                  metrics='views', sort='-views')
        out['traffic'] = [{'k': r['insightTrafficSourceType'], 'v': num(r.get('views'))} for r in src if r.get('views')]
    except Fail as e:
        out['note'] = str(e)
        return
    try:
        yt_ypp(rep, today, out)
    except Fail as e:
        print('YPP:', e)
    try:
        yt_curves(rep, out)
    except Fail as e:
        print('curves:', e)


def yt_ypp(rep, today, out):
    """Progress to the YouTube Partner Program (app: 🏁 Target YPP): Shorts views in the last 90 days and long-video
    watch hours in the last 12 months, split by content type, plus public uploads in the last 90 days.
    YouTube counts only "qualified" views, so these are estimates."""
    from datetime import timedelta
    by = {}
    for days in (90, 365):
        rows = rep(startDate=(today - timedelta(days=days)).isoformat(), dimensions='creatorContentType',
                   metrics='views,estimatedMinutesWatched')
        # the docs and the API spell the types differently (SHORTS / shorts, VIDEO_ON_DEMAND / videoOnDemand): compare letters only
        by[days] = {re.sub('[^a-z]', '', str(r['creatorContentType']).lower()): r for r in rows}
    print('YPP content types:', {k: num(r.get('views')) for k, r in by[365].items()})
    cut = (datetime.now(timezone.utc).timestamp() - 90 * 86400)
    ups = sum(1 for r in out['recent'] if r.get('privacy') == 'public' and r.get('at')
              and datetime.fromisoformat(r['at'].replace('Z', '+00:00')).timestamp() >= cut)
    out['ypp'] = {'shorts_views_90': num((by[90].get('shorts') or {}).get('views')) or 0,
                  'long_hours_365': round(sum((r.get('estimatedMinutesWatched') or 0) for k, r in by[365].items() if k in ('videoondemand', 'livestream')) / 60, 1),
                  'uploads_90': ups, 'uploads_capped': len(out['recent']) >= YT_RECENT}


def yt_curves(rep, out):
    """Where viewers stop watching (app: Video > ⏱️ Titik penonton kabur): YouTube Analytics' audience retention
    per video, as 21 points [part of the video, share of viewers still watching (can be over 1 with replays),
    compared with similar Shorts (0..1, 0.5 = average)]. Kept from the last run for 6 hours; a few new ones per run."""
    old = {c_id: c for c_id, c in ((((OLD.get('platforms') or {}).get('youtube') or {}).get('curves')) or {}).items()}
    now, curves, fresh = time.time(), {}, 0
    for r in out['recent'][:CURVE_VIDEOS]:
        m = re.search(r'shorts/([\w-]+)', r.get('url') or '')
        if not m or not r.get('at'): continue
        vid, c = m.group(1), old.get(m.group(1))
        age = now - datetime.fromisoformat(r['at'].replace('Z', '+00:00')).timestamp()
        if age < 86400:   # YouTube Analytics has no numbers for the first day
            continue
        if c and (now - c.get('t', 0) < CURVE_REFRESH or fresh >= CURVE_MAX_NEW or (age > 14 * 86400 and c.get('p'))):
            curves[vid] = c; continue
        if fresh >= CURVE_MAX_NEW: continue
        fresh += 1
        rows = rep(startDate=r['at'][:10], dimensions='elapsedVideoTimeRatio', filters=f'video=={vid}',
                   metrics='audienceWatchRatio,relativeRetentionPerformance', sort='elapsedVideoTimeRatio')
        pts = [(float(x['elapsedVideoTimeRatio']), x.get('audienceWatchRatio'), x.get('relativeRetentionPerformance')) for x in rows]
        if len(pts) > 21:   # keep the start, then every 5% of the video
            pts = [pts[0]] + [pt for pt in pts if round(pt[0] * 100) % 5 == 0]
        curves[vid] = {'t': int(now), 'p': [[round(x, 2), None if y is None else round(y, 3), None if z is None else round(z, 2)]
                                            for x, y, z in pts]}
    out['curves'] = curves


# ---------- Instagram ----------

def instagram(token_file):
    tok = load(token_file, None)
    if not tok:
        raw = os.environ.get('IG_ACCESS_TOKEN', '').strip()
        if not raw:
            return {'error': 'Instagram belum disambungkan'}
        from instagram_upload import clean_token
        tok = {'access_token': clean_token(raw)}
    acc = tok['access_token']
    g = tok.get('graph') or ('https://graph.facebook.com' if acc.startswith('EAA') else 'https://graph.instagram.com')
    uid = tok.get('user_id') or os.environ.get('IG_USER_ID', '').strip() or 'me'

    def get(path, **q):
        st, j = http(f'{g}/{IG_VER}/{path}?' + urllib.parse.urlencode({**q, 'access_token': acc}))
        if st != 200:
            msg = err_text(j)
            if 'expired' in msg.lower() or 'session' in msg.lower():
                raise Fail('token Instagram kedaluwarsa: sambungkan ulang Instagram')
            raise Fail(f'Instagram HTTP {st}: {msg}')
        return j

    me = get(uid, fields='username,followers_count,follows_count,media_count,profile_picture_url')
    out = {'name': '@' + (me.get('username') or tok.get('username') or '?'),
           'url': f'https://www.instagram.com/{me.get("username") or tok.get("username") or ""}/',
           'avatar': me.get('profile_picture_url'), 'followers': num(me.get('followers_count')),
           'posts': num(me.get('media_count')), 'views': None, 'recent': []}
    media, after = [], None
    for _ in range(IG_PAGES):
        j = get(f'{uid}/media', fields='caption,permalink,timestamp,like_count,comments_count,thumbnail_url,media_url,media_type',
                limit=IG_PAGE, **({'after': after} if after else {}))
        media += j.get('data') or []
        pg = j.get('paging') or {}
        after = (pg.get('cursors') or {}).get('after') if pg.get('next') else None   # "next" itself holds the token: never keep it
        if not after: break
    for m in media:
        cap = ' '.join((m.get('caption') or '').split())
        out['recent'].append({'title': cap[:90] + ('…' if len(cap) > 90 else ''), 'url': m.get('permalink'),
                              'thumb': m.get('thumbnail_url') or (m.get('media_url') if m.get('media_type') == 'IMAGE' else None),
                              'at': m.get('timestamp'), 'views': None, 'likes': num(m.get('like_count')),
                              'comments': num(m.get('comments_count')), 'id': m.get('id')})
    ig_insights(get, out)
    if after and out['views'] is not None: out['views_scope'] = f'{len(out["recent"])} post terbaru'
    return out


def ig_insights(get, out):
    """Views and shares per post (scope instagram_business_manage_insights). Missing scope: a note, no error.
    The newest posts and posts never read are read now; the others keep their last numbers and take turns."""
    rows = out['recent']
    prev = {x.get('id'): x for x in ((OLD.get('platforms') or {}).get('instagram') or {}).get('recent') or []}
    for r in rows:
        o = prev.get(r['id']) or {}
        r['views'], r['shares'], r['read_at'] = o.get('views'), o.get('shares'), o.get('read_at')
    older = rows[IG_FRESH:]
    turn = sorted((r for r in older if r['read_at']), key=lambda r: r['read_at'])[:IG_ROTATE]
    now = datetime.now(timezone.utc).replace(microsecond=0).isoformat()
    for r in rows[:IG_FRESH] + [r for r in older if not r['read_at']] + turn:
        vals = None
        for metric in ('views,shares', 'shares'):   # some post types have no "views"
            try:
                vals = {x['name']: ((x.get('values') or [{}])[0].get('value')) for x in get(f'{r["id"]}/insights', metric=metric).get('data', [])}
                break
            except Fail as e:
                low = str(e).lower()
                if 'permission' in low or '(#10)' in low or 'scope' in low or '(#200)' in low:
                    out['note'] = 'Views & dibagikan Instagram: sambungkan ulang Instagram (izin baru "insights"). Instagram: ' + str(e)[:300]
                    return
        r['read_at'] = now   # also after a failed read: a post without insights must not be asked for every run
        if vals is None: continue
        r['views'], r['shares'] = num(vals.get('views')), num(vals.get('shares'))
    if any(r['views'] is not None or r['shares'] is not None for r in rows):
        out['views'], out['shares'] = sum(r['views'] or 0 for r in rows), sum(r['shares'] or 0 for r in rows)


# ---------- Facebook Page ----------

FB_PAGE, FB_PAGES = 25, 4   # videos per request, and how many requests: the newest 100 videos of the Page
FB_FIELDS = ('id,title,description,created_time,permalink_url,picture,format{picture,height},length,views,published,'
             'likes.summary(true).limit(0),comments.summary(true).limit(0)')


def facebook(token_file):
    """The Page and its videos. /videos lists Reels and normal videos together."""
    import facebook_upload as fb
    if not (os.environ.get('FB_PAGE_TOKEN', '').strip() or load(token_file, None)):
        return {'error': 'Facebook belum disambungkan'}
    try:
        tok = fb.fresh(token_file)
    except fb.Fail as e:
        raise Fail(f'token Facebook tidak berlaku: ganti secret FB_PAGE_TOKEN. {e}'[:300])
    pid = tok['page_id']

    def get(path, **q):
        st, j = http(f'{fb.GRAPH}/{fb.VER}/{path}?' + urllib.parse.urlencode({**q, 'access_token': tok['access_token']}))
        if st != 200:
            raise Fail(f'Facebook HTTP {st}: {err_text(j)}')
        return j

    me = get(pid, fields='name,username,link,followers_count,fan_count,picture.type(large){url}')
    out = {'name': me.get('name') or tok.get('page_name') or 'Facebook', 'url': me.get('link') or f'https://www.facebook.com/{pid}',
           'avatar': ((me.get('picture') or {}).get('data') or {}).get('url'),
           'followers': num(me.get('followers_count') if me.get('followers_count') is not None else me.get('fan_count')),
           'posts': 0, 'views': None, 'recent': []}
    vids, after, insights = [], None, True
    for _ in range(FB_PAGES):
        q = {'type': 'uploaded', 'limit': FB_PAGE, **({'after': after} if after else {})}
        try:
            j = get(f'{pid}/videos', fields=FB_FIELDS + (',video_insights{name,values}' if insights else ''), **q)
        except Fail as e:
            if not insights: raise
            insights = False   # numbers without shares / watch time beat no numbers at all
            out['note'] = 'Jam tonton & dibagikan Facebook belum terbaca. ' + str(e)[:200]
            j = get(f'{pid}/videos', fields=FB_FIELDS, **q)
        vids += j.get('data') or []
        pg = j.get('paging') or {}
        after = (pg.get('cursors') or {}).get('after') if pg.get('next') else None   # "next" itself holds the token: never keep it
        if not after: break
    out['recent'] = [fb_video(v) for v in vids if v.get('published') is not False]
    out['recent'].sort(key=lambda r: r['at'] or '', reverse=True)
    rows = out['recent']
    out['posts'] = len(rows)
    out['views'] = sum(r['views'] or 0 for r in rows)
    if any(r.get('shares') is not None for r in rows): out['shares'] = sum(r.get('shares') or 0 for r in rows)
    secs = [r.pop('_secs') for r in rows]
    if any(s is not None for s in secs): out['watch_hours'] = round(sum(s or 0 for s in secs) / 3600, 1)
    if after: out['views_scope'] = f'{len(rows)} video terbaru'
    return out


def fb_video(v):
    ins = {x.get('name'): ((x.get('values') or [{}])[0].get('value')) for x in (v.get('video_insights') or {}).get('data', [])}
    total = lambda k: num(((v.get(k) or {}).get('summary') or {}).get('total_count'))
    text = [' '.join(x.split()) for x in (v.get('title') or v.get('description') or '').splitlines() if x.strip()]
    t = text[0] if text else ''
    url = v.get('permalink_url') or f'/reel/{v["id"]}/'
    pics = sorted((f for f in v.get('format') or [] if f.get('picture')), key=lambda f: f.get('height') or 0)
    pic = next((f['picture'] for f in pics if (f.get('height') or 0) >= 300), None) or (pics[-1]['picture'] if pics else v.get('picture'))
    r = {'title': t[:90] + ('…' if len(t) > 90 else ''), 'id': v['id'], 'at': (v.get('created_time') or '').replace('+0000', '+00:00') or None,
         'url': url if url.startswith('http') else 'https://www.facebook.com' + url, 'thumb': pic,
         'views': max((n for n in (num(v.get('views')), num(ins.get('fb_reels_total_plays'))) if n is not None), default=None),
         'likes': total('likes'), 'comments': total('comments'), '_secs': None}
    react = ins.get('post_video_likes_by_reaction_type')
    if isinstance(react, dict) and react: r['likes'] = max(r['likes'] or 0, sum(num(n) or 0 for n in react.values()))   # love, haha, ... count too
    acts = ins.get('post_video_social_actions')
    if isinstance(acts, dict): r['shares'] = next((num(n) or 0 for k, n in acts.items() if 'share' in k.lower()), 0)
    if num(ins.get('post_video_view_time')) is not None:
        r['_secs'] = num(ins['post_video_view_time']) / 1000
        r['watch_hours'] = round(r['_secs'] / 3600, 1)
    avg = num(ins.get('post_video_avg_time_watched'))
    if avg and v.get('length'):   # milliseconds, replays included
        r['avg_sec'], r['retention'] = round(avg / 1000), round(avg / 10 / v['length'], 1)
    return r


# ---------- TikTok ----------

TT = os.environ.get('TIKTOK_API_BASE', 'https://open.tiktokapis.com')   # override only for local tests
TT_FIELDS = {   # user/info fields each scope unlocks; only fields of granted scopes are asked for
    'user.info.basic': ['open_id', 'avatar_url', 'display_name'],
    'user.info.profile': ['username', 'profile_deep_link'],
    'user.info.stats': ['follower_count', 'following_count', 'likes_count', 'video_count'],
}
TT_RECENT = 20
TT_RECONNECT = ('Sambungkan ulang TikTok (halaman tiktok-callback) biar izin baca angka ikut: '
                'user.info.profile, user.info.stats, video.list.')


def tt_access(token_file):
    """The stored access token while it is still valid (uploads refresh it); else refresh it here and save it back."""
    tok = load(token_file, None)
    if not tok or not tok.get('refresh_token'):
        return None, None
    if (tok.get('access_expires_at') or 0) > time.time() + 300:
        return tok['access_token'], tok
    key, secret = os.environ.get('TIKTOK_CLIENT_KEY', '').strip(), os.environ.get('TIKTOK_CLIENT_SECRET', '').strip()
    if not key or not secret:
        raise Fail('token TikTok kedaluwarsa dan secret TIKTOK_CLIENT_KEY/SECRET tidak ada di workflow')
    if tok.get('refresh_expires_at') and tok['refresh_expires_at'] < time.time():
        raise Fail('izin TikTok habis (sudah setahun): sambungkan ulang TikTok')
    body = urllib.parse.urlencode({'client_key': key, 'client_secret': secret, 'grant_type': 'refresh_token',
                                   'refresh_token': tok['refresh_token']}).encode()
    st, j = http(TT + '/v2/oauth/token/', body, {'Content-Type': 'application/x-www-form-urlencoded'}, method='POST')
    if st != 200 or not j.get('access_token'):
        raise Fail(f'refresh token TikTok gagal (HTTP {st}): {j.get("error_description") or err_text(j)}')
    if os.environ.get('GITHUB_ACTIONS'):
        print('::add-mask::' + j['access_token']); print('::add-mask::' + j['refresh_token'])
    now = int(time.time())
    tok.update({'access_token': j['access_token'], 'refresh_token': j.get('refresh_token') or tok['refresh_token'],
                'scope': j.get('scope') or tok.get('scope'), 'access_expires_at': now + int(j.get('expires_in', 0)),
                'refresh_expires_at': now + int(j.get('refresh_expires_in', 0)) if j.get('refresh_expires_in') else tok.get('refresh_expires_at')})
    fd = os.open(token_file, os.O_WRONLY | os.O_TRUNC, 0o600)
    with os.fdopen(fd, 'w') as f: json.dump(tok, f)
    print('tiktok: access token refreshed (saved back)')
    return tok['access_token'], tok


def tiktok(token_file):
    access, tok = tt_access(token_file)
    if not access:
        return {'error': 'TikTok belum disambungkan'}
    scopes = set((tok.get('scope') or '').replace(' ', ',').split(','))
    auth = {'Authorization': 'Bearer ' + access}

    def check(st, j, what):
        e = j.get('error') if isinstance(j.get('error'), dict) else {}
        if st != 200 or e.get('code') not in (None, '', 'ok'):
            if e.get('code') == 'access_token_invalid': raise Fail('token TikTok tidak berlaku: sambungkan ulang TikTok')
            if e.get('code') == 'scope_not_authorized': raise Fail('izin TikTok kurang. ' + TT_RECONNECT)
            raise Fail(f'TikTok {what} HTTP {st}: {e.get("code") or ""} {e.get("message") or err_text(j)}'.strip())
        return j.get('data') or {}

    fields = [f for sc, fs in TT_FIELDS.items() if sc in scopes or sc == 'user.info.basic' for f in fs]
    u = check(*http(TT + '/v2/user/info/?fields=' + ','.join(fields), headers=auth), 'user/info').get('user') or {}
    handle = u.get('username') or os.environ.get('TIKTOK_HANDLE', '').strip().lstrip('@')
    out = {'name': '@' + handle if handle else (u.get('display_name') or 'TikTok'),
           'url': u.get('profile_deep_link') or (f'https://www.tiktok.com/@{handle}' if handle else 'https://www.tiktok.com/'),
           'avatar': u.get('avatar_url'), 'followers': num(u.get('follower_count')), 'likes': num(u.get('likes_count')),
           'posts': num(u.get('video_count')), 'views': None, 'recent': []}
    if 'video.list' in scopes:
        vf = 'id,title,video_description,create_time,cover_image_url,share_url,view_count,like_count,comment_count,share_count'
        d = check(*http(TT + '/v2/video/list/?fields=' + vf, {'max_count': TT_RECENT}, auth, method='POST'), 'video/list')
        for v in d.get('videos') or []:
            t = ' '.join((v.get('title') or v.get('video_description') or '').split())
            at = datetime.fromtimestamp(int(v['create_time']), timezone.utc).isoformat() if v.get('create_time') else None
            out['recent'].append({'title': t[:90] + ('…' if len(t) > 90 else ''), 'id': v.get('id'),
                                  'url': v.get('share_url') or (f'https://www.tiktok.com/@{handle}/video/{v.get("id")}' if handle else None),
                                  'thumb': v.get('cover_image_url'), 'at': at, 'views': num(v.get('view_count')),
                                  'likes': num(v.get('like_count')), 'comments': num(v.get('comment_count')),
                                  'shares': num(v.get('share_count'))})
        out['recent'].sort(key=lambda r: r['at'] or '', reverse=True)
        if out['recent']:   # TikTok has no channel total: the sum over the listed videos
            out['views'] = sum(r['views'] or 0 for r in out['recent'])
            out['shares'] = sum(r['shares'] or 0 for r in out['recent'])
            out['views_scope'] = f'{len(out["recent"])} video terbaru'
            out['views_partial'] = bool(d.get('has_more'))
    missing = [s for s in ('user.info.stats', 'video.list') if s not in scopes]
    if missing:
        out['note'] = TT_RECONNECT
    return out


# ---------- video format (for the app's "best videos" list) ----------

# One list of format names for the whole app. ROTATION = the formats CLAUDE.md rotates; the others are what older
# videos turned out to be (explainers, how-it's-made, tips) so the per-format averages have a name for them.
ROTATION = ['Skit Raka', 'Mitos vs fakta', 'Tebak-tebakan', 'Dialog Raka vs Raka 2027', 'Eksperimen "kalau X…"',
            'Countdown "N hal…"', 'Gimana X dibangun?']
EXTRA = ['Kenapa…? (penjelasan)', 'Proses pembuatan', 'Tips & trik']
ALIASES = [   # a "format" written in post.json, in any wording -> its name above (first match wins)
    (r'dibangun|dibuat\b.*gimana|gimana .* dibangun', 'Gimana X dibangun?'),
    (r'dialog|raka 2027|\bvs raka', 'Dialog Raka vs Raka 2027'),
    (r'skit|sketsa|drama', 'Skit Raka'),
    (r'mitos|hoax|fakta atau', 'Mitos vs fakta'),
    (r'tebak|kuis|quiz', 'Tebak-tebakan'),
    (r'eksperimen|kalau|what if|gimana kalau', 'Eksperimen "kalau X…"'),
    (r'countdown|\d+ hal|top \d|daftar', 'Countdown "N hal…"'),
    (r'proses|pembuatan', 'Proses pembuatan'),
    (r'kenapa|penjelasan|explainer', 'Kenapa…? (penjelasan)'),
    (r'tips?\b|trik|cara', 'Tips & trik'),
]


def normalize_format(f):
    t = ' '.join(str(f or '').split())
    if not t: return None
    for name in ROTATION + EXTRA:
        if t.lower() == name.lower(): return name
    for rx, name in ALIASES:
        if re.search(rx, t.lower()): return name
    return t[:40]


FORMATS = [   # guess from a title; first match wins; a "format" key in post.json (kept in posted.json) beats this guess
    (r'gimana .{1,40} dibangun', 'Gimana X dibangun?'),
    (r'\bmitos\b|fakta atau|\bhoax\b', 'Mitos vs fakta'),
    (r'\btebak', 'Tebak-tebakan'),
    (r'raka 2027|\bvs\.?\b', 'Dialog Raka vs Raka 2027'),
    (r'gimana kalau|\bkalau\b.{0,40}\?', 'Eksperimen "kalau X…"'),
    (r'\b\d+ (hal|trik|fakta|cara|tanda|alasan|kebiasaan)\b|\bamankan \d', 'Countdown "N hal…"'),
    (r'\bproses\b|dari awal|\bjadi .{1,30}\?!', 'Proses pembuatan'),
    (r'\bkenapa\b|\bbukan (karena|cuma)\b|ternyata', 'Kenapa…? (penjelasan)'),
    (r'\btrik\b|\bhitung\b|\baturan\b|\btips?\b', 'Tips & trik'),
]


def guess_format(title):
    t = (title or '').lower()
    for rx, name in FORMATS:
        if re.search(rx, t): return name
    return 'Lainnya'


def tag_formats(platforms, posted):
    """Give each video a format: from the upload log when post.json named one, else a guess."""
    by_link = {}
    for x in posted:
        m = re.search(r'(?:shorts/|watch\?v=|youtu\.be/|/reel/|/p/|/videos?/)([\w-]+)', x.get('link') or '')
        if m and x.get('format'): by_link[m.group(1)] = normalize_format(x['format'])
    for name in ('youtube', 'instagram', 'tiktok', 'facebook'):
        for r in (platforms.get(name) or {}).get('recent') or []:
            m = re.search(r'(?:shorts/|/reel/|/p/|/videos?/)([\w-]+)', r.get('url') or '')
            known = by_link.get(m.group(1)) if m else None
            r['format'], r['format_guess'] = (known, False) if known else (guess_format(r.get('title')), True)


# ---------- main ----------

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--yt-token'); ap.add_argument('--ig-token'); ap.add_argument('--tt-token'); ap.add_argument('--fb-token')
    ap.add_argument('--posted'); ap.add_argument('--replied')
    ap.add_argument('--old'); ap.add_argument('--out', required=True)
    ap.add_argument('--notify', help='write a Telegram message here when followers went up')
    a = ap.parse_args()

    now = datetime.now(timezone.utc).replace(microsecond=0)
    old = load(a.old, {})
    OLD.update(old)
    data = {'updated_at': now.isoformat(), 'platforms': {}}
    for name, fn, tok in (('youtube', youtube, a.yt_token), ('instagram', instagram, a.ig_token), ('tiktok', tiktok, a.tt_token),
                          ('facebook', facebook, a.fb_token)):
        try:
            data['platforms'][name] = fn(tok)
        except Fail as e:
            data['platforms'][name] = {'error': str(e)}
        except Exception as e:   # a surprise shape in an API answer must not stop the other platform
            data['platforms'][name] = {'error': f'{type(e).__name__}: {e}'[:300]}
        p = data['platforms'][name]
        if p.get('error'):   # keep the last good numbers so the page still shows something
            prev = (old.get('platforms') or {}).get(name) or {}
            for k in ('name', 'handle', 'url', 'avatar', 'followers', 'views', 'posts', 'likes', 'shares', 'watch_hours',
                      'views_scope', 'daily', 'traffic', 'recent', 'ypp', 'curves'):
                if k in prev and k not in p: p[k] = prev[k]
            p['stale_since'] = prev.get('stale_since') or old.get('updated_at')
        print(f'{name}: ' + (p['error'] if p.get('error') else f'followers {p.get("followers")}, posts {p.get("posts")}'))
    posted = load(a.posted, [])
    posted = posted if isinstance(posted, list) else []
    tt = data['platforms']['tiktok']
    if tt.get('followers') is None and not tt.get('recent'):   # not readable (yet): fall back to the upload log
        handle = os.environ.get('TIKTOK_HANDLE', '').strip().lstrip('@')
        for x in posted:   # else take it from an upload link such as https://www.tiktok.com/@name/...
            m = re.search(r'tiktok\.com/@([\w.]+)', x.get('link') or '')
            if not handle and m: handle = m.group(1)
        tt.setdefault('name', '@' + handle if handle else 'TikTok')
        tt.setdefault('url', f'https://www.tiktok.com/@{handle}' if handle else 'https://www.tiktok.com/')
        if not tt.get('error') and not tt.get('note'):
            tt['note'] = 'Angka TikTok belum terbaca. Daftar video dari catatan upload.'
        if tt.get('error') == 'TikTok belum disambungkan':
            tt.pop('error'); tt.pop('stale_since', None); tt['note'] = 'TikTok belum disambungkan. Daftar video dari catatan upload.'

    # daily history: one point per day per platform, the last value of that day wins
    hist = old.get('history') or {}
    day = now.date().isoformat()
    for name, p in data['platforms'].items():
        if p.get('error') or p.get('followers') is None and p.get('views') is None:
            continue
        h = [x for x in hist.get(name, []) if x.get('d') != day]
        h.append({'d': day, 'f': p.get('followers'), 'v': p.get('views'), 'n': p.get('posts'), 's': p.get('shares'),
                  'w': p.get('watch_hours')})
        hist[name] = sorted(h, key=lambda x: x['d'])[-120:]
    data['history'] = hist

    # follower notifications: tell the owner when a count goes past the highest one already announced, so a count
    # that dips and comes back is not announced twice. The first run only records the counts.
    best = dict(old.get('announced') or {})
    first = not best
    ups = []
    for name, label in (('youtube', 'Subscriber YouTube'), ('instagram', 'Followers Instagram'), ('tiktok', 'Followers TikTok'), ('facebook', 'Followers Facebook')):
        p = data['platforms'].get(name) or {}
        now_n = p.get('followers')
        if p.get('error') or now_n is None:
            continue
        before = best.get(name)
        if before is not None and now_n > before:
            line = f'{label}: {before} → {now_n} (+{now_n - before})'
            hit = [m for m in MILESTONES if before < m <= now_n]
            if hit: line += f'\n🏆 Tembus {hit[-1]:,}!'.replace(',', '.')
            ups.append(line)
        if before is None or now_n > before:
            best[name] = now_n
    data['announced'] = best

    # per-video views milestones (YouTube, TikTok, Facebook): a video is announced once per milestone it passes; a video seen for the
    # first time (or the first run) only records where it stands, so old videos do not all ring at once
    seen = dict(old.get('video_announced') or {})
    first_v = 'video_announced' not in old
    for plat, rx, key in (('youtube', r'shorts/([\w-]+)', '{}'), ('tiktok', r'/video/(\d+)', 'tt:{}'),
                          ('facebook', r'/(?:reel|videos)/(\d+)', 'fb:{}')):
        p = data['platforms'].get(plat) or {}
        if p.get('error'): continue
        for r in p.get('recent') or []:
            m = re.search(rx, r.get('url') or '')
            if not m or r.get('views') is None: continue
            vid, views = key.format(m.group(1)), r['views']
            reached = max([x for x in VIEW_MILESTONES if x <= views], default=0)
            if not first_v and vid in seen and reached > seen[vid]:
                t = re.sub(r'\s*#\w+', '', r.get('title') or '').strip() if plat != 'youtube' else \
                    re.sub(r'\s*#shorts\b', '', r.get('title') or '', flags=re.I).strip()
                ups.append(f'🔥 { {"tiktok": "TikTok ", "facebook": "Facebook "}.get(plat, "")}"{t[:70]}" tembus ' + f'{reached:,} views!'.replace(',', '.'))
            seen[vid] = max(reached, seen.get(vid, 0))
    data['video_announced'] = seen

    # connections that run out: TikTok refresh token (365 days), Instagram token (60 days, renewed by uploads).
    # One app notification at 14 and at 3 days left; a renewed token (new expiry) starts over.
    toks, warned = {}, dict(old.get('token_warned') or {})
    for plat, path, key in (('tiktok', a.tt_token, 'refresh_expires_at'), ('instagram', a.ig_token, 'expires_at')):
        exp = (load(path, None) or {}).get(key)
        if not exp: continue
        toks[plat] = {'expires_at': datetime.fromtimestamp(int(exp), timezone.utc).isoformat()}
        left = (int(exp) - now.timestamp()) / 86400
        w = warned.get(plat) or {}
        if w.get('exp') != int(exp): w = {'exp': int(exp), 'at': []}
        hit = [th for th in (14, 3) if left <= th and th not in w['at']]
        if hit:   # one message even when both marks are passed at once
            w['at'] += hit
            label = {'tiktok': 'TikTok', 'instagram': 'Instagram'}[plat]
            ups.append(f'⚠️ Sambungan {label} habis {max(0, round(left))} hari lagi: sambungkan ulang biar upload nggak gagal.'
                       if left > 0 else f'❌ Sambungan {label} sudah habis: sambungkan ulang.')
        warned[plat] = w
    yt_err = (data['platforms'].get('youtube') or {}).get('error') or ''
    if 'ditolak' in yt_err or 'sambungkan ulang' in yt_err.lower():
        toks['youtube'] = {'broken': yt_err}
    fb_err = (data['platforms'].get('facebook') or {}).get('error') or ''
    if 'token Facebook' in fb_err: toks['facebook'] = {'broken': fb_err}
    data['tokens'], data['token_warned'] = toks, warned
    if a.notify:
        with open(a.notify, 'w') as f:   # the workflow sends it as an app notification, else to Telegram (+ link)
            if ups and not first:
                f.write('\n\n'.join(ups) + '\n')

    for x in posted:
        if x.get('format'): x['format'] = normalize_format(x['format'])
    tag_formats(data['platforms'], posted)
    data['formats'] = {'rotation': ROTATION, 'other': EXTRA}
    data['posted'] = sorted(posted, key=lambda x: x.get('at') or '', reverse=True)[:60]
    replied = load(a.replied, {})
    data['replied'] = {k: len(v) for k, v in replied.items() if k in ('youtube', 'instagram') and isinstance(v, list)} if isinstance(replied, dict) else {}

    with open(a.out, 'w') as f:
        json.dump(data, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
