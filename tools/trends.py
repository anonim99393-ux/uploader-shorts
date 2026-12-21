#!/usr/bin/env python3
"""Topics trending in Indonesia right now, for the app (Ide tab: 📈 Lagi rame). Stdlib only.

  python3 tools/trends.py --out trends.json [--old trends.json]

Reads Google Trends' public "trending now" feed for Indonesia (RSS), then asks Gemini, for each topic, whether it
fits the channel (light science / fun facts / everyday "how and why" for young Indonesians) and, if so, a format
from the channel's list and an angle for a Short. Topics that do not fit (politics, crime, disasters and grief,
religion / ethnicity fights, gossip about private people, gambling) are kept out of the suggestions.
Without GEMINI_API_KEY (or when Gemini is busy) the topics are listed without suggestions, and the suggestions of
the last run are kept for topics that are still trending.
Env: GEMINI_API_KEY, GEMINI_MODEL (as comment_reply.py), TRENDS_GEO (default ID).
"""
import argparse, json, os, re, sys, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from comment_reply import ask_gemini, Fail   # noqa: E402

GEO = os.environ.get('TRENDS_GEO', '').strip() or 'ID'
FEEDS = [f'https://trends.google.com/trending/rss?geo={GEO}',
         f'https://trends.google.com/trends/trendingsearches/daily/rss?geo={GEO}']
MAX_TOPICS = 20
FORMATS = ['Skit Raka', 'Mitos vs fakta', 'Tebak-tebakan', 'Dialog Raka vs Raka 2027', 'Eksperimen "kalau X…"',
           'Countdown "N hal…"', 'Gimana X dibangun?', 'Kenapa…? (penjelasan)', 'Proses pembuatan', 'Tips & trik']

PROMPT = """Kamu bantu channel YouTube Shorts/TikTok "Gabut Produktif": video animasi pendek (15-60 detik) berisi fakta
unik, sains ringan, "kenapa/gimana" sehari-hari, untuk anak muda Indonesia. Tokohnya Raka (hoodie oranye).

Ini topik yang lagi banyak dicari di Google Indonesia sekarang (nomor. topik | judul berita terkait):
{topics}

Untuk TIAP topik, tentukan apakah cocok dijadikan video edukasi/hiburan ringan channel ini.
TIDAK cocok: politik/pemilu/pejabat, kriminal, bencana/kecelakaan/kematian/duka, agama atau SARA yang memecah,
gosip/skandal orang, judi, konten dewasa, hal yang cuma skor pertandingan atau jadwal tanpa sisi "kenapa/gimana".
Kalau cocok, cari sudut ilmu/fakta di balik topik itu (bukan beritanya), pilih satu format dari daftar ini persis:
{formats}
lalu tulis "angle": ide video satu kalimat bahasa Indonesia santai (maks 140 karakter), dan "hook": kalimat pembuka
video maks 80 karakter. Jangan mengarang fakta spesifik (angka, nama) yang belum pasti.

Jawab JSON: {{"items": [{{"n": nomor, "fit": true/false, "why": "alasan singkat kalau tidak cocok",
"format": "...", "angle": "...", "hook": "..."}}]}}"""


def fetch():
    last = None
    for url in FEEDS:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0 (trends reader)'})
        try:
            with urllib.request.urlopen(req, timeout=30) as r:
                root = ET.fromstring(r.read())
        except Exception as e:   # the other feed address, then give up
            last = e; continue
        items = []
        for it in root.iter('item'):
            def tag(el, name):   # any namespace: <ht:approx_traffic> etc.
                return [c for c in el if c.tag.split('}')[-1] == name]
            title = (it.findtext('title') or '').strip()
            if not title: continue
            news = []
            for n in tag(it, 'news_item')[:3]:
                t = (next(iter(tag(n, 'news_item_title')), None))
                u = (next(iter(tag(n, 'news_item_url')), None))
                s = (next(iter(tag(n, 'news_item_source')), None))
                if t is not None and (t.text or '').strip():
                    news.append({'title': re.sub(r'<[^>]+>', '', t.text).strip()[:160],
                                 'url': (u.text or '').strip() if u is not None else '',
                                 'source': (s.text or '').strip() if s is not None else ''})
            tr = next(iter(tag(it, 'approx_traffic')), None)
            items.append({'q': title[:100], 'traffic': (tr.text or '').strip() if tr is not None else '', 'news': news})
        if items:
            return items[:MAX_TOPICS]
    raise Fail(f'Google Trends tidak terbaca: {last}')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', required=True); ap.add_argument('--old')
    a = ap.parse_args()
    old = {}
    try: old = json.load(open(a.old)) if a.old and os.path.getsize(a.old) else {}
    except (OSError, ValueError): pass
    items = fetch()
    note = ''
    known = {x['q'].lower(): x for x in old.get('items') or [] if x.get('fit') is not None}
    if os.environ.get('GEMINI_API_KEY', '').strip():
        lines = [f'{i}. {x["q"]} | ' + ' / '.join(n['title'] for n in x['news'][:2]) for i, x in enumerate(items, 1)]
        try:
            out = ask_gemini(PROMPT.format(topics='\n'.join(lines), formats='\n'.join('- ' + f for f in FORMATS)), temperature=0.5)
            for g in (out or {}).get('items') or []:
                n = g.get('n')
                if not isinstance(n, int) or not 0 < n <= len(items): continue
                x = items[n - 1]
                x['fit'] = bool(g.get('fit'))
                if x['fit']:
                    f = str(g.get('format') or '')
                    x['format'] = f if f in FORMATS else 'Kenapa…? (penjelasan)'
                    x['angle'] = ' '.join(str(g.get('angle') or '').split())[:160]
                    x['hook'] = ' '.join(str(g.get('hook') or '').split())[:100]
                else:
                    x['why'] = ' '.join(str(g.get('why') or '').split())[:180]
        except Fail as e:   # Busy included
            note = f'Saran Gemini belum ada ({e}).'
    else:
        note = 'Saran format butuh secret GEMINI_API_KEY.'
    for x in items:   # Gemini said nothing this time: keep last run's suggestion for the same topic
        if 'fit' not in x and x['q'].lower() in known:
            k = known[x['q'].lower()]
            x.update({key: k[key] for key in ('fit', 'format', 'angle', 'hook', 'why') if key in k})
    res = {'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'geo': GEO, 'items': items}
    if note: res['note'] = note
    json.dump(res, open(a.out, 'w'), ensure_ascii=False, indent=1)
    fit = [x for x in items if x.get('fit')]
    print(f'{len(items)} topik, {len(fit)} cocok buat channel' + (f' · {note}' if note else ''))
    for x in fit: print(f'  + {x["q"]} → {x.get("format")}: {x.get("angle")}')


if __name__ == '__main__':
    main()
