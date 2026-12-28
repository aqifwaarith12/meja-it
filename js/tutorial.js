/* Tutorial: satu syif latihan dengan dua tiket. Setiap langkah menunggu pemain melakukannya, bukan sekadar menekan "Seterusnya".
   Syif sebenar yang disimpan tidak disentuh. */
(function (root) {
  'use strict';
  const IT = root.IT, Sim = IT.Sim, esc = IT.esc;
  const first = S => S.tickets[0], second = S => S.tickets[1], name = (S, t) => esc(S.w.users[t.who].name);
  const pc = S => S.w.users[second(S).who].pc, busy = (S, a) => S.jobs.some(j => j.act === a);
  const lab = () => IT.Lab && IT.Lab.job(), has3d = () => IT.Lab && IT.Lab.auto() && IT.Lab.can({ act: 'look', floor: 0 });
  // t tajuk, x arahan, s sasaran, d sebelah skrin pada telefon, ok bila langkah ini siap (tiada = butang Seterusnya)
  IT.TUT = [
    { t: 'Syif latihan', x: () => 'Awak akan selesaikan dua tiket: satu melalui konsol, satu lagi dengan tangan sendiri. Tiada markah, dan permainan yang disimpan tidak terjejas.' },
    { t: 'Masa berjalan sendiri', s: () => '.speed', x: () => 'Dua saat bersamaan satu minit di pejabat. Tekan <b>Jeda</b> bila mahu berfikir, atau <b>5x</b> bila menunggu.' },
    { t: 'Tanya dahulu', d: 'tiket', s: () => '.asks', x: S => `${name(S, first(S))} tidak boleh log masuk. Tekan satu soalan untuk tahu lebih lanjut. Soalan tidak mengambil masa.`, ok: S => first(S).asked.length > 0 },
    { t: 'Buka Akaun', d: 'konsol', s: () => '#nav [data-go="akaun"]', x: () => 'Akaunnya dikunci. Semua alat IT ada dalam menu ini. Tekan <b>Akaun</b>.', ok: (S, ui) => ui.view === 'akaun' },
    { t: 'Pilih pengguna', d: 'konsol', s: S => `.row[data-go="akaun:${first(S).who}"]`, x: S => `Cari <b>${name(S, first(S))}</b> dalam senarai. Kotak carian menerima nama, PC atau sambungan.`, ok: (S, ui) => (ui.st.akaun || {}).sel === first(S).who || !S.w.users[first(S).who].locked },
    { t: 'Baiki', d: 'konsol', s: () => '[data-a="acc.unlock"]', x: () => 'Statusnya <b>dikunci</b>. Kata laluannya masih betul, jadi tekan <b>Buka kunci</b> sahaja.', ok: S => busy(S, 'acc.unlock') || !S.w.users[first(S).who].locked },
    { t: 'Kerja mengambil masa', d: 'konsol', s: () => '#jobs', x: () => 'Setiap butang menunjukkan berapa minit yang diperlukan. Kerja yang sedang dibuat muncul di bawah.', ok: S => !S.w.users[first(S).who].locked },
    { t: 'Sahkan dengan pengguna', d: 'tiket', s: S => `[data-u="siap:${first(S).id}"]`, x: () => 'Tiket belum selesai sehingga pengguna boleh bekerja semula. Tekan <b>Sahkan selesai</b>.', ok: S => first(S).state === 'selesai' },
    { t: 'Kini, masalah fizikal', d: 'tiket', begin: (S, ui) => { if (!second(S)) { Sim.spawn('kabelkuasa', 'portal'); ui.tid = second(S).id; } }, s: S => `.who [data-go="peranti:pc:${pc(S)}"]`, x: S => `PC ${name(S, second(S))} tidak hidup langsung. Tekan label kuning <b>${pc(S)}</b> dalam tiket untuk membukanya.`, ok: (S, ui) => ui.view === 'peranti' && (ui.st.peranti || {}).sel === pc(S) },
    { t: 'Pergi periksa', d: 'konsol', s: S => `[data-a="look"][data-v="${pc(S)}"]`, x: () => 'PC ini tidak boleh dicapai dari jauh. Jangan teka dan tukar barang dahulu. Tekan <b>Pergi periksa</b>.', ok: S => busy(S, 'look') || !!S.seen[pc(S)] },
    { t: 'Dalam perjalanan', d: 'konsol', s: () => '#jobs', x: () => 'Juruteknik perlu berjalan ke aras itu. Setiap aras mengambil dua minit.', ok: S => !!lab() || !!S.seen[pc(S)] },
    { t: 'Bengkel 3D', x: () => has3d() ? 'Seret untuk memusing, tatal untuk zum. Bahagian seterusnya bercahaya kuning. Periksa semuanya, kemudian tekan <b>Selesai periksa</b>.' : 'Pemeriksaan akan siap sendiri sebentar lagi.', ok: S => !!S.seen[pc(S)] },
    { t: 'Baiki punca, bukan tekaan', d: 'konsol', s: S => `[data-a="pc.plug"][data-v="${pc(S)}"]`, x: () => 'Puncanya cuma kabel kuasa longgar. Bekalan kuasa RM 260 tidak perlu ditukar. Tekan <b>Kemaskan kabel kuasa</b>.', ok: S => busy(S, 'pc.plug') || !S.w.pcs[pc(S)].loose },
    { t: 'Baiki dengan tangan', x: () => has3d() ? 'Ikut langkah di panel. Langkah bertanda <b>tahan</b> perlu ditekan lama. Kerja tanpa kesilapan memberi 10 mata bonus dalam syif sebenar.' : 'Kerja akan siap sendiri sebentar lagi.', ok: S => !S.w.pcs[pc(S)].loose },
    { t: 'Sahkan sekali lagi', d: 'tiket', s: S => `[data-u="siap:${second(S).id}"]`, x: () => 'PC sudah hidup. Tekan <b>Sahkan selesai</b>.', ok: S => second(S).state === 'selesai' },
    { t: 'Awak sudah bersedia', x: () => 'Tanya, periksa, baiki, sahkan. Itulah seluruh permainan ini. <b>Panduan</b> dalam menu menerangkan markah, SLA dan setiap kerja 3D.', end: true }
  ];
  // Majukan langkah yang sudah dipenuhi. Pulangkan langkah semasa.
  IT.tutStep = (S, ui) => {
    for (;;) { const k = IT.TUT[S.tut - 1]; if (ui.tutAt !== S.tut) { ui.tutAt = S.tut; if (k.begin) k.begin(S, ui); if (k.d) ui.side = k.d; ui.tutNew = true; } if (!k.ok || !k.ok(S, ui) || S.tut >= IT.TUT.length) return k; S.tut++; }
  };
  IT.tutCard = (S, k, saved) => `<div class="coach" role="region" aria-label="Tutorial" aria-live="polite"><p class="cn">Tutorial, ${S.tut} daripada ${IT.TUT.length}</p><h2>${esc(k.t)}</h2><p>${k.x(S)}</p><div class="acts">${k.end ? (saved ? '' : '<button type="button" class="b main" data-u="tutsiap">Mula Hari 1</button>') + `<button type="button" class="b${saved ? ' main' : ''}" data-u="menu">Menu utama</button>` : `${k.ok ? '' : '<button type="button" class="b main" data-u="tutlagi">Seterusnya</button>'}<button type="button" class="b" data-u="menu">Keluar tutorial</button>`}</div></div>`;
})(typeof window !== 'undefined' ? window : globalThis);
