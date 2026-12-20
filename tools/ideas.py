#!/usr/bin/env python3
"""Keep the owner's video-idea box (ideas.json on the "ideas" branch), written from the monitoring app. Stdlib only.

  IDEA_TEXT="..." python3 tools/ideas.py ideas.json add
  python3 tools/ideas.py ideas.json done|undo|delete ID

ideas.json is a list of {"id", "text", "at", "done"}, newest last. Claude reads it when the owner asks for a video.
"""
import json, os, sys, time
from datetime import datetime, timezone

MAX_TEXT, MAX_IDEAS = 500, 300


def main():
    path, action = sys.argv[1], sys.argv[2]
    try: ideas = json.load(open(path))
    except Exception: ideas = []
    if not isinstance(ideas, list): ideas = []
    if action == 'add':
        text = ' '.join(os.environ.get('IDEA_TEXT', '').split())[:MAX_TEXT]
        if not text: sys.exit('ide kosong')
        if any(i.get('text') == text and not i.get('done') for i in ideas):
            print('ide yang sama sudah ada'); return
        ideas.append({'id': str(int(time.time() * 1000)), 'text': text,
                      'at': datetime.now(timezone.utc).isoformat(timespec='seconds'), 'done': False})
        ideas = ideas[-MAX_IDEAS:]
        print('ditambah:', text)
    else:
        iid = sys.argv[3] if len(sys.argv) > 3 else ''
        hit = [i for i in ideas if i.get('id') == iid]
        if not hit: sys.exit(f'ide {iid} tidak ada')
        if action == 'delete': ideas = [i for i in ideas if i.get('id') != iid]
        elif action in ('done', 'undo'): hit[0]['done'] = action == 'done'
        else: sys.exit('aksi tidak dikenal: ' + action)
        print(action, iid)
    with open(path, 'w') as f:
        json.dump(ideas, f, ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
