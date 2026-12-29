/* Antara muka: susun atur, tiket, klik dan simpanan. */
(function () {
  'use strict';
  const IT = window.IT, Sim = IT.Sim, V = IT.V, esc = IT.esc, tag = IT.tag, Snd = IT.Sound, Lab = IT.Lab, $ = s => document.querySelector(s);
  const KEY = 'meja-it-v1', NAV = [['pejabat', 'Pejabat'], ['semakan', 'Semakan'], ['peranti', 'Peranti'], ['akaun', 'Akaun'], ['rangkaian', 'Rangkaian'], ['pelayan', 'Pelayan'], ['storan', 'Storan'], ['telefon', 'Telefon'], ['emel', 'E-mel'], ['bangunan', 'Bangunan'], ['keselamatan', 'Keselamatan'], ['stor', 'Stor'], ['terminal', 'Terminal'], ['manual', 'Panduan']];
  const ui = { screen: 'mula', view: 'pejabat', st: {}, tid: null, side: 'konsol', speed: 1, diff: 'biasa', toasts: [], hist: [], hi: 0 };
  const view = () => ui.st[ui.view] = ui.st[ui.view] || {};
  const PRI = ['', 'Kritikal', 'Tinggi', 'Sederhana', 'Rendah'];

  /* ---- Tampal perubahan HTML tanpa membuang fokus, input atau tatal ---- */
  function morph(a, b) {
    const x = [...a.childNodes], y = [...b.childNodes];
    y.forEach((n, i) => {
      const o = x[i];
      if (!o) return a.appendChild(n);
      if (o.nodeType !== n.nodeType || o.nodeName !== n.nodeName) return a.replaceChild(n, o);
      if (o.nodeType === 3) { if (o.data !== n.data) o.data = n.data; return; }
      if (o.nodeType !== 1) return;
      [...o.attributes].forEach(t => { if (!n.hasAttribute(t.name) && !(o.nodeName === 'DETAILS' && t.name === 'open')) o.removeAttribute(t.name); });
      const moved = o.getAttribute('data-v') !== n.getAttribute('data-v') || o.getAttribute('data-a') !== n.getAttribute('data-a');
      [...n.attributes].forEach(t => { if (o.nodeName === 'DETAILS' && t.name === 'open') return; if (o.getAttribute(t.name) !== t.value) o.setAttribute(t.name, t.value); });
      morph(o, n);
      if (o.nodeName === 'SELECT') { const s = [...o.options].findIndex(q => q.hasAttribute('selected')); if (document.activeElement !== o || moved) o.selectedIndex = Math.max(0, s); }
      if (o.nodeName === 'INPUT' && document.activeElement !== o && o.name === 'v' && o.id !== 'tin' && o.value !== n.getAttribute('value')) o.value = n.getAttribute('value') || '';
    });
    for (let i = x.length - 1; i >= y.length; i--) a.removeChild(x[i]);
  }
  const put = (el, html) => { const t = document.createElement('template'); t.innerHTML = html; morph(el, t.content); };

  /* ---- Skrin permulaan dan laporan ---- */
  const saved = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  // Di skrin mula, Sim hanya memegang pejabat hiasan: jangan sekali-kali tulis ganti permainan sebenar dengannya
  const save = () => { if (ui.screen === 'mula' || Sim.get().tut) return; try { localStorage.setItem(KEY, JSON.stringify(Sim.get())); } catch (e) { /* mod peribadi */ } };
  function startScreen() {
    const s = saved(), lost = ui.confirmNew, fresh = !s && !ui.taught();
    return `<main class="start"><div class="cover">
      <h1>Meja IT</h1>
      <p class="lead">Awak satu-satunya orang IT di Wau Biru Logistik. 22 kakitangan, empat aras, lapan pelayan. Setiap kali sesuatu rosak, tiketnya sampai ke meja awak.</p>
      ${s ? `<button class="b main" data-u="sambung">Sambung Hari ${s.day}${s.ended ? ', laporan' : ', ' + IT.clock(s.t)}</button>` : ''}
      <fieldset><legend>Kesukaran</legend>${[['santai', 'Santai', 'SLA dua kali lebih panjang, tiket lebih sedikit'], ['biasa', 'Biasa', 'Rentak pejabat sebenar'], ['sibuk', 'Sibuk', 'Tiket lebih banyak, SLA lebih pendek']].map(d => `<label><input type="radio" name="diff" value="${d[0]}"${ui.diff === d[0] ? ' checked' : ''}><span><b>${d[1]}</b>${d[2]}</span></label>`).join('')}</fieldset>
      <div class="acts">${fresh ? '<button class="b main" data-u="latihan">Mula dengan tutorial</button>' : ''}<button class="b ${s || fresh ? '' : 'main'}" data-u="baharu:1">Mula Hari 1</button><button class="b" data-u="baharu:6">Terus ke semua sistem</button>${fresh ? '' : '<button class="b" data-u="latihan">Tutorial</button>'}</div>
      ${lost ? `<p class="warnbox" role="alert">Permainan yang disimpan akan diganti. Tekan sekali lagi untuk teruskan.</p>` : ''}
      <ol class="days">${[1, 2, 3, 4, 5].map(d => `<li><b>${IT.DAYNAME[d]}</b>${IT.DAYINFO[d]}</li>`).join('')}</ol>
      <p class="fine">Syarikat, orang, nombor dan alamat dalam permainan ini semuanya rekaan. Kemajuan disimpan dalam pelayar ini sahaja.</p>
    </div><div class="art">${ui.art}</div></main>`;
  }
  function endScreen() {
    const S = Sim.get(), r = S.report, nx = IT.nextLevel(S.xp);
    return `<main class="report"><section><p class="day">Hari ${r.day} tamat</p><h1>Gred ${r.grade}</h1><p class="lead">${{ A: 'Kerja kemas. Pejabat berjalan lancar.', B: 'Hari yang baik, dengan sedikit ruang untuk lebih pantas.', C: 'Kerja siap, tetapi ada yang menunggu terlalu lama.', D: 'Ramai yang kecewa hari ini. Semak semula tiket yang lewat.', E: 'Pengurus mahu berbincang. Cuba ulang hari ini.' }[r.grade]}</p>
      <dl><div><dt>Tiket selesai</dt><dd>${r.closed}</dd></div><div><dt>Masih terbuka</dt><dd>${r.open}</dd></div><div><dt>Dalam SLA</dt><dd>${r.sla}%</dd></div><div><dt>Kepuasan</dt><dd>${r.csat}%</dd></div><div><dt>Sistem hidup</dt><dd>${r.up}%</dd></div><div><dt>Panggilan terlepas</dt><dd>${r.missed}</dd></div></dl>
      ${r.chk && r.chk[1] ? `<p><b>Semakan harian ${r.chk[0]} daripada ${r.chk[1]}.</b> ${r.chk[0] === r.chk[1] ? `Rutin lengkap ${r.streak} hari berturut-turut.` : 'Rekod berturut-turut bermula semula esok.'}</p>` : ''}
      <h2>Pelanggaran amalan</h2>${r.viol.length ? `<ul class="plain">${r.viol.map(v => `<li>${esc(v)}</li>`).join('')}</ul>` : '<p>Tiada. Rekod audit bersih.</p>'}
      <p><b>${IT.level(S.xp)}</b>, ${S.xp} mata (+${r.xp} hari ini).${nx ? ` ${nx[0] - S.xp} mata lagi ke ${nx[1]}.` : ''}</p>
      <div class="acts"><button class="b main" data-u="esok">Mula Hari ${r.day + 1}: ${IT.DAYINFO[Math.min(5, r.day + 1)]}</button>${ui.canRedo() ? '<button class="b" data-u="ulang">Ulang hari ini</button>' : ''}<button class="b" data-u="menu">Menu utama</button></div></section></main>`;
  }
  ui.taught = () => { try { return !!localStorage.getItem(KEY + '-tutorial'); } catch (e) { return false; } };
  ui.canRedo = () => { try { return !!localStorage.getItem(KEY + '-pagi'); } catch (e) { return false; } };
  const dawn = () => { if (Sim.get().tut) return; try { localStorage.setItem(KEY + '-pagi', JSON.stringify(Sim.get())); } catch (e) { /* mod peribadi */ } save(); };

  /* ---- Bar atas ---- */
  function topbar() {
    const S = Sim.get(), n = S.day, open = S.tickets.filter(t => t.state === 'buka').length;
    return `<div class="brand">Meja IT</div><div class="time"><b>${IT.clock(S.t)}</b><span>Hari ${n}, ${IT.DAYNAME[(n - 1) % 5 + 1]}</span></div>
      <div class="speed" role="group" aria-label="Kelajuan masa">${[[0, 'Jeda'], [1, '1x'], [2, '2x'], [5, '5x']].map(([v, l]) => `<button type="button" data-u="laju:${v}" aria-pressed="${ui.speed === v}">${l}</button>`).join('')}</div>
      <div class="meter"><span>Kepuasan</span><b>${Math.round(S.csat)}%</b></div><div class="meter"><span>${IT.level(S.xp)}</span><b>${S.xp} mata</b></div><div class="meter wide"><span>Bajet</span><b>RM ${S.w.budget.toLocaleString('en')}</b></div>
      <div class="right"><button type="button" class="q" data-u="bunyi" aria-pressed="${!Snd.muted()}">${Snd.muted() ? 'Bunyi mati' : 'Bunyi hidup'}</button>${Sim.canEnd() ? `<button type="button" class="b main" data-u="tamat">Tamat syif${open ? ` (${open} terbuka)` : ''}</button>` : '<button type="button" class="q" data-u="menu">Menu</button>'}</div>`;
  }
  const callBar = S => S.call && ui.view !== 'semakan' ? `<div class="job"><span>${S.call.state === 'cakap' ? 'Dalam panggilan' : S.call.state === 'dail' ? 'Mendail' : 'Panggilan tidak bersambung'}: ${esc(S.w.users[S.call.u].name)}</span><button type="button" class="b" data-go="semakan">Kembali ke panggilan</button></div>` : '';
  const jobsBar = () => { const S = Sim.get(); return callBar(S) + (S.jobs.length ? S.jobs.map(j => { const wait = j.floor !== undefined && !j.on, lab = j.arr && !j.hand && Lab.can(j); return `<div class="job"><span>${esc(j.label)}${j.floor !== undefined ? `, ${IT.FLOORS[j.floor]}` : ''}</span><span class="bar"><i style="width:${wait ? 0 : Math.round((1 - j.left / j.total) * 100)}%"></i></span><span class="num">${wait ? 'menunggu giliran' : j.hand ? 'dalam bengkel 3D' : j.left + ' min'}</span>${lab ? '<button type="button" class="b" data-u="bengkel">Buat sendiri dalam 3D</button>' : ''}</div>`; }).join('') : ''); };

  /* ---- Tiket ---- */
  const left = (S, t) => t.sla - (S.t - t.born);
  const slaBar = (S, t) => { const l = left(S, t), p = Math.max(0, Math.round(l / t.sla * 100)); return `<span class="bar sla ${l < 0 ? 'bad' : p < 30 ? 'warn' : ''}"><i style="width:${p}%"></i></span><span class="num">${l < 0 ? 'lewat ' + -l : l} min</span>`; };
  const whoName = (S, t) => t.who ? S.w.users[t.who].name : 'Sistem pemantauan';
  function guide(S, t) {
    if (S.tut || S.day !== 1 || !t || t.tpl !== 'kunci' || t.state !== 'buka' || S.tickets[0] !== t) return '';
    const u = S.w.users[t.who], a = ui.st.akaun || {}, i = !t.asked.length ? 'Tekan salah satu soalan di bawah untuk tahu apa yang berlaku.' : u.locked && ui.view !== 'akaun' ? `Akaunnya dikunci. Buka <b>Akaun</b> dalam menu.` : u.locked && a.sel !== t.who ? `Pilih <b>${esc(u.name)}</b> daripada senarai.` : u.locked && !S.jobs.length ? 'Tekan <b>Buka kunci</b>.' : u.locked ? 'Kerja sedang dibuat. Tunggu masa berjalan.' : 'Siap. Tekan <b>Sahkan selesai</b> supaya pengguna mencuba semula.';
    return `<p class="guide"><b>Tiket pertama</b> ${i}</p>`;
  }
  function side() {
    const S = Sim.get(), open = S.tickets.filter(t => t.state === 'buka').sort((a, b) => a.pri - b.pri || left(S, a) - left(S, b)), t = Sim.find(ui.tid);
    const list = `<div class="queue"><h2>Tiket <span class="num">${open.length} terbuka</span></h2>${open.map(x => `<button type="button" class="slip p${x.pri}${x === t ? ' on' : ''}" data-go="tiket:${x.id}"${x === t ? ' aria-current="true"' : ''}><span class="pr">P${x.pri}</span><span class="tx"><b>${esc(x.subj)}</b><small>#${x.id}, ${esc(whoName(S, x))}</small></span><span class="tm">${slaBar(S, x)}</span></button>`).join('') || `<p class="none">${S.tut ? 'Tiada tiket sekarang.' : S.sched.length ? 'Tiada tiket sekarang. Tiket seterusnya akan masuk sendiri. Gunakan masa ini untuk semakan harian, atau tekan 5x.' : IT.Rutin.full(S) || !S.quest.length ? 'Semua tiket hari ini selesai. Awak boleh tamatkan syif.' : 'Semua tiket selesai. Masih ada semakan harian sebelum awak tamatkan syif.'}</p>`}</div>`;
    return list + (t ? detail(S, t, open) : '');
  }
  function detail(S, t, open) {
    const p = IT.TPL[t.tpl], u = t.who && S.w.users[t.who], live = t.state === 'buka', q = Sim.questions(t);
    let h = `<article class="tk" aria-label="Tiket ${t.id}"><header><div><h3>${esc(t.subj)}</h3><p>#${t.id}, ${PRI[t.pri]}, ${esc(p.cat)}, melalui ${t.chan}</p></div><button type="button" class="q" data-u="tutup">Tutup</button></header>`;
    if (u) h += `<p class="who"><b>${esc(u.name)}</b> ${esc(u.title)}, ${IT.FLOORS[u.floor]} <span class="lk">${u.pc ? `<button type="button" class="tl" data-go="peranti:pc:${u.pc}">${tag(u.pc)}</button>` : ''}<button type="button" class="tl" data-go="telefon:sambungan:${u.ext}">${tag('TEL-' + u.ext)}</button><button type="button" class="lnk" data-go="akaun:${u.id}">Akaun</button></span></p>`;
    h += guide(S, t) + `<div class="chat" id="chat" tabindex="0" aria-live="polite">${t.chat.map(c => `<p class="${c.me ? 'me' : c.sys ? 'sys' : 'usr'}"><small>${IT.clock(c.t)}</small>${esc(c.x)}</p>`).join('')}</div>`;
    if (live) {
      const qs = q.map((x, i) => t.asked.includes(i) ? '' : `<button type="button" class="ask" data-u="tanya:${t.id}:${i}">${esc(x[0])}</button>`).join('');
      h += qs ? `<div class="asks">${qs}</div>` : '';
      h += `<div class="acts">${t.who ? `<button type="button" class="b" data-u="sah:${t.id}"${t.verified !== null ? ' disabled' : ''}>Sahkan identiti<small>3 min</small></button>` : ''}<button type="button" class="b" data-u="lulus:${t.id}"${t.appr ? ' disabled' : ''}>Minta kelulusan<small>10 min</small></button><button type="button" class="b" data-u="notis:${t.id}"${t.ann ? ' disabled' : ''}>Hantar notis gangguan</button><button type="button" class="b" data-u="petunjuk:${t.id}"${t.hints > 2 ? ' disabled' : ''}>Petunjuk<small>${3 - t.hints} baki, tolak mata</small></button></div>`;
      const o = open.filter(x => x !== t && (x.who || p.mon)); if (o.length) h += `<label class="link">Pautkan sebagai laporan berulang kepada <select data-link="${t.id}"><option value="">Pilih tiket</option>${o.map(x => `<option value="${x.id}">#${x.id} ${esc(x.subj)}</option>`).join('')}</select></label>`;
      h += `<div class="acts fin"><button type="button" class="b main" data-u="siap:${t.id}">Sahkan selesai</button><button type="button" class="b risk" data-u="tolak:${t.id}">Tolak dan lapor</button></div>`;
    } else if (t.state === 'selesai') h += `<div class="done"><p><b>${t.rating} daripada 5</b> kepuasan, +${t.xp} mata, siap dalam ${t.done - t.born} minit.</p>${t.bad ? `<p class="warnbox">${esc(t.bad)}</p>` : ''}<h4>Apa yang berlaku</h4><p>${esc(p.why)}</p></div>`;
    else h += `<div class="done"><p>Tiket ini dipautkan kepada tiket utama. Ia ditutup bersama tiket itu.</p></div>`;
    return h + '</article>';
  }

  /* ---- Lukis ---- */
  let lastChat = '';
  function draw() {
    const app = $('#app');
    if (ui.screen !== 'main') { Lab.close(); put($('#coach'), ''); app.className = 'full'; app.innerHTML = ui.screen === 'mula' ? startScreen() : endScreen(); document.title = 'Meja IT'; return; }
    if (app.className !== 'game') { app.className = 'game'; app.innerHTML = `<header id="top"></header><nav id="nav" aria-label="Konsol"></nav><main id="main"></main><section id="lab" aria-labelledby="labt" hidden></section><aside id="side" aria-label="Tiket"></aside><div id="jobs" aria-live="off"></div><div id="ring"></div><div id="swap"></div>`; lastChat = ''; }
    const S = Sim.get(), n = S.tickets.filter(t => t.state === 'buka').length, tut = S.tut && IT.tutStep(S, ui); Lab.coach = !!tut;
    app.dataset.side = ui.side;
    put($('#top'), topbar()); put($('#jobs'), jobsBar()); put($('#side'), side());
    put($('#nav'), NAV.map(([k, l]) => `<button type="button" data-go="${k}"${ui.view === k ? ' aria-current="page"' : ''}>${l}${k === 'semakan' && S.quest.length ? ` <span class="cnt">${IT.Rutin.progress(S).join('/')}</span>` : ''}</button>`).join(''));
    put($('#main'), V[ui.view](S, view()));
    put($('#ring'), S.ring ? `<div class="ringer" role="alert"><b>Telefon berdering</b><span>${esc(whoName(S, Sim.find(S.ring.id)))}</span><button type="button" class="b main" data-u="jawab">Jawab panggilan</button></div>` : '');
    put($('#swap'), `<button type="button" data-u="sisi:konsol" aria-pressed="${ui.side === 'konsol'}">Konsol</button><button type="button" data-u="sisi:tiket" aria-pressed="${ui.side === 'tiket'}">Tiket (${n})</button>`);
    if (ui.termEnd && $('#tout')) { ui.termEnd = false; $('#tout').scrollTop = 1e6; }
    if (tut) coach(S, tut); else put($('#coach'), '');
    const c = $('#chat'), sig = ui.tid + ':' + (Sim.find(ui.tid) || { chat: [] }).chat.length; if (c && sig !== lastChat) { c.scrollTop = c.scrollHeight; lastChat = sig; }
    document.title = n ? `(${n}) Meja IT` : 'Meja IT';
  }
  // Kad tutorial dan bingkai pada kawalan yang perlu ditekan
  function coach(S, k) {
    put($('#coach'), IT.tutCard(S, k, !!saved())); document.querySelectorAll('.cue').forEach(e => e.classList.remove('cue'));
    const e = k.s && $(k.s(S)), c = $('#coach').firstElementChild; c.style.cssText = ''; c.classList.toggle('inlab', !!Lab.job()); if (!e || Lab.job()) return; e.classList.add('cue');
    if (ui.tutNew) { ui.tutNew = false; e.scrollIntoView({ block: 'center' }); }
    // Kad tidak boleh menutup benda yang ia suruh tekan: cuba sudut lain
    const t = e.getBoundingClientRect(), hit = () => { const r = c.getBoundingClientRect(); return r.left < t.right + 6 && r.right > t.left - 6 && r.top < t.bottom + 6 && r.bottom > t.top - 6; };
    for (const p of ['', 'left:auto;right:424px', 'top:74px;bottom:auto', 'left:auto;right:424px;top:74px;bottom:auto']) { if (innerWidth < 1100 && p.includes('424')) continue; c.style.cssText = p; if (!hit()) return; }
    c.style.cssText = '';
  }
  /* ---- Bengkel 3D ---- */
  function enter(j) {
    if (!j || !Lab.can(j) || Lab.job()) return; j.hand = true; ui.side = 'konsol'; draw();
    if (!Lab.open($('#lab'), j, Sim.get().w, j.label)) { j.hand = false; return draw(); }
    ui.back = ui.speed; if (ui.speed > 1) ui.speed = 1; draw();   // masa berjalan biasa semasa bekerja dengan tangan
  }
  const leave = () => { if (ui.back > 1 && ui.speed === 1) ui.speed = ui.back; ui.back = 0; };
  Lab.onDone = (j, miss) => { leave(); const n = Sim.handDone(j, miss); if (n) toast(miss ? `Siap dengan tangan, +${n} mata.` : `Kerja kemas tanpa kesilapan, +${n} mata.`); draw(); };
  Lab.onClose = j => { leave(); j.hand = false; if (ui.screen === 'main') draw(); };
  let queued = false;
  const later = () => { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; draw(); }); } };
  // Dalam terminal, berita sudah ditulis pada skrin itu sendiri
  const inTerm = () => ui.screen === 'main' && ui.view === 'terminal' && ui.st.terminal && !Lab.job() && (ui.side === 'konsol' || innerWidth >= 1100);
  function toast(x, bad) { const e = document.createElement('p'); e.className = bad ? 'bad' : ''; e.textContent = x; $('#toasts').append(e); while ($('#toasts').children.length > 4) $('#toasts').firstChild.remove(); setTimeout(() => e.remove(), 5200); }

  // Berita permainan turut ditulis ke dalam terminal, supaya pemain tidak perlu keluar dari situ
  function termPrint(x) { const s = ui.st.terminal = ui.st.terminal || {}, o = $('#tout'), end = !o || o.scrollHeight - o.scrollTop - o.clientHeight < 40; s.out = (s.out || []).concat(x).slice(-300); if (end) ui.termEnd = true; }
  Sim.on((k, v) => {
    if (ui.screen === 'main') { const n = IT.termNote(Sim.get(), k, v); if (n && ui.st.terminal) termPrint(n); }
    const quiet = inTerm();
    if (k === 'toast') { if (!quiet) toast(v.x, v.bad); } else if (k === 'ticket') { Snd.ticket(); if (!quiet) toast(`Tiket baharu #${v.id}: ${v.subj}`); if (!Sim.find(ui.tid)) ui.tid = v.id; } else if (k === 'mail') { Snd.ticket(); if (!quiet) toast(`Balasan daripada ${v.reply[0]}.`); } else if (k === 'quest') Snd.ok(); else if (k === 'arrive') { if (Lab.auto()) setTimeout(() => { if (ui.screen === 'main' && Sim.get().jobs.includes(v)) enter(v); }, 0); } else if (k === 'ring') Snd.ring(); else if (k === 'ringstop') Snd.stop();
    else if (k === 'close') { if (v.rating > 2) Snd.ok(); else Snd.no(); } else if (k === 'nope') Snd.no(); else if (k === 'level') toast(`Naik pangkat: ${v}.`); else if (k === 'end') { Snd.stop(); ui.screen = 'tamat'; $('#toasts').replaceChildren(); save(); window.scrollTo(0, 0); }
    later();
  });

  /* ---- Masa ---- */
  let acc = 0, prev = performance.now(), mins = 0;
  setInterval(() => { const now = performance.now(), dt = Math.min(1000, now - prev); prev = now; if (ui.screen !== 'main' || !ui.speed || document.hidden) return; acc += dt * ui.speed; while (acc >= 2000 && ui.screen === 'main') { acc -= 2000; Sim.minute(); if (++mins % 5 === 0) save(); } }, 100);

  /* ---- Navigasi ---- */
  function go(v) {
    const i = v.indexOf(':'), k = i < 0 ? v : v.slice(0, i); let rest = i < 0 ? null : v.slice(i + 1);
    if (k === 'tiket') { ui.tid = +rest; ui.side = 'tiket'; return draw(); }
    if (Lab.job()) Lab.close();
    const same = ui.view === k; ui.view = k; ui.side = 'konsol'; const s = view();
    if (rest !== null) { const T = IT.TABS[k], j = rest.indexOf(':'), tb = j < 0 ? null : rest.slice(0, j); if (tb && T && T.some(t => t[0] === tb)) { s.tab = tb; rest = rest.slice(j + 1); } else if (T) s.tab = T[0][0]; if (rest) s.sel = rest; s.q = same ? s.q : ''; }
    draw(); const m = $('#main'); if (!same) m.scrollTop = 0; else if (rest !== null && window.innerWidth < 1100) m.scrollTop = 0;
    const d = $('.det'); if (d && rest) d.scrollTop = 0;
    if (Sim.get().tut) { ui.tutNew = true; draw(); }   // skrol di atas mungkin menyorokkan sasaran tutorial
  }
  function doAct(a, args) { const e = Sim.act(a, args); if (e) { toast(e, true); Snd.no(); } draw(); }
  const tell = (e, then) => { if (e) { toast(e, true); Snd.no(); } else if (then) then(); };
  const args = v => v === '' ? [] : v.split('|');
  const learnt = () => { try { localStorage.setItem(KEY + '-tutorial', '1'); } catch (e) { /* mod peribadi */ } };
  const cmds = {
    baharu(d) { if (saved() && !ui.confirmNew) { ui.confirmNew = true; return draw(); } ui.confirmNew = false; Sim.create(+d, ui.diff, (Date.now() ^ (Math.random() * 1e9)) | 0); Object.assign(ui, { screen: 'main', view: 'pejabat', st: {}, tid: null, side: 'konsol', speed: 1 }); acc = 0; dawn(); draw(); },
    sambung() { ui.confirmNew = false; Sim.set(saved()); const S = Sim.get(); Object.assign(ui, { screen: S.ended ? 'tamat' : 'main', st: {}, view: 'pejabat', tid: null, speed: 1 }); if (S.ring) Snd.ring(); draw(); },
    menu() { if (Sim.get().tut >= IT.TUT.length) learnt(); save(); Snd.stop(); ui.screen = 'mula'; ui.confirmNew = false; draw(); }, tamat() { Sim.endDay(); }, esok() { Sim.nextDay(); ui.screen = 'main'; ui.tid = null; ui.view = 'pejabat'; dawn(); draw(); },
    ulang() { try { Sim.set(JSON.parse(localStorage.getItem(KEY + '-pagi'))); } catch (e) { return; } ui.screen = 'main'; ui.tid = null; ui.view = 'pejabat'; save(); draw(); },
    laju(v) { ui.speed = +v; draw(); }, bunyi() { Snd.toggle(); const S = Sim.get(); if (!Snd.muted() && S.ring) Snd.ring(); draw(); }, sisi(v) { ui.side = v; draw(); }, tutup() { ui.tid = null; draw(); }, jawab() { const t = Sim.answer(); if (t) { ui.tid = t.id; ui.side = 'tiket'; } draw(); },
    latihan() { save(); Lab.close(); Sim.practice((Date.now() ^ 7919) | 0); Object.assign(ui, { screen: 'main', view: 'pejabat', st: {}, tid: null, side: 'tiket', speed: 1, tutAt: 0 }); Sim.spawn('kunci', 'portal'); acc = 0; draw(); },
    tutlagi() { Sim.get().tut++; draw(); }, tutsiap() { learnt(); ui.confirmNew = false; ui.screen = 'mula'; if (saved()) return draw(); cmds.baharu(1); },
    bengkel() { enter(Sim.get().jobs.find(j => j.arr && !j.hand && Lab.can(j))); }, auto3d() { Lab.toggle(); draw(); },
    tanya: (t, i) => Sim.ask(t, i), sah: t => Sim.verify(t), lulus: t => Sim.approve(t), notis: t => Sim.announce(t), petunjuk: t => Sim.hint(t), siap: t => Sim.confirm(t), tolak: t => Sim.reject(t),
    seru: u => tell(Sim.dial(u), () => { ui.view = 'semakan'; ui.side = 'konsol'; draw(); $('#main').scrollTop = 0; }), emelu: u => { const S = Sim.get(); if (S.call && S.call.u === u) Sim.hangup(); tell(Sim.mailUser(u)); }, cakap: k => Sim.talk(k), letak: () => Sim.hangup(), awal: u => tell(Sim.early(u)),
    catat: (q, i) => Sim.record(q, i), draf: (q, i) => tell(Sim.draft(q, i)), baca: m => Sim.read(m), slot: (q, i) => Sim.choose(q, i)
  };
  document.addEventListener('click', e => {
    const sg = e.target.closest('[data-sug]'); if (sg) return suggest(sg.dataset.sug);
    const b = e.target.closest('[data-u],[data-go],[data-tab],button[data-a]'); if (!b || b.disabled) return;
    if (b.dataset.u) { const [c, ...a] = b.dataset.u.split(':'); return cmds[c](...a); }
    if (b.dataset.go) return go(b.dataset.go);
    if (b.dataset.tab) { const [v, t] = b.dataset.tab.split(':'); Object.assign(ui.st[v] = ui.st[v] || {}, { tab: t, sel: undefined, q: '' }); $('#main').scrollTop = 0; return draw(); }
    doAct(b.dataset.a, args(b.dataset.v));
  });
  // Cadangan yang lengkap terus dihantar. Yang masih perlukan sambungan dimasukkan ke dalam kotak.
  function suggest(l) {
    const k = l.trim(), group = !!IT.CMD[k], fill = x => { const i = $('#tin'); i.value = view().line = x; i.focus({ preventScroll: true }); draw(); };
    if (group || k === 'help') { termRun(k); return fill(k + ' '); }   // tunjuk maklumatnya, kemudian tawarkan langkah seterusnya
    if (IT.suggest(Sim.get(), k + ' ').length) fill(k + ' '); else termRun(k);
  }
  function termRun(v) {
    const s = view(), i = $('#tin'); if (v.trim()) { ui.hist.push(v); ui.hi = ui.hist.length; } if (i) i.value = ''; s.line = '';
    if (/^\s*(clear|cls)\s*$/i.test(v)) s.out = []; else { const at = (s.out || []).length, r = IT.term(Sim.get(), v), later = (s.out || []).splice(at); s.out = (s.out || []).concat('IT> ' + v, r === '' ? [] : r, later).slice(-300); }
    ui.termEnd = true; if (ui.screen === 'main') draw();
  }
  document.addEventListener('keydown', e => { if (e.target.id === 'tin' && e.key === 'Tab' && !e.shiftKey && e.target.value.trim()) { const [l, all] = IT.complete(Sim.get(), e.target.value); if (all.length) { e.preventDefault(); e.target.value = view().line = l; draw(); } return; }
    const g = e.target.closest && e.target.closest('g[data-go]'); if (g && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(g.dataset.go); }
    if (e.target.id === 'tin' && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); ui.hi = Math.max(0, Math.min(ui.hist.length, ui.hi + (e.key === 'ArrowUp' ? -1 : 1))); e.target.value = view().line = ui.hist[ui.hi] || ''; draw(); } });
  document.addEventListener('change', e => {
    const x = e.target; if (x.name === 'diff') { ui.diff = x.value; return; }
    if (x.dataset.link) { if (x.value) Sim.link(x.dataset.link, x.value); x.value = ''; return; }
    if (x.nodeName === 'SELECT' && x.dataset.a) { const v = args(x.dataset.v).concat(x.value); x.blur(); doAct(x.dataset.a, v); }
  });
  document.addEventListener('input', e => { if (e.target.id === 'tin') { view().line = e.target.value; return draw(); } if (e.target.dataset.q) { ui.st[e.target.dataset.q].q = e.target.value; draw(); } });
  document.addEventListener('submit', e => {
    e.preventDefault(); const f = e.target, i = f.elements.v, v = i.value;
    if (f.dataset.term) return termRun(v);
    i.blur(); doAct(f.dataset.a, args(f.dataset.v).concat(v));
  });
  window.addEventListener('pagehide', () => { if (ui.screen === 'main') save(); });

  // Lukisan pejabat pada skrin permulaan, tanpa kawalan
  Sim.create(1, 'biasa', 5); ui.art = IT.scene(Sim.get()).replace(/ (role="button"|tabindex="0"|data-go="[^"]*")/g, '').replace('role="group"', 'role="img"');
  IT.ui = ui; draw();
})();
