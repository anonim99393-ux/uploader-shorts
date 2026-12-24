import re,json,sys
for k in sys.argv[1:]:
    s=open(f'{k}/film/film.js').read(); L=json.load(open(f'{k}/timeline.json'))['lines']
    for i,w in set(re.findall(r"\bat\((\d+),\s*'((?:[^'\\]|\\.)*)'\)",s)):
        if not any(w.lower() in c['t'].lower() for c in L[int(i)]['chunks']): print('TIDAK ADA',k,i,repr(w),[c['t'] for c in L[int(i)]['chunks']])
