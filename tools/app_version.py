#!/usr/bin/env python3
"""Gives app.html's scripts and the service worker's cache a version made from the files themselves, so the web, the
installed app and the APK all load the new app together. Run it after every change to app.html, app.js or app-head.js:
  python3 tools/app_version.py            write the versions        --check   only say whether they are right"""
import hashlib, os, re, sys
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
read = lambda p: open(p, encoding='utf-8').read()
h = lambda s: hashlib.sha256(s.encode()).hexdigest()[:10]
html = old = read('app.html')
for f in ('app-head.js', 'app.js'): html = re.sub(rf'src="{re.escape(f)}\?v=\w+"', f'src="{f}?v={h(read(f))}"', html)
sw = oldsw = read('monitor-sw.js'); 
for f in ('app-head.js', 'app.js'): sw = re.sub(rf"'{re.escape(f)}(\?v=\w+)?'", f"'{f}?v={h(read(f))}'", sw)
body = re.sub(r"'pantau-\w+'", '', sw)   # a change in the service worker itself also makes a new version
sw = re.sub(r"'pantau-\w+'", f"'pantau-{h(html + body)}'", sw)
if '--check' in sys.argv: sys.exit('versi app belum diperbarui: jalankan python3 tools/app_version.py' if (html, sw) != (old, oldsw) else print('versi app benar'))
open('app.html', 'w', encoding='utf-8').write(html); open('monitor-sw.js', 'w', encoding='utf-8').write(sw)
print(re.search(r"'pantau-\w+'", sw).group())
