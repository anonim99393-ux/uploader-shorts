one(){ sh fin.sh $1 $2 > $1/fin.log 2>&1; }
run(){ for p in $@; do one ${p%%:*} ${p##*:}; done; }
run jantung:jantung-paling-ngebut bbm:kenapa-bbm-naik-turun kucing:3-kekuatan-super-kucing motor:kenapa-motor-listrik-bangkrut &
run petir:petir-tempat-sama ban:ban-aslinya-putih es:semua-es-mencair-monas kaus:kaus-kaki-hilang-sebelah kalender:jangan-buang-kalender-2021 &
wait
while ! grep -q "^done" banjir/render.log; do sleep 1; done
one banjir rumah-ngambang-pas-banjir; echo ENC SELESAI > enc.done
