#!/usr/bin/env python3
"""Send one finished video to the owner's own Telegram chat through their bot.

With Telegram's "Save to Gallery" setting on, the video lands in the phone gallery by itself.

  TELEGRAM_BOT_TOKEN=... python3 tools/telegram_send.py video.mp4 --chat-file chat.txt
  Optional env: CAPTION (under the video, max 1024 chars), TEXT (follow-up messages, e.g. titles and tags;
  a line of '===' splits it into separate messages, one per item).

The chat is found once from the bot's updates (the owner sends /start to the bot), then kept in --chat-file;
a newly found chat also writes <chat-file>.new so the workflow knows to save it. TELEGRAM_CHAT_ID, if set, wins.
Standard library only.
"""
import argparse, json, mimetypes, os, re, shutil, subprocess, sys, urllib.error, urllib.request, uuid

API = os.environ.get('TELEGRAM_API', 'https://api.telegram.org')
LIMIT = 50 * 1024 * 1024   # Bot API upload limit


def call(method, fields=None, files=None, timeout=300):
    raw = os.environ.get('TELEGRAM_BOT_TOKEN', '')
    if not raw.strip():
        sys.exit('TELEGRAM_BOT_TOKEN is empty: add it as a repository secret.')
    m = re.search(r'\d{6,}:[A-Za-z0-9_-]{30,}', raw)   # tolerate extra text pasted around the token
    if not m:
        sys.exit('TELEGRAM_BOT_TOKEN does not look like a bot token (digits, a colon, then about 35 letters). '
                 'Copy it again from @BotFather (/mybots > your bot > API Token) and paste it into the secret.')
    token = m.group(0)
    url = f'{API}/bot{token}/{method}'
    if files:
        b = uuid.uuid4().hex; body = bytearray()
        for k, v in (fields or {}).items():
            body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"\r\n\r\n{v}\r\n'.encode()
        for k, path in files.items():
            name = os.path.basename(path); ct = mimetypes.guess_type(name)[0] or 'application/octet-stream'
            body += f'--{b}\r\nContent-Disposition: form-data; name="{k}"; filename="{name}"\r\nContent-Type: {ct}\r\n\r\n'.encode()
            with open(path, 'rb') as fh: body += fh.read()
            body += b'\r\n'
        body += f'--{b}--\r\n'.encode()
        req = urllib.request.Request(url, data=bytes(body), headers={'Content-Type': f'multipart/form-data; boundary={b}'})
    else:
        req = urllib.request.Request(url, data=json.dumps(fields or {}).encode(), headers={'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r: out = json.load(r)
    except urllib.error.HTTPError as e:
        try: out = json.load(e)
        except Exception: out = {'ok': False, 'description': f'HTTP {e.code}'}
    if not out.get('ok'):
        if out.get('error_code') in (401, 404):
            sys.exit('Telegram does not know this bot token (mistyped, or replaced with /revoke). Copy it again from '
                     '@BotFather (/mybots > your bot > API Token) into the TELEGRAM_BOT_TOKEN secret.')
        sys.exit(f'Telegram {method} failed: {out.get("description", out)}')
    return out['result']


def find_chat():
    """The private chat that most recently wrote to the bot (the owner, right after /start)."""
    try:
        ups = call('getUpdates', {'allowed_updates': ['message']})
    except SystemExit as e:
        if 'onflict' in str(e):   # another program (e.g. a Claude Telegram channel) is polling this bot
            sys.exit('This bot is being read by another program, so its chat cannot be found here. '
                     'Use a separate bot for uploads, or add your chat id as the secret TELEGRAM_CHAT_ID.')
        raise
    for u in reversed(ups):
        m = u.get('message') or {}
        if (m.get('chat') or {}).get('type') == 'private':
            return str(m['chat']['id'])
    return None


def probe(path):
    if not shutil.which('ffprobe'): return {}
    try:
        r = subprocess.run(['ffprobe', '-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height:format=duration',
                            '-of', 'json', path], capture_output=True, text=True, check=True)
        d = json.loads(r.stdout); s = d['streams'][0]
        return {'width': s['width'], 'height': s['height'], 'duration': round(float(d['format']['duration']))}
    except Exception:
        return {}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('video'); ap.add_argument('--chat-file', required=True)
    a = ap.parse_args()
    if os.path.getsize(a.video) > LIMIT:
        sys.exit('The video is over 50 MB, the Telegram bot upload limit.')
    raw = os.environ.get('TELEGRAM_CHAT_ID', '')
    m = re.search(r'-?\d{5,}', raw)   # tolerate "Id: 123456789" pasted whole
    chat = m.group(0) if m else ''
    if raw.strip():
        print(f'TELEGRAM_CHAT_ID: {len(chat)} digits found' + (' (extra text ignored)' if chat != raw.strip() else ''), file=sys.stderr)
    if not chat and os.path.exists(a.chat_file): chat = open(a.chat_file).read().strip()
    if not chat:
        chat = find_chat()
        if not chat:
            me = call('getMe'); wh = call('getWebhookInfo')
            print(f'webhook: {wh.get("url") or "none"}, pending updates: {wh.get("pending_update_count")}', file=sys.stderr)
            sys.exit(f'No chat yet: this token belongs to @{me.get("username")} ({me.get("first_name")}). Open that bot in Telegram, '
                     'press Start (or send /start), then run this again.')
        with open(a.chat_file, 'w') as f: f.write(chat)
        open(a.chat_file + '.new', 'w').close()
        call('sendMessage', {'chat_id': chat, 'text': '✅ Terhubung! Mulai sekarang video yang sudah jadi dikirim ke sini.\n'
                             'Supaya otomatis masuk galeri: Telegram → Settings → Data and Storage → Save to Gallery / Save to Photos → '
                             'nyalakan Private Chats (ukuran video maks: 50 MB).'})
    cap = os.environ.get('CAPTION', '').strip()
    if len(cap) > 1024: cap = cap[:1021] + '...'
    fields = {'chat_id': chat, 'supports_streaming': 'true', **probe(a.video)}
    if cap: fields['caption'] = cap
    r = call('sendVideo', fields, {'video': a.video}, timeout=600)
    print(f'- sent `{os.path.basename(a.video)}` ({os.path.getsize(a.video) / 1e6:.1f} MB) as message {r["message_id"]}')
    # TEXT may hold several items split by a line of '===' (title, description, tags, captions...):
    # each item goes as its own message, so on the phone each one copies on its own into the right text box.
    items = [x.strip() for x in re.split(r'(?m)^\s*={3,}\s*$', os.environ.get('TEXT', '')) if x.strip()]
    for text in items:
        while text:
            part, text = text[:4000], text[4000:]
            call('sendMessage', {'chat_id': chat, 'text': part, 'disable_web_page_preview': True})
    if items: print(f'- sent the upload text as {len(items)} message(s)')


if __name__ == '__main__':
    main()
