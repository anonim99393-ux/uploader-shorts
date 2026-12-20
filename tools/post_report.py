#!/usr/bin/env python3
"""Results and the Telegram report of the "Upload ke semua platform" workflow (post-all.yml). Stdlib only.

  result PLATFORM OUTCOME LOG   -> prints one platform's result as JSON (ok, link, error), read from its upload log
  send --video NAME --res DIR --post post.json --youtube S --tiktok S --instagram S ...
                                -> sends the owner one report: as a Pantau GP app notification when the app's
                                   notifications are on (tools/push.py), else to Telegram (plus the video and pins)
  check --log posted.json --blob SHA --video NAME --platform P   -> prints the link if this video was already posted there
A platform state S from the prep job is "yes" (attempted), "off" (not asked for this run) or "no: <reason>" (skipped).
"""
import argparse, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import telegram_send as tg   # noqa: E402

NAMES = {'youtube': 'YouTube', 'tiktok': 'TikTok', 'instagram': 'Instagram'}


def load_log(path):
    try: return json.load(open(path))
    except Exception: return []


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
               'note': hits[-1][1].strip() if hits else '', 'error': err[:400]}, sys.stdout)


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
    state = {'youtube': a.youtube, 'tiktok': a.tiktok, 'instagram': a.instagram}
    jobs = dict(zip(NAMES, (a.job_results or ',,').split(',')))
    res = {}
    for f in glob.glob(os.path.join(a.res, '*.json')):
        try: r = json.load(open(f)); res[r['platform']] = r
        except Exception: pass
    post = json.load(open(a.post)) if os.path.exists(a.post) else {}
    out, failed, done, drafts = [f'📤 Laporan upload: {a.video}', ''], [], 0, []
    for p, name in NAMES.items():
        s = state[p] or ''
        if s == 'off': continue
        if s != 'yes':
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
            why = (r or {}).get('error') or f'job {jobs.get(p) or "tidak jalan"}'
            out.append(f'❌ {name}: GAGAL, {why}')
    out.append('')
    if failed:
        out.append(f'Video masih di antrean. Ulang yang gagal: Actions, "Upload ke semua platform", Run workflow, '
                   f'video {a.video}, platforms {",".join(failed)}')
    elif done:
        out.append(f'Beres: {done} platform terupload otomatis 🎉')
    out.append(f'Log: {a.run_url}')
    report = '\n'.join(out)
    print(report)
    with open(a.status_file, 'w') as f: f.write('ok' if not failed else ','.join(failed))
    if a.log:   # remember every successful post, so the same video is never posted twice to one platform
        import datetime
        log = load_log(a.log); now = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds')
        for p, r in res.items():
            if r.get('ok') and state.get(p) == 'yes':
                e = {'video': a.video, 'blob': a.blob, 'platform': p, 'link': r.get('link', ''), 'at': now}
                if post.get('format'): e['format'] = str(post['format'])[:40]   # shown in the app's "best videos" list
                if p == 'youtube' and (post.get('youtube') or {}).get('publish_at'): e['publish_at'] = post['youtube']['publish_at']
                log.append(e)
        with open(a.log, 'w') as f: json.dump(log, f, indent=1)

    pins = {k: v for k, v in (post.get('pins') or {}).items() if v and state.get(k) == 'yes' and k not in failed}
    cap = ((post.get('tiktok') or {}).get('caption') or '').strip()
    if a.pins_log:   # the app's Upload tab shows these with a copy button (no platform has an API to pin a comment)
        try: plog = json.load(open(a.pins_log))
        except Exception: plog = []
        plog = [x for x in plog if x.get('video') != a.video] if isinstance(plog, list) else []
        if pins or ('tiktok' in drafts and cap):
            import datetime
            plog.append({'video': a.video, 'at': datetime.datetime.now(datetime.timezone.utc).isoformat(timespec='seconds'),
                         'pins': pins, 'tiktok_caption': cap if 'tiktok' in drafts else ''})
        with open(a.pins_log, 'w') as f: json.dump(plog[-30:], f, ensure_ascii=False, indent=1)

    # The owner's phone gets it as an app notification when the app's notifications are on; Telegram only otherwise.
    import push
    lines = [l for l in report.splitlines()[1:] if l.strip() and not l.startswith('Log: ')]
    body = '\n'.join(re.sub(r'\s*https?://\S+', '', l) for l in lines)
    if pins or 'tiktok' in drafts: body += '\n📌 ' + ('Caption TikTok & pin comment' if 'tiktok' in drafts else 'Pin comment') + ' siap disalin di app'
    title = (f'❌ Upload ada yang gagal: ' if failed else '✅ Upload beres: ') + a.video.replace('.mp4', '')
    if push.notify(title, body, 'app.html#upload', 'upload-' + a.video):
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
    # Pinning a comment has no API on these platforms: send each pin text as its own message, easy to copy.
    if pins:
        tg.call('sendMessage', {'chat_id': chat, 'text': '📌 Pin comment ' + ' & '.join(NAMES.get(k, k) for k in pins)
                                + ' (salin, komen di videonya, lalu sematkan). Urutan: ' + ', '.join(NAMES.get(k, k) for k in pins)})
        for v in pins.values():
            tg.call('sendMessage', {'chat_id': chat, 'text': v[:4000], 'disable_web_page_preview': True})


p = argparse.ArgumentParser()
s = p.add_subparsers(dest='cmd', required=True)
x = s.add_parser('result'); x.add_argument('platform'); x.add_argument('outcome'); x.add_argument('log')
x = s.add_parser('send')
for k in ('video', 'res', 'post', 'chat-file', 'run-url', 'status-file'): x.add_argument('--' + k, required=True)
for k in ('youtube', 'tiktok', 'instagram', 'job-results', 'video-file', 'log', 'blob', 'pins-log'): x.add_argument('--' + k, default='')
x = s.add_parser('check')
for k in ('log', 'video', 'platform'): x.add_argument('--' + k, required=True)
x.add_argument('--blob', default='')
a = p.parse_args()
{'result': cmd_result, 'send': cmd_send, 'check': cmd_check}[a.cmd](a)
