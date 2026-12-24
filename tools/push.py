#!/usr/bin/env python3
"""Notifications on the owner's phone from the Pantau GP app (Web Push), in place of Telegram messages.

  python3 tools/push.py setup                       -> makes the VAPID key pair once; writes vapid.json (public key)
  SUB='{"endpoint":...}' python3 tools/push.py subscribe     -> adds the phone, then sends a test notification
  SUB='https://endpoint...' python3 tools/push.py unsubscribe
  python3 tools/push.py notify --title T (--body B | --body-file F) [--url app.html#upload] [--tag T]
                                                    -> exit 0 if at least one phone got it, else 3 (then use Telegram)
From other scripts: import push; push.notify(title, body, url, tag) -> True/False.

Storage: the GitHub release "push" holds vapid.enc (private key) and subs.enc (the phones), both encrypted with
PUSH_PASS (the workflows pass secrets.PUSH_PASS, else the Telegram bot token). The public key goes to the "push"
branch as vapid.json, where the app reads it. Needs GH_TOKEN (gh CLI) and pywebpush (installed on first use).
"""
import argparse, base64, json, os, subprocess, sys, tempfile

REL = 'push'
CLAIM_SUB = 'https://anonim99393-ux.github.io'   # VAPID contact: the app's own site (host only; no email sent anywhere)
REPO = os.environ.get('GITHUB_REPOSITORY', 'anonim99393-ux/uploader-shorts')


def _pass():
    return os.environ.get('PUSH_PASS', '').strip() or os.environ.get('TELEGRAM_BOT_TOKEN', '').strip()


def _gh(*args, check=True):
    return subprocess.run(['gh', *args, '-R', REPO], capture_output=True, text=True, check=check)


def _crypt(data, decrypt):
    args = ['openssl', 'enc', '-aes-256-cbc', '-pbkdf2', '-iter', '200000', '-pass', 'env:PUSH_PASS_X']
    args += ['-d'] if decrypt else ['-salt']
    r = subprocess.run(args, input=data, capture_output=True, env={**os.environ, 'PUSH_PASS_X': _pass()})
    if r.returncode: raise RuntimeError('openssl: ' + r.stderr.decode(errors='replace')[:200])
    return r.stdout


def _download(tmp):
    """{name: decrypted bytes} for vapid.enc / subs.enc that exist in the release."""
    out = {}
    for name in ('vapid.enc', 'subs.enc'):
        if _gh('release', 'download', REL, '-p', name, '-D', tmp, '--clobber', check=False).returncode == 0:
            out[name] = _crypt(open(os.path.join(tmp, name), 'rb').read(), True)
    return out


def _upload(tmp, name, data):
    if _gh('release', 'view', REL, check=False).returncode:
        _gh('release', 'create', REL, '--prerelease', '--title', 'App notifications',
            '--notes', 'Encrypted Web Push keys and subscribed phones for the Pantau GP app. Managed by push-subscribe.yml.')
    path = os.path.join(tmp, name)
    open(path, 'wb').write(_crypt(data, False))
    _gh('release', 'upload', REL, path, '--clobber')


