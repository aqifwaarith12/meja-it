/* Main sepenuhnya melalui terminal: setiap tiket, semakan harian dan pertukaran syif, tanpa menyentuh butang. */
'use strict';
const path = require('path'), assert = require('assert');
['world', 'actions', 'tickets', 'sim', 'semakan', 'term', 'views'].forEach(f => require(path.join(__dirname, '..', 'js', f + '.js')));
const IT = globalThis.IT, { Sim, TPL, ACT, CMD, CMD1, CHK } = IT; let n = 0; const used = new Set();
const sh = l => { n++; const r = IT.term(Sim.get(), l); assert(typeof r === 'string' && !/undefined|NaN|\[object|—/.test(r), `${l}\n${r}`); return r; };
const BAD = /" tidak (dikenali|dijumpai|diperlukan)|Cara guna|memang sudah begitu/;
const go = l => { const r = sh(l); assert(!BAD.test(r), `${l}\n${r}`); return r; };
const wait = (S, f, max = 500) => { let k = 0; while (!f() && k++ < max && !S.ended) { S.sched = []; Sim.minute(); } assert(f(), 'menunggu terlalu lama'); };
const act = (S, a, args) => { const c = IT.toCommand(S, a, args); assert(c, `tiada arahan untuk ${a} ${args}`); used.add(a); const k = S.jobs.length; let r = go(c); if (/habis dalam stor/.test(r)) { go('beli ' + r.split(' habis')[0]); wait(S, () => !S.jobs.length); r = go(c); } if (/Tiada lesen/.test(r)) { go('beli lesen'); wait(S, () => !S.jobs.length); r = go(c); } const j = S.jobs[S.jobs.length - 1]; assert(j && j.act === a && j.args.join('|') === args.join('|'), `${c} menjalankan ${j && j.act} ${j && j.args}: ${r}`); wait(S, () => !S.jobs.length); };

// 1. Setiap jenis tiket
for (const tpl of Object.values(TPL)) for (let seed = 1; seed <= 12; seed++) {
  const S = Sim.create(6, 'santai', seed * 6151); S.sched = []; const t = Sim.spawn(tpl.id); if (!t) continue; S.sched = [];
  if (S.ring) go('jawab'); assert(go('tiket').includes(t.id)); go('tiket ' + t.id); if (Sim.questions(t).length) go(`tiket ${t.id} tanya semua`);
  for (const [a, ...x] of tpl.fix(S.w, t.ctx)) { if (a === '#verify') { go(`tiket ${t.id} sah`); wait(S, () => !S.jobs.length); } else if (a === '#approve') { go(`tiket ${t.id} lulus`); wait(S, () => !S.jobs.length); } else if (a === '#reject') go(`tiket ${t.id} tolak`); else act(S, a, x.map(String)); }
  if (!tpl.reject) go(`tiket ${t.id} selesai`); assert.strictEqual(t.state, 'selesai', tpl.id); assert(t.rating >= 4); assert.strictEqual(S.viol.length, 0, tpl.id + JSON.stringify(S.viol));
}
// 2. Setiap tindakan dalam permainan mempunyai arahan
{ const S = Sim.create(6, 'biasa', 4), w = S.w; w.hires.push(IT.HIRES[0]); w.net.denied.push({ id: 'D1', dest: 'a.example (8443)', from: 'PC-001', why: 'x', n: 1 }); w.mail.quar.push({ id: 7, from: 'a@b.example', to: 'hafiz', subj: 's', spf: 'lulus', link: 'x', file: 'x', why: 'x' }); w.cloud.folders['Gaji 2026'].guests.push('a@b.example'); w.pcs['PC-004'].procs.push({ n: 'x.exe', cpu: 5 }); w.srv.DB01.procs.push({ n: 'y', cpu: 5 });
  const T = { orang: 'hafiz', pc: 'PC-004', tel: '203', srv: 'DB01', suis: 'SW-2', ap: 'AP-2', prn: 'PRN-2', pintu: 'PINTU-2', cam: 'CAM-2', port: ['SW-2', '3'], isp: 'B', folder: 'Umum', awan: 'Gaji 2026', dns: 'erp', dering: 'Jualan', job: 'DB01' }, V = { procpc: 'x.exe', procsrv: 'y', app: 'Pembaca PDF', kumpulan: 'G-VPN', baharu: 'nadia', saluran: '11', vlan: '20', teks: '10.10.40.13', sekat: 'D1', svc: 'Pangkalan Data', bay: '3', pautan: 'syarikat', tetamu: 'a@b.example', tel: '101', ahli: '204', menu: 'Cuti umum', mel: '7', orang: 'azlan', zon: 'Arkib', hari: '30', barang: 'Bateri UPS' }, seen = new Set();
  for (const g of Object.values(CMD)) for (const [o, t] of [[g.g, []], [g.v, [].concat(T[g.t] || [])]]) for (const r of Object.values(o || {})) if (typeof r[0] === 'string') { const args = t.concat(r[2] && r[2] !== 'suisan' ? V[r[2]] : []); assert(!args.includes(undefined), r[0] + ' ' + r[2]); const c = IT.toCommand(S, r[0], args); assert(c, r[0]); seen.add(r[0]); }
  Object.keys(ACT).filter(a => !a.startsWith('kit.') && a !== 'look').forEach(a => assert(seen.has(a), 'tiada arahan untuk ' + a));
  ['PC-001', 'TEL-101', 'SW-1', 'AP-1', 'PRN-1', 'CAM-1', 'PINTU-1', 'DB01', 'BILIK'].forEach(d => act(S, 'look', [d])); ['Tetikus', 'Papan kekunci', 'Monitor', 'Set kepala'].forEach(k => act(S, 'kit.' + k, ['PC-002'])); }
// 3. Bantuan, maklumat, alias, taipan salah
{ const S = Sim.create(6, 'biasa', 8); const h = go('help'); Object.keys(CMD).concat(Object.keys(CMD1)).forEach(k => { assert(h.includes(k)); assert(sh('help ' + k).length > 10); }); Object.keys(CMD).forEach(k => k === 'port' ? sh(k) : go(k)); Object.keys(CMD1).filter(k => !['tamatsyif', 'clear'].includes(k)).forEach(k => sh(k));
  ['ping google.com', 'nslookup erp', 'tracert www', 'ipconfig hafiz', 'ipconfig PC-003', 'service DC01', 'df FS01', 'log FS01', 'user hafiz', 'port SW-1', 'port SW-1 3', 'port PC-006', 'pc hafiz', 'pc Lim Siew Ling', 'server fs01', 'awan', 'backup'].forEach(go);
  assert(/Pilihan/.test(sh('pc PC-001 kemas'))); assert(BAD.test(sh('pc PC-001 terbang'))); assert(BAD.test(sh('xyz'))); assert(BAD.test(sh('tiket 99999'))); assert(BAD.test(sh('port SW-1 99 hidup'))); assert(/memang sudah/.test(sh('port SW-1 1 hidup'))); assert(/memang sudah/.test(sh('tembok qos hidup'))); assert.strictEqual(S.jobs.length, 0); sh('__proto__'); sh('constructor x'); sh('help constructor'); sh('pc constructor mula'); sh('   ');
  go('sandaran semua'); assert.strictEqual(S.jobs.filter(j => j.act === 'bk.run').length, 4); wait(S, () => !S.jobs.length);
  // Setiap cadangan mesti menjadi arahan yang sah, dan Tab tidak memadam taipan
  for (const l of ['', 'p', 'pc ', 'pc PC-0', 'pc PC-001 ', 'pc PC-001 kemas ', 'awan Kon', 'awan Kontrak Pelanggan ', 'awan Kontrak Pelanggan pautan ', 'sandaran ', 'sandaran DB01 ', 'port SW-1 ', 'port SW-1 3 ', 'port SW-1 3 vlan ', 'beli B', 'pbx menu ', 'help s', 'kad hafiz buka ', 'telefon ']) { const s = IT.suggest(S, l); assert(s.length, 'tiada cadangan: ' + l); s.forEach(([x]) => assert(x.toLowerCase().startsWith(l.toLowerCase()), x)); assert(IT.complete(S, l)[0].length >= l.length); }
  assert.strictEqual(IT.complete(S, 'sand')[0], 'sandaran '); assert.strictEqual(IT.complete(S, 'pc PC-001 ke')[0], 'pc PC-001 kemas '); }
// 4. Semakan harian dan tamat syif melalui terminal sahaja, 20 hari
{ const S = Sim.create(1, 'biasa', 31337);
  for (let d = 0; d < 20; d++) {
    S.sched = []; go('semakan');
    for (let k = 0; k < S.quest.length; k++) {
      const q = S.quest[k], c = CHK[q.k], b = `semakan ${k + 1}`; go(b);
      if (c.via === 'ronda') go(`${b} catat ${c.read(S.w).a + 1}`);
      else if (c.via === 'telefon') for (const u of q.c.us) { let ok = false; for (let r = 0; r < 3 && !ok; r++) { go('telefon ' + u); wait(S, () => S.call.state !== 'dail'); ok = S.call.state === 'cakap'; const e = S.call.end; if (ok) { go('cakap semua'); if (S.call.heard) go('bukatiket ' + u); } go('letak'); if (!ok && !/tidak menjawab/.test(e)) break; } if (!ok) { go('emel ' + u); const m = S.mails[S.mails.length - 1]; wait(S, () => m.reply); go('peti'); if (/bukatiket/.test(go('baca ' + m.id))) go('bukatiket ' + u); } }
      else { go(`${b} draf ${q.c.o.indexOf(0) + 1}`); const m = S.mails.find(x => x.quest === q.id); wait(S, () => m.reply); go(`${b} baca`); if (q.state !== 'siap') { if (c.pick) go(`${b} pilih ${c.pick.a + 1}`); else { c.fix(S.w, q.c).forEach(([a, ...x]) => act(S, a, x.map(String))); wait(S, () => q.state === 'siap'); } } }
      assert.strictEqual(q.state, 'siap', q.k); go(b);
    }
    const open = () => S.tickets.filter(x => x.state === 'buka' || x.state === 'dering');
    do { if (S.ring) go('jawab'); for (const t of open()) { TPL[t.tpl].fix(S.w, t.ctx).forEach(([a, ...x]) => act(S, a, x.map(String))); go(`tiket ${t.id} selesai`); assert.strictEqual(t.state, 'selesai'); } wait(S, () => Sim.canEnd() || open().length); } while (open().length);
    go('status'); go('kerja'); go('tamatsyif'); assert(S.ended); assert.strictEqual(S.viol.length, 0); Sim.nextDay();
  } assert.strictEqual(S.streak, 20); }
console.log(`${Object.keys(TPL).length} jenis tiket dan 20 hari semakan diselesaikan melalui ${n} arahan terminal. ${Object.keys(ACT).length} tindakan ada arahannya.`);
