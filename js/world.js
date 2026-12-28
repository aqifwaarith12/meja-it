/* Syarikat rekaan: keadaan semua sistem, dan fungsi yang mengira sama ada sesuatu berfungsi.
   Tiada DOM di sini, jadi fail ini boleh diuji dengan Node. */
(function (root) {
  'use strict';
  const IT = root.IT = root.IT || {};

  const FLOORS = { 3: 'Aras 3', 2: 'Aras 2', 1: 'Aras 1', 0: 'Aras G' };
  const swId = f => 'SW-' + (f || 'G');
  const VLAN = { 10: 'Data', 20: 'Suara', 30: 'Tetamu', 40: 'Pelayan', 50: 'Bangunan' };
  const DOMAIN = 'waubiru.example';
  const WEBIP = '203.0.113.20';
  const SPF = 'v=spf1 ip4:203.0.113.14 -all';

  // id, nama, jabatan, jawatan, aras
  const STAFF = [
    ['rahman', "Dato' Rahman Idris", 'Pengurusan', 'Pengarah Urusan', 3],
    ['suraya', 'Suraya Hamid', 'Pengurusan', 'Setiausaha', 3],
    ['kavitha', 'Kavitha Nair', 'HR', 'Pengurus HR', 3],
    ['izzati', 'Izzati Salleh', 'HR', 'Eksekutif HR', 3],
    ['daniel', 'Daniel Wong', 'Operasi', 'Pengurus Operasi', 3],
    ['siewling', 'Lim Siew Ling', 'Kewangan', 'Pengurus Kewangan', 2],
    ['hafiz', 'Hafiz Osman', 'Kewangan', 'Akauntan', 2],
    ['priya', 'Priya Raman', 'Kewangan', 'Eksekutif Akaun', 2],
    ['azlan', 'Azlan Yusof', 'Jualan', 'Pengurus Jualan', 2],
    ['meiyee', 'Tan Mei Yee', 'Jualan', 'Eksekutif Jualan', 2],
    ['farhana', 'Farhana Zaki', 'Jualan', 'Eksekutif Jualan', 2],
    ['jonathan', 'Jonathan Goh', 'Jualan', 'Eksekutif Pemasaran', 2],
    ['rohana', 'Rohana Daud', 'Khidmat', 'Penyambut Tetamu', 1],
    ['syafiq', 'Syafiq Jamal', 'Khidmat', 'Khidmat Pelanggan', 1],
    ['anita', 'Anita Kumar', 'Khidmat', 'Khidmat Pelanggan', 1],
    ['wani', 'Wani Karim', 'Khidmat', 'Khidmat Pelanggan', 1],
    ['zul', 'Zulkifli Hassan', 'Operasi', 'Penyelia Operasi', 1],
    ['weihan', 'Chong Wei Han', 'Operasi', 'Perancang Laluan', 1],
    ['maslina', 'Maslina Noor', 'Operasi', 'Kerani Operasi', 1],
    ['muthu', 'Muthu Selvam', 'Gudang', 'Penyelia Gudang', 0],
    ['faizal', 'Faizal Bakri', 'Gudang', 'Kerani Gudang', 0],
    ['aminah', 'Aminah Talib', 'Gudang', 'Kerani Gudang', 0]
  ];
  const HIRES = [
    ['nadia', 'Nadia Rusli', 'HR', 'Pembantu HR', 3],
    ['arif', 'Arif Budiman', 'Gudang', 'Pembantu Gudang', 0],
    ['cheryl', 'Cheryl Ong', 'Jualan', 'Eksekutif Jualan', 2],
    ['imran', 'Imran Shah', 'Khidmat', 'Khidmat Pelanggan', 1]
  ];
  const MANAGER = { Pengurusan: 'rahman', HR: 'kavitha', Kewangan: 'siewling', Jualan: 'azlan', Operasi: 'daniel', Khidmat: 'daniel', Gudang: 'muthu' };
  const GROUP = { Pengurusan: 'G-Pengurusan', HR: 'G-HR', Kewangan: 'G-Kewangan', Jualan: 'G-Jualan', Operasi: 'G-Operasi', Khidmat: 'G-Khidmat', Gudang: 'G-Gudang' };
  const GROUPS = [...Object.values(GROUP), 'G-VPN'];
  const ZONES = ['Umum', 'Gudang', 'Arkib', 'Bilik Pelayan'];

  const APPS = { 'Pejabat Suite': '24.2', 'Klien ERP': '8.1', 'Pelayar Web': '131', 'Pembaca PDF': '12.0' };

  // Barang stor pada hari pertama
  const STOCK = {
    'Kabel LAN': 6, 'RAM 16GB': 3, 'Bekalan kuasa': 2, 'Toner': 3, 'Tetikus': 4, 'Papan kekunci': 3, 'Monitor': 2, 'Set kepala': 3, 'Telefon meja': 2, 'Laptop': 2, 'Bateri UPS': 0,
    'Bateri CMOS': 3, 'SSD 512GB': 2, 'Soket LAN': 2, 'Penggelek cetak': 2, 'Kord gagang': 3, 'Pusat akses': 1, 'Modul SFP': 1, 'Cakera pelayan': 1, 'PSU pelayan': 1
  };

  /* Kerosakan fizikal disimpan sebagai tanda negatif (loose, jackBad, dead...). Tiada tanda bermakna elok,
     jadi permainan yang disimpan sebelum tanda ini wujud masih boleh disambung. */
  function makeUser(w, [id, name, dept, title, floor], n) {
    w.users[id] = {
      id, name, dept, title, floor, pc: null, ext: String(floor || 9) + '0' + (n + 1),
      active: true, locked: false, pwOld: false, mfa: true, vip: id === 'rahman',
      groups: [GROUP[dept]].concat(['rahman', 'daniel', 'azlan', 'siewling', 'meiyee'].includes(id) ? ['G-VPN'] : []),
      lic: true, mail: { used: 9 + (n * 7) % 17, quota: 50, fwd: null }, login: 'Pejabat, 08:0' + (n % 9),
      card: { on: true, zones: dept === 'Gudang' ? ['Umum', 'Gudang'] : dept === 'Kewangan' ? ['Umum', 'Arkib'] : ['Umum'] }
    };
    return w.users[id];
  }
  function makePc(w, u, port, num) {
    const id = 'PC-' + String(num).padStart(3, '0');
    w.pcs[id] = {
      id, user: u.id, floor: u.floor, on: true, ip: `10.10.10.${20 + num}`, stat: null, cable: true, psu: true, boot: false,
      disk: [118 + (num * 13) % 60, 238], ram: 16, cpu: 9 + num % 14, mem: 48 + num % 12, procs: [], bsod: 0, ramBad: false,
      av: true, bad: false, iso: false, skew: 0, drv: true, apps: Object.assign({}, APPS), kit: {}, seen: '', cap: false
    };
    u.pc = id;
    Object.assign(w.sw[swId(u.floor)].ports[port - 1], { dev: id, on: true, vlan: 10, poe: false });
    w.ext[u.ext] = { num: u.ext, user: u.id, floor: u.floor, hw: true, hang: false, fwd: null, dnd: false, vm: 3 + num % 8, pin: true, leak: false };
    Object.assign(w.sw[swId(u.floor)].ports[port + 7], { dev: 'TEL-' + u.ext, on: true, vlan: 20, poe: true });
    return w.pcs[id];
  }

  function build() {
    const w = {
      users: {}, pcs: {}, ext: {}, sw: {}, aps: {}, prn: {}, cams: {}, doors: {}, srv: {},
      hires: [], hireNext: 0, pcNum: 0, budget: 12000, licFree: 2,
      stock: Object.assign({}, STOCK)
    };
    const port = (n, o) => Object.assign({ n, dev: '', on: false, vlan: 10, poe: false, err: 0, loop: false }, o);
    [0, 1, 2, 3].forEach(f => {
      const s = w.sw[swId(f)] = { id: swId(f), floor: f, on: true, ports: [] };
      for (let n = 1; n <= 24; n++) s.ports.push(port(n));
      const name = f || 'G';
      w.aps['AP-' + name] = { id: 'AP-' + name, floor: f, hang: false, ch: [1, 6, 11, 1][f], noise: 0, clients: 4 + f * 2 };
      w.prn['PRN-' + name] = { id: 'PRN-' + name, floor: f, toner: 40 + f * 13, jam: false, stuck: false, q: 0 };
      w.cams['CAM-' + name] = { id: 'CAM-' + name, floor: f, hang: false };
      w.doors['PINTU-' + name] = { id: 'PINTU-' + name, floor: f, hang: false };
      Object.assign(s.ports[16], { dev: 'AP-' + name, on: true, vlan: 10, poe: true });
      Object.assign(s.ports[17], { dev: 'PRN-' + name, on: true, vlan: 10 });
      Object.assign(s.ports[18], { dev: 'CAM-' + name, on: true, vlan: 50, poe: true });
      Object.assign(s.ports[19], { dev: 'PINTU-' + name, on: true, vlan: 50, poe: true });
      Object.assign(s.ports[23], { dev: 'Uplink', on: true, vlan: 'trunk' });
    });
    const seat = { 0: 0, 1: 0, 2: 0, 3: 0 };
    STAFF.forEach(row => {
      const f = row[4], k = seat[f]++;
      const u = makeUser(w, row, k);
      makePc(w, u, k + 1, ++w.pcNum);
    });

    const srv = (id, role, ip, svcs, disk, o) => {
      w.srv[id] = Object.assign({ id, role, ip, on: true, cpu: 14 + id.length * 3, mem: 52, disk, svc: {}, procs: [], snap: false, patch: 'terkini', plan: false, junk: Math.round(disk[1] * 0.12) }, o);
      svcs.forEach(s => { w.srv[id].svc[s] = true; });
    };
    srv('DC01', 'Direktori, DNS dan DHCP', '10.10.40.10', ['Direktori', 'DNS', 'DHCP'], [61, 120]);
    srv('FS01', 'Fail dikongsi dan cetakan', '10.10.40.11', ['Perkongsian Fail', 'Cetakan'], [1420, 2000]);
    srv('DB01', 'Pangkalan data', '10.10.40.12', ['Pangkalan Data'], [310, 500]);
    srv('ERP01', 'Sistem ERP', '10.10.40.13', ['ERP Web'], [88, 200]);
    srv('MAIL01', 'E-mel', '10.10.40.14', ['Penghantaran E-mel', 'Penapis Spam'], [540, 800]);
    srv('PBX01', 'Telefoni', '10.10.40.15', ['Telefoni'], [44, 120]);
    srv('WEB01', 'Laman web awam', WEBIP, ['Pelayan Web'], [37, 100], { cert: 74 });
    srv('BK01', 'Sandaran', '10.10.40.17', ['Sandaran'], [96, 200]);

    w.room = { temp: 21, ac: 'A', acA: true, acB: true, ups: 96, upsOld: false };
    w.net = {
      isp: { A: { id: 'A', name: 'Fiber utama', mbps: 500, up: true, hang: false, ms: 6, rep: false, back: 0 }, B: { id: 'B', name: '5G sandaran', mbps: 100, up: true, hang: false, ms: 34, rep: false, back: 0 } },
      wan: 'A', hog: null, qos: true, limit: [], any: false,
      vpnOn: true, vpnCert: 118, block: [], denied: [],
      allow: ['Pelayar web (443)', 'E-mel (25, 587)', 'Telefoni SIP (5061)', 'Masa NTP (123)'],
      dhcp: { size: 80, used: 43, lease: 8 }
    };
    w.dns = {
      erp: { type: 'A', val: '10.10.40.13', good: '10.10.40.13', in: true }, fail: { type: 'A', val: '10.10.40.11', good: '10.10.40.11', in: true },
      www: { type: 'A', val: WEBIP, good: WEBIP }, mail: { type: 'A', val: '203.0.113.14', good: '203.0.113.14' }, spf: { type: 'TXT', val: SPF, good: SPF }
    };
    w.shares = {
      Umum: { id: 'Umum', groups: Object.values(GROUP), owner: 'daniel', sens: false, bad: '' },
      Kewangan: { id: 'Kewangan', groups: ['G-Kewangan'], owner: 'siewling', sens: true, bad: '' },
      HR: { id: 'HR', groups: ['G-HR'], owner: 'kavitha', sens: true, bad: '' },
      Jualan: { id: 'Jualan', groups: ['G-Jualan'], owner: 'azlan', sens: false, bad: '' },
      Operasi: { id: 'Operasi', groups: ['G-Operasi', 'G-Khidmat', 'G-Gudang'], owner: 'daniel', sens: false, bad: '' },
      Pengurusan: { id: 'Pengurusan', groups: ['G-Pengurusan'], owner: 'rahman', sens: true, bad: '' }
    };
    const cf = (id, owner, sens, gb) => ({ id, owner, sens, gb, link: 'peribadi', guests: [], bad: '' });
    w.cloud = {
      size: 2000, used: 1180, ver: 310, token: true, folders: {
        'Katalog Produk': cf('Katalog Produk', 'jonathan', false, 210), 'Gambar Kempen': cf('Gambar Kempen', 'jonathan', false, 340),
        'Gaji 2026': cf('Gaji 2026', 'izzati', true, 2), 'Kontrak Pelanggan': cf('Kontrak Pelanggan', 'azlan', true, 18),
        'Jadual Penghantaran': cf('Jadual Penghantaran', 'zul', false, 12), 'Penyata Bank': cf('Penyata Bank', 'hafiz', true, 6)
      }
    };
    w.cloud.folders['Katalog Produk'].link = 'awam';
    w.bk = { disk: [6.1, 10], jobs: {} };
    ['FS01', 'DB01', 'MAIL01', 'DC01'].forEach((s, i) => { w.bk.jobs[s] = { id: s, ok: true, cred: true, last: '0' + (1 + i) + ':10', msg: 'Berjaya' }; });
    w.pbx = {
      trunk: true, secret: true, intl: true, mode: 'Waktu pejabat', fraud: false,
      rings: { 'Talian Utama': ['101'], 'Khidmat Pelanggan': ['102', '103', '104'], 'Jualan': ['204', '205', '206'] }
    };
    w.pbx.ringsGood = JSON.parse(JSON.stringify(w.pbx.rings));
    w.mail = { queue: 2, quar: [], seq: 1 };
    w.nvr = { disk: [5.2, 8], keep: 30 };
    return w;
  }

  /* ---------- Adakah ia berfungsi? ---------- */
  const portOf = (w, dev) => {
    for (const s of Object.values(w.sw)) { const p = s.ports.find(x => x.dev === dev); if (p) return { s, p }; }
    return null;
  };
  const stormOn = s => s.ports.some(p => p.loop && p.on);
  const swUp = s => s.on && !s.sfpBad;
  const wired = (w, dev, needPoe) => { const x = portOf(w, dev); return !!x && swUp(x.s) && x.p.on && (!needPoe || x.p.poe); };
  const powered = (w, dev) => { const x = portOf(w, dev); return !!x && x.s.on && x.p.on && x.p.poe; };   // PoE sampai walaupun uplink suis putus
  const srvUp = (w, id) => w.srv[id].on && !w.srv[id].unplug;
  const full = d => d[0] >= d[1] * 0.985;
  const svc = (w, id, name) => { const s = w.srv[id]; return srvUp(w, id) && !!s.svc[name] && !(full(s.disk) && ['FS01', 'DB01', 'MAIL01'].includes(id)); };
  const wan = w => { const i = w.net.isp[w.net.wan]; return i.up && !i.hang; };
  const slow = w => wan(w) && !!w.net.hog && !w.net.limit.includes(w.net.hog) && w.pcs[w.net.hog].on;

  function pcNet(w, id) {
    const pc = w.pcs[id], x = portOf(w, id), r = { link: false, ip: '', lan: false, dns: false, inet: false, why: '' };
    if (!pc.on) return Object.assign(r, { why: 'PC tidak hidup' });
    if (!pc.cable || pc.jackBad || !x || !x.s.on || !x.p.on) return Object.assign(r, { why: 'Kabel rangkaian dikatakan tidak bersambung' });
    r.link = true;
    if (pc.iso) return Object.assign(r, { ip: pc.ip, why: 'PC diasingkan daripada rangkaian' });
    if (pc.stat) { r.ip = pc.stat; return Object.assign(r, { why: 'Bersambung, tetapi tiada internet' }); }
    if (+x.p.vlan !== 10) { r.ip = `10.10.${x.p.vlan}.77`; return Object.assign(r, { why: 'Bersambung, tetapi sistem syarikat tidak boleh dibuka' }); }
    if (!pc.ip) { r.ip = '169.254.18.' + (20 + pc.floor); return Object.assign(r, { why: 'Bersambung, tetapi tiada internet' }); }
    r.ip = pc.ip;
    if (x.s.sfpBad) return Object.assign(r, { why: 'Satu aras terputus daripada pejabat lain' });
    if (stormOn(x.s)) return Object.assign(r, { why: 'Rangkaian seluruh aras tersekat' });
    r.lan = true;
    r.dns = svc(w, 'DC01', 'DNS');
    r.inet = r.dns && wan(w);
    r.why = r.inet ? '' : !r.dns ? 'Nama laman tidak dijumpai' : 'Tiada internet';
    return r;
  }
  // Boleh dikawal dari jauh? Pengasingan masih membenarkan saluran pengurusan.
  const reach = (w, id) => { const n = pcNet(w, id); return n.lan || (n.link && w.pcs[id].iso && !w.pcs[id].stat); };

  const canLogin = (w, u) => { const x = w.users[u]; return x.active && !x.locked && !x.pwOld && svc(w, 'DC01', 'Direktori'); };
  const shareOk = (w, u, s) => canLogin(w, u) && pcNet(w, w.users[u].pc).lan && svc(w, 'FS01', 'Perkongsian Fail') && !w.shares[s].bad && w.shares[s].groups.some(g => w.users[u].groups.includes(g));
  const erpOk = (w, u) => svc(w, 'ERP01', 'ERP Web') && svc(w, 'DB01', 'Pangkalan Data') && w.dns.erp.val === w.dns.erp.good && (!u || (pcNet(w, w.users[u].pc).dns && !w.pcs[w.users[u].pc].skew));
  const apUp = (w, id) => wired(w, id, true) && !w.aps[id].hang && !w.aps[id].dead;
  const apOk = (w, id) => apUp(w, id) && !(w.aps[id].noise && w.aps[id].noise === w.aps[id].ch);
  const prnOk = (w, id) => { const p = w.prn[id]; return wired(w, id) && svc(w, 'FS01', 'Cetakan') && !p.jam && !p.stuck && !p.worn && p.toner > 0; };
  const extReg = (w, n) => { const x = portOf(w, 'TEL-' + n), e = w.ext[n]; return !!x && wired(w, 'TEL-' + n, true) && +x.p.vlan === 20 && e.hw && !e.hang && svc(w, 'PBX01', 'Telefoni'); };
  const trunkOk = w => svc(w, 'PBX01', 'Telefoni') && w.pbx.trunk && wan(w);
  const mailOk = w => svc(w, 'MAIL01', 'Penghantaran E-mel') && wan(w);
  const webOk = w => svc(w, 'WEB01', 'Pelayan Web') && w.srv.WEB01.cert > 0 && w.dns.www.val === w.dns.www.good;
  const vpnOk = (w, u) => w.net.vpnOn && w.net.vpnCert > 0 && wan(w) && (!u || (canLogin(w, u) && w.users[u].groups.includes('G-VPN') && w.users[u].mfa));
  const camOk = (w, id) => wired(w, id, true) && !w.cams[id].hang;
  const doorOk = (w, id) => wired(w, id, true) && !w.doors[id].hang;

  // Papan status: perkhidmatan yang dirasai seluruh syarikat
  const STATUS = [
    ['Internet', w => wan(w) ? (slow(w) ? 'perlahan' : 'ok') : 'terputus'],
    ['Log masuk', w => svc(w, 'DC01', 'Direktori') ? 'ok' : 'terputus'],
    ['Fail dikongsi', w => svc(w, 'FS01', 'Perkongsian Fail') ? 'ok' : 'terputus'],
    ['ERP', w => erpOk(w) ? 'ok' : 'terputus'],
    ['E-mel', w => mailOk(w) ? 'ok' : 'terputus'],
    ['Telefon luar', w => trunkOk(w) ? (w.net.qos ? 'ok' : 'perlahan') : 'terputus'],
    ['Laman web', w => webOk(w) ? 'ok' : 'terputus'],
    ['Storan awan', w => w.cloud.token && !full([w.cloud.used, w.cloud.size]) ? 'ok' : 'terputus']
  ];

  /* ---------- Pemeriksaan di lokasi ----------
     Senarai [bahagian, penemuan, rosak?]. Digunakan oleh tindakan "Pergi periksa" dan oleh bengkel 3D. */
  function inspect(w, d) {
    const x = portOf(w, d), o = [], add = (p, bad, a, b) => o.push([p, bad ? a : b, !!bad]);
    if (d === 'BILIK') {
      const r = w.room, acOk = r['ac' + r.ac];
      add('ac', !acOk, `suhu ${r.temp}°C, penyaman udara ${r.ac} berhenti`, `suhu ${r.temp}°C, penyaman udara ${r.ac} berjalan`);
      add('dulang', r.leak, 'dulang air di bawah penyaman udara melimpah berhampiran rak', 'dulang air kering');
      add('ups', r.upsOld, 'lampu bateri UPS merah', 'lampu UPS hijau');
    } else if (w.pcs[d]) {
      const p = w.pcs[d], n = pcNet(w, d);
      add('kuasa', p.loose, 'kabel kuasa di belakang PC longgar', 'kabel kuasa kemas');
      add('butang', !p.on && !p.loose, p.psu ? 'PC dimatikan' : 'tiada lampu kuasa walaupun plag baik, bekalan kuasa mati', p.on ? 'lampu kuasa menyala' : 'lampu kuasa padam');
      add('lan', !p.cable, 'klip kabel LAN patah dan wayarnya terkeluar', n.link ? 'kabel LAN kemas dan lampunya menyala' : 'kabel LAN elok tetapi lampunya padam');
      add('jack', p.jackBad, 'soket LAN di dinding pecah dan wayarnya terkeluar', 'soket dinding elok');
      if (p.on) add('kipas', p.hot, 'sirip penyejuk penuh habuk dan kipas berbunyi kuat', 'kipas berpusing senyap');
      add('Monitor', p.noVideo || p.kit.Monitor || (p.on && p.stat), p.noVideo ? 'kabel video ke monitor longgar, skrin tertulis "Tiada isyarat"' : p.kit.Monitor ? 'monitor rosak, skrin berkelip' : `tetapan IP ditulis manual: ${p.stat}`, p.on ? 'skrin memaparkan desktop' : 'skrin gelap');
      ['Tetikus', 'Papan kekunci', 'Set kepala'].forEach(k => { if (p.kit[k]) add(k, true, k.toLowerCase() + ' rosak'); });
    } else if (d.startsWith('TEL-')) {
      const e = w.ext[d.slice(4)], pw = powered(w, d);
      add('skrin', !pw || !e.hw || e.hang || !extReg(w, e.num), !pw ? 'skrin gelap, tiada kuasa daripada kabel' : !e.hw ? 'skrin pecah dan butang tidak berfungsi' : e.hang ? 'skrin beku pada logo permulaan' : 'skrin hidup tetapi tertulis "Tiada perkhidmatan"', 'telefon hidup dan berdaftar');
      add('kord', e.cordBad, 'kord gagang terputus di hujungnya', 'kord gagang elok');
      add('kabel', false, '', 'kabel rangkaian dicucuk kemas');
    } else if (w.prn[d]) {
      const p = w.prn[d];
      add('skrin', p.toner <= 0, 'skrin meminta toner baharu', p.stuck ? 'skrin menunjukkan giliran menunggu' : 'skrin hidup');
      add('belakang', p.jam, 'kertas tersangkut pada penggelek belakang', 'laluan belakang bersih');
      add('dulang', p.worn, 'penggelek kertas haus dan licin', 'penggelek kertas elok');
    } else if (w.sw[d]) {
      const s = w.sw[d];
      add('kuasa', !s.on, 'suis langsung tiada lampu', 'lampu kuasa hijau');
      add('uplink', s.sfpBad, 'lampu port menyala, tetapi lampu uplink fiber padam. Modul SFP panas', s.on ? 'lampu uplink hijau' : 'lampu uplink padam');
    } else if (w.srv[d]) {
      const s = w.srv[d];
      add('cakera', s.diskBad, `lampu bay ${s.diskBad} kuning, bay lain hijau`, 'empat lampu cakera hijau');
      add('psu', s.psuBad, 'lampu bekalan kuasa 2 kuning', s.on ? 'dua lampu bekalan kuasa hijau' : 'pelayan dimatikan');
      add('lan', s.unplug, 'kabel rangkaian tercabut dari belakang pelayan', 'kabel rangkaian kemas');
    } else {
      const g = w.aps[d] || w.cams[d] || w.doors[d], pw = powered(w, d);
      add('lampu', !pw || g.dead || g.hang, !pw ? 'tiada lampu langsung, tiada kuasa' : g.dead ? 'tiada lampu walaupun kabel membekalkan kuasa, peranti mati' : 'lampu merah tetap, peranti beku', 'lampu hijau');
      if (w.cams[d]) add('kanta', g.dirty, 'kanta kabur dilitupi habuk dan sarang labah-labah', 'kanta bersih');
      if (w.doors[d]) add('magnet', g.loose, 'plat magnet senget, pintu tidak rapat', 'plat magnet sejajar');
      add('kabel', false, '', 'kabel rangkaian dicucuk kemas');
    }
    return o;
  }

  /* ---------- Log diagnostik ---------- */
  function pcLog(w, id) {
    const p = w.pcs[id], n = pcNet(w, id), L = [];
    if (p.bsod) L.push(['ralat', `Sistem berhenti ${p.bsod} kali minggu ini: ralat memori pada slot 2`]);
    if (p.hot) L.push(['ralat', 'Suhu CPU 97°C. Kelajuan dikurangkan sendiri untuk mengelakkan kerosakan']);
    if (p.cmosBad) L.push(['ralat', 'Bateri CMOS lemah. Jam kembali ke tarikh kilang setiap kali PC dimatikan']);
    if (p.ssdBad) L.push(['ralat', 'Cakera C: amaran SMART, 214 sektor rosak dan semakin bertambah']);
    if (p.skew) L.push(['amaran', `Jam PC tersasar ${p.skew} minit daripada DC01. Tiket keselamatan ditolak`]);
    if (full(p.disk)) L.push(['ralat', 'Ruang cakera C: hampir habis']);
    if (!p.drv) L.push(['ralat', 'Pemacu pencetak gagal dimuatkan']);
    Object.entries(p.apps).forEach(([a, v]) => { if (v !== APPS[a]) L.push(['ralat', `${a} ${v} berhenti tanpa diduga`]); });
    if (p.bad) L.push(['ralat', 'Fail tidak dikenali berjalan semasa log masuk: invois_terkini.exe']);
    if (p.mem > 90) L.push(['amaran', `Memori ${p.mem}% digunakan walaupun tiada proses pelik. RAM terpasang ${p.ram} GB`]);
    if (n.dns === false && n.lan) L.push(['amaran', 'Carian nama gagal: 10.10.40.10 tidak menjawab']);
    if (!L.length) L.push(['info', 'Tiada ralat dalam 7 hari lepas']);
    return L;
  }
  function srvLog(w, id) {
    const s = w.srv[id], L = [];
    if (!srvUp(w, id)) return [['ralat', 'Pelayan tidak menjawab']];
    if (s.diskBad) L.push(['ralat', `RAID merosot: cakera bay ${s.diskBad} gagal. Data masih selamat pada cakera lain`]);
    if (s.psuBad) L.push(['amaran', 'Bekalan kuasa 2 gagal. Pelayan berjalan dengan satu unit sahaja']);
    if (full(s.disk)) L.push(['ralat', 'Tulisan gagal: tiada ruang pada cakera data']);
    Object.entries(s.svc).forEach(([n, ok]) => { if (!ok) L.push(['ralat', `Perkhidmatan ${n} berhenti`]); });
    if (id === 'ERP01' && !svc(w, 'DB01', 'Pangkalan Data')) L.push(['ralat', 'ERP tidak dapat menyambung ke DB01:5432']);
    if (id === 'WEB01' && s.cert <= 0) L.push(['ralat', `Sijil SSL www.${DOMAIN} telah tamat tempoh`]);
    if (id === 'PBX01' && !w.pbx.trunk) L.push(['ralat', 'Trunk SIP ditolak: 408 tiada jawapan pendaftaran']);
    if (id === 'PBX01' && w.pbx.fraud) L.push(['amaran', '61 panggilan antarabangsa antara 02:10 dan 04:40']);
    if (id === 'BK01') Object.values(w.bk.jobs).forEach(j => { if (!j.ok) L.push(['ralat', `Sandaran ${j.id} gagal: ${j.msg}`]); });
    if (id === 'DC01' && w.net.dhcp.used >= w.net.dhcp.size) L.push(['ralat', 'DHCP: tiada alamat bebas dalam skop Data']);
    if (id === 'FS01' && Object.values(w.prn).some(p => p.stuck)) L.push(['amaran', 'Cetakan: satu kerja tersangkut dalam giliran']);
    s.procs.forEach(p => L.push(['amaran', `${p.n} menggunakan ${p.cpu}% CPU selama 3 jam`]));
    if (s.patch !== 'terkini') L.push(['amaran', 'Kemas kini keselamatan kritikal belum dipasang']);
    if (w.room.temp > 28) L.push(['amaran', `Suhu masuk udara ${w.room.temp}°C`]);
    if (!L.length) L.push(['info', 'Tiada ralat dalam 24 jam lepas']);
    return L;
  }

  Object.assign(IT, { FLOORS, swId, VLAN, DOMAIN, WEBIP, SPF, STAFF, STOCK, HIRES, MANAGER, GROUP, GROUPS, ZONES, APPS, STATUS, build, makeUser, makePc, portOf, stormOn, swUp, wired, powered, srvUp, full, svc, wan, slow, pcNet, reach, canLogin, shareOk, erpOk, apUp, apOk, prnOk, extReg, trunkOk, mailOk, webOk, vpnOk, camOk, doorOk, inspect, pcLog, srvLog });
})(typeof window !== 'undefined' ? window : globalThis);
