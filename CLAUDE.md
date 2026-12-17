# CLAUDE.md — aturan tetap channel Gabut Produktif

Repo ini dipakai buat bikin dan mengirim YouTube Shorts / TikTok channel **Gabut Produktif**
(YouTube @gabutproduktifofficial + TikTok). Baca ini di awal tiap sesi.

## A. Ngobrol sama owner
- Balas pakai bahasa Indonesia santai (gua/lu/bro), singkat dan jelas.
- Bikin video: pakai skill `shorts-animator` (`.claude/skills/shorts-animator/`), baca
  `references/lessons.md` dulu, dan jalan sampai MP4 jadi — jangan cuma kasih tutorial.
- Belajar dari kesalahan: tiap selesai video, tambahkan pelajaran baru ke `references/lessons.md`.

## B. Produksi video
- TTS dan STT pakai **Gemini** (host `generativelanguage.googleapis.com`, sudah tersambung lewat proxy), **bukan ElevenLabs lagi**
  (owner minta 17 Des 2026, langganan ElevenLabs mau dibatalkan). TTS: `gemini-2.5-flash-preview-tts`; STT: `gemini-3.5-flash-lite`.
  Jalankan per kalimat satu-satu (paralel kena 429). Tidak ada image/video/musik/SFX AI berbayar.
- Suara: Raka = Gemini "Puck" (disetujui owner). Raka 2027 = pilih suara Gemini lain yang lebih berat/santai, sebut di laporan.
  Satu file per kalimat, angka ditulis seperti diucapkan.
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
