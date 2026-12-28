import sys,json; sys.path.insert(0,'/home/user/uploader-shorts/tools'); import gp_db
for r in sorted(gp_db.api('GET','/queue'),key=lambda r:str((json.loads(r['post']) if isinstance(r['post'],str) else r['post']).get('post_at'))):
    p=r['post']; p=json.loads(p) if isinstance(p,str) else p; print(p.get('post_at'),r['video'],'|',p.get('format'),'|',(p.get('youtube') or {}).get('title'),p.get('failed') or '',p.get('tiktok_wait') or '')
