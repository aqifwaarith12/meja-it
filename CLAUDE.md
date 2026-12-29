# Meja IT: nota projek

Balas pengguna dalam Bahasa Melayu.

## Kehendak pengguna
- Game tentang orang IT yang menerima tiket masalah di sebuah syarikat dan perlu menyelesaikannya.
- Merangkumi semua kerja IT: internet, server, storan awam/awan syarikat, telefon syarikat dan lain-lain.
- Orang IT boleh menghantar e-mel dan menelefon untuk semakan, sebagai quest harian dan semakan berkala.
- Terminal boleh membuat semua kerja, termasuk sandaran.
- Diletakkan di GitHub (akaun `aqifwaarith12`).
- Projek disambung dalam VS Code.

## Status
Boleh dimainkan dari mula hingga tamat, dengan tutorial dan bengkel 3D. Repo: `aqifwaarith12/meja-it` (public). GitHub Pages: branch `main`, folder `/ (root)`, alamat https://aqifwaarith12.github.io/meja-it/.

| Fail | Isi |
|---|---|
| `js/world.js` | Keadaan syarikat dan fungsi yang mengira sama ada sesuatu berfungsi (`pcNet`, `erpOk`, `extReg`, `STATUS`). Tanpa DOM. |
| `js/actions.js` | Semua tindakan pemain (`IT.ACT`): `t` minit, `at` aras jika perlu ke lokasi, `use` barang stor, `cost`, `pre`, `begin`, `run`. |
| `js/tickets.js` | 100 jenis tiket (`IT.TPL`). |
| `js/sim.js` | Jam, jadual tiket, SLA, kerja, markah, tamat hari, hari seterusnya. |
| `js/semakan.js` | Semakan berkala ala quest (`IT.CHK`, `IT.Rutin`): ronda, telefon dan e-mel keluar, masalah tersorok (`S.lat`), balasan (`S.due`), rekod berturut-turut. |
| `js/term.js` | Terminal: semua tindakan permainan melalui arahan (`IT.CMD`, `IT.CMD1`), bantuan, cadangan dan Tab. |
| `js/views.js`, `js/scene.js` | Panel konsol dan lukisan pejabat. Fungsi tulen yang memulangkan HTML. |
| `js/tutorial.js` | Langkah hari latihan. Tutorial tidak pernah menulis ke simpanan sebenar. |
| `js/lukisan.js` | `IT.Lukis`: pelukis pelekat, skrin dan label (kanvas) untuk model 3D. |
| `js/tiga.js` | Enjin WebGL2 sendiri: bentuk, bahan (`MAT`), bayang, pantulan, kamera, `pick`. |
| `js/kerja.js` | Model dan langkah setiap kerja fizikal (`IT.K3`), serta `look` untuk pemeriksaan. |
| `js/bengkel.js` | Panel bengkel: klik, tahan, kesilapan, papan kekunci (`IT.Lab`). |
| `js/ui.js` | Klik, lukis semula (`morph`), simpanan `localStorage`. |

Susunan skrip dalam `index.html` penting. Skrip biasa, bukan modul ES, supaya boleh dibuka terus daripada fail.

## Menambah tiket
Dalam `js/tickets.js`: `add(id, hari, kategori, keutamaan, {...})`
- `pick` memilih mangsa dan `lock` (elak dua tiket merosakkan benda sama), `set` merosakkan keadaan.
- `ok` memulangkan `true` atau ayat pengguna yang menerangkan apa yang masih gagal.
- `fix` senarai tindakan penyelesaian, `hint` tiga petunjuk, `why` penerangan selepas selesai.
- Pilihan: `q` soalan, `dup` laporan berulang, `verify`, `needAppr` + `appr`, `reject`, `fake`, `mon`, `bad`.
Kemudian jalankan semua ujian.

## Menambah semakan harian
Dalam `js/semakan.js`: `add(id, cara, kekerapan, on, {...})`. `on(hari, minggu)` menentukan bila ia muncul (hari 1 = Isnin).
- `ronda`: `read(w)` memulangkan soalan, pilihan dan jawapan daripada keadaan sebenar. `go` ialah panel yang perlu dibaca.
- `emel`: `drafts[0]` ialah draf yang betul, `drafts[1]` melanggar amalan selamat, `drafts[2]` terlalu kabur. Susulan sama ada `done` (keadaan sebenar) atau `pick`. `undo` membersihkan kesan jika semakan tidak disiapkan.
- Masalah tersorok dipilih daripada `LATENT`, iaitu tiket biasa yang rosaknya hanya terasa oleh seorang pengguna.
- Soalan dalam panggilan mesti kekal di tempatnya, supaya soalan perangkap tidak tertekan tanpa sengaja.

## Menambah tindakan baharu
Setiap tindakan dalam `IT.ACT` mesti ada arahan terminal. Tambah satu baris dalam jadual `G` di `js/term.js`: `'nama alias': ['tindakan', 'penerangan', jenis nilai, { cur, to }]`. Bantuan, cadangan dan Tab dibaca daripada jadual itu. `tests/terminal.js` gagal jika ada tindakan tanpa arahan.

## Menambah kerja 3D
Dalam `js/kerja.js`: `K3['nama.tindakan'] = (w, ...hujah) => ({ scene, steps })`. Nama mesti sama dengan tindakan dalam `IT.ACT`.
- `scene.parts`: `part(id, nama, [x, y, z], bentuk, pilihan)`. Nama kosong bermaksud hiasan yang tidak boleh ditekan. Guna pembantu `K S B W O L E U H X`.
- `steps`: `p` bahagian sasaran, `t` ayat arahan, `v` sudut kamera, `f` pergerakan, `h` tahan (`none` atau paksi putaran), `no` mesej untuk bahagian yang salah.
- Kamera berundur sendiri jika sasaran berada di luar bingkai. `at` menetapkan titik label jika tengah bahagian itu kosong.
- Tengok setiap langkah dalam pelayar. Ujian tidak nampak bahagian yang terapung atau bertindih.

## Ujian
- `node tests/solve.js`: setiap tiket dijana 40 kali, mesti rosak dahulu dan mesti boleh diselesaikan. Kemudian bot bermain 12 hari pada tiga kesukaran. Hujah `tiket`, `santai`, `biasa` atau `sibuk` menjalankan satu bahagian sahaja, jadi empat bahagian boleh berjalan serentak.
- `node tests/views.js`: setiap langkah penyelesaian mesti ada butang, pilihan atau borang dalam antara muka.
- `node tests/semakan.js`: 720 hari semakan disiapkan melalui butang sebenar, kesilapan direkodkan, dan simpanan lama masih boleh disambung.
- `node tests/terminal.js`: setiap jenis tiket, 20 hari semakan dan tamat syif diselesaikan dengan menaip sahaja.
- `node tests/kerja.js`: setiap kerja 3D mesti ada bahagian, sudut, bahan dan pelekat yang wujud.

## Peraturan
- Tiada pustaka luar. Semua nama, nombor dan alamat mesti rekaan (`.example`, IP 192.0.2/198.51.100/203.0.113).
- Keadaan permainan mesti boleh ditukar kepada JSON, jangan simpan fungsi di dalamnya.
- Tiada sempang panjang dalam teks. Butang sekurang-kurangnya 44px. Teks mesti melepasi kontras AA.

## Langkah seterusnya
1. Belum diuji oleh pemain sebenar. Semak sama ada SLA dan kelajuan 1x (2 saat = 1 minit permainan) terasa adil. Had SLA berada di `SLA` dan `DIFF` dalam `js/sim.js`.
2. Pada telefon, lukisan pejabat perlu ditatal ke sisi.
