/* Setiap kerja fizikal mesti mempunyai adegan 3D yang boleh disiapkan: bahagian setiap langkah wujud, kelihatan dan bernama. */
'use strict';
const path = require('path'), assert = require('assert');
['world', 'actions', 'tickets', 'sim', 'term', 'views', 'kerja', 'lukisan'].forEach(f => require(path.join(__dirname, '..', 'js', f + '.js')));
const BAHAN = new Set([...require('fs').readFileSync(path.join(__dirname, '..', 'js', 'tiga.js'), 'utf8').match(/const MAT = \{([\s\S]*?)\};/)[1].matchAll(/(\w+): \[/g)].map(x => x[1]));
const IT = globalThis.IT, { Sim, TPL, K3, ACT } = IT; let jobs = 0, steps = 0;
function check(w, act, args) {
  const tag = `${act} ${args}`, j = K3[act](w, ...args), parts = {}, seen = new Set(); assert(j.steps.length > 1, tag + ': terlalu sedikit langkah');
  j.scene.parts.forEach(p => { assert(!parts[p.id], `${tag}: ${p.id} berulang`); assert(p.m.length, tag + ': kosong'); assert([...p.p, ...p.m.flat(Infinity).filter(x => typeof x === 'number')].every(Number.isFinite), `${tag}: nombor rosak ${p.id}`); p.m.forEach(m => { assert('ksbpoleuhx'.includes(m[0]), `${tag}: bentuk ${m[0]}`); if (m[0] === 'x') assert(IT.Lukis[m[7].split('|')[0]] && !/undefined|NaN/.test(m[7]), `${tag}: pelekat ${m[7]}`); else assert(/^#[0-9a-f]{6}$/i.test(m[7]), `${tag}: warna ${p.id} ${m[7]}`); const b = m[8] && m[8].m; assert(!b || BAHAN.has(b), `${tag}: bahan ${b}`); }); parts[p.id] = { n: p.n, hide: !!p.hide }; });
  (j.scene.cables || []).forEach(c => [c.a, c.b, c.on].forEach(e => { if (typeof e === 'string') assert(parts[e], `${tag}: kabel ${e}`); }));
  j.steps.forEach((s, i) => {
    const ids = [].concat(s.p), at = `${tag} langkah ${i + 1}`; assert(s.t && !/undefined|NaN|—/.test(s.t + (s.say || '')), at + ': teks'); assert(!s.v || j.scene.views[s.v], `${at}: sudut ${s.v}`);
    ids.forEach(p => assert(parts[p], `${at}: tiada bahagian ${p}`)); assert(ids.some(p => parts[p].n && !parts[p].hide), `${at}: ${ids} tidak kelihatan`);
    Object.keys(s.no || {}).forEach(k => assert(parts[k] || ['habuk', 'kertas'].includes(k), `${at}: amaran untuk ${k}`));
    (s.f || []).forEach(([p, o]) => { assert(parts[p], `${at}: kesan pada ${p}`); if (o.show) parts[p].hide = false; if (o.hide) parts[p].hide = true; }); seen.add(s.t); steps++;
  });
  jobs++;
}
// Setiap langkah penyelesaian yang memerlukan juruteknik ke lokasi, dalam keadaan rosak yang sebenar
for (const tpl of Object.values(TPL)) for (const seed of [2, 9]) {
  const S = Sim.create(6, 'biasa', seed * 7919); S.sched = []; const t = Sim.spawn(tpl.id); if (!t) continue; if (S.ring) Sim.answer();
  const w = S.w, u = t.who && w.users[t.who]; [u && u.pc, u && 'TEL-' + u.ext, t.ctx.id, t.ctx.s, 'BILIK'].forEach(d => { if (d && (w.pcs[d] || w.sw[d] || w.srv[d] || w.cams[d] || w.doors[d] || /^(TEL|BILIK)/.test(d))) check(w, 'look', [d]); });
  for (const [a, ...args] of tpl.fix(w, t.ctx)) { if (a[0] === '#') continue; const d = ACT[a], f = d.at && d.at(w, ...args); if (f !== null && f !== undefined && K3[a]) check(w, a, args.map(String)); if (a !== 'buy') Sim.act(a, args.map(String)); let g = 0; while (S.jobs.length && g++ < 90) Sim.minute(); }
}
// Kerja yang sama pada peranti yang sihat, dan setiap peranti boleh diperiksa
const S = Sim.create(1, 'biasa', 5), w = S.w; Object.keys(w.sw).concat(Object.keys(w.srv), Object.keys(w.prn), Object.keys(w.aps), Object.keys(w.cams), Object.keys(w.doors), Object.keys(w.pcs), ['BILIK', 'TEL-101']).forEach(d => check(w, 'look', [d]));
const SOFT = ['pc.restart', 'pc.kill', 'pc.clean', 'pc.app', 'pc.time', 'pc.dhcp', 'pc.drv', 'pc.scan', 'pc.image'];   // kerja perisian yang kebetulan dibuat di lokasi
const arg = { pc: 'PC-004', kit: 'PC-004', prn: 'PRN-2', sw: 'SW-1', ap: 'AP-3', srv: 'DB01', ext: '102', cam: 'CAM-1', door: 'PINTU-2', isp: 'A' };
for (const a of Object.keys(ACT)) if (ACT[a].at && !SOFT.includes(a)) { assert(K3[a], a + ': kerja fizikal tanpa adegan 3D'); if (a !== 'look') check(w, a, [a === 'pc.deploy' ? 'hafiz' : arg[a.split('.')[0]], '3'].filter(Boolean)); }
Object.keys(K3).forEach(a => assert(ACT[a], a + ': tiada tindakan'));

// Kerja tangan: masa kerja berhenti, kemudian siap serta-merta; jika bengkel ditutup, ia siap sendiri
Sim.create(1, 'biasa', 5); let q = Sim.get(); q.sched = []; let come = 0; Sim.on(k => { if (k === 'arrive') come++; }); q.w.pcs['PC-004'].jackBad = true; Sim.act('pc.jack', ['PC-004']); let n = 0; while (!q.jobs[0].arr && n++ < 20) Sim.minute(); assert.strictEqual(come, 1);
const j = q.jobs[0]; j.hand = true; for (let i = 0; i < 40; i++) Sim.minute(); assert(q.w.pcs['PC-004'].jackBad && q.jobs.length === 1, 'kerja tangan siap sendiri'); assert.strictEqual(Sim.handDone(j, 0), 10); assert(!q.w.pcs['PC-004'].jackBad && !q.jobs.length);
Sim.act('pc.fan', ['PC-004']); for (let i = 0; i < 40; i++) Sim.minute(); assert.strictEqual(q.jobs.length, 0);
console.log(`${jobs} kerja fizikal, ${steps} langkah 3D diperiksa.`);
