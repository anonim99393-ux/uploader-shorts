# Panduan setup buat channel lu sendiri

Repo ini dipakai buat bikin video Shorts, upload otomatis ke YouTube + TikTok + Instagram, dan mantau semuanya dari
app di HP (`app.html`). Semua jalan gratis di GitHub, tanpa server sendiri. Panduan ini buat yang mau pakai sistem yang
sama untuk **channel sendiri**.

> Kalau lu pakai Claude Code: buka repo hasil fork lu, terus bilang *"pandu gua setup pakai SETUP.md, satu langkah aja
> tiap kali"*. Claude yang nemenin dari awal sampai akhir.

---

## 1. Fork repo
1. Buka `https://github.com/anonim99393-ux/uploader-shorts`, lalu klik **Fork**.
2. Biarkan **"Copy the main branch only"** tetap dicentang, supaya data channel lama (antrean, statistik, komentar,
   ide) nggak ikut.

## 2. Ganti nama pemilik repo
Di repo hasil fork, ganti semua tulisan `anonim99393-ux` jadi username GitHub lu. Kalau nama repo-nya lu ganti,
ganti juga `uploader-shorts`. Tulisan itu ada di file-file ini:

`app.html`, `monitor.html`, `dashboard.html`, `privacy.html`, `youtube-callback.html`, `tiktok-callback.html`,
`instagram-callback.html`, `tools/post_all.sh`, `tools/push.py`, `tools/stats_collect.py`, `tools/telegram_queue.sh`,
`tools/tiktok_queue.sh`, `.github/workflows/stats.yml`, `.github/workflows/youtube-connect.yml`,
`.github/workflows/tiktok-connect.yml`, `.github/workflows/instagram-connect.yml`.

Cek pakai pencarian di GitHub (atau `git grep anonim99393-ux`) sampai nggak ada yang ketinggalan.

## 3. Nyalakan GitHub Pages
**Settings → Pages → Source: Deploy from a branch → Branch `main`, folder `/ (root)` → Save.**
Beberapa menit kemudian app lu ada di `https://<username>.github.io/<nama-repo>/app.html`.

## 4. Nyalakan Actions
Tab **Actions → "I understand my workflows, go ahead and enable them"**. Jadwal otomatis di repo hasil fork mati dulu
sampai langkah ini.

## 5. Isi secrets
**Settings → Secrets and variables → Actions → New repository secret.** Semua kunci disimpan di sini, jangan pernah
ditulis di file repo.

| Secret | Buat apa | Dapat dari mana |
|---|---|---|
| `GEMINI_API_KEY` | suara (TTS), cek suara (STT), auto-balas komentar | aistudio.google.com → Get API key |
| `PUSH_PASS` | ngunci data notifikasi HP | bikin sendiri: password acak yang panjang |
| `YT_CLIENT_ID`, `YT_CLIENT_SECRET` | upload YouTube | langkah 6 |
| `TIKTOK_CLIENT_KEY`, `TIKTOK_CLIENT_SECRET` | upload TikTok | langkah 7 |
| `IG_APP_ID`, `IG_APP_SECRET` | upload Instagram | langkah 8 |

Platform yang belum disambung otomatis dilewati, jadi boleh mulai dari satu platform dulu.

## 6. Sambungkan YouTube
1. Buka console.cloud.google.com, lalu bikin project baru.
2. Aktifkan **YouTube Data API v3** dan **YouTube Analytics API**.
3. Buka **OAuth consent screen**. Isi nama app, terus tambahkan email Google lu sendiri sebagai *test user*.
4. Buka **Credentials → Create credentials → OAuth client ID → Web application**. Di *Authorized redirect URIs*
   isi `https://<username>.github.io/<nama-repo>/youtube-callback.html`.
5. Simpan Client ID dan Client secret sebagai `YT_CLIENT_ID` dan `YT_CLIENT_SECRET`.
6. Buka `https://<username>.github.io/<nama-repo>/youtube-callback.html`, tempel Client ID, terus login ke akun
   channel lu dan izinkan.
7. Halaman itu ngasih **kode**. Salin, klik tombol **Open "YouTube - connect account"**, lalu **Run workflow** dengan
   kode itu. Kodenya cepat kedaluwarsa, jadi langsung jalankan.

## 7. Sambungkan TikTok
1. Buka developers.tiktok.com, lalu bikin app.
2. Tambahkan produk **Login Kit** dan **Content Posting API**. Scope: `video.upload`, `video.publish`,
   `user.info.basic`, `user.info.profile`, `user.info.stats`, `video.list`.
3. Redirect URI: `https://<username>.github.io/<nama-repo>/tiktok-callback.html`.
4. Simpan Client key dan Client secret sebagai `TIKTOK_CLIENT_KEY` dan `TIKTOK_CLIENT_SECRET`.
5. Buka `tiktok-callback.html` di situs lu, login, salin kodenya, lalu jalankan workflow **"TikTok - connect account"**.
6. Sampai app TikTok lu lolos audit, video cuma bisa privat (variabel repo `TIKTOK_PRIVACY` = `SELF_ONLY`) atau masuk
   sebagai **draf** di inbox TikTok. Caption-nya ada di app, tab Upload.

## 8. Sambungkan Instagram
Akun Instagram harus **Professional** (Creator atau Bisnis).
1. Buka developers.facebook.com, lalu bikin app. Tambahkan produk **Instagram API with Instagram Login**.
2. Redirect URI: `https://<username>.github.io/<nama-repo>/instagram-callback.html`.
3. Simpan Instagram App ID dan App secret sebagai `IG_APP_ID` dan `IG_APP_SECRET`.
4. Buka `instagram-callback.html` di situs lu, login, salin kodenya, lalu jalankan workflow
   **"Instagram - connect account"**.

## 9. Pasang app di HP
1. Bikin token GitHub di **github.com → Settings → Developer settings → Fine-grained tokens**. Pilih **hanya repo
   lu**, lalu kasih izin **Actions: Read and write** dan **Contents: Read and write**.
2. Buka `https://<username>.github.io/<nama-repo>/app.html` di HP. Muncul halaman **Masuk**: tempel token, bikin kata sandi
   (min. 8 karakter), lalu Masuk. Token cuma bisa dipakai kalau punya pemilik repo, dan disimpan terkunci pakai kata sandi itu.
3. Di Chrome: titik tiga → **Tambahkan ke layar utama**. Ketuk 🔔 di app biar laporan upload masuk sebagai notifikasi.
4. Token cuma disimpan di HP itu. **Jangan kasih token ke siapa pun**: token itu bisa dipakai buat upload dan
   menghapus komentar di channel lu.

## 10. Ganti identitas channel
- `CLAUDE.md` berisi aturan channel **Gabut Produktif** (nama channel, tokoh Raka, gaya video, CTA). Ganti semuanya
  sesuai channel lu, jangan dipakai mentah-mentah.
- Folder `.claude/skills/shorts-animator/references/lessons.md` berisi catatan dari video channel lama. Boleh
  dikosongkan.

## Cek akhir
- Jalankan workflow **"Statistik dashboard"** sekali dari tab Actions, lalu buka app: angka channel lu harus muncul.
- Tes upload pertama: video taruh di `output/`, lalu jalankan `NO_RUN=1 sh tools/post_all.sh output/<video>.mp4 post.json`
  (cuma ngecek, nggak benar-benar upload). Kalau sudah aman, jalankan tanpa `NO_RUN=1`.
