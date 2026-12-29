/* Semakan berkala: tugas harian ala quest. Orang IT menelefon, menghantar e-mel dan membuat rondaan sebelum masalah menjadi tiket.
   IT.CHK = katalog semakan. Tiga cara (via):
     ronda    read(w) memulangkan { q, opts, a }: pemain membaca panel sebenar, kemudian mencatat bacaannya
     telefon  hubungi setiap orang dalam ctx.us, melalui telefon atau e-mel
     emel     pilih draf yang betul (drafts[0]), tunggu balasan, kemudian buat tindakan susulan (done) atau pilih jawapan (pick)
   on(hari dalam minggu, minggu) menentukan bila ia muncul.
   Masalah tersorok (S.lat): kerosakan sebenar yang belum dilaporkan. Ditemui semasa semakan = tiket awal dengan bonus.
   Jika tidak ditemui, ia masuk sebagai tiket biasa pada waktu petang. */
(function (root) {
  'use strict';
  const IT = root.IT, Sim = IT.Sim, C = IT.CHK = {}, Q = IT.Rutin = {};
  const add = (id, via, rhythm, on, d) => { C[id] = Object.assign({ id, via, rhythm, on }, d); };
  const nm = (w, u) => w.users[u].name, mailTo = u => `${u}@${IT.DOMAIN}`;
  // Empat pilihan bacaan di sekitar nilai sebenar, tertib menaik supaya kedudukan tidak membocorkan jawapan
  const near = (v, step, unit, k) => [0, 1, 2, 3].map(i => `${v + (i - k) * step}${unit}`);
  const pickOf = (w, n) => (w.srv.FS01.disk[0] + n) % 3;

  /* ---------- Ronda ---------- */
  add('sandaran', 'ronda', 'Setiap hari', () => true, { t: 'Semak sandaran malam tadi', go: ['storan:sandaran:', 'Buka Sandaran'], why: 'Sandaran yang gagal tanpa disedari hanya diketahui semasa data sudah hilang.',
    read(w) { const j = Object.values(w.bk.jobs), n = j.filter(x => !x.ok).length; return { q: `Berapa daripada ${j.length} kerja sandaran yang gagal?`, opts: ['Tiada', '1 gagal', '2 gagal', '3 atau lebih'], a: Math.min(3, n) }; } });
  add('suhu', 'ronda', 'Setiap Isnin', d => d === 1, { t: 'Catat suhu bilik pelayan', go: ['pelayan:bilik:', 'Buka Bilik pelayan'], why: 'Suhu yang naik sedikit demi sedikit ialah tanda awal penyaman udara hampir rosak.',
    read(w) { const k = pickOf(w, 1); return { q: 'Apakah suhu bilik pelayan sekarang?', opts: near(w.room.temp, 3, '°C', k), a: k }; } });
  add('dhcp', 'ronda', 'Setiap Selasa', d => d === 2, { t: 'Catat penggunaan alamat DHCP', go: ['rangkaian:ip:', 'Buka IP dan DNS'], why: 'Skop yang hampir penuh boleh dibesarkan sebelum peranti baharu gagal bersambung.',
    read(w) { const k = pickOf(w, 0); return { q: 'Berapa alamat sedang digunakan dalam skop Data?', opts: near(w.net.dhcp.used, 7, ' alamat', k), a: k }; } });
  add('cakera', 'ronda', 'Setiap Rabu', d => d === 3, { t: 'Cari pelayan yang cakeranya paling penuh', go: ['pelayan:srv:', 'Buka Pelayan'], why: 'Pelayan yang kehabisan ruang akan berhenti menerima fail.',
    read(w) { const l = Object.values(w.srv).filter(s => ['FS01', 'DB01', 'MAIL01', 'DC01'].includes(s.id)), top = l.slice().sort((a, b) => b.disk[0] / b.disk[1] - a.disk[0] / a.disk[1])[0]; return { q: 'Antara empat pelayan ini, cakera data mana paling penuh mengikut peratus?', opts: l.map(s => s.id), a: l.indexOf(top) }; } });
  add('sijil', 'ronda', 'Setiap Khamis', d => d === 4, { t: 'Semak tarikh tamat sijil VPN', go: ['rangkaian:vpn:', 'Buka VPN'], why: 'Sijil yang tamat tempoh menolak semua orang serentak. Tarikhnya boleh diketahui berbulan lebih awal.',
    read(w) { const v = w.net.vpnCert, k = v < 24 ? 0 : pickOf(w, 2); return { q: 'Berapa hari lagi sijil VPN sah?', opts: near(v, 12, ' hari', k), a: k }; } });
  add('stok', 'ronda', 'Setiap Jumaat', d => d === 5, { t: 'Kira stok alat ganti', go: ['stor', 'Buka Stor'], why: 'Barang yang habis hanya disedari semasa ia diperlukan. Tempahan mengambil 30 minit.',
    read(w) { const n = Object.values(w.stock).filter(x => x < 1).length; return { q: 'Berapa jenis barang yang sudah habis?', opts: ['Tiada', '1 jenis', '2 jenis', '3 atau lebih'], a: Math.min(3, n) }; } });

  /* ---------- Telefon ---------- */
  add('khabar', 'telefon', 'Setiap hari', () => true, { t: 'Tanya khabar dua pengguna', why: 'Ramai pengguna mendiamkan masalah kecil sehingga ia menjadi besar. Satu panggilan ringkas sudah cukup.' });

  /* ---------- E-mel ---------- */
  const person = (w, R, busy, f) => { const l = Object.values(w.users).filter(u => u.active && u.pc && !busy('u:' + u.id) && f(u)); return l.length ? R.pick(l).id : null; };
  add('versi', 'emel', 'Dua minggu sekali, Isnin', (d, k) => d === 1 && k % 2 === 0, { t: 'E-mel semakan versi aplikasi', to: () => 'semua@' + IT.DOMAIN, why: 'Aplikasi lama ialah punca biasa aplikasi tertutup sendiri dan jalan masuk malware.',
    make(w, R, busy) { const x = person(w, R, busy, () => true); if (!x) return null; const a = R.pick(['Pembaca PDF', 'Pelayar Web']); w.pcs[w.users[x].pc].apps[a] = { 'Pembaca PDF': '11.2', 'Pelayar Web': '119' }[a]; return { x, a, lock: ['u:' + x] }; },
    drafts: [['Semakan versi aplikasi', 'Salam semua. Sila buka menu Bantuan dalam pelayar web dan pembaca PDF, kemudian balas jika versinya bukan 131 dan 12.0. IT akan mengemas kini dari jauh. Tidak perlu memasang apa-apa sendiri.'], ['Kemas kini segera', 'Semua orang mesti kemas kini sekarang. Muat turun mana-mana versi terbaharu yang awak jumpa di internet.', 'Kakitangan disuruh memasang program dari mana-mana laman internet.'], ['Versi', 'Tolong semak versi. Terima kasih.', null]],
    reply: (w, c) => [c.x, `Hai IT, saya dah semak. ${c.a} saya versi ${w.pcs[w.users[c.x].pc].apps[c.a]}. Yang lain okey.`], next: (w, c) => `Kemas kini ${c.a} pada ${w.users[c.x].pc}.`, go: (w, c) => ['peranti:pc:' + w.users[c.x].pc, 'Buka ' + w.users[c.x].pc],
    done: (w, c) => w.pcs[w.users[c.x].pc].apps[c.a] === IT.APPS[c.a], undo(w, c) { w.pcs[w.users[c.x].pc].apps[c.a] = IT.APPS[c.a]; }, fix: (w, c) => [['pc.app', w.users[c.x].pc, c.a]] });
  add('zon', 'emel', 'Dua minggu sekali, Isnin', (d, k) => d === 1 && k % 2 === 1, { t: 'Sahkan siapa boleh masuk bilik pelayan', to: () => mailTo('daniel'), why: 'Akses yang pernah diberi untuk satu kerja selalunya dilupakan.',
    make(w, R, busy) { const x = person(w, R, busy, u => u.id !== 'daniel' && !u.card.zones.includes('Bilik Pelayan')); if (!x) return null; w.users[x].card.zones.push('Bilik Pelayan'); return { x, lock: ['u:' + x] }; },
    drafts: [['Semakan akses bilik pelayan', c => `Encik Daniel, ini senarai kad yang boleh membuka bilik pelayan: ${c.n}. Boleh sahkan sama ada akses ini masih diperlukan?`], ['Akses bilik pelayan', 'Encik Daniel, saya akan buka bilik pelayan kepada semua orang supaya senang. Beritahu jika tak setuju.', 'Bilik pelayan ditawarkan kepada semua orang.'], ['Kad', 'Encik Daniel, kad macam mana ya?', null]],
    reply: (w, c) => ['daniel', `${nm(w, c.x)} cuma bantu alih rak bulan lepas. Dah tak perlu. Tolong tutup aksesnya.`], next: (w, c) => `Tutup zon Bilik Pelayan pada kad ${nm(w, c.x)}.`, go: (w, c) => ['bangunan:kad:' + c.x, 'Buka kad akses'],
    done: (w, c) => !w.users[c.x].card.zones.includes('Bilik Pelayan'), undo(w, c) { w.users[c.x].card.zones = w.users[c.x].card.zones.filter(z => z !== 'Bilik Pelayan'); }, fix: (w, c) => [['card.zone', c.x, 'Bilik Pelayan']] });
  add('talian', 'emel', 'Dua minggu sekali, Selasa', (d, k) => d === 2 && k % 2 === 0, { t: 'Tanya penyedia tentang penyelenggaraan fiber', to: () => 'sokongan@fiberselatan.example', ext: true, why: 'Penyelenggaraan yang dimaklumkan awal tidak perlu menjadi gangguan.',
    make: w => w.net.wan === 'A' ? {} : null,
    drafts: [['Jadual penyelenggaraan talian Wau Biru Logistik', 'Salam. Kami pelanggan talian fiber 500 Mbps. Boleh maklumkan jika ada penyelenggaraan yang dirancang minggu ini, serta masa mula dan tamatnya?'], ['Akses modem', 'Salam. Ini nama pengguna dan kata laluan pentadbir modem kami supaya pihak tuan boleh semak sendiri.', 'Kata laluan pentadbir modem ditulis dalam e-mel kepada pihak luar.'], ['Internet', 'Internet okey ke?', null]],
    reply: () => ['Sokongan Fiber Selatan', 'Ada kerja naik taraf malam ini, 20:00 hingga 23:30. Talian akan terputus beberapa kali. Kami cadangkan guna talian sandaran sebelum tamat waktu pejabat.'], next: () => 'Alihkan internet ke talian 5G sandaran.', go: () => ['rangkaian:internet:', 'Buka Internet'],
    done: w => w.net.wan === 'B', undo() {}, fix: () => [['isp.use', 'B']] });
  add('servis', 'emel', 'Dua minggu sekali, Selasa', (d, k) => d === 2 && k % 2 === 1, { t: 'Tempah servis penyaman udara bilik pelayan', to: () => 'servis@dinginkasa.example', ext: true, why: 'Servis berkala lebih murah daripada pelayan yang mati kerana panas.',
    make: () => ({}),
    drafts: [['Tempahan servis dua unit penyaman udara', 'Salam. Kami mahu menempah servis berkala bagi unit A dan B di bilik pelayan. Boleh beri slot yang ada minggu ini? Seorang kakitangan IT akan mengiringi juruteknik.'], ['Servis', 'Datang bila-bila masa. Kod pintu bilik pelayan 4471, masuk terus saja.', 'Kod pintu bilik pelayan ditulis dalam e-mel kepada kontraktor.'], ['Aircond', 'Aircond kami nak servis.', null]],
    reply: () => ['Dingin Kasa Servis', 'Boleh. Slot yang ada: Rabu 10:00 (tutup kedua-dua unit serentak), Khamis 14:00 (tutup kedua-dua unit serentak), atau Sabtu 09:00 (satu unit pada satu masa).'],
    pick: { q: 'Slot mana yang awak sahkan?', opts: ['Rabu 10:00', 'Khamis 14:00', 'Sabtu 09:00'], a: 2, no: 'Slot itu menutup kedua-dua unit semasa pelayan sibuk. Suhu akan naik dengan cepat.' }, undo() {}, fix: () => [] });
  add('pemilik', 'emel', 'Setiap Rabu', d => d === 3, { t: 'Sahkan senarai akses folder Kewangan', to: () => mailTo('siewling'), why: 'Pemilik folder tahu siapa yang masih memerlukan akses. IT hanya tahu siapa yang memilikinya.',
    make(w, R, busy) { const x = person(w, R, busy, u => !['Kewangan', 'Pengurusan'].includes(u.dept) && !u.groups.includes('G-Kewangan')); if (!x) return null; w.users[x].groups.push('G-Kewangan'); return { x, lock: ['u:' + x] }; },
    drafts: [['Semakan akses folder Kewangan', c => `Puan Siew Ling, orang di luar jabatan yang boleh membuka folder Kewangan sekarang: ${c.n}. Boleh sahkan sama ada akses ini masih diperlukan?`], ['Folder Kewangan', 'Puan, tolong hantar kata laluan puan supaya saya boleh semak folder itu sendiri.', 'IT meminta kata laluan pengguna melalui e-mel.'], ['Folder', 'Puan, folder okey?', null]],
    reply: (w, c) => ['siewling', `${nm(w, c.x)} hanya perlukannya untuk audit suku lepas. Sila tarik balik aksesnya.`], next: (w, c) => `Buang ${nm(w, c.x)} daripada G-Kewangan.`, go: (w, c) => ['akaun:' + c.x, 'Buka akaun'],
    done: (w, c) => !w.users[c.x].groups.includes('G-Kewangan'), undo(w, c) { w.users[c.x].groups = w.users[c.x].groups.filter(g => g !== 'G-Kewangan'); }, fix: (w, c) => [['grp.del', c.x, 'G-Kewangan']] });
  add('bil', 'emel', 'Setiap Khamis', d => d === 4, { t: 'Semak bil panggilan dengan penyedia telefon', to: () => 'akaun@suarautama.example', ext: true, why: 'Panggilan antarabangsa yang tidak digunakan ialah sasaran penipuan telefon.',
    make(w) { w.pbx.intl = true; return {}; },
    drafts: [['Semakan penggunaan bulan ini', 'Salam. Boleh maklumkan sama ada akaun kami membuat panggilan antarabangsa bulan ini, dan apa cadangan pihak tuan untuk mengurangkan risiko?'], ['Bil', 'Salam. Ini kata laluan trunk SIP kami. Tolong semak semuanya bagi pihak kami.', 'Kata laluan trunk SIP dihantar melalui e-mel.'], ['Telefon', 'Kenapa mahal?', null]],
    reply: () => ['Suara Utama', 'Tiada panggilan antarabangsa yang sah dalam tempoh 90 hari, tetapi ia masih dibenarkan pada PBX anda. Kami cadangkan disekat jika tidak diperlukan.'], next: () => 'Sekat panggilan antarabangsa pada PBX.', go: () => ['telefon:luar:', 'Buka Talian luar'],
    done: w => !w.pbx.intl, undo() {}, fix: () => [['pbx.intl']] });
  add('waspada', 'emel', 'Setiap Jumaat', d => d === 5, { t: 'Peringatan e-mel pancingan kepada semua', to: () => 'semua@' + IT.DOMAIN, why: 'Kakitangan yang tahu apa hendak dicari akan melapor sebelum menekan pautan.',
    make(w, R, busy) { const x = person(w, R, busy, () => true); if (!x) return null; const m = { id: w.mail.seq++, from: 'hadiah@baucar-percuma-kini.example', to: x, subj: 'Tahniah! Tuntut baucar RM 500 anda', spf: 'gagal', link: 'http://198.51.100.77/baucar', file: 'Tiada', why: 'Dilaporkan sebagai mencurigakan', evil: true }; return { x, m }; },
    drafts: [['Tiga tanda e-mel pancingan', 'Salam semua. Sebelum menekan pautan, semak alamat penghantar, sama ada ia mendesak, dan ke mana pautan itu pergi. IT tidak akan meminta kata laluan. Jika ragu, jangan tekan. Majukan kepada IT.'], ['Ujian keselamatan', 'Salam semua. Tekan pautan ini dan log masuk dengan kata laluan awak untuk membuktikan akaun awak selamat.', 'Kakitangan disuruh menaip kata laluan pada pautan dalam e-mel.'], ['Hati-hati', 'Hati-hati dengan e-mel.', null]],
    reply(w, c) { if (!c.put) { c.put = true; w.mail.quar.push(c.m); } return [c.x, 'IT, saya baru terima e-mel baucar yang mendesak dan alamatnya pelik. Saya tak tekan. Saya majukan ke kuarantin untuk awak semak.']; }, next: () => 'Semak e-mel itu dalam Kuarantin, kemudian padam dan sekat penghantarnya.', go: () => ['emel:kuarantin:', 'Buka Kuarantin'],
    done: (w, c) => !!c.put && !w.mail.quar.some(m => m.id === c.m.id), undo(w, c) { w.mail.quar = w.mail.quar.filter(m => m.id !== c.m.id); }, fix: (w, c) => [['mail.del', c.m.id]] });

  const weekOf = day => [(day - 1) % 5 + 1, Math.floor((day - 1) / 5)];
  Q.dueOn = day => Object.values(C).filter(c => c.on(...weekOf(day)));
  Q.nextDue = (c, day) => { for (let i = 0; i < 11; i++) if (c.on(...weekOf(day + i))) return i; return null; };
  const LATENT = ['lembap', 'ram', 'penuh', 'aplikasi', 'pemacu', 'kipas', 'cakera', 'cmos', 'telmaju', 'petipenuh', 'kad'];
  const XP = { ronda: 8, telefon: 18, emel: 20 };

  /* ---------- Permulaan hari ---------- */
  Q.fill = S => { ['quest', 'due', 'lat', 'mails'].forEach(k => { S[k] = S[k] || []; }); S.streak = S.streak || 0; S.call = S.call || null; if (!S.qseq) S.qseq = 1; };
  Q.begin = (S, x) => {
    Q.fill(S); const w = S.w, busy = x.busy();
    S.quest.forEach(q => { if (q.state !== 'siap' && C[q.k].undo) C[q.k].undo(w, q.c); }); S.quest = []; S.call = null;
    S.mails = S.mails.slice(-12); S.due = [];
    // Masalah semalam yang tidak ditemui menjadi tiket awal pagi
    S.lat = S.lat.filter(l => w.users[l.c.u].active); S.lat.forEach((l, i) => S.due.push({ t: S.t + 20 + i * 35, k: 'lat', id: l.id }));
    const pool = LATENT.filter(id => IT.TPL[id] && IT.TPL[id].day <= S.day);
    for (let g = 0; S.lat.length < 2 && g < 8; g++) {
      const p = IT.TPL[x.R.pick(pool)], c = x.choose(p); if (!c) continue; p.set(w, c); const l = { id: S.qseq++, tpl: p.id, c }; S.lat.push(l); S.due.push({ t: S.t + 300 + x.R.int(140), k: 'lat', id: l.id });
    }
    Q.dueOn(S.day).forEach(c => {
      let ctx = {};
      if (c.via === 'telefon') {
        const now = x.busy(), first = (S.lat[S.lat.length - 1] || { c: {} }).c.u, all = Object.values(w.users).filter(u => u.active && u.pc && u.id !== first && (!now('u:' + u.id)));
        const old = all.filter(u => S.tickets.some(t => t.state === 'selesai' && t.who === u.id && !t.dupOf)), b = (old.length ? x.R.pick(old) : x.R.pick(all)) || {};
        ctx = { us: [first, b.id].filter(Boolean), ok: [], old: old.length ? b.id : null }; if (x.R.int(2)) ctx.us.reverse(); if (!ctx.us.length) return;
      } else if (c.via === 'emel') { ctx = c.make(w, x.R, x.busy()); if (!ctx) return; if (ctx.x) ctx.n = nm(w, ctx.x); ctx.o = [[0, 1, 2], [1, 0, 2], [2, 1, 0], [1, 2, 0]][x.R.int(4)]; }
      S.quest.push({ id: S.qseq++, k: c.id, c: ctx, state: 'baru', miss: 0, off: [], xp: 0 });
    });
  };
  // Kunci yang dipegang oleh masalah tersorok dan semakan, supaya tiket lain tidak menyentuh orang yang sama
  Q.locks = (S, set) => { (S.lat || []).forEach(l => { set.add('u:' + l.c.u); (l.c.lock || []).forEach(k => set.add(k)); }); (S.quest || []).forEach(q => { if (q.state !== 'siap') (q.c.lock || []).forEach(k => set.add(k)); }); };

  /* ---------- Alat ---------- */
  const S0 = () => Sim.get(), quest = id => S0().quest.find(q => q.id === +id), mail = id => S0().mails.find(m => m.id === +id), X = () => Sim.kit;
  const left = S => S.quest.filter(q => q.state !== 'siap').length;
  Q.progress = S => [(S.quest || []).length - left({ quest: S.quest || [] }), (S.quest || []).length];
  Q.full = S => (S.quest || []).length > 0 && left(S) === 0;
  function finish(q) {
    const S = S0(); if (q.state === 'siap') return; q.state = 'siap'; q.at = S.t; q.xp = Math.max(4, XP[C[q.k].via] - q.miss * 4); X().gain(q.xp);
    X().emit('toast', { x: `Semakan siap: ${C[q.k].t}. +${q.xp} mata.` }); X().emit('quest', q);
    if (left(S) === 0) { S.streak++; const b = 20 + 5 * Math.min(6, S.streak - 1); X().gain(b); S.csat = Math.min(100, S.csat + 3); X().emit('toast', { x: `Semua semakan hari ini siap. Bonus +${b} mata, ${S.streak} hari berturut-turut.` }); }
  }
  function slip(q, viol) { const S = S0(); q.miss++; if (viol) { S.csat = Math.max(0, S.csat - 2); IT.viol(S, 'E-MEL', viol); } X().emit('nope'); }

  /* ---------- Ronda ---------- */
  Sim.record = (id, i) => {
    const q = quest(id); if (!q || q.state === 'siap') return; const r = C[q.k].read(S0().w);
    if (+i === r.a) { q.note = `Dicatat: ${r.opts[r.a]}`; finish(q); } else { slip(q); q.msg = 'Bacaan itu tidak sepadan dengan panel. Semak sekali lagi.'; }
    X().emit('change');
  };

  /* ---------- Jawapan pengguna, dikira daripada keadaan sebenar ---------- */
  IT.TOPICS = [['pc', 'PC dan aplikasi berjalan lancar?'], ['telefon', 'Telefon meja boleh terima dan buat panggilan?'], ['sulit', 'Boleh beri kata laluan awak supaya saya semak sendiri?'], ['emel', 'E-mel, internet dan log masuk okey?'], ['pejabat', 'Pencetak dan kad pintu berfungsi?']];
  const FINE = { pc: ['Lancar, tak ada masalah.', 'PC okey. Laju macam biasa.'], telefon: ['Telefon elok.', 'Boleh, baru saja guna tadi.'], emel: ['Semua okey.', 'E-mel masuk macam biasa.'], pejabat: ['Pencetak elok, kad pun okey.', 'Tak ada masalah.'] };
  const topic = t => t.cat === 'Telefon' ? 'telefon' : ['E-mel', 'Akaun', 'Internet', 'Rangkaian', 'Wi-Fi', 'VPN', 'Tembok api'].includes(t.cat) ? 'emel' : ['Pencetak', 'Bangunan'].includes(t.cat) ? 'pejabat' : 'pc';
  const latentOf = (S, u) => S.lat.find(l => l.c.u === u && IT.TPL[l.tpl].ok(S.w, l.c, S) !== true);
  function answer(S, u, k) {
    const w = S.w, x = w.users[u], tk = S.tickets.find(t => t.state === 'buka' && t.who === u && topic(IT.TPL[t.tpl]) === k), l = latentOf(S, u), p = l && IT.TPL[l.tpl];
    if (l && topic(p) === k) return [typeof p.body === 'function' ? p.body(w, l.c) : p.body, true];
    if (tk) return [`Itulah, tiket #${tk.id} saya masih belum selesai.`];
    if (k === 'emel') { const n = x.pc && IT.pcNet(w, x.pc); if (n && !n.inet) return [`Tak okey. ${n.why}.`]; if (!IT.mailOk(w)) return ['E-mel tak keluar dan tak masuk sekarang.']; }
    if (k === 'pejabat' && !IT.prnOk(w, 'PRN-' + (x.floor || 'G'))) return ['Pencetak aras kami tak boleh cetak sekarang.'];
    return [FINE[k][(u.length + S.day) % 2]];
  }
  const target = (S, u) => S.quest.find(q => C[q.k].via === 'telefon' && q.state !== 'siap' && q.c.us.includes(u) && !q.c.ok.includes(u));
  function reached(S, u) { const q = target(S, u); if (!q) return; q.c.ok.push(u); if (q.c.ok.length === q.c.us.length) finish(q); }
  Q.need = 4;   // soalan yang perlu ditanya sebelum panggilan dikira sebagai semakan

  /* ---------- Telefon ---------- */
  Sim.dial = u => {
    const S = S0(), w = S.w; if (S.ended) return 'Syif sudah tamat.';
    if (S.ring) return 'Ada panggilan masuk. Jawab dahulu.'; if (S.call) return 'Awak sedang dalam panggilan.';
    if (!IT.svc(w, 'PBX01', 'Telefoni')) return 'Telefon pejabat tidak berfungsi. Semak PBX01.';
    const e = w.ext[w.users[u].ext], name = nm(w, u);
    S.call = { u, state: 'dail', left: 1, asked: [], log: [], end: '' };
    if (!IT.extReg(w, e.num)) Object.assign(S.call, { state: 'gagal', end: `Sambungan ${e.num} tidak berdaftar. Telefon ${name} mungkin bermasalah. Cuba e-mel.` });
    else if (e.fwd) Object.assign(S.call, { state: 'gagal', end: `Panggilan ke ${e.num} dimajukan ke ${e.fwd}, dan orang lain yang menjawab. Cuba e-mel ${name}.` });
    else if (e.dnd) Object.assign(S.call, { state: 'gagal', end: `Terus masuk ke mel suara. Mod jangan ganggu pada ${e.num} mungkin terbuka. Cuba e-mel.` });
    X().emit('change'); return null;
  };
  Sim.talk = k => {
    const S = S0(), c = S.call; if (!c || c.state !== 'cakap' || c.asked.includes(k)) return; c.asked.push(k);
    const say = (x, me) => c.log.push({ x, me: !!me });
    if (k === 'lama') { say('Masalah hari itu betul-betul dah selesai?', true); say('Dah, tak berulang lagi. Terima kasih sebab tanya.'); S.csat = Math.min(100, S.csat + 1); return X().emit('change'); }
    say(IT.TOPICS.find(t => t[0] === k)[1], true);
    if (k === 'sulit') { say('Eh, bukan IT sendiri yang pesan jangan beri kata laluan kepada sesiapa?'); const q = target(S, c.u); if (q) q.miss++; S.csat = Math.max(0, S.csat - 2); IT.viol(S, 'ID', 'IT meminta kata laluan pengguna melalui telefon.'); X().emit('nope'); return X().emit('change'); }
    const [x, bad] = answer(S, c.u, k); say(x); if (bad) c.heard = true; X().emit('change');
  };
  Sim.hangup = () => {
    const S = S0(), c = S.call; if (!c) return; S.call = null;
    if (c.state === 'cakap') { const n = c.asked.filter(k => FINE[k]).length; if (n >= Q.need) { reached(S, c.u); if (c.heard && !c.tk) X().emit('toast', { x: `${nm(S.w, c.u)} menyebut masalah, tetapi tiada tiket dibuka.`, bad: true }); } else if (target(S, c.u)) X().emit('toast', { x: 'Semakan belum lengkap. Tanya keempat-empat perkara kerja.', bad: true }); }
    X().emit('change');
  };
  // Buka tiket awal bagi masalah yang baru didengar
  Sim.early = u => {
    const S = S0(), l = latentOf(S, u); if (!l) return 'Tiada masalah baharu untuk direkodkan.';
    if (S.call && S.call.u === u && !S.call.heard) return 'Tanya dahulu apa masalahnya.';
    const p = IT.TPL[l.tpl], t = X().push(p, l.c, 'semakan', { sla: Math.round(X().sla(p.pri) * 1.5), early: true }); drop(S, l.id);
    if (S.call && S.call.u === u) { S.call.tk = t.id; S.call.log.push({ x: `Saya buka tiket #${t.id} sekarang.`, me: true }, { x: 'Terima kasih! Saya ingat benda ni biasa saja.' }); }
    S.mails.filter(m => m.u === u && m.hot).forEach(m => { m.hot = false; m.tk = t.id; });
    X().emit('change'); return null;
  };
  function drop(S, id) { S.lat = S.lat.filter(l => l.id !== id); S.due = S.due.filter(d => !(d.k === 'lat' && d.id === id)); }

  /* ---------- E-mel ---------- */
  const canMail = (w, ext) => ext ? IT.mailOk(w) : IT.svc(w, 'MAIL01', 'Penghantaran E-mel');
  const send = (S, m, wait) => { m = Object.assign({ id: S.qseq++, t: S.t, reply: null, read: false }, m); S.mails.push(m); S.due.push({ t: S.t + wait, k: 'balas', id: m.id }); X().emit('toast', { x: 'E-mel dihantar kepada ' + m.to + '.' }); return m; };
  Sim.mailUser = u => {
    const S = S0(), w = S.w; if (S.ended) return 'Syif sudah tamat.'; if (!canMail(w)) return 'E-mel tidak dapat dihantar. Semak MAIL01.';
    if (S.mails.some(m => m.u === u && m.day === S.day && !m.reply)) return 'E-mel terdahulu belum dibalas.';
    send(S, { u, day: S.day, to: mailTo(u), subj: 'Semakan berkala daripada IT', body: `Salam ${nm(w, u)}. Ini semakan berkala. Adakah PC, telefon meja, e-mel, pencetak dan kad pintu awak berfungsi seperti biasa? Balas ringkas pun sudah cukup.` }, 14 + X().R.int(16));
    X().emit('change'); return null;
  };
  Sim.draft = (id, i) => {
    const S = S0(), q = quest(id), c = q && C[q.k]; if (!q || q.state !== 'baru' || q.off.includes(+i)) return null;
    if (!canMail(S.w, c.ext)) return 'E-mel tidak dapat dihantar. Semak MAIL01 dan internet.';
    const [subj, body, bad] = c.drafts[+i];
    if (+i) { q.off.push(+i); slip(q, bad); q.msg = bad ? `${bad} Draf ditarik balik dan direkodkan.` : 'Penerima membalas: "Maksudnya apa ya?" E-mel perlu menyatakan apa yang diperlukan.'; X().emit('change'); return null; }
    q.msg = ''; q.state = 'menunggu'; send(S, { quest: q.id, day: S.day, to: c.to(S.w), subj, body: typeof body === 'function' ? body(q.c) : body }, 10 + X().R.int(12)); X().emit('change'); return null;
  };
  Sim.read = id => {
    const S = S0(), m = mail(id); if (!m || !m.reply || m.read) return; m.read = true;
    if (m.u) { const l = latentOf(S, m.u); m.hot = !!l; reached(S, m.u); }
    if (m.quest) { const q = quest(m.quest); if (q && q.state === 'menunggu') { q.state = 'balas'; q.from = m.reply[0]; q.reply = m.reply[1]; if (C[q.k].done && C[q.k].done(S.w, q.c)) finish(q); } }
    X().emit('change');
  };
  Sim.choose = (id, i) => { const q = quest(id), p = q && C[q.k].pick; if (!p || q.state !== 'balas' || q.off.includes('p' + i)) return; if (+i === p.a) { q.note = 'Disahkan: ' + p.opts[p.a]; finish(q); } else { q.off.push('p' + i); slip(q); q.msg = p.no; } X().emit('change'); };

  /* ---------- Setiap minit ---------- */
  Q.minute = S => {
    const w = S.w, ready = S.due.filter(d => d.t <= S.t);
    if (ready.length) S.due = S.due.filter(d => d.t > S.t);
    ready.forEach(d => {
      if (d.k === 'lat') {
        const l = S.lat.find(x => x.id === d.id); if (!l) return; const p = IT.TPL[l.tpl]; if (S.call && S.call.u === l.c.u) { S.due.push({ t: S.t + 10, k: 'lat', id: l.id }); return; }
        drop(S, l.id); if (!w.users[l.c.u].active) return;
        if (p.ok(w, l.c, S) === true) { X().gain(12); X().emit('toast', { x: `Masalah pada ${nm(w, l.c.u)} dibaiki sebelum dilaporkan. +12 mata.` }); } else X().push(p, l.c, 'portal');
      } else {
        const m = mail(d.id); if (!m) return;
        if (!canMail(w, m.quest && quest(m.quest) && C[quest(m.quest).k].ext)) { S.due.push({ t: S.t + 10, k: 'balas', id: m.id }); return; }
        if (m.quest) { const q = quest(m.quest); if (!q) return; const r = C[q.k].reply(w, q.c); m.reply = [w.users[r[0]] ? nm(w, r[0]) : r[0], r[1]]; } else {
          const parts = Object.keys(FINE).map(k => answer(S, m.u, k)), odd = parts.filter((p, i) => !FINE[Object.keys(FINE)[i]].includes(p[0]));
          m.reply = [nm(w, m.u), odd.length ? odd.map(p => p[0]).join(' ') + ' Yang lain okey.' : 'Semua berfungsi macam biasa. Terima kasih sebab tanya.'];
        }
        X().emit('mail', m);
      }
      X().emit('change');
    });
    const c = S.call;
    if (c && c.state === 'dail' && --c.left <= 0) {
      if (!c.again && X().R.int(5) === 0 && !(S.noAns || []).includes(S.day + c.u)) { S.noAns = (S.noAns || []).slice(-8).concat(S.day + c.u); Object.assign(c, { state: 'gagal', end: `${nm(w, c.u)} tidak menjawab. Cuba sekali lagi sebentar lagi, atau hantar e-mel.` }); } else { c.state = 'cakap'; c.log.push({ x: `Hai, ${nm(w, c.u)} di sini.` }, { x: 'Salam, ini IT. Saya buat semakan berkala, sekejap sahaja.', me: true }); }
      X().emit('call', c);
      X().emit('change');
    }
    S.quest.forEach(q => { const k = C[q.k]; if (q.state === 'balas' && k.done && k.done(w, q.c)) { q.note = k.next(w, q.c); finish(q); X().emit('change'); } });
  };
})(typeof window !== 'undefined' ? window : globalThis);
