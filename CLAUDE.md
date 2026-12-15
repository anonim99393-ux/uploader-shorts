# CLAUDE.md — aturan tetap channel Gabut Produktif

Repo ini dipakai buat bikin dan mengirim YouTube Shorts / TikTok channel **Gabut Produktif**
(YouTube @gabutproduktifofficial + TikTok). Baca ini di awal tiap sesi.

## A. Ngobrol sama owner
- Balas pakai bahasa Indonesia santai (gua/lu/bro), singkat dan jelas.
- Bikin video: pakai skill `shorts-animator` (`.claude/skills/shorts-animator/`), baca
  `references/lessons.md` dulu, dan jalan sampai MP4 jadi — jangan cuma kasih tutorial.
- Belajar dari kesalahan: tiap selesai video, tambahkan pelajaran baru ke `references/lessons.md`.

## B. Produksi video
- ElevenLabs **hanya** untuk TTS dan STT. Tidak boleh image/video/musik/SFX ElevenLabs (mahal).
  Cek `account_get_usage` sebelum dan sesudah, laporkan selisih credit.
- Suara: Raka = Pratama `q8qwd1jY2jS3AWOBeq25`; Raka 2027 = Arya `FL4swkpmqEDckTPKFxHV`;
  model `eleven_v4`, `generations_count` 1, angka ditulis seperti diucapkan.
- Animasi dibuat dengan kode pakai Lemo-Opuscar. Claude yang pilih gaya, dan gaya harus
  **beda-beda** antar video (cek lessons.md gaya apa yang sudah dipakai). Hindari gaya ✦.
- Tokoh pakai baju dan **berwarna**: Raka = hoodie oranye; Raka 2027 = hoodie teal + ikat kepala merah.
  Jangan meniru tokoh/judul karya orang lain; tidak ada kredit LemoLab di film.
- Hook muncul di detik pertama; tiap video **ditutup CTA ke "Gabut Produktif"** yang nyambung ke topik,
  **lalu ajakan "Jangan lupa like, komen, share, dan subscribe!"** (suara + teks di layar, ikon 👍💬↗🔔).
  Kalimat penutup boleh divariasikan sedikit, tapi keempatnya (like, komen, share, subscribe) wajib ada.
- Vertikal 1080x1920, subtitle besar di atas zona UI bawah (y < ~1440), −14 LUFS.
- Musik & SFX dibuat di kode (gratis). Fakta dicek dulu dan sumber ditulis di deskripsi.
- Cek wajib: `verify_short.py` lolos semua + lihat frame-nya sendiri sebelum bilang selesai.

## C. Pengiriman (setelah tiap video)
1. Kirim ke Telegram: `sh tools/telegram_queue.sh output/<nama>.mp4 caption.txt text.txt` (file < 50 MB).
   Di text.txt tiap item dipisah baris `===` → tiap item jadi **pesan Telegram sendiri** tanpa label di dalamnya
   (pesan pertama = daftar urutan; lalu judul YT, deskripsi YT, tags YT, caption TikTok, pin YT, pin TikTok),
   supaya owner bisa langsung salin satu-satu ke kotak teksnya.
2. Kirim ke TikTok: `sh tools/tiktok_queue.sh output/<nama>.mp4 tiktok_caption.txt` → langsung diposting
   dengan caption itu (workflow `tiktok-post.yml`, label konten AI menyala). Privasi ikut variabel repo
   `TIKTOK_PRIVACY`: `SELF_ONLY` sampai app lolos audit TikTok, lalu owner ganti ke `PUBLIC_TO_EVERYONE`.
   Lewati langkah ini kalau akun TikTok belum disambungkan (workflow `tiktok-connect.yml`).
3. Kirim file ke owner lewat SendUserFile.
4. Kasih paket metadata, **tiap item di code block sendiri**: judul YouTube, deskripsi (#shorts di depan),
   tags, caption TikTok, pin comment YouTube, pin comment TikTok, catatan label AI, credit terpakai.
5. Tambah lessons, commit, push.
(Video panjang boleh cuma SendUserFile kalau owner minta.)

## D. Git & keamanan
- Email dan data pribadi owner tidak boleh dikirim ke layanan luar.
- Jangan pernah minta owner menempel token/API key di chat. Token Telegram & chat id cuma di
  GitHub secrets; key lain lewat secret environment (form aman).
- `output/` dan `work/` tidak di-commit (media besar).
- Kerja di branch `claude/...` sesi; PR hanya kalau diminta. Jangan tulis ID model di commit/artefak.

## E. Skill animasi tambahan
- `vendor/claude-animation-skills` (artemnovitckii) di-link ke `.claude/skills/` (ps2, sims, roblox, minecraft, vox,
  kurzgesagt, low-poly, anthropic, dan-koe, stick-figure, zach-3d-films, map-route, breakdown, graph, minimalistic-graphics).
  Di container baru jalankan dulu `bash tools/setup_animation_skills.sh`. Output skill ini tanpa suara —
  narasi/musik/SFX tetap lewat alur shorts-animator.
- **Wajib dipakai bergiliran** bareng Lemo-Opuscar biar channel nggak itu-itu doang. Gaya game/merek (PS2, Sims,
  Roblox, Minecraft, Kurzgesagt, Vox, Zack D.) **boleh dipakai sebagai gaya visual** asal: tokohnya tetap Raka/Raka 2027
  (hoodie berwarna), tanpa logo, nama game, karakter, HUD bertuliskan judul asli, atau teks seperti "MISSION PASSED"/
  "Sims" — ganti dengan teks sendiri (mis. "MISI BERES!").
- **Campur gaya dalam satu video**: tiap video pakai 2–3 gaya yang nyambung ke isi (mis. hook gaya game PS2 → penjelasan
  gaya kertas kolase → angka pakai graph → CTA). Transisi antar gaya dibuat jelas (whip/glitch/sobek kertas).
- Catat kombinasi gaya tiap video di `references/lessons.md`; video berikutnya jangan pakai kombinasi yang sama
  dan gaya pembuka harus beda dari video sebelumnya.
