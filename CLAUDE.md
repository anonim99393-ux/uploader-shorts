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
- **Anti "konten massal" (biar aman review YPP):**
  - Maksimal 2–3 video/hari; jangan 2 video berturut-turut dengan format yang sama.
  - Gilir format: skit Raka, mitos vs fakta, tebak-tebakan, dialog Raka vs Raka 2027,
    eksperimen "kalau X terjadi…", countdown "3 hal…", **"Gimana X dibangun?"**
    (evolusi bertahap: versi sederhana → gagal → solusi lebih canggih → hasil raksasa; penonton
    disapa "lu", Raka yang membangun; tutup dengan "bangunan/benda apa lagi yang mau kita bedah?"). Catat format tiap video di lessons.md.
  - CTA & ajakan like/komen/share/subscribe tetap wajib, tapi kalimat disesuaikan isi video
    (mis. pertanyaan spesifik buat komen), posisi/gaya visual divariasikan — bukan template.
  - Variasikan suara (sering pakai dialog 2 tokoh), tempo/emosi, dan durasi (15–60 detik).
- Vertikal 1080x1920, subtitle besar di atas zona UI bawah (y < ~1440), −14 LUFS.
- Musik & SFX dibuat di kode (gratis). Fakta dicek dulu dan sumber ditulis di deskripsi.
- Cek wajib: `verify_short.py` lolos semua + lihat frame-nya sendiri sebelum bilang selesai.

## C. Pengiriman (setelah tiap video) — otomatis, owner tidak perlu salin-tempel
1. Tulis `post.json` (judul YouTube **dengan `#shorts` di akhir** — kecuali video **lebih dari 3 menit**: itu bukan Shorts,
   jadi tanpa `#shorts` di judul maupun deskripsi; uploader mengecek durasinya sendiri — deskripsi/tags YouTube, caption TikTok, caption Instagram, pin comment, `"telegram": true`)
   lalu jalankan **satu perintah**: `sh tools/post_all.sh output/<nama>.mp4 post.json`
   → workflow `post-all.yml` upload ke YouTube + TikTok + Instagram sekaligus, lalu kirim **laporan ke Telegram**
   (✅ link tiap platform / ❌ alasan gagal / ⏭️ dilewati), video-nya, dan teks pin comment untuk disematkan manual.
   Format post.json ada di kepala `tools/post_all.sh`. Platform yang akunnya belum disambungkan otomatis dilewati.
   Kalau ada yang gagal, video tetap di antrean: ulangi cuma yang gagal dengan argumen ke-3, mis. `instagram`.
   TikTok privasi ikut variabel repo `TIKTOK_PRIVACY` (`SELF_ONLY` sampai app lolos audit TikTok).
   Selama app belum diaudit dan akun TikTok publik, posting langsung ditolak → otomatis jadi **draf di inbox TikTok**
   (laporan 📥 + caption dikirim ke Telegram); owner buka notifikasi TikTok, tempel caption, lalu posting.
   **Anti-dobel:** tiap upload sukses dicatat di branch `post-log` (`posted.json`, dikenali dari isi file, bukan nama);
   video yang sama ditolak kalau mau diupload lagi ke platform yang sama (`FORCE=1` hanya kalau owner minta).
   Upload sebelum ada catatan ini (mis. TikTok lama) tidak tercatat: cek dulu sebelum upload ulang.
   Jangan pernah mengulang upload karena "kayaknya belum jalan": cek dulu run-nya (video apa, hasilnya apa).
   Tes `post_all.sh` selalu dengan `NO_RUN=1` — tanpa itu video benar-benar terposting.
2. Kirim file ke owner lewat SendUserFile, plus ringkasan singkat (link dari laporan, credit terpakai, catatan label AI).
3. Tambah lessons, commit, push.
**Auto-balas komentar:** workflow `comment-reply.yml` jalan tiap jam, membalas komentar baru YouTube + Instagram
(balasan ditulis Gemini, spam/link/kebencian di-skip, maks 20 per jam, id yang sudah dibalas dicatat di `post-log`/`replied.json`)
dan kirim ringkasannya ke Telegram. TikTok tidak bisa (tidak ada API komentar). Matikan: variabel repo `COMMENT_REPLY` = `off`.
**Dashboard pantau akun:** `monitor.html` (GitHub Pages) menampilkan subscriber/followers, views, video terbaru,
catatan upload dan status workflow. Datanya dari workflow `stats.yml` (tiap 10 menit + tombol ⚡ di halaman, read-only) → `stats.json` di branch `stats`.
Subscriber YouTube / followers IG naik → notifikasi Telegram (hanya kalau lewat angka tertinggi yang sudah diumumkan, plus 🏆 milestone; matikan: variabel repo `SUB_NOTIFY` = `off`).
Angka TikTok belum ada (app cuma punya izin upload). Versi HP: `app.html` (tulisan besar, menu bawah); HP yang buka `monitor.html` otomatis dialihkan ke sana (`?web=1` untuk versi web). Bisa dipasang di layar utama HP (PWA: `monitor.webmanifest`, `monitor-sw.js`).
(Cara lama per platform — `telegram_queue.sh`, `tiktok_queue.sh` — masih ada kalau perlu satu platform saja.)

## D. Git & keamanan
- Email dan data pribadi owner tidak boleh dikirim ke layanan luar.
- Jangan pernah minta owner menempel token/API key di chat. Token Telegram & chat id cuma di
  GitHub secrets; key lain lewat secret environment (form aman).
- `output/` dan `work/` tidak di-commit (media besar).
- Kerja di branch `claude/...` sesi; PR hanya kalau diminta. Jangan tulis ID model di commit/artefak.
