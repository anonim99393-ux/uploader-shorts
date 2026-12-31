# Produksi harian (jumlah ikut `target.v` + `target_long.v` di `state.json`, lihat CLAUDE.md)

Satu folder kerja (`work/<tanggal>/`), satu subfolder per video. Urutannya:

1. `scripts.py` = naskah semua video (`S[slug] = {voices, style, lines: [[tokoh, ucapan, subtitle?]]}`; angka ditulis seperti diucapkan, subtitle boleh pakai angka).
2. `python3 tts.py` = 1 request Gemini per video (lebih dari 2 tokoh: pakai `groups`, 1 request per pasangan). Ganti model otomatis kalau kuota harian habis.
3. `python3 cut.py -n` = potong per kalimat dari jeda (0 request). `python3 chk.py` = STT 1 request per video. Batas salah? isi `ov.json` (`{"slug/0": {"nomor batas": detik}}`).
4. `python3 build.py` = `timeline.json`, `film/data.js`, `vo.npy` (jeda antar baris di `gap.json`, isi 0,7–1,1 dtk di baris yang teks puncaknya nempel di kata terakhir).
5. Font: unduh `.ttf` Google Fonts ke `fonts/`, lalu `sh mkhtml.sh slug NamaFont`.
6. `slug/film/film.js` = gambarnya (`draw(t)`), pakai `common/lib.js` (`at(baris, 'kata')` = detik kata diucapkan, `lip`, `subs`, `CTA`). Contoh gaya ada di `2026-12-24/`, `2026-12-25/` dan `2026-12-26/`. Lalu `python3 cekat.py slug` = kata di `at()` yang nggak ketemu di subtitle.
7. `sh st.sh slug 0 3.5 ...` = cek gambar (±10 detik), 3D pakai `st3.sh`. Render: `sh queue.sh &` lalu `echo slug >> q.txt` tiap film jadi (`END` di akhir), jadi render jalan sambil film berikutnya dibikin. `sh chain.sh` = encode + cek tiap yang selesai.
8. `cues.py` = musik + efek per video, `sh fin.sh slug nama-file` = mix −14 LUFS, encode, verify, lembar 1 fps.
9. `python3 posts.py` = `post.json` + jam upload, lalu `post_all.sh`. Tema tanggal/momen: tambah `"best_before": "YYYY-MM-DD"`. Video panjang: cuma kunci `youtube`, tanpa `#shorts`.

`common/` dan skrip di sini umum; `2026-12-24/` cuma contoh isi. Bikin gaya baru tiap video, jangan ulang yang sudah ada.

3D (`series/bangun-3d/venus/film`): salin foldernya ke `venus/film/`, taruh `fonts/Baloo2.ttf`, `python3 v3data.py` (bikin `data3.js`), render 24 fps tanpa `common/lib.js`.
