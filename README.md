# Meja IT

Permainan simulator IT dalam Bahasa Melayu. Awak satu-satunya orang IT di Wau Biru Logistik, sebuah syarikat rekaan dengan 22 kakitangan, empat aras dan lapan pelayan. Terima tiket, tanya pengguna, cari punca, baiki, kemudian sahkan.

## Main

Main terus di https://aqifwaarith12.github.io/meja-it/ atau buka `index.html` dalam pelayar. Tiada pemasangan dan tidak memerlukan internet.

Tekan **Tutorial** di skrin mula untuk hari latihan ringkas. Semasa bermain, **Panduan** menerangkan cara main, kerja tangan dan asas IT.

## Semakan harian

Setiap hari ada senarai semakan ala quest: ronda sistem, telefon pengguna dan e-mel kepada kakitangan atau pembekal. Masalah kecil yang ditemui awal memberi masa lebih panjang dan mata bonus. Yang terlepas masuk sebagai tiket pada waktu petang. Siapkan semua semakan setiap hari untuk rekod berturut-turut.

## Terminal

Semua kerja boleh dibuat dengan menaip dalam **Terminal**. Susunannya `kumpulan sasaran tindakan`, contohnya:

```
tiket 1041 tanya semua
pc PC-006 periksa
port PC-006 vlan 10
sandaran semua
telefon hafiz
tiket 1041 selesai
```

Taip `help` untuk senarai penuh atau `help sandaran` untuk satu kumpulan. Tekan Tab untuk melengkapkan arahan.

## Bengkel 3D

Kerja fizikal dibuat dengan tangan dalam bengkel 3D: buka PC dan tukar RAM, cari kertas tersangkut, tukar cakera pelayan, sambung lapan wayar soket dinding dan banyak lagi. Seret untuk memusing, tekan bahagian untuk bekerja, tahan untuk langkah yang bertanda. Setiap bahagian juga ada sebagai butang biasa, jadi papan kekunci sahaja sudah cukup.

Bengkel memerlukan WebGL2. Tanpanya permainan tetap berjalan dan kerja siap sendiri mengikut masa.

## Apa yang diuruskan

- **Internet dan rangkaian:** dua talian penyedia, modem, suis, VLAN, PoE, Wi-Fi, DHCP, DNS, tembok api dan VPN
- **Pelayan:** direktori, fail, ERP, pangkalan data, e-mel, laman web, sandaran dan bilik pelayan
- **Storan:** folder dikongsi, storan awan dan pemulihan data
- **Telefon syarikat:** sambungan, talian luar, menu suara, kumpulan dering dan penipuan panggilan
- **Pengguna:** akaun, kelulusan, lesen, PC, pencetak, kakitangan baharu dan yang berhenti
- **Keselamatan dan bangunan:** pancingan, malware, tebusan, kad akses, pintu dan CCTV

Ada 100 jenis tiket. Simptom yang sama boleh datang daripada punca berbeza, jadi periksa dahulu sebelum membaiki.

## Ujian

```
node tests/solve.js
node tests/views.js
node tests/semakan.js
node tests/terminal.js
node tests/kerja.js
```

Fon Barlow dan IBM Plex Mono menggunakan lesen SIL Open Font License, disertakan dalam `fonts/`.
