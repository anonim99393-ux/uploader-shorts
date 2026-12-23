# Bangun 3D: "Gimana X dibangun?" versi 3D cerah (Three.js, tokoh berang-berang tukang)

Episode 1: Kamar tidur di dasar laut (Des 2026). Alur per episode:
hasil jadi + cara polos → gagal konyol → solusi + "Ini namanya ..." → masalah baru (4–5 putaran) →
semua beres → "ternyata dari hari pertama ..." → solusi terakhir → "beneran ada, di ..." → pertanyaan berani/nggak → CTA.

1. Salin folder ini ke `work/<slug>/` (buat `vo/ film/fonts/ out/`), tulis `vo/lines.txt`.
2. `python3 ../../tools/gemini_tts_batch.py vo/lines.txt vo/out --voice Fenrir --model gemini-3.1-flash-tts-preview --chunk 9`
3. Isi tabel `P` di `cut.py` (potongan per frasa dari silencedetect 0,09 dtk) → `python3 cut.py` menulis `timeline.json` + `film/data.js`.
4. Font: `npm pack @fontsource/baloo-2`, ambil woff2 latin 700/800 ke `film/fonts/`.
5. `film/world.js` = laut, ikan, hiu, pari; `props.js` = bangunan + berang-berang (`beaver().pose({...})`); `main.js` = keadaan per waktu, kamera (`SH`), akting (`act`), teks 2D.
6. Cek: `sh sheet.sh nama 0 3.5 8.2 ...` (path di dalamnya disesuaikan). Render: Lemo-Opuscar `video.mjs --fps 24 --workers 4 --size 1080x1920` (±17 menit untuk 114 dtk).
7. `python3 mix.py` → `out/mix.wav`, lalu gabung dengan ffmpeg.

## Episode 2: Rumah di Bulan (`bulan/`)
Mulai episode baru dari folder ini, bukan dari episode 1: kodenya sudah dipecah jadi modul.
- `film/kit.js` = geometri, kaca, `beaver(scene, warna)` (warna `body/limb/belly/foot` = versi baju astronot). `film/hud.js` = judul, subtitle, chip, garis ukur, ikon.
- Yang ditulis ulang per episode: dunia (`moon.js`), bangunan (`house.js`), dan `main.js` (kamera `SH`, akting `act`, partikel).
- `sh motion.sh` = cek gerakan murah (3 fps, ±45 detik) **sebelum** render penuh.
- `mix.py`: bagian efek + musik ditulis ulang per episode, bagian suara di bawah tetap.
