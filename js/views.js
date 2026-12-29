/* Semua panel konsol. Setiap fungsi menerima keadaan dan memulangkan HTML, tanpa menyentuh DOM. */
(function (root) {
  'use strict';
  const IT = root.IT, V = IT.V = {};
  const esc = IT.esc = s => String(s === undefined || s === null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const tag = IT.tag = x => `<span class="tag">${esc(x)}</span>`;
  const st = (k, x) => `<span class="st ${k}">${esc(x)}</span>`;
  const ok = (v, a, b) => st(v ? 'ok' : 'bad', v ? a : b);
  const btn = (a, v, label, o = {}) => { const d = IT.ACT[a]; return `<button type="button" class="b ${o.c || ''}" data-a="${a}" data-v="${esc([].concat(v).join('|'))}"${o.off ? ' disabled' : ''}>${esc(label)}${d && o.t !== 0 ? `<small>${d.t} min</small>` : ''}</button>`; };
  const go = (v, label, c = 'lnk') => `<button type="button" class="${c}" data-go="${esc(v)}">${label}</button>`;
  const sel = (a, v, opts, cur, label) => `<select data-a="${a}" data-v="${esc([].concat(v).join('|'))}" aria-label="${esc(label)}">${opts.map(o => { const [k, t] = Array.isArray(o) ? o : [o, o]; return `<option value="${esc(k)}"${String(k) === String(cur) ? ' selected' : ''}>${esc(t)}</option>`; }).join('')}</select>`;
  const form = (a, v, val, label, b) => `<form class="inl" data-a="${a}" data-v="${esc(v)}"><input name="v" value="${esc(val)}" aria-label="${esc(label)}" placeholder="${esc(label)}" autocomplete="off" spellcheck="false"><button class="b">${esc(b)}</button></form>`;
  const bar = (n, max, unit) => { const p = Math.min(100, Math.round(n / max * 100)); return `<span class="bar ${p >= 95 ? 'bad' : p >= 80 ? 'warn' : ''}"><i style="width:${p}%"></i></span><span class="num">${unit ? `${n} / ${max} ${unit}` : p + '%'}</span>`; };
  const dl = rows => `<dl>${rows.filter(Boolean).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${v}</dd></div>`).join('')}</dl>`;
  const box = (h, body, side) => `<section class="box"><header><h3>${esc(h)}</h3>${side || ''}</header>${body}</section>`;
  const acts = (...b) => `<div class="acts">${b.filter(Boolean).join('')}</div>`;
  const table = (head, rows, empty) => rows.length ? `<div class="tw"><table><thead><tr>${head.map(h => `<th scope="col">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="none">${esc(empty || 'Tiada rekod.')}</p>`;
  const tabs = (view, list, cur) => `<div class="tabs" role="tablist">${list.map(([k, t]) => `<button type="button" role="tab" aria-selected="${k === cur}" data-tab="${view}:${k}">${esc(t)}</button>`).join('')}</div>`;
  const head = (t, x) => `<div class="ph"><h2>${esc(t)}</h2>${x ? `<p>${esc(x)}</p>` : ''}</div>`;
  const search = (view, q) => `<input class="find" type="search" data-q="${view}" value="${esc(q || '')}" placeholder="Cari nama, PC atau sambungan" aria-label="Cari">`;
  const logs = L => `<ul class="log">${L.map(l => `<li><b class="${l[0]}">${l[0]}</b> ${esc(l[1])}</li>`).join('')}</ul>`;
  const ld = (list, det) => `<div class="ld${det ? ' has' : ''}"><div class="list">${list}</div><div class="det">${det || '<p class="none">Pilih satu item daripada senarai.</p>'}</div></div>`;
  const row = (view, id, on, a, b, c) => `<button type="button" class="row${on ? ' on' : ''}" data-go="${view}:${esc(id)}"${on ? ' aria-current="true"' : ''}><span>${a}</span><span class="sub">${b}</span>${c ? `<span class="end">${c}</span>` : ''}</button>`;
  const near = (w, u, q) => { const x = w.users[u]; return !q || `${x.name} ${x.pc} ${x.ext} ${x.dept}`.toLowerCase().includes(q.toLowerCase()); };
  const seen = (S, d) => S.seen[d] ? `<p class="seen"><b>Pemeriksaan di lokasi:</b> ${esc(S.seen[d])}</p>` : '';
  const TABS = IT.TABS = {
    semakan: [['hari', 'Hari ini'], ['hubungi', 'Telefon dan e-mel'], ['peti', 'Peti masuk IT'], ['jadual', 'Jadual berkala']],
    peranti: [['pc', 'PC'], ['cetak', 'Pencetak']], rangkaian: [['peta', 'Peta'], ['suis', 'Suis'], ['wifi', 'Wi-Fi'], ['ip', 'IP dan DNS'], ['internet', 'Internet'], ['tembok', 'Tembok api'], ['vpn', 'VPN']],
    pelayan: [['srv', 'Pelayan'], ['bilik', 'Bilik pelayan']], storan: [['fail', 'Fail dikongsi'], ['awan', 'Awan'], ['sandaran', 'Sandaran']],
    telefon: [['sambungan', 'Sambungan'], ['luar', 'Talian luar'], ['menu', 'Menu suara'], ['kumpulan', 'Kumpulan dering'], ['rekod', 'Rekod panggilan']],
    emel: [['peti', 'Peti mel'], ['kuarantin', 'Kuarantin'], ['aliran', 'Aliran']], bangunan: [['kad', 'Kad akses'], ['alat', 'Pintu dan CCTV']], keselamatan: [['amaran', 'Amaran'], ['audit', 'Audit']], manual: [['main', 'Cara main'], ['fizikal', 'Kerja fizikal 3D'], ['it', 'Rujukan IT']]
  };

  /* ---------- Semakan berkala ---------- */
  const ub = (u, label, o = {}) => `<button type="button" class="b ${o.c || ''}" data-u="${esc(u)}"${o.off ? ' disabled' : ''}>${esc(label)}${o.s ? `<small>${esc(o.s)}</small>` : ''}</button>`;
  const VIA = { ronda: 'Ronda', telefon: 'Telefon', emel: 'E-mel' };
  const tape = S => { const [n, m] = IT.Rutin.progress(S); return `<span class="tape" role="img" aria-label="${n} daripada ${m} semakan siap">${Array.from({ length: m }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`; };
  IT.questStrip = S => { if (!IT.Rutin || !(S.quest || []).length) return ''; const [n, m] = IT.Rutin.progress(S), un = S.mails.filter(x => x.reply && !x.read).length; return `<div class="qs"><b>Semakan hari ini</b>${tape(S)}<span class="num">${n} daripada ${m} siap${un ? `, ${un} balasan baharu` : ''}</span>${go('semakan:hari:', 'Buka semakan', 'b')}</div>`; };
  function callBox(S) {
    const c = S.call; if (!c) return ''; const u = S.w.users[c.u], old = (S.quest || []).some(q => q.c.old === c.u), n = c.asked.filter(k => k !== 'sulit' && k !== 'lama').length;
    const line = c.log.map(l => `<p class="${l.me ? 'me' : 'usr'}">${esc(l.x)}</p>`).join('');
    return `<section class="box callbox"><header><h3>${c.state === 'cakap' ? 'Dalam panggilan' : c.state === 'dail' ? 'Mendail' : 'Panggilan tidak bersambung'}: ${esc(u.name)}</h3>${tag(u.ext)}</header>`
      + (c.state === 'dail' ? '<p class="none">Berdering. Panggilan bersambung sebaik satu minit permainan berlalu.</p>' : c.state === 'gagal' ? `<p>${esc(c.end)}</p>` : `<p class="none">${n} daripada 4 perkara kerja sudah ditanya.</p><div class="asks fixed">${(old ? [['lama', 'Masalah hari itu betul-betul dah selesai?']] : []).concat(IT.TOPICS).map(t => `<button type="button" class="ask" data-u="cakap:${t[0]}"${c.asked.includes(t[0]) ? ' disabled' : ''}>${esc(t[1])}</button>`).join('')}</div><div class="chat">${line}</div>`)
      + acts(c.state === 'cakap' && ub('awal:' + c.u, 'Buka tiket daripada panggilan ini', { off: !!c.tk }), c.state === 'gagal' && ub('emelu:' + c.u, 'Hantar e-mel'), ub('letak', c.state === 'cakap' ? 'Tamatkan panggilan' : 'Tutup', { c: c.state === 'cakap' ? 'main' : '' })) + '</section>';
  }
  const person = (S, u, ok) => { const x = S.w.users[u], wait = S.mails.some(m => m.u === u && m.day === S.day && !m.reply), got = S.mails.find(m => m.u === u && m.day === S.day && m.reply && !m.read);
    return `<li>${ok ? st('ok', 'siap') : wait ? st('warn', 'menunggu balasan') : st('off', 'belum')}<span><b>${esc(x.name)}</b> ${esc(x.title)}, ${IT.FLOORS[x.floor]}</span>${ok ? '' : acts(ub('seru:' + u, 'Telefon', { off: !!S.call }), got ? ub('baca:' + got.id, 'Baca balasan', { c: 'main' }) : ub('emelu:' + u, 'E-mel', { off: wait, s: '14 hingga 30 min' }))}</li>`; };
  function questBox(S, q) {
    const c = IT.CHK[q.k], w = S.w, fin = q.state === 'siap', msg = q.msg && !fin ? `<p class="warnbox">${esc(q.msg)}</p>` : ''; let b = '';
    if (fin) b = `<p>${esc(q.note || (c.via === 'telefon' ? `${q.c.us.length} orang dihubungi.` : 'Siap.'))} <span class="num">+${q.xp} mata, ${IT.clock(q.at)}</span></p>`;
    else if (c.via === 'ronda') { const r = c.read(w); b = `<p><b>${esc(r.q)}</b></p>` + acts(go(c.go[0], esc(c.go[1]), 'b')) + `<div class="acts opts" role="group" aria-label="Catat bacaan">${r.opts.map((o, i) => ub(`catat:${q.id}:${i}`, o)).join('')}</div>`; }
    else if (c.via === 'telefon') b = `<ul class="people">${q.c.us.map(u => person(S, u, q.c.ok.includes(u))).join('')}</ul>`;
    else if (q.state === 'baru') b = `<p>Kepada: <code>${esc(c.to(w))}</code></p><details class="drafts"><summary>Pilih draf e-mel</summary>${q.c.o.filter(i => !q.off.includes(i)).map(i => { const d = c.drafts[i]; return `<div class="draft"><b>${esc(d[0])}</b><p>${esc(typeof d[1] === 'function' ? d[1](q.c) : d[1])}</p>${ub(`draf:${q.id}:${i}`, 'Hantar draf ini')}</div>`; }).join('')}</details>`;
    else { const m = S.mails.find(x => x.quest === q.id); b = `<p>Kepada: <code>${esc(c.to(w))}</code></p>`;
      if (q.state === 'menunggu') b += m && m.reply ? acts(ub('baca:' + m.id, 'Baca balasan', { c: 'main' })) : '<p class="none">E-mel dihantar. Menunggu balasan.</p>';
      else b += `<div class="chat"><p class="usr"><small>${esc(w.users[q.from] ? w.users[q.from].name : q.from)}</small>${esc(q.reply)}</p></div>` + (c.pick ? `<p><b>${esc(c.pick.q)}</b></p><div class="acts opts">${c.pick.opts.map((o, i) => ub(`slot:${q.id}:${i}`, o, { off: q.off.includes('p' + i) })).join('')}</div>` : `<p><b>Tindakan:</b> ${esc(c.next(w, q.c))}</p>` + acts(go(c.go(w, q.c)[0], esc(c.go(w, q.c)[1]), 'b main'))); }
    return `<section class="box quest${fin ? ' fin' : ''}"><header><h3><i class="tick" aria-hidden="true"></i>${esc(c.t)}</h3><span class="kind">${VIA[c.via]}, ${esc(c.rhythm[0].toLowerCase() + c.rhythm.slice(1))}</span></header>${fin ? '' : `<p class="why">${esc(c.why)}</p>`}${msg}${b}</section>`;
  }
  V.semakan = (S, s) => {
    const w = S.w, t = s.tab || 'hari', un = S.mails.filter(m => m.reply && !m.read).length, h = head('Semakan', 'Cari masalah sebelum pengguna sempat melapor') + tabs('semakan', TABS.semakan.map(([k, x]) => [k, k === 'peti' && un ? `${x} (${un})` : x]), t) + callBox(S);
    if (t === 'hari') {
      if (!S.quest.length) return h + `<p class="none">${S.tut ? 'Semakan harian bermula selepas tutorial.' : 'Tiada semakan hari ini. Senarai baharu bermula esok pagi.'}</p>`;
      const [n, m] = IT.Rutin.progress(S);
      return h + `<div class="qhead">${tape(S)}<p><b>${n} daripada ${m} siap.</b> ${n === m ? `Rutin hari ini lengkap, ${S.streak} hari berturut-turut.` : `Siapkan semua sebelum syif tamat untuk bonus mata dan kepuasan.${S.streak ? ` Rekod sekarang ${S.streak} hari berturut-turut.` : ''}`}</p></div>` + S.quest.map(q => questBox(S, q)).join('');
    }
    if (t === 'hubungi') {
      const list = search('semakan', s.q) + Object.values(w.users).filter(u => u.active && near(w, u.id, s.q)).map(u => row('semakan:hubungi', u.id, s.sel === u.id, esc(u.name), `${esc(u.dept)}, ${u.ext}`, S.quest.some(q => (q.c.us || []).includes(u.id) && !q.c.ok.includes(u.id)) ? st('warn', 'dalam senarai') : '')).join(''), u = w.users[s.sel];
      return h + ld(list, u && `<div class="dh">${tag(u.ext)}<div><h3>${esc(u.name)}</h3><p>${esc(u.title)}, ${IT.FLOORS[u.floor]}</p></div></div>` + box('Hubungi', '<p>Telefon lebih cepat, tetapi awak perlu bertanya satu demi satu. E-mel dibalas kemudian dan menyebut semuanya sekali.</p>' + acts(ub('seru:' + u.id, 'Telefon', { c: 'main', off: !!S.call }), ub('emelu:' + u.id, 'Hantar e-mel semakan', { off: S.mails.some(m => m.u === u.id && m.day === S.day && !m.reply) }))));
    }
    if (t === 'peti') return h + (S.mails.length ? S.mails.slice().reverse().map(m => box(m.subj, `<p class="why">Kepada <code>${esc(m.to)}</code>, Hari ${m.day} ${IT.clock(m.t)}</p><p>${esc(m.body)}</p>` + (!m.reply ? '<p class="none">Belum dibalas.</p>' : !m.read ? acts(ub('baca:' + m.id, 'Baca balasan', { c: 'main' })) : `<div class="chat"><p class="usr"><small>${esc(m.reply[0])}</small>${esc(m.reply[1])}</p></div>` + (m.tk ? `<p class="none">Tiket #${m.tk} dibuka.</p>` : m.hot ? acts(ub('awal:' + m.u, 'Buka tiket daripada e-mel ini')) : '')), !m.reply ? st('off', 'menunggu') : m.read ? st('ok', 'dibaca') : st('warn', 'balasan baharu'))).join('') : '<p class="none">Belum ada e-mel dihantar. Pilih seseorang dalam tab Telefon dan e-mel, atau mulakan dari senarai Hari ini.</p>');
    const when = c => { const n = IT.Rutin.nextDue(c, S.day); return n === 0 ? st('ok', 'hari ini') : n === 1 ? 'esok' : `${n} hari lagi, ${IT.DAYNAME[(S.day + n - 1) % 5 + 1]}`; };
    return h + box('Jadual semakan', table(['Semakan', 'Cara', 'Kekerapan', 'Seterusnya'], Object.values(IT.CHK).map(c => [esc(c.t), VIA[c.via], esc(c.rhythm), when(c)]))) + '<p class="none">Hari dikira mengikut hari bekerja, Isnin hingga Jumaat.</p>';
  };

  /* ---------- Peranti ---------- */
  V.peranti = (S, s) => {
    const w = S.w, t = s.tab || 'pc', top = head('Peranti', 'PC dan pencetak di semua aras') + tabs('peranti', TABS.peranti, t);
    if (t === 'cetak') return top + `<div class="grid">${Object.values(w.prn).map(p => box(p.id, dl([
      ['Lokasi', IT.FLOORS[p.floor]], ['Sambungan', ok(IT.wired(w, p.id), 'dalam talian', 'luar talian')], ['Toner', bar(p.toner, 100)], ['Giliran', `${p.q} kerja${p.stuck ? ' ' + st('bad', 'tersangkut') : ''}`], ['Status', p.jam ? st('bad', 'kertas tersangkut') : p.worn ? st('warn', 'suapan kertas tidak sekata') : p.toner <= 0 ? st('bad', 'toner habis') : st('ok', 'sedia')]
    ]) + seen(S, p.id) + acts(btn('look', p.id, 'Pergi periksa'), btn('prn.clear', p.id, 'Kosongkan giliran'), btn('prn.jam', p.id, 'Buang kertas tersangkut'), btn('prn.toner', p.id, 'Tukar toner'), btn('prn.roller', p.id, 'Tukar penggelek')))).join('')}</div>`;
    const list = search('peranti', s.q) + Object.values(w.pcs).filter(p => near(w, p.user, s.q)).map(p => row('peranti', p.id, s.sel === p.id, tag(p.id), esc(w.users[p.user].name), IT.reach(w, p.id) ? '' : st('bad', 'tak dicapai'))).join('');
    return top + ld(list, w.pcs[s.sel] && pcView(S, w.pcs[s.sel]));
  };
  function pcView(S, p) {
    const w = S.w, u = w.users[p.user], n = IT.pcNet(w, p.id), r = IT.reach(w, p.id), x = IT.portOf(w, p.id);
    let h = `<div class="dh">${tag(p.id)}<div><h3>${esc(u.name)}</h3><p>${esc(u.title)}, ${IT.FLOORS[p.floor]}</p></div></div>`;
    h += box('Rangkaian', dl([['Dari jauh', ok(r, 'boleh dikawal', 'tidak boleh dicapai')], ['Sambungan kabel', ok(n.link, 'ada', 'tiada')], ['Alamat IP', `<code>${n.ip || 'tiada'}</code>`], ['Internet', ok(n.inet, 'ada', 'tiada')], ['Port suis', go(`rangkaian:suis:${x.s.id}|${x.p.n}`, `${x.s.id} port ${x.p.n}`)], p.iso && ['Pengasingan', st('warn', 'diasingkan')]])
      + acts(btn('pc.dhcp', p.id, 'Guna IP automatik'), p.iso ? btn('pc.join', p.id, 'Sambung semula') : btn('pc.iso', p.id, 'Asingkan PC')));
    if (r) {
      h += box('Prestasi', dl([['CPU', bar(p.cpu, 100)], ['Suhu CPU', p.hot ? st('bad', '97°C') : `<span class="num">${44 + p.cpu % 9}°C</span>`], ['Memori', bar(p.mem, 100) + `<span class="num">${p.ram} GB dipasang</span>`], ['Cakera C:', bar(p.disk[0], p.disk[1], 'GB')], ['Jam PC', `<span class="num">${IT.clock(S.t - p.skew)}</span>`]])
        + table(['Proses', 'CPU', 'Rangkaian', ''], [['SistemPejabat.exe', 3, 1], ['Antivirus.exe', 2, 0]].map(q => [esc(q[0]), q[1] + '%', q[2] + ' Mbps', '']).concat(p.procs.map(q => [`<code>${esc(q.n)}</code>`, q.cpu + '%', (q.net || 0) + ' Mbps', btn('pc.kill', [p.id, q.n], 'Tamatkan')])))
        + acts(btn('pc.restart', p.id, 'Mulakan semula'), btn('pc.clean', p.id, 'Bersihkan fail sementara'), btn('pc.time', p.id, 'Segerakkan jam')));
      h += box('Aplikasi', table(['Aplikasi', 'Dipasang', 'Standard', ''], Object.entries(p.apps).map(([a, v]) => [esc(a), `<span class="num">${v}</span>`, `<span class="num">${IT.APPS[a]}</span>`, btn('pc.app', [p.id, a], 'Kemas kini')])) + acts(btn('pc.drv', p.id, 'Pasang semula pemacu pencetak')));
      h += box('Log PC', logs(IT.pcLog(w, p.id)));
    } else h += box('Kawalan jauh', `<p class="none">${esc(p.id)} tidak menjawab. Periksa port suis atau pergi ke ${IT.FLOORS[p.floor]}. Tindakan perisian akan dibuat di lokasi.</p>` + acts(btn('pc.restart', p.id, 'Mulakan semula')));
    h += box('Di lokasi', seen(S, p.id) + acts(btn('look', p.id, 'Pergi periksa'), btn('pc.cable', p.id, 'Tukar kabel LAN'), btn('pc.ram', p.id, 'Tukar RAM'), btn('pc.psu', p.id, 'Tukar bekalan kuasa'), btn('pc.plug', p.id, 'Kemaskan kabel kuasa'), btn('pc.video', p.id, 'Kemaskan kabel video'), btn('pc.fan', p.id, 'Bersihkan kipas'), btn('pc.cmos', p.id, 'Tukar bateri CMOS'), btn('pc.ssd', p.id, 'Klon dan tukar SSD'), btn('pc.jack', p.id, 'Ganti soket dinding')) + acts(...Object.keys({ Tetikus: 1, 'Papan kekunci': 1, Monitor: 1, 'Set kepala': 1 }).map(k => btn('kit.' + k, p.id, 'Ganti ' + k.toLowerCase()))));
    return h + box('Keselamatan', dl([['Antivirus', st('ok', 'aktif')]]) + acts(btn('pc.scan', p.id, 'Imbas malware'), btn('pc.image', p.id, 'Pasang semula sistem', { c: 'risk' })));
  }

  /* ---------- Akaun ---------- */
  V.akaun = (S, s) => {
    const w = S.w, wait = w.hires.filter(h => !w.users[h[0]]);
    const flag = u => !u.active ? st('off', 'lumpuh') : u.locked ? st('bad', 'dikunci') : '';
    const list = search('akaun', s.q) + wait.map(h => `<div class="hire"><b>Kakitangan baharu</b><span>${esc(h[1])}, ${esc(h[3])}</span>${btn('acc.new', h[0], 'Cipta akaun')}</div>`).join('') + Object.values(w.users).filter(u => near(w, u.id, s.q)).map(u => row('akaun', u.id, s.sel === u.id, esc(u.name), esc(u.dept), flag(u))).join('');
    const u = w.users[s.sel]; let d = '';
    if (u) {
      d = `<div class="dh"><div><h3>${esc(u.name)}</h3><p>${esc(u.title)}, ${esc(u.dept)}, ${IT.FLOORS[u.floor]}</p></div></div>`
        + box('Akaun', dl([['ID', `<code>${u.id}</code>`], ['Status', ok(u.active, 'aktif', 'dilumpuhkan')], ['Kunci', u.locked ? st('bad', 'dikunci, 5 cubaan salah') : st('ok', 'tidak dikunci')], ['Kata laluan', ok(!u.pwOld, 'sah', 'tamat tempoh')], ['Dua langkah', ok(u.mfa, 'didaftarkan', 'peranti tidak sah')], ['Log masuk akhir', esc(u.login)], ['Pengurus', esc(w.users[IT.MANAGER[u.dept]].name)]])
          + acts(btn('acc.unlock', u.id, 'Buka kunci'), btn('acc.reset', u.id, 'Tetapkan semula kata laluan'), btn('acc.mfa', u.id, 'Tetapkan semula dua langkah'), btn('acc.kill', u.id, 'Tamatkan semua sesi'), u.active ? btn('acc.off', u.id, 'Lumpuhkan akaun', { c: 'risk' }) : btn('acc.on', u.id, 'Aktifkan akaun')))
        + box('Kumpulan', `<div class="chips">${IT.GROUPS.map(g => u.groups.includes(g) ? `<span class="chip on">${g}${btn('grp.del', [u.id, g], 'Buang', { t: 0 })}</span>` : `<span class="chip">${g}${btn('grp.add', [u.id, g], 'Tambah', { t: 0 })}</span>`).join('')}</div>`)
        + box('Lesen dan peralatan', dl([['Pejabat Suite', ok(u.lic, 'berlesen', 'tiada lesen')], ['Lesen bebas', `<span class="num">${w.licFree}</span>`], ['PC', u.pc ? go('peranti:' + u.pc, tag(u.pc), 'tl') : 'belum ada'], ['Sambungan', go('telefon:' + u.ext, tag('TEL-' + u.ext), 'tl')]])
          + acts(u.lic ? btn('lic.take', u.id, 'Ambil semula lesen') : btn('lic.give', u.id, 'Beri lesen'), btn('lic.buy', [], 'Beli lesen, RM 540'), !u.pc && btn('pc.deploy', u.id, 'Sediakan laptop')));
    }
    return head('Akaun', 'Direktori kakitangan Wau Biru Logistik') + ld(list, d);
  };

  /* ---------- Rangkaian ---------- */
  V.rangkaian = (S, s) => {
    const w = S.w, t = s.tab || 'peta', N = w.net; let h = head('Rangkaian', 'Dari penyedia internet hingga ke port di dinding') + tabs('rangkaian', TABS.rangkaian, t);
    if (t === 'peta') return h + map(w);
    if (t === 'suis') {
      const [id, n] = (s.sel || 'SW-G|1').split('|'), sw = w.sw[id] || w.sw['SW-G'];
      h += `<div class="seg">${Object.values(w.sw).map(x => go(`rangkaian:suis:${x.id}|1`, `${tag(x.id)} ${IT.FLOORS[x.floor]}`, x === sw ? 'on' : '')).join('')}</div>`;
      if (!IT.swUp(sw)) return h + box(sw.id, `<p class="none">${sw.id} tidak menjawab. Semua peranti pada suis ini terputus, termasuk telefon dan Wi-Fi.</p>` + seen(S, sw.id) + acts(btn('look', sw.id, 'Pergi periksa suis'), btn('sw.restart', sw.id, 'Pergi mulakan semula suis'), btn('sw.sfp', sw.id, 'Tukar modul SFP uplink')));
      const p = sw.ports[(+n || 1) - 1], order = sw.ports.filter(x => x.n % 2).concat(sw.ports.filter(x => !(x.n % 2)));
      h += `<div class="face" role="group" aria-label="Panel ${sw.id}">${order.map(x => `<button type="button" class="port v${x.vlan}${x.dev ? '' : ' nil'}${x === p ? ' on' : ''}" data-go="rangkaian:suis:${sw.id}|${x.n}" aria-label="Port ${x.n}, ${esc(x.dev || 'kosong')}, ${x.on ? 'hidup' : 'mati'}"><i class="${x.on && x.dev ? x.err ? 'err' : 'lit' : ''}"></i><b>${x.n}</b></button>`).join('')}</div>
        <p class="key">${Object.entries(IT.VLAN).filter(v => v[0] !== '40').map(([k, v]) => `<span class="port v${k}"></span>VLAN ${k} ${v}`).join(' ')}</p>`;
      h += box(`Port ${p.n}`, dl([['Peranti', p.dev ? tag(p.dev) : 'kosong'], ['Status', ok(p.on, 'hidup', 'mati')], ['VLAN', p.vlan === 'trunk' ? 'semua (uplink)' : sel('port.vlan', [sw.id, p.n], Object.entries(IT.VLAN).map(([k, v]) => [k, `${k} ${v}`]), p.vlan, 'VLAN port ' + p.n)], ['Kuasa PoE', p.poe ? st('ok', 'dibekalkan') : st('off', 'mati')], ['Ralat', p.err ? st('bad', p.err.toLocaleString('en') + ' dalam 5 minit') : '0']])
        + (p.vlan === 'trunk' ? '' : acts(btn('port.on', [sw.id, p.n], p.on ? 'Matikan port' : 'Hidupkan port'), btn('port.poe', [sw.id, p.n], p.poe ? 'Matikan PoE' : 'Hidupkan PoE'))));
      h += box('Semua port', table(['Port', 'Peranti', 'Status', 'VLAN', 'PoE', 'Ralat'], sw.ports.filter(x => x.dev).map(x => [go(`rangkaian:suis:${sw.id}|${x.n}`, x.n), esc(x.dev), x.on ? 'hidup' : st('bad', 'mati'), x.vlan, x.poe ? 'ya' : 'tidak', x.err ? st('bad', x.err) : 0])), btn('sw.restart', sw.id, 'Mulakan semula suis', { c: 'risk' }));
      return h;
    }
    if (t === 'wifi') return h + `<div class="grid">${Object.values(w.aps).map(a => { const up = IT.apUp(w, a.id), x = IT.portOf(w, a.id); return box(a.id, dl([['Lokasi', IT.FLOORS[a.floor]], ['Status', ok(up, 'dalam talian', 'tidak menjawab')], ['Port suis', go(`rangkaian:suis:${x.s.id}|${x.p.n}`, `${x.s.id} port ${x.p.n}`)], ['Saluran', sel('ap.ch', a.id, [1, 6, 11], a.ch, 'Saluran ' + a.id)], ['Pejabat sebelah', a.noise ? `saluran ${a.noise}, isyarat kuat` : 'tiada'], ['Peranti', up ? a.clients : 0]]) + seen(S, a.id) + acts(btn('ap.restart', a.id, 'Mulakan semula'), btn('look', a.id, 'Pergi periksa'), btn('ap.new', a.id, 'Ganti pusat akses'))); }).join('')}</div>`;
    if (t === 'ip') return h + box('DHCP, skop Data 10.10.10.0', dl([['Alamat digunakan', bar(N.dhcp.used, N.dhcp.size, 'alamat')], ['Tempoh sewaan', N.dhcp.lease + ' jam'], ['Perkhidmatan', ok(IT.svc(w, 'DC01', 'DHCP'), 'berjalan', 'berhenti')]]) + acts(btn('dhcp.size', [], 'Besarkan skop'), btn('dhcp.lease', [], 'Pendekkan sewaan')))
      + box('Rekod DNS', `<div class="dns">${Object.entries(w.dns).map(([k, r]) => `<div><b>${k}</b><span>${r.type}, ${r.in ? 'dalaman' : 'awam'}</span>${form('dns.set', k, r.val, 'Nilai rekod ' + k, 'Simpan')}</div>`).join('')}</div>`, ok(IT.svc(w, 'DC01', 'DNS'), 'DNS berjalan', 'DNS berhenti'));
    if (t === 'internet') {
      const use = Object.values(w.pcs).filter(p => IT.pcNet(w, p.id).inet).map((p, i) => [p, N.limit.includes(p.id) ? Math.min(10, p.id === N.hog ? 10 : 2) : p.id === N.hog ? 462 : 1 + (i * 7) % 9]).sort((a, b) => b[1] - a[1]).slice(0, 5);
      return h + `<div class="grid">${Object.values(N.isp).map(i => box(i.name, dl([['Kegunaan', N.wan === i.id ? st('ok', 'talian aktif') : st('off', 'menunggu')], ['Isyarat penyedia', ok(i.up, 'ada', 'tiada')], ['Modem', ok(!i.hang, 'menjawab', 'tidak menjawab')], ['Kelajuan', i.mbps + ' Mbps'], ['Kelewatan', i.up && !i.hang ? (N.wan === i.id && IT.slow(w) ? 480 : i.ms) + ' ms' : 'tiada'], i.rep && ['Aduan', `dibuat, anggaran pulih ${IT.clock(i.back)}`]]) + acts(N.wan !== i.id && btn('isp.use', i.id, 'Guna talian ini'), btn('isp.modem', i.id, 'Mulakan semula modem'), btn('isp.report', i.id, 'Lapor kepada penyedia')))).join('')}</div>`
        + box('Pengguna jalur lebar tertinggi', table(['PC', 'Pengguna', 'Guna', ''], use.map(([p, m]) => [go('peranti:' + p.id, tag(p.id), 'tl'), esc(w.users[p.user].name), `<span class="num">${m} Mbps</span>`, N.limit.includes(p.id) ? st('warn', 'dihadkan') : btn('fw.limit', p.id, 'Hadkan')]), 'Tiada trafik internet.'));
    }
    if (t === 'tembok') return h + box('Disekat hari ini', table(['Destinasi', 'Dari', 'Sebab', 'Kali', ''], N.denied.map(d => [`<code>${esc(d.dest)}</code>`, esc(d.from), esc(d.why), d.n, btn('fw.allow', d.id, 'Benarkan')]), 'Tiada sekatan yang perlu disemak.'))
      + box('Dibenarkan', `<ul class="plain">${N.allow.map(a => `<li>${esc(a)}</li>`).join('')}</ul>` + (N.any ? `<p>${st('bad', 'Semua trafik dibenarkan')}</p>` : '') + acts(btn('fw.any', [], N.any ? 'Tapis semula trafik' : 'Benarkan semua trafik', { c: 'risk' })))
      + box('Keutamaan trafik', dl([['Suara (QoS)', ok(N.qos, 'didahulukan', 'tidak didahulukan')]]) + acts(btn('fw.qos', [], N.qos ? 'Matikan keutamaan suara' : 'Hidupkan keutamaan suara')))
      + box('Domain disekat', N.block.length ? `<ul class="plain">${N.block.map(b => `<li><code>${esc(b)}</code></li>`).join('')}</ul>` : '<p class="none">Belum ada domain disekat.</p>');
    return h + box('Pintu masuk VPN', dl([['Perkhidmatan', ok(N.vpnOn, 'berjalan', 'berhenti')], ['Sijil', N.vpnCert > 0 ? st('ok', `sah ${N.vpnCert} hari`) : st('bad', 'tamat tempoh')], ['Kumpulan dibenarkan', 'G-VPN'], ['Ahli', Object.values(w.users).filter(u => u.active && u.groups.includes('G-VPN')).map(u => go('akaun:' + u.id, esc(u.name))).join(', ')]]) + acts(btn('vpn.restart', [], 'Mulakan semula'), btn('vpn.cert', [], 'Perbaharui sijil')));
  };
  function map(w) {
    const i = w.net.isp, node = (x, y, wd, t, sub, k, g) => `<g class="nd ${k}" ${g ? `data-go="${g}" role="button" tabindex="0" aria-label="${esc(t)}, ${esc(sub)}"` : ''}><rect x="${x}" y="${y}" width="${wd}" height="52" rx="3"/><text x="${x + 12}" y="${y + 22}">${esc(t)}</text><text class="s" x="${x + 12}" y="${y + 40}">${esc(sub)}</text></g>`;
    const line = (a, b, c, d, k) => `<path class="ln ${k}" d="M${a} ${b}V${(b + d) / 2}H${c}V${d}"/>`;
    const isp = (k, x) => { const l = i[k], good = l.up && !l.hang; return line(x + 95, 72, 400, 130, w.net.wan === k ? (good ? 'on' : 'bad') : 'idle') + node(x, 20, 190, l.name, w.net.wan === k ? (good ? 'aktif' : 'terputus') : 'menunggu', good ? '' : 'bad', 'rangkaian:internet:'); };
    const sws = Object.values(w.sw).map((s, n) => { const x = 20 + n * 156, good = IT.swUp(s) && !IT.stormOn(s); return line(400, 270, x + 72, 318, good ? 'on' : 'bad') + node(x, 318, 144, s.id, !IT.swUp(s) ? 'tidak menjawab' : good ? IT.FLOORS[s.floor] : 'trafik luar biasa', good ? '' : 'bad', `rangkaian:suis:${s.id}|1`); }).join('');
    const down = Object.values(w.srv).filter(s => !IT.srvUp(w, s.id)).length;
    return `<div class="map"><svg viewBox="0 0 800 390" role="group" aria-label="Peta rangkaian">${isp('A', 150)}${isp('B', 460)}${line(400, 182, 400, 218, 'on')}${node(305, 130, 190, 'Tembok api', w.net.any ? 'semua dibenarkan' : 'menapis', w.net.any ? 'bad' : '', 'rangkaian:tembok:')}${node(305, 218, 190, 'SW-TERAS', 'bilik pelayan', '')}${sws}${line(400, 270, 716, 318, down ? 'bad' : 'on')}${node(644, 318, 140, 'Pelayan', down ? `${down} tidak menjawab` : '8 menjawab', down ? 'bad' : '', 'pelayan:srv:')}</svg></div><p class="none">Tekan mana-mana kotak untuk membuka peranti itu.</p>`;
  }

  /* ---------- Pelayan ---------- */
  V.pelayan = (S, s) => {
    const w = S.w, t = s.tab || 'srv', h = head('Pelayan', 'Lapan pelayan di bilik pelayan Aras G') + tabs('pelayan', TABS.pelayan, t), r = w.room;
    if (t === 'bilik') return h + box('Persekitaran', dl([['Suhu', r.temp > 27 ? st('bad', r.temp + '°C') : st('ok', r.temp + '°C')], ['Unit A', ok(r.acA, r.ac === 'A' ? 'berjalan' : 'sedia', 'rosak')], ['Unit B', ok(r.acB, r.ac === 'B' ? 'berjalan' : 'sedia', 'rosak')], ['Pengesan air', ok(!r.leak, 'kering', 'air dikesan')]]) + seen(S, 'BILIK') + acts(btn('look', 'BILIK', 'Pergi periksa bilik'), btn('room.ac', [], 'Tukar ke unit ' + (r.ac === 'A' ? 'B' : 'A')), btn('room.call', [], 'Panggil kontraktor, RM 350'), btn('room.drain', [], 'Kosongkan dulang air')))
      + box('UPS', dl([['Kapasiti bateri', bar(r.ups, 100)], ['Ujian kendiri', ok(!r.upsOld, 'lulus', 'gagal')], ['Bateri dalam stor', w.stock['Bateri UPS']]]) + acts(btn('room.ups', [], 'Tukar bateri UPS'), btn('buy', 'Bateri UPS', 'Tempah bateri, RM ' + IT.PRICE['Bateri UPS'])));
    const list = Object.values(w.srv).map(x => row('pelayan', x.id, s.sel === x.id, tag(x.id), esc(x.role), IT.srvUp(w, x.id) ? `<span class="num">CPU ${x.cpu}%</span>` : st('bad', x.on ? 'tak dicapai' : 'mati'))).join(''), x = w.srv[s.sel]; let d = '';
    if (x) {
      d = `<div class="dh">${tag(x.id)}<div><h3>${esc(x.role)}</h3><p><code>${x.ip}</code></p></div></div>`;
      const site = box('Di bilik pelayan', dl([['Cakera RAID', x.diskBad ? st('bad', `bay ${x.diskBad} gagal`) : st('ok', '4 sihat')], ['Bekalan kuasa', x.psuBad ? st('warn', '1 daripada 2') : st('ok', '2 daripada 2')]]) + seen(S, x.id) + acts(btn('look', x.id, 'Pergi periksa pelayan'), btn('srv.cable', x.id, 'Kemaskan kabel rangkaian'), btn('srv.psu', x.id, 'Tukar bekalan kuasa 2')) + acts(...[1, 2, 3, 4].map(b => btn('srv.hdd', [x.id, b], 'Tukar cakera bay ' + b))));
      d += (IT.srvUp(w, x.id) ? box('Perkhidmatan', table(['Nama', 'Status', ''], Object.entries(x.svc).map(([n, v]) => [esc(n), ok(v, 'berjalan', 'berhenti'), btn('srv.svc', [x.id, n], v ? 'Mulakan semula' : 'Mulakan')])))
        + box('Sumber', dl([['CPU', bar(x.cpu, 100)], ['Memori', bar(x.mem, 100)], ['Cakera data', bar(x.disk[0], x.disk[1], 'GB')], ['Log lama', x.junk + ' GB boleh dibuang']]) + (x.procs.length ? table(['Proses', 'CPU', ''], x.procs.map(p => [`<code>${esc(p.n)}</code>`, p.cpu + '%', btn('srv.kill', [x.id, p.n], 'Tamatkan')])) : '') + acts(btn('srv.clean', x.id, 'Kosongkan log lama'), btn('srv.disk', x.id, 'Tambah cakera, RM 900')))
        + box('Log pelayan', logs(IT.srvLog(w, x.id)))
        + (x.id === 'WEB01' ? box('Sijil SSL', dl([['www.' + IT.DOMAIN, x.cert > 0 ? st('ok', `sah ${x.cert} hari`) : st('bad', 'tamat tempoh')]]) + acts(btn('srv.cert', [], 'Perbaharui sijil'))) : '')
        + box('Penyelenggaraan', dl([['Kemas kini', x.patch === 'terkini' ? st('ok', 'terkini') : x.plan ? st('warn', 'dijadualkan 23:00') : st('bad', 'kritikal belum dipasang')], ['Snapshot', x.snap ? st('ok', 'ada') : st('off', 'tiada')]]) + acts(btn('srv.snap', x.id, 'Ambil snapshot'), x.patch !== 'terkini' && !x.plan && btn('srv.plan', x.id, 'Kemas kini malam ini'), x.patch !== 'terkini' && btn('srv.patch', x.id, 'Kemas kini sekarang', { c: 'risk' }), btn('srv.boot', x.id, 'Mulakan semula pelayan', { c: 'risk' })))
        : box('Status', '<p class="none">Pelayan tidak menjawab.</p>' + acts(btn('srv.boot', x.id, x.on ? 'Mulakan semula melalui konsol kuasa' : 'Hidupkan melalui konsol kuasa')))) + site;
    }
    return h + ld(list, d);
  };

  /* ---------- Storan ---------- */
  V.storan = (S, s) => {
    const w = S.w, t = s.tab || 'fail', h = head('Storan', 'Folder dikongsi di FS01, storan awan syarikat dan sandaran') + tabs('storan', TABS.storan, t);
    if (t === 'fail') return h + `<div class="grid">${Object.values(w.shares).map(x => box(x.id, dl([['Jenis', x.sens ? st('warn', 'sulit') : 'biasa'], ['Pemilik', esc(w.users[x.owner].name)], ['Boleh dibuka oleh', x.groups.length > 3 ? 'semua jabatan' : x.groups.join(', ')], ['Isi', x.bad ? st('bad', x.bad) : st('ok', 'baik')]]) + acts(btn('share.restore', x.id, 'Pulihkan daripada sandaran')))).join('')}</div><p class="none">Untuk memberi akses, tambah pengguna ke kumpulan yang betul dalam Akaun.</p>`;
    if (t === 'awan') { const c = w.cloud; return h + box('Kuota dan penyegerakan', dl([['Ruang', bar(c.used, c.size, 'GB')], ['Versi lama', c.ver + ' GB'], ['Token penyegerakan', ok(c.token, 'sah', 'tamat tempoh')]]) + acts(btn('cloud.purge', [], 'Buang versi lama'), btn('cloud.size', [], 'Tambah 1000 GB, RM 800'), btn('cloud.token', [], 'Perbaharui token')))
      + `<div class="grid">${Object.values(c.folders).map(f => box(f.id, dl([['Jenis', f.sens ? st('warn', 'sulit') : 'biasa'], ['Pemilik', esc(w.users[f.owner].name)], ['Pautan', sel('cloud.link', f.id, [['peribadi', 'Peribadi'], ['syarikat', 'Kakitangan sahaja'], ['awam', 'Awam, sesiapa di internet']], f.link, 'Pautan ' + f.id)], ['Isi', f.bad ? st('bad', f.bad) : st('ok', 'baik')], ['Tetamu', f.guests.length ? f.guests.map(g => `${esc(g)} ${btn('cloud.out', [f.id, g], 'Buang', { t: 0 })}`).join('<br>') : 'tiada']]) + form('cloud.invite', f.id, '', 'E-mel tetamu', 'Jemput') + acts(btn('cloud.old', f.id, 'Pulihkan versi semalam')))).join('')}</div>`; }
    return h + box('Ruang sandaran BK01', dl([['Digunakan', bar(w.bk.disk[0], w.bk.disk[1], 'TB')]]) + acts(btn('bk.prune', [], 'Buang titik pulih lama')))
      + box('Kerja sandaran', table(['Pelayan', 'Terakhir', 'Hasil', ''], Object.values(w.bk.jobs).map(j => [tag(j.id), esc(j.last), j.ok ? st('ok', 'berjaya') : st('bad', j.msg), acts(btn('bk.run', j.id, 'Jalankan'), btn('bk.cred', j.id, 'Kemas kini kelayakan'))])));
  };

  /* ---------- Telefon ---------- */
  V.telefon = (S, s) => {
    const w = S.w, t = s.tab || 'sambungan', B = w.pbx, h = head('Telefon', 'Sistem telefon syarikat (PBX), sambungan dan talian luar') + tabs('telefon', TABS.telefon, t), who = e => w.users[w.ext[e].user];
    if (t === 'luar') return h + box('Trunk SIP kepada penyedia', dl([['Pendaftaran', ok(IT.trunkOk(w), 'berdaftar', 'tidak berdaftar')], ['Internet', ok(IT.wan(w), 'ada', 'tiada')], ['Saluran', IT.trunkOk(w) ? '10 sedia' : '0 sedia'], ['Antarabangsa', B.intl ? st('warn', 'dibenarkan') : st('ok', 'disekat')]]) + acts(btn('pbx.trunk', [], 'Daftar semula trunk'), btn('pbx.secret', [], 'Dapatkan kata laluan baharu'), btn('pbx.intl', [], B.intl ? 'Sekat antarabangsa' : 'Benarkan antarabangsa')));
    if (t === 'menu') return h + box('Menu suara talian utama', dl([['Mesej yang dimainkan', sel('pbx.mode', [], ['Waktu pejabat', 'Luar waktu', 'Cuti umum'], B.mode, 'Mod menu suara')]]) + `<p class="quote">${{ 'Waktu pejabat': 'Selamat datang ke Wau Biru Logistik. Tekan 1 untuk Jualan, 2 untuk Khidmat Pelanggan, atau tunggu untuk operator.', 'Luar waktu': 'Pejabat kami dibuka pada 8 pagi hingga 5 petang. Sila tinggalkan mesej.', 'Cuti umum': 'Pejabat kami ditutup sempena cuti umum. Terima kasih.' }[B.mode]}</p>`);
    if (t === 'kumpulan') return h + `<div class="grid">${Object.entries(B.rings).map(([r, m]) => box(r, `<ul class="plain">${m.map(e => `<li>${tag(e)} ${esc(who(e).name)} ${btn('ring.del', [r, e], 'Buang', { t: 0 })}</li>`).join('') || '<li>Tiada ahli.</li>'}</ul>` + dl([['Tambah ahli', sel('ring.add', r, [['', 'Pilih sambungan']].concat(Object.keys(w.ext).filter(e => !m.includes(e) && who(e).active).map(e => [e, `${e} ${who(e).name}`])), '', 'Tambah ahli ' + r)]]))).join('')}</div>`;
    if (t === 'rekod') { const L = [['08:12', '102', '03-0000 0118', '4 min', 'RM 0.40'], ['08:25', '205', '03-0000 0164', '11 min', 'RM 1.10'], ['Semalam 16:40', '103', '01x-555 0171', '2 min', 'RM 0.30'], ['Semalam 15:05', '201', '03-0000 0102', '7 min', 'RM 0.70']]; if (B.fraud) L.unshift(['02:10', B.fraud, 'Luar negara', '48 min', 'RM 131.00'], ['02:14', B.fraud, 'Luar negara', '51 min', 'RM 139.00'], ['03:37', B.fraud, 'Luar negara', '44 min', 'RM 118.00']); return h + box('Panggilan keluar terkini', table(['Masa', 'Sambungan', 'Ke', 'Tempoh', 'Kos'], L.map(r => [r[0], go('telefon:sambungan:' + r[1], tag(r[1]), 'tl'), r[2], r[3], r[4]]))); }
    const list = search('telefon', s.q) + Object.values(w.ext).filter(e => near(w, e.user, s.q)).map(e => row('telefon', e.num, s.sel === e.num, tag(e.num), esc(who(e.num).name), IT.extReg(w, e.num) ? '' : st('bad', 'tak berdaftar'))).join(''), e = w.ext[s.sel]; let d = '';
    if (e) { const x = IT.portOf(w, 'TEL-' + e.num), dev = 'TEL-' + e.num; d = `<div class="dh">${tag(dev)}<div><h3>${esc(who(e.num).name)}</h3><p>${IT.FLOORS[e.floor]}</p></div></div>`
      + box('Telefon meja', dl([['Pendaftaran', ok(IT.extReg(w, e.num), 'berdaftar', 'tidak berdaftar')], ['Port suis', x ? go(`rangkaian:suis:${x.s.id}|${x.p.n}`, `${x.s.id} port ${x.p.n}`) : 'belum dipasang'], ['Pemajuan', e.fwd ? st('warn', 'ke ' + e.fwd) : 'tiada'], ['Jangan ganggu', e.dnd ? st('warn', 'hidup') : 'mati']]) + seen(S, dev) + acts(btn('ext.restart', e.num, 'Mulakan semula'), x && btn('look', dev, 'Pergi periksa'), btn('ext.new', e.num, 'Ganti telefon'), btn('ext.cord', e.num, 'Tukar kord gagang'), btn('ext.fwd', e.num, 'Matikan pemajuan'), btn('ext.dnd', e.num, 'Matikan jangan ganggu')))
      + box('Mel suara dan keselamatan', dl([['Mesej', e.vm], ['PIN', ok(e.pin, 'ditetapkan', 'pengguna terkunci')]]) + acts(btn('ext.pin', e.num, 'Tetapkan semula PIN'), btn('ext.vm', e.num, 'Arkibkan mel suara'), btn('ext.secret', e.num, 'Tukar kata laluan SIP'))); }
    return h + ld(list, d);
  };

  /* ---------- E-mel ---------- */
  V.emel = (S, s) => {
    const w = S.w, t = s.tab || 'peti', h = head('E-mel', 'Peti mel, penapis spam dan aliran penghantaran') + tabs('emel', TABS.emel, t);
    if (t === 'kuarantin') return h + (w.mail.quar.length ? w.mail.quar.map(m => box(m.subj, dl([['Daripada', `<code>${esc(m.from)}</code>`], ['Kepada', esc(w.users[m.to].name)], ['SPF', ok(m.spf === 'lulus', 'lulus', 'gagal')], ['Pautan', `<code>${esc(m.link)}</code>`], ['Lampiran', esc(m.file)], ['Sebab ditahan', esc(m.why)]]) + acts(btn('mail.free', m.id, 'Lepaskan kepada penerima'), btn('mail.del', m.id, 'Padam dan sekat penghantar')))).join('') : '<p class="none">Tiada e-mel dalam kuarantin.</p>');
    if (t === 'aliran') return h + box('Penghantaran', dl([['Perkhidmatan', ok(IT.svc(w, 'MAIL01', 'Penghantaran E-mel'), 'berjalan', 'berhenti')], ['Giliran', w.mail.queue > 40 ? st('bad', w.mail.queue + ' e-mel menunggu') : w.mail.queue + ' e-mel'], ['Rekod SPF', `<code>${esc(w.dns.spf.val)}</code>`], ['IP pelayan e-mel', `<code>${esc(w.dns.mail.val)}</code>`]]) + acts(go('pelayan:srv:MAIL01', 'Buka MAIL01', 'b'), go('rangkaian:ip:', 'Buka rekod DNS', 'b')));
    const list = search('emel', s.q) + Object.values(w.users).filter(u => near(w, u.id, s.q)).map(u => row('emel', u.id, s.sel === u.id, esc(u.name), `${u.mail.used} / ${u.mail.quota} GB`, u.mail.used >= u.mail.quota ? st('bad', 'penuh') : '')).join(''), u = w.users[s.sel];
    return h + ld(list, u && `<div class="dh"><div><h3>${esc(u.name)}</h3><p>${u.id}@${IT.DOMAIN}</p></div></div>` + box('Peti mel', dl([['Ruang', bar(u.mail.used, u.mail.quota, 'GB')], ['Pemajuan automatik', u.mail.fwd ? (w.users[u.mail.fwd] ? esc(w.users[u.mail.fwd].name) : st('bad', u.mail.fwd)) : 'tiada'], ['Majukan kepada', sel('mail.fwd', u.id, [['', 'Tiada']].concat(Object.values(w.users).filter(x => x.active && x !== u).map(x => [x.id, x.name])), w.users[u.mail.fwd] ? u.mail.fwd : '', 'Majukan e-mel kepada')]]) + acts(btn('mail.quota', u.id, 'Tambah 25 GB'), btn('mail.nofwd', u.id, 'Buang pemajuan'))));
  };

  /* ---------- Bangunan ---------- */
  V.bangunan = (S, s) => {
    const w = S.w, t = s.tab || 'kad', h = head('Bangunan', 'Kad akses, pintu dan kamera') + tabs('bangunan', TABS.bangunan, t);
    if (t === 'alat') { const gear = (g, a) => { const pw = IT.wired(w, g.id, true), x = IT.portOf(w, g.id); return box(g.id, dl([['Lokasi', IT.FLOORS[g.floor]], ['Status', ok(pw && !g.hang, 'dalam talian', 'tidak menjawab')], ['Port suis', go(`rangkaian:suis:${x.s.id}|${x.p.n}`, `${x.s.id} port ${x.p.n}`)]]) + seen(S, g.id) + acts(btn(a, g.id, 'Mulakan semula'), btn('look', g.id, 'Pergi periksa'), a === 'cam.restart' ? btn('cam.clean', g.id, 'Bersihkan kanta') : btn('door.align', g.id, 'Laraskan plat magnet'))); };
      return h + `<div class="grid">${Object.values(w.doors).map(d => gear(d, 'door.restart')).join('')}${Object.values(w.cams).map(c => gear(c, 'cam.restart')).join('')}</div>` + box('Perakam CCTV', dl([['Cakera', bar(w.nvr.disk[0], w.nvr.disk[1], 'TB')], ['Simpan rakaman', sel('nvr.keep', [], [['14', '14 hari'], ['30', '30 hari (polisi)'], ['60', '60 hari']], w.nvr.keep, 'Tempoh simpanan')]]) + acts(btn('nvr.disk', [], 'Tambah cakera, RM 650'))); }
    const list = search('bangunan', s.q) + Object.values(w.users).filter(u => near(w, u.id, s.q)).map(u => row('bangunan', u.id, s.sel === u.id, esc(u.name), esc(u.dept), u.card.on ? '' : st('bad', 'tidak aktif'))).join(''), u = w.users[s.sel];
    return h + ld(list, u && `<div class="dh"><div><h3>${esc(u.name)}</h3><p>${esc(u.title)}</p></div></div>` + box('Kad akses', dl([['Status', ok(u.card.on, 'aktif', 'tidak aktif')], ['Zon', u.card.zones.join(', ') || 'tiada']]) + acts(u.card.on ? btn('card.off', u.id, 'Batalkan kad') : btn('card.on', u.id, 'Aktifkan kad')) + acts(...IT.ZONES.map(z => btn('card.zone', [u.id, z], (u.card.zones.includes(z) ? 'Tutup zon ' : 'Buka zon ') + z)))));
  };

  /* ---------- Keselamatan ---------- */
  V.keselamatan = (S, s) => {
    const w = S.w, t = s.tab || 'amaran', h = head('Keselamatan', 'Amaran perlindungan peranti dan rekod audit') + tabs('keselamatan', TABS.keselamatan, t), A = [];
    if (t === 'audit') return h + box('Pelanggaran amalan', S.viol.length ? `<ul class="log">${S.viol.slice().reverse().map(v => `<li><b class="ralat">Hari ${v.day}, ${IT.clock(v.t)}</b> ${esc(v.text)}</li>`).join('')}</ul>` : '<p class="none">Tiada pelanggaran setakat ini.</p>') + box('Rekod tindakan', S.log.length ? `<ul class="log">${S.log.map(l => `<li><b class="info">${IT.clock(l.t)}</b> ${esc(l.x)}</li>`).join('')}</ul>` : '<p class="none">Belum ada tindakan direkodkan.</p>');
    Object.values(w.pcs).filter(p => p.bad).forEach(p => A.push([go('peranti:pc:' + p.id, tag(p.id), 'tl'), p.id === w.outbreak ? 'kunci_fail.exe menulis semula beribu fail dalam folder dikongsi' : 'Program tidak dikenali berhubung dengan 198.51.100.77', p.iso ? st('warn', 'diasingkan') : st('bad', 'aktif')]));
    Object.values(w.users).filter(u => u.stolen || (u.mail.fwd && !w.users[u.mail.fwd])).forEach(u => A.push([go('akaun:' + u.id, esc(u.name)), 'Log masuk dari luar negara pada 03:12, atau e-mel dimajukan ke luar', st('bad', 'aktif')]));
    Object.values(w.cloud.folders).filter(f => f.sens && f.link === 'awam').forEach(f => A.push([go('storan:awan:', esc(f.id)), 'Folder sulit mempunyai pautan awam', st('bad', 'aktif')]));
    if (w.net.any) A.push([go('rangkaian:tembok:', 'Tembok api'), 'Peraturan benarkan semua sedang aktif', st('bad', 'aktif')]);
    Object.values(w.srv).filter(x => x.patch !== 'terkini').forEach(x => A.push([go('pelayan:srv:' + x.id, tag(x.id), 'tl'), 'Kemas kini kritikal belum dipasang', x.plan ? st('warn', 'dijadualkan') : st('bad', 'terbuka')]));
    return h + box('Amaran aktif', table(['Di mana', 'Apa yang dikesan', 'Status'], A, 'Tiada amaran aktif.'));
  };

  /* ---------- Stor, terminal, manual ---------- */
  V.stor = S => head('Stor', `Bajet tinggal RM ${S.w.budget.toLocaleString('en')}. Bajet bertambah RM 1,500 setiap hari.`) + box('Barang', table(['Barang', 'Baki', 'Harga', ''], Object.entries(S.w.stock).map(([k, n]) => [esc(k), n ? `<span class="num">${n}</span>` : st('bad', 'habis'), `<span class="num">RM ${IT.PRICE[k]}</span>`, btn('buy', k, 'Tempah satu')])));
  V.terminal = (S, s) => head('Terminal', 'Semua kerja boleh dibuat di sini. Taip help, atau tekan cadangan di bawah') + `<div class="term"><pre id="tout" tabindex="0" aria-live="polite" aria-label="Hasil terminal">${(s.out || ['Terminal Wau Biru Logistik. Taip help untuk semua arahan.']).join('\n').split('\n').map(l => `<span class="${/^IT> /.test(l) ? 'cmd' : /\S {2,}\S/.test(l) ? 'tb' : ''}">${esc(l) || ' '}</span>`).join('')}</pre><form data-term="1"><label for="tin">IT&gt;</label><input id="tin" name="v" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" aria-label="Arahan terminal"></form><div class="sug" role="group" aria-label="Cadangan arahan">${IT.suggest(S, s.line || '').slice(0, 14).map(([l, x]) => `<button type="button" data-sug="${esc(l)}">${esc(x)}</button>`).join('')}</div></div>`;
  const KB = [
    ['Cara menyelesaikan tiket', ['Tanya dahulu: siapa terkesan, bila bermula, apa yang berubah.', 'Seorang terkesan: lihat PC, kabel, port atau akaun. Satu aras: lihat suis atau pusat akses. Semua orang: lihat pelayan, DNS atau internet.', 'Baca log sebelum memulakan semula apa-apa.', 'Selepas membaiki, sahkan dengan pengguna. Tiket belum selesai sehingga pengguna boleh bekerja.']],
    ['PC bermasalah', ['Langsung tiada lampu: periksa kabel kuasa dahulu, baru bekalan kuasa.', '"Tiada isyarat" pada monitor: kabel video, bukan monitor.', 'Kipas bising dan CPU panas: habuk pada penyejuk.', 'Jam lari setiap pagi: bateri CMOS. Fail rosak dan amaran SMART: SSD hampir mati.']],
    ['Bilik pelayan', ['Pelayan tidak menjawab walaupun dimulakan semula: periksa kabel di belakang rak.', 'RAID merosot: tukar cakera yang lampunya kuning sahaja. Mencabut cakera sihat memusnahkan data.', 'Bekalan kuasa pelayan boleh ditukar semasa hidup kerana ada dua.', 'Suhu, air dan UPS ada dalam Pelayan, tab Bilik pelayan.']],
    ['Tiada internet', ['Tiada lampu pada PC: kabel, soket dinding, port suis atau suis itu sendiri.', 'Alamat 169.254: DHCP tidak memberi alamat. Skop penuh, atau perkhidmatannya berhenti.', 'Satu aras terputus tetapi telefon masih menyala: uplink suis aras itu.', 'Alamat 10.10.30: port berada dalam VLAN Tetamu.', 'ping 8.8.8.8 berjaya tetapi nama laman gagal: DNS.', 'Sistem dalaman berfungsi tetapi laman luar tidak: modem atau penyedia.']],
    ['VLAN syarikat', ['10 Data: PC, pencetak dan pusat akses.', '20 Suara: telefon meja.', '30 Tetamu: internet sahaja, tiada sistem dalaman.', '40 Pelayan. 50 Bangunan: kamera dan pintu.']],
    ['Port suis setiap aras', ['1 hingga 8: PC. 9 hingga 16: telefon meja.', '17: pusat akses Wi-Fi. 18: pencetak. 19: kamera. 20: pintu.', '21 dan 22: bilik mesyuarat. 24: uplink ke SW-TERAS.', 'Telefon, pusat akses, kamera dan pintu menerima kuasa melalui PoE.']],
    ['Identiti dan kelulusan', ['Tukar kata laluan atau dua langkah hanya selepas menghubungi semula pengguna melalui nombor direktori.', 'Folder sulit, zon khas dan VPN memerlukan kelulusan pemilik atau pengurus.', 'Jawatan tinggi dan desakan bukan alasan untuk melangkau peraturan.']],
    ['Pelayan dan kebergantungan', ['DC01: log masuk, DNS, DHCP. Jika DC01 gagal, hampir semua orang terkesan.', 'ERP01 bergantung pada DB01.', 'FS01: folder dikongsi dan cetakan.', 'Mulakan semula perkhidmatan dahulu. Mulakan semula pelayan hanya jika perlu.', 'Sebelum kemas kini: ambil snapshot, kemudian jadualkan di luar waktu pejabat.']],
    ['Telefon syarikat', ['Telefon gelap: PoE. "Tiada perkhidmatan": VLAN bukan 20.', 'Gagang senyap tetapi pembesar suara elok: kord gagang.', 'Terus ke mel suara: jangan ganggu. Pergi ke orang lain: pemajuan panggilan.', 'Dalaman boleh tetapi luar gagal: trunk SIP.', 'Ralat 401 bermakna kata laluan trunk ditolak.', 'Panggilan antarabangsa pada waktu malam ialah tanda penipuan telefon.']],
    ['Storan awan dan perkongsian', ['Folder sulit tidak boleh menggunakan pautan awam.', 'Untuk orang luar, jemput mengikut e-mel supaya akses tamat sendiri.', 'Versi lama boleh dipulihkan, tetapi mengambil ruang kuota.']],
    ['Insiden keselamatan', ['Bendung dahulu: asingkan PC atau tamatkan sesi.', 'Bersihkan punca, kemudian pulihkan data.', 'Akaun diceroboh: tukar kata laluan, tamatkan sesi, buang pemajuan e-mel.', 'Jangan bayar tebusan. Pulihkan daripada sandaran.']],
    ['Markah harian', ['45% kepuasan pengguna, 35% tiket dalam SLA, 20% masa sistem hidup.', 'Setiap pelanggaran amalan menolak 6 markah, setiap tiket terbuka menolak 2.', 'Hantar notis gangguan apabila ramai terkesan supaya laporan berulang berhenti masuk.']]
  ];
  const steps = l => `<ol class="how">${l.map(([a, b]) => `<li><b>${esc(a)}</b><span>${b}</span></li>`).join('')}</ol>`;
  // Kerja, barang dan masa dibaca terus daripada IT.ACT supaya panduan tidak pernah ketinggalan
  const JOBS = [
    ['PC', [['pc.plug', 'Kemaskan kabel kuasa'], ['pc.video', 'Kemaskan kabel video'], ['pc.cable', 'Tukar kabel LAN'], ['pc.jack', 'Ganti soket LAN dinding'], ['pc.fan', 'Bersihkan kipas'], ['pc.ram', 'Tukar RAM'], ['pc.psu', 'Tukar bekalan kuasa'], ['pc.cmos', 'Tukar bateri CMOS'], ['pc.ssd', 'Klon dan tukar SSD'], ['kit.Monitor', 'Ganti monitor'], ['pc.deploy', 'Sediakan laptop']]],
    ['Pencetak dan telefon', [['prn.jam', 'Buang kertas tersangkut'], ['prn.toner', 'Tukar toner'], ['prn.roller', 'Tukar penggelek'], ['ext.cord', 'Tukar kord gagang'], ['ext.new', 'Ganti telefon meja']]],
    ['Rangkaian dan bangunan', [['sw.restart', 'Mulakan semula suis'], ['sw.sfp', 'Tukar modul SFP'], ['ap.new', 'Ganti pusat akses'], ['isp.modem', 'Mulakan semula modem'], ['cam.clean', 'Bersihkan kanta kamera'], ['door.align', 'Laraskan plat magnet pintu']]],
    ['Bilik pelayan', [['srv.cable', 'Kemaskan kabel rangkaian'], ['srv.hdd', 'Tukar cakera RAID'], ['srv.psu', 'Tukar bekalan kuasa'], ['room.ups', 'Tukar bateri UPS'], ['room.drain', 'Kosongkan dulang air'], ['nvr.disk', 'Tambah cakera perakam']]]
  ];
  V.manual = (S, s) => {
    const t = s.tab || 'main', h = head('Panduan', 'Cara main, kerja 3D dan rujukan masalah IT') + tabs('manual', TABS.manual, t);
    if (t === 'it') return h + `<div class="kb">${KB.map(([k, l], i) => `<details${i < 1 ? ' open' : ''}><summary>${esc(k)}</summary><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></details>`).join('')}</div>`;
    if (t === 'fizikal') {
      const on = !IT.Lab || IT.Lab.auto();
      return h + '<div class="kb">' + box('Dalam bengkel', steps([['Periksa dahulu', 'Tekan <b>Pergi periksa</b> pada peranti. Tekan setiap bahagian untuk melihat keadaannya. Yang rosak ditulis merah.'], ['Pilih pembaikan', 'Tekan kerja yang sesuai dalam konsol. Barangnya diambil daripada Stor.'], ['Ikut turutan', 'Tekan bahagian yang disebut dalam langkah. Langkah bertanda <b>tahan</b> perlu ditekan lama. Turutan yang salah tidak merosakkan apa-apa, tetapi awak hilang bonus.'], ['Siap', 'Kerja tanpa kesilapan memberi 10 mata bonus, selainnya 4 mata.']]))
        + box('Kawalan', dl([['Pusing', 'Seret, atau kekunci anak panah'], ['Zum', 'Tatal, cubit, atau kekunci + dan -'], ['Tidak jumpa?', 'Tekan <b>Tunjuk bahagian</b>'], ['Tanpa tetikus', 'Semua bahagian ada sebagai butang di panel'], ['Tak sempat?', '<b>Biar siap sendiri</b> menyiapkan kerja ikut masa biasa']]))
        + box('Buka 3D secara automatik', `<p>${on ? 'Bengkel dibuka sebaik juruteknik sampai.' : 'Kerja siap sendiri. Butang <b>Buat sendiri dalam 3D</b> masih ada pada bar kerja.'}</p>` + acts(`<button type="button" class="b" data-u="auto3d" aria-pressed="${on}">${on ? 'Matikan' : 'Hidupkan'}</button>`))
        + JOBS.map(([k, l]) => box(k, table(['Kerja', 'Barang dari stor', 'Jika siap sendiri'], l.map(([a, n]) => [esc(n), esc(IT.ACT[a].use || 'tiada'), `<span class="num">${IT.ACT[a].t} min</span>`])))).join('') + '</div>';
    }
    return h + '<div class="kb">' + box('Belajar sambil buat', '<p>Tutorial membimbing awak menyelesaikan dua tiket, termasuk satu pembaikan 3D. Syif sekarang disimpan dan boleh disambung dari menu utama.</p>' + acts('<button type="button" class="b main" data-u="latihan">Mula tutorial</button>'))
      + box('Satu tiket, dari mula hingga tamat', steps([['Tanya', 'Buka tiket dan tekan soalan. Siapa terkesan, bila bermula, apa yang berubah?'], ['Periksa', 'Buka peranti atau akaun itu. Baca status dan log. Jika tidak boleh dicapai dari jauh, tekan <b>Pergi periksa</b>.'], ['Baiki punca', 'Tekan tindakan yang betul. Setiap butang menunjukkan masanya. Kerja di lokasi dibuat satu demi satu.'], ['Sahkan', 'Tekan <b>Sahkan selesai</b>. Jika belum betul, pengguna akan beritahu apa yang masih gagal.']]))
      + box('Bila perlu lebih berhati-hati', dl([['Sahkan identiti', 'Sebelum menukar kata laluan atau dua langkah'], ['Minta kelulusan', 'Untuk folder sulit, zon khas dan VPN'], ['Tolak dan lapor', 'Untuk penyamaran, pancingan dan permintaan yang tidak diluluskan'], ['Notis gangguan', 'Apabila ramai terkesan, supaya laporan berulang berhenti'], ['Petunjuk', 'Tiga bagi setiap tiket. Setiap satu menolak mata']]))
      + box('Semakan harian', steps([['Ronda', 'Buka panel yang disebut, baca nilainya, kemudian catat dalam <b>Semakan</b>.'], ['Telefon', 'Tanya keempat-empat perkara kerja. Jika pengguna menyebut masalah, tekan <b>Buka tiket</b>. Tiket awal mendapat masa lebih panjang dan 15 mata tambahan.'], ['E-mel', 'Pilih draf yang jelas dan selamat. Baca balasannya, kemudian buat tindakan yang diminta.'], ['Konsisten', 'Siapkan semua untuk bonus harian. Bonus bertambah setiap hari berturut-turut.']]) + '<p class="none">Setiap hari ada masalah kecil yang belum dilaporkan. Jika tidak ditemui, ia masuk sebagai tiket pada waktu petang. IT tidak pernah meminta kata laluan, melalui telefon atau e-mel.</p>')
      + box('Terminal', '<p>Semua kerja juga boleh dibuat dengan menaip: baiki, tiket, telefon, e-mel, semakan, sandaran, stor dan tamat syif. Buka <b>Terminal</b> dan taip <b>help</b>.</p>' + dl([['Susunan', '<code>kumpulan sasaran tindakan</code>'], ['Contoh', '<code>pc PC-006 mula</code>, <code>sandaran semua</code>, <code>tiket 1041 selesai</code>'], ['Cepat', 'Tab melengkapkan arahan, anak panah atas mengulang arahan lama']]))
      + box('Tahap keutamaan', table(['Tahap', 'Had SLA biasa', 'Contoh'], [['P1 Kritikal', '90 min', 'Satu pejabat tiada internet'], ['P2 Tinggi', '150 min', 'Seorang tidak boleh bekerja'], ['P3 Sederhana', '240 min', 'Pencetak bermasalah'], ['P4 Rendah', '360 min', 'Tetikus rosak']]) + '<p class="none">Kesukaran Santai menggandakan had ini. Sibuk mengurangkannya kepada tiga suku.</p>')
      + box('Markah harian', dl([['Kepuasan', '45%'], ['Dalam SLA', '35%'], ['Sistem hidup', '20%'], ['Semakan lengkap', 'Tambah 5'], ['Tolakan', '6 bagi setiap pelanggaran amalan, 2 bagi setiap tiket terbuka']])) + '</div>';
  };
})(typeof window !== 'undefined' ? window : globalThis);
