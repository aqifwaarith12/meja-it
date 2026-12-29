/* Pastikan setiap langkah penyelesaian mempunyai butang, pilihan atau borang yang boleh dicapai pemain. */
'use strict';
const path = require('path'), assert = require('assert');
['world', 'actions', 'tickets', 'sim', 'semakan', 'term', 'views'].forEach(f => require(path.join(__dirname, '..', 'js', f + '.js')));
const { Sim, TPL, V, TABS, esc, term } = globalThis.IT;
const ITEMS = { semakan: w => Object.keys(w.users), peranti: w => Object.keys(w.pcs), akaun: w => Object.keys(w.users), pelayan: w => Object.keys(w.srv), telefon: w => Object.keys(w.ext), emel: w => Object.keys(w.users), bangunan: w => Object.keys(w.users), rangkaian: w => Object.values(w.sw).flatMap(s => s.ports.map(p => s.id + '|' + p.n)) };
function everything(S) {
  let h = '';
  for (const v of Object.keys(V)) for (const tab of (TABS[v] || [[undefined]]).map(t => t[0])) for (const sel of [undefined].concat(ITEMS[v] && (tab === undefined || ['pc', 'srv', 'sambungan', 'peti', 'kad', 'suis', 'hubungi'].includes(tab)) ? ITEMS[v](S.w) : [])) h += V[v](S, { tab, sel });
  const at = h.search(/undefined|NaN|\[object|—/); if (at >= 0) throw Error('teks rosak: ' + h.slice(at - 80, at + 40));
  return h;
}
let n = 0;
for (const tpl of Object.values(TPL)) for (const seed of [3, 11]) {
  const S = Sim.create(6, 'biasa', seed * 7919); S.sched = []; const t = Sim.spawn(tpl.id); S.sched = []; if (S.ring) Sim.answer();
  ['help', 'ping google.com', 'nslookup erp', 'tracert www.waubiru.example', 'ipconfig PC-003', 'user hafiz', 'service DC01', 'df FS01', 'log FS01', 'log PC-004', 'port SW-1', 'x'].forEach(c => assert(!/undefined|NaN/.test(term(S, c)), c));
  for (const [a, ...args] of tpl.fix(S.w, t.ctx)) {
    if (a === '#verify') Sim.verify(t.id); else if (a === '#approve') Sim.approve(t.id); else if (a === '#reject') continue; else {
      const h = everything(S), full = `data-a="${a}" data-v="${esc(args.join('|'))}"`, part = `data-a="${a}" data-v="${esc(args.slice(0, -1).join('|'))}"`, i = h.indexOf(part);
      const okay = h.includes(full) || (args.length && i > 0 && (h.slice(i - 20, i).includes('form') || h.slice(i, i + 4000).split('</select>')[0].includes(`value="${esc(args[args.length - 1])}"`)));
      assert(okay, `${tpl.id}: tiada kawalan untuk ${a} ${args}`); n++;
      assert.strictEqual(Sim.act(a, args.map(String)), null);
    }
    let g = 0; while (S.jobs.length && g++ < 200) Sim.minute();
  }
}
console.log(n, 'langkah penyelesaian boleh dicapai melalui antara muka.');
