# Meja IT

Permainan simulator IT dalam Bahasa Melayu. Awak satu-satunya orang IT di Wau Biru Logistik, sebuah syarikat rekaan dengan 22 kakitangan, empat aras dan lapan pelayan. Terima tiket, tanya pengguna, cari punca, baiki, kemudian sahkan.

## Main

Buka `index.html` dalam pelayar. Tiada pemasangan dan tidak memerlukan internet.

## Apa yang diuruskan

- **Internet dan rangkaian:** dua talian penyedia, modem, suis, VLAN, PoE, Wi-Fi, DHCP, DNS, tembok api dan VPN
- **Pelayan:** direktori, fail, ERP, pangkalan data, e-mel, laman web, sandaran dan bilik pelayan
- **Storan:** folder dikongsi, storan awan dan pemulihan data
- **Telefon syarikat:** sambungan, talian luar, menu suara, kumpulan dering dan penipuan panggilan
- **Pengguna:** akaun, kelulusan, lesen, PC, pencetak, kakitangan baharu dan yang berhenti
- **Keselamatan dan bangunan:** pancingan, malware, tebusan, kad akses, pintu dan CCTV

Ada 81 jenis tiket. Simptom yang sama boleh datang daripada punca berbeza, jadi periksa dahulu sebelum membaiki.

## Ujian

```
node tests/solve.js
node tests/views.js
```

Fon Barlow dan IBM Plex Mono menggunakan lesen SIL Open Font License, disertakan dalam `fonts/`.
