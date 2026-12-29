/* Terminal: semua yang boleh dibuat dalam permainan juga boleh dibuat dengan arahan.
   Tatabahasa: <kumpulan> <sasaran> <tindakan> [nilai], contoh: pc PC-006 kemas Pembaca PDF
   Jadual G di bawah ialah satu-satunya sumber: help, cadangan semasa menaip dan ujian semuanya dibaca daripadanya.
   Setiap baris tindakan: 'nama alias': [tindakan IT.ACT atau fungsi, penerangan, jenis nilai, { cur, to }]
   cur = keadaan sekarang bagi tindakan suis hidup/mati, to = keadaan yang diminta (jika tiada, dibaca daripada nilai). */
(function (root) {
  'use strict';
  const IT = root.IT, Sim = IT.Sim;
  const PUB = { 'google.com': '192.0.2.10', 'www.google.com': '192.0.2.10', 'bank.example': '192.0.2.44' };

  function resolve(w, host) {
    const h = host.toLowerCase(), up = host.toUpperCase();
    if (/^\d+\.\d+\.\d+\.\d+$/.test(h)) return { ip: h };
    if (w.pcs[up]) return { ip: IT.pcNet(w, up).ip || w.pcs[up].ip };
    if (!IT.svc(w, 'DC01', 'DNS')) return { err: `Carian nama gagal: pelayan DNS 10.10.40.10 tidak menjawab.` };
    if (w.srv[up]) return { ip: w.srv[up].ip };
    const short = h.replace('.' + IT.DOMAIN, '').replace('_spf', 'spf');
    if (h === IT.DOMAIN) return { ip: w.dns.www.val };
    if (w.dns[short]) return { ip: w.dns[short].val, type: w.dns[short].type };
    if (PUB[h]) return IT.wan(w) ? { ip: PUB[h] } : { err: 'Carian nama luar gagal: tiada internet.' };
    return { err: `Nama ${host} tidak dijumpai.` };
  }
  function alive(w, ip) {
    const s = Object.values(w.srv).find(x => x.ip === ip); if (s) return IT.srvUp(w, s.id) ? 1 : 0;
    const p = Object.values(w.pcs).find(x => IT.pcNet(w, x.id).ip === ip); if (p) return IT.pcNet(w, p.id).lan ? 2 : 0;
    if (ip.startsWith('10.')) return 0;
    if (ip.startsWith('192.168.')) return 0;
    return IT.wan(w) ? (IT.slow(w) ? 480 : w.net.isp[w.net.wan].ms) : 0;
  }
  const yn = (v, a = 'ya', b = 'tidak') => v ? a : b, pad = (x, n) => String(x).padEnd(n), rows = (h, l) => { const w = h.map((_, i) => Math.max(...[h].concat(l).map(r => String(r[i]).length)) + 2); return [h].concat(l).map(r => r.map((c, i) => i === r.length - 1 ? c : pad(c, w[i])).join('')).join('\n'); };
  const kv = l => { const l2 = l.filter(Boolean), n = Math.max(...l2.map(x => x[0].length)) + 2; return l2.map(([k, v]) => pad(k, n) + v).join('\n'); };
  const pct = d => `${d[0]} / ${d[1]} (${Math.round(d[0] / d[1] * 100)}%)`, nm = (w, u) => w.users[u].name, first = n => n.replace(/^Dato' /, '').split(' ')[0];

  /* ---------- Jenis sasaran: [nilai, nama utama, ...alias] ---------- */
  const ids = o => Object.keys(o).map(k => [k, k]);
  const Y = {
    pc: w => Object.values(w.pcs).map(p => [p.id, p.id, p.user, nm(w, p.user), first(nm(w, p.user))]),
    orang: w => Object.values(w.users).map(u => [u.id, u.id, u.name, first(u.name)]),
    baharu: w => w.hires.filter(h => !w.users[h[0]]).map(h => [h[0], h[0], h[1]]),
    tel: w => Object.values(w.ext).map(e => [e.num, e.num, 'TEL-' + e.num, e.user, first(nm(w, e.user))]),
    srv: w => ids(w.srv), suis: w => ids(w.sw), ap: w => ids(w.aps), prn: w => ids(w.prn), pintu: w => ids(w.doors), cam: w => ids(w.cams), job: w => ids(w.bk.jobs), folder: w => ids(w.shares), awan: w => ids(w.cloud.folders), dns: w => ids(w.dns), dering: w => ids(w.pbx.rings),
    port: w => Object.values(w.sw).flatMap(s => s.ports.filter(p => p.vlan !== 'trunk').map(p => [[s.id, String(p.n)], `${s.id} ${p.n}`].concat(p.dev && p.dev !== 'Bilik mesyuarat' ? [p.dev] : []))),
    isp: w => Object.values(w.net.isp).map(i => [i.id, i.id, i.name]), sekat: w => w.net.denied.map(d => [d.id, d.dest, d.dest.split(' ')[0]]), mel: w => w.mail.quar.map(m => [String(m.id), String(m.id)]),
    kumpulan: () => IT.GROUPS.map(g => [g, g, g.slice(2)]), zon: () => IT.ZONES.map(z => [z, z]), app: () => ids(IT.APPS), vlan: () => Object.entries(IT.VLAN).map(([k, v]) => [k, k, v]), saluran: () => ['1', '6', '11'].map(x => [x, x]), bay: () => ['1', '2', '3', '4'].map(x => [x, x]), hari: () => ['14', '30', '60'].map(x => [x, x]),
    pautan: () => ['peribadi', 'syarikat', 'awam'].map(x => [x, x]), menu: () => ['Waktu pejabat', 'Luar waktu', 'Cuti umum'].map(x => [x, x]), barang: () => ids(IT.PRICE), kit: () => ['Tetikus', 'Papan kekunci', 'Monitor', 'Set kepala'].map(x => [x, x]), suisan: () => [[true, 'hidup', 'on', 'ya'], [false, 'mati', 'off', 'tidak']],
    procpc: (w, S, a) => w.pcs[a[0]].procs.map(p => [p.n, p.n]), procsrv: (w, S, a) => w.srv[a[0]].procs.map(p => [p.n, p.n]), svc: (w, S, a) => ids(w.srv[a[0]].svc), tetamu: (w, S, a) => w.cloud.folders[a[0]].guests.map(g => [g, g]), ahli: (w, S, a) => w.pbx.rings[a[0]].map(e => [e, e]),
    tiket: (w, S) => S.tickets.filter(t => t.state === 'buka').map(t => [String(t.id), String(t.id), '#' + t.id]), soalan: (w, S, a) => [['semua', 'semua']].concat(Sim.questions(Sim.find(a[0])).map((q, i) => [String(i), String(i + 1)])),
    quest: (w, S) => (S.quest || []).map((q, i) => [String(q.id), String(i + 1)]), empat: () => ['1', '2', '3', '4'].map((x, i) => [String(i), x]), tanya: () => [['semua', 'semua']].concat(IT.TOPICS.concat([['lama', 'Susulan masalah lama']]).map((t, i) => [t[0], String(i + 1), t[0]])), surat: (w, S) => (S.mails || []).map(m => [String(m.id), String(m.id)]), laju: () => ['0', '1', '2', '5'].map(x => [x, x]), hos: w => ['google.com', '8.8.8.8', 'erp', 'www', 'mail'].map(x => [x, x]).concat(ids(w.srv), ids(w.pcs)), log: w => ids(w.srv).concat(ids(w.pcs)), teks: null
  };
  const TARGET = { pc: 'PC', orang: 'orang', tel: 'sambungan', srv: 'pelayan', suis: 'suis', ap: 'AP', prn: 'pencetak', pintu: 'pintu', cam: 'kamera', port: 'suis port', isp: 'talian', folder: 'folder', awan: 'folder', dns: 'rekod', dering: 'kumpulan', tiket: 'nombor', quest: 'nombor', job: 'pelayan', suisan: 'hidup|mati', app: 'aplikasi', procpc: 'proses', procsrv: 'proses', barang: 'barang', kit: 'barang', teks: 'nilai', sekat: 'alamat', mel: 'nombor', empat: 'nombor', soalan: 'nombor|semua', tanya: 'nombor|semua', surat: 'nombor', svc: 'perkhidmatan', hos: 'nama', log: 'pelayan atau PC', baharu: 'orang', menu: 'mod', tetamu: 'e-mel', ahli: 'sambungan', laju: '0|1|2|5', saluran: '1|6|11', bay: '1-4', hari: '14|30|60', pautan: 'peribadi|syarikat|awam' };
  const look = ['look', 'Pergi periksa di lokasi'];

  /* ---------- Kumpulan arahan: d penerangan, t sasaran, v tindakan pada sasaran, g tindakan tanpa sasaran, i maklumat ---------- */
  const G = IT.CMD = {
    tiket: { d: 'Senarai, baca, tanya dan tutup tiket', t: 'tiket', i: (S, id) => id ? ticket(S, id) : tickets(S), v: {
      'tanya ask': [(S, id, q) => talk(id, () => q === 'semua' ? Sim.questions(Sim.find(id)).forEach((_, i) => Sim.ask(id, i)) : Sim.ask(id, q)), 'Tanya soalan', 'soalan'], 'sah verify': [(S, id) => talk(id, () => Sim.verify(id)), 'Sahkan identiti pemohon'], 'lulus approve': [(S, id) => talk(id, () => Sim.approve(id)), 'Minta kelulusan'], 'notis announce': [(S, id) => talk(id, () => Sim.announce(id)), 'Hantar notis gangguan'],
      'petunjuk hint': [(S, id) => talk(id, () => Sim.hint(id)), 'Minta petunjuk, tolak mata'], 'selesai close': [(S, id) => talk(id, () => Sim.confirm(id)), 'Sahkan selesai dengan pengguna'], 'tolak reject': [(S, id) => talk(id, () => Sim.reject(id)), 'Tolak dan lapor'], 'pautkan link': [(S, id, p) => talk(id, () => Sim.link(id, p)), 'Pautkan laporan berulang', 'tiket'] } },
    pc: { d: 'Kawal dan baiki PC', t: 'pc', i: (S, id) => id ? pcInfo(S, id) : rows(['PC', 'PENGGUNA', 'ARAS', 'JAUH'], Object.values(S.w.pcs).map(p => [p.id, nm(S.w, p.user), IT.FLOORS[p.floor], yn(IT.reach(S.w, p.id), 'boleh', 'tak dicapai')])), v: {
      'periksa look': look, 'mula restart': ['pc.restart', 'Mulakan semula'], 'tamat kill': ['pc.kill', 'Tamatkan proses', 'procpc'], 'bersih clean': ['pc.clean', 'Bersihkan fail sementara'], 'kemas update': ['pc.app', 'Kemas kini aplikasi', 'app'], 'jam time': ['pc.time', 'Segerakkan jam'], 'dhcp': ['pc.dhcp', 'Guna IP automatik'], 'pemacu driver': ['pc.drv', 'Pasang semula pemacu pencetak'],
      'asing isolate': ['pc.iso', 'Asingkan daripada rangkaian'], 'sambung join': ['pc.join', 'Sambung semula ke rangkaian'], 'imbas scan': ['pc.scan', 'Imbas dan buang malware'], 'pasang image': ['pc.image', 'Pasang semula sistem'], 'had limit': ['fw.limit', 'Hadkan jalur lebar'],
      'kuasa plug': ['pc.plug', 'Kemaskan kabel kuasa'], 'video': ['pc.video', 'Kemaskan kabel video'], 'kabel cable': ['pc.cable', 'Tukar kabel LAN'], 'soket jack': ['pc.jack', 'Ganti soket LAN dinding'], 'kipas fan': ['pc.fan', 'Bersihkan kipas'], 'ram': ['pc.ram', 'Tukar RAM'], 'psu': ['pc.psu', 'Tukar bekalan kuasa'], 'cmos': ['pc.cmos', 'Tukar bateri CMOS'], 'ssd': ['pc.ssd', 'Klon dan tukar SSD'], 'ganti replace': [(S, p, k) => run(S, 'kit.' + k, [p]), 'Ganti alat', 'kit'] } },
    akaun: { d: 'Akaun, kata laluan, kumpulan dan lesen', t: 'orang', i: (S, id) => id ? userInfo(S, id) : rows(['ID', 'NAMA', 'JABATAN', 'STATUS'], Object.values(S.w.users).map(u => [u.id, u.name, u.dept, !u.active ? 'lumpuh' : u.locked ? 'dikunci' : 'aktif'])) + (Y.baharu(S.w).length ? '\n\nMenunggu akaun: ' + Y.baharu(S.w).map(x => `${x[2]} (${x[0]})`).join(', ') : ''), g: { 'cipta create': ['acc.new', 'Cipta akaun kakitangan baharu', 'baharu'] }, v: {
      'buka unlock': ['acc.unlock', 'Buka kunci akaun'], 'katalaluan reset': ['acc.reset', 'Tetapkan semula kata laluan'], 'mfa': ['acc.mfa', 'Tetapkan semula dua langkah'], 'sesi logout': ['acc.kill', 'Tamatkan semua sesi'], 'lumpuh disable': ['acc.off', 'Lumpuhkan akaun'], 'aktif enable': ['acc.on', 'Aktifkan akaun'], 'tambah add': ['grp.add', 'Tambah ke kumpulan', 'kumpulan'], 'buang remove': ['grp.del', 'Buang daripada kumpulan', 'kumpulan'],
      'lesen license': ['lic.give', 'Beri lesen Pejabat Suite'], 'tariklesen unlicense': ['lic.take', 'Ambil semula lesen'], 'laptop deploy': ['pc.deploy', 'Sediakan laptop'] } },
    port: { d: 'Port suis, VLAN dan PoE', t: 'port', i: (S, s, n) => s ? portInfo(S, s, n) : 'Cara guna: port <suis>, atau port <suis> <nombor>, atau port <peranti>. Contoh: port SW-1, port SW-1 3, port PC-006.\nSuis: ' + Object.keys(S.w.sw).join(', '), v: {
      'hidup on': ['port.on', 'Hidupkan port', null, { cur: (w, s, n) => w.sw[s].ports[n - 1].on, to: true }], 'mati off': ['port.on', 'Matikan port', null, { cur: (w, s, n) => w.sw[s].ports[n - 1].on, to: false }], 'poe': ['port.poe', 'Hidupkan atau matikan PoE', 'suisan', { cur: (w, s, n) => w.sw[s].ports[n - 1].poe }], 'vlan': ['port.vlan', 'Tukar VLAN', 'vlan'] } },
    suis: { d: 'Suis setiap aras', t: 'suis', i: (S, id) => id ? portList(S, id) : rows(['SUIS', 'ARAS', 'STATUS'], Object.values(S.w.sw).map(s => [s.id, IT.FLOORS[s.floor], !IT.swUp(s) ? 'tidak menjawab' : IT.stormOn(s) ? 'trafik luar biasa' : 'menjawab'])), v: { 'periksa look': look, 'mula restart': ['sw.restart', 'Mulakan semula suis'], 'sfp': ['sw.sfp', 'Tukar modul SFP uplink'] } },
    wifi: { d: 'Pusat akses Wi-Fi', t: 'ap', i: S => rows(['AP', 'ARAS', 'STATUS', 'SALURAN', 'JIRAN'], Object.values(S.w.aps).map(a => [a.id, IT.FLOORS[a.floor], yn(IT.apUp(S.w, a.id), 'dalam talian', 'tidak menjawab'), a.ch, a.noise ? 'saluran ' + a.noise : 'tiada'])), v: { 'periksa look': look, 'mula restart': ['ap.restart', 'Mulakan semula'], 'saluran channel': ['ap.ch', 'Tukar saluran', 'saluran'], 'ganti replace': ['ap.new', 'Ganti pusat akses'] } },
    dhcp: { d: 'Alamat IP automatik', i: S => kv([['Digunakan', pct([S.w.net.dhcp.used, S.w.net.dhcp.size])], ['Sewaan', S.w.net.dhcp.lease + ' jam'], ['Perkhidmatan', yn(IT.svc(S.w, 'DC01', 'DHCP'), 'berjalan', 'berhenti')]]), g: { 'besar expand': ['dhcp.size', 'Besarkan skop'], 'sewaan lease': ['dhcp.lease', 'Pendekkan sewaan'] } },
    dns: { d: 'Rekod nama', t: 'dns', i: S => rows(['REKOD', 'JENIS', 'NILAI'], Object.entries(S.w.dns).map(([k, r]) => [k, r.type, r.val])), v: { 'tukar set': ['dns.set', 'Tukar nilai rekod', 'teks'] } },
    internet: { d: 'Talian penyedia dan modem', t: 'isp', i: S => rows(['TALIAN', 'NAMA', 'KEGUNAAN', 'ISYARAT', 'MODEM', 'Mbps'], Object.values(S.w.net.isp).map(i => [i.id, i.name, yn(S.w.net.wan === i.id, 'aktif', 'menunggu'), yn(i.up, 'ada', 'tiada'), yn(!i.hang, 'menjawab', 'tidak menjawab'), i.mbps])) + `\nPengguna tertinggi: ${S.w.net.hog && IT.slow(S.w) ? S.w.net.hog + ', 462 Mbps' : 'tiada yang luar biasa'}`, v: { 'guna use': ['isp.use', 'Alihkan internet ke talian ini'], 'modem': ['isp.modem', 'Mulakan semula modem'], 'lapor report': ['isp.report', 'Lapor kepada penyedia'] } },
    tembok: { d: 'Tembok api dan keutamaan suara', i: S => (S.w.net.denied.length ? 'Disekat:\n' + rows(['DESTINASI', 'DARI', 'SEBAB'], S.w.net.denied.map(d => [d.dest, d.from, d.why])) : 'Tiada sekatan yang perlu disemak.') + `\nBenarkan semua: ${yn(S.w.net.any, 'HIDUP', 'mati')}\nKeutamaan suara (QoS): ${yn(S.w.net.qos, 'hidup', 'mati')}\nDomain disekat: ${S.w.net.block.join(', ') || 'tiada'}`, g: { 'benar allow': ['fw.allow', 'Benarkan satu destinasi', 'sekat'], 'semua any': ['fw.any', 'Benarkan semua trafik (berisiko)', 'suisan', { cur: w => w.net.any }], 'qos': ['fw.qos', 'Keutamaan suara', 'suisan', { cur: w => w.net.qos }] } },
    vpn: { d: 'Akses dari luar pejabat', i: S => kv([['Perkhidmatan', yn(S.w.net.vpnOn, 'berjalan', 'berhenti')], ['Sijil', S.w.net.vpnCert > 0 ? `sah ${S.w.net.vpnCert} hari` : 'tamat tempoh'], ['Ahli', Object.values(S.w.users).filter(u => u.active && u.groups.includes('G-VPN')).map(u => u.id).join(', ')]]), g: { 'mula restart': ['vpn.restart', 'Mulakan semula'], 'sijil cert': ['vpn.cert', 'Perbaharui sijil'] } },
    pelayan: { d: 'Server: perkhidmatan, cakera dan kemas kini', t: 'srv', i: (S, id) => id ? srvInfo(S, id) : rows(['PELAYAN', 'TUGAS', 'STATUS', 'CPU', 'CAKERA'], Object.values(S.w.srv).map(s => [s.id, s.role, yn(IT.srvUp(S.w, s.id), 'menjawab', 'TIDAK MENJAWAB'), s.cpu + '%', Math.round(s.disk[0] / s.disk[1] * 100) + '%'])), v: {
      'periksa look': look, 'perkhidmatan service': ['srv.svc', 'Mulakan semula perkhidmatan', 'svc'], 'mula reboot': ['srv.boot', 'Mulakan semula pelayan'], 'tamat kill': ['srv.kill', 'Tamatkan proses', 'procsrv'], 'bersih clean': ['srv.clean', 'Kosongkan log lama'], 'tambahcakera adddisk': ['srv.disk', 'Tambah ruang cakera'], 'snapshot': ['srv.snap', 'Ambil snapshot'], 'jadual schedule': ['srv.plan', 'Kemas kini malam ini'], 'kemas patch': ['srv.patch', 'Kemas kini sekarang'],
      'cakera hdd': ['srv.hdd', 'Tukar cakera RAID', 'bay'], 'psu': ['srv.psu', 'Tukar bekalan kuasa 2'], 'kabel cable': ['srv.cable', 'Kemaskan kabel rangkaian'] } },
    web: { d: 'Laman web syarikat', i: S => kv([['Laman', yn(IT.webOk(S.w), 'boleh dibuka', 'BERMASALAH')], ['Sijil SSL', S.w.srv.WEB01.cert > 0 ? `sah ${S.w.srv.WEB01.cert} hari` : 'tamat tempoh'], ['DNS www', S.w.dns.www.val], ['IP WEB01', S.w.srv.WEB01.ip]]), g: { 'sijil cert': ['srv.cert', 'Perbaharui sijil SSL'] } },
    bilik: { d: 'Bilik pelayan: suhu, UPS, air', i: S => { const r = S.w.room; return kv([['Suhu', r.temp + '°C'], ['Unit A', yn(r.acA, r.ac === 'A' ? 'berjalan' : 'sedia', 'rosak')], ['Unit B', yn(r.acB, r.ac === 'B' ? 'berjalan' : 'sedia', 'rosak')], ['UPS', `${r.ups}%, ujian ${yn(!r.upsOld, 'lulus', 'gagal')}`], ['Air', yn(r.leak, 'dikesan', 'kering')], S.seen.BILIK && ['Pemeriksaan', S.seen.BILIK]]); }, g: { 'periksa look': [S => run(S, 'look', ['BILIK']), 'Pergi periksa bilik'], 'unita': ['room.ac', 'Guna penyaman udara A', null, { cur: w => w.room.ac === 'A', to: true }], 'unitb': ['room.ac', 'Guna penyaman udara B', null, { cur: w => w.room.ac === 'B', to: true }], 'kontraktor contractor': ['room.call', 'Panggil kontraktor penyaman udara'], 'ups': ['room.ups', 'Tukar bateri UPS'], 'dulang drain': ['room.drain', 'Kosongkan dulang air'] } },
    sandaran: { d: 'Semak dan jalankan sandaran', t: 'job', i: S => rows(['PELAYAN', 'TERAKHIR', 'HASIL'], Object.values(S.w.bk.jobs).map(j => [j.id, j.last, j.ok ? 'berjaya' : 'GAGAL: ' + j.msg])) + `\nRuang: ${S.w.bk.disk[0]} / ${S.w.bk.disk[1]} TB`, g: { 'semua all': [S => Object.keys(S.w.bk.jobs).map(j => `${j}: ${run(S, 'bk.run', [j])}`).join('\n'), 'Jalankan sandaran semua pelayan'], 'buang prune': ['bk.prune', 'Buang titik pulih lama'] }, v: { 'jalan run': ['bk.run', 'Jalankan sandaran sekarang'], 'kelayakan cred': ['bk.cred', 'Kemas kini kelayakan'] } },
    fail: { d: 'Folder dikongsi di FS01', t: 'folder', i: S => rows(['FOLDER', 'JENIS', 'PEMILIK', 'ISI'], Object.values(S.w.shares).map(x => [x.id, yn(x.sens, 'sulit', 'biasa'), nm(S.w, x.owner), x.bad || 'baik'])), v: { 'pulih restore': ['share.restore', 'Pulihkan daripada sandaran'] } },
    awan: { d: 'Storan awan syarikat', t: 'awan', i: S => kv([['Ruang', pct([S.w.cloud.used, S.w.cloud.size]) + ' GB'], ['Versi lama', S.w.cloud.ver + ' GB'], ['Token', yn(S.w.cloud.token, 'sah', 'tamat tempoh')]]) + '\n\n' + rows(['FOLDER', 'JENIS', 'PAUTAN', 'ISI', 'TETAMU'], Object.values(S.w.cloud.folders).map(f => [f.id, yn(f.sens, 'sulit', 'biasa'), f.link, f.bad || 'baik', f.guests.join(', ') || 'tiada'])), g: { 'buang purge': ['cloud.purge', 'Buang versi lama'], 'besar expand': ['cloud.size', 'Tambah 1000 GB'], 'token': ['cloud.token', 'Perbaharui token'] }, v: { 'pautan link': ['cloud.link', 'Tukar jenis pautan', 'pautan'], 'jemput invite': ['cloud.invite', 'Jemput tetamu', 'teks'], 'keluar uninvite': ['cloud.out', 'Buang tetamu', 'tetamu'], 'pulih restore': ['cloud.old', 'Pulihkan versi semalam'] } },
    tel: { d: 'Telefon meja dan mel suara', t: 'tel', i: (S, id) => id ? telInfo(S, id) : rows(['SAMB.', 'PENGGUNA', 'STATUS', 'PEMAJUAN'], Object.values(S.w.ext).map(e => [e.num, nm(S.w, e.user), yn(IT.extReg(S.w, e.num), 'berdaftar', 'TIDAK BERDAFTAR'), e.fwd || 'tiada'])), v: { 'periksa look': [(S, e) => run(S, 'look', ['TEL-' + e]), 'Pergi periksa'], 'mula restart': ['ext.restart', 'Mulakan semula'], 'ganti replace': ['ext.new', 'Ganti telefon'], 'kord cord': ['ext.cord', 'Tukar kord gagang'], 'batalmaju unforward': ['ext.fwd', 'Matikan pemajuan'], 'terima undnd': ['ext.dnd', 'Matikan jangan ganggu'], 'pin': ['ext.pin', 'Tetapkan semula PIN mel suara'], 'arkib archive': ['ext.vm', 'Arkibkan mel suara'], 'sip': ['ext.secret', 'Tukar kata laluan SIP'] } },
    pbx: { d: 'Talian luar dan menu suara', i: S => { const B = S.w.pbx; return kv([['Trunk', yn(IT.trunkOk(S.w), 'berdaftar', 'TIDAK BERDAFTAR')], ['Menu suara', B.mode], ['Antarabangsa', yn(B.intl, 'dibenarkan', 'disekat')], ['Rekod malam', B.fraud ? `61 panggilan luar negara dari sambungan ${B.fraud}, 02:10 hingga 04:40` : 'tiada yang luar biasa']]); }, g: { 'trunk': ['pbx.trunk', 'Daftar semula trunk'], 'katalaluan secret': ['pbx.secret', 'Dapatkan kata laluan trunk baharu'], 'menu mode': ['pbx.mode', 'Tukar menu suara', 'menu'], 'antarabangsa intl': ['pbx.intl', 'Panggilan antarabangsa', 'suisan', { cur: w => w.pbx.intl }] } },
    dering: { d: 'Kumpulan dering', t: 'dering', i: S => Object.entries(S.w.pbx.rings).map(([r, m]) => `${r}: ${m.map(e => `${e} ${first(nm(S.w, S.w.ext[e].user))}`).join(', ') || 'tiada ahli'}`).join('\n'), v: { 'tambah add': ['ring.add', 'Tambah ahli', 'tel'], 'buang remove': ['ring.del', 'Buang ahli', 'ahli'] } },
    mel: { d: 'Peti mel dan kuarantin', t: 'orang', i: (S, id) => id ? kv([['Peti mel', pct([S.w.users[id].mail.used, S.w.users[id].mail.quota]) + ' GB'], ['Pemajuan', S.w.users[id].mail.fwd || 'tiada']]) : kv([['Penghantaran', yn(IT.mailOk(S.w), 'berfungsi', 'TERPUTUS')], ['Giliran', S.w.mail.queue + ' e-mel'], ['Peti penuh', Object.values(S.w.users).filter(u => u.mail.used >= u.mail.quota).map(u => u.id).join(', ') || 'tiada'], ['Pemajuan luar', Object.values(S.w.users).filter(u => u.mail.fwd && !S.w.users[u.mail.fwd]).map(u => `${u.id} ke ${u.mail.fwd}`).join(', ') || 'tiada']]) + '\n\n' + (S.w.mail.quar.length ? 'Kuarantin:\n' + S.w.mail.quar.map(m => kv([['Nombor', m.id], ['Daripada', m.from], ['Kepada', nm(S.w, m.to)], ['Perkara', m.subj], ['SPF', m.spf], ['Pautan', m.link], ['Lampiran', m.file], ['Sebab', m.why]])).join('\n\n') : 'Kuarantin kosong.'),
      g: { 'lepas release': ['mail.free', 'Lepaskan daripada kuarantin', 'mel'], 'padam delete': ['mail.del', 'Padam dan sekat penghantar', 'mel'] }, v: { 'kuota quota': ['mail.quota', 'Tambah 25 GB'], 'maju forward': ['mail.fwd', 'Majukan kepada', 'orang'], 'batalmaju unforward': ['mail.nofwd', 'Buang pemajuan'] } },
    cetak: { d: 'Pencetak', t: 'prn', i: S => rows(['PENCETAK', 'STATUS', 'TONER', 'GILIRAN'], Object.values(S.w.prn).map(p => [p.id, !IT.wired(S.w, p.id) ? 'luar talian' : p.jam ? 'kertas tersangkut' : p.worn ? 'suapan tidak sekata' : p.toner <= 0 ? 'toner habis' : 'sedia', p.toner + '%', p.q + yn(p.stuck, ' (tersangkut)', '')])), v: { 'periksa look': look, 'giliran clear': ['prn.clear', 'Kosongkan giliran'], 'kertas jam': ['prn.jam', 'Buang kertas tersangkut'], 'toner': ['prn.toner', 'Tukar toner'], 'penggelek roller': ['prn.roller', 'Tukar penggelek'] } },
    kad: { d: 'Kad akses', t: 'orang', i: (S, id) => rows(['ID', 'KAD', 'ZON'], Object.values(S.w.users).filter(u => !id || u.id === id).map(u => [u.id, yn(u.card.on, 'aktif', 'tidak aktif'), u.card.zones.join(', ')])), v: { 'aktif enable': ['card.on', 'Aktifkan kad'], 'batal disable': ['card.off', 'Batalkan kad'], 'buka open': ['card.zone', 'Buka zon', 'zon', { cur: (w, u, z) => w.users[u].card.zones.includes(z), to: true }], 'tutup close': ['card.zone', 'Tutup zon', 'zon', { cur: (w, u, z) => w.users[u].card.zones.includes(z), to: false }] } },
    pintu: { d: 'Pengawal pintu', t: 'pintu', i: S => rows(['PINTU', 'STATUS'], Object.keys(S.w.doors).map(d => [d, yn(IT.doorOk(S.w, d), 'dalam talian', 'tidak menjawab')])), v: { 'periksa look': look, 'mula restart': ['door.restart', 'Mulakan semula'], 'laras align': ['door.align', 'Laraskan plat magnet'] } },
    kamera: { d: 'Kamera dan perakam CCTV', t: 'cam', i: S => rows(['KAMERA', 'STATUS'], Object.keys(S.w.cams).map(d => [d, yn(IT.camOk(S.w, d), 'dalam talian', 'tidak menjawab')])) + `\nPerakam: ${S.w.nvr.disk[0]} / ${S.w.nvr.disk[1]} TB, simpan ${S.w.nvr.keep} hari`, g: { 'simpan keep': ['nvr.keep', 'Tempoh simpanan rakaman', 'hari'], 'tambahcakera adddisk': ['nvr.disk', 'Tambah cakera perakam'] }, v: { 'periksa look': look, 'mula restart': ['cam.restart', 'Mulakan semula'], 'bersih clean': ['cam.clean', 'Bersihkan kanta'] } },
    stor: { d: 'Baki barang, tempahan dan bajet', i: S => rows(['BARANG', 'BAKI', 'HARGA'], Object.entries(S.w.stock).map(([k, n]) => [k, n, 'RM ' + IT.PRICE[k]])) + `\nLesen bebas: ${S.w.licFree}\nBajet: RM ${S.w.budget}`, g: { 'beli buy': ['buy', 'Tempah satu barang', 'barang'], 'lesen license': ['lic.buy', 'Beli lesen Pejabat Suite'] } },
    semakan: { d: 'Quest harian', t: 'quest', i: (S, id) => id ? questInfo(S, id) : !S.quest.length ? 'Tiada semakan hari ini.' : S.quest.map((q, i) => `${i + 1}. [${q.state === 'siap' ? 'x' : ' '}] ${IT.CHK[q.k].t}`).join('\n') + '\nTaip semakan <nombor> untuk butiran.', v: {
      'catat record': [(S, id, i) => quest(S, id, 'ronda', () => Sim.record(id, i)), 'Catat bacaan ronda', 'empat'], 'draf send': [(S, id, i) => quest(S, id, 'emel', q => q.state !== 'baru' ? 'E-mel sudah dihantar.' : q.c.o[i] === undefined ? 'Tiada draf itu.' : Sim.draft(id, q.c.o[i])), 'Hantar draf e-mel', 'empat'], 'baca read': [(S, id) => quest(S, id, 'emel', q => { const m = S.mails.find(x => x.quest === q.id); if (!m || !m.reply) return 'Belum ada balasan.'; Sim.read(m.id); }), 'Baca balasan'], 'pilih choose': [(S, id, i) => quest(S, id, 'emel', q => q.state === 'balas' && IT.CHK[q.k].pick ? Sim.choose(id, i) : 'Tiada pilihan sekarang.'), 'Pilih jawapan', 'empat'] } }
  };

  /* ---------- Arahan tunggal: [penerangan, jenis nilai, fungsi] ---------- */
  const ONE = IT.CMD1 = {
    status: ['Papan status, tiket dan kerja', null, S => rows(['SISTEM', 'KEADAAN'], IT.STATUS.map(([n, f]) => { const v = f(S.w); return [n, v === 'ok' ? 'berfungsi' : v.toUpperCase()]; })) + `\n\nSuhu bilik pelayan ${S.w.room.temp}°C. Tiket terbuka ${S.tickets.filter(t => t.state === 'buka').length}. Kepuasan ${Math.round(S.csat)}%. Bajet RM ${S.w.budget}.`],
    kerja: ['Kerja yang sedang dibuat', null, S => S.jobs.length ? rows(['KERJA', 'LOKASI', 'BAKI'], S.jobs.map(j => [j.label, j.floor === undefined ? 'jauh' : IT.FLOORS[j.floor], j.floor !== undefined && !j.on ? 'menunggu giliran' : j.left + ' min'])) : 'Tiada kerja sedang dibuat.'],
    amaran: ['Amaran keselamatan', null, S => alerts(S)],
    jawab: ['Jawab panggilan masuk', null, S => { const t = Sim.answer(); return t ? ticket(S, t.id) : 'Tiada panggilan masuk.'; }],
    telefon: ['Telefon kakitangan untuk semakan', 'orang', (S, u) => Sim.dial(u) || (S.call.state === 'gagal' ? S.call.end : `Mendail ${nm(S.w, u)}. Bersambung dalam satu minit. Kemudian taip cakap 1 hingga 5, atau cakap semua.`)],
    cakap: ['Tanya dalam panggilan', 'tanya', (S, k) => { const c = S.call; if (!c || c.state !== 'cakap') return 'Awak tidak dalam panggilan.'; const n = c.log.length, old = S.quest.some(q => q.c.old === c.u); if (k === 'lama' && !old) return 'Tiada masalah lama untuk ditanya.'; (k === 'semua' ? ['pc', 'telefon', 'emel', 'pejabat'].concat(old ? ['lama'] : []) : [k]).forEach(x => Sim.talk(x)); return c.log.slice(n).map(l => (l.me ? 'IT  : ' : 'Dia : ') + l.x).join('\n') || 'Sudah ditanya.'; }],
    letak: ['Tamatkan panggilan', null, S => { if (!S.call) return 'Tiada panggilan.'; Sim.hangup(); return 'Panggilan ditamatkan.'; }],
    emel: ['Hantar e-mel semakan kepada kakitangan', 'orang', (S, u) => Sim.mailUser(u) || `E-mel semakan dihantar kepada ${nm(S.w, u)}.`],
    peti: ['Peti masuk IT', null, S => S.mails.length ? rows(['NO', 'KEPADA', 'PERKARA', 'STATUS'], S.mails.map(m => [m.id, m.to, m.subj, !m.reply ? 'menunggu' : m.read ? 'dibaca' : 'BALASAN BAHARU'])) : 'Belum ada e-mel dihantar.'],
    baca: ['Baca balasan e-mel', 'surat', (S, id) => { const m = S.mails.find(x => x.id === +id); if (!m.reply) return 'Belum dibalas.'; Sim.read(id); return `${m.reply[0]}: ${m.reply[1]}` + (m.hot ? `\nTaip bukatiket ${m.u} untuk merekodkan masalah ini.` : ''); }],
    bukatiket: ['Buka tiket daripada panggilan atau e-mel', 'orang', (S, u) => { const c = S.call && S.call.u === u; if (!c && !S.mails.some(m => m.u === u && m.hot)) return 'Telefon atau e-mel orang itu dahulu.'; return Sim.early(u) || `Tiket #${S.seq} dibuka.`; }],
    ping: ['Uji sambungan', 'hos'], nslookup: ['Semak ke mana nama menunjuk', 'hos'], tracert: ['Lihat laluan rangkaian', 'hos'], ipconfig: ['Alamat dan status rangkaian PC', 'pc'], log: ['Log ralat pelayan atau PC', 'log'], df: ['Ruang cakera pelayan', 'srv'], service: ['Senarai perkhidmatan pelayan', 'srv'],
    masa: ['Kelajuan masa: 0 jeda, 1, 2 atau 5', 'laju', (S, v) => { if (!IT.ui) return 'Tidak tersedia.'; IT.ui.speed = +v; return +v ? `Masa berjalan ${v}x.` : 'Masa dijeda.'; }],
    tamatsyif: ['Tamatkan syif hari ini', null, S => { if (S.tut) return 'Tutorial belum tamat.'; if (!Sim.canEnd()) return 'Syif belum boleh ditamatkan. Tunggu 17:00, atau selesaikan semua tiket dan kerja.'; Sim.endDay(); return 'Syif ditamatkan.'; }],
    clear: ['Kosongkan skrin', null, () => ''], help: ['Senarai arahan. Contoh: help pc', 'bantu', (S, k) => k ? helpOf(k) : HELP()]
  };
  Y.bantu = () => Object.keys(G).concat(Object.keys(ONE)).map(k => [k, k]);
  const ALIAS = { user: 'akaun', account: 'akaun', ticket: 'tiket', switch: 'suis', firewall: 'tembok', server: 'pelayan', backup: 'sandaran', share: 'fail', cloud: 'awan', phone: 'tel', ring: 'dering', mail: 'mel', kuarantin: 'mel', printer: 'cetak', pencetak: 'cetak', card: 'kad', door: 'pintu', camera: 'kamera', cctv: 'kamera', nvr: 'kamera', stock: 'stor', quest: 'semakan', call: 'telefon', dail: 'telefon', answer: 'jawab', say: 'cakap', hangup: 'letak', email: 'emel', inbox: 'peti', jobs: 'kerja', alert: 'amaran', speed: 'masa', cls: 'clear', '?': 'help', bantuan: 'help', beli: 'stor beli', buy: 'stor beli', room: 'bilik', isp: 'internet' };

  [G, ONE, ALIAS].forEach(o => Object.setPrototypeOf(o, null));   // taipan seperti "constructor" bukan arahan

  /* ---------- Teks maklumat ---------- */
  const chat = (t, n) => t.chat.slice(n).map(c => `${IT.clock(c.t)} ${c.me ? 'IT: ' : c.sys ? '* ' : ''}${c.x}`).join('\n');
  const talk = (id, f) => { const t = Sim.find(id), n = t.chat.length; if (t.state !== 'buka') return 'Tiket ini sudah ditutup.'; if (IT.ui) IT.ui.tid = t.id; f(); return (chat(t, n) || 'Tiada perubahan. Tindakan ini sudah dibuat.') + (t.state === 'selesai' ? `\nTiket ditutup. ${t.rating} daripada 5, +${t.xp} mata.\n${IT.TPL[t.tpl].why}` : ''); };
  const tickets = S => { const l = S.tickets.filter(t => t.state === 'buka').sort((a, b) => a.pri - b.pri); return l.length ? rows(['NO', 'P', 'BAKI', 'DARIPADA', 'PERKARA'], l.map(t => [t.id, 'P' + t.pri, (t.sla - S.t + t.born) + 'm', t.who ? nm(S.w, t.who) : 'Pemantauan', t.subj])) : 'Tiada tiket terbuka.'; };
  const ticket = (S, id) => { const t = Sim.find(id), u = t.who && S.w.users[t.who], q = Sim.questions(t); if (IT.ui) IT.ui.tid = t.id; return `#${t.id} P${t.pri} ${t.subj}\n` + (u ? `${u.name}, ${u.title}, ${IT.FLOORS[u.floor]}. ID ${u.id}, ${u.pc || 'tiada PC'}, sambungan ${u.ext}\n` : 'Sistem pemantauan\n') + chat(t, 0) + (q.length ? '\n\nSoalan:\n' + q.map((x, i) => `${i + 1}. ${x[0]}${t.asked.includes(i) ? ' (sudah)' : ''}`).join('\n') : ''); };
  const seen = (S, d) => S.seen[d] && ['Pemeriksaan', S.seen[d]];
  function pcInfo(S, id) { const w = S.w, p = w.pcs[id], n = IT.pcNet(w, id), r = IT.reach(w, id), x = IT.portOf(w, id); return kv([['PC', `${id}, ${nm(w, p.user)}, ${IT.FLOORS[p.floor]}`], ['Dari jauh', yn(r, 'boleh dikawal', 'tidak boleh dicapai')], ['Kabel', yn(n.link, 'ada sambungan', 'tiada sambungan')], ['Alamat IP', n.ip || 'tiada'], ['Internet', yn(n.inet, 'ada', 'tiada')], ['Port', `${x.s.id} ${x.p.n}`], p.iso && ['Pengasingan', 'diasingkan'], r && ['CPU', `${p.cpu}%, ${p.hot ? 97 : 44 + p.cpu % 9}°C`], r && ['Memori', `${p.mem}% daripada ${p.ram} GB`], r && ['Cakera C:', pct(p.disk) + ' GB'], r && ['Jam', IT.clock(S.t - p.skew)], r && ['Proses', p.procs.map(q => `${q.n} (${q.cpu}%)`).join(', ') || 'biasa'], r && ['Aplikasi', Object.entries(p.apps).map(([a, v]) => `${a} ${v}${v === IT.APPS[a] ? '' : ` (standard ${IT.APPS[a]})`}`).join(', ')], seen(S, id)]) + (r ? '\n\n' + IT.pcLog(w, id).map(l => `[${l[0].toUpperCase()}] ${l[1]}`).join('\n') : ''); }
  function userInfo(S, id) { const u = S.w.users[id]; return kv([['Nama', `${u.name}, ${u.title}`], ['Aktif', yn(u.active)], ['Dikunci', yn(u.locked)], ['Kata laluan', yn(u.pwOld, 'tamat tempoh', 'sah')], ['Dua langkah', yn(u.mfa, 'didaftarkan', 'peranti tidak sah')], ['Kumpulan', u.groups.join(', ') || 'tiada'], ['Lesen', yn(u.lic, 'ada', 'tiada')], ['Log masuk', u.login], ['PC', u.pc || 'belum ada'], ['Sambungan', u.ext]]); }
  function portList(S, id) { const s = S.w.sw[id]; return !IT.swUp(s) ? `${id} tidak menjawab.${S.seen[id] ? '\n' + S.seen[id] : ''}` : rows(['PORT', 'STATUS', 'VLAN', 'PoE', 'RALAT', 'PERANTI'], s.ports.filter(p => p.dev).map(p => [p.n, yn(p.on, 'hidup', 'MATI'), p.vlan, yn(p.poe), p.err, p.dev])); }
  function portInfo(S, id, n) { const p = S.w.sw[id].ports[n - 1]; return !IT.swUp(S.w.sw[id]) ? `${id} tidak menjawab.` : kv([['Port', `${id} ${n}`], ['Peranti', p.dev || 'kosong'], ['Status', yn(p.on, 'hidup', 'mati')], ['VLAN', `${p.vlan} ${IT.VLAN[p.vlan] || ''}`], ['PoE', yn(p.poe, 'hidup', 'mati')], ['Ralat', p.err]]); }
  function srvInfo(S, id) { const w = S.w, s = w.srv[id], up = IT.srvUp(w, id); return kv([['Pelayan', `${id}, ${s.role}`], ['Status', yn(up, 'menjawab', 'TIDAK MENJAWAB')], up && ['CPU', s.cpu + '%'], up && ['Cakera', pct(s.disk) + ' GB'], up && ['Log lama', s.junk + ' GB boleh dibuang'], up && ['Proses', s.procs.map(p => `${p.n} (${p.cpu}%)`).join(', ') || 'biasa'], ['RAID', yn(s.diskBad, `bay ${s.diskBad} gagal`, '4 cakera sihat')], ['Bekalan kuasa', yn(s.psuBad, '1 daripada 2', '2 daripada 2')], ['Kemas kini', s.plan ? 'dijadualkan 23:00' : s.patch], ['Snapshot', yn(s.snap, 'ada', 'tiada')], id === 'WEB01' && ['Sijil SSL', s.cert > 0 ? `sah ${s.cert} hari` : 'tamat tempoh'], seen(S, id)]) + (up ? '\n\n' + Object.entries(s.svc).map(([n, v]) => `${v ? 'BERJALAN' : 'BERHENTI'}  ${n}`).join('\n') : '') + '\n\n' + IT.srvLog(w, id).map(l => `[${l[0].toUpperCase()}] ${l[1]}`).join('\n'); }
  function telInfo(S, id) { const w = S.w, e = w.ext[id], x = IT.portOf(w, 'TEL-' + id); return kv([['Telefon', `TEL-${id}, ${nm(w, e.user)}`], ['Pendaftaran', yn(IT.extReg(w, id), 'berdaftar', 'TIDAK BERDAFTAR')], ['Port', x ? `${x.s.id} ${x.p.n}, VLAN ${x.p.vlan}, PoE ${yn(x.p.poe, 'hidup', 'mati')}` : 'belum dipasang'], ['Pemajuan', e.fwd || 'tiada'], ['Jangan ganggu', yn(e.dnd, 'hidup', 'mati')], ['PIN', yn(e.pin, 'ditetapkan', 'terkunci')], ['Mel suara', e.vm], seen(S, 'TEL-' + id)]); }
  function alerts(S) { const w = S.w, L = []; Object.values(w.pcs).filter(p => p.bad).forEach(p => L.push(`${p.id}: ${p.id === w.outbreak ? 'kunci_fail.exe mengunci fail dalam folder dikongsi' : 'program tidak dikenali berhubung ke luar'}${p.iso ? ' (diasingkan)' : ''}`)); Object.values(w.users).filter(u => u.stolen || (u.mail.fwd && !w.users[u.mail.fwd])).forEach(u => L.push(`${u.id}: log masuk luar negara atau e-mel dimajukan ke luar`)); Object.values(w.cloud.folders).filter(f => f.sens && f.link === 'awam').forEach(f => L.push(`${f.id}: folder sulit mempunyai pautan awam`)); if (w.net.any) L.push('Tembok api membenarkan semua trafik'); Object.values(w.srv).filter(s => s.patch !== 'terkini').forEach(s => L.push(`${s.id}: kemas kini kritikal belum dipasang`)); return L.join('\n') || 'Tiada amaran aktif.'; }
  function questInfo(S, id) {
    const q = S.quest.find(x => x.id === +id), c = IT.CHK[q.k], n = S.quest.indexOf(q) + 1, L = [`${n}. ${c.t}`, c.why]; if (q.state === 'siap') return L.concat(`Siap, +${q.xp} mata.`).join('\n'); if (q.msg) L.push('! ' + q.msg);
    if (c.via === 'ronda') { const r = c.read(S.w); L.push('', r.q, ...r.opts.map((o, i) => `  ${i + 1}. ${o}`), `Taip semakan ${n} catat <nombor>.`); }
    else if (c.via === 'telefon') L.push('', ...q.c.us.map(u => `  [${q.c.ok.includes(u) ? 'x' : ' '}] ${nm(S.w, u)} (${u})`), 'Taip telefon <orang> atau emel <orang>.');
    else if (q.state === 'baru') L.push('', `Kepada: ${c.to(S.w)}`, ...q.c.o.map((i, k) => q.off.includes(i) ? `  ${k + 1}. (ditarik balik)` : `  ${k + 1}. ${c.drafts[i][0]}: ${typeof c.drafts[i][1] === 'function' ? c.drafts[i][1](q.c) : c.drafts[i][1]}`), `Taip semakan ${n} draf <nombor>.`);
    else if (q.state === 'menunggu') { const m = S.mails.find(x => x.quest === q.id); L.push('', m && m.reply ? `Balasan sudah tiba. Taip semakan ${n} baca.` : 'Menunggu balasan.'); }
    else L.push('', `${S.w.users[q.from] ? nm(S.w, q.from) : q.from}: ${q.reply}`, ...(c.pick ? [c.pick.q, ...c.pick.opts.map((o, i) => `  ${i + 1}. ${o}`), `Taip semakan ${n} pilih <nombor>.`] : ['Tindakan: ' + c.next(S.w, q.c)]));
    return L.join('\n');
  }
  function quest(S, id, via, f) { const q = S.quest.find(x => x.id === +id); if (q.state === 'siap') return 'Semakan ini sudah siap.'; if (IT.CHK[q.k].via !== via) return 'Tindakan itu tidak sesuai untuk semakan ini.\n' + questInfo(S, id); return f(q) || questInfo(S, id); }

  /* ---------- Bantuan ---------- */
  const HELP = () => 'Tulis: <kumpulan> <sasaran> <tindakan>. Contoh: pc PC-006 mula, sandaran DB01 jalan, tiket\nTekan Tab untuk melengkapkan. Taip help <kumpulan> untuk semua tindakannya.\n\n' + rows(['KUMPULAN', 'KEGUNAAN'], Object.entries(G).map(([k, g]) => [k, g.d])) + '\n\n' + rows(['ARAHAN', 'KEGUNAAN'], Object.entries(ONE).map(([k, o]) => [k + (o[1] && k !== 'help' ? ` <${TARGET[o[1]]}>` : ''), o[0]]));
  function helpOf(k) {
    if (ONE[k]) return `${k}${ONE[k][1] && k !== 'help' ? ` <${TARGET[ONE[k][1]]}>` : ''}\n${ONE[k][0]}`;
    const g = G[k], one = (pre, o) => Object.entries(o || {}).map(([v, r]) => { const d = typeof r[0] === 'string' && IT.ACT[r[0]]; return [`${pre}${v.split(' ')[0]}${r[2] ? ` <${TARGET[r[2]] || r[2]}>` : ''}`, r[1], d ? `${d.t} min${d.use ? ', guna ' + d.use : ''}${d.cost ? ', RM ' + d.cost : ''}` : '']; });
    return `${g.d}\n\n` + rows(['ARAHAN', 'KEGUNAAN', 'MASA'], [[k + (g.t ? ` [${TARGET[g.t]}]` : ''), 'Lihat maklumat', '']].concat(one(k + ' ', g.g), one(`${k} <${TARGET[g.t]}> `, g.v)));
  }

  /* ---------- Pentafsir ---------- */
  const low = x => String(x).toLowerCase(), cands = (S, type, a) => Y[type](S.w, S, a);
  // Padankan sasaran di permulaan teks. Padanan penuh yang terpanjang dahulu, kemudian awalan yang unik.
  function take(S, type, text, a, last) {
    if (type === 'teks') return text ? [text, ''] : null;
    const t = low(text), L = cands(S, type, a), full = L.flatMap(c => c.slice(1).map(n => [c, low(n)])).filter(([, n]) => t === n || t.startsWith(n + ' ')).sort((x, y) => y[1].length - x[1].length)[0];
    if (full) return [full[0][0], text.slice(full[1].length).trim()];
    const word = last ? t : t.split(' ')[0]; if (word.length < 2) return null;
    const m = L.filter(c => c.slice(1).some(n => low(n).startsWith(word))); return m.length === 1 ? [m[0][0], text.slice(word.length).trim()] : null;
  }
  const verb = (o, word) => { const k = Object.keys(o || {}).find(v => v.split(' ').includes(low(word))); return k && o[k]; };
  const list = (S, type, a) => { const l = cands(S, type, a).map(c => c[1]); return l.length ? l.slice(0, 40).join(', ') : 'tiada'; };
  function run(S, act, args) {
    const e = Sim.act(act, args.map(String)); if (e) return e; const j = S.jobs[S.jobs.length - 1], d = IT.ACT[act];
    return `${d.lab(S.w, ...args)}. ${d.t} minit${j.floor !== undefined ? `, di ${IT.FLOORS[j.floor]}` : ''}.`;
  }
  function doRow(S, r, tgt, rest, usage) {
    const [f, , type, o] = r; let args = [].concat(tgt === undefined ? [] : tgt), want = o && o.to;
    if (type) { const v = take(S, type, rest, args, true); if (!v || v[1]) return `${rest ? `"${rest}" tidak dikenali. ` : ''}Cara guna: ${usage} <${TARGET[type] || type}>\nPilihan: ${type === 'teks' ? 'taip nilainya' : list(S, type, args)}`; if (type === 'suisan') want = v[0]; else args = args.concat(v[0]); } else if (rest) return `"${rest}" tidak diperlukan. Cara guna: ${usage}`;
    if (o && o.cur && o.cur(S.w, ...args) === want) return 'Tetapannya memang sudah begitu.';
    return typeof f === 'string' ? run(S, f, args) : f(S, ...args) || 'Siap.';
  }
  const guess = w => { const l = Y.bantu().map(x => x[0]).filter(k => k[0] === w[0] && (k.includes(w.slice(0, 3)) || w.includes(k.slice(0, 3)))); return l.length ? ` Maksud awak ${l.slice(0, 3).join(', ')}?` : ' Taip help.'; };
  const tidy = line => { let t = line.replace(/["\u201c\u201d]/g, '').trim().replace(/\s+/g, ' '); const [h, ...r] = t.split(' '), al = ALIAS[low(h)]; t = [al || low(h), ...r].join(' '); return t === 'stor beli lesen' ? 'stor lesen' : t; };
  IT.term = (S, line) => {
    const t = tidy(line); if (!t) return ''; const sp = t.indexOf(' '), cmd = sp < 0 ? t : t.slice(0, sp), rest = sp < 0 ? '' : t.slice(sp + 1).trim(), g = G[cmd], one = ONE[cmd];
    if (one) {
      if (!one[2]) return diag(S, cmd, rest.split(' ').filter(Boolean));
      if (!one[1]) return one[2](S);
      if (cmd === 'help') { const k = low(rest); return !k ? HELP() : G[ALIAS[k] || k] || ONE[ALIAS[k] || k] ? helpOf(ALIAS[k] || k) : `Tiada arahan "${rest}".` + guess(k); }
      const v = take(S, one[1], rest, [], true); return v && !v[1] ? one[2](S, v[0]) : `Cara guna: ${cmd} <${TARGET[one[1]]}>\nPilihan: ${list(S, one[1], [])}`;
    }
    if (!g) return `Arahan "${cmd}" tidak dikenali.${guess(cmd)}`;
    if (!rest) return g.i(S);
    const [w1, ...more] = rest.split(' '), gl = verb(g.g, w1); if (gl) return doRow(S, gl, undefined, more.join(' '), `${cmd} ${w1}`);
    if (!g.t) return `"${w1}" tidak dikenali.\n` + helpOf(cmd);
    if (cmd === 'port' && S.w.sw[rest.toUpperCase()]) return portList(S, rest.toUpperCase());
    const v = take(S, g.t, rest, []); if (!v) return `"${rest}" tidak dijumpai. Pilihan: ${cmd === 'port' ? 'contoh SW-1 3 atau PC-006' : list(S, g.t, [])}`;
    if (!v[1]) return g.i(S, ...[].concat(v[0]));
    const [w2, ...tail] = v[1].split(' '), r = verb(g.v, w2); if (!r) return `Tindakan "${w2}" tidak dikenali.\n` + helpOf(cmd);
    return doRow(S, r, v[0], tail.join(' '), `${cmd} ${rest.slice(0, rest.length - v[1].length).trim()} ${w2}`);
  };

  /* ---------- Cadangan semasa menaip ---------- */
  // Pulangkan [baris penuh, label] bagi setiap kemungkinan seterusnya
  IT.suggest = (S, line) => {
    const raw = line.replace(/^\s+/, ''), low1 = low(raw), names = Y.bantu().map(x => x[0]); if (S.ended) return [];
    const pick = (pre, tail, l, end = ' ') => l.filter(c => low(c).startsWith(low(tail)) && low(c) !== low(tail)).map(c => [pre + c + end, c]);
    if (!raw.includes(' ')) { if (!raw) { const f = []; if (S.ring) f.push('jawab'); if (S.call && S.call.state === 'cakap') f.push('cakap semua', 'letak'); return f.concat('tiket', 'status', 'semakan', 'sandaran', 'kerja', 'help').map(c => [c, c]); } return pick('', raw, names); }
    const h = low1.slice(0, low1.indexOf(' ')), al = ALIAS[h], cmd = al && !al.includes(' ') ? al : al ? 'stor' : h; let pre = raw.slice(0, h.length + 1), rem = raw.slice(h.length + 1).replace(/^\s+/, ''); if (al && al.includes(' ')) return pick(pre, rem, Object.keys(IT.PRICE).concat('lesen'), '');
    const main = c => c.map(x => x[1]), one = ONE[cmd], g = G[cmd];
    if (one) return one[1] && one[1] !== 'teks' ? pick(pre, rem, main(cands(S, one[1], [])), '') : [];
    if (!g) return [];
    const verbs = o => Object.keys(o || {}).map(v => v.split(' ')[0]), arg = (r, a, p, x) => r[2] && r[2] !== 'teks' ? pick(p, x, main(cands(S, r[2], a)), '') : [], sp = rem.indexOf(' ');
    if (sp > 0) { const gl = verb(g.g, rem.slice(0, sp)); if (gl) return arg(gl, [], pre + rem.slice(0, sp + 1), rem.slice(sp + 1)); }
    if (!g.t) return pick(pre, rem, verbs(g.g));
    const hit = cands(S, g.t, []).flatMap(c => c.slice(1).map(n => [c, n])).filter(([, n]) => low(rem).startsWith(low(n) + ' ')).sort((a, b) => b[1].length - a[1].length)[0];
    if (!hit) return pick(pre, rem, verbs(g.g).concat(main(cands(S, g.t, []))));
    pre += rem.slice(0, hit[1].length + 1); rem = rem.slice(hit[1].length + 1); const s2 = rem.indexOf(' ');
    if (s2 < 0) return pick(pre, rem, verbs(g.v)); const r = verb(g.v, rem.slice(0, s2)); return r ? arg(r, [].concat(hit[0][0]), pre + rem.slice(0, s2 + 1), rem.slice(s2 + 1)) : [];
  };
  // Tab: lengkapkan setakat bahagian yang sama antara semua cadangan
  IT.complete = (S, line) => { const l = IT.suggest(S, line).map(x => x[0]); if (!l.length) return [line, []]; let p = l[0]; l.forEach(x => { while (!low(x).startsWith(low(p))) p = p.slice(0, -1); }); return [p.length >= line.length ? p : line, l]; };
  // Arahan yang sepadan dengan satu tindakan permainan. Digunakan oleh ujian supaya tiada tindakan yang tertinggal.
  IT.toCommand = (S, act, args) => {
    if (act.startsWith('kit.')) return `pc ${args[0]} ganti ${act.slice(4)}`; if (act === 'look') return { BILIK: 'bilik periksa' }[args[0]] || `${args[0].startsWith('TEL') ? 'tel' : args[0].startsWith('PC') ? 'pc' : args[0].startsWith('SW') ? 'suis' : args[0].startsWith('AP') ? 'wifi' : args[0].startsWith('PRN') ? 'cetak' : args[0].startsWith('CAM') ? 'kamera' : args[0].startsWith('PINTU') ? 'pintu' : 'pelayan'} ${args[0]} periksa`;
    for (const [k, g] of Object.entries(G)) for (const [set, tgt] of [[g.g, false], [g.v, true]]) for (const [v, r] of Object.entries(set || {})) {
      if (r[0] !== act) continue; const n = tgt ? (g.t === 'port' ? 2 : 1) : 0, o = r[3], a = args.slice(n); if (o && o.to !== undefined && o.cur(S.w, ...args) === o.to) continue;
      const name = r[2] && r[2] !== 'teks' && r[2] !== 'suisan' ? (cands(S, r[2], args.slice(0, n)).find(c => c[0] === a[0]) || [])[1] : r[2] === 'suisan' ? (o.cur(S.w, ...args) ? 'mati' : 'hidup') : a[0];
      return [k, ...args.slice(0, n), v.split(' ')[0], name].filter(x => x !== undefined).join(' ');
    }
    return null;
  };
  // Berita yang ditulis sendiri ke dalam terminal
  IT.termNote = (S, k, v) => { const c = IT.clock(S.t); return k === 'toast' ? `[${c}] ${v.x}` : k === 'ticket' ? `[${c}] Tiket baharu #${v.id} P${v.pri}: ${v.subj}` : k === 'ring' ? `[${c}] Telefon berdering: ${v.who ? nm(S.w, v.who) : 'pemantauan'}. Taip jawab.` : k === 'mail' ? `[${c}] Balasan daripada ${v.reply[0]}. Taip baca ${v.id}.` : k === 'call' ? (v.state === 'cakap' ? `[${c}] ${v.log[0].x}\nTaip cakap semua, atau pilih:\n${IT.TOPICS.map((t, i) => `  ${i + 1}. ${t[1]}`).join('\n')}` : `[${c}] ${v.end}`) : null; };

  /* ---------- Alat diagnostik ---------- */
  function diag(S, cmd, a) {
    const w = S.w, arg = a[0] || '', up = arg.toUpperCase();
    switch (cmd) {
      case 'ping': {
        if (!arg) return 'Cara guna: ping <nama atau IP>';
        const r = resolve(w, arg); if (r.err) return r.err;
        const ms = alive(w, r.ip); return `Ping ${arg} [${r.ip}]\n` + (ms ? [1, 2, 3].map(i => `Balasan daripada ${r.ip}: masa=${ms + i % 2}ms`).join('\n') + '\n3 dihantar, 3 diterima, 0% hilang' : [1, 2, 3].map(() => 'Tamat masa.').join('\n') + '\n3 dihantar, 0 diterima, 100% hilang');
      }
      case 'nslookup': { if (!arg) return 'Cara guna: nslookup <nama>'; const r = resolve(w, arg); return r.err || `Pelayan: 10.10.40.10\nNama: ${arg}\n${r.type === 'TXT' ? 'Teks' : 'Alamat'}: ${r.ip}`; }
      case 'tracert': {
        if (!arg) return 'Cara guna: tracert <nama atau IP>'; const r = resolve(w, arg); if (r.err) return r.err;
        const L = [`Laluan ke ${arg} [${r.ip}]`, '1  1ms  SW-TERAS 10.10.10.1']; if (r.ip.startsWith('10.')) L.push(alive(w, r.ip) ? `2  1ms  ${r.ip}` : '2  *    Tamat masa'); else { L.push('2  1ms  Tembok api 10.10.99.1'); const i = w.net.isp[w.net.wan]; if (i.hang) L.push('3  *    Modem tidak menjawab'); else if (!i.up) L.push(`3  2ms  Modem ${i.name}`, '4  *    Tiada laluan daripada penyedia'); else L.push(`3  2ms  Modem ${i.name}`, `4  ${alive(w, r.ip)}ms  ${r.ip}`); }
        return L.join('\n');
      }
      case 'ipconfig': {
        const hit = take(S, 'pc', a.join(' '), [], true); if (!hit) return 'Cara guna: ipconfig <PC>, contoh: ipconfig PC-003';
        const id = hit[0], n = IT.pcNet(w, id), p = w.pcs[id]; return `${id} (${w.users[p.user].name})\nSambungan  : ${n.link ? 'ada' : 'tiada'}\nAlamat IP  : ${n.ip || 'tiada'}\nPunca IP   : ${p.stat ? 'ditulis manual' : 'DHCP'}\nDNS        : 10.10.40.10\nInternet   : ${n.inet ? 'ada' : 'tiada'}`;
      }
      case 'service': {
        const s = w.srv[up]; if (!s) return `Cara guna: service <pelayan>. Pelayan: ${Object.keys(w.srv).join(', ')}`;
        if (!IT.srvUp(w, up)) return `${up} tidak menjawab.`;
        if ((a[1] || '').toLowerCase() === 'restart') { const want = a.slice(2).join(' ').toLowerCase(), n = Object.keys(s.svc).find(x => x.toLowerCase() === want); if (!n) return `Perkhidmatan pada ${up}: ${Object.keys(s.svc).join(', ')}`; return run(S, 'srv.svc', [up, n]); }
        return Object.entries(s.svc).map(([n, ok]) => `${ok ? 'BERJALAN' : 'BERHENTI'}  ${n}`).join('\n');
      }
      case 'df': { const s = w.srv[up]; if (!s) return `Cara guna: df <pelayan>. Pelayan: ${Object.keys(w.srv).join(', ')}`; if (!IT.srvUp(w, up)) return `${up} tidak menjawab.`; return `${up}: ${s.disk[0]} GB daripada ${s.disk[1]} GB digunakan (${Math.round(s.disk[0] / s.disk[1] * 100)}%)`; }
      case 'log': { if (w.srv[up]) return IT.srvLog(w, up).map(l => `[${l[0].toUpperCase()}] ${l[1]}`).join('\n'); if (w.pcs[up]) return IT.reach(w, up) ? IT.pcLog(w, up).map(l => `[${l[0].toUpperCase()}] ${l[1]}`).join('\n') : `${up} tidak boleh dicapai dari jauh.`; return 'Cara guna: log <pelayan atau PC>'; }
    }
    return '';
  }
})(typeof window !== 'undefined' ? window : globalThis);
