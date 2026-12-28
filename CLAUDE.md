# Meja IT: nota projek

Balas pengguna dalam Bahasa Melayu.

## Kehendak pengguna
- Game tentang orang IT yang menerima tiket masalah di sebuah syarikat dan perlu menyelesaikannya.
- Merangkumi semua kerja IT: internet, server, storan awam/awan syarikat, telefon syarikat dan lain-lain.
- Diletakkan di GitHub (akaun `aqifwaarith12`).
- Projek disambung dalam VS Code.

## Status
Boleh dimainkan dari mula hingga tamat. Repo GitHub BELUM dicipta.

| Fail | Isi |
|---|---|
| `js/world.js` | Keadaan syarikat dan fungsi yang mengira sama ada sesuatu berfungsi (`pcNet`, `erpOk`, `extReg`, `STATUS`). Tanpa DOM. |
| `js/actions.js` | Semua tindakan pemain (`IT.ACT`): `t` minit, `at` aras jika perlu ke lokasi, `use` barang stor, `cost`, `pre`, `begin`, `run`. |
| `js/tickets.js` | 81 jenis tiket (`IT.TPL`). |
| `js/sim.js` | Jam, jadual tiket, SLA, kerja, markah, tamat hari, hari seterusnya. |
| `js/term.js` | Arahan terminal. |
| `js/views.js`, `js/scene.js` | Panel konsol dan lukisan pejabat. Fungsi tulen yang memulangkan HTML. |
| `js/ui.js` | Klik, lukis semula (`morph`), simpanan `localStorage`. |

Susunan skrip dalam `index.html` penting. Skrip biasa, bukan modul ES, supaya boleh dibuka terus daripada fail.

## Menambah tiket
Dalam `js/tickets.js`: `add(id, hari, kategori, keutamaan, {...})`
- `pick` memilih mangsa dan `lock` (elak dua tiket merosakkan benda sama), `set` merosakkan keadaan.
- `ok` memulangkan `true` atau ayat pengguna yang menerangkan apa yang masih gagal.
- `fix` senarai tindakan penyelesaian, `hint` tiga petunjuk, `why` penerangan selepas selesai.
- Pilihan: `q` soalan, `dup` laporan berulang, `verify`, `needAppr` + `appr`, `reject`, `fake`, `mon`, `bad`.
Kemudian jalankan kedua-dua ujian.

## Ujian
- `node tests/solve.js`: setiap tiket dijana 40 kali, mesti rosak dahulu dan mesti boleh diselesaikan. Kemudian bot bermain 12 hari pada tiga kesukaran.
- `node tests/views.js`: setiap langkah penyelesaian mesti ada butang, pilihan atau borang dalam antara muka.

## Peraturan
- Tiada pustaka luar. Semua nama, nombor dan alamat mesti rekaan (`.example`, IP 192.0.2/198.51.100/203.0.113).
- Keadaan permainan mesti boleh ditukar kepada JSON, jangan simpan fungsi di dalamnya.
- Tiada sempang panjang dalam teks. Butang sekurang-kurangnya 44px. Teks mesti melepasi kontras AA.

## Langkah seterusnya
1. Cipta repo dan push. Sahkan dengan pengguna sama ada public (GitHub Pages percuma memerlukan public):
   ```
   git init -b main && git add -A && git commit -m "Versi pertama Meja IT"
   gh repo create meja-it --public --source=. --push
   ```
   Kemudian Settings > Pages > branch `main`, folder `/ (root)`.
2. Belum diuji oleh pemain sebenar. Semak sama ada SLA dan kelajuan 1x (2 saat = 1 minit permainan) terasa adil. Had SLA berada di `SLA` dan `DIFF` dalam `js/sim.js`.
3. Pada telefon, lukisan pejabat perlu ditatal ke sisi.
