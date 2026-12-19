#!/usr/bin/env python3
"""Results and the Telegram report of the "Upload ke semua platform" workflow (post-all.yml). Stdlib only.

  result PLATFORM OUTCOME LOG   -> prints one platform's result as JSON (ok, link, error), read from its upload log
  send --video NAME --res DIR --post post.json --youtube S --tiktok S --instagram S ...
                                -> sends the owner one report message (plus the video, and the pin comments to paste)
A platform state S from the prep job is "yes" (attempted), "off" (not asked for this run) or "no: <reason>" (skipped).
"""
import argparse, glob, json, os, re, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import telegram_send as tg   # noqa: E402

NAMES = {'youtube': 'YouTube', 'tiktok': 'TikTok', 'instagram': 'Instagram'}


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
    out, failed, done = [f'📤 Laporan upload: {a.video}', ''], [], 0
    for p, name in NAMES.items():
        s = state[p] or ''
        if s == 'off': continue
        if s != 'yes':
            out.append(f'⏭️ {name}: dilewati, {s[3:].strip() or "tidak diminta"}'); continue
        r = res.get(p)
        if r and r.get('ok'):
            done += 1; out.append(f'✅ {name}: {r["link"]}' + (f' ({r["note"].strip("()")})' if r.get('note') else ''))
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

    if not os.environ.get('TELEGRAM_BOT_TOKEN', '').strip():
        print('TELEGRAM_BOT_TOKEN is not set: report not sent to Telegram'); return
    chat = chat_id(a.chat_file)
    if a.video_file and os.path.exists(a.video_file) and os.path.getsize(a.video_file) <= tg.LIMIT:
        title = ((post.get('youtube') or {}).get('title') or a.video)[:1024]
        tg.call('sendVideo', {'chat_id': chat, 'supports_streaming': 'true', 'caption': title, **tg.probe(a.video_file)},
                {'video': a.video_file}, timeout=600)
    tg.call('sendMessage', {'chat_id': chat, 'text': report[:4000], 'disable_web_page_preview': True})
    # Pinning a comment has no API on these platforms: send each pin text as its own message, easy to copy.
    pins = {k: v for k, v in (post.get('pins') or {}).items() if v and state.get(k) == 'yes' and k not in failed}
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
for k in ('youtube', 'tiktok', 'instagram', 'job-results', 'video-file'): x.add_argument('--' + k, default='')
a = p.parse_args()
cmd_result(a) if a.cmd == 'result' else cmd_send(a)
