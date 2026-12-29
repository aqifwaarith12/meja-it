/* Semakan berkala: dua belas minggu dimainkan. Setiap semakan mesti boleh disiapkan melalui butang yang benar-benar wujud dalam panel. */
'use strict';
const path = require('path'), assert = require('assert');
['world', 'actions', 'tickets', 'sim', 'semakan', 'term', 'views'].forEach(f => require(path.join(__dirname, '..', 'js', f + '.js')));
const { Sim, TPL, V, CHK, Rutin, esc } = globalThis.IT;
const has = (S, tab, u, sel) => { const h = V.semakan(S, { tab, sel }); assert(!/undefined|NaN|\[object|—/.test(h), 'teks rosak: ' + h.slice(Math.max(0, h.search(/undefined|NaN|\[object|—/) - 80)).slice(0, 160)); assert(h.includes(`data-u="${esc(u)}"`), `tiada butang ${u}`); };
const seen = {}; let early = 0, byMail = 0, days = 0, solo = 0;
const noTickets = S => { S.sched = []; S.ring = null; };
const wait = (S, f, max = 400) => { let n = 0; while (!f() && n++ < max && !S.ended) { noTickets(S); Sim.minute(); } assert(f(), 'menunggu terlalu lama'); };

function callUser(S, u) {
  has(S, 'hubungi', 'seru:' + u, u);
  for (let k = 0; k < 3; k++) {
    assert.strictEqual(Sim.dial(u), null); wait(S, () => S.call.state !== 'dail');
    if (S.call.state === 'cakap') break; const e = S.call.end; Sim.hangup(); if (!/tidak menjawab/.test(e)) return false;
  }
  if (S.call.state !== 'cakap') return false;
  ['pc', 'telefon', 'emel', 'pejabat'].forEach(k => { has(S, 'hari', 'cakap:' + k); Sim.talk(k); });
  if (S.call.heard) { has(S, 'hari', 'awal:' + u); assert.strictEqual(Sim.early(u), null); early++; }
  has(S, 'hari', 'letak'); Sim.hangup(); return true;
}
function mailUser(S, u) {
  assert.strictEqual(Sim.mailUser(u), null); const m = S.mails[S.mails.length - 1]; wait(S, () => m.reply); has(S, 'peti', 'baca:' + m.id); Sim.read(m.id);
  if (m.hot) { has(S, 'peti', 'awal:' + u); assert.strictEqual(Sim.early(u), null); early++; byMail++; }
}
for (let seed = 1; seed <= 12; seed++) {
  Sim.create(1, 'biasa', seed * 65537); const S = Sim.get();
  for (let d = 0; d < 60; d++) {
    noTickets(S); days++; const xp = S.xp; assert(S.quest.length >= 3, 'terlalu sedikit semakan pada hari ' + S.day);
    assert.strictEqual(S.lat.length, 2);
    for (const q of S.quest) {
      const c = CHK[q.k]; seen[q.k] = (seen[q.k] || 0) + 1; assert.strictEqual(q.state, 'baru', q.k);
      if (c.via === 'ronda') { const r = c.read(S.w); assert.strictEqual(new Set(r.opts).size, r.opts.length, q.k + ' pilihan berulang'); assert(r.a >= 0 && r.a < r.opts.length); has(S, 'hari', `catat:${q.id}:${r.a}`); Sim.record(q.id, r.a); }
      else if (c.via === 'telefon') for (const u of q.c.us) { if (!callUser(S, u)) mailUser(S, u); }
      else {
        has(S, 'hari', `draf:${q.id}:0`); assert.strictEqual(Sim.draft(q.id, 0), null); const m = S.mails.find(x => x.quest === q.id); wait(S, () => m.reply); has(S, 'hari', 'baca:' + m.id); Sim.read(m.id);
        if (c.pick && q.state !== 'siap') { has(S, 'hari', `slot:${q.id}:${c.pick.a}`); Sim.choose(q.id, c.pick.a); }
        else if (q.state !== 'siap') { for (const [a, ...args] of c.fix(S.w, q.c)) { const [v, tab, sel] = c.go(S.w, q.c)[0].split(':').length > 2 ? c.go(S.w, q.c)[0].split(':') : [c.go(S.w, q.c)[0].split(':')[0], undefined, c.go(S.w, q.c)[0].split(':')[1]]; assert(V[v](S, { tab, sel }).includes(`data-a="${a}" data-v="${esc(args.join('|'))}"`), `${q.k}: tiada kawalan ${a}`); assert.strictEqual(Sim.act(a, args.map(String)), null); } wait(S, () => q.state === 'siap'); }
      }
      assert.strictEqual(q.state, 'siap', q.k); V.semakan(S, { tab: 'hari' }); V.semakan(S, { tab: 'jadual' });
    }
    assert(Rutin.full(S)); assert(S.xp > xp); assert.strictEqual(S.streak, d + 1); assert.strictEqual(S.viol.length, 0, JSON.stringify(S.viol));
    // Tiket awal boleh diselesaikan seperti biasa
    for (const t of S.tickets.filter(x => x.state === 'buka')) { for (const [a, ...args] of TPL[t.tpl].fix(S.w, t.ctx)) { let e = Sim.act(a, args.map(String)); if (e && /habis/.test(e)) { S.w.stock[e.split(' habis')[0]] += 5; e = Sim.act(a, args.map(String)); } assert.strictEqual(e, null); wait(S, () => !S.jobs.length); } Sim.confirm(t.id); assert.strictEqual(t.state, 'selesai', t.tpl); }
    Sim.set(JSON.parse(JSON.stringify(S))); const T = Sim.get(); Object.assign(S, T); Sim.set(S);
    Sim.endDay(); assert.deepStrictEqual(S.report.chk, [S.quest.length, S.quest.length]); Sim.nextDay();
  }
}
assert.deepStrictEqual(Object.keys(CHK).filter(k => !seen[k]), [], 'semakan tidak pernah muncul');

// Kesilapan direkodkan, dan masalah yang tidak ditemui menjadi tiket biasa
for (let seed = 1; seed <= 60; seed++) {
  Sim.create(1 + seed % 10, 'biasa', seed * 977); const S = Sim.get(); noTickets(S);
  const q = S.quest.find(x => CHK[x.k].via === 'emel'); if (q) { const v = S.viol.length; Sim.draft(q.id, 1); assert.strictEqual(S.viol.length, v + 1); assert.strictEqual(q.state, 'baru'); Sim.draft(q.id, 2); assert.strictEqual(q.miss, 2); Sim.draft(q.id, 0); assert.strictEqual(q.state, 'menunggu'); }
  const r = S.quest.find(x => CHK[x.k].via === 'ronda'), a = CHK[r.k].read(S.w).a; Sim.record(r.id, (a + 1) % 4); assert.strictEqual(r.state, 'baru');
  const n = S.lat.length; wait(S, () => !S.lat.length, 500); assert.strictEqual(S.tickets.length, n); solo += n; S.tickets.forEach(t => assert.notStrictEqual(TPL[t.tpl].ok(S.w, t.ctx, S), true));
  S.streak = 4; Sim.endDay(); assert.strictEqual(S.report.streak, 0); Sim.nextDay(); assert(S.quest.every(x => x.state === 'baru'));
}
// Simpanan lama tanpa medan semakan masih boleh disambung
{ Sim.create(3, 'biasa', 9); const o = JSON.parse(JSON.stringify(Sim.get())); ['quest', 'due', 'lat', 'mails', 'streak', 'call', 'qseq', 'noAns'].forEach(k => delete o[k]); Sim.set(o); for (const t of ['hari', 'hubungi', 'peti', 'jadual']) V.semakan(o, { tab: t }); for (let i = 0; i < 60; i++) Sim.minute(); Sim.endDay(); Sim.nextDay(); assert(Sim.get().quest.length > 2); }
console.log(`${days} hari semakan, ${Object.keys(seen).length} jenis, ${early} masalah ditemui awal (${byMail} melalui e-mel), ${solo} yang terlepas menjadi tiket.`);
