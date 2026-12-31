#!/usr/bin/env python3
"""Results and the Telegram report of the "Upload ke semua platform" workflow (post-all.yml). Stdlib only.

  result PLATFORM OUTCOME LOG   -> prints one platform's result as JSON (ok, link, error), read from its upload log
  send --video NAME --res DIR --post post.json --youtube S --tiktok S --instagram S --facebook S ...
                                -> sends the owner one report: as a Pantau GP app notification when the app's
                                   notifications are on (tools/push.py), else to Telegram (plus the video and the TikTok caption)
  --queue-file F with "send": the queued post.json with what is still missing ("failed") and, when TikTok's drafts are full,
                                   "tiktok_wait" {since, next, told}: post-scheduled.yml tries TikTok again every 30 minutes
                                   (the same, with "why": "busy", when TikTok's server had an error before the video was sent)
  check --log posted.json --blob SHA --video NAME --platform P   -> prints the link if this video was already posted there
A platform state S from the prep job is "yes" (attempted), "off" (not asked for this run) or "no: <reason>" (skipped).
"""
import argparse, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import telegram_send as tg   # noqa: E402

DRAFTS_FULL, WAIT_MIN = 'draf TikTok penuh', 30   # TikTok allows 5 unposted drafts in 24 hours (owner, 23 Dec 2026: wait, do not fail)
SPAM = 'batas anti-spam'   # facebook_upload.py: refused before anything was sent; gp_db.py waiting tries again by itself (1 Jan 2027)
BUSY = 'server TikTok lagi gangguan'   # tiktok_upload.py: HTTP 5xx or no connection before the video was sent (28 Dec 2026: such a video was never tried again)
NAMES = {'youtube': 'YouTube', 'tiktok': 'TikTok', 'instagram': 'Instagram', 'facebook': 'Facebook'}


def load_log(path):
    try: return json.load(open(path))
    except Exception: return []


def waiting_told(own):
    """(newest time the owner was told that TikTok's drafts are full, for whichever video; how many videos wait for room)."""
    told, n = own or '', 1
    try:
        import gp_db
        waits = [w for w in ((q.get('post') or {}).get('tiktok_wait') for q in gp_db.api('GET', '/queue', tries=1)) if w]
        told, n = max([told] + [w.get('told') or '' for w in waits]), max(1, len(waits))
    except Exception as e: print(f'other waiting videos not read ({e}): only this one counts')
    return told, n


def already(log, blob, video, platform):
    """The earlier post of the same video file (same content, whatever its name) on this platform, if any."""
    for e in log:
        if e.get('platform') == platform and (e.get('blob') == blob or (not blob and e.get('video') == video)):
            return e
    return None


def cmd_check(a):
    e = already(load_log(a.log), a.blob, a.video, a.platform)
    if e: print(f"{e.get('link') or 'tanpa link'} ({e.get('at', '')[:16].replace('T', ' ')}, file {e.get('video')})")


def cmd_result(a):
    log = open(a.log, errors='replace').read() if os.path.exists(a.log) else ''
    hits = re.findall(r'^uploaded: (\S+) ?(.*)$', log, re.M)
    lines = [l.strip() for l in log.splitlines() if l.strip() and not l.startswith('::')]
    errs = [l[7:] for l in lines if l.startswith('ERROR: ')] or [l for l in lines if 'HTTP ' in l or 'rror' in l]
    ok = a.outcome == 'success' and bool(hits)
    err = '' if ok else (errs[-1] if errs else (lines[-1] if lines else 'langkah upload tidak jalan'))
    json.dump({'platform': a.platform, 'ok': ok, 'link': hits[-1][0] if hits else '',
               'note': hits[-1][1].strip() if hits else '', 'error': re.sub(r'\?X-Amz\S+', '', err)[:400]}, sys.stdout)


