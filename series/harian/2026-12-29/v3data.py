import json
d=json.load(open('bandara/timeline.json')); P=[dict(a=c['s'],b=c['e'],s=c['t'],l=l['i']) for l in d['lines'] for c in l['chunks']]
open('bandara/film/data3.js','w').write(f"export const DUR={d['dur']},P="+json.dumps(P,ensure_ascii=False)+",L="+json.dumps([[l['s'],l['e']] for l in d['lines']])+";")
