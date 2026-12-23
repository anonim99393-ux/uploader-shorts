# Foto sampul Facebook (Three.js 3D, tanpa AI gambar)

Hasil: `../facebook-cover.jpg` (3280x1848 = 2x dari 1640x924). HP menampilkan semuanya, laptop cuma pita tengah
(y 150-774 dari 924), jadi tulisan dan tokoh harus ada di pita itu; kiri bawah dikosongkan buat foto profil.

Render ulang (di folder kerja, jangan di sini):
1. `npm i three @fontsource/baloo-2 opentype.js@1.3.4`, salin `baloo-2-latin-800-normal.woff` ke folder yang sama.
2. Di `node_modules/three/examples/jsm/loaders/TTFLoader.js` ganti import opentype dari CDN jadi `/node_modules/opentype.js/dist/opentype.module.js`.
3. Cek cepat: `node shot.cjs a.png 1400 14` (±10 dtk). Final: `node shot.cjs final.png 3280 90` (beberapa menit).
