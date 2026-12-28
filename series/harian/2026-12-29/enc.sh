one(){ sh fin.sh $1 $2 > $1/fin.log 2>&1; }
tunggu(){ while ! grep -q "^$1 done" renders.log; do sleep 1; done; }
run(){ for p in $@; do tunggu ${p%%:*}; one ${p%%:*} ${p##*:}; done; }
run gigi:gigi-paling-banyak sutra:benang-sutra-1-km hitam:jatuh-ke-lubang-hitam kursi:kursi-jadi-lemari prima:2027-tahun-prima &
run kembang:foto-kembang-api akting:hewan-pura-pura-mati miring:motor-miring-nggak-jatuh tindih:ketindihan-mitos-fakta &
wait
while ! grep -q "^done" bandara/render.log; do sleep 1; done
one bandara bandara-di-tengah-laut; echo ENC SELESAI > enc.done
