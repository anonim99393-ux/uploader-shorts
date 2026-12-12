#!/bin/bash
# CrossUpload untuk macOS - dobel-klik file ini (atau jalankan dari Terminal).
cd "$(dirname "$0")" || exit 1
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
xattr -dr com.apple.quarantine . 2>/dev/null

echo "=================================================="
echo "  CrossUpload - jangan tutup jendela Terminal ini"
echo "  selama web-nya dipakai. Tutup = server mati."
echo "=================================================="
echo

# 1. Buat .env otomatis (sekali saja)
if [ ! -f .env ]; then
  echo "Setup pertama kali."
  echo "Buat password untuk login ke web CrossUpload"
  echo "(huruf dan angka saja, minimal 6 karakter)."
  while true; do
    read -r -p "Password: " CU_PASS
    if [[ "$CU_PASS" =~ ^[A-Za-z0-9]{6,}$ ]]; then break; fi
    echo "Password harus huruf/angka saja, minimal 6 karakter. Coba lagi."
  done
  cat > .env <<ENV
APP_URL=http://localhost:3100
BIND_ADDR=127.0.0.1
ALLOWED_EMAIL=admin@local
APP_PASSWORD=$CU_PASS
AUTH_SECRET=$(openssl rand -hex 32)
TOKEN_ENCRYPTION_KEY=$(openssl rand -hex 32)
YOUTUBE_PRIVACY=private
TIKTOK_PRIVACY=SELF_ONLY
ENV
  echo "Tersimpan. Login: email admin@local + password tadi."
  echo
fi

# 2. FFmpeg (untuk memproses video)
if command -v ffmpeg >/dev/null 2>&1 && command -v ffprobe >/dev/null 2>&1; then
  :
elif [ -x ./ffmpeg/ffmpeg ] && [ -x ./ffmpeg/ffprobe ]; then
  export FFMPEG_PATH="$PWD/ffmpeg/ffmpeg" FFPROBE_PATH="$PWD/ffmpeg/ffprobe"
else
  echo "FFmpeg belum ada. FFmpeg dibutuhkan untuk memproses video yang diupload."
  read -r -p "Download FFmpeg otomatis sekarang? (y/n) " ans
  if [[ "$ans" =~ ^[Yy] ]]; then
    if command -v brew >/dev/null 2>&1; then
      brew install ffmpeg
    else
      if [ "$(uname -m)" = "x86_64" ]; then arch=amd64; else arch=arm64; fi
      mkdir -p ffmpeg
      for t in ffmpeg ffprobe; do
        echo "Mengunduh $t ($arch)..."
        curl -fL --progress-bar -o "ffmpeg/$t.zip" \
          "https://ffmpeg.martin-riedl.de/redirect/latest/macos/$arch/release/$t.zip" \
          && unzip -o -q "ffmpeg/$t.zip" -d ffmpeg && rm -f "ffmpeg/$t.zip"
      done
      # Cadangan: evermeet.cx (build Intel; di Apple Silicon jalan lewat Rosetta)
      if [ ! -x ./ffmpeg/ffmpeg ] || [ ! -x ./ffmpeg/ffprobe ]; then
        echo "Mencoba sumber cadangan..."
        if [ "$(uname -m)" = "arm64" ] && ! /usr/bin/pgrep -q oahd; then
          softwareupdate --install-rosetta --agree-to-license
        fi
        curl -fL --progress-bar -o ffmpeg/ffmpeg.zip "https://evermeet.cx/ffmpeg/getrelease/zip" \
          && unzip -o -q ffmpeg/ffmpeg.zip -d ffmpeg && rm -f ffmpeg/ffmpeg.zip
        curl -fL --progress-bar -o ffmpeg/ffprobe.zip "https://evermeet.cx/ffmpeg/getrelease/ffprobe/zip" \
          && unzip -o -q ffmpeg/ffprobe.zip -d ffmpeg && rm -f ffmpeg/ffprobe.zip
      fi
      chmod +x ffmpeg/ffmpeg ffmpeg/ffprobe 2>/dev/null
      xattr -dr com.apple.quarantine ffmpeg 2>/dev/null
      if [ -x ./ffmpeg/ffmpeg ] && [ -x ./ffmpeg/ffprobe ]; then
        export FFMPEG_PATH="$PWD/ffmpeg/ffmpeg" FFPROBE_PATH="$PWD/ffmpeg/ffprobe"
        echo "FFmpeg siap."
      else
        echo "Download FFmpeg gagal. Web tetap bisa dibuka, tapi upload video belum bisa."
      fi
    fi
  else
    echo "Dilewati. Web tetap bisa dibuka, tapi upload video belum bisa."
  fi
  echo
fi

# 3. Jalankan server + buka browser
(sleep 3; open "http://localhost:3100") &
./crossupload
echo
echo "Server berhenti. Kalau ada pesan error di atas, screenshot dan kirim."
read -r -p "Tekan Enter untuk menutup..."
