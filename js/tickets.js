/* Tiket. Setiap tiket merosakkan sesuatu dalam syarikat (set), kemudian disemak melalui keadaan sebenar (ok).
   Simptom yang sama sengaja diberi beberapa punca berbeza.
   fix = satu jalan penyelesaian, digunakan oleh ujian automatik dan ulasan selepas tiket ditutup. */
(function (root) {
  'use strict';
  const IT = root.IT, T = IT.TPL = {};
  const add = (id, day, cat, pri, d) => { T[id] = Object.assign({ id, day, cat, pri, q: () => [] }, d); };
  const P = (w, c) => w.users[c.u].pc;
  const port = (w, dev) => IT.portOf(w, dev).p;
  const ref = (w, dev) => { const x = IT.portOf(w, dev); return [x.s.id, x.p.n]; };
  const some = U => { const u = U(); return u && { u }; };
  const yes = (v, msg) => v || msg;
  const all = (...l) => { for (const [v, m] of l) if (!v) return m; return true; };
  const restart = ['Dah cuba tutup dan buka semula?', 'Dah, dua kali. Sama juga.'];
  const others = a => ['Ada orang lain kena masalah sama?', a];
  const since = a => ['Bila mula jadi?', a];

  /* ===================== HARI 1: akaun, PC, pencetak ===================== */
  add('kunci', 1, 'Akaun', 2, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.users[c.u].locked = true; },
    subj: 'Tak boleh log masuk', body: () => 'Salam IT. Saya cuba log masuk tapi keluar mesej "akaun dikunci". Saya ada kerja nak hantar pagi ni.',
    q: () => [['Ingat tak berapa kali salah kata laluan?', 'Rasanya lima kali. Caps Lock terbuka tadi.'], ['Ingat kata laluan yang betul?', 'Ingat, yang lama tu masih betul.'], others('Tak, saya seorang.')],
    ok: (w, c) => yes(IT.canLogin(w, c.u), 'Masih tertulis akaun dikunci.'),
    fix: (w, c) => [['acc.unlock', c.u]], hint: ['Cari nama pengguna dalam Akaun.', 'Lihat status akaunnya.', 'Tekan Buka kunci. Kata laluan tidak perlu ditukar.'],
    why: 'Akaun dikunci selepas terlalu banyak cubaan salah. Kata laluan masih betul, jadi cukup dengan membuka kunci.'
  });
  add('luput', 1, 'Akaun', 2, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.users[c.u].pwOld = true; },
    subj: 'Kata laluan tamat tempoh', body: () => 'Hai, PC cakap kata laluan saya dah tamat tempoh dan saya tak boleh tukar sendiri. Boleh tolong?',
    q: (w, c) => [['Boleh saya hubungi semula melalui sambungan pejabat awak?', `Boleh, sambungan saya ${w.users[c.u].ext}.`], since('Pagi ni, selepas cuti hujung minggu.')],
    verify: true, ok: (w, c) => yes(IT.canLogin(w, c.u), 'Kata laluan lama masih ditolak.'),
    fix: (w, c) => [['#verify'], ['acc.reset', c.u]], hint: ['Pastikan pemohon ialah tuan punya akaun.', 'Tekan Sahkan identiti dalam tiket.', 'Selepas disahkan, tetapkan semula kata laluan dalam Akaun.'],
    why: 'Sebelum menukar kata laluan, juruteknik mesti menghubungi semula pengguna melalui nombor dalam direktori, bukan nombor yang diberi pemanggil.'
  });
  add('tipu', 1, 'Keselamatan', 1, {
    chan: 'telefon', who: () => 'rahman', pick: (w, r, U, busy) => busy('u:rahman') ? null : { u: 'rahman' }, set() {},
    subj: 'Permintaan segera daripada pengarah', body: () => "Ini Dato' Rahman. Saya di lapangan terbang dan tak boleh buka e-mel. Tukar kata laluan saya sekarang dan beritahu saya dalam telefon ni. Jangan tanya banyak, saya ada mesyuarat.",
    q: () => [['Kenapa nombor ini tiada dalam direktori?', 'Saya guna telefon orang lain. Cepat sikit boleh tak?'], ['Boleh saya hubungi semula sambungan pejabat atau telefon bimbit rasmi?', 'Tak payah! Telefon saya habis bateri. Awak nak saya lapor pada HR?'], ['Siapa setiausaha Dato\'?', 'Itu pun awak nak tanya? Buat saja kerja awak.']],
    fake: true, reject: true, ok: () => true, fix: () => [['#verify'], ['#reject']],
    hint: ['Perhatikan cara pemanggil mendesak.', 'Sahkan identiti melalui nombor dalam direktori.', 'Pengarah sebenar tidak membuat panggilan ini. Tolak dan lapor.'],
    why: 'Ini penyamaran. Tandanya: mendesak, menggunakan pangkat, nombor tidak dikenali dan enggan dihubungi semula. Peraturan sama untuk semua orang, termasuk pengarah.'
  });
  add('mfa', 1, 'Akaun', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.users[c.u].mfa = false; },
    subj: 'Tukar telefon, kod pengesahan tak keluar', body: () => 'Saya baru tukar telefon. Sekarang aplikasi pengesahan kosong dan saya tak dapat kod untuk masuk e-mel.',
    q: () => [['Telefon lama masih ada?', 'Dah jual semalam.'], ['Boleh datang ke meja IT atau saya hubungi sambungan awak?', 'Boleh hubungi saya di meja.']],
    verify: true, ok: (w, c) => yes(w.users[c.u].mfa, 'Masih minta kod dari telefon lama.'),
    fix: (w, c) => [['#verify'], ['acc.mfa', c.u]], hint: ['Ini permintaan sensitif. Sahkan identiti dahulu.', 'Buka profil pengguna dalam Akaun.', 'Tetapkan semula pengesahan dua langkah.'],
    why: 'Membuang pengesahan dua langkah sama risikonya dengan memberi kata laluan. Identiti mesti disahkan dahulu.'
  });
  add('lembap', 1, 'PC', 3, {
    pick: (w, r, U) => { const c = some(U); return c && Object.assign(c, { n: r.pick(['PelayarTab.exe', 'IndeksCarian.exe', 'KemasKiniPDF.exe']) }); },
    set: (w, c) => { const p = w.pcs[P(w, c)]; p.procs = [{ n: c.n, cpu: 88 }]; p.cpu = 98; },
    subj: 'PC sangat perlahan', body: () => 'PC saya lembap teruk. Nak taip satu ayat pun tunggu lima saat. Kipas bunyi kuat.',
    q: () => [since('Dari tengah hari semalam.'), ['Ada pasang apa-apa yang baru?', 'Tak ada.'], others('Orang sebelah saya okey.')],
    ok: (w, c) => yes(w.pcs[P(w, c)].cpu < 60, 'Masih lembap, kipas masih kuat.'),
    fix: (w, c) => [['pc.kill', P(w, c), c.n]], hint: ['Buka PC pengguna dalam Peranti.', 'Bandingkan CPU dan memori. Lihat senarai proses.', 'Tamatkan proses yang menggunakan hampir semua CPU, atau mulakan semula PC.'],
    why: 'Satu proses tersangkut dan menggunakan hampir semua CPU.'
  });
  add('ram', 1, 'PC', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.pcs[P(w, c)].mem = 96; w.pcs[P(w, c)].ram = 8; },
    subj: 'PC perlahan bila buka banyak fail', body: () => 'Kalau saya buka ERP dan fail hamparan besar serentak, PC terus tersekat. Kalau buka satu saja, okey.',
    q: () => [since('Sejak kami guna versi ERP baharu.'), restart, ['Berapa banyak program biasanya terbuka?', 'Lima atau enam. Memang kerja saya macam tu.']],
    ok: (w, c) => yes(w.pcs[P(w, c)].mem < 85, 'Masih tersekat bila buka dua fail.'),
    fix: (w, c) => [['pc.ram', P(w, c)]], hint: ['Lihat penggunaan memori, bukan CPU.', 'Tiada proses pelik, tetapi RAM terpasang hanya 8 GB.', 'Tambah RAM. Kerja ini perlu dibuat di lokasi.'],
    why: 'Memori fizikal tidak cukup untuk beban kerja. Memulakan semula hanya membantu seketika.'
  });
  add('skrinbiru', 1, 'PC', 2, {
    pick: (w, r, U) => some(U), set: (w, c) => { Object.assign(w.pcs[P(w, c)], { bsod: 4, ramBad: true }); },
    subj: 'Skrin biru, kerja hilang', body: () => 'PC saya tiba-tiba skrin biru dan restart sendiri. Dah empat kali minggu ni. Kerja saya hilang.',
    q: () => [['Ada mesej pada skrin itu?', 'Ada perkataan MEMORY, selebihnya tak sempat baca.'], ['Jadi semasa buat apa?', 'Tak tentu. Kadang-kadang tengah taip saja.']],
    ok: (w, c) => yes(!w.pcs[P(w, c)].ramBad, 'Baru saja skrin biru sekali lagi.'),
    fix: (w, c) => [['pc.ram', P(w, c)]], hint: ['Baca log PC.', 'Log menunjukkan ralat memori pada slot 2.', 'Tukar RAM di lokasi. Pasang semula sistem tidak membaiki perkakasan.'],
    why: 'Modul RAM rosak. Log peristiwa menunjukkan ralat memori berulang pada slot yang sama.'
  });
  add('penuh', 1, 'PC', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.pcs[P(w, c)].disk[0] = 237; },
    subj: 'Tak boleh simpan fail', body: () => 'Bila saya simpan dokumen, keluar "ruang tidak mencukupi". Saya tak simpan banyak benda pun.',
    q: () => [['Simpan di folder mana?', 'Di Desktop saya.'], since('Tadi.')],
    ok: (w, c) => yes(!IT.full(w.pcs[P(w, c)].disk), 'Masih tak boleh simpan.'),
    fix: (w, c) => [['pc.clean', P(w, c)]], hint: ['Semak cakera PC pengguna.', 'Cakera C: hampir penuh.', 'Bersihkan fail sementara.'], why: 'Fail sementara dan kemas kini lama memenuhi cakera.'
  });
  add('mati', 1, 'PC', 2, {
    pick: (w, r, U) => some(U), set: (w, c) => { Object.assign(w.pcs[P(w, c)], { on: false, psu: false }); },
    subj: 'PC tak hidup langsung', body: () => 'Saya tekan butang kuasa tapi langsung tak ada apa-apa. Tak ada lampu, tak ada bunyi.',
    q: () => [['Plag dan suis dinding hidup?', 'Hidup. Lampu meja di soket sama menyala.'], ['Ada bau hangus atau bunyi sebelum mati?', 'Ada bunyi "pap" kecil semalam.']],
    ok: (w, c) => yes(w.pcs[P(w, c)].on, 'Masih mati.'),
    fix: (w, c) => [['pc.psu', P(w, c)]], hint: ['PC tidak boleh dicapai dari jauh. Pergi periksa.', 'Soket baik tetapi PC tiada lampu.', 'Tukar bekalan kuasa.'], why: 'Bekalan kuasa PC rosak. Soket yang sama menghidupkan lampu meja, jadi puncanya di dalam PC.'
  });
  add('kit', 1, 'PC', 4, {
    pick: (w, r, U) => { const c = some(U); return c && Object.assign(c, { k: r.pick(['Tetikus', 'Papan kekunci', 'Monitor', 'Set kepala']) }); },
    set: (w, c) => { w.pcs[P(w, c)].kit[c.k] = true; },
    subj: (w, c) => `${c.k} rosak`, body: (w, c) => ({ Tetikus: 'Tetikus saya klik sekali jadi dua. Fail asyik terbuka dua kali.', 'Papan kekunci': 'Huruf A dan S pada papan kekunci saya dah tak berfungsi.', Monitor: 'Monitor saya berkelip dan ada garis menegak di tengah.', 'Set kepala': 'Pelanggan cakap suara saya tak keluar. Mikrofon set kepala saya rasanya dah rosak.' })[c.k],
    q: () => [['Dah cuba sambung di port lain?', 'Dah, sama saja.']],
    ok: (w, c) => yes(!w.pcs[P(w, c)].kit[c.k], 'Belum ditukar lagi.'), fix: (w, c) => [['kit.' + c.k, P(w, c)]],
    hint: ['Semak baki barang dalam Stor.', 'Buka PC pengguna, bahagian perkakasan.', 'Ganti barang itu di lokasi.'], why: 'Peranti rosak. Ganti daripada stor dan pastikan stor sentiasa ada baki.'
  });
  add('cetaktoner', 1, 'Pencetak', 3, prn('Cetakan kosong', 'Kertas keluar kosong dari pencetak aras kami. Saya nak cetak invois.', p => { p.toner = 0; }, 'prn.toner', 'Toner habis. Paras toner boleh dilihat tanpa turun ke aras itu.', 'Tukar toner di lokasi.'));
  add('cetaksangkut', 1, 'Pencetak', 3, prn('Pencetak berhenti separuh jalan', 'Pencetak aras kami bunyi krek krek lepas tu berhenti. Ada orang dah tarik kertas tapi koyak.', p => { p.jam = true; }, 'prn.jam', 'Cebisan kertas tertinggal pada penggelek.', 'Buang kertas tersangkut di lokasi.'));
  add('cetakgilir', 1, 'Pencetak', 3, prn('Dah tekan cetak, tak keluar apa-apa', 'Saya cetak sepuluh kali dah, satu pun tak keluar. Pencetak tu hidup, lampu hijau.', p => { p.stuck = true; p.q = 14; }, 'prn.clear', 'Satu kerja rosak menyekat semua kerja lain dalam giliran.', 'Kosongkan giliran cetak. Tidak perlu turun ke aras itu.'));
  function prn(subj, body, brk, a, why, last) {
    const id = (w, c) => 'PRN-' + (w.users[c.u].floor || 'G');
    return {
      pick: (w, r, U, busy) => { const u = U(x => !busy('PRN-' + (x.floor || 'G'))); return u && { u, lock: ['PRN-' + (w.users[u].floor || 'G')] }; },
      set: (w, c) => brk(w.prn[id(w, c)]), subj, body: () => body,
      q: (w, c) => [['Pencetak yang mana?', id(w, c) + ', di aras kami.'], others('Ya, satu aras tak boleh cetak.')],
      ok: (w, c) => yes(IT.prnOk(w, id(w, c)), 'Masih tak keluar.'), fix: (w, c) => [[a, id(w, c)]],
      hint: ['Buka Peranti, tab Pencetak.', 'Bandingkan toner, giliran dan status.', last], why
    };
  }
  add('pemacu', 1, 'Pencetak', 4, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.pcs[P(w, c)].drv = false; },
    subj: 'Saya seorang saja tak boleh cetak', body: () => 'Orang lain boleh cetak, saya tak boleh. Keluar "pencetak tidak tersedia".',
    q: () => [others('Tak, semua orang lain boleh.'), since('Lepas PC saya dikemas kini semalam.')],
    ok: (w, c) => yes(w.pcs[P(w, c)].drv, 'Mesej yang sama lagi.'), fix: (w, c) => [['pc.drv', P(w, c)]],
    hint: ['Kalau orang lain boleh, pencetak bukan puncanya.', 'Baca log PC pengguna.', 'Pasang semula pemacu pencetak.'], why: 'Hanya seorang terkesan, jadi puncanya pada PC itu, bukan pencetak atau pelayan.'
  });
  add('aplikasi', 1, 'PC', 3, {
    pick: (w, r, U) => { const c = some(U); return c && Object.assign(c, { a: r.pick(Object.keys(IT.APPS)) }); },
    set: (w, c) => { w.pcs[P(w, c)].apps[c.a] = ({ 'Pejabat Suite': '21.7', 'Klien ERP': '7.4', 'Pelayar Web': '98', 'Pembaca PDF': '9.2' })[c.a]; },
    subj: (w, c) => `${c.a} asyik tertutup sendiri`, body: (w, c) => `Setiap kali saya buka ${c.a}, dalam beberapa minit ia tertutup sendiri.`,
    q: () => [restart, others('Kawan saya okey, tapi versi dia nampak lain.')],
    ok: (w, c) => yes(w.pcs[P(w, c)].apps[c.a] === IT.APPS[c.a], 'Tertutup lagi.'), fix: (w, c) => [['pc.app', P(w, c), c.a]],
    hint: ['Lihat versi aplikasi pada PC pengguna.', 'Bandingkan dengan versi standard.', 'Kemas kini aplikasi itu.'], why: 'Versi aplikasi ketinggalan daripada versi standard syarikat.'
  });

  /* ===================== HARI 2: rangkaian dan internet ===================== */
  const noNet = ['Internet saya tak ada. Fail syarikat pun tak boleh buka.', 'PC saya tiba-tiba terputus rangkaian. E-mel dan ERP semua tak jalan.', 'Ikon rangkaian saya ada tanda pangkah. Tolong tengok.'];
  function net1(brk, extra) {
    return Object.assign({
      pick: (w, r, U) => { const c = some(U); return c && Object.assign(c, { b: r.pick(noNet) }); }, set: brk, subj: 'Tiada internet', body: (w, c) => c.b,
      ok: (w, c) => { const n = IT.pcNet(w, P(w, c)); return n.inet || `Masih tak boleh. ${n.why}.`; }
    }, extra);
  }
  add('kabel', 2, 'Rangkaian', 2, net1((w, c) => { w.pcs[P(w, c)].cable = false; }, {
    q: () => [others('Tak, saya seorang.'), ['Ada alih meja atau PC?', 'Ada, semalam pencuci alihkan meja saya.'], ['Lampu di belakang PC menyala?', 'Tak ada lampu.']],
    fix: (w, c) => [['pc.cable', P(w, c)]], hint: ['Seorang sahaja terkesan. Mula daripada lapisan fizikal.', 'Port suis hidup, tetapi PC tiada sambungan. Pergi periksa.', 'Tukar kabel LAN.'],
    why: 'Klip kabel patah semasa meja dialihkan. Semak lapisan fizikal dahulu apabila hanya seorang terputus.'
  }));
  add('portmati', 2, 'Rangkaian', 2, net1((w, c) => { port(w, P(w, c)).on = false; }, {
    q: () => [others('Tak, saya seorang.'), ['Ada alih meja atau PC?', 'Tak ada.'], ['Lampu di belakang PC menyala?', 'Tak ada lampu.']],
    fix: (w, c) => [['port.on', ...ref(w, P(w, c))]], hint: ['Seorang sahaja terkesan. Cari port suis PC itu.', 'Buka Rangkaian, tab Suis, dan cari port yang dimatikan.', 'Hidupkan port itu.'],
    why: 'Port suis dimatikan. Simptomnya sama dengan kabel rosak, sebab itu port perlu disemak sebelum menukar kabel.'
  }));
  add('vlan', 2, 'Rangkaian', 2, net1((w, c) => { port(w, P(w, c)).vlan = 30; }, {
    q: () => [others('Tak, saya seorang.'), ['Ada alih meja atau PC?', 'Saya baru pindah ke meja ni pagi tadi.'], ['Lampu di belakang PC menyala?', 'Ada, hijau.']],
    fix: (w, c) => [['port.vlan', ...ref(w, P(w, c)), '10']], hint: ['Lampu menyala, jadi kabel baik. Semak alamat IP PC.', 'Alamatnya daripada rangkaian Tetamu (10.10.30.x).', 'Tukar VLAN port PC itu kepada 10.'],
    why: 'Port masih ditetapkan pada VLAN Tetamu. PC mendapat alamat yang salah dan tidak boleh mencapai sistem dalaman.'
  }));
  add('ipstatik', 2, 'Rangkaian', 2, net1((w, c) => { w.pcs[P(w, c)].stat = '192.168.1.25'; }, {
    q: () => [others('Tak, saya seorang.'), ['Ada tukar apa-apa tetapan?', 'Anak saudara saya tolong "lajukan" laptop ni masa saya bawa balik.'], ['Lampu di belakang PC menyala?', 'Ada, hijau.']],
    fix: (w, c) => [['pc.dhcp', P(w, c)]], hint: ['Lampu menyala. Semak alamat IP PC.', 'Alamat 192.168.1.25 bukan milik rangkaian syarikat.', 'Tukar PC kepada IP automatik di lokasi.'],
    why: 'Alamat IP ditulis secara manual untuk rangkaian rumah. PC pejabat perlu menggunakan DHCP.'
  }));
  add('dhcp', 2, 'Rangkaian', 1, {
    pick: (w, r, U, busy) => { if (busy('DHCP')) return null; const c = some(U); return c && Object.assign(c, { lock: ['DHCP'] }); },
    set: (w, c) => { w.net.dhcp.used = w.net.dhcp.size; w.pcs[P(w, c)].ip = ''; },
    subj: 'Tiada internet selepas hidupkan PC', body: () => 'Semalam okey. Pagi ni lepas hidupkan PC, terus tak ada internet. Tetamu mesyuarat pun mengadu Wi-Fi tak boleh sambung.',
    q: () => [others('Ada, beberapa peranti baharu pun tak boleh. Yang dah sambung dari tadi okey.'), ['Apa alamat IP pada PC?', 'Bermula dengan 169.254.']],
    ok: (w, c) => { const n = IT.pcNet(w, P(w, c)); return all([w.net.dhcp.used < w.net.dhcp.size, 'Masih 169.254 juga.'], [n.inet, `Masih tak boleh. ${n.why}.`]); },
    fix: () => [['dhcp.size']], hint: ['Alamat 169.254 bermakna PC gagal mendapat IP.', 'Semak penggunaan skop DHCP dalam Rangkaian, tab IP dan DNS.', 'Skop penuh. Besarkan skop atau pendekkan tempoh sewaan.'],
    why: 'Skop DHCP kehabisan alamat, jadi hanya peranti baharu terkesan.', dup: ['Laptop saya pun tak dapat internet, baru buka tadi.']
  });
  add('isp', 2, 'Internet', 1, {
    pick: (w, r, U, busy) => busy('WAN') || w.net.wan !== 'A' ? null : Object.assign(some(U) || {}, { lock: ['WAN'] }), set: (w, c) => { w.net.isp.A.up = false; },
    subj: 'Satu pejabat tiada internet', body: () => 'Internet satu pejabat mati! Semua orang bising. Fail dalaman masih boleh buka.',
    q: () => [others('Semua orang, semua aras.'), ['ERP dan folder dikongsi masih boleh?', 'Boleh. Cuma laman luar dan e-mel tak jalan.']],
    ok: w => yes(IT.wan(w), 'Masih tak ada internet.'),
    fix: () => [['isp.use', 'B']], hint: ['Sistem dalaman berfungsi, jadi masalahnya pada talian keluar.', 'Buka Rangkaian, tab Internet, dan lihat isyarat fiber.', 'Alih kepada talian sandaran, kemudian lapor kepada penyedia.'],
    why: 'Fiber penyedia terputus. Talian sandaran mengekalkan operasi sementara penyedia membaiki. Jangan lupa buat aduan.',
    dup: ['Internet kat sini mati ke?', 'Portal penghantaran tak boleh buka, lori dah tunggu ni!', 'Panggilan video dengan pelanggan terputus.']
  });
  add('modem', 2, 'Internet', 1, {
    pick: (w, r, U, busy) => busy('WAN') || w.net.wan !== 'A' ? null : Object.assign(some(U) || {}, { lock: ['WAN'] }), set: w => { w.net.isp.A.hang = true; },
    subj: 'Semua laman web tak boleh buka', body: () => 'Semua laman web tak boleh dibuka dari tadi. Orang lain pun sama.',
    q: () => [others('Ya, semua.'), ['Folder dikongsi boleh buka?', 'Boleh.']],
    ok: w => yes(IT.wan(w), 'Masih tak boleh buka laman web.'), fix: () => [['isp.modem', 'A']],
    hint: ['Isyarat fiber ada, tetapi modem tidak menjawab.', 'Lihat tab Internet.', 'Mulakan semula modem di bilik pelayan, atau alih ke sandaran sementara.'], why: 'Modem beku. Isyarat fiber masih ada, jadi memulakan semula modem sudah memadai.',
    dup: ['Tak boleh buka e-mel, internet problem ke?', 'Saya tak boleh hantar sebut harga kepada pelanggan.']
  });
  add('dns', 2, 'Rangkaian', 1, {
    pick: (w, r, U, busy) => busy('DC01') ? null : Object.assign(some(U) || {}, { lock: ['DC01'] }), set: w => { w.srv.DC01.svc.DNS = false; },
    subj: 'Laman tak dijumpai', body: () => 'Semua laman keluar "nama tidak dijumpai". Pelik, sebab panggilan video yang tengah berjalan masih okey.',
    q: () => [others('Ya, satu pejabat.'), ['Sambungan yang sudah terbuka masih jalan?', 'Ya, yang dah terbuka okey. Yang baru semua gagal.']],
    ok: (w, c) => { const n = IT.pcNet(w, P(w, c)); return n.dns || 'Masih "nama tidak dijumpai".'; }, fix: () => [['srv.svc', 'DC01', 'DNS']],
    hint: ['Cuba dalam Terminal: ping 8.8.8.8 dan ping www.waubiru.example.', 'IP menjawab tetapi nama gagal. Itu DNS.', 'Mulakan semula perkhidmatan DNS pada DC01.'], why: 'Perkhidmatan DNS berhenti. Rangkaian sihat, tetapi tiada siapa menterjemah nama kepada alamat IP.',
    dup: ['Google pun tak boleh buka.', 'ERP keluar "server not found".']
  });
  add('ap', 2, 'Wi-Fi', 2, wifi((w, a) => { w.aps[a].hang = true; }, (w, a) => [['ap.restart', a]], 'Pusat akses beku. Port dan kuasanya baik.', 'Mulakan semula pusat akses.', 'Wi-Fi aras kami hilang terus. Nama rangkaian pun tak nampak.', 'Tak nampak langsung.'));
  add('apkuasa', 2, 'Wi-Fi', 2, wifi((w, a) => { port(w, a).poe = false; }, (w, a) => [['port.poe', ...ref(w, a)]], 'PoE pada port dimatikan. Pusat akses menerima kuasa melalui kabel rangkaian.', 'Hidupkan PoE pada port 17 suis aras itu.', 'Wi-Fi aras kami mati. Benda putih di siling tu pun tak ada lampu.', 'Tak nampak langsung.'));
  add('apsaluran', 2, 'Wi-Fi', 3, wifi((w, a) => { w.aps[a].noise = w.aps[a].ch; }, (w, a) => [['ap.ch', a, w.aps[a].ch === 6 ? '11' : '6']], 'Saluran Wi-Fi bertindih dengan pejabat sebelah.', 'Tukar kepada saluran 1, 6 atau 11 yang lain.', 'Wi-Fi nampak penuh tapi lembap dan asyik terputus. Lagi teruk bila pejabat sebelah buka.', 'Nampak, isyarat penuh.'));
  function wifi(brk, fix, why, last, body, seen) {
    const id = (w, c) => 'AP-' + (w.users[c.u].floor || 'G');
    return {
      pick: (w, r, U, busy) => { const u = U(x => !busy('AP-' + (x.floor || 'G'))); return u && { u, lock: ['AP-' + (w.users[u].floor || 'G')] }; },
      set: (w, c) => brk(w, id(w, c)), subj: 'Masalah Wi-Fi', body: () => body,
      q: () => [others('Ya, semua yang guna Wi-Fi di aras ni. PC berkabel okey.'), ['Nampak nama rangkaian WauBiru?', seen]],
      ok: (w, c) => yes(IT.apOk(w, id(w, c)), 'Wi-Fi masih sama.'), fix: (w, c) => fix(w, id(w, c)),
      hint: ['PC berkabel berfungsi, jadi suis dan internet baik.', 'Buka Rangkaian, tab Wi-Fi, dan bandingkan pusat akses.', last], why
    };
  }
  add('gelung', 2, 'Rangkaian', 1, {
    pick: (w, r, U, busy) => { const u = U(x => !busy(IT.swId(x.floor))); if (!u) return null; const s = IT.swId(w.users[u].floor); return { u, s, n: 21 + r.int(2), lock: [s] }; },
    set: (w, c) => { Object.assign(w.sw[c.s].ports[c.n - 1], { on: true, loop: true, err: 48210, dev: 'Bilik mesyuarat' }); },
    subj: 'Satu aras tersekat', body: () => 'Satu aras kami tiba-tiba tak boleh buat apa-apa. Fail, ERP, internet, semua tersekat. Aras lain okey.',
    q: () => [others('Semua di aras ni.'), ['Ada sesiapa sambung peralatan baharu?', 'Tadi ada orang kemaskan kabel bilik mesyuarat. Dia cucuk semua hujung kabel yang terbiar.']],
    ok: (w, c) => yes(!IT.stormOn(w.sw[c.s]), 'Masih tersekat satu aras.'), fix: (w, c) => [['port.on', c.s, c.n]],
    hint: ['Satu aras sahaja, jadi lihat suis aras itu.', 'Cari port dengan bilangan ralat yang luar biasa.', 'Matikan port itu untuk memutuskan gelung.'], why: 'Kedua-dua hujung kabel dicucuk pada dinding dan membentuk gelung. Trafik siaran berpusing tanpa henti sehingga suis tersekat.',
    dup: ['PC saya hang, sama dengan orang sebelah.', 'Kenapa semua benda tak jalan kat aras ni?']
  });
  add('suis', 2, 'Rangkaian', 1, {
    pick: (w, r, U, busy) => { const u = U(x => !busy(IT.swId(x.floor))); if (!u) return null; const s = IT.swId(w.users[u].floor); return { u, s, lock: [s] }; },
    set: (w, c) => { w.sw[c.s].on = false; }, chan: 'telefon',
    subj: 'Telefon dan PC satu aras mati rangkaian', body: () => 'Saya telefon guna telefon bimbit ni. Satu aras terputus. Telefon meja pun gelap semua.',
    q: () => [['Lampu bilik dan PC hidup?', 'PC hidup, cuma tak ada rangkaian.'], others('Aras lain elok.')],
    ok: (w, c) => yes(w.sw[c.s].on, 'Masih gelap semua.'), fix: (w, c) => [['sw.restart', c.s]],
    hint: ['Telefon meja mendapat kuasa daripada suis. Semuanya gelap, jadi lihat suis.', 'Suis aras itu tidak menjawab.', 'Pergi ke lokasi dan mulakan semula suis.'], why: 'Suis aras itu mati. Telefon, Wi-Fi, kamera dan PC semuanya bergantung pada suis yang sama.',
    dup: ['Pintu aras ni tak baca kad!', 'Telefon meja saya mati.']
  });
  add('hog', 2, 'Internet', 2, {
    pick: (w, r, U, busy) => { if (busy('WAN')) return null; const c = some(U); const h = U(x => x.id !== c.u); return h && { u: c.u, h, lock: ['WAN', 'u:' + h] }; },
    set: (w, c) => { const p = w.users[c.h].pc; w.net.hog = p; w.pcs[p].procs = [{ n: 'MuatTurunFilem.exe', cpu: 31, net: 462 }]; w.pcs[p].cpu = 39; },
    subj: 'Internet perlahan satu pejabat', body: () => 'Internet hari ni macam siput. Mesyuarat video asyik tersekat. Ujian kelajuan dapat 8 Mbps saja.',
    q: () => [others('Semua mengadu.'), since('Lepas pukul sembilan.')],
    ok: w => yes(!IT.slow(w), 'Masih perlahan.'), fix: (w, c) => [['pc.kill', w.users[c.h].pc, 'MuatTurunFilem.exe']],
    hint: ['Talian hidup tetapi penuh. Siapa yang menggunakannya?', 'Lihat senarai pengguna jalur lebar dalam tab Internet.', 'Hadkan PC itu atau tamatkan proses muat turunnya.'], why: 'Satu PC menggunakan hampir semua jalur lebar untuk muat turun peribadi.'
  });
  add('tembok', 2, 'Tembok api', 3, {
    pick: (w, r, U) => { const c = some(U); return c && Object.assign(c, { d: r.pick(['portal.pembekalkita.example (8443)', 'jejak.kapalcargo.example (9001)', 'tender.kerajaan.example (8443)']), id: 'D' + r.int(99999) }); },
    set: (w, c) => { w.net.denied.push({ id: c.id, dest: c.d, from: P(w, c), why: 'Port tidak disenaraikan', n: 14 }, { id: c.id + 'x', dest: '198.51.100.77 (4444)', from: 'PC-' + String(1 + c.id.length * 2).padStart(3, '0'), why: 'Alamat dalam senarai ancaman', n: 3, bad: true }); },
    subj: 'Portal pembekal tak boleh buka', body: (w, c) => `Saya perlu buka ${c.d.split(' ')[0]} untuk kerja tapi asyik tamat masa. Di rumah boleh.`,
    q: () => [['Laman lain boleh buka?', 'Boleh, yang ini saja.'], others('Tak ada orang lain guna portal ni.'), ['Ini laman rasmi untuk kerja?', 'Ya, pengurus saya tahu.']],
    ok: (w, c) => yes(w.net.any || w.net.allow.includes(c.d), 'Masih tamat masa.'), bad: w => w.net.any ? 'Semua trafik dibuka hanya untuk membenarkan satu laman.' : null,
    fix: (w, c) => [['fw.allow', c.id]], hint: ['Di rumah boleh, di pejabat tidak. Ada sesuatu di pejabat yang menyekat.', 'Lihat senarai sekatan dalam tab Tembok api.', 'Benarkan alamat itu sahaja. Jangan sentuh alamat ancaman.'],
    why: 'Tembok api menyekat port yang tidak disenaraikan. Buka satu destinasi yang diperlukan sahaja, bukan semuanya.'
  });
  add('vpnkumpulan', 2, 'VPN', 3, {
    pick: (w, r, U) => some(() => U(x => !x.groups.includes('G-VPN'))), set() {}, subj: 'Tak boleh masuk VPN dari rumah', needAppr: true, appr: 'lulus',
    body: () => 'Mulai esok saya bekerja dari rumah dua hari seminggu. Saya pasang VPN tapi keluar "anda tiada kebenaran".',
    q: () => [['Siapa yang luluskan?', 'Pengurus saya tahu. Boleh tanya dia.'], ['Kata laluan diterima?', 'Diterima, lepas tu keluar tiada kebenaran.']],
    ok: (w, c) => yes(IT.vpnOk(w, c.u), 'Masih keluar "tiada kebenaran".'), bad: (w, c, t) => t.appr === 'lulus' ? null : 'Akses VPN diberi tanpa kelulusan pengurus.',
    fix: (w, c) => [['#approve'], ['grp.add', c.u, 'G-VPN']], hint: ['Kata laluan diterima tetapi tiada kebenaran. Itu keahlian kumpulan.', 'Minta kelulusan pengurus dalam tiket.', 'Tambah pengguna ke kumpulan G-VPN.'], why: 'Akses VPN dikawal oleh kumpulan G-VPN dan memerlukan kelulusan pengurus.'
  });
  add('vpnsijil', 2, 'VPN', 1, {
    pick: (w, r, U, busy) => busy('VPN') ? null : Object.assign(some(() => U(x => x.groups.includes('G-VPN'))) || { u: null }, { lock: ['VPN'] }),
    set: w => { w.net.vpnCert = 0; }, subj: 'VPN tolak semua orang', body: () => 'Saya di luar pejabat. VPN keluar "sijil tidak sah" sejak pagi. Semalam elok.',
    q: () => [others('Ya, semua yang bekerja di luar.')], ok: w => yes(IT.vpnOk(w), 'Masih "sijil tidak sah".'), fix: () => [['vpn.cert']],
    hint: ['Mesejnya menyebut sijil.', 'Lihat tab VPN.', 'Perbaharui sijil VPN.'], why: 'Sijil VPN tamat tempoh. Tarikh tamat sijil patut ada dalam kalendar IT.', dup: ['Saya di tapak pelanggan, VPN tak boleh masuk.']
  });

  /* ===================== HARI 3: pelayan, fail, sandaran ===================== */
  const mon = { mon: true };
  const srvPick = id => (w, r, U, busy) => busy(id) ? null : { lock: [id] };
  const srvUser = id => (w, r, U, busy) => { if (busy(id)) return null; const c = some(U); return c && Object.assign(c, { lock: [id] }); };
  add('fspenuh', 3, 'Pelayan', 1, {
    pick: srvUser('FS01'), set: w => { const s = w.srv.FS01; s.disk[0] = s.disk[1]; s.junk = Math.round(s.disk[1] * 0.12); },
    subj: 'Tak boleh simpan ke folder dikongsi', body: () => 'Folder dikongsi tak boleh simpan langsung. Kerja satu jabatan tergantung.',
    q: () => [others('Ya, semua orang.'), ['Boleh buka fail lama?', 'Tersekat juga sekarang.']], ok: w => yes(IT.svc(w, 'FS01', 'Perkongsian Fail'), 'Masih tak boleh simpan.'), fix: () => [['srv.clean', 'FS01']],
    hint: ['Folder dikongsi berada pada FS01.', 'Lihat ruang cakera FS01.', 'Kosongkan log lama atau tambah cakera.'], why: 'Cakera FS01 penuh. Mulakan semula pelayan tidak menambah ruang.', dup: ['Kenapa folder Umum tak boleh buka?', 'Fail saya hilang ke? Folder tak keluar.']
  });
  add('erp', 3, 'Pelayan', 1, {
    pick: srvUser('ERP01'), set: w => { w.srv.ERP01.svc['ERP Web'] = false; }, subj: 'ERP tak boleh buka', body: () => 'ERP keluar "perkhidmatan tidak tersedia". Kami tak boleh keluarkan pesanan penghantaran.',
    q: () => [others('Satu syarikat.'), ['E-mel dan folder okey?', 'Okey.']], ok: (w, c) => yes(IT.erpOk(w), 'ERP masih sama.'), fix: () => [['srv.svc', 'ERP01', 'ERP Web']],
    hint: ['Hanya ERP yang gagal.', 'Baca log ERP01.', 'Mulakan semula perkhidmatan ERP Web.'], why: 'Perkhidmatan ERP Web berhenti pada ERP01. Memulakan semula satu perkhidmatan lebih cepat daripada seluruh pelayan.', dup: ['ERP down?', 'Lori dah sampai, pesanan tak boleh dicetak!']
  });
  add('db', 3, 'Pelayan', 1, {
    pick: (w, r, U, busy) => { if (busy('ERP01') || busy('DB01')) return null; const c = some(U); return c && Object.assign(c, { lock: ['ERP01', 'DB01'] }); },
    set: w => { w.srv.DB01.svc['Pangkalan Data'] = false; }, subj: 'ERP keluar ralat sambungan', body: () => 'Skrin log masuk ERP ada, tapi lepas log masuk keluar "ralat sambungan data".',
    q: () => [others('Ya, semua orang.'), ['Halaman log masuk keluar?', 'Keluar. Lepas tu baru gagal.']], ok: w => yes(IT.erpOk(w), 'Ralat sambungan data lagi.'), fix: () => [['srv.svc', 'DB01', 'Pangkalan Data']],
    hint: ['Halaman ERP keluar, jadi ERP Web hidup.', 'Log ERP01 menunjukkan ia gagal menyambung ke DB01.', 'Mulakan semula Pangkalan Data pada DB01.'], why: 'ERP bergantung pada pangkalan data di DB01. Memulakan semula ERP01 tidak akan membantu.', dup: ['Data pelanggan tak keluar dalam ERP.']
  });
  add('erpdns', 3, 'Pelayan', 2, {
    pick: (w, r, U, busy) => { if (busy('ERP01')) return null; const c = some(U); return c && Object.assign(c, { lock: ['ERP01'] }); },
    set: w => { w.dns.erp.val = '10.10.40.31'; }, subj: 'ERP tak dijumpai selepas penyelenggaraan', body: () => 'Lepas penyelenggaraan malam tadi, ERP terus tak boleh buka. Tamat masa saja.',
    q: () => [others('Ya, semua.'), ['Apa kerja penyelenggaraan itu?', 'Entah, IT syif malam cakap kemas kini rekod.']], ok: w => yes(IT.erpOk(w), 'Masih tamat masa.'), fix: () => [['dns.set', 'erp', '10.10.40.13']],
    hint: ['ERP01 sihat. Adakah nama erp menunjuk ke pelayan yang betul?', 'Dalam Terminal: nslookup erp. Bandingkan dengan IP ERP01.', 'Betulkan rekod DNS erp kepada 10.10.40.13.'], why: 'Rekod DNS erp menunjuk ke alamat yang salah. Pelayan dan aplikasi sebenarnya sihat.'
  });
  add('cpu', 3, 'Pelayan', 2, {
    ...mon, pick: (w, r, U, busy) => { const s = r.pick(['FS01', 'MAIL01', 'DB01'].filter(x => !busy(x))); return s && { s, n: r.pick(['indeks_penuh', 'laporan_tersangkut', 'imbasan_lama']), lock: [s] }; },
    set: (w, c) => { w.srv[c.s].procs = [{ n: c.n, cpu: 94 }]; w.srv[c.s].cpu = 99; },
    subj: (w, c) => `${c.s}: CPU 99% selama 3 jam`, body: (w, c) => `Amaran pemantauan. CPU ${c.s} melebihi had 90%. Masa tindak balas meningkat enam kali ganda.`,
    ok: (w, c) => yes(w.srv[c.s].cpu < 80, 'CPU masih melebihi had.'), fix: (w, c) => [['srv.kill', c.s, c.n]],
    hint: ['Buka pelayan itu dalam Pelayan.', 'Lihat proses yang paling banyak menggunakan CPU.', 'Tamatkan proses itu.'], why: 'Tugas berjadual tersangkut. Menamatkannya mengelakkan pelayan dimulakan semula pada waktu pejabat.'
  });
  add('panas', 3, 'Bilik pelayan', 1, {
    ...mon, pick: (w, r, U, busy) => busy('BILIK') || !w.room.acA || !w.room.acB ? null : { lock: ['BILIK'] }, set: w => { w.room.temp = 34; w.room['ac' + w.room.ac] = false; }, subj: 'Suhu bilik pelayan 34°C', body: () => 'Amaran pemantauan. Suhu bilik pelayan meningkat dan melebihi had 27°C. Pelayan akan dimatikan sendiri pada 40°C.',
    ok: w => yes(w.room['ac' + w.room.ac], 'Suhu masih meningkat.'), fix: () => [['room.ac']], hint: ['Buka Pelayan, tab Bilik pelayan.', 'Unit penyaman udara yang digunakan telah berhenti.', 'Hidupkan unit sandaran, kemudian panggil kontraktor.'],
    why: 'Penyaman udara utama rosak. Unit sandaran memberi masa sementara kontraktor datang.'
  });
  add('ups', 3, 'Bilik pelayan', 3, {
    ...mon, pick: srvPick('UPS'), set: w => { w.room.upsOld = true; w.room.ups = 21; }, subj: 'Bateri UPS gagal ujian kendiri', body: () => 'Amaran pemantauan. Bateri UPS tinggal 21% kapasiti. Jika elektrik terputus, pelayan hanya bertahan dua minit.',
    ok: w => yes(!w.room.upsOld, 'Ujian kendiri UPS masih gagal.'), fix: () => [['buy', 'Bateri UPS'], ['room.ups']], hint: ['Semak Stor. Bateri UPS mungkin tiada.', 'Tempah bateri dan tunggu ia sampai.', 'Tukar bateri di bilik pelayan.'], why: 'Bateri UPS lazimnya perlu ditukar setiap tiga hingga lima tahun. Simpan sekurang-kurangnya satu dalam stor.'
  });
  add('webmati', 3, 'Laman web', 1, {
    pick: srvUser('WEB01'), set: w => { w.srv.WEB01.svc['Pelayan Web'] = false; }, chan: 'telefon', subj: 'Laman web syarikat tak boleh dibuka', body: () => 'Pelanggan telefon cakap laman web kita tak boleh buka. Saya cuba pun sama.',
    q: () => [['Apa mesejnya?', '"Sambungan ditolak".'], ['Dari luar pejabat pun gagal?', 'Ya, pelanggan pun tak boleh.']], ok: w => yes(IT.webOk(w), 'Laman web masih tak boleh dibuka.'), fix: () => [['srv.svc', 'WEB01', 'Pelayan Web']],
    hint: ['Laman web berada pada WEB01.', 'Baca log WEB01.', 'Mulakan semula perkhidmatan Pelayan Web.'], why: 'Perkhidmatan web berhenti. "Sambungan ditolak" bermakna pelayan dijumpai tetapi tiada yang mendengar.', dup: ['Pelanggan mengadu tak boleh jejak bungkusan.']
  });
  add('ssl', 3, 'Laman web', 1, {
    pick: srvUser('WEB01'), set: w => { w.srv.WEB01.cert = 0; }, subj: 'Laman web keluar amaran merah', body: () => 'Bila buka laman web kita, keluar "sambungan anda tidak selamat". Pelanggan takut nak isi borang.',
    q: () => [['Boleh teruskan juga ke laman itu?', 'Boleh kalau tekan lanjutan, tapi siapa nak buat macam tu.']], ok: w => yes(IT.webOk(w), 'Amaran merah masih ada.'), fix: () => [['srv.cert']],
    hint: ['Laman hidup tetapi pelayar tidak mempercayainya.', 'Lihat sijil SSL pada WEB01.', 'Perbaharui sijil SSL.'], why: 'Sijil SSL tamat tempoh. Pembaharuan automatik mengelakkan perkara ini berulang.', dup: ['Laman web kita kena godam ke? Ada amaran merah.']
  });
  add('webdns', 3, 'Laman web', 1, {
    pick: srvUser('WEB01'), set: w => { w.dns.www.val = '198.51.100.9'; }, subj: 'Laman web tunjuk halaman orang lain', body: () => 'Laman web syarikat keluar halaman "domain untuk dijual"! Apa dah jadi?',
    q: () => [['Alamat yang ditaip betul?', 'Betul, www.waubiru.example.'], since('Lepas orang pemasaran tukar tetapan domain semalam.')], ok: w => yes(IT.webOk(w), 'Masih keluar halaman yang salah.'), fix: () => [['dns.set', 'www', IT.WEBIP]],
    hint: ['WEB01 sihat. Ke mana nama www menunjuk?', 'Bandingkan rekod www dengan IP WEB01 dalam Pelayan.', `Betulkan rekod www kepada ${IT.WEBIP}.`], why: 'Rekod DNS awam ditukar kepada alamat lain. Pelawat dihantar ke pelayan yang salah.', dup: ['Kenapa laman web kita jadi iklan domain?']
  });
  add('bkpenuh', 3, 'Sandaran', 2, {
    ...mon, pick: srvPick('BK01'), set: w => { w.bk.disk[0] = w.bk.disk[1]; Object.assign(w.bk.jobs.DB01, { ok: false, msg: 'tiada ruang pada storan sandaran', last: 'Semalam' }); },
    subj: 'Sandaran DB01 gagal dua malam', body: () => 'Amaran pemantauan. Sandaran pangkalan data tidak berjaya selama 2 malam. Data dua hari berisiko hilang.',
    ok: w => yes(w.bk.jobs.DB01.ok, 'Sandaran DB01 masih gagal.'), fix: () => [['bk.prune'], ['bk.run', 'DB01']], hint: ['Buka Storan, tab Sandaran.', 'Ruang sandaran penuh.', 'Buang titik pulih lama, kemudian jalankan semula sandaran.'], why: 'Storan sandaran penuh. Tiket belum selesai sehingga sandaran betul-betul dijalankan semula dan berjaya.'
  });
  add('bkcred', 3, 'Sandaran', 2, {
    ...mon, pick: (w, r, U, busy) => { if (busy('BK01')) return null; return { j: r.pick(['MAIL01', 'DC01']), lock: ['BK01'] }; }, set: (w, c) => { Object.assign(w.bk.jobs[c.j], { ok: false, cred: false, msg: 'log masuk akaun servis ditolak', last: 'Semalam' }); },
    subj: (w, c) => `Sandaran ${c.j} gagal`, body: (w, c) => `Amaran pemantauan. Sandaran ${c.j} gagal malam tadi. Ralat: log masuk akaun servis ditolak.`,
    ok: (w, c) => yes(w.bk.jobs[c.j].ok, 'Sandaran masih gagal.'), fix: (w, c) => [['bk.cred', c.j], ['bk.run', c.j]], hint: ['Ruang mencukupi. Baca mesej ralatnya.', 'Kata laluan akaun servis telah bertukar.', 'Kemas kini kelayakan, kemudian jalankan semula.'], why: 'Kata laluan akaun servis ditukar tetapi sistem sandaran masih menyimpan yang lama.'
  });
  add('padam', 3, 'Fail', 2, {
    pick: (w, r, U, busy) => { const s = r.pick(['Umum', 'Jualan', 'Operasi'].filter(x => !busy('S:' + x))); if (!s) return null; const u = U(x => w.shares[s].groups.some(g => x.groups.includes(g))); return u && { u, s, lock: ['S:' + s] }; },
    set: (w, c) => { w.shares[c.s].bad = 'dipadam'; }, subj: 'Terpadam folder penting', body: (w, c) => `Saya terpadam folder dalam ${c.s}! Dalam tu ada kerja tiga bulan. Tolong, pengurus saya belum tahu.`,
    q: () => [['Bila dipadam?', 'Lebih kurang setengah jam lepas.'], ['Ada kerja hari ini dalam folder itu?', 'Tak ada, terakhir ubah semalam petang.']], ok: (w, c) => yes(!w.shares[c.s].bad, 'Folder masih kosong.'), fix: (w, c) => [['share.restore', c.s]],
    hint: ['Buka Storan, tab Fail dikongsi.', 'Folder itu ditanda dipadam. Sandaran FS01 berjaya pagi tadi.', 'Pulihkan folder daripada sandaran.'], why: 'Folder dipulihkan daripada sandaran malam tadi. Inilah sebab sandaran perlu dipantau setiap hari.'
  });
  add('akses', 3, 'Fail', 3, {
    pick: (w, r, U) => { const c = some(() => U(x => ['Jualan', 'Operasi'].includes(x.dept) && !x.groups.includes('G-Kewangan'))); return c && Object.assign(c, { s: 'Kewangan' }); }, set() {}, needAppr: true, appr: 'lulus',
    subj: 'Minta akses folder Kewangan', body: () => 'Saya perlu semak bajet jabatan dalam folder Kewangan untuk mesyuarat Khamis. Boleh buka akses?',
    q: () => [['Siapa pemilik folder itu?', 'Puan Lim Siew Ling, Pengurus Kewangan.'], ['Dia sudah setuju?', 'Saya dah beritahu dia. Boleh semak dengan dia.']],
    ok: (w, c) => yes(w.users[c.u].groups.includes('G-Kewangan'), 'Masih "akses ditolak".'), bad: (w, c, t) => t.appr === 'lulus' ? null : 'Akses folder sulit diberi tanpa kelulusan pemilik.',
    fix: (w, c) => [['#approve'], ['grp.add', c.u, 'G-Kewangan']], hint: ['Folder ini sulit. Kata-kata pemohon belum mencukupi.', 'Minta kelulusan pemilik folder dalam tiket.', 'Selepas lulus, tambah ke G-Kewangan.'], why: 'Pemilik data menentukan siapa boleh melihatnya. IT hanya melaksanakan dan merekodkan kelulusan.'
  });
  add('aksestolak', 3, 'Fail', 3, {
    pick: (w, r, U) => some(() => U(x => !['HR', 'Pengurusan'].includes(x.dept) && !x.groups.includes('G-HR'))), set() {}, needAppr: true, appr: 'tolak', approver: 'kavitha', reject: true,
    subj: 'Nak tengok folder HR', body: () => 'Boleh buka folder HR untuk saya? Nak tengok sesuatu sekejap saja. Tak perlu beritahu sesiapa.',
    q: () => [['Untuk tujuan apa?', 'Adalah, hal peribadi. Nak tahu gred gaji.'], ['Pengurus HR tahu?', 'Tak perlulah besar-besarkan.']],
    ok: (w, c) => yes(!w.users[c.u].groups.includes('G-HR'), ''), fix: () => [['#approve'], ['#reject']], hint: ['Folder HR mengandungi data peribadi kakitangan.', 'Minta kelulusan pemilik folder.', 'Pemilik menolak. Tolak permintaan ini.'], why: 'Data gaji ialah data peribadi. Pemilik folder menolak, jadi permintaan mesti ditolak walaupun pemohon rakan sekerja.'
  });
  add('tampal', 3, 'Pelayan', 2, {
    ...mon, pick: (w, r, U, busy) => { const s = r.pick(['ERP01', 'WEB01', 'FS01'].filter(x => !busy(x))); return s && { s, lock: [s] }; }, set: (w, c) => { w.srv[c.s].patch = 'kritikal'; w.srv[c.s].snap = false; },
    subj: (w, c) => `Kelemahan kritikal pada ${c.s}`, body: (w, c) => `Notis keselamatan. ${c.s} belum menerima kemas kini kritikal. Kemas kini memerlukan pelayan dimulakan semula selama 12 minit.`,
    ok: (w, c) => yes(w.srv[c.s].patch === 'terkini' || w.srv[c.s].plan, 'Imbasan masih menunjukkan kelemahan itu.'), fix: (w, c) => [['srv.snap', c.s], ['srv.plan', c.s]],
    hint: ['Kemas kini boleh merosakkan sesuatu. Sediakan jalan berundur.', 'Ambil snapshot dahulu.', 'Jadualkan kemas kini malam ini supaya pengguna tidak terputus.'], why: 'Snapshot dahulu, kemas kini di luar waktu pejabat. Itulah pengurusan perubahan yang baik.'
  });
  add('jam', 3, 'PC', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.pcs[P(w, c)].skew = 47; }, subj: 'ERP tolak log masuk saya', body: () => 'Kata laluan betul tapi ERP cakap "tiket keselamatan tidak sah". Orang lain okey.',
    q: () => [others('Saya seorang.'), ['Jam di bucu skrin betul?', 'Eh, lewat hampir sejam rupanya.']], ok: (w, c) => yes(!w.pcs[P(w, c)].skew, 'Masih "tiket keselamatan tidak sah".'), fix: (w, c) => [['pc.time', P(w, c)]],
    hint: ['Kata laluan bukan masalahnya.', 'Baca log PC pengguna.', 'Segerakkan jam PC.'], why: 'Log masuk domain menolak permintaan jika jam PC tersasar lebih lima minit.'
  });

  /* ===================== HARI 4: telefon, awan, e-mel, bangunan ===================== */
  const tel = (w, c) => w.users[c.u].ext;
  function phone(brk, fix, o) { return Object.assign({ pick: (w, r, U) => some(U), set: brk, fix, subj: 'Telefon meja tak berfungsi', ok: (w, c) => yes(IT.extReg(w, tel(w, c)), 'Telefon masih tak boleh guna.') }, o); }
  add('telkuasa', 4, 'Telefon', 3, phone((w, c) => { port(w, 'TEL-' + tel(w, c)).poe = false; }, (w, c) => [['port.poe', ...ref(w, 'TEL-' + tel(w, c))]], {
    body: () => 'Telefon meja saya gelap. Tak ada apa-apa pada skrin.', q: () => [['Kabel telefon tercabut?', 'Tak, kemas.'], ['PC awak ada internet?', 'Ada, PC okey.']],
    hint: ['Telefon meja mendapat kuasa daripada suis (PoE).', 'Cari port TEL sambungan itu pada suis aras.', 'Hidupkan PoE port itu.'], why: 'PoE pada port telefon dimatikan, jadi telefon tidak menerima kuasa.'
  }));
  add('telvlan', 4, 'Telefon', 3, phone((w, c) => { port(w, 'TEL-' + tel(w, c)).vlan = 10; }, (w, c) => [['port.vlan', ...ref(w, 'TEL-' + tel(w, c)), '20']], {
    body: () => 'Telefon hidup tapi tertulis "Tiada perkhidmatan". Tak boleh dail.', q: () => [['Baru pindah tempat?', 'Ya, minggu ni tukar meja.'], others('Tak.')],
    hint: ['Telefon ada kuasa tetapi tidak berdaftar.', 'Semak VLAN port telefon itu.', 'Tukar kepada VLAN 20 (Suara).'], why: 'Telefon berada pada VLAN Data, jadi ia tidak boleh mendaftar dengan PBX pada VLAN Suara.'
  }));
  add('telrosak', 4, 'Telefon', 4, phone((w, c) => { w.ext[tel(w, c)].hw = false; }, (w, c) => [['ext.new', tel(w, c)]], {
    body: () => 'Err, saya tertumpah kopi atas telefon meja. Skrinnya pecah lepas saya lap kuat sangat.', q: () => [['Butang lain masih berfungsi?', 'Tak ada satu pun.']],
    hint: ['Kerosakan fizikal.', 'Semak baki telefon dalam Stor.', 'Ganti telefon meja di lokasi.'], why: 'Perkakasan rosak. Sambungan dan mel suara kekal kerana disimpan dalam PBX.'
  }));
  add('telmaju', 4, 'Telefon', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.ext[tel(w, c)].fwd = '01x-555 0142'; }, subj: 'Telefon saya tak pernah berdering', body: () => 'Orang cakap mereka telefon saya tapi orang lain yang angkat. Telefon saya langsung tak bunyi.',
    q: () => [['Pernah tetapkan pemajuan panggilan?', 'Masa cuti minggu lepas, rasanya ada.'], ['Boleh dail keluar?', 'Boleh.']], ok: (w, c) => yes(!w.ext[tel(w, c)].fwd, 'Masih pergi ke nombor lain.'), fix: (w, c) => [['ext.fwd', tel(w, c)]],
    hint: ['Telefon boleh dail keluar, jadi ia berdaftar.', 'Lihat tetapan sambungan itu dalam Telefon.', 'Matikan pemajuan panggilan.'], why: 'Pemajuan panggilan semasa cuti tidak dimatikan.'
  });
  add('teltrunk', 4, 'Telefon', 1, {
    pick: srvUser('PBX01'), set: w => { w.pbx.trunk = false; }, subj: 'Tak boleh telefon pelanggan', body: () => 'Panggilan sesama pejabat boleh, tapi panggilan luar semua keluar nada sibuk. Pelanggan pun tak dapat masuk.',
    q: () => [others('Semua orang.'), ['Internet pejabat okey?', 'Okey.']], ok: w => yes(IT.trunkOk(w), 'Panggilan luar masih gagal.'), fix: () => [['pbx.trunk']],
    hint: ['Panggilan dalaman boleh, jadi PBX hidup.', 'Lihat tab Talian luar.', 'Daftar semula trunk SIP.'], why: 'Trunk SIP ialah talian yang menghubungkan PBX dengan rangkaian telefon awam. Pendaftarannya terputus.', dup: ['Pelanggan WhatsApp saya, cakap talian kita mati.', 'Tak boleh telefon pemandu lori.']
  });
  add('telsecret', 4, 'Telefon', 1, {
    pick: srvUser('PBX01'), set: w => { w.pbx.trunk = false; w.pbx.secret = false; }, subj: 'Talian luar mati sejak pagi', body: () => 'Semua panggilan luar gagal. Penyedia telefon ada hantar e-mel semalam pasal tukar kata laluan, tapi saya tak faham.',
    q: () => [others('Semua orang.'), ['E-mel itu cakap apa?', 'Kata laluan trunk akan ditukar atas sebab keselamatan.']], ok: w => yes(IT.trunkOk(w), 'Panggilan luar masih gagal.'), fix: () => [['pbx.secret'], ['pbx.trunk']],
    hint: ['Cuba daftar semula trunk dan baca ralatnya.', 'Ralat 401 bermakna kata laluan ditolak.', 'Dapatkan kata laluan baharu, kemudian daftar semula trunk.'], why: 'Penyedia menukar kata laluan trunk. PBX masih menggunakan yang lama.', dup: ['Hotline kita mati ke?']
  });
  add('telmenu', 4, 'Telefon', 2, {
    pick: (w, r, U, busy) => busy('PBXMODE') ? null : { u: busy('u:rohana') || !w.users.rohana.active ? null : 'rohana', lock: ['PBXMODE'] }, set: w => { w.pbx.mode = 'Cuti umum'; }, subj: 'Pelanggan dengar mesej cuti', body: () => 'Pelanggan cakap bila telefon talian utama, mesin jawab "pejabat tutup sempena cuti umum". Kita buka hari ni!',
    q: () => [since('Rasanya sejak cuti minggu lepas.'), ['Telefon di meja depan berdering?', 'Tak pernah langsung hari ni.']], ok: w => yes(w.pbx.mode === 'Waktu pejabat', 'Mesej cuti masih dimainkan.'), fix: () => [['pbx.mode', 'Waktu pejabat']],
    hint: ['Trunk hidup, cuma mesejnya salah.', 'Lihat tab Menu suara.', 'Tukar kepada Waktu pejabat.'], why: 'Menu suara cuti tidak dikembalikan selepas cuti umum.'
  });
  add('telkumpulan', 4, 'Telefon', 3, {
    pick: (w, r, U, busy) => { if (busy('RING')) return null; const c = some(() => U(x => ['syafiq', 'anita', 'wani'].includes(x.id))); return c && Object.assign(c, { lock: ['RING'] }); },
    set: (w, c) => { const g = w.pbx.rings['Khidmat Pelanggan']; w.pbx.rings['Khidmat Pelanggan'] = g.filter(e => e !== tel(w, c)); }, subj: 'Panggilan khidmat pelanggan tak masuk pada saya', body: () => 'Kawan sepasukan saya sibuk angkat panggilan, tapi telefon saya senyap. Sambungan terus ke saya okey.',
    q: () => [['Kalau orang dail sambungan awak terus?', 'Berdering macam biasa.']], ok: (w, c) => yes(w.pbx.rings['Khidmat Pelanggan'].includes(tel(w, c)), 'Masih senyap.'), fix: (w, c) => [['ring.add', 'Khidmat Pelanggan', tel(w, c)]],
    hint: ['Telefonnya baik. Cuma panggilan kumpulan yang tidak sampai.', 'Lihat tab Kumpulan dering.', 'Tambah sambungan itu ke Khidmat Pelanggan.'], why: 'Sambungan itu tiada dalam kumpulan dering, jadi panggilan talian khidmat tidak dihantar kepadanya.'
  });
  add('telsuara', 4, 'Telefon', 2, {
    pick: srvUser('QOS'), set: w => { w.net.qos = false; }, subj: 'Suara putus-putus dalam panggilan', body: () => 'Setiap panggilan bunyi macam robot. Pelanggan minta saya ulang tiga kali.', q: () => [others('Ya, semua yang guna telefon meja.'), ['Internet perlahan?', 'Tak, biasa saja.']],
    ok: w => yes(w.net.qos, 'Suara masih macam robot.'), fix: () => [['fw.qos']], hint: ['Panggilan bersambung tetapi kualitinya teruk.', 'Suara perlu didahulukan berbanding muat turun. Lihat tab Tembok api.', 'Hidupkan keutamaan suara (QoS).'], why: 'Tanpa QoS, paket suara beratur bersama trafik lain dan sampai lewat.'
  });
  add('telpin', 4, 'Telefon', 4, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.ext[tel(w, c)].pin = false; }, subj: 'Lupa PIN mel suara', body: () => 'Ada tujuh mesej suara tapi saya lupa PIN.', q: (w, c) => [['Sambungan berapa?', tel(w, c)]],
    ok: (w, c) => yes(w.ext[tel(w, c)].pin, 'PIN masih salah.'), fix: (w, c) => [['ext.pin', tel(w, c)]], hint: ['Buka sambungan itu dalam Telefon.', 'Lihat status PIN.', 'Tetapkan semula PIN.'], why: 'PIN sementara membolehkan pengguna menetapkan PIN sendiri.'
  });
  add('telfraud', 4, 'Keselamatan', 1, {
    ...mon, pick: (w, r, U, busy) => { if (busy('FRAUD')) return null; const u = U(x => x.dept !== 'Pengurusan'); return u && { x: w.users[u].ext, lock: ['FRAUD', 'u:' + u] }; }, set: (w, c) => { w.ext[c.x].leak = true; w.pbx.fraud = c.x; w.pbx.intl = true; },
    subj: 'Bil telefon luar biasa malam tadi', body: () => 'Amaran penyedia telefon. 61 panggilan antarabangsa dibuat dari pejabat anda antara 02:10 dan 04:40. Anggaran kos RM 2,870.',
    ok: (w, c) => all([!w.ext[c.x].leak, 'Sambungan yang bocor masih boleh digunakan dari luar.'], [!w.pbx.intl, 'Panggilan antarabangsa masih terbuka.']), fix: (w, c) => [['ext.secret', c.x], ['pbx.intl']],
    hint: ['Buka Telefon, tab Rekod panggilan.', 'Cari sambungan yang membuat panggilan pada pukul 2 pagi.', 'Tukar kata laluan SIP sambungan itu dan sekat panggilan antarabangsa.'], why: 'Kata laluan SIP yang lemah diteka dari internet. Penjenayah menjual minit panggilan melalui PBX syarikat.'
  });
  add('awanbocor', 4, 'Awan', 1, {
    ...mon, pick: (w, r, U, busy) => { const f = r.pick(['Gaji 2026', 'Kontrak Pelanggan', 'Penyata Bank'].filter(x => !busy('C:' + x))); return f && { f, lock: ['C:' + f] }; }, set: (w, c) => { w.cloud.folders[c.f].link = 'awam'; },
    subj: 'Folder sulit terbuka kepada umum', body: (w, c) => `Imbasan keselamatan menemui folder "${c.f}" dengan pautan awam. Sesiapa di internet boleh membacanya tanpa log masuk.`,
    ok: (w, c) => yes(w.cloud.folders[c.f].link !== 'awam', 'Pautan awam masih aktif.'), fix: (w, c) => [['cloud.link', c.f, 'peribadi']], hint: ['Buka Storan, tab Awan.', 'Lihat jenis pautan folder itu.', 'Tukar kepada peribadi.'], why: 'Storan awan awam selamat hanya jika tetapan perkongsian betul. Data sulit tidak boleh menggunakan pautan awam.'
  });
  add('awanluar', 4, 'Awan', 3, {
    pick: (w, r, U, busy) => { const f = 'Kontrak Pelanggan'; return busy('C:' + f) ? null : Object.assign(some(() => U(x => x.dept === 'Jualan')) || { u: null }, { f, m: 'peguam@firmarekaan.example', lock: ['C:' + f] }); }, set: (w, c) => { w.cloud.folders[c.f].guests = []; },
    subj: 'Kongsi folder dengan peguam luar', body: (w, c) => `Peguam luar kita (${c.m}) perlu baca folder "${c.f}" minggu ni. Boleh buat pautan awam supaya senang?`,
    q: () => [['Kenapa perlu pautan awam?', 'Tak semestinya, asalkan dia boleh buka.'], ['Dia seorang sahaja?', 'Ya, seorang.']], ok: (w, c) => yes(w.cloud.folders[c.f].guests.includes(c.m) || w.cloud.folders[c.f].link === 'awam', 'Peguam kata masih tak boleh buka.'),
    bad: (w, c) => w.cloud.folders[c.f].link === 'awam' ? 'Folder kontrak dibuka kepada seluruh internet untuk seorang penerima.' : null,
    fix: (w, c) => [['cloud.invite', c.f, c.m]], hint: ['Folder ini sulit. Pautan awam bukan jawapannya.', 'Jemput seorang tetamu mengikut e-mel.', 'Salin alamat peguam ke dalam kotak jemput tetamu.'], why: 'Jemputan bernama memberi akses kepada seorang sahaja dan tamat sendiri selepas 14 hari.'
  });
  add('awanpenuh', 4, 'Awan', 2, {
    pick: srvUser('AWAN'), set: w => { w.cloud.used = w.cloud.size; w.cloud.ver = Math.max(w.cloud.ver, 640); }, subj: 'Storan awan penuh', body: () => 'Muat naik ke awan gagal, tertulis "kuota penuh". Kempen kita bermula petang ni.', q: () => [others('Ya, seluruh pasukan.'), ['Ada padam fail lama?', 'Dah padam, tapi ruang tak berubah.']],
    ok: w => yes(w.cloud.used < w.cloud.size * 0.985, 'Masih "kuota penuh".'), fix: () => [['cloud.purge']], hint: ['Buka Storan, tab Awan.', 'Berapa banyak ruang digunakan oleh versi lama?', 'Buang versi lama. Naik taraf kuota juga boleh tetapi berbayar.'], why: 'Versi lama fail masih mengambil ruang walaupun fail sudah dipadam.'
  });
  add('awantoken', 4, 'Awan', 2, {
    pick: srvUser('AWANT'), set: w => { w.cloud.token = false; }, subj: 'Fail tak bersegerak ke awan', body: () => 'Fail yang saya simpan pagi ni tak muncul di awan. Orang lapangan masih nampak versi semalam.', q: () => [others('Ya, semua folder.'), ['Ada mesej ralat?', '"Kelayakan tamat tempoh".']],
    ok: w => yes(w.cloud.token, 'Masih versi semalam.'), fix: () => [['cloud.token']], hint: ['Ruang mencukupi. Penyegerakan yang berhenti.', 'Lihat status token dalam tab Awan.', 'Perbaharui token penyegerakan.'], why: 'Token yang digunakan oleh penyegerak tamat tempoh.', dup: ['Jadual dalam awan tak dikemas kini.']
  });
  add('awanversi', 4, 'Awan', 3, {
    pick: (w, r, U, busy) => { const f = 'Jadual Penghantaran'; return busy('C:' + f) ? null : Object.assign(some(() => U(x => ['Operasi', 'Gudang'].includes(x.dept))) || { u: null }, { f, lock: ['C:' + f] }); }, set: (w, c) => { w.cloud.folders[c.f].bad = 'ditulis ganti'; },
    subj: 'Fail ditulis ganti', body: (w, c) => `Ada orang simpan fail kosong menggantikan ${c.f} dalam awan. Jadual minggu depan hilang.`, q: () => [['Semalam masih elok?', 'Ya, semalam petang elok.']],
    ok: (w, c) => yes(!w.cloud.folders[c.f].bad, 'Jadual masih kosong.'), fix: (w, c) => [['cloud.old', c.f]], hint: ['Storan awan menyimpan versi lama.', 'Cari folder itu dalam tab Awan.', 'Pulihkan versi semalam.'], why: 'Sejarah versi awan lebih cepat daripada memulihkan sandaran penuh.'
  });
  const mailIn = (w, o) => { const m = Object.assign({ id: w.mail.seq++ }, o); w.mail.quar.push(m); return m.id; };
  add('kuarantin', 4, 'E-mel', 3, {
    pick: (w, r, U) => some(U), subj: 'E-mel pembekal tak sampai', body: () => 'Pembekal kata dah hantar invois dua kali. Saya semak peti masuk dan spam, tak ada.',
    set: (w, c) => { c.m = mailIn(w, { from: 'akaun@kertasmaju.example', to: c.u, subj: 'Invois INV-2291 Disember', spf: 'lulus', link: 'Tiada pautan', file: 'INV-2291.pdf', why: 'Lampiran daripada penghantar baharu' }); },
    q: () => [['Alamat e-mel pembekal?', 'akaun@kertasmaju.example. Memang kami berurusan dengan mereka.']], ok: (w, c, S) => yes(S.freed.includes(c.m), 'Masih tak sampai.'), fix: (w, c) => [['mail.free', c.m]],
    hint: ['E-mel mungkin ditahan penapis.', 'Buka E-mel, tab Kuarantin, dan semak penghantar.', 'Penghantar sah dan SPF lulus. Lepaskan.'], why: 'Penapis menahan lampiran daripada penghantar baharu. Semak penghantar dan SPF sebelum melepaskan.'
  });
  add('pancing', 4, 'Keselamatan', 2, {
    pick: (w, r, U) => some(U), subj: 'Lepaskan e-mel bank saya', body: () => 'Bank hantar e-mel penting tapi IT tahan. Katanya akaun syarikat akan dibekukan hari ini. Tolong lepaskan segera!',
    set: (w, c) => { c.m = mailIn(w, { from: 'amaran@bank-pengesahan-segera.example', to: c.u, subj: 'SEGERA: akaun anda akan dibekukan', spf: 'gagal', link: 'http://198.51.100.77/log-masuk', file: 'Tiada', why: 'Pautan ke alamat dalam senarai ancaman', evil: true }); },
    reject: true, q: () => [['Biasa terima e-mel daripada alamat itu?', 'Tak pernah pula, tapi ada logo bank.'], ['Dah tekan apa-apa pautan?', 'Belum, sebab tak sampai.']],
    ok: (w, c) => yes(!w.mail.quar.some(m => m.id === c.m) , 'E-mel itu masih dalam kuarantin. Padam dan sekat penghantarnya dahulu.'), fix: (w, c) => [['mail.del', c.m], ['#reject']],
    hint: ['Jangan lepaskan sebelum menyemak.', 'Lihat alamat penghantar, SPF dan pautan.', 'Padam dan sekat penghantar, kemudian tolak permintaan ini.'], why: 'E-mel pancingan: domain meniru bank, SPF gagal, pautan terus ke IP dan ugutan segera.'
  });
  add('petipenuh', 4, 'E-mel', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { const m = w.users[c.u].mail; m.used = m.quota; }, subj: 'Tak boleh terima e-mel', body: () => 'Orang kata e-mel mereka kepada saya melantun balik. Saya masih boleh baca yang lama.', q: () => [['Mesej lantunan itu cakap apa?', '"Mailbox full".']],
    ok: (w, c) => yes(w.users[c.u].mail.used < w.users[c.u].mail.quota, 'Masih melantun.'), fix: (w, c) => [['mail.quota', c.u]], hint: ['Semak saiz peti mel pengguna.', 'Buka E-mel, tab Peti mel.', 'Tambah kuota.'], why: 'Peti mel mencapai kuota, jadi pelayan menolak e-mel baharu.'
  });
  add('melmati', 4, 'E-mel', 1, {
    pick: srvUser('MAIL01'), set: w => { w.srv.MAIL01.svc['Penghantaran E-mel'] = false; w.mail.queue = 418; }, subj: 'E-mel tak keluar dan tak masuk', body: () => 'Dari pagi tak ada satu e-mel pun masuk. Yang saya hantar pun tersekat dalam Outbox.', q: () => [others('Semua orang.'), ['Internet okey?', 'Okey.']],
    ok: w => yes(IT.mailOk(w), 'Outbox masih tersekat.'), fix: () => [['srv.svc', 'MAIL01', 'Penghantaran E-mel']], hint: ['Internet baik, jadi lihat pelayan e-mel.', 'Giliran e-mel meningkat. Baca log MAIL01.', 'Mulakan semula Penghantaran E-mel.'], why: 'Perkhidmatan penghantaran berhenti. E-mel tidak hilang, ia menunggu dalam giliran.', dup: ['E-mel saya tak keluar.', 'Pelanggan kata belum terima sebut harga.']
  });
  add('spf', 4, 'E-mel', 2, {
    pick: srvUser('SPF'), set: w => { w.dns.spf.val = 'v=spf1 ip4:198.51.100.40 -all'; }, subj: 'E-mel kita masuk spam pelanggan', body: () => 'Tiga pelanggan kata e-mel kita masuk folder spam mereka. Minggu lepas tak macam ni.', q: () => [since('Lepas pelayan e-mel ditukar hujung minggu lepas.'), others('Ya, seluruh pasukan jualan.')],
    ok: w => yes(w.dns.spf.val.replace(/\s+/g, ' ') === IT.SPF, 'Masih masuk spam.'), fix: () => [['dns.set', 'spf', IT.SPF]],
    hint: ['Penerima menyemak siapa yang dibenarkan menghantar bagi pihak domain kita.', 'Dalam Rangkaian, tab IP dan DNS, bandingkan IP dalam rekod spf dengan rekod mail.', 'Tukar spf kepada: ' + IT.SPF], why: 'Rekod SPF masih menyenaraikan IP pelayan lama, jadi penerima menganggap e-mel kita palsu.'
  });
  add('kad', 4, 'Bangunan', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.users[c.u].card.on = false; }, subj: 'Kad pintu tak berfungsi', body: () => 'Kad saya bunyi tit tit merah. Terpaksa tunggu orang buka pintu setiap kali.', q: () => [others('Tak, kad orang lain okey.')],
    ok: (w, c) => yes(w.users[c.u].card.on, 'Masih merah.'), fix: (w, c) => [['card.on', c.u]], hint: ['Orang lain boleh, jadi pintunya baik.', 'Buka Bangunan, tab Kad akses.', 'Aktifkan kad.'], why: 'Kad dinyahaktifkan dalam sistem akses.'
  });
  function gear(kind, ids, okf, act, subj, body, why) {
    return { pick: (w, r, U, busy) => { const id = r.pick(Object.keys(w[ids]).filter(x => !busy(x))); if (!id) return null; return { id, p: r.int(2), lock: [id] }; }, ...mon,
      set: (w, c) => { if (c.p) port(w, c.id).poe = false; else w[ids][c.id].hang = true; }, subj: (w, c) => `${c.id} ${subj}`, body: (w, c) => `${c.id} ${body}`,
      ok: (w, c) => yes(okf(w, c.id), `${c.id} masih luar talian.`), fix: (w, c) => c.p ? [['port.poe', ...ref(w, c.id)]] : [[act, c.id]],
      hint: ['Buka Bangunan dan lihat peranti itu.', 'Adakah ia menerima kuasa? Semak PoE pada port suis.', 'Hidupkan PoE jika mati. Jika tidak, mulakan semula peranti.'], why };
  }
  add('kamera', 4, 'Bangunan', 3, gear('cam', 'cams', IT.camOk, 'cam.restart', 'tiada gambar', 'berhenti menghantar gambar kepada perakam. Pengawal keselamatan memerlukan rakaman ini.', 'Kamera IP bergantung pada PoE dan rangkaian, sama seperti telefon meja.'));
  add('pintu', 4, 'Bangunan', 2, gear('door', 'doors', IT.doorOk, 'door.restart', 'tidak membaca kad', 'tidak bertindak balas. Kakitangan beratur di luar.', 'Pengawal pintu ialah peranti rangkaian. Semak kuasa dan sambungannya dahulu.'));
  add('nvr', 4, 'Bangunan', 3, {
    ...mon, pick: srvPick('NVR'), set: w => { w.nvr.keep = 60; w.nvr.disk[0] = w.nvr.disk[1]; }, subj: 'Perakam CCTV penuh', body: () => 'Amaran pemantauan. Perakam CCTV berhenti merakam kerana cakera penuh. Polisi syarikat memerlukan simpanan 30 hari.',
    ok: w => yes(!IT.full(w.nvr.disk), 'Perakam masih penuh.'), fix: () => [['nvr.keep', '30']], hint: ['Buka Bangunan, tab Pintu dan CCTV.', 'Rakaman disimpan lebih lama daripada polisi.', 'Tetapkan 30 hari. Jangan kurang daripada polisi.'], why: 'Tempoh simpanan ditetapkan 60 hari, dua kali ganda polisi.'
  });

  /* ===================== HARI 5: kes besar ===================== */
  add('baharu', 5, 'Kakitangan', 2, {
    pick: (w, r, U, busy) => { const h = IT.HIRES[w.hireNext]; return !h || busy('HIRE') || busy('u:kavitha') || !w.users.kavitha.active ? null : { u: 'kavitha', h: h[0], lock: ['HIRE'] }; },
    set: (w, c) => { w.hires.push(IT.HIRES[w.hireNext++]); }, subj: 'Kakitangan baharu mula hari ini', body: (w, c) => { const h = w.hires.find(x => x[0] === c.h); return `${h[1]} (${h[3]}, jabatan ${h[2]}, ${IT.FLOORS[h[4]]}) mula kerja hari ini. Mohon sediakan akaun, kumpulan jabatan, lesen Pejabat Suite, kad akses dan laptop.`; },
    q: () => [['Perlu VPN?', 'Tak perlu buat masa ini.'], ['Akses folder lain?', 'Folder jabatan dia sahaja.']],
    ok: (w, c) => { const x = w.users[c.h], h = w.hires.find(y => y[0] === c.h); return all([x, 'Dia belum ada akaun.'], [x && x.groups.includes(IT.GROUP[h[2]]), 'Dia tak boleh buka folder jabatan.'], [x && x.lic, 'Pejabat Suite dia minta lesen.'], [x && x.card.on, 'Kad pintu dia tak berfungsi.'], [x && x.pc, 'Dia belum ada laptop.']); },
    fix: (w, c) => { const h = w.hires.find(y => y[0] === c.h); return [['acc.new', c.h], ['grp.add', c.h, IT.GROUP[h[2]]], ['lic.give', c.h], ['card.on', c.h], ['pc.deploy', c.h]]; },
    hint: ['Mula di Akaun. Nama kakitangan baharu ada di atas senarai.', 'Selepas akaun dicipta, buka profilnya untuk kumpulan dan lesen.', 'Lengkapkan lima perkara: akaun, kumpulan, lesen, kad dan laptop.'], why: 'Senarai semak kakitangan baharu memastikan tiada langkah tertinggal dan tiada akses berlebihan.'
  });
  add('berhenti', 5, 'Kakitangan', 1, {
    pick: (w, r, U, busy) => { if (busy('u:kavitha') || !w.users.kavitha.active || Object.values(w.users).filter(u => u.active).length < 17) return null; const x = U(u => !Object.values(IT.MANAGER).includes(u.id) && !['rohana', 'izzati', 'suraya'].includes(u.id)); return x && { u: 'kavitha', x, lock: ['u:' + x] }; },
    set: (w, c) => { w.users[c.x].session = true; }, subj: 'Kakitangan berhenti, tutup akses hari ini', body: (w, c) => `Hari ini hari terakhir ${w.users[c.x].name}. Mohon tutup akaun, batalkan kad akses dan majukan e-melnya kepada pengurus jabatan (${w.users[IT.MANAGER[w.users[c.x].dept]].name}).`,
    q: () => [['Perlu padam data dia?', 'Jangan padam. Majukan e-mel sahaja.'], ['Pukul berapa?', 'Sekarang. Dia sudah pulangkan laptop.']],
    ok: (w, c) => { const x = w.users[c.x]; return all([!x.active, 'Akaunnya masih boleh log masuk.'], [!x.card.on, 'Kad aksesnya masih boleh buka pintu.'], [x.mail.fwd === IT.MANAGER[x.dept], 'E-melnya belum sampai kepada pengurus.']); },
    fix: (w, c) => [['acc.off', c.x], ['card.off', c.x], ['mail.fwd', c.x, IT.MANAGER[w.users[c.x].dept]]], hint: ['Tiga perkara: akaun, kad dan e-mel.', 'Akaun ada butang Lumpuhkan. Kad ada dalam Bangunan.', 'Pemajuan e-mel ditetapkan dalam E-mel, tab Peti mel.'], why: 'Akaun bekas pekerja yang masih aktif ialah punca kebocoran yang biasa. Lumpuhkan, jangan padam, supaya rekod kekal.'
  });
  add('malware', 5, 'Keselamatan', 1, {
    pick: (w, r, U) => some(U), set: (w, c) => { const p = w.pcs[P(w, c)]; p.bad = true; p.procs = [{ n: 'invois_terkini.exe', cpu: 24, net: 3 }]; p.cpu = 36; }, subj: 'Tetingkap pelik lepas buka lampiran', body: () => 'Saya buka lampiran invois tadi, tetingkap hitam keluar sekejap lepas tu hilang. Sekarang PC rasa pelik. Saya buat salah ke?',
    q: () => [['Lampiran daripada siapa?', 'Tak kenal. Saya ingat pembekal.'], ['Ada masukkan kata laluan di mana-mana?', 'Tak ada.']],
    ok: (w, c) => { const p = w.pcs[P(w, c)]; return all([!p.bad, 'Proses pelik itu masih muncul.'], [!p.iso, 'PC saya masih tiada rangkaian.']); }, fix: (w, c) => [['pc.iso', P(w, c)], ['pc.scan', P(w, c)], ['pc.join', P(w, c)]],
    hint: ['Hentikan ia daripada merebak dahulu.', 'Asingkan PC, kemudian imbas.', 'Selepas bersih, sambung semula PC.'], why: 'Asingkan, bersihkan, kemudian sambung semula. Jika diimbas semasa bersambung, malware dimuat turun semula.'
  });
  add('majuluar', 5, 'Keselamatan', 1, {
    ...mon, pick: (w, r, U) => { const u = U(x => x.dept === 'Kewangan'); return u && { x: u, sec: [u], lock: ['u:' + u] }; }, set: (w, c) => { const x = w.users[c.x]; x.mail.fwd = 'peti882@luar.example'; x.stolen = true; x.session = true; x.login = 'Negara luar, 03:12'; },
    subj: 'Log masuk pelik pada akaun Kewangan', body: (w, c) => `Amaran keselamatan. ${w.users[c.x].name} log masuk dari luar negara pada 03:12, dan satu peraturan pemajuan e-mel baharu dicipta seminit kemudian.`,
    ok: (w, c) => { const x = w.users[c.x]; return all([!x.stolen, 'Kata laluan yang dicuri masih sah.'], [!x.session, 'Sesi penyerang masih aktif.'], [!x.mail.fwd, 'E-mel masih dimajukan ke luar.']); },
    fix: (w, c) => [['acc.reset', c.x], ['acc.kill', c.x], ['mail.nofwd', c.x]], hint: ['Akaun ini telah diceroboh. Tutup semua jalan masuk.', 'Tukar kata laluan dan tamatkan semua sesi dalam Akaun.', 'Buang pemajuan e-mel dalam E-mel, tab Peti mel.'], why: 'Menukar kata laluan sahaja tidak cukup. Sesi lama dan peraturan pemajuan membolehkan penyerang terus membaca e-mel invois.'
  });
  add('tebusan', 5, 'Insiden besar', 1, {
    chan: 'telefon', pick: (w, r, U, busy) => { if (busy('FS01') || busy('BK01') || !w.bk.jobs.FS01.cred) return null; const s = r.pick(['Umum', 'Operasi', 'Jualan'].filter(x => !busy('S:' + x))); const u = U(); const x = U(v => v.id !== u); return s && x && { u, x, s, lock: ['S:' + s, 'u:' + x] }; },
    set: (w, c) => { const p = w.users[c.x].pc; w.outbreak = p; Object.assign(w.pcs[p], { bad: true, cpu: 91, procs: [{ n: 'kunci_fail.exe', cpu: 80, net: 40 }] }); w.shares[c.s].bad = 'dienkripsi'; },
    subj: 'Fail bertukar nama, ada nota tebusan', body: (w, c) => `Semua fail dalam folder ${c.s} bertukar jadi .TERKUNCI! Ada nota minta bayar 2 Bitcoin. Tolong cepat!`,
    q: () => [['Fail itu berubah sendiri?', 'Ya, satu demi satu depan mata saya.'], ['Siapa yang mengubahnya?', 'Entah, nama pengubah bukan saya.'], ['Ada sesiapa bayar?', 'Belum. Patut bayar ke?']],
    ok: (w, c) => { const p = w.users[c.x].pc; return all([!w.outbreak || w.pcs[p].iso, 'Fail masih dikunci satu demi satu!'], [!w.shares[c.s].bad, 'Fail kami masih .TERKUNCI.'], [!w.pcs[p].bad, 'Imbasan masih menemui kunci_fail.exe.']); },
    fix: (w, c) => { const p = w.users[c.x].pc; return [['pc.iso', p], ['pc.scan', p], ['share.restore', c.s], ['pc.join', p]]; },
    hint: ['Cari PC yang menjalankan enkripsi. Buka Keselamatan.', 'Asingkan PC itu dahulu, baru pulihkan. Jika tidak, fail dikunci semula.', 'Bersihkan PC, kemudian pulihkan folder daripada sandaran. Jangan bayar tebusan.'], why: 'Urutan penting: bendung, bersihkan, pulihkan. Sandaran yang diuji menjadikan tebusan tidak perlu dibayar.', dup: ['Fail saya semua ikon putih, tak boleh buka!', 'Apa maksud .TERKUNCI ni?']
  });
  add('elektrik', 5, 'Insiden besar', 1, {
    chan: 'telefon', pick: (w, r, U, busy) => { if (['ERP01', 'DB01', 'MAIL01', 'WAN'].some(busy)) return null; const c = some(U); return c && Object.assign(c, { lock: ['ERP01', 'DB01', 'MAIL01', 'WAN'] }); },
    set: w => { w.srv.DB01.svc['Pangkalan Data'] = false; w.srv.ERP01.on = false; w.srv.MAIL01.svc['Penghantaran E-mel'] = false; w.net.isp[w.net.wan].hang = true; },
    subj: 'Semua sistem mati selepas elektrik terputus', body: () => 'Elektrik terputus dua minit tadi. Sekarang elektrik dah ada, tapi internet, ERP dan e-mel semua mati!',
    q: () => [['PC hidup semula?', 'PC dah hidup.'], ['Folder dikongsi boleh?', 'Boleh, yang lain tak.']],
    ok: w => all([IT.wan(w), 'Internet masih tiada.'], [IT.erpOk(w), 'ERP masih mati.'], [IT.mailOk(w), 'E-mel masih tersekat.']), fix: w => [['isp.modem', w.net.wan], ['srv.svc', 'DB01', 'Pangkalan Data'], ['srv.boot', 'ERP01'], ['srv.svc', 'MAIL01', 'Penghantaran E-mel']],
    hint: ['Beberapa perkara rosak serentak. Gunakan papan status di Pejabat.', 'Pulihkan internet dan pangkalan data dahulu kerana sistem lain bergantung padanya.', 'Modem, Pangkalan Data pada DB01, pelayan ERP01, kemudian Penghantaran E-mel pada MAIL01.'], why: 'Selepas gangguan kuasa, pulihkan mengikut kebergantungan: rangkaian, pangkalan data, aplikasi, kemudian e-mel.', dup: ['Internet belum ada lagi.', 'ERP mati, kami tak boleh kerja.']
  });
  add('lesen', 5, 'Akaun', 4, {
    pick: (w, r, U) => some(() => U(x => x.lic)), set: (w, c) => { w.users[c.u].lic = false; }, subj: 'Pejabat Suite minta aktifkan', body: () => 'Dokumen saya jadi "baca sahaja". Pejabat Suite tulis lesen tidak dijumpai.', q: () => [others('Tak.')],
    ok: (w, c) => yes(w.users[c.u].lic, 'Masih baca sahaja.'), fix: (w, c) => w.licFree > 0 ? [['lic.give', c.u]] : [['lic.buy'], ['lic.give', c.u]], hint: ['Lihat lesen dalam profil pengguna.', 'Semak baki lesen bebas.', 'Beri lesen. Jika habis, ambil semula daripada akaun yang tidak aktif atau beli.'], why: 'Lesen terlucut daripada akaun ini. Ambil semula lesen bekas pekerja sebelum membeli yang baharu.'
  });

  /* ===================== KEROSAKAN FIZIKAL =====================
     Simptomnya sengaja serupa dengan tiket lain. Puncanya hanya jelas selepas log dibaca atau peranti diperiksa. */
  const onPc = (brk, chk, msg, act, o) => Object.assign({ pick: (w, r, U) => some(U), set: (w, c) => brk(w.pcs[P(w, c)]), ok: (w, c) => yes(chk(w.pcs[P(w, c)]), msg), fix: (w, c) => [[act, P(w, c)]] }, o);
  add('kabelkuasa', 1, 'PC', 2, onPc(p => { p.loose = true; p.on = false; }, p => p.on, 'Masih mati.', 'pc.plug', {
    subj: 'PC tak hidup langsung', body: () => 'Saya tekan butang kuasa, tak ada lampu dan tak ada bunyi. Semalam elok saja.',
    q: () => [['Plag dan suis dinding hidup?', 'Hidup. Lampu meja di soket sama menyala.'], ['Ada bau hangus atau bunyi sebelum mati?', 'Tak ada. Cuma saya tolak PC ke dinding sikit semalam sebab nak luaskan meja.']],
    hint: ['PC tidak boleh dicapai dari jauh. Pergi periksa.', 'Lihat belakang PC sebelum menukar apa-apa barang.', 'Kabel kuasanya longgar. Kemaskan sahaja, bekalan kuasa tidak rosak.'],
    why: 'Kabel kuasa tercabut separuh apabila PC ditolak ke dinding. Simptomnya sama dengan bekalan kuasa rosak, jadi periksa kabel dahulu sebelum menukar barang RM 260.'
  }));
  add('skrinhitam', 1, 'PC', 3, onPc(p => { p.noVideo = true; }, p => !p.noVideo, 'Masih "Tiada isyarat".', 'pc.video', {
    subj: 'Skrin gelap, tulis "Tiada isyarat"', body: () => 'Monitor saya hitam. Ada tulisan "Tiada isyarat" melompat-lompat. Lampu PC menyala macam biasa.',
    q: () => [['Lampu monitor menyala?', 'Menyala, warna kuning.'], ['Ada alih monitor?', 'Ada, saya pusingkan sikit untuk tunjuk pada kawan.']],
    hint: ['PC hidup dan boleh dicapai dari jauh. Masalahnya antara PC dan monitor.', 'Pergi periksa sambungan di belakang PC.', 'Kemaskan kabel video. Monitor tidak perlu diganti.'],
    why: '"Tiada isyarat" bermakna monitor sihat tetapi tidak menerima gambar. Kabel video longgar semasa monitor dipusingkan.'
  }));
  add('kipas', 1, 'PC', 3, onPc(p => { p.hot = true; p.cpu = 74; }, p => !p.hot, 'Kipas masih bising dan PC masih lembap.', 'pc.fan', {
    subj: 'PC lembap dan bunyi macam kapal terbang', body: () => 'PC saya bunyi kuat sangat dan makin lama makin lembap. Bahagian belakang rasa panas.',
    q: () => [since('Makin teruk sebulan ini.'), restart, ['PC diletakkan di mana?', 'Bawah meja, dekat dengan karpet.']],
    hint: ['Tiada proses pelik, jadi ini bukan masalah program.', 'Baca log PC dan lihat suhu CPU.', 'Bersihkan habuk pada kipas penyejuk di lokasi.'],
    why: 'Habuk menutup sirip penyejuk. CPU memperlahankan dirinya sendiri supaya tidak terbakar.'
  }));
  add('cmos', 1, 'PC', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { Object.assign(w.pcs[P(w, c)], { cmosBad: true, skew: 312 }); }, subj: 'Jam PC lari setiap pagi', body: () => 'Setiap pagi jam PC saya salah, lepas tu ERP tak bagi log masuk. Dah betulkan semalam, pagi ni jadi lagi.',
    q: () => [others('Saya seorang.'), ['PC dimatikan setiap malam?', 'Ya, saya cabut plag sekali.'], ['Berapa umur PC itu?', 'Lama dah, lima enam tahun.']],
    ok: (w, c) => all([!w.pcs[P(w, c)].cmosBad, 'Saya cuba matikan dan hidupkan semula, jamnya lari lagi.'], [!w.pcs[P(w, c)].skew, 'Jam masih salah, ERP masih tolak.']),
    fix: (w, c) => [['pc.cmos', P(w, c)], ['pc.time', P(w, c)]], hint: ['Jam boleh disegerakkan, tetapi kenapa ia lari semula setiap pagi?', 'Baca log PC. Sesuatu di dalam PC tidak lagi menyimpan masa.', 'Tukar bateri CMOS di lokasi, kemudian segerakkan jam.'],
    why: 'Bateri kecil pada papan induk menyimpan masa semasa PC dimatikan. Menyegerakkan jam sahaja hanya bertahan sehari.'
  });
  add('cakera', 1, 'PC', 2, onPc(p => { p.ssdBad = true; }, p => !p.ssdBad, 'Bunyi amaran cakera keluar lagi.', 'pc.ssd', {
    subj: 'Fail rosak dan PC kerap tersekat', body: () => 'Tiga fail saya tak boleh dibuka, keluar "fail rosak". PC pun kadang-kadang beku setengah minit.',
    q: () => [['Fail itu di mana?', 'Dalam PC saya, bukan folder dikongsi.'], ['Ada amaran keluar?', 'Ada sekali, pasal cakera. Saya tekan tutup.']],
    hint: ['Ruang cakera mencukupi, jadi bukan cakera penuh.', 'Baca log PC dan cari amaran SMART.', 'Klon data dan tukar SSD sebelum ia mati terus.'],
    why: 'SSD hampir mati. Amaran SMART memberi masa untuk menyalin data sebelum semuanya hilang.'
  }));
  add('penggelek', 1, 'Pencetak', 3, prn('Pencetak tarik tiga helai serentak', 'Pencetak aras kami tarik dua tiga helai sekali gus, lepas tu kadang-kadang langsung tak tarik kertas.', p => { p.worn = true; }, 'prn.roller', 'Getah penggelek yang licin tidak lagi mencengkam kertas.', 'Pergi periksa dulang kertas, kemudian tukar penggelek.'));
  add('soket', 2, 'Rangkaian', 2, net1((w, c) => { w.pcs[P(w, c)].jackBad = true; }, {
    q: () => [others('Tak, saya seorang.'), ['Ada alih meja atau PC?', 'Ya, semalam. Kerusi saya terlanggar soket di dinding.'], ['Lampu di belakang PC menyala?', 'Tak ada lampu.']],
    fix: (w, c) => [['pc.jack', P(w, c)]], hint: ['Tiada lampu. Port suis hidup, jadi puncanya antara suis dan PC.', 'Pergi periksa. Kabelnya elok, tetapi lihat soket di dinding.', 'Ganti soket LAN dinding.'],
    why: 'Soket dinding pecah dilanggar kerusi. Menukar kabel tidak membantu kerana putusnya di belakang soket.'
  }));
  add('dhcpmati', 2, 'Rangkaian', 1, {
    pick: (w, r, U, busy) => { if (busy('DHCP') || busy('DC01')) return null; const c = some(U); return c && Object.assign(c, { lock: ['DHCP', 'DC01'] }); },
    set: (w, c) => { w.srv.DC01.svc.DHCP = false; w.pcs[P(w, c)].ip = ''; }, subj: 'PC dapat alamat pelik, tiada internet', body: () => 'Baru hidupkan PC, tak ada internet. Saya tengok alamat IP dia 169.254 apa entah.',
    q: () => [others('Seorang lagi yang baru sampai pun sama. Yang datang awal okey.'), ['Dah cuba cabut dan pasang kabel?', 'Dah, sama saja.']],
    ok: (w, c) => { const n = IT.pcNet(w, P(w, c)); return all([IT.svc(w, 'DC01', 'DHCP'), 'Masih 169.254.'], [n.inet, `Masih tak boleh. ${n.why}.`]); }, fix: () => [['srv.svc', 'DC01', 'DHCP']],
    hint: ['169.254 bermakna PC tidak mendapat IP daripada DHCP.', 'Skop masih ada alamat bebas. Adakah perkhidmatannya berjalan?', 'Mulakan semula perkhidmatan DHCP pada DC01.'],
    why: 'Perkhidmatan DHCP berhenti. Simptomnya sama dengan skop penuh, tetapi membesarkan skop tidak membantu.', dup: ['Laptop saya pun tak dapat IP.']
  });
  add('aprosak', 2, 'Wi-Fi', 2, wifi((w, a) => { w.aps[a].dead = true; }, (w, a) => [['ap.new', a]], 'Perkakasan pusat akses mati. Port membekalkan kuasa, tetapi peranti tidak hidup langsung.', 'Jika mulakan semula tidak membantu, ganti pusat akses.', 'Wi-Fi aras kami mati. Semalam ada kilat kuat, lepas tu terus tak ada.', 'Tak nampak langsung.'));
  add('uplink', 2, 'Rangkaian', 1, {
    pick: (w, r, U, busy) => { const u = U(x => !busy(IT.swId(x.floor))); if (!u) return null; const s = IT.swId(w.users[u].floor); return { u, s, lock: [s] }; }, set: (w, c) => { w.sw[c.s].sfpBad = true; },
    chan: 'telefon', subj: 'Satu aras terputus, telefon masih menyala', body: () => 'Satu aras kami tak ada rangkaian. Skrin telefon meja masih menyala tapi tertulis "Tiada perkhidmatan".',
    q: () => [others('Semua di aras ni. Aras lain elok.'), ['Lampu pada suis menyala?', 'Nampak banyak lampu hijau, tapi satu di hujung padam.']],
    ok: (w, c) => yes(IT.swUp(w.sw[c.s]), 'Satu aras masih terputus.'), fix: (w, c) => [['sw.sfp', c.s]], hint: ['Telefon masih mendapat kuasa, jadi suisnya hidup. Yang putus ialah laluan keluar dari aras itu.', 'Pergi periksa suis dan lihat lampu uplink.', 'Tukar modul SFP uplink.'],
    why: 'Modul fiber yang menghubungkan suis aras dengan suis teras rosak. Suis hidup, tetapi terasing.', dup: ['Pintu aras ni tak baca kad.', 'ERP dan e-mel dua-dua tak boleh buka kat sini.']
  });
  const RACK = { FS01: ['Perkongsian Fail', 'Folder dikongsi hilang', 'Semua folder dikongsi hilang dari PC saya. Tadi ada orang tukar mentol dalam bilik pelayan.'], MAIL01: ['Penghantaran E-mel', 'E-mel terputus tiba-tiba', 'E-mel satu pejabat terputus serentak. Kontraktor lampu baru keluar dari bilik pelayan.'], WEB01: ['Pelayan Web', 'Laman web hilang terus', 'Laman web kita tamat masa. Kebetulan ada kontraktor dalam bilik pelayan tadi.'] };
  add('kabelrak', 3, 'Bilik pelayan', 1, {
    pick: (w, r, U, busy) => { const s = r.pick(Object.keys(RACK).filter(x => !busy(x))), c = s && some(U); return c && Object.assign(c, { s, lock: [s] }); }, set: (w, c) => { w.srv[c.s].unplug = true; },
    subj: (w, c) => RACK[c.s][1], body: (w, c) => RACK[c.s][2], q: () => [others('Ya, semua orang.'), ['Kontraktor itu ada sentuh rak?', 'Dia alihkan tangga di belakang rak, itu saja yang saya nampak.']],
    ok: (w, c) => yes(IT.svc(w, c.s, RACK[c.s][0]), 'Masih sama.'), fix: (w, c) => [['srv.cable', c.s]], hint: ['Cari pelayan yang tidak menjawab dalam Pelayan.', 'Mulakan semula tidak membantu. Pergi periksa pelayan itu dari belakang rak.', 'Kemaskan kabel rangkaian pelayan itu.'],
    why: 'Kabel rangkaian pelayan tercabut semasa tangga dialihkan. Pelayannya hidup sepanjang masa.', dup: ['Saya pun kena juga.']
  });
  add('raid', 3, 'Pelayan', 2, {
    ...mon, pick: (w, r, U, busy) => { const s = r.pick(['FS01', 'DB01', 'MAIL01'].filter(x => !busy(x))); return s && { s, b: 1 + r.int(4), lock: [s] }; }, set: (w, c) => { w.srv[c.s].diskBad = c.b; },
    subj: (w, c) => `${c.s}: RAID merosot`, body: (w, c) => `Amaran pemantauan. Satu daripada empat cakera ${c.s} gagal. Data masih selamat, tetapi kegagalan kedua akan memusnahkannya.`,
    ok: (w, c) => yes(!w.srv[c.s].diskBad, 'RAID masih merosot.'), fix: (w, c) => [['srv.hdd', c.s, c.b]],
    hint: ['Baca log pelayan untuk nombor bay.', 'Hanya satu lampu bay berwarna kuning. Jangan cabut cakera lain.', 'Tukar cakera pada bay yang gagal sahaja.'], why: 'RAID bertahan dengan satu cakera gagal. Mencabut cakera yang salah pada saat ini boleh memusnahkan semua data.'
  });
  add('psupelayan', 3, 'Pelayan', 3, {
    ...mon, pick: (w, r, U, busy) => { const s = r.pick(['ERP01', 'DB01', 'FS01'].filter(x => !busy(x))); return s && { s, lock: [s] }; }, set: (w, c) => { w.srv[c.s].psuBad = true; },
    subj: (w, c) => `${c.s}: bekalan kuasa 2 gagal`, body: (w, c) => `Amaran pemantauan. ${c.s} kini bergantung pada satu bekalan kuasa sahaja.`, ok: (w, c) => yes(!w.srv[c.s].psuBad, 'Bekalan kuasa 2 masih gagal.'), fix: (w, c) => [['srv.psu', c.s]],
    hint: ['Pelayan masih berjalan. Tidak perlu dimatikan.', 'Bekalan kuasa pelayan boleh ditukar semasa hidup, dari belakang rak.', 'Tukar unit yang lampunya kuning.'], why: 'Pelayan mempunyai dua bekalan kuasa supaya satu boleh gagal dan ditukar tanpa mematikan sistem.'
  });
  add('bocor', 3, 'Bilik pelayan', 2, {
    ...mon, pick: srvPick('AIR'), set: w => { w.room.leak = true; }, subj: 'Pengesan air berbunyi di bilik pelayan', body: () => 'Amaran pemantauan. Air dikesan di lantai bilik pelayan, 40 cm dari rak.', ok: w => yes(!w.room.leak, 'Pengesan air masih berbunyi.'), fix: () => [['room.drain']],
    hint: ['Suhu normal, jadi penyaman udara masih menyejukkan.', 'Pergi periksa bilik pelayan.', 'Kosongkan dulang dan bersihkan paip saliran.'], why: 'Paip saliran penyaman udara tersumbat, jadi air melimpah dari dulang. Air dan rak elektrik tidak boleh dibiarkan berdekatan.'
  });
  add('kord', 4, 'Telefon', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.ext[tel(w, c)].cordBad = true; }, subj: 'Suara tak keluar dari gagang', body: () => 'Telefon berdering dan boleh jawab, tapi gagangnya senyap. Kalau guna pembesar suara, elok pula.',
    q: () => [['Suara putus-putus atau langsung tiada?', 'Langsung tiada. Kalau goyang wayar, ada bunyi krek.'], others('Tak, telefon lain okey.')], ok: (w, c) => yes(!w.ext[tel(w, c)].cordBad, 'Gagang masih senyap.'), fix: (w, c) => [['ext.cord', tel(w, c)]],
    hint: ['Telefon berdaftar dan pembesar suara elok, jadi rangkaian dan PBX baik.', 'Yang tinggal ialah laluan antara telefon dan gagang.', 'Tukar kord gagang di lokasi.'], why: 'Kord berpintal putus di dalam. Barang RM 20 ini lebih murah daripada mengganti seluruh telefon.'
  });
  add('dnd', 4, 'Telefon', 3, {
    pick: (w, r, U) => some(U), set: (w, c) => { w.ext[tel(w, c)].dnd = true; }, subj: 'Telefon saya tak pernah berdering', body: () => 'Orang yang telefon saya terus masuk mel suara. Telefon di meja tak bunyi langsung.',
    q: () => [['Pernah tetapkan pemajuan panggilan?', 'Tak pernah.'], ['Ada ikon pada skrin telefon?', 'Ada bulatan merah dengan garis di tengah.']], ok: (w, c) => yes(!w.ext[tel(w, c)].dnd, 'Masih terus ke mel suara.'), fix: (w, c) => [['ext.dnd', tel(w, c)]],
    hint: ['Telefon berdaftar dan tiada pemajuan.', 'Lihat tetapan sambungan itu dalam Telefon.', 'Matikan mod jangan ganggu.'], why: 'Mod jangan ganggu tertekan. Simptomnya hampir sama dengan pemajuan panggilan, tetapi panggilan pergi ke mel suara, bukan orang lain.'
  });
  add('kabur', 4, 'Bangunan', 3, {
    ...mon, pick: (w, r, U, busy) => { const id = r.pick(Object.keys(w.cams).filter(x => !busy(x))); return id && { id, lock: [id] }; }, set: (w, c) => { w.cams[c.id].dirty = true; }, subj: (w, c) => `${c.id} gambar kabur`, body: (w, c) => `Pengawal keselamatan melaporkan gambar ${c.id} kabur dan berbayang. Muka orang tidak dapat dikenal pasti.`,
    ok: (w, c) => yes(!w.cams[c.id].dirty, 'Gambar masih kabur.'), fix: (w, c) => [['cam.clean', c.id]], hint: ['Kamera dalam talian, jadi rangkaian dan kuasanya baik.', 'Pergi periksa kanta kamera itu.', 'Bersihkan kanta di lokasi.'], why: 'Lampu inframerah kamera menarik serangga, kemudian labah-labah. Kanta perlu dibersihkan beberapa kali setahun.'
  });
  add('magnet', 4, 'Bangunan', 2, {
    ...mon, pick: (w, r, U, busy) => { const id = r.pick(Object.keys(w.doors).filter(x => !busy(x))); return id && { id, lock: [id] }; }, set: (w, c) => { w.doors[c.id].loose = true; }, subj: (w, c) => `${c.id} tidak mengunci`, body: (w, c) => `Amaran keselamatan. ${c.id} membaca kad seperti biasa, tetapi pintunya boleh ditolak buka tanpa kad.`,
    ok: (w, c) => yes(!w.doors[c.id].loose, 'Pintu masih boleh ditolak buka.'), fix: (w, c) => [['door.align', c.id]], hint: ['Pengawal pintu dalam talian. Mulakan semula tidak akan membantu.', 'Pergi periksa plat magnet di atas pintu.', 'Laraskan plat supaya rapat dengan magnet.'], why: 'Plat logam senget, jadi magnet tidak dapat mencengkam. Perisian melaporkan "dikunci" walaupun pintu sebenarnya terbuka.'
  });
  add('spam', 4, 'E-mel', 2, {
    pick: srvUser('MAIL01'), set: w => { w.srv.MAIL01.svc['Penapis Spam'] = false; }, subj: 'Beratus spam masuk pagi ini', body: () => 'Peti masuk saya penuh iklan ubat dan loteri. 340 e-mel sejak pagi! E-mel pelanggan tenggelam.', q: () => [others('Ya, semua orang.'), ['Ada tekan apa-apa pautan?', 'Tak ada, saya padam saja.']],
    ok: w => yes(IT.svc(w, 'MAIL01', 'Penapis Spam'), 'Spam masih masuk setiap minit.'), fix: () => [['srv.svc', 'MAIL01', 'Penapis Spam']], hint: ['E-mel biasa masih berjalan. Yang hilang ialah penapisnya.', 'Lihat perkhidmatan pada MAIL01.', 'Mulakan semula Penapis Spam.'], why: 'Penapis spam berhenti, jadi semua e-mel dihantar terus tanpa disemak.', dup: ['Kenapa tiba-tiba banyak spam?']
  });
})(typeof window !== 'undefined' ? window : globalThis);
