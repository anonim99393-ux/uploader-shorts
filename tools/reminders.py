#!/usr/bin/env python3
"""Reminders for the owner's phone (app notifications). Stdlib only.

  python3 tools/reminders.py evening --stats stats.json --queue queue.json --out msg.json
  python3 tools/reminders.py weekly  --stats stats.json --out msg.json

evening (20.00 WIB): when today's uploads plus the videos still scheduled for today stay under the daily target
(repo variable DAILY_TARGET, default 7), or the upload queue is empty -> one notification.
weekly (Monday morning WIB): last week's views, new followers per account, uploads, the best video and the best format.
--posted: the full upload log (post-log/posted.json; stats.json keeps only the last 60 entries).
--queue: a JSON list of {"video", "post_at"} for the videos waiting on the post-queue branch.
--out gets {"title", "body", "url"} when there is something to say; nothing is written otherwise.
"""
import argparse, json, os, re
from datetime import datetime, timedelta, timezone

WIB = timezone(timedelta(hours=7))


def load(path, default):
    try:
        v = json.load(open(path))
        return v if isinstance(v, type(default)) else default
    except Exception:
        return default


def fmt(n):
    return '—' if n is None else f'{n:,}'.replace(',', '.')


def wib_day(iso):
    try: return datetime.fromisoformat(iso.replace('Z', '+00:00')).astimezone(WIB).date()
    except Exception: return None


def uploads_on(posted, day):
    """videos whose FIRST upload was that day: an old video added to another platform later is not a new one"""
    first = {}
    for x in posted:
        k, d = x.get('blob') or x.get('video'), wib_day(x.get('at') or '')
        if d and (k not in first or d < first[k]): first[k] = d
    return sum(d == day for d in first.values())


def gain(hist, key, days, back=0):
    """change of a daily history value over `days` days, ending `back` days ago (None without data that old)"""
    pts = sorted((x['d'], x[key]) for x in hist or [] if x.get(key) is not None)
    if not pts: return None
    today = datetime.now(WIB).date()
    def at(d):
        v = None
        for dd, val in pts:
            if dd <= d.isoformat(): v = val
        return v
    end, start = today - timedelta(days=back), today - timedelta(days=back + days)
    if pts[0][0] > start.isoformat(): return None
    a, b = at(end), at(start)
    return None if a is None or b is None else a - b


def evening(a):
    st, queue = load(a.stats, {}), load(a.queue, [])
    target = int(os.environ.get('DAILY_TARGET') or 7)
    today = datetime.now(WIB).date()
    done = uploads_on(load(a.posted, []) or st.get('posted') or [], today)
    later = sum(1 for q in queue if q.get('post_at') and wib_day(q['post_at']) == today)
    lines = []
    if done + later < target:
        lines.append(f'🎯 Hari ini baru {done} video diupload' + (f' (+{later} masih dijadwal)' if later else '')
                     + f'. Kurang {target - done - later} buat target {target}.')
    if not queue:
        lines.append('📭 Antrean upload kosong: besok belum ada video yang terjadwal.')
    for q in queue:   # R2 deletes a waiting video 30 days after it was sent
        d = wib_day(q.get('r2_at') or '')
        left = (d + timedelta(days=30) - today).days if d else None
        if left is not None and left <= 5 and not (q.get('post_at') and wib_day(q['post_at']) and wib_day(q['post_at']) < d + timedelta(days=30)):
            name = re.sub(r'\.post\.json$', '', os.path.basename(q.get('video') or ''))
            lines.append(f'⚠️ {name} kehapus otomatis ' + (f'{left} hari lagi' if left > 0 else 'hari ini') + ' (batas simpan 30 hari). Jadwalkan sebelum itu.')
    if lines:
        return {'title': '⏰ Pengingat malam', 'body': '\n'.join(lines), 'url': 'app.html#upload'}


def weekly(a):
    st = load(a.stats, {})
    P, H = st.get('platforms') or {}, st.get('history') or {}
    lines = []
    daily = (P.get('youtube') or {}).get('daily') or []
    if len(daily) >= 7:
        v = sum(r.get('v') or 0 for r in daily[-7:]); w = sum(r.get('w') or 0 for r in daily[-7:])
        prev = sum(r.get('v') or 0 for r in daily[-14:-7]) if len(daily) >= 14 else None
        ch = f' ({"+" if v >= prev else "−"}{abs(round((v - prev) / prev * 100))}% dari minggu sebelumnya)' if prev else ''
        lines.append(f'👁 YouTube: {fmt(v)} views{ch}' + (f', {str(round(w, 1)).replace(".", ",")} jam ditonton' if w else ''))
    else:
        g = gain(H.get('youtube'), 'v', 7)
        if g is not None: lines.append(f'👁 YouTube: {fmt(g)} views')
    for k, label, unit in (('youtube', 'YouTube', 'subscriber'), ('instagram', 'Instagram', 'followers'), ('tiktok', 'TikTok', 'followers'), ('facebook', 'Facebook', 'followers')):
        g = gain(H.get(k), 'f', 7)
        if g is not None: lines.append(f'👥 {label}: {"+" if g >= 0 else "−"}{fmt(abs(g))} {unit} (sekarang {fmt((P.get(k) or {}).get("followers"))})')
    today = datetime.now(WIB).date()
    posted = load(a.posted, []) or st.get('posted') or []
    n = sum(uploads_on(posted, today - timedelta(days=i)) for i in range(1, 8))
    lines.append(f'📤 {n} video diupload minggu lalu')
    recent = [r for r in (P.get('youtube') or {}).get('recent') or [] if r.get('views') is not None and r.get('at')
              and (datetime.now(timezone.utc) - datetime.fromisoformat(r['at'].replace('Z', '+00:00'))).days < 7]
    if recent:
        b = max(recent, key=lambda r: r['views'])
        t = re.sub(r'\s*#shorts\b', '', b.get('title') or '', flags=re.I).strip()
        lines.append(f'🏆 Terbaik: "{t[:60]}" ({fmt(b["views"])} views)')
        by = {}
        for r in recent:
            if r.get('format'): by.setdefault(r['format'], []).append(r['views'])
        if by:
            f, vs = max(by.items(), key=lambda kv: sum(kv[1]) / len(kv[1]))
            lines.append(f'💡 Format paling laku: {f} (rata-rata {fmt(round(sum(vs) / len(vs)))} views)')
    if lines:
        return {'title': '📊 Laporan minggu lalu', 'body': '\n'.join(lines), 'url': 'app.html'}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('mode', choices=['evening', 'weekly'])
    ap.add_argument('--stats', required=True); ap.add_argument('--queue'); ap.add_argument('--posted')
    ap.add_argument('--out', required=True)
    a = ap.parse_args()
    msg = (evening if a.mode == 'evening' else weekly)(a)
    if msg:
        json.dump(msg, open(a.out, 'w'), ensure_ascii=False)
        print(msg['title'] + '\n' + msg['body'])
    else:
        print('tidak ada yang perlu dikirim')


if __name__ == '__main__':
    main()
