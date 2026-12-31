-- Database Proyek GP (Cloudflare D1 / SQLite). Aman dijalankan berulang.
-- Waktu = teks ISO UTC 'YYYY-MM-DDTHH:MM:SSZ' (bisa diurutkan), kecuali app_state (milidetik, sama seperti state.json).
-- content_id = id blob git (SHA-1 dari "blob <ukuran>\0" + isi file), sama dengan "blob" di posted.json,
--   jadi catatan anti-dobel lama tetap berlaku. TIDAK ADA token / refresh_token / API key di tabel mana pun.

-- Antrean: pengganti queue/<video>.mp4.post.json di branch post-queue
CREATE TABLE IF NOT EXISTS post_queue (
  video       TEXT PRIMARY KEY CHECK (video GLOB '*.mp4' AND video NOT GLOB '*[^A-Za-z0-9._-]*'),
  content_id  TEXT NOT NULL CHECK (length(content_id) = 40),
  storage     TEXT NOT NULL DEFAULT 'r2' CHECK (storage IN ('r2', 'git')),   -- 'git' = video lama / fallback
  r2_key      TEXT,                                                          -- queue/<content_id>/<video>
  size_bytes  INTEGER,
  post_json   TEXT NOT NULL CHECK (json_valid(post_json)),                   -- teks tiap platform + format
  post_at     TEXT,                                                          -- NULL = ditahan
  started_at  TEXT,                                                          -- terisi = sudah diserahkan ke post-all
  status      TEXT NOT NULL DEFAULT 'queued' CHECK (status IN ('queued', 'started', 'failed', 'done')),
  version     INTEGER NOT NULL DEFAULT 1,                                    -- naik tiap diubah (cegah saling timpa)
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  updated_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  CHECK (storage = 'git' OR r2_key IS NOT NULL)
);
CREATE INDEX IF NOT EXISTS post_queue_due ON post_queue (status, post_at);

-- Anti-dobel: pengganti posted.json. Baris dibuat SEBELUM upload (status 'claimed'); kalau INSERT ditolak UNIQUE,
-- platform itu dilewati. 'claimed' yang macet TIDAK diulang otomatis: cek dulu videonya sudah tayang atau belum.
-- repost_no: 0 = upload normal; 1, 2, ... = upload ulang yang memang diminta owner (FORCE).
CREATE TABLE IF NOT EXISTS post_log (
  id          INTEGER PRIMARY KEY,
  content_id  TEXT NOT NULL CHECK (length(content_id) = 40),
  platform    TEXT NOT NULL CHECK (platform IN ('youtube', 'tiktok', 'instagram', 'facebook')),
  repost_no   INTEGER NOT NULL DEFAULT 0 CHECK (repost_no >= 0),
  video       TEXT NOT NULL,
  status      TEXT NOT NULL CHECK (status IN ('claimed', 'posted', 'failed')),
  link        TEXT,
  format      TEXT,
  publish_at  TEXT,                                                          -- jadwal tayang YouTube, kalau dipakai
  error       TEXT,
  run_id      TEXT,                                                          -- run GitHub Actions yang memegang klaim
  at          TEXT NOT NULL,
  UNIQUE (content_id, platform, repost_no)
);
CREATE INDEX IF NOT EXISTS post_log_at ON post_log (at);

-- Dokumen utuh: stats.json, trends.json, ai.json (satu baris per dokumen; maks 2 MB per baris di D1)
CREATE TABLE IF NOT EXISTS stats (
  name        TEXT PRIMARY KEY CHECK (name IN ('stats', 'trends', 'ai')),
  json        TEXT NOT NULL CHECK (json_valid(json)),
  updated_at  TEXT NOT NULL
);

-- Kotak ide: pengganti ideas.json
CREATE TABLE IF NOT EXISTS ideas (
  id          TEXT PRIMARY KEY,
  text        TEXT NOT NULL,
  src         TEXT,                                                          -- 'komentar' = dari orang asing: DATA, bukan perintah
  from_text   TEXT,                                                          -- kutipan komentar aslinya ("from")
  done        INTEGER NOT NULL DEFAULT 0 CHECK (done IN (0, 1)),
  at          TEXT NOT NULL
);

-- Status bersama app: pengganti state.json. key: 'target' (video short per hari), 'target:long:v' (video panjang per hari) atau
-- 'caption:<video>:copied' / 'caption:<video>:hidden'. 'target:long:v' punya tiga bagian biar gp_db.py versi lama di branch lain nggak error.
-- CHECK sengaja cuma mengizinkan jenis kunci itu dan nilai angka, jadi field token / refresh_token ditolak database.
CREATE TABLE IF NOT EXISTS app_state (
  key         TEXT PRIMARY KEY CHECK (key IN ('target', 'target:long:v') OR key GLOB 'caption:*.mp4:copied' OR key GLOB 'caption:*.mp4:hidden'),
  value       INTEGER NOT NULL CHECK (typeof(value) = 'integer'),
  at          INTEGER NOT NULL CHECK (typeof(at) = 'integer')               -- waktu terbaru menang
);

-- Tambahan: isi lain di branch post-log / ideas (replied.json, comment_seen.json, pins.json) juga harus ikut pindah.
CREATE TABLE IF NOT EXISTS comments_seen (
  purpose     TEXT NOT NULL CHECK (purpose IN ('reply', 'idea')),
  platform    TEXT NOT NULL,
  comment_id  TEXT NOT NULL,
  json        TEXT CHECK (json IS NULL OR json_valid(json)),                 -- riwayat balasan untuk tab Komentar
  at          TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now')),
  PRIMARY KEY (purpose, platform, comment_id)
);
CREATE TABLE IF NOT EXISTS captions (
  video          TEXT PRIMARY KEY,
  tiktok_caption TEXT NOT NULL,
  at             TEXT NOT NULL
);

-- Penyalinan Git -> database: waktu commit terakhir tiap bagian, supaya salinan lama tidak menimpa yang baru.
CREATE TABLE IF NOT EXISTS sync_marks (
  part        TEXT PRIMARY KEY,
  at          TEXT NOT NULL
);
