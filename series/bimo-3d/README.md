# Serial Bimo (3D, tanpa narator)
Part 1: "Kurir Terakhir Sebelum Malam Tahun Baru" (16:9, 3:37, 24 fps, Blender Cycles di CPU). Salin folder ini ke `work/<nama>/`.
Aturan owner untuk serial ini: suara karakter sendiri, tanpa narator dan tanpa outro promo.
- `story.py` satu timeline untuk gambar dan suara: shot, suara Bimo, dialog, kartu jam.
- `film/rig.py` akting: roda mengikuti profil anak tangga, tangan IK, pegas (antena, syal, paket), mata/mulut LED ikut suara. `film/shots2.py` adegan.
- Suara: `tts1.py` (Nenek Sari = Gemini `Gacrux`), `cutn.py`, `voice.py` (cuitan Bimo + kucing, sintetis), `film/dump.py` lalu `sound.py` (stems dialog / SFX / BGM + mix).
- Cek: `film/go.py sheet k n detik lebar` + `film/pages.py`, `film/pop.py` (lompatan antar-frame, celah roda-tangga).
- Render: `film/go.py anim <shot,...> 1280 2`, lalu `subs.py` dan `sh build.sh out.mp4`. Butuh `fonts/` (Baloo 2, Bungee).
