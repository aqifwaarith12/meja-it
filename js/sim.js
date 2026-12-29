/* Enjin: jam, tiket masuk, kerja yang sedang dibuat, SLA, markah dan pertukaran hari. */
(function (root) {
  'use strict';
  const IT = root.IT, Sim = IT.Sim = {};
  const START = 480, CLOSE = 1020, LATE = 1080;
  const SLA = { 1: 90, 2: 150, 3: 240, 4: 360 };
  const DIFF = { santai: { sla: 2, n: 0.75 }, biasa: { sla: 1, n: 1 }, sibuk: { sla: 0.75, n: 1.35 } };
  const LEVELS = [[0, 'Juruteknik IT'], [350, 'Juruteknik Kanan'], [900, 'Eksekutif IT'], [1800, 'Pentadbir Sistem'], [3200, 'Pengurus IT']];
  IT.clock = t => String(Math.floor(t / 60) % 24).padStart(2, '0') + ':' + String(Math.floor(t) % 60).padStart(2, '0');
  IT.level = xp => LEVELS.filter(l => xp >= l[0]).pop()[1];
  IT.nextLevel = xp => LEVELS.find(l => xp < l[0]);
  IT.DIFF = DIFF; IT.DAYNAME = ['', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat'];
  IT.DAYINFO = ['', 'Akaun, PC dan pencetak', 'Rangkaian, Wi-Fi dan internet', 'Pelayan, fail dan sandaran', 'Telefon, awan, e-mel dan bangunan', 'Kes besar dan semua sistem'];

  let S = null, hook = () => {};
  Sim.on = f => { hook = f; };
  Sim.get = () => S;
  Sim.set = s => { S = s; if (S && IT.Rutin) IT.Rutin.fill(S); if (S) { S.w.stock = Object.assign({}, IT.STOCK, S.w.stock); S.jobs.forEach(j => { j.hand = false; }); } };
  const emit = (k, v) => hook(k, v);

  function rnd() { S.rng = (S.rng + 0x6D2B79F5) | 0; let t = Math.imul(S.rng ^ (S.rng >>> 15), 1 | S.rng); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  const R = { int: n => Math.floor(rnd() * n), pick: a => a[Math.floor(rnd() * a.length)] };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = R.int(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  Sim.create = (day, diff, seed, bare) => {
    S = { v: 1, day, diff, t: START, rng: seed | 0, w: IT.build(), tickets: [], seq: 1040, jobs: [], loc: 0, seen: {}, viol: [], freed: [], log: [], sched: [], csat: 80, xp: 0, ring: null, st: null, ended: false };
    beginDay(bare); return S;
  };
  // Syif latihan: masa longgar, tiada jadual. Tiketnya dipanggil satu demi satu oleh tutorial.js.
  Sim.practice = seed => { Sim.create(1, 'santai', seed, true); S.tut = 1; S.sched = []; return S; };
  function beginDay(bare) {
    S.t = START; S.ended = false; S.jobs = []; S.ring = null; S.loc = 0;
    S.st = { closed: 0, inSla: 0, missed: 0, down: 0, mins: 0, xp0: S.xp, ratings: [] };
    const d = Math.min(S.day, 5), n = Math.round([0, 6, 8, 9, 10, 10][d] * DIFF[S.diff].n), all = Object.values(IT.TPL);
    const fresh = shuffle(all.filter(t => S.day <= 5 ? t.day === d : true)), old = shuffle(all.filter(t => t.day < d));
    let plan = shuffle(fresh.slice(0, Math.ceil(n * (d === 1 ? 1 : 0.7))));
    plan = plan.concat(old.slice(0, n - plan.length));
    plan = S.day === 1 ? ['kunci'].concat(plan.map(t => t.id).filter(x => x !== 'kunci')).slice(0, n) : shuffle(plan).map(t => t.id);
    const gap = 440 / n;
    S.sched = plan.map((tpl, i) => ({ t: START + 2 + Math.round(i * gap + (i ? R.int(gap * 0.5) : 0)), tpl }));
    if (IT.Rutin && !bare) { S.sched.pop(); IT.Rutin.begin(S, Sim.kit); }   // satu tiket diganti dengan masalah tersorok yang boleh ditemui awal
    else if (IT.Rutin) IT.Rutin.fill(S);
  }

  /* ---- Tiket ---- */
  const live = t => t.state === 'buka' || t.state === 'dering';
  function busyFn() {
    const set = new Set();
    S.tickets.filter(live).forEach(t => { if (t.who) set.add('u:' + t.who); if (t.ctx.u) set.add('u:' + t.ctx.u); (t.ctx.lock || []).forEach(l => set.add(l)); });
    if (IT.Rutin) IT.Rutin.locks(S, set);
    return k => set.has(k);
  }
  function choose(tpl) {
    const w = S.w, busy = busyFn();
    const U = (f = () => true) => { const l = Object.values(w.users).filter(u => u.active && u.pc && !busy('u:' + u.id) && f(u)); return l.length ? R.pick(l).id : null; };
    const c = tpl.pick(w, R, U, busy);
    if (!c || (!tpl.mon && !c.u) || (c.lock || []).some(busy)) return null;
    return c;
  }
  Sim.spawn = (id, chan) => {
    const tpl = IT.TPL[id], c = choose(tpl); if (!c) return null;
    tpl.set(S.w, c);
    return push(tpl, c, tpl.mon ? 'pemantauan' : chan || tpl.chan || (rnd() < 0.2 ? 'telefon' : 'portal'));
  };
  function push(tpl, c, chan, o) {
    const w = S.w, f = x => typeof x === 'function' ? x(w, c) : x;
    const t = Object.assign({ id: ++S.seq, tpl: tpl.id, who: tpl.mon ? null : c.u, ctx: c, pri: tpl.pri, sla: Math.round(SLA[tpl.pri] * DIFF[S.diff].sla), born: S.t, state: 'buka', chan, subj: f(tpl.subj), chat: [], asked: [], hints: 0, reopen: 0, verified: null, appr: null }, o);
    t.chat.push({ x: (o && o.body) || f(tpl.body), t: S.t });
    S.tickets.push(t);
    if (tpl.dup && !t.dupOf) tpl.dup.forEach((x, i) => S.sched.push({ t: Math.round(S.t + 14 + i * 13 + R.int(8)), dupOf: t.id, x }));
    if (chan === 'telefon' && !S.ring) { t.state = 'dering'; S.ring = { id: t.id, until: S.t + 14 }; emit('ring', t); } else { if (chan === 'telefon') t.chan = 'portal'; emit('ticket', t); }
    return t;
  }
  const say = (t, x, me) => { t.chat.push({ x, me: !!me, t: S.t }); };
  const note = (t, x) => { t.chat.push({ x, sys: true, t: S.t }); };
  const find = id => S.tickets.find(t => t.id === +id);
  Sim.find = find;
  Sim.questions = t => t.dupOf ? [['Bila mula jadi?', 'Baru saja.']] : IT.TPL[t.tpl].q(S.w, t.ctx);

  Sim.answer = () => { if (!S.ring) return null; const t = find(S.ring.id); S.ring = null; t.state = 'buka'; note(t, 'Panggilan dijawab.'); emit('ringstop'); emit('change'); return t; };
  Sim.ask = (id, i) => { const t = find(id), q = Sim.questions(t)[i]; if (!q || t.asked.includes(+i)) return; t.asked.push(+i); say(t, q[0], true); say(t, q[1]); emit('change'); };
  Sim.hint = id => { const t = find(id), h = IT.TPL[t.tpl].hint; if (t.hints >= h.length) return; note(t, 'Petunjuk: ' + h[t.hints++]); emit('change'); };

  function pending(id, kind, label, mins) { if (S.jobs.some(j => j.tick === id && j.act === kind)) return; S.jobs.push({ act: kind, args: [], tick: id, label, left: mins, total: mins }); emit('change'); }
  Sim.verify = id => { const t = find(id); if (!t.who || t.verified !== null) return; say(t, 'Untuk keselamatan, saya letak dan hubungi semula melalui nombor dalam direktori.', true); pending(id, '#verify', 'Hubungi semula ' + S.w.users[t.who].name, 3); };
  Sim.approve = id => { const t = find(id); if (t.appr) return; const o = approver(t); note(t, `Permintaan kelulusan dihantar kepada ${S.w.users[o].name}.`); pending(id, '#approve', 'Menunggu kelulusan ' + S.w.users[o].name, 10); };
  function approver(t) { const p = IT.TPL[t.tpl]; if (p.approver) return p.approver; if (t.ctx.s && S.w.shares[t.ctx.s]) return S.w.shares[t.ctx.s].owner; return IT.MANAGER[t.who ? S.w.users[t.who].dept : 'Operasi']; }
  function ticketJob(j) {
    const t = find(j.tick), p = IT.TPL[t.tpl];
    if (j.act === '#verify') {
      t.verified = !p.fake; const n = S.w.users[t.who].name;
      note(t, p.fake ? `${n} menjawab di talian pejabat: "Saya di pejabat. Saya tak ada telefon IT pun." Identiti TIDAK disahkan.` : `${n} menjawab di sambungan ${S.w.users[t.who].ext} dan mengesahkan permintaan ini. Identiti disahkan.`);
    } else {
      const n = S.w.users[approver(t)].name; t.appr = p.needAppr ? p.appr : 'tidak perlu';
      note(t, t.appr === 'lulus' ? `${n}: "Diluluskan. Teruskan." Kelulusan direkodkan.` : t.appr === 'tolak' ? `${n}: "Tidak diluluskan. Dia tiada urusan rasmi dengan data itu."` : `${n}: "Ini tak perlu kelulusan saya. Selesaikan saja."`);
    }
  }
  function close(t, rating, line) {
    const p = IT.TPL[t.tpl], used = S.t - t.born;
    t.state = 'selesai'; t.done = S.t; t.rating = rating; if (line) say(t, line);
    S.csat += (rating * 20 - S.csat) * 0.12; S.st.closed++; S.st.ratings.push(rating);
    if (used <= t.sla) S.st.inSla++;
    const before = IT.level(S.xp);
    t.xp = Math.max(5, Math.round((t.dupOf ? 8 : [0, 60, 45, 32, 22][p.pri]) * (0.4 + rating * 0.12) - t.hints * 6)) + (t.early ? 15 : 0); S.xp += t.xp;
    if (IT.level(S.xp) !== before) emit('level', IT.level(S.xp));
    emit('close', t); emit('change');
  }
  function gain(n) { const before = IT.level(S.xp); S.xp += n; if (IT.level(S.xp) !== before) emit('level', IT.level(S.xp)); }
  Sim.kit = { R, busy: busyFn, choose, push, gain, emit, sla: p => SLA[p] * DIFF[S.diff].sla };   // digunakan oleh semakan.js
  const THANKS = ['Dah okey! Terima kasih, cepat betul.', 'Alhamdulillah, dah boleh. Terima kasih.', 'Dah jalan. Terima kasih banyak!', 'Okey, dah elok. Lega saya.'];
  function score(t) {
    const r = (S.t - t.born) / t.sla; let v = 5;
    if (r > 1) v -= 2; else if (r > 0.7) v -= 1;
    return Math.max(1, v - Math.min(2, t.reopen) - (t.miss ? 1 : 0));
  }
  Sim.confirm = id => {
    const t = find(id), p = IT.TPL[t.tpl]; if (t.state !== 'buka') return;
    say(t, p.mon && !t.dupOf ? 'Jalankan semakan semula.' : 'Boleh cuba sekarang?', true);
    if (p.reject) {
      if (p.fake || t.tpl === 'aksestolak' || t.tpl === 'pancing') IT.viol(S, 'TOLAK', `Tiket #${t.id} dilayan sedangkan ia patut ditolak.`);
      return close(t, 1, p.fake ? 'Bagus. Saya dah masuk. Terima kasih...' : 'Terima kasih.');
    }
    const r = p.ok(S.w, t.ctx, S);
    if (r !== true) { t.reopen++; S.csat = Math.max(0, S.csat - 1); say(t, r); emit('nope', t); return emit('change'); }
    const bad = !t.dupOf && p.bad && p.bad(S.w, t.ctx, t); let v = score(t);
    if (bad) { v = Math.max(1, v - 2); IT.viol(S, 'AMALAN', bad); t.bad = bad; }
    close(t, v, p.mon ? 'Semakan lulus. Amaran ditutup.' : v <= 2 ? 'Dah boleh, tapi lama sangat saya tunggu.' : R.pick(THANKS));
  };
  Sim.reject = id => {
    const t = find(id), p = IT.TPL[t.tpl]; if (t.state !== 'buka') return;
    say(t, 'Maaf, permintaan ini ditolak dan direkodkan.', true);
    if (!p.reject || t.dupOf) { t.reopen++; S.csat = Math.max(0, S.csat - 3); say(t, p.mon ? 'Amaran tidak boleh ditolak selagi puncanya masih ada.' : 'Hah? Saya memang ada masalah. Kenapa ditolak?'); emit('nope', t); return emit('change'); }
    const r = p.ok(S.w, t.ctx, S);
    if (r !== true) { t.reopen++; note(t, r || 'Masih ada akses yang perlu dibuang.'); emit('nope', t); return emit('change'); }
    close(t, score(t), p.fake ? '(Talian diputuskan.)' : t.tpl === 'pancing' ? 'Oh, penipuan rupanya. Nasib baik IT tahan.' : 'Yalah, faham.');
  };
  Sim.announce = id => {
    const t = find(id), p = IT.TPL[t.tpl]; if (t.ann) return; t.ann = true;
    if (p.dup) { note(t, 'Notis gangguan dihantar kepada semua kakitangan. Mereka tidak perlu melapor lagi.'); S.csat = Math.min(100, S.csat + 2); } else { note(t, 'Notis dihantar kepada semua, tetapi masalah ini tidak melibatkan orang lain. Ramai yang keliru.'); S.csat = Math.max(0, S.csat - 1); }
    emit('change');
  };
  Sim.link = (id, pid) => {
    const t = find(id), p = find(pid); if (!t || !p || t === p) return;
    if (t.dupOf === p.id || (p.dupOf && p.dupOf === t.dupOf)) { t.state = 'pindah'; S.xp += 6; note(t, `Dipautkan kepada #${p.id}.`); note(p, `#${t.id} dipautkan kepada tiket ini.`); emit('toast', { x: `#${t.id} dipautkan kepada #${p.id}.` }); } else { note(t, `Tidak berkaitan dengan #${p.id}. Tiket ini kekal berasingan.`); }
    emit('change');
  };

  /* ---- Kerja ---- */
  Sim.act = (name, args) => {
    const d = IT.ACT[name], w = S.w; if (!d) return 'Tindakan tidak dikenali.';
    if (S.ended) return 'Syif sudah tamat.';
    const err = d.pre && d.pre(w, ...args); if (err) return err;
    if (S.jobs.some(j => j.act === name && j.args.join('|') === args.join('|'))) return 'Kerja ini sedang dibuat.';
    if (d.use && w.stock[d.use] < 1) return `${d.use} habis dalam stor. Tempah dahulu.`;
    const cost = d.price ? d.price(w, ...args) : d.cost || 0;
    if (cost > w.budget) return `Bajet tidak cukup. Perlu RM ${cost}.`;
    const fl = d.at ? d.at(w, ...args) : null;
    w.budget -= cost; if (d.use) w.stock[d.use]--;
    const j = { act: name, args, label: d.lab(w, ...args), left: d.t, total: d.t };
    if (fl !== null && fl !== undefined) j.floor = fl; else if (d.begin) d.begin(S, w, ...args);
    S.jobs.push(j); emit('change'); return null;
  };
  function runJobs() {
    let site = false; const done = [];
    for (const j of S.jobs) {
      if (j.floor !== undefined) {
        if (site) continue; site = true;
        if (!j.on) { j.on = true; const walk = j.walk = Math.abs(S.loc - j.floor) * 2; j.left += walk; j.total += walk; S.loc = j.floor; const d = IT.ACT[j.act]; if (d.begin) d.begin(S, S.w, ...j.args); emit('move'); }
        if (j.hand) continue;   // sedang dibuat dengan tangan dalam bengkel 3D
      }
      j.left--;
      if (j.floor !== undefined && !j.arr && j.total - j.left > (j.walk || 0)) { j.arr = true; emit('arrive', j); }
      if (j.left <= 0 && !j.hand) done.push(j);
    }
    if (done.length) finish(done);
  }
  function finish(done) {
    S.jobs = S.jobs.filter(j => !done.includes(j));
    done.forEach(j => {
      if (j.act[0] === '#') return ticketJob(j);
      const x = IT.ACT[j.act].run(S, S.w, ...j.args); S.log.unshift({ t: S.t, x }); S.log.length = Math.min(S.log.length, 60); emit('toast', { x });
    });
    emit('change');
  }
  // Kerja yang disiapkan dengan tangan terus selesai. Bonus lebih besar jika tiada langkah yang salah.
  Sim.handDone = (j, miss) => {
    if (!S.jobs.includes(j)) return 0;
    const before = IT.level(S.xp), bonus = S.tut ? 0 : miss ? 4 : 10; j.hand = false; j.left = 0; S.xp += bonus; finish([j]);
    if (IT.level(S.xp) !== before) emit('level', IT.level(S.xp)); return bonus;
  };
  Sim.serverDown = () => IT.STATUS.filter(s => s[1](S.w) !== 'ok').length;

  Sim.minute = () => {
    if (S.ended) return; S.t++; const w = S.w;
    runJobs();
    for (const s of S.sched.filter(x => x.t <= S.t)) {
      S.sched = S.sched.filter(x => x !== s);
      if (s.dupOf) {
        const p = find(s.dupOf); if (!p || p.state !== 'buka' || p.ann || IT.TPL[p.tpl].ok(w, p.ctx, S) === true) continue;
        const busy = busyFn(), l = Object.values(w.users).filter(u => u.active && u.pc && !busy('u:' + u.id)); if (!l.length) continue;
        push(IT.TPL[p.tpl], p.ctx, 'portal', { who: R.pick(l).id, dupOf: p.id, subj: s.x.length > 44 ? s.x.slice(0, 42).replace(/\s\S*$/, '') + '...' : s.x, body: s.x });
      } else if (!Sim.spawn(s.tpl)) { const alt = shuffle(Object.values(IT.TPL).filter(t => t.day <= S.day)); for (const a of alt.slice(0, 8)) if (Sim.spawn(a.id)) break; }
      emit('change');
    }
    if (S.ring && S.t >= S.ring.until) { const t = find(S.ring.id); S.ring = null; t.state = 'buka'; t.miss = true; S.st.missed++; S.csat = Math.max(0, S.csat - 2); note(t, 'Panggilan tidak dijawab. Pengguna meninggalkan mesej.'); emit('ringstop'); emit('toast', { x: 'Panggilan terlepas.', bad: true }); emit('change'); }
    S.tickets.forEach(t => { if (t.state === 'buka' && !t.late && S.t - t.born > t.sla) { t.late = true; S.csat = Math.max(0, S.csat - 2); emit('toast', { x: `#${t.id} melepasi had SLA.`, bad: true }); emit('change'); } });
    if (IT.Rutin && !S.tut) IT.Rutin.minute(S);
    // Keadaan yang berubah sendiri
    Object.values(w.net.isp).forEach(i => { if (!i.up) { if (!i.back) i.back = S.t + 260; if (S.t >= i.back) { i.up = true; i.rep = false; i.back = 0; emit('toast', { x: `Penyedia memaklumkan talian ${i.name} sudah pulih.` }); emit('change'); } } });
    if (!w.room['ac' + w.room.ac]) { if (S.t % 14 === 0) w.room.temp++; if (w.room.temp >= 40 && w.srv.DB01.on) { w.srv.DB01.on = w.srv.ERP01.on = false; IT.viol(S, 'BILIK', 'Pelayan mati sendiri kerana bilik pelayan terlalu panas.'); emit('toast', { x: 'DB01 dan ERP01 mati kerana suhu melebihi 40°C.', bad: true }); emit('change'); } } else if (w.room.temp > 21 && S.t % 5 === 0) w.room.temp--;
    if (IT.mailOk(w)) { if (w.mail.queue > 4) w.mail.queue = Math.floor(w.mail.queue * 0.6); } else w.mail.queue += 2;
    S.st.mins++; S.st.down += IT.STATUS.reduce((a, s) => { const v = s[1](w); return a + (v === 'ok' ? 0 : v === 'perlahan' ? 0.3 : 1); }, 0) / IT.STATUS.length;
    emit('tick');
    if (S.t >= LATE && !S.tut) Sim.endDay();
  };
  Sim.canEnd = () => !S.tut && (S.t >= CLOSE || (!S.sched.length && !S.tickets.some(live) && !S.jobs.length));

  Sim.endDay = () => {
    if (S.ended) return; S.ended = true; const w = S.w;
    if (S.ring) { find(S.ring.id).state = 'buka'; S.ring = null; emit('ringstop'); }
    const locks = busyFn();
    if (w.net.any) IT.viol(S, 'TEMBOK', 'Tembok api masih membenarkan semua trafik semasa syif tamat.');
    Object.values(w.cloud.folders).forEach(f => { if (f.sens && f.link === 'awam' && !locks('C:' + f.id)) IT.viol(S, 'DATA', `Folder sulit ${f.id} masih terbuka kepada umum.`); });
    const open = S.tickets.filter(t => t.state === 'buka'), v = S.viol.filter(x => x.day === S.day), st = S.st;
    const sla = st.closed + open.filter(t => t.late).length ? st.inSla / (st.closed + open.filter(t => t.late).length) : 1, up = 1 - st.down / Math.max(1, st.mins);
    const full = !!IT.Rutin && IT.Rutin.full(S), chk = IT.Rutin ? IT.Rutin.progress(S) : [0, 0]; S.call = null; if (!full && chk[1]) S.streak = 0;
    const mark = Math.max(0, Math.round(S.csat * 0.45 + sla * 35 + up * 20 - v.length * 6 - open.length * 2 + (full ? 5 : 0)));
    S.report = { day: S.day, closed: st.closed, open: open.length, sla: Math.round(sla * 100), up: +(up * 100).toFixed(1), csat: Math.round(S.csat), missed: st.missed, chk, streak: S.streak || 0, viol: v.map(x => x.text), xp: S.xp - st.xp0, mark, grade: mark >= 85 ? 'A' : mark >= 72 ? 'B' : mark >= 58 ? 'C' : mark >= 45 ? 'D' : 'E' };
    emit('end', S.report);
  };
  Sim.nextDay = () => {
    const w = S.w, end = S.t;
    S.jobs.forEach(j => { if (j.act[0] !== '#') { const d = IT.ACT[j.act]; if (j.floor !== undefined && !j.on && d.begin) d.begin(S, w, ...j.args); d.run(S, w, ...j.args); } else ticketJob(j); });
    S.tickets = S.tickets.filter(t => t.state === 'buka').concat(S.tickets.filter(t => t.state !== 'buka').slice(-30));
    S.tickets.forEach(t => { if (t.state === 'buka') t.born = START - (end - t.born); });
    Object.values(w.srv).forEach(s => { if (s.plan) { s.plan = false; s.patch = 'terkini'; } s.junk = Math.max(s.junk, Math.round(s.disk[1] * 0.05)); });
    Object.values(w.net.isp).forEach(i => { i.back = 0; i.up = true; i.rep = false; });
    const busy = busyFn();
    if (!busy('WAN')) w.net.wan = 'A';
    if (!busy('BILIK')) { w.room.acA = w.room.acB = true; }
    if (!busy('DHCP')) { w.net.dhcp.used = 43; }
    if (!busy('FRAUD')) { w.pbx.fraud = false; }
    if (!busy('BK01')) Object.values(w.bk.jobs).forEach((j, i) => { if (j.cred) Object.assign(j, { ok: true, last: '0' + (1 + i) + ':10', msg: 'Berjaya' }); });
    w.net.denied = w.net.denied.filter(d => S.tickets.some(t => t.state === 'buka' && d.id.startsWith(t.ctx.id || '-')));
    w.budget += 1500; S.day++; beginDay(); emit('change');
  };
})(typeof window !== 'undefined' ? window : globalThis);
