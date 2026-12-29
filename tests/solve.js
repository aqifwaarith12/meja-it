/* Setiap tiket dijana banyak kali, disahkan benar-benar rosak, kemudian diselesaikan melalui tindakan permainan.
   Tanpa hujah: semua bahagian. Dengan hujah (tiket, santai, biasa atau sibuk): bahagian itu sahaja, supaya boleh dijalankan serentak. */
'use strict';
const path = require('path');
['world', 'actions', 'tickets', 'sim', 'semakan'].forEach(f => require(path.join(__dirname, '..', 'js', f + '.js')));
const { Sim, TPL } = globalThis.IT, assert = require('assert');
const idle = () => { let n = 0; while (Sim.get().jobs.length && n++ < 200) Sim.minute(); };
let runs = 0; const skipped = {};
const want = process.argv[2];
for (const tpl of want && want !== 'tiket' ? [] : Object.values(TPL)) {
  let got = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const S = Sim.create(6, 'biasa', seed * 7919); S.sched = [];
    const t = Sim.spawn(tpl.id); S.sched = [];
    if (!t) { skipped[tpl.id] = (skipped[tpl.id] || 0) + 1; continue; }
    if (S.ring) Sim.answer();
    got++; runs++;
    const tag = `${tpl.id} seed ${seed}`;
    if (!tpl.reject) assert.notStrictEqual(tpl.ok(S.w, t.ctx, S), true, tag + ': sudah selesai sebelum disentuh');
    Sim.questions(t).forEach((q, i) => Sim.ask(t.id, i));
    assert(tpl.hint.length === 3 && tpl.why, tag + ': petunjuk');
    for (const [a, ...args] of tpl.fix(S.w, t.ctx)) {
      if (a === '#verify') Sim.verify(t.id); else if (a === '#approve') Sim.approve(t.id); else if (a === '#reject') { Sim.reject(t.id); continue; } else assert.strictEqual(Sim.act(a, args.map(String)), null, `${tag}: ${a} ${args}`);
      idle();
    }
    if (!tpl.reject) Sim.confirm(t.id);
    assert.strictEqual(t.state, 'selesai', `${tag}: ${JSON.stringify(t.chat.slice(-1))}`);
    assert(t.rating >= 4, `${tag}: rating ${t.rating}`);
    assert.strictEqual(S.viol.length, 0, tag + ': ' + JSON.stringify(S.viol));
    assert(!/undefined|NaN|\[object/.test(JSON.stringify(t.chat) + t.subj), tag + ': teks rosak');
    JSON.parse(JSON.stringify(S));
  }
  assert(got > 0, tpl.id + ' tidak pernah muncul');
}
if (runs) console.log(`${Object.keys(TPL).length} jenis tiket, ${runs} kes diselesaikan.`, skipped);

// Main automatik sepanjang 12 hari: tiket diselesaikan mengikut tertib masuk
for (const diff of ['santai', 'biasa', 'sibuk'].filter(d => !want || d === want)) for (let seed = 1; seed <= 6; seed++) {
  Sim.create(1, diff, seed * 104729); const S = Sim.get(); let total = 0; const grades = [];
  for (let d = 0; d < 12; d++) {
    let guard = 0;
    while (!S.ended && guard++ < 900) {
      if (S.ring) Sim.answer();
      if (!S.jobs.length) {
        const t = S.tickets.find(x => x.state === 'buka' && !x.dupOf) || S.tickets.find(x => x.state === 'buka');
        if (t && t.dupOf) { const p = Sim.find(t.dupOf); if (p && p.state === 'buka') Sim.link(t.id, p.id); else Sim.confirm(t.id); total++; }
        else if (t) {
          t.plan = t.plan || TPL[t.tpl].fix(S.w, t.ctx).map(x => x.map(String)); const s = t.plan.shift();
          if (!s) { Sim.confirm(t.id); assert.strictEqual(t.state, 'selesai', `hari ${S.day} ${t.tpl}: ${JSON.stringify(t.chat.slice(-1))}`); total++; }
          else if (s[0] === '#verify') Sim.verify(t.id); else if (s[0] === '#approve') Sim.approve(t.id); else if (s[0] === '#reject') { Sim.reject(t.id); total++; }
          else { const e = Sim.act(s[0], s.slice(1)); if (e && /habis dalam stor/.test(e)) { t.plan.unshift(s); const item = e.split(' habis')[0]; const b = Sim.act('buy', [item]); if (b) throw Error(b); } else if (e && /Tiada lesen/.test(e)) t.plan.unshift(['lic.buy'], s); else if (e && !/sedang|Sudah/.test(e)) throw Error(`${t.tpl} ${s}: ${e}`); }
        } else if (Sim.canEnd() && !S.sched.length) Sim.endDay();
      }
      Sim.minute();
    }
    grades.push(S.report.grade); Sim.nextDay();
  }
  assert(total > 60, 'terlalu sedikit tiket');
  console.log(diff, seed, grades.join(''), 'tiket', total, 'xp', S.xp, 'csat', Math.round(S.csat), 'pelanggaran', S.viol.length, 'bajet', S.w.budget);
}
