cd /home/user/uploader-shorts
for p in $@; do k=${p%%:*}; n=${p##*:}; echo "== $n"; sh tools/post_all.sh output/$n.mp4 work/2026-12-28/$k/post.json 2>&1 | tail -n 4; done
