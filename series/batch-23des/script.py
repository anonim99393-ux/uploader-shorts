import json
S={
'kucing':[["dok",t] for t in [
"Jam tiga pagi. Sang predator... mulai kesurupan!",
"Inilah kucing oren. Habitat aslinya: di atas laptop yang lagi dipakai kerja.",
"Dia berlari sekencang mungkin. Dikejar siapa? Nggak ada.",
"Ilmuwan punya nama resminya: frenetic random activity period. Bahasa gaulnya, zoomies.",
"Kenapa jamnya nyebelin banget? Karena kucing paling aktif di sekitar subuh dan magrib.",
"Siangnya ngapain? Tidur. Dua belas sampai enam belas jam sehari!",
"Pemicu pastinya masih misteri. Tapi ini normal, dan biasanya cuma beberapa menit.",
"Mau malam lu tenang? Coba ajak dia main dulu, sebelum lu tidur.",
"Lima menit kemudian, sang predator tertidur. Di atas muka lu.",
"Kucing lu paling rusuh jam berapa? Tulis di komentar. Dokumenter liar berikutnya, cuma di Gabut Produktif.",
"Jangan lupa like, komen, share, dan subscribe!"]],
'adu':[
["kom","Gajah kalah kuat sama pemakan kotoran! Nggak percaya? Kita adu sekarang!"],
["kom","Di pojok merah, gajah Afrika! Beratnya sekitar enam ton!"],
["kom","Di pojok hijau, semut pemotong daun! Angkat beban berkali-kali lipat berat badannya!"],
["kom","Dan penantang terakhir, kumbang kotoran bertanduk! Badannya lebih kecil dari kuku lu!"],
["ana","Aturannya gampang. Beban yang ditarik, dibagi berat badan sendiri. Siapa paling kuat? Tebak dulu!"],
["kom","Dan pemenangnya adalah... kumbang kotoran!"],
["ana","Kumbang ini pernah diukur narik beban seribu seratus empat puluh satu kali berat badannya."],
["ana","Itu kayak orang narik enam bus tingkat, penuh penumpang!"],
["kom","Kalau gajah mau nyamain, dia harus narik hampir tujuh ribu ton!"],
["ana","Rahasianya? Jantan bertanduk suka berantem di mulut terowongan, demi ngejagain betina."],
["kom","Lu tadi dukung siapa? Jawab di komentar! Adu hewan berikutnya, cuma di Gabut Produktif!"],
["kom","Jangan lupa like, komen, share, dan subscribe!"]],
'seblak':[
["lidah","Woi! Siapa yang pesen seblak level sepuluh?!"],
["otak","Darurat! Mulut kita kebakaran!"],
["lidah","Kebakaran apaan? Kuahnya aja udah dingin!"],
["otak","Sensor panas gua bunyi. Biasanya dia nyala di atas empat puluh tiga derajat."],
["otak","Oh, ternyata pelakunya kapsaisin. Zat di cabai ini bikin sensor panas ketipu."],
["hidung","Gua nggak ikut makan, kok malah gua yang bocor?"],
["lambung","Kirimannya udah nyampe sini. Gua mau resign."],
["lidah","Air! Cepetan minum air!"],
["otak","Percuma. Kapsaisin hampir nggak larut di air."],
["susu","Tenang, semuanya. Gua susu. Protein kasein gua bantu ngeredain pedasnya."],
["lidah","Akhirnya adem. Gua kapok! Besok kita makan bubur aja."],
["tangan","Telat, gua udah pesen lagi. Level lima belas."],
["otak","Lu kuat level berapa? Tulis di komentar. Drama organ berikutnya, cuma di Gabut Produktif."],
["lidah","Jangan lupa like, komen, share, dan subscribe!"]]}
json.dump(S,open('script.json','w'),ensure_ascii=False,indent=0)
for v in S: print(v,sum(len(t) for _,t in S[v]))
