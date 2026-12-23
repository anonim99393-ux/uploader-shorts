# Backup & pemulihan database gp-db

**Otomatis:** tiap jam 03.23 WIB (`db-backup.yml`) seluruh D1 `gp-db` disimpan ke R2 `gp-video/backup/gp-db/` (30 hari),
lalu dicoba dipulihkan ke database uji terpisah. Salinan kedua yang terenkripsi (7 hari terakhir) ada di release GitHub
`db-backup`. Gagal = notifikasi app. Tiap Senin seluruh repo Git juga disalin ke `backup/repo/`.

## D1 mati atau error
Nggak perlu apa-apa. Upload **berhenti sendiri** dan video tetap di antrean, lalu lanjut otomatis begitu D1 hidup lagi.
Jangan upload manual dari YouTube/TikTok/Instagram selama itu kalau videonya masih ada di antrean.

## Isi database rusak atau kehapus
Semua dari GitHub → Actions → **Backup database** → Run workflow.

1. **Salah hapus dalam 7 hari terakhir:** paling gampang pakai Time Travel bawaan Cloudflare (balik ke menit tertentu).
   Di komputer: `npx wrangler d1 time-travel restore gp-db --timestamp=2026-12-23T03:00:00+07:00`
   Perhatian: upload yang terjadi **sesudah** jam itu ikut hilang dari catatan. Tahan dulu semua video di antrean.
2. **Pakai file backup:**
   1. Actions → **Upload terjadwal** → batalkan run yang jalan, supaya nggak ada upload di tengah pemulihan.
   2. Mode `list` → salin nama file yang dipilih.
   3. Mode `test` + nama file → harus LOLOS (gp-db belum disentuh).
   4. Mode `restore` + nama file + konfirmasi `PULIHKAN gp-db`. Keadaan sekarang disimpan dulu
      (`sebelum-pulih-…`), catatan upload yang lebih baru tetap dipertahankan, tabel ditukar sekaligus.
      Kalau gp-db sudah nggak bisa dibaca sama sekali, centang `force`.
   5. Semua video di antrean **ditahan**. Cek di tiap platform mana yang sudah naik, baru atur jam yang belum.
   6. Jalankan lagi **Upload terjadwal**.
3. **Akun Cloudflare nggak bisa dibuka:** ambil `gp-db-<hari>.json.gz.enc` dari release `db-backup` (1 = Senin UTC … 7 = Minggu),
   buka dengan `openssl enc -d -aes-256-cbc -pbkdf2 -iter 200000 -in FILE -out db.json.gz` (kata sandi = secret `PUSH_PASS`,
   atau token bot Telegram kalau `PUSH_PASS` kosong), taruh di R2 akun baru, lalu langkah 2.

## Isi file
`{"at": …, "schema": [CREATE …], "tables": {"post_log": [ … ], …}}` dalam gzip. Nggak ada token di dalamnya.