def _webpush():
    try:
        import pywebpush
    except ImportError:
        subprocess.run([sys.executable, '-m', 'pip', 'install', '-q', 'pywebpush'], check=True,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        # pip puts it in the user's folder; when that folder is new, this running Python does not look there yet
        import importlib, site
        site.addsitedir(site.getusersitepackages()); importlib.invalidate_caches()
        import pywebpush
    return pywebpush


def _send(tmp, files, payload):
    """Send to every phone; drop the ones the push service says are gone. Returns how many got it."""
    wp = _webpush()
    key = os.path.join(tmp, 'vapid.pem'); open(key, 'wb').write(files['vapid.enc'])
    subs = json.loads(files.get('subs.enc') or b'[]')
    ok, keep = 0, []
    for s in subs:
        try:
            wp.webpush(subscription_info=s, data=json.dumps(payload), vapid_private_key=key,
                       vapid_claims={'sub': CLAIM_SUB}, ttl=24 * 3600, timeout=20)
            ok += 1; keep.append(s)
        except wp.WebPushException as e:
            st = getattr(e.response, 'status_code', None)
            print(f'push failed ({st}): {str(e)[:160]}')
            if st not in (404, 410): keep.append(s)   # 404/410: the phone unsubscribed or the app was removed
        except Exception as e:   # a network hiccup: keep the phone
            print(f'push failed: {type(e).__name__}: {str(e)[:160]}'); keep.append(s)
    os.remove(key)
    if len(keep) != len(subs):
        _upload(tmp, 'subs.enc', json.dumps(keep).encode())
    return ok


def notify(title, body, url='app.html', tag=None):
    """True when at least one phone got the notification. Never raises: on any problem the caller uses Telegram."""
    if not _pass(): return False
    try:
        with tempfile.TemporaryDirectory() as tmp:
            files = _download(tmp)
            if 'vapid.enc' not in files or not json.loads(files.get('subs.enc') or b'[]'):
                return False
            body = body.strip()
            if len(body) > 1500: body = body[:1499] + '…'   # Web Push payloads are limited to ~4 KB
            n = _send(tmp, files, {'title': title[:120], 'body': body, 'url': url, 'tag': tag})
            print(f'app notification: {n} phone(s)')
            return n > 0
    except Exception as e:
        print(f'app notification not sent: {type(e).__name__}: {str(e)[:200]}')
        return False


def setup(tmp):
    files = _download(tmp)
    if 'vapid.enc' in files:
        pem = files['vapid.enc']
    else:
        _webpush()
        from cryptography.hazmat.primitives import serialization
        from cryptography.hazmat.primitives.asymmetric import ec
        k = ec.generate_private_key(ec.SECP256R1())
        pem = k.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption())
        _upload(tmp, 'vapid.enc', pem)
        _upload(tmp, 'subs.enc', b'[]')   # a new key makes old subscriptions useless
        print('new VAPID key made')
    from cryptography.hazmat.primitives import serialization
    pub = serialization.load_pem_private_key(pem, None).public_key().public_bytes(
        serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
    pub = base64.urlsafe_b64encode(pub).rstrip(b'=').decode()
    json.dump({'publicKey': pub}, open('vapid.json', 'w'))
    print('public key:', pub)
    return files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['setup', 'subscribe', 'unsubscribe', 'notify', 'test'])
    ap.add_argument('--title', default='Pantau GP'); ap.add_argument('--body', default='')
    ap.add_argument('--body-file'); ap.add_argument('--url', default='app.html'); ap.add_argument('--tag')
    a = ap.parse_args()
    if not _pass(): sys.exit('PUSH_PASS / TELEGRAM_BOT_TOKEN is not set')
    if a.cmd == 'notify':
        body = open(a.body_file).read() if a.body_file else a.body
        sys.exit(0 if notify(a.title, body, a.url, a.tag) else 3)
    with tempfile.TemporaryDirectory() as tmp:
        files = setup(tmp)
        files = _download(tmp)
        subs = json.loads(files.get('subs.enc') or b'[]')
        raw = os.environ.get('SUB', '').strip()
        if a.cmd == 'subscribe':
            s = json.loads(raw)
            if not (isinstance(s, dict) and str(s.get('endpoint', '')).startswith('https://') and s.get('keys', {}).get('auth')):
                sys.exit('not a push subscription')
            s = {'endpoint': s['endpoint'], 'keys': {'p256dh': s['keys']['p256dh'], 'auth': s['keys']['auth']}}
            subs = [x for x in subs if x.get('endpoint') != s['endpoint']] + [s]
            _upload(tmp, 'subs.enc', json.dumps(subs[-10:]).encode())
            files['subs.enc'] = json.dumps([s]).encode()   # the test goes to the new phone only
            n = _send(tmp, files, {'title': '✅ Notifikasi Pantau GP nyala', 'body': 'Laporan upload, komentar, dan angka naik sekarang masuk ke sini, bukan Telegram.',
                                   'url': 'app.html', 'tag': 'push-test'})
            print(f'{len(subs[-10:])} phone(s) subscribed; test sent: {n}')
        elif a.cmd == 'unsubscribe':
            subs = [x for x in subs if x.get('endpoint') != raw]
            _upload(tmp, 'subs.enc', json.dumps(subs).encode())
            print(f'{len(subs)} phone(s) left')
        elif a.cmd == 'test':
            print('sent to', _send(tmp, files, {'title': '🔔 Tes notifikasi', 'body': 'Kalau ini muncul, notifikasi aman.', 'url': 'app.html', 'tag': 'push-test'}))


if __name__ == '__main__':
    main()
