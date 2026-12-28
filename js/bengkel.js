/* Bengkel 3D: memaparkan kerja fizikal, menerima klik pada bahagian, dan menyemak langkah.
   Setiap bahagian juga ada sebagai butang biasa dalam panel, jadi kerja boleh disiapkan dengan papan kekunci sahaja. */
(function () {
  'use strict';
  const IT = window.IT, esc = IT.esc, KEY = 'meja-it-3d', HOLD = 750;
  let cv, eng, box, cur = null, raf = 0, tip = 0, auto = true, broken = false;
  try { auto = localStorage.getItem(KEY) !== '0'; } catch (e) { /* tiada storan */ }
  const Lab = IT.Lab = {
    onDone: null, onClose: null,
    can: j => !broken && IT.Tiga.ok() && !!IT.K3[j.act] && j.floor !== undefined,
    auto: () => auto, toggle() { auto = !auto; try { localStorage.setItem(KEY, auto ? '1' : '0'); } catch (e) { /* tiada storan */ } },
    job: () => cur && cur.job, open, close
  };
  const $ = s => box.querySelector(s), step = () => cur.any ? null : cur.steps[cur.i], left = () => cur.steps.filter(s => !s.ok);
  const match = (s, id) => [].concat(s.p).includes(id), next = () => cur.any ? left()[0] : step();
  const target = s => s && [].concat(s.p).find(p => eng.shown(p) && eng.parts()[p].n);

  function open(host, job, w, title) {
    if (cur) close(); box = host;
    try { if (!cv) { cv = document.createElement('canvas'); cv.tabIndex = 0; eng = IT.Tiga.create(cv); if (!eng) throw Error('tiada WebGL'); bindCanvas(); } } catch (e) { broken = true; console.error('Bengkel 3D dimatikan:', e.message); return false; }
    const d = IT.K3[job.act](w, ...job.args);
    cur = { job, any: !!d.any, steps: d.steps, i: 0, miss: 0, busy: false, hold: null, scene: d.scene, msg: '', bad: false, showing: null, end: false };
    box.hidden = false; box.innerHTML = `<header class="lh"><div><h2 id="labt">${esc(title)}</h2><p>${esc(IT.FLOORS[job.floor])}</p></div><button type="button" class="b" data-lab="keluar">Biar siap sendiri<small>${Math.max(1, job.left)} min</small></button></header>
      <div class="lv"><span class="ltag" hidden></span><p class="lm" role="status"></p><span class="lhold" hidden><i></i></span>
      <div class="lc" role="group" aria-label="Sudut pandangan"><button type="button" data-lab="kiri">Pusing kiri</button><button type="button" data-lab="kanan">Pusing kanan</button><button type="button" data-lab="dekat">Dekat</button><button type="button" data-lab="jauh">Jauh</button><button type="button" data-lab="asal">Set semula</button></div></div>
      <div class="lp"></div>`;
    cv.setAttribute('aria-label', `${title}. Seret untuk memusing, tekan bahagian untuk bekerja. Bahagian yang sama ada dalam senarai butang.`); $('.lv').prepend(cv);
    eng.load(d.scene); const v = d.scene.views; eng.view(v.depan || Object.values(v)[0], 1); eng.step(performance.now() + 5);
    say(cur.any ? 'Tekan setiap bahagian untuk memeriksanya.' : ''); panel(); aim(500); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
    const b = $('.lp button'); if (b) b.focus({ preventScroll: true });
    return true;
  }
  function close(done) {
    if (!cur) return; const c = cur; cur = null; cancelAnimationFrame(raf); clearTimeout(c.timer); box.hidden = true; if (cv.parentNode) cv.remove(); box.innerHTML = '';
    if (done) { if (Lab.onDone) Lab.onDone(c.job, c.miss); } else if (Lab.onClose) Lab.onClose(c.job);
  }
  const say = (x, bad) => { cur.msg = x; const m = $('.lm'); m.textContent = x; m.className = 'lm' + (bad ? ' bad' : ''); m.hidden = !x; };
  const aim = ms => { const s = next(), v = s && cur.scene.views[s.v]; if (v) eng.view(v, ms || 750, target(s)); };

  /* ---- Panel langkah ---- */
  function panel() {
    const L = cur.steps, n = cur.any ? L.filter(s => s.ok).length : cur.i, all = n >= L.length;
    const names = Object.values(eng.parts()).filter(p => p.n && !p.hide).sort((a, b) => a.n.localeCompare(b.n));
    const old = document.activeElement && box.contains(document.activeElement) && document.activeElement.dataset.part;
    const from = cur.any ? 0 : Math.max(0, Math.min(cur.i - 2, L.length - 6));
    $('.lp').innerHTML = `<h3>${cur.any ? `Diperiksa ${n} daripada ${L.length}` : all ? 'Semua langkah siap' : `Langkah ${n + 1} daripada ${L.length}`}</h3>
      <ol class="ls" start="${from + 1}">${L.slice(from, cur.any ? L.length : from + 6).map((s, k) => { const i = k + from, now = !cur.any && i === cur.i, ok = cur.any ? s.ok : i < cur.i; return `<li class="${ok ? 'ok' : now ? 'now' : ''}${ok && s.bad ? ' fault' : ''}"${now ? ' aria-current="step"' : ''}><span>${esc(s.t)}${now && s.h ? ' <small>tahan</small>' : ''}</span>${cur.any && ok ? `<b>${esc(s.say)}</b>` : ''}</li>`; }).join('')}</ol>
      <div class="acts">${all ? (cur.any ? '<button type="button" class="b main" data-lab="siap">Selesai periksa</button>' : '') : '<button type="button" class="b" data-lab="tunjuk">Tunjuk bahagian</button>'}</div>
      ${all ? '' : `<h4>Bahagian</h4><div class="parts">${names.map(p => `<button type="button" data-part="${esc(p.id)}">${esc(p.n)}</button>`).join('')}</div>`}`;
    const f = old && [...box.querySelectorAll('[data-part]')].find(b => b.dataset.part === old); if (f) f.focus({ preventScroll: true }); else if (old !== undefined && old !== null && $('.lp button')) $('.lp button').focus({ preventScroll: true });
    const li = $('.ls .now'); if (li && li.scrollIntoView) li.scrollIntoView({ block: 'nearest' });
  }

  /* ---- Langkah ---- */
  function run(s, ids) { // jalankan kesan, kemudian maju
    cur.busy = true; clearTimeout(tip); if (cur.over) { eng.glow(cur.over, 0); cur.over = null; } const c = cur, f = s.f || []; let n = f.length + 1;
    const fin = () => { if (--n || cur !== c) return; c.busy = false; if (c.any) s.ok = true; else c.i++; if (IT.Sound.klik) IT.Sound.klik(); show(null); if (c.any) say(s.say.charAt(0).toUpperCase() + s.say.slice(1) + '.', s.bad); else say('');
      panel(); if (!c.any && c.i >= c.steps.length) { c.busy = true; say(c.miss ? 'Siap.' : 'Siap, tanpa satu pun langkah yang salah.'); c.timer = setTimeout(() => { if (cur === c) close(true); }, 1100); } else if (!c.any) aim(); else if (Lab.coach && left().length) setTimeout(() => { if (cur === c && !c.busy) aim(); }, 900); };   // tutorial: kamera pergi ke bahagian seterusnya selepas hasilnya dibaca
    f.forEach(([p, o]) => eng.move(p, o, 520, fin)); c.timer = setTimeout(fin, f.length ? 60 : 260);
    if (c.any && cur.scene.views[s.v]) eng.view(cur.scene.views[s.v], 600, target(s));
  }
  function touch(id, quick) {
    if (!cur || cur.busy || !id) return; const c = cur;
    if (c.any) { const s = c.steps.find(x => !x.ok && match(x, id)); if (s) return run(s); if (left().length) say(`${eng.parts()[id].n}: tiada apa-apa lagi untuk diperiksa di sini.`); return; }
    const s = step(); if (!s) return;
    if (!match(s, id)) { c.miss++; say((s.no && s.no[id]) || s.wrong || `Belum lagi. ${s.t} dahulu.`, true); if (IT.Sound.no) IT.Sound.no(); return; }
    if (s.h) { c.hold = { id, t0: performance.now(), quick, s, from: Object.assign({}, eng.parts()[id].off) }; $('.lhold').hidden = false; return; }
    run(s);
  }
  function drop() { if (cur && cur.hold && !cur.hold.quick) { const h = cur.hold; cur.hold = null; $('.lhold').hidden = true; if ('xyz'.includes(h.s.h)) eng.turn(h.id, h.from['r' + h.s.h], h.s.h); say('Tahan sedikit lebih lama.'); } }
  function show(id) { Object.keys(eng.parts()).forEach(p => eng.glow(p, p === id ? 1 : 0)); cur.showing = id; }

  function loop(now) {
    if (!cur) return; const h = cur.hold;
    if (h) { const k = Math.min(1, (now - h.t0) / HOLD); $('.lhold i').style.width = k * 100 + '%'; if ('xyz'.includes(h.s.h) && h.s.h.length === 1) eng.turn(h.id, h.from['r' + h.s.h] + k * 540, h.s.h); if (k >= 1) { cur.hold = null; $('.lhold').hidden = true; if (h.s.h.length === 1) eng.turn(h.id, h.from['r' + h.s.h], h.s.h); run(h.s); } }
    if (!cur) return;
    // Tutorial sentiasa menunjukkan bahagian seterusnya
    if (Lab.coach && !cur.busy) { const t = target(next()); if (t && cur.showing !== t) show(t); }
    const moved = eng.step(now), tg = $('.ltag'), id = cur.showing || cur.over;
    if (id && eng.shown(id) && eng.parts()[id].n) { const q = eng.place(id); if (moved || tg.dataset.id !== id) { tg.dataset.id = id; tg.textContent = eng.parts()[id].n; tg.hidden = !q; if (q) { const W = cv.clientWidth, H = cv.clientHeight; tg.style.transform = `translate(${Math.round(Math.max(60, Math.min(W - 60, q[0])))}px,${Math.round(Math.max(34, Math.min(H - 60, q[1] - 26)))}px) translate(-50%,-100%)`; } } } else if (!tg.hidden) { tg.hidden = true; tg.dataset.id = ''; }
    raf = requestAnimationFrame(loop);
  }

  /* ---- Penuding dan papan kekunci ---- */
  function bindCanvas() {
    const pts = new Map(); let moved = 0, start = null, gap = 0, press = false;   // press: tekanan ini ialah langkah "tahan", jadi melepaskannya bukan satu klik
    const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const near = (x, y) => { // skru dan klip kecil: tekanan yang tersasar sedikit masih dikira
      const id = eng.pick(x, y), s = next(); if (!s || cur.busy || match(s, id)) return id;
      for (const r of [8, 16, 24]) for (let i = 0; i < 8; i++) { const q = eng.pick(x + Math.cos(i * 0.785) * r, y + Math.sin(i * 0.785) * r); if (q && match(s, q)) return q; } return id;
    };
    cv.addEventListener('pointerdown', e => { if (!cur) return; cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, at(e)); if (pts.size > 1) { drop(); start = null; const [a, b] = [...pts.values()]; gap = Math.hypot(a[0] - b[0], a[1] - b[1]); return; } moved = 0; start = near(...at(e)); const s = step(); press = !!(s && s.h && start && match(s, start)); if (press) touch(start); });
    cv.addEventListener('pointermove', e => {
      if (!cur) return; const p = at(e), o = pts.get(e.pointerId);
      if (!o) { const id = eng.pick(...p); if (id !== cur.over) { if (cur.over && cur.over !== cur.showing) eng.glow(cur.over, 0); cur.over = id; if (id && id !== cur.showing) eng.glow(id, 0.55); cv.style.cursor = id ? 'pointer' : 'grab'; } return; }
      pts.set(e.pointerId, p); if (pts.size > 1) { const [a, b] = [...pts.values()], g = Math.hypot(a[0] - b[0], a[1] - b[1]); if (gap) eng.orbit(0, 0, gap / g); gap = g; return; }
      moved += Math.hypot(p[0] - o[0], p[1] - o[1]); if (moved > (e.pointerType === 'mouse' ? 5 : 12)) { if (cur.hold && moved > 40) drop(); if (!cur.hold) { eng.orbit((o[0] - p[0]) * 0.4, (p[1] - o[1]) * 0.3); cv.style.cursor = 'grabbing'; } }
    });
    const up = e => { if (!pts.delete(e.pointerId) || !cur) return; drop(); if (e.type === 'pointerup' && !press && start && moved <= (e.pointerType === 'mouse' ? 5 : 12)) touch(start); start = null; press = false; gap = 0; cv.style.cursor = 'grab'; };
    cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => { if (cur && cur.over) { if (cur.over !== cur.showing) eng.glow(cur.over, 0); cur.over = null; } });
    cv.addEventListener('wheel', e => { e.preventDefault(); if (cur) eng.orbit(0, 0, Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.002)); }, { passive: false });
    cv.addEventListener('keydown', e => { const k = { ArrowLeft: [-12, 0], ArrowRight: [12, 0], ArrowUp: [0, 8], ArrowDown: [0, -8], '+': [0, 0, 0.88], '=': [0, 0, 0.88], '-': [0, 0, 1.14] }[e.key]; if (k && cur) { e.preventDefault(); eng.orbit(...k); } });
    cv.addEventListener('webglcontextlost', () => { broken = true; if (cur) close(); });
    new ResizeObserver(() => eng.touch()).observe(cv);
  }
  document.addEventListener('click', e => {
    if (!cur) return; const b = e.target.closest('[data-lab],[data-part]'); if (!b || !box.contains(b)) return;
    if (b.dataset.part) { show(b.dataset.part); return touch(b.dataset.part, true); }
    const k = b.dataset.lab;
    if (k === 'keluar') close(); else if (k === 'siap') close(true); else if (k === 'tunjuk') { aim(500); const t = target(next()); if (t) { show(t); const c = cur; clearTimeout(tip); tip = setTimeout(() => { if (cur === c && !Lab.coach && c.showing === t) show(null); }, 2600); } }
    else if (k === 'asal') aim(400); else eng.orbit(...{ kiri: [-20, 0], kanan: [20, 0], dekat: [0, 0, 0.82], jauh: [0, 0, 1.2] }[k]);
  });
})();
