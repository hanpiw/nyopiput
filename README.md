# Nyopiput

Game mengendarai motor 3D di browser. Jadi kurir Nyoputtt, terima order, dan antar lewat jalan asli Kota Bogor. Dibuat dengan Three.js, tanpa download dan tanpa server khusus: semua isinya berkas biasa (HTML, JavaScript, gambar).

Mau langsung dipublikasikan? Buka **TUTORIAL-PUBLIK.md**. Untuk itu tidak perlu berkas ini, cukup `nyopiput-siap-upload.zip`.

## Menjalankan di komputer

Butuh Node.js 20 ke atas.

```
npm install
npm run dev
```

Lalu buka http://localhost:5173. Membuka `index.html` langsung dengan klik dua kali tidak bisa, karena browser melarang modul JavaScript dari berkas lokal.

## Membuat paket siap unggah

```
npm run paket
```

Hasilnya folder `publik/`. Isinya game ditambah pustaka three.js dan earcut, jadi tidak mengambil apa pun dari situs lain. Kalau alamatnya sudah pasti, tambahkan supaya gambar sampul muncul saat link dibagikan di WhatsApp:

```
node tools/paket.mjs https://alamat-kamu.pages.dev
```

## Isi folder

| Folder | Isi |
|---|---|
| `game/` | Gamenya. `index.html`, `css/`, `js/`, `data/` (peta dan model), `foto/`, `fonts/` |
| `bahan/` | Gambar sampul dan ikon |
| `tools/` | Pengolah peta, model, dan foto, serta pembuat paket publik |
| `mojulo/` | Resep model 3D (motor, angkot, orang, dan lain-lain) untuk mojulo 3.3 |
| `raw/` | Data peta Bogor sebelum diolah |
| `tests/` | Uji otomatis |

Berkas yang paling sering diubah:

- `game/js/job.js`: aturan order, tarif, insentif, tilang
- `game/js/setelan.js`: menu pengaturan dan isi tiap tingkat grafik
- `game/js/clock.js`: jam, matahari, keramaian, dan basahnya jalan
- `game/js/traffic.js`: kendaraan dan pejalan kaki
- `game/js/world.js`, `foto.js`, `efek.js`, `sky.js`: kota, permukaan, efek layar, langit

## Mengolah ulang bahan

- Peta: `npm run map` (dari `raw/bogor.json`). Data daerah lain diambil dengan `tools/overture-ambil.py`, lalu `tools/overture-ke-json.py`.
- Foto: unduh foto Poly Haven yang namanya tertulis di `tools/foto.py` dan `tools/langit.py`, lalu jalankan kedua skrip itu. Foto mentahnya tidak disertakan karena besar; hasil olahannya sudah ada di `game/foto/`.
- Model: `mojulo/*.mjs` membuat resep, mojulo mengekspor GLB, `tools/pack-all.sh` mengemasnya.

## Uji

`node tests/job.test.mjs game/data/bogor.json` menguji aturan order. Uji lewat layar memakai Playwright (`npm i -D playwright && npx playwright install chromium`), misalnya `node tests/alur.cjs game/data/bogor.json hasil pc`.

## Lisensi

Baca **LISENSI.md**. Yang paling penting: tulisan kredit peta di pojok layar jangan dihapus.
