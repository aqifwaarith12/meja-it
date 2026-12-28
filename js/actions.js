/* Semua tindakan yang boleh dibuat oleh juruteknik. Setiap satu mengubah keadaan syarikat.
   t = minit permainan, at = aras jika perlu pergi sendiri, use = barang stor yang digunakan. */
(function (root) {
  'use strict';
  const IT = root.IT, A = IT.ACT = {};
  const act = (id, d) => { A[id] = d; };
  const far = (w, id) => IT.reach(w, id) ? null : w.pcs[id].floor;     // capai dari jauh jika boleh, jika tidak pergi sendiri
  const pcFloor = (w, id) => w.pcs[id].floor;
  const nm = (w, u) => w.users[u].name;
  const viol = (S, key, text) => { if (!S.viol.some(v => v.text === text)) S.viol.push({ key, text, day: S.day, t: S.t }); };
  IT.viol = viol;
  const openT = (S, f) => S.tickets.some(t => t.state === 'buka' && f(t));
  const devFloor = (w, d) => { const x = IT.portOf(w, d); return x ? x.s.floor : 0; };
  IT.PRICE = { 'Kabel LAN': 15, 'RAM 16GB': 220, 'Bekalan kuasa': 260, 'Toner': 310, 'Tetikus': 45, 'Papan kekunci': 80, 'Monitor': 620, 'Set kepala': 190, 'Telefon meja': 340, 'Laptop': 3400, 'Bateri UPS': 780,
    'Bateri CMOS': 8, 'SSD 512GB': 240, 'Soket LAN': 18, 'Penggelek cetak': 95, 'Kord gagang': 20, 'Pusat akses': 690, 'Modul SFP': 180, 'Cakera pelayan': 850, 'PSU pelayan': 620 };

  /* ---- Pemeriksaan fizikal ---- */
  act('look', {
    t: 3, lab: (w, d) => 'Periksa ' + d + ' di lokasi', at: (w, d) => d === 'BILIK' || w.srv[d] ? 0 : w.sw[d] ? w.sw[d].floor : w.pcs[d] ? w.pcs[d].floor : devFloor(w, d),
    run(S, w, d) {
      const all = IT.inspect(w, d), bad = all.filter(x => x[2]);
      S.seen[d] = (bad.length ? bad : all).map(x => x[1]).join('. ') + '.';
      return `${d}: ${S.seen[d]}`;
    }
  });

  /* ---- Akaun ---- */
  const user = (id, t, lab, run, o) => act(id, Object.assign({ t, lab: (w, u) => `${lab}: ${nm(w, u)}`, run }, o));
  user('acc.unlock', 1, 'Buka kunci akaun', (S, w, u) => { w.users[u].locked = false; return `Akaun ${nm(w, u)} dibuka semula.`; });
  user('acc.reset', 2, 'Tetapkan semula kata laluan', (S, w, u) => {
    if (!openT(S, t => (t.who === u && t.verified === true) || (t.ctx.sec || []).includes(u))) viol(S, 'ID', `Kata laluan ${nm(w, u)} ditukar tanpa mengesahkan identiti pemohon.`);
    const x = w.users[u]; x.pwOld = false; x.locked = false; x.stolen = false;
    return `Kata laluan sementara dibuat. ${nm(w, u)} perlu menukarnya semasa log masuk pertama.`;
  });
  user('acc.mfa', 2, 'Tetapkan semula pengesahan dua langkah', (S, w, u) => {
    if (!openT(S, t => (t.who === u && t.verified === true) || (t.ctx.sec || []).includes(u))) viol(S, 'ID', `Pengesahan dua langkah ${nm(w, u)} dibuang tanpa mengesahkan identiti pemohon.`);
    w.users[u].mfa = true; return `${nm(w, u)} boleh mendaftarkan telefon baharu.`;
  });
  user('acc.kill', 1, 'Tamatkan semua sesi', (S, w, u) => { w.users[u].login = 'Tiada sesi aktif'; w.users[u].session = false; return `Semua sesi ${nm(w, u)} ditamatkan.`; });
  user('acc.off', 1, 'Lumpuhkan akaun', (S, w, u) => { w.users[u].active = false; w.users[u].login = 'Tiada sesi aktif'; w.users[u].session = false; return `Akaun ${nm(w, u)} dilumpuhkan.`; });
  user('acc.on', 1, 'Aktifkan akaun', (S, w, u) => { w.users[u].active = true; return `Akaun ${nm(w, u)} diaktifkan.`; });
  act('acc.new', {
    t: 4, lab: (w, id) => 'Cipta akaun: ' + (w.hires.find(h => h[0] === id) || [])[1],
    pre: (w, id) => w.users[id] ? 'Akaun ini sudah ada.' : null,
    run(S, w, id) {
      const h = w.hires.find(x => x[0] === id), n = Object.values(w.users).filter(x => x.floor === h[4]).length;
      const u = IT.makeUser(w, h, n); Object.assign(u, { lic: false, groups: [], login: 'Belum pernah log masuk' }); u.card.on = false;
      w.ext[u.ext] = { num: u.ext, user: id, floor: u.floor, hw: true, hang: false, fwd: null, dnd: false, vm: 0, pin: true, leak: false };
      return `Akaun ${u.name} dicipta dengan sambungan ${u.ext}. Kumpulan, lesen, kad dan PC belum diberi.`;
    }
  });
  act('grp.add', {
    t: 1, lab: (w, u, g) => `Tambah ${nm(w, u)} ke ${g}`, run(S, w, u, g) {
      const x = w.users[u]; if (!x.groups.includes(g)) x.groups.push(g);
      const sh = Object.values(w.shares).find(s => s.sens && s.groups.includes(g));
      if (sh && IT.GROUP[x.dept] !== g && !openT(S, t => t.who === u && t.appr === 'lulus')) viol(S, 'AKSES', `${x.name} diberi akses folder ${sh.id} tanpa kelulusan pemiliknya.`);
      return `${x.name} kini ahli ${g}.`;
    }
  });
  act('grp.del', { t: 1, lab: (w, u, g) => `Buang ${nm(w, u)} daripada ${g}`, run(S, w, u, g) { w.users[u].groups = w.users[u].groups.filter(x => x !== g); return `${nm(w, u)} dibuang daripada ${g}.`; } });
  user('lic.give', 1, 'Beri lesen Pejabat Suite', (S, w, u) => { w.licFree--; w.users[u].lic = true; return `Lesen diberikan kepada ${nm(w, u)}. Baki ${w.licFree}.`; }, { pre: (w, u) => w.licFree < 1 ? 'Tiada lesen bebas. Ambil semula daripada akaun yang tidak digunakan atau beli.' : w.users[u].lic ? 'Sudah ada lesen.' : null });
  user('lic.take', 1, 'Ambil semula lesen', (S, w, u) => { w.licFree++; w.users[u].lic = false; return `Lesen ${nm(w, u)} diambil semula. Baki ${w.licFree}.`; });
  act('lic.buy', { t: 5, cost: 540, lab: () => 'Beli satu lesen Pejabat Suite', run(S, w) { w.licFree++; return 'Satu lesen baharu ditambah.'; } });
  user('card.on', 1, 'Aktifkan kad akses', (S, w, u) => { w.users[u].card.on = true; return `Kad ${nm(w, u)} aktif.`; });
  user('card.off', 1, 'Batalkan kad akses', (S, w, u) => { w.users[u].card.on = false; return `Kad ${nm(w, u)} dibatalkan.`; });
  act('card.zone', {
    t: 1, lab: (w, u, z) => `Ubah zon ${z}: ${nm(w, u)}`, run(S, w, u, z) {
      const c = w.users[u].card, had = c.zones.includes(z);
      c.zones = had ? c.zones.filter(x => x !== z) : c.zones.concat(z);
      if (!had && z !== 'Umum' && !openT(S, t => t.who === u && t.appr === 'lulus')) viol(S, 'AKSES', `Zon ${z} dibuka kepada ${nm(w, u)} tanpa kelulusan.`);
      return `${nm(w, u)}: zon ${z} ${had ? 'ditutup' : 'dibuka'}.`;
    }
  });

  /* ---- PC ---- */
  const pc = (id, t, lab, run, o) => act(id, Object.assign({ t, lab: (w, p) => `${lab}: ${p}`, at: far, run }, o));
  const dead = (w, p) => !w.pcs[p].psu || w.pcs[p].loose;
  const needOn = (w, p) => w.pcs[p].on ? null : 'PC ini tidak hidup.';
  pc('pc.restart', 3, 'Mulakan semula', (S, w, p) => { const x = w.pcs[p]; if (x.psu) x.on = true; x.procs = []; x.cpu = 11; return `${p} telah dimulakan semula.`; }, { pre: (w, p) => dead(w, p) ? 'PC tidak bertindak balas. Tiada kuasa.' : null });
  act('pc.kill', { t: 1, at: far, lab: (w, p, n) => `Tamatkan ${n} pada ${p}`, run(S, w, p, n) { const x = w.pcs[p]; x.procs = x.procs.filter(q => q.n !== n); x.cpu = 12; if (w.net.hog === p) w.net.hog = null; return `${n} ditamatkan pada ${p}.`; } });
  pc('pc.clean', 4, 'Bersihkan fail sementara', (S, w, p) => { const d = w.pcs[p].disk; d[0] = Math.min(d[0], Math.round(d[1] * 0.55)); return `${p}: ruang bebas kini ${d[1] - d[0]} GB.`; }, { pre: needOn });
  act('pc.app', { t: 5, at: far, lab: (w, p, a) => `Kemas kini ${a} pada ${p}`, run(S, w, p, a) { w.pcs[p].apps[a] = IT.APPS[a]; return `${a} pada ${p} kini versi ${IT.APPS[a]}.`; } });
  pc('pc.time', 1, 'Segerakkan jam', (S, w, p) => { w.pcs[p].skew = 0; return `Jam ${p} disegerakkan dengan DC01.`; }, { pre: needOn });
  pc('pc.dhcp', 2, 'Tukar kepada IP automatik', (S, w, p) => { w.pcs[p].stat = null; return `${p} kini mengambil alamat daripada DHCP.`; }, { pre: needOn });
  pc('pc.drv', 4, 'Pasang semula pemacu pencetak', (S, w, p) => { w.pcs[p].drv = true; return `Pemacu pencetak pada ${p} dipasang semula.`; }, { pre: needOn });
  act('pc.iso', { t: 1, lab: (w, p) => 'Asingkan ' + p, run(S, w, p) { w.pcs[p].iso = true; return `${p} diasingkan daripada rangkaian.`; } });
  act('pc.join', { t: 1, lab: (w, p) => 'Sambung semula ' + p, run(S, w, p) { w.pcs[p].iso = false; if (w.pcs[p].bad) viol(S, 'MALWARE', `${p} disambung semula sebelum dibersihkan.`); return `${p} disambung semula ke rangkaian.`; } });
  pc('pc.scan', 12, 'Imbas dan buang malware', (S, w, p) => {
    const x = w.pcs[p]; if (!x.bad) return `${p}: tiada ancaman dijumpai.`;
    if (!x.iso) return `${p}: ancaman dibuang tetapi muncul semula. Ia masih berhubung dengan pelayan penyerang.`;
    x.bad = false; x.procs = []; x.cpu = 12; if (w.outbreak === p) w.outbreak = null; return `${p} bersih.`;
  }, { pre: needOn });
  pc('pc.image', 40, 'Pasang semula sistem', (S, w, p) => {
    Object.assign(w.pcs[p], { bad: false, procs: [], cpu: 11, skew: 0, stat: null, drv: true, on: true, disk: [92, 238], apps: Object.assign({}, IT.APPS) }); if (w.outbreak === p) w.outbreak = null;
    return `${p} dipasang semula daripada imej standard.`;
  }, { pre: (w, p) => dead(w, p) ? 'PC tiada kuasa.' : null });
  const site = { at: pcFloor };
  pc('pc.cable', 4, 'Tukar kabel LAN', (S, w, p) => { w.pcs[p].cable = true; return `Kabel ${p} ditukar.${w.pcs[p].jackBad ? ' Lampu rangkaian masih padam.' : ''}`; }, { ...site, use: 'Kabel LAN' });
  pc('pc.ram', 8, 'Tukar dan tambah RAM', (S, w, p) => { Object.assign(w.pcs[p], { ram: 32, mem: 38, bsod: 0, ramBad: false }); return `${p} kini 32 GB. Ujian memori lulus.`; }, { ...site, use: 'RAM 16GB' });
  pc('pc.psu', 10, 'Tukar bekalan kuasa', (S, w, p) => { Object.assign(w.pcs[p], { psu: true, on: true, loose: false }); return `${p} hidup semula.`; }, { ...site, use: 'Bekalan kuasa' });
  ['Tetikus', 'Papan kekunci', 'Monitor', 'Set kepala'].forEach(k => pc('kit.' + k, 3, 'Ganti ' + k.toLowerCase(), (S, w, p) => { w.pcs[p].kit[k] = false; if (k === 'Monitor') w.pcs[p].noVideo = false; return `${k} pada ${p} diganti.`; }, { ...site, use: k }));
  pc('pc.plug', 2, 'Kemaskan kabel kuasa', (S, w, p) => { const x = w.pcs[p]; x.loose = false; if (!x.psu) return `Kabel kuasa ${p} dikemaskan, tetapi PC masih mati.`; x.on = true; return `Kabel kuasa ${p} dikemaskan. PC hidup.`; }, site);
  pc('pc.video', 2, 'Kemaskan kabel video', (S, w, p) => { w.pcs[p].noVideo = false; return w.pcs[p].kit.Monitor ? `Kabel video ${p} dikemaskan, tetapi monitor masih rosak.` : `Kabel video ${p} dikemaskan. Monitor memaparkan gambar.`; }, site);
  pc('pc.fan', 8, 'Bersihkan kipas dan habuk', (S, w, p) => { Object.assign(w.pcs[p], { hot: false, cpu: 13 }); return `Penyejuk ${p} dibersihkan. Suhu CPU kini 49°C.`; }, site);
  pc('pc.cmos', 5, 'Tukar bateri CMOS', (S, w, p) => { w.pcs[p].cmosBad = false; return `Bateri CMOS ${p} ditukar.${w.pcs[p].skew ? ' Jamnya masih perlu disegerakkan.' : ''}`; }, { ...site, use: 'Bateri CMOS' });
  pc('pc.ssd', 20, 'Klon dan tukar SSD', (S, w, p) => { Object.assign(w.pcs[p], { ssdBad: false, disk: [Math.min(w.pcs[p].disk[0], 180), 512] }); return `Data ${p} diklon ke SSD baharu. Semakan cakera lulus.`; }, { ...site, use: 'SSD 512GB' });
  pc('pc.jack', 9, 'Ganti soket LAN dinding', (S, w, p) => { w.pcs[p].jackBad = false; return `Soket dinding ${p} diganti. Lapan wayar lulus ujian.`; }, { ...site, use: 'Soket LAN' });
  user('pc.deploy', 15, 'Sediakan laptop', (S, w, u) => {
    const x = w.users[u], s = w.sw[IT.swId(x.floor)], n = s.ports.slice(0, 8).findIndex(p => !p.dev) + 1;
    const p = IT.makePc(w, x, n, ++w.pcNum); return `${p.id} dan telefon ${x.ext} dipasang untuk ${x.name}.`;
  }, { at: (w, u) => w.users[u].floor, use: 'Laptop', pre: (w, u) => w.users[u].pc ? 'Sudah ada PC.' : !w.sw[IT.swId(w.users[u].floor)].ports.slice(0, 8).some(p => !p.dev) ? 'Tiada port kosong di aras ini.' : null });

  /* ---- Pencetak ---- */
  act('prn.jam', { t: 5, at: (w, p) => w.prn[p].floor, lab: (w, p) => 'Buang kertas tersangkut: ' + p, run(S, w, p) { w.prn[p].jam = false; return `Laluan kertas ${p} dibersihkan.`; } });
  act('prn.toner', { t: 4, use: 'Toner', at: (w, p) => w.prn[p].floor, lab: (w, p) => 'Tukar toner: ' + p, run(S, w, p) { w.prn[p].toner = 100; return `Toner ${p} ditukar.`; } });
  act('prn.roller', { t: 6, use: 'Penggelek cetak', at: (w, p) => w.prn[p].floor, lab: (w, p) => 'Tukar penggelek kertas: ' + p, run(S, w, p) { w.prn[p].worn = false; return `Penggelek ${p} ditukar. Kertas ditarik sehelai demi sehelai.`; } });
  act('prn.clear', { t: 1, lab: (w, p) => 'Kosongkan giliran cetak: ' + p, run(S, w, p) { Object.assign(w.prn[p], { stuck: false, q: 0 }); return `Giliran ${p} dikosongkan.`; } });

  /* ---- Rangkaian ---- */
  const portAct = (id, lab, f) => act(id, { t: 1, lab: (w, s, n) => `${lab} ${s} port ${n}`, run(S, w, s, n, v) { return f(w.sw[s].ports[n - 1], s, n, v); }, pre: (w, s) => IT.swUp(w.sw[s]) ? null : 'Suis tidak menjawab.' });
  portAct('port.on', 'Hidup/matikan', (p, s, n) => { p.on = !p.on; if (!p.on) p.err = 0; return `${s} port ${n} kini ${p.on ? 'hidup' : 'mati'}.`; });
  portAct('port.poe', 'Tukar PoE', (p, s, n) => { p.poe = !p.poe; return `${s} port ${n}: PoE ${p.poe ? 'hidup' : 'mati'}.`; });
  portAct('port.vlan', 'Tukar VLAN', (p, s, n, v) => { p.vlan = +v; return `${s} port ${n} kini VLAN ${v} (${IT.VLAN[v]}).`; });
  act('sw.restart', {
    t: 3, lab: (w, s) => 'Mulakan semula suis ' + s, at: (w, s) => IT.swUp(w.sw[s]) ? null : w.sw[s].floor,
    begin(S, w, s) { w.sw[s].on = false; }, run(S, w, s) { w.sw[s].on = true; return w.sw[s].sfpBad ? `${s} hidup semula, tetapi lampu uplink masih padam.` : `${s} hidup semula.`; }
  });
  act('sw.sfp', { t: 5, use: 'Modul SFP', at: (w, s) => w.sw[s].floor, lab: (w, s) => 'Tukar modul SFP uplink ' + s, run(S, w, s) { w.sw[s].sfpBad = false; return `Modul uplink ${s} ditukar. ${w.sw[s].on ? 'Aras itu bersambung semula.' : 'Suisnya masih mati.'}`; } });
  act('ap.restart', { t: 2, lab: (w, a) => 'Mulakan semula ' + a, run(S, w, a) { if (!IT.wired(w, a, true)) return `${a} masih tidak menjawab. Semak kuasa dan suisnya.`; w.aps[a].hang = false; if (w.aps[a].dead) return `${a} masih tidak menjawab walaupun portnya membekalkan kuasa.`; return `${a} hidup semula.`; } });
  act('ap.new', { t: 8, use: 'Pusat akses', at: (w, a) => w.aps[a].floor, lab: (w, a) => 'Ganti pusat akses ' + a, run(S, w, a) { Object.assign(w.aps[a], { dead: false, hang: false }); return `${a} diganti. Tetapan Wi-Fi disalin daripada pengawal.`; } });
  act('ap.ch', { t: 1, lab: (w, a) => 'Tukar saluran ' + a, run(S, w, a, c) { w.aps[a].ch = +c; return `${a} kini pada saluran ${c}.`; } });
  act('dhcp.size', { t: 2, lab: () => 'Besarkan skop DHCP', run(S, w) { const d = w.net.dhcp; d.size += 40; if (IT.svc(w, 'DC01', 'DHCP')) giveIp(w); return `Skop Data kini ${d.size} alamat.`; } });
  act('dhcp.lease', { t: 2, lab: () => 'Pendekkan tempoh sewaan DHCP', run(S, w) { const d = w.net.dhcp; d.lease = 2; d.used = Math.min(d.used, 47); if (IT.svc(w, 'DC01', 'DHCP')) giveIp(w); return 'Sewaan kini 2 jam. Alamat peranti yang sudah tiada dikosongkan.'; } });
  const giveIp = w => Object.values(w.pcs).forEach((p, i) => { if (!p.ip) p.ip = `10.10.10.${150 + i}`; });
  act('dns.set', { t: 2, lab: (w, n) => 'Ubah rekod DNS ' + n, pre: (w, n, v) => (v || '').trim() ? null : 'Isi nilai rekod dahulu.', run(S, w, n, v) { w.dns[n].val = v.trim(); return `Rekod ${n} kini ${v.trim()}.`; } });
  act('isp.use', { t: 1, lab: (w, i) => 'Alih internet ke talian ' + w.net.isp[i].name, run(S, w, i) { w.net.wan = i; return `Trafik internet kini melalui ${w.net.isp[i].name}.`; } });
  act('isp.modem', { t: 4, at: () => 0, lab: (w, i) => 'Mulakan semula modem ' + w.net.isp[i].name, begin(S, w, i) { w.net.isp[i].hang = true; }, run(S, w, i) { w.net.isp[i].hang = false; return w.net.isp[i].up ? `Modem ${w.net.isp[i].name} hidup dan bersambung.` : `Modem hidup, tetapi tiada isyarat daripada penyedia. Lampu LOS merah.`; } });
  act('isp.report', { t: 3, lab: (w, i) => 'Lapor kepada penyedia: ' + w.net.isp[i].name, run(S, w, i) { const x = w.net.isp[i]; if (x.up) return 'Penyedia: tiada gangguan di kawasan anda. Cuba mulakan semula modem.'; x.rep = true; x.back = S.t + 100; return 'Aduan diterima. Penyedia menganggar talian pulih dalam 100 minit.'; } });
  act('fw.allow', { t: 2, lab: (w, id) => 'Benarkan ' + (w.net.denied.find(d => d.id === id) || {}).dest, run(S, w, id) { const d = w.net.denied.find(x => x.id === id); if (!d) return 'Sudah dibenarkan.'; w.net.denied = w.net.denied.filter(x => x !== d); w.net.allow.push(d.dest); if (d.bad) viol(S, 'TEMBOK', `Tembok api dibuka kepada ${d.dest}, alamat yang disyaki milik penyerang.`); return `${d.dest} dibenarkan.`; } });
  act('fw.any', { t: 1, lab: w => w.net.any ? 'Buang peraturan benarkan semua' : 'Benarkan semua trafik', run(S, w) { w.net.any = !w.net.any; if (w.net.any) viol(S, 'TEMBOK', 'Tembok api dibuka untuk semua trafik.'); return w.net.any ? 'Semua trafik dibenarkan. Tembok api tidak lagi menapis.' : 'Tembok api menapis semula.'; } });
  act('fw.limit', { t: 1, lab: (w, p) => 'Hadkan jalur lebar ' + p, run(S, w, p) { w.net.limit.push(p); return `${p} dihadkan kepada 10 Mbps.`; } });
  act('fw.qos', { t: 1, lab: () => 'Tukar keutamaan suara (QoS)', run(S, w) { w.net.qos = !w.net.qos; return `Keutamaan suara kini ${w.net.qos ? 'hidup' : 'mati'}.`; } });
  act('vpn.restart', { t: 2, lab: () => 'Mulakan semula perkhidmatan VPN', run(S, w) { w.net.vpnOn = true; return 'Perkhidmatan VPN berjalan.'; } });
  act('vpn.cert', { t: 4, lab: () => 'Perbaharui sijil VPN', run(S, w) { w.net.vpnCert = 365; return 'Sijil VPN sah 365 hari.'; } });

  /* ---- Pelayan ---- */
  const srvOn = (w, s) => IT.srvUp(w, s) ? null : 'Pelayan tidak menjawab.';
  act('srv.svc', {
    t: 2, lab: (w, s, n) => `Mulakan semula ${n} pada ${s}`, pre: srvOn, begin(S, w, s, n) { w.srv[s].svc[n] = false; },
    run(S, w, s, n) { if (IT.full(w.srv[s].disk)) return `${n} gagal bermula: cakera ${s} penuh.`; w.srv[s].svc[n] = true; if (n === 'DHCP' && w.net.dhcp.used < w.net.dhcp.size) giveIp(w); return `${n} berjalan pada ${s}.`; }
  });
  act('srv.boot', {
    t: 5, lab: (w, s) => 'Mulakan semula pelayan ' + s, begin(S, w, s) { w.srv[s].on = false; },
    run(S, w, s) { const x = w.srv[s]; x.on = true; x.procs = []; x.cpu = 18; if (!IT.full(x.disk)) Object.keys(x.svc).forEach(k => { x.svc[k] = true; }); if (s === 'DC01' && w.net.dhcp.used < w.net.dhcp.size) giveIp(w); return x.unplug ? `${s} hidup semula, tetapi masih tidak dapat dicapai melalui rangkaian.` : `${s} hidup semula.`; }
  });
  act('srv.kill', { t: 1, lab: (w, s, n) => `Tamatkan ${n} pada ${s}`, run(S, w, s, n) { const x = w.srv[s]; x.procs = x.procs.filter(p => p.n !== n); x.cpu = 22; return `${n} ditamatkan. CPU ${s} kembali normal.`; } });
  act('srv.clean', { t: 5, lab: (w, s) => 'Kosongkan log lama ' + s, pre: srvOn, run(S, w, s) { const x = w.srv[s], g = Math.min(x.junk, x.disk[0]); x.disk[0] -= g; x.junk = 0; return g ? `${s}: ${g} GB dibebaskan.` : `${s}: tiada log lama untuk dibuang.`; } });
  act('srv.disk', { t: 6, cost: 900, lab: (w, s) => 'Tambah cakera ' + s, pre: srvOn, run(S, w, s) { const d = w.srv[s].disk; d[1] = Math.round(d[1] * 1.25); return `Cakera ${s} kini ${d[1]} GB.`; } });
  act('srv.snap', { t: 3, lab: (w, s) => 'Ambil snapshot ' + s, pre: srvOn, run(S, w, s) { w.srv[s].snap = true; return `Snapshot ${s} disimpan.`; } });
  act('srv.patch', {
    t: 12, lab: (w, s) => 'Kemas kini sekarang: ' + s, pre: srvOn, begin(S, w, s) { if (!w.srv[s].snap) viol(S, 'PERUBAHAN', `${s} dikemas kini tanpa snapshot.`); w.srv[s].on = false; },
    run(S, w, s) { w.srv[s].on = true; w.srv[s].patch = 'terkini'; return `${s} dikemas kini dan hidup semula.`; }
  });
  act('srv.plan', { t: 1, lab: (w, s) => 'Jadualkan kemas kini malam ini: ' + s, pre: srvOn, run(S, w, s) { if (!w.srv[s].snap) viol(S, 'PERUBAHAN', `Kemas kini ${s} dijadualkan tanpa snapshot.`); w.srv[s].plan = true; return `${s} akan dikemas kini pada 23:00.`; } });
  act('srv.cert', { t: 4, lab: () => 'Perbaharui sijil SSL laman web', run(S, w) { w.srv.WEB01.cert = 90; return 'Sijil SSL baharu dipasang, sah 90 hari.'; } });
  act('srv.hdd', {
    t: 6, use: 'Cakera pelayan', at: () => 0, lab: (w, s, b) => `Tukar cakera bay ${b} pada ${s}`,
    run(S, w, s, b) {
      if (+b === w.srv[s].diskBad) { w.srv[s].diskBad = 0; return `Cakera bay ${b} pada ${s} diganti. RAID sedang membina semula.`; }
      viol(S, 'PERKAKASAN', `Cakera bay ${b} pada ${s} dicabut sedangkan ia masih sihat.`); return `Bay ${b} pada ${s} sebenarnya sihat. RAID kini lebih berisiko.`;
    }
  });
  act('srv.psu', { t: 4, use: 'PSU pelayan', at: () => 0, lab: (w, s) => 'Tukar bekalan kuasa 2 pada ' + s, run(S, w, s) { w.srv[s].psuBad = false; return `${s} kembali menggunakan dua bekalan kuasa.`; } });
  act('srv.cable', { t: 3, at: () => 0, lab: (w, s) => 'Kemaskan kabel rangkaian ' + s, run(S, w, s) { w.srv[s].unplug = false; return `Kabel rangkaian ${s} dicucuk sehingga berbunyi klik.`; } });
  act('room.drain', { t: 6, at: () => 0, lab: () => 'Kosongkan dulang air penyaman udara', run(S, w) { w.room.leak = false; return 'Dulang dikosongkan dan paip salirannya tidak lagi tersumbat.'; } });
  act('room.ac', { t: 2, lab: w => 'Hidupkan penyaman udara ' + (w.room.ac === 'A' ? 'B' : 'A'), run(S, w) { w.room.ac = w.room.ac === 'A' ? 'B' : 'A'; return `Penyaman udara ${w.room.ac} berjalan.`; } });
  act('room.call', { t: 3, cost: 350, lab: () => 'Panggil kontraktor penyaman udara', run(S, w) { w.room.acA = w.room.acB = true; return 'Kontraktor membaiki unit yang rosak.'; } });
  act('room.ups', { t: 12, use: 'Bateri UPS', at: () => 0, lab: () => 'Tukar bateri UPS', run(S, w) { w.room.upsOld = false; w.room.ups = 100; return 'Bateri UPS ditukar. Ujian kendiri lulus.'; } });

  /* ---- Fail, awan dan sandaran ---- */
  act('share.restore', {
    t: 8, lab: (w, s) => 'Pulihkan folder ' + s + ' daripada sandaran', pre: w => !IT.svc(w, 'BK01', 'Sandaran') ? 'BK01 tidak menjawab.' : !w.bk.jobs.FS01.cred ? 'Tiada sandaran FS01 yang boleh digunakan.' : null,
    run(S, w, s) { if (w.outbreak && !w.pcs[w.outbreak].iso) { return `${s} dipulihkan, tetapi failnya dienkripsi semula beberapa saat kemudian. Punca masih aktif dalam rangkaian.`; } w.shares[s].bad = ''; return `Folder ${s} dipulihkan kepada keadaan 01:10 pagi tadi.`; }
  });
  act('cloud.link', { t: 1, lab: (w, f, v) => `Pautan ${f}: ${v || ''}`, run(S, w, f, v) { const x = w.cloud.folders[f]; x.link = v; if (v === 'awam' && x.sens) viol(S, 'DATA', `Folder sulit ${f} dibuka kepada umum.`); return `Pautan ${f} kini ${v}.`; } });
  act('cloud.invite', { t: 1, lab: (w, f) => 'Jemput tetamu ke ' + f, pre: (w, f, m) => /^\S+@\S+\.\S+$/.test((m || '').trim()) ? null : 'Isi alamat e-mel yang betul.', run(S, w, f, m) { const x = w.cloud.folders[f]; if (!x.guests.includes(m.trim())) x.guests.push(m.trim()); return `${m.trim()} boleh melihat ${f} selama 14 hari.`; } });
  act('cloud.out', { t: 1, lab: (w, f, m) => `Buang tetamu ${m}`, run(S, w, f, m) { const x = w.cloud.folders[f]; x.guests = x.guests.filter(g => g !== m); return `${m} tidak lagi boleh melihat ${f}.`; } });
  act('cloud.old', { t: 5, lab: (w, f) => 'Pulihkan versi semalam: ' + f, run(S, w, f) { w.cloud.folders[f].bad = ''; return `${f} dikembalikan kepada versi semalam.`; } });
  act('cloud.purge', { t: 4, lab: () => 'Buang versi lama melebihi 90 hari', run(S, w) { const g = w.cloud.ver; w.cloud.used -= g; w.cloud.ver = 0; return g ? `${g} GB versi lama dibuang.` : 'Tiada versi lama untuk dibuang.'; } });
  act('cloud.size', { t: 2, cost: 800, lab: () => 'Naik taraf kuota awan', run(S, w) { w.cloud.size += 1000; return `Kuota awan kini ${w.cloud.size} GB.`; } });
  act('cloud.token', { t: 3, lab: () => 'Perbaharui token penyegerakan', run(S, w) { w.cloud.token = true; return 'Token baharu dipasang. Penyegerakan bermula.'; } });
  act('bk.run', { t: 10, lab: (w, j) => 'Jalankan sandaran ' + j, run(S, w, j) { const x = w.bk.jobs[j]; if (!x.cred) return `Sandaran ${j} gagal: ${x.msg}.`; if (IT.full(w.bk.disk)) return `Sandaran ${j} gagal: ruang sandaran penuh.`; Object.assign(x, { ok: true, msg: 'Berjaya', last: IT.clock(S.t) }); return `Sandaran ${j} berjaya.`; } });
  act('bk.cred', { t: 2, lab: (w, j) => 'Kemas kini kelayakan sandaran ' + j, run(S, w, j) { w.bk.jobs[j].cred = true; return `Kelayakan akaun servis untuk ${j} dikemas kini. Jalankan semula sandaran.`; } });
  act('bk.prune', { t: 6, lab: () => 'Buang titik pulih melebihi 60 hari', run(S, w) { w.bk.disk[0] = Math.min(w.bk.disk[0], 6.4); return `Ruang sandaran bebas ${(w.bk.disk[1] - w.bk.disk[0]).toFixed(1)} TB.`; } });

  /* ---- Telefon ---- */
  const ext = (id, t, lab, run, o) => act(id, Object.assign({ t, lab: (w, e) => `${lab} ${e}`, run }, o));
  ext('ext.restart', 2, 'Mulakan semula telefon', (S, w, e) => { if (!IT.wired(w, 'TEL-' + e, true)) return `Telefon ${e} tidak menerima kuasa.`; w.ext[e].hang = false; return IT.extReg(w, e) ? `Telefon ${e} berdaftar.` : `Telefon ${e} hidup tetapi tidak berdaftar.`; });
  ext('ext.new', 5, 'Ganti telefon meja', (S, w, e) => { Object.assign(w.ext[e], { hw: true, hang: false, cordBad: false }); return `Telefon ${e} diganti.`; }, { at: (w, e) => w.ext[e].floor, use: 'Telefon meja' });
  ext('ext.cord', 3, 'Tukar kord gagang', (S, w, e) => { w.ext[e].cordBad = false; return `Kord gagang ${e} ditukar. Suara jelas.`; }, { at: (w, e) => w.ext[e].floor, use: 'Kord gagang' });
  ext('ext.fwd', 1, 'Matikan pemajuan panggilan', (S, w, e) => { w.ext[e].fwd = null; return `Panggilan ke ${e} tidak lagi dimajukan.`; });
  ext('ext.dnd', 1, 'Matikan mod jangan ganggu', (S, w, e) => { w.ext[e].dnd = false; return `Sambungan ${e} boleh menerima panggilan.`; });
  ext('ext.pin', 1, 'Tetapkan semula PIN mel suara', (S, w, e) => { w.ext[e].pin = true; return `PIN sementara mel suara ${e} dibuat.`; });
  ext('ext.vm', 1, 'Arkibkan mel suara', (S, w, e) => { w.ext[e].vm = 0; return `Mel suara ${e} diarkibkan.`; });
  ext('ext.secret', 2, 'Tukar kata laluan SIP', (S, w, e) => { w.ext[e].leak = false; return `Kata laluan SIP sambungan ${e} ditukar. Sesi luar diputuskan.`; });
  act('ring.add', { t: 1, lab: (w, r) => 'Tambah ahli kumpulan ' + r, run(S, w, r, e) { if (e && !w.pbx.rings[r].includes(e)) w.pbx.rings[r].push(e); return `Kumpulan ${r}: ${w.pbx.rings[r].join(', ')}.`; } });
  act('ring.del', { t: 1, lab: (w, r, e) => `Buang ${e} daripada ${r}`, run(S, w, r, e) { w.pbx.rings[r] = w.pbx.rings[r].filter(x => x !== e); return `${e} dibuang daripada ${r}.`; } });
  act('pbx.mode', { t: 1, lab: (w, m) => 'Tukar menu suara: ' + (m || ''), run(S, w, m) { w.pbx.mode = m; return `Menu suara kini: ${m}.`; } });
  act('pbx.trunk', { t: 2, lab: () => 'Daftar semula trunk SIP', run(S, w) { if (!IT.wan(w)) return 'Trunk gagal didaftarkan: tiada internet.'; if (!w.pbx.secret) return 'Trunk gagal didaftarkan: 401 kata laluan ditolak oleh penyedia.'; w.pbx.trunk = true; return 'Trunk SIP berdaftar. 10 saluran sedia.'; } });
  act('pbx.secret', { t: 4, lab: () => 'Dapatkan kata laluan trunk baharu daripada penyedia', run(S, w) { w.pbx.secret = true; return 'Kata laluan trunk dikemas kini. Daftar semula trunk.'; } });
  act('pbx.intl', { t: 1, lab: () => 'Tukar sekatan panggilan antarabangsa', run(S, w) { w.pbx.intl = !w.pbx.intl; return `Panggilan antarabangsa kini ${w.pbx.intl ? 'dibenarkan' : 'disekat'}.`; } });

  /* ---- E-mel ---- */
  user('mail.quota', 1, 'Tambah kuota peti mel', (S, w, u) => { w.users[u].mail.quota += 25; return `Kuota ${nm(w, u)} kini ${w.users[u].mail.quota} GB.`; });
  user('mail.nofwd', 1, 'Buang pemajuan e-mel', (S, w, u) => { w.users[u].mail.fwd = null; return `Peraturan pemajuan ${nm(w, u)} dibuang.`; });
  act('mail.fwd', { t: 1, lab: (w, u, v) => 'Majukan e-mel ' + nm(w, u), run(S, w, u, v) { w.users[u].mail.fwd = v || null; return v ? `E-mel ${nm(w, u)} dimajukan kepada ${nm(w, v)}.` : 'Tiada pemajuan.'; } });
  act('mail.free', { t: 1, lab: () => 'Lepaskan e-mel daripada kuarantin', run(S, w, id) { const m = w.mail.quar.find(x => x.id === +id); if (!m) return 'E-mel tiada.'; w.mail.quar = w.mail.quar.filter(x => x !== m); m.done = true; if (m.evil) { viol(S, 'E-MEL', `E-mel pancingan "${m.subj}" dilepaskan kepada pengguna.`); } else S.freed.push(m.id); return `E-mel "${m.subj}" dihantar kepada penerima.`; } });
  act('mail.del', { t: 1, lab: () => 'Padam e-mel dan sekat penghantar', run(S, w, id) { const m = w.mail.quar.find(x => x.id === +id); if (!m) return 'E-mel tiada.'; w.mail.quar = w.mail.quar.filter(x => x !== m); w.net.block.push(m.from.split('@')[1]); return `E-mel dipadam dan ${m.from.split('@')[1]} disekat.`; } });

  /* ---- Bangunan dan stor ---- */
  act('door.restart', { t: 2, lab: (w, d) => 'Mulakan semula pengawal ' + d, run(S, w, d) { if (!IT.wired(w, d, true)) return `${d} tidak menerima kuasa.`; w.doors[d].hang = false; return `${d} berfungsi semula.`; } });
  act('cam.restart', { t: 2, lab: (w, c) => 'Mulakan semula ' + c, run(S, w, c) { if (!IT.wired(w, c, true)) return `${c} tidak menerima kuasa.`; w.cams[c].hang = false; return `${c} dalam talian.`; } });
  act('cam.clean', { t: 4, at: (w, c) => w.cams[c].floor, lab: (w, c) => 'Bersihkan kanta ' + c, run(S, w, c) { w.cams[c].dirty = false; return `Kanta ${c} dibersihkan. Gambar jelas.`; } });
  act('door.align', { t: 5, at: (w, d) => w.doors[d].floor, lab: (w, d) => 'Laraskan plat magnet ' + d, run(S, w, d) { w.doors[d].loose = false; return `Plat magnet ${d} sejajar. Pintu mengunci semula.`; } });
  act('nvr.keep', { t: 2, lab: () => 'Tetapkan simpanan rakaman', run(S, w, d) { w.nvr.keep = +d; w.nvr.disk[0] = Math.min(w.nvr.disk[0], +(d * 0.18).toFixed(1)); if (+d < 30) viol(S, 'REKOD', 'Rakaman CCTV disimpan kurang daripada 30 hari, di bawah polisi syarikat.'); return `Rakaman kini disimpan ${d} hari.`; } });
  act('nvr.disk', { t: 8, cost: 650, at: () => 0, lab: () => 'Tambah cakera perakam CCTV', run(S, w) { w.nvr.disk[1] += 6; return `Perakam kini ${w.nvr.disk[1]} TB.`; } });
  act('buy', { t: 30, price: (w, k) => IT.PRICE[k], lab: (w, k) => 'Tempahan stor: ' + k, run(S, w, k) { w.stock[k]++; return `${k} sampai di stor. Baki ${w.stock[k]}.`; } });
})(typeof window !== 'undefined' ? window : globalThis);
