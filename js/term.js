/* Terminal diagnostik. Memulangkan teks biasa. */
(function (root) {
  'use strict';
  const IT = root.IT;
  const HELP = `Arahan yang ada:
  ping <nama atau IP>        uji sambungan
  nslookup <nama>            semak ke mana nama menunjuk
  tracert <nama atau IP>     lihat laluan
  ipconfig <PC>              alamat dan status rangkaian PC
  user <id>                  status akaun, contoh: user hafiz
  service <pelayan>          senarai perkhidmatan
  service <pelayan> restart <nama perkhidmatan>
  df <pelayan>               ruang cakera
  log <pelayan atau PC>      log ralat
  port <suis>                port yang hidup dan ralatnya
  clear                      kosongkan skrin`;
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
  IT.term = (S, line) => {
    const w = S.w, [cmd, ...a] = line.trim().split(/\s+/), arg = a[0] || '', up = arg.toUpperCase();
    switch ((cmd || '').toLowerCase()) {
      case '': return '';
      case 'help': case '?': return HELP;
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
        if (!w.pcs[up]) return 'Cara guna: ipconfig <PC>, contoh: ipconfig PC-003';
        const n = IT.pcNet(w, up), p = w.pcs[up]; return `${up} (${w.users[p.user].name})\nSambungan  : ${n.link ? 'ada' : 'tiada'}\nAlamat IP  : ${n.ip || 'tiada'}\nPunca IP   : ${p.stat ? 'ditulis manual' : 'DHCP'}\nDNS        : 10.10.40.10\nInternet   : ${n.inet ? 'ada' : 'tiada'}`;
      }
      case 'user': { const u = w.users[arg.toLowerCase()]; if (!u) return `Akaun tidak dijumpai. ID: ${Object.keys(w.users).join(', ')}`; return `${u.name} (${u.title})\nAktif        : ${u.active ? 'ya' : 'tidak'}\nDikunci      : ${u.locked ? 'ya' : 'tidak'}\nKata laluan  : ${u.pwOld ? 'tamat tempoh' : 'sah'}\nKumpulan     : ${u.groups.join(', ') || 'tiada'}\nLog masuk    : ${u.login}`; }
      case 'service': {
        const s = w.srv[up]; if (!s) return `Cara guna: service <pelayan>. Pelayan: ${Object.keys(w.srv).join(', ')}`;
        if (!IT.srvUp(w, up)) return `${up} tidak menjawab.`;
        if ((a[1] || '').toLowerCase() === 'restart') { const want = a.slice(2).join(' ').toLowerCase(), n = Object.keys(s.svc).find(x => x.toLowerCase() === want); if (!n) return `Perkhidmatan pada ${up}: ${Object.keys(s.svc).join(', ')}`; return IT.Sim.act('srv.svc', [up, n]) || `Memulakan semula ${n} pada ${up}. Siap dalam 2 minit.`; }
        return Object.entries(s.svc).map(([n, ok]) => `${ok ? 'BERJALAN' : 'BERHENTI'}  ${n}`).join('\n');
      }
      case 'df': { const s = w.srv[up]; if (!s) return `Cara guna: df <pelayan>. Pelayan: ${Object.keys(w.srv).join(', ')}`; if (!IT.srvUp(w, up)) return `${up} tidak menjawab.`; return `${up}: ${s.disk[0]} GB daripada ${s.disk[1]} GB digunakan (${Math.round(s.disk[0] / s.disk[1] * 100)}%)`; }
      case 'log': { if (w.srv[up]) return IT.srvLog(w, up).map(l => `[${l[0].toUpperCase()}] ${l[1]}`).join('\n'); if (w.pcs[up]) return IT.reach(w, up) ? IT.pcLog(w, up).map(l => `[${l[0].toUpperCase()}] ${l[1]}`).join('\n') : `${up} tidak boleh dicapai dari jauh.`; return 'Cara guna: log <pelayan atau PC>'; }
      case 'port': { const s = w.sw[up]; if (!s) return `Cara guna: port <suis>. Suis: ${Object.keys(w.sw).join(', ')}`; if (!IT.swUp(s)) return `${up} tidak menjawab.`; return 'PORT  STATUS  VLAN   PoE    RALAT   PERANTI\n' + s.ports.filter(p => p.dev).map(p => `${String(p.n).padEnd(6)}${(p.on ? 'hidup' : 'mati').padEnd(8)}${String(p.vlan).padEnd(7)}${(p.poe ? 'ya' : 'tidak').padEnd(7)}${String(p.err).padEnd(8)}${p.dev}`).join('\n'); }
      default: return `Arahan "${cmd}" tidak dikenali. Taip help.`;
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
