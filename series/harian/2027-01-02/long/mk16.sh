# sh mkhtml.sh slug Font1 Font2...  (families = file names in fonts/)
k=$1; shift; mkdir -p $k/film; cp common/lib16.js $k/film/lib.js; F=""; L=""
for f in "$@"; do p=$(ls fonts/$f*.ttf | head -1); cp $p $k/film/; F="$F@font-face{font-family:$f;src:url($(basename $p));font-weight:100 900}"; L="$L document.fonts.load('80px $f'),"; done
echo "<!doctype html><html><head><meta charset=utf-8><style>$F html,body{margin:0;background:#000;overflow:hidden}</style></head><body><script src=data.js></script><script src=lib.js></script><script src=film.js></script><script>Promise.all([$L]).then(()=>{render(0);window.READY=true})</script></body></html>" > $k/film/index.html