def chat_id(chat_file):
    m = re.search(r'-?\d{5,}', os.environ.get('TELEGRAM_CHAT_ID', ''))
    if m: return m.group(0)
    if os.path.exists(chat_file): return open(chat_file).read().strip()
    c = tg.find_chat()
    if not c: sys.exit('No Telegram chat yet: open the bot, press Start, then run again.')
    with open(chat_file, 'w') as f: f.write(c)
    open(chat_file + '.new', 'w').close()
    return c


def cmd_send(a):
    state = {'youtube': a.youtube, 'tiktok': a.tiktok, 'instagram': a.instagram, 'facebook': a.facebook or 'off'}
    jobs = dict(zip(NAMES, (a.job_results or ',,,').split(',')))
    res = {}
    for f in glob.glob(os.path.join(a.res, '*.json')):
        try: r = json.load(open(f)); res[r['platform']] = r
        except Exception: pass
    post = json.load(open(a.post)) if os.path.exists(a.post) else {}
    out, failed, done, drafts, full, busy, spam = [f'📤 Laporan upload: {a.video}', ''], [], 0, [], False, False, False
    for p, name in NAMES.items():
        s = state[p] or ''
        if s == 'off': continue
        if s != 'yes':
            if 'database mati' in s: failed.append(p); out.append(f'⏳ {name}: ditunda, {s[3:].strip()}'); continue   # stays in the queue
            out.append(f'⏭️ {name}: dilewati, {s[3:].strip() or "tidak diminta"}'); continue
        r = res.get(p)
        if r and r.get('ok') and 'draft' in r.get('note', ''):
            done += 1; drafts.append(p)
            out.append(f'📥 {name}: masuk DRAF di inbox TikTok. Buka notifikasi TikTok, tempel caption (pesan di bawah), lalu Posting')
        elif r and r.get('ok'):
            done += 1; out.append(f'✅ {name}: {r["link"]}' + (f' ({r["note"].strip("()")})' if r.get('note') else ''))
            pa = (post.get('youtube') or {}).get('publish_at') if p == 'youtube' else None
            if pa:
                import datetime
                w = datetime.datetime.fromisoformat(pa.replace('Z', '+00:00')).astimezone(datetime.timezone(datetime.timedelta(hours=7)))
                out.append(f'   ⏰ terjadwal, tayang {w.strftime("%d-%m %H:%M")} WIB (sampai itu masih private)')
        else:
            failed.append(p)
            if DRAFTS_FULL in ((r or {}).get('error') or ''):
                full = True; out.append(f'📥 {name}: nunggu, draf lu di TikTok penuh (maks 5). Posting atau hapus draf di inbox TikTok; dicoba lagi otomatis tiap {WAIT_MIN} menit'); continue
            if p == 'tiktok' and BUSY in ((r or {}).get('error') or ''):
                busy = True; out.append(f'⏳ {name}: nunggu, server TikTok lagi gangguan. Videonya belum dikirim; dicoba lagi otomatis tiap {WAIT_MIN} menit'); continue
            if p == 'facebook' and SPAM in ((r or {}).get('error') or ''):
                spam = True; out.append(f'⏳ {name}: nunggu, Facebook lagi membatasi posting. Diulang otomatis satu-satu, paling cepat 6 jam lagi'); continue
            why = (r or {}).get('error') or f'job {jobs.get(p) or "tidak jalan"}'
            out.append(f'❌ {name}: GAGAL, {why}')
    out.append('')
    # what an earlier run could not do and this one was not asked to do is still missing: the video stays in the queue for it
    known = load_log(a.log) if a.log else []
    old = [p for p in post.get('failed') or [] if p in NAMES and (state[p] or 'off') == 'off' and not already(known, a.blob, a.video, p)]
    for p in old: out.append(f'⏳ {NAMES[p]}: masih kurang dari upload sebelumnya')
    left = failed + old; stuck = [p for p in left if not (p == 'tiktok' and (full or busy or (p in old and post.get('tiktok_wait')))) and not (p == 'facebook' and (spam or (p in old and post.get('facebook_wait'))))]
    if stuck:
        out.append(f'Video masih di antrean. Ulang yang gagal: Actions, "Upload ke semua platform", Run workflow, '
                   f'video {a.video}, platforms {",".join(stuck)}')
    elif done:
        out.append(f'Beres: {done} platform terupload otomatis 🎉')
    out.append(f'Log: {a.run_url}')
    report = '\n'.join(out)
    print(report)
    with open(a.status_file, 'w') as f: f.write('ok' if not left else ','.join(left))
    import datetime as dtm
    now_ = dtm.datetime.now(dtm.timezone.utc); iso = lambda t: t.strftime('%Y-%m-%dT%H:%M:%SZ'); wait = dict(post.get('tiktok_wait') or {})
    when = lambda s: dtm.datetime.fromisoformat(s.replace('Z', '+00:00'))
    # one try after another with full drafts: a reminder every 3 hours at most, and none at night (22.00-07.00 WIB).
    # For all waiting videos together: each one counting for itself meant one reminder per video (26 Dec 2026).
    alone = failed == ['tiktok'] and (full or busy) and not done; night = not 7 <= (now_ + dtm.timedelta(hours=7)).hour < 22
    told, waits = waiting_told(wait.get('told')) if alone else (wait.get('told'), 1)
    quiet = alone and bool(told) and (night or now_ - when(told) < dtm.timedelta(hours=3))
    if full or busy:
        wait = {'since': wait.get('since') or iso(now_), 'next': iso(now_ + dtm.timedelta(minutes=WAIT_MIN)), 'told': told if quiet else iso(now_), **({'why': 'busy'} if busy else {})}
    elif jobs.get('tiktok') == 'cancelled' and wait: pass   # it never ran: keep trying by itself
    elif 'tiktok' not in old: wait = {}
    if a.queue_file and left:
        new = {**{k: v for k, v in post.items() if k not in ('failed', 'tiktok_wait', 'facebook_wait')}, 'failed': left, **({'tiktok_wait': wait} if wait else {})}
        with open(a.queue_file, 'w') as f: json.dump(new, f, ensure_ascii=False, indent=1)
    import gp_db
    if a.log and gp_db.GIT:   # remember every successful post, so the same video is never posted twice to one platform
                              # (once Git is let go the database has it already: gp_db.py claim + result)
        import datetime
        log = load_log(a.log); now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        for p, r in res.items():
            if r.get('ok') and state.get(p) == 'yes':
                e = {'video': a.video, 'blob': a.blob, 'platform': p, 'link': r.get('link', ''), 'at': now}
                if post.get('format'): e['format'] = str(post['format'])[:40]   # shown in the app's "best videos" list
                if p == 'youtube' and (post.get('youtube') or {}).get('publish_at'): e['publish_at'] = post['youtube']['publish_at']
                log.append(e)
        with open(a.log, 'w') as f: json.dump(log, f, indent=1)

    # Owner (20 Dec 2026): no pin comments any more; every new video's TikTok caption goes to the app to copy.
    # The app shows it once TikTok has the video (owner, 29 Dec 2026).
    cap = ((post.get('tiktok') or {}).get('caption') or '').strip()
    landed = state['tiktok'] == 'yes' and (res.get('tiktok') or {}).get('ok')
    if a.pins_log:   # the app's Upload tab shows it with a copy button
        try: plog = json.load(open(a.pins_log))
        except Exception: plog = []
        plog = plog if isinstance(plog, list) else []
        was = next((x for x in plog if x.get('video') == a.video), {}); plog = [x for x in plog if x.get('video') != a.video]
        if cap:
            import datetime
            # "at" = when TikTok got the video (a refused try does not count): a caption copied or removed before that
            # comes back in the app, because only now there is a draft to paste it in (app.js renderPins, 26 Dec 2026)
            plog.append({'video': a.video, 'at': was['at'] if was.get('at') and not landed
                         else datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'), 'tiktok_caption': cap})
            plog.sort(key=lambda x: str(x.get('at') or '')[:19])
        with open(a.pins_log, 'w') as f: json.dump(plog[-30:], f, ensure_ascii=False, indent=1)

    # The owner's phone gets it as an app notification when the app's notifications are on; Telegram only otherwise.
    import push
    lines = [l for l in report.splitlines()[1:] if l.strip() and not l.startswith('Log: ')]
    body = '\n'.join(re.sub(r'\s*https?://\S+', '', l) for l in lines)
    if cap and landed: body += '\n📋 Caption TikTok siap disalin di app'
    title = ('⏳ TikTok lagi gangguan: ' if alone and busy else '📥 Draf TikTok penuh: ' if alone else '❌ Upload ada yang gagal: ' if stuck else f"✅ Upload beres, {' + '.join(NAMES[p] for p in left)} nunggu: " if left else '✅ Upload beres: ') + a.video.replace('.mp4', '')
    if failed == ['facebook'] and spam and not done and post.get('facebook_wait'): print('Facebook still limits the Page: already told, no notification'); return
    if quiet: print('TikTok still waits: already told, no notification'); return
    if alone and full and waits > 1: title = f'📥 Draf TikTok penuh: {waits} video nunggu'
    if push.notify(title, body, 'app.html#upload', 'tiktok-draf' if alone else 'upload-' + a.video):
        print('report sent as an app notification: Telegram skipped'); return

    # Everything (video, pin comments, TikTok caption, report) is in the app: owner asked (20 Dec 2026) for no Telegram at all.
    # Turn it back on only if the owner asks: repo variable TG_REPORT = on.
    if os.environ.get('TG_REPORT', '').lower() != 'on':
        print('Telegram off (TG_REPORT is not on): everything is in the app'); return
    if not os.environ.get('TELEGRAM_BOT_TOKEN', '').strip():
        print('TELEGRAM_BOT_TOKEN is not set: report not sent to Telegram'); return
    chat = chat_id(a.chat_file)
    if a.video_file and os.path.exists(a.video_file) and os.path.getsize(a.video_file) <= tg.LIMIT:
        title = ((post.get('youtube') or {}).get('title') or a.video)[:1024]
        tg.call('sendVideo', {'chat_id': chat, 'supports_streaming': 'true', 'caption': title, **tg.probe(a.video_file)},
                {'video': a.video_file}, timeout=600)
    tg.call('sendMessage', {'chat_id': chat, 'text': report[:4000], 'disable_web_page_preview': True})
    # A TikTok draft still needs its caption: send it alone, easy to copy into TikTok.
    if 'tiktok' in drafts and cap:
        tg.call('sendMessage', {'chat_id': chat, 'text': '📥 TikTok masuk DRAF: buka notifikasi TikTok, tempel caption ini, lalu Posting'})
        tg.call('sendMessage', {'chat_id': chat, 'text': cap[:4000], 'disable_web_page_preview': True})


p = argparse.ArgumentParser()
s = p.add_subparsers(dest='cmd', required=True)
x = s.add_parser('result'); x.add_argument('platform'); x.add_argument('outcome'); x.add_argument('log')
x = s.add_parser('send')
for k in ('video', 'res', 'post', 'chat-file', 'run-url', 'status-file'): x.add_argument('--' + k, required=True)
x.add_argument('--queue-file')
for k in ('youtube', 'tiktok', 'instagram', 'facebook', 'job-results', 'video-file', 'log', 'blob', 'pins-log'): x.add_argument('--' + k, default='')
x = s.add_parser('check')
for k in ('log', 'video', 'platform'): x.add_argument('--' + k, required=True)
x.add_argument('--blob', default='')
a = p.parse_args()
{'result': cmd_result, 'send': cmd_send, 'check': cmd_check}[a.cmd](a)
