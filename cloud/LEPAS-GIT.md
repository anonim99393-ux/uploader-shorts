# Lepas dual-write Git → D1 saja, dan mengecilkan repo

Status: **disiapkan, belum dinyalakan.** Selama `"git_write": true` di `cloud/config.json`, semuanya jalan seperti biasa
(Git ditulis, D1 disalin). Keputusan owner 23 Des 2026: Git dilepas setelah masa pantau 3–7 hari, dengan OK owner.

## 1. Cara kerjanya
Satu saklar: `"git_write": false`. Setelah itu tiap workflow mengambil "branch data" dari D1 (`gp_db.py state` membuat repo
lokal sekali pakai sebagai `origin`), bekerja seperti biasa, lalu mengirim **hanya yang berubah** ke D1 (`gp_db.py sync`).
Nggak ada yang di-push ke GitHub. App membaca/menulis D1 saja. Worker menolak salinan Git lama (`/sync` → 409).

## 2. Titik yang sekarang menulis data ke Git
| Data | Branch / file | Ditulis oleh |
|---|---|---|
| Antrean | `post-queue` / `queue/*.post.json` | `tools/post_all.sh`, `post-scheduled.yml`, `post-all.yml`, `queue-edit.yml`, `app.js` (`putPost`, upload manual) |
| Catatan upload | `post-log` / `posted.json` | `post-all.yml` |
| Caption TikTok | `post-log` / `pins.json` | `post-all.yml` |
| Komentar dibalas | `post-log` / `replied.json` | `comment-reply.yml`, `comment-manual.yml`, `comment-delete.yml` |
| Statistik | `stats` / `stats.json` | `stats.yml` |
| Tren | `stats` / `trends.json` | `trends.yml` |
| Jawaban AI | `ai` / `ai.json` | `ai.yml` |
| Ide | `ideas` / `ideas.json`, `comment_seen.json` | `idea.yml`, `comment-ideas.yml` |
| Status app | `app-state` / `state.json` | `app-state.yml` |

Cuma membaca: `reminders.yml`. Tetap di GitHub karena bukan data yang dicatat dobel: kode, branch `push` (kunci publik
notifikasi), token terenkripsi di release, dan alat manual lama (`tt-queue`, `yt-queue`, `tg-queue`).

## 3. File yang berubah pada harinya
- `cloud/config.json`: `"git_write": true` → `false` (ini saklarnya; `cloud-setup.yml` memasang Worker-nya otomatis)
- `CLAUDE.md`: `ideas.json` dibaca lewat `python3 tools/gp_db.py get ideas.json`, bagian penyimpanan
- `tools/gp_db.py`, `tools/post_all.sh`, `app.js`, semua workflow di tabel atas: **sudah siap, nggak berubah lagi**

## 4. Urutan
1. Syarat: owner bilang stabil; `gp_db.py check` = sama; `Backup database` malam sebelumnya LOLOS uji pulih; antrean nggak ada
   yang `started`; nggak ada video lama yang .mp4-nya masih di branch Git.
2. Gabungkan perubahan di atas ke `main`, tunggu `cloud-setup.yml` hijau.
3. Restart **Upload terjadwal** (run lama masih pakai kode lama).
4. Cek: satu ide, satu ubah jam, dan satu upload; branch data di GitHub nggak boleh dapat commit baru.
5. Branch data lama dibiarkan sebagai arsip minimal 30 hari, baru dihapus dengan OK owner.

**Balik ke Git:** `python3 tools/gp_db.py to-git` (menulis isi D1 ke branch data), `check` dengan `GP_GIT_WRITE=on`, baru
`"git_write": true` di `main`, lalu restart Upload terjadwal. Jangan balik tanpa `to-git`: Git-nya sudah basi.

## 5. Kalau D1 mati (berlaku sekarang juga)
Upload **berhenti aman**, nggak pernah memakai catatan Git lama. Penjaga jadwal menahan video dan mencoba tiap menit; kalau mati di
tengah upload, job `ulang` di `post-all.yml` menunggu sampai 50 menit lalu mengulang yang belum. 15 menit mati = notifikasi.
Darurat (cuma selama Git masih ditulis): `"db_mode": "git"`.

## 6. Ukuran repo (diperiksa 23 Des 2026)
GitHub menampilkan 748 MB. Salinan penuh (semua branch, tag, PR) = 530 MB:

| Di mana | Ukuran | Isi |
|---|---|---|
| `claude/bimo-frames` | **507 MB** | 12 klip .mp4 gambar Bimo, branch sementara |
| `claude/happy-allen-x9q8xm` | 11 MB | percobaan pustaka animasi, belum masuk `main` |
| tag `crossupload-mac` + `claude/awesome-feynman-fgpkh2` | 5 MB | `CrossUpload-Windows.zip` |
| branch claude lainnya, `stats`, dll. | 5 MB | |
| **`main`, seluruh riwayat** | **1,4 MB** | **nggak ada .mp4** |

Sisanya (±220 MB) nggak ada lagi di branch mana pun: hampir pasti .mp4 antrean lama dari `post-queue`, yang riwayatnya lepas waktu
branch itu terhapus. GitHub membersihkannya sendiri; waktunya nggak bisa kita atur.

**Jadi `git-filter-repo` nggak diperlukan** dan justru berisiko: menulis ulang `main` memutus semua sesi, PR, dan salinan, demi 1,4 MB.
Yang perlu cuma:
1. Pastikan salinan penuh sudah ada di R2 `backup/repo/` (workflow **Backup database**, mode `repo`).
2. Hapus branch `claude/bimo-frames` (OK owner). Bimo Part 1 sudah tayang; klipnya bisa dirender ulang atau diambil dari salinan.
3. Opsional: workflow **Hapus branch claude yang sudah di-merge**.
4. Kalau berminggu-minggu kemudian angkanya belum turun: minta GitHub Support menjalankan pembersihan (`gc`).

Cadangan kalau suatu hari `main` memang kemasukan file besar (jangan dijalankan tanpa OK owner):
`git clone --mirror` → simpan bundle-nya → `git filter-repo --strip-blobs-bigger-than 10M` di salinan → bandingkan isi `main` →
hentikan semua workflow dan sesi → force-push → semua orang clone ulang.

### Daftar file besar di riwayat (path, ukuran)
```
  48.6 MB  41138c7032  1438-419.mp4
  47.5 MB  073da127f4  0-444.mp4
  44.2 MB  787d0fcce6  2276-419.mp4
  44.1 MB  d29823f394  4370-419.mp4
  42.7 MB  6e44ddc8c4  1019-419.mp4
  41.8 MB  dc76fe6df9  4789-419.mp4
  40.9 MB  2f2967fc4d  2695-418.mp4
  40.6 MB  203ed9e6a2  3113-419.mp4
  39.9 MB  7694a3bb2b  3951-419.mp4
  39.7 MB  af6f1cb493  1857-419.mp4
  38.7 MB  f209aa302e  3532-419.mp4
  38.6 MB  2304379dbe  600-419.mp4
   8.3 MB  b4357f9531  vendor/claude-animation-skills/docs/all-styles.gif
   4.8 MB  8944365681  CrossUpload-Windows.zip
   1.4 MB  3d08a32fda  vendor/claude-animation-skills/skills/stick-figure/engine/template/audio/vo_kokoro.wav
   1.3 MB  871933b3a2  .claude/skills/animate/styles/riso/sample.png
```
