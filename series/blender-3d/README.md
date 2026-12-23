# Film 3D dengan Blender Cycles (CPU, gratis)
Dipakai untuk "Kurir Terakhir Sebelum Malam Tahun Baru" (16:9, 3:36). Salin folder ini ke `work/<nama>/` dan jalankan dari sana.
Butuh `pip install bpy scipy pillow`, font Baloo 2 + Bungee di `fonts/`, dan potongan suara di `v/` (`cut.py`).
1. `film/core.py` alat bantu, `cast.py` tokoh, `sets.py` lokasi, `shots.py` adegan (nama, mulai, selesai, pose per waktu).
2. Cek cepat: `python3 film/ani.py 0|1|2` (tiga proses, 1 frame per detik) lalu `python3 film/anis.py`.
3. Render: `python3 film/render.py anim 01a,01b,... 1280 2` (12 fps, bisa dilanjut kalau terputus).
4. `python3 interp.py <shot,...>` ke 24 fps, `python3 mix.py`, `python3 subs.py`, `python3 icons.py`, `sh build.sh out.mp4` (4 potongan paralel; `mix_n.wav` = `mix.wav` setelah loudnorm −14 LUFS).
5. `python3 film/ghost.py` mencari frame interpolasi yang berbayang (`film/bad_*.txt`); render aslinya: `EXTRA=daftar.txt python3 film/render.py anim ...`, lalu salin ke `seq/`.
