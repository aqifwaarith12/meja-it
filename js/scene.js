/* Keratan rentas pejabat: siapa di mana, siapa ada masalah, dan di mana juruteknik sedang bekerja. */
(function (root) {
  'use strict';
  const IT = root.IT, esc = s => IT.esc(s);
  const COL = { Pengurusan: '#7a3b5e', HR: '#2f6f73', Kewangan: '#3d5a94', Jualan: '#b0532a', Operasi: '#4b7033', Khidmat: '#8a6a14', Gudang: '#5d5f63' };
  const Y = { 3: 70, 2: 188, 1: 306, 0: 424 }, H = 112, deskX = i => 150 + i * 104;
  const seatOf = w => { const n = { 0: 0, 1: 0, 2: 0, 3: 0 }, o = {}; Object.values(w.users).forEach(u => { o[u.id] = n[u.floor]++; }); return o; };

  IT.scene = S => {
    const w = S.w, seat = seatOf(w), open = {}; S.tickets.filter(t => t.state === 'buka' && t.who).forEach(t => { if (!open[t.who] || open[t.who].pri > t.pri) open[t.who] = t; });
    let g = '';
    for (const f of [3, 2, 1, 0]) {
      const y = Y[f], fy = y + H, n = f || 'G', sw = w.sw[IT.swId(f)], ap = w.aps['AP-' + n], apUp = IT.apUp(w, ap.id);
      g += `<rect class="wall" x="90" y="${y}" width="1000" height="${H}"/><rect class="slab" x="30" y="${fy}" width="1062" height="6"/><text class="fl" x="100" y="${y + 20}">${IT.FLOORS[f]}</text>`;
      if (f) for (let i = 0; i < 7; i++) g += `<rect class="win" x="${190 + i * 118}" y="${y + 28}" width="70" height="30"/>`;
      g += `<g><rect class="ap" x="${f ? 560 : 400}" y="${y + 1}" width="40" height="6"/><circle class="${apUp ? 'on' : 'off'}" cx="${f ? 580 : 420}" cy="${y + 12}" r="3"/></g>`;
      const p = w.prn['PRN-' + n], px = f ? 1000 : 480, pOk = IT.prnOk(w, p.id);
      g += `<g class="hit" role="button" tabindex="0" data-go="peranti:cetak:" aria-label="Pencetak ${p.id}"><rect class="prn" x="${px}" y="${fy - 34}" width="34" height="20"/><rect class="prn2" x="${px + 4}" y="${fy - 14}" width="26" height="14"/><circle class="${pOk ? 'on' : 'off'}" cx="${px + 28}" cy="${fy - 28}" r="2.5"/></g>`;
      if (f) g += `<g class="hit" role="button" tabindex="0" data-go="rangkaian:suis:${sw.id}|1" aria-label="Suis ${sw.id}"><rect class="cab" x="1050" y="${y + 40}" width="30" height="44"/>${[0, 1, 2, 3].map(i => `<circle class="${sw.on ? (IT.stormOn(sw) || sw.sfpBad ? 'warnl' : 'on') : 'off'}" cx="${1058 + (i % 2) * 14}" cy="${y + 50 + Math.floor(i / 2) * 12}" r="2.5"/>`).join('')}</g>`;
    }
    // Gudang: rak barang
    for (let i = 0; i < 1; i++) g += `<g class="shelf"><path d="M526 ${Y[0] + 30}V${Y[0] + H}M606 ${Y[0] + 30}V${Y[0] + H}M526 ${Y[0] + 56}H606M526 ${Y[0] + 84}H606"/><rect x="532" y="${Y[0] + 38}" width="24" height="18"/><rect x="560" y="${Y[0] + 42}" width="18" height="14"/><rect x="536" y="${Y[0] + 64}" width="20" height="20"/><rect x="574" y="${Y[0] + 62}" width="28" height="22"/><rect x="532" y="${Y[0] + 92}" width="34" height="20"/></g>`;
    // Bilik pelayan
    g += `<rect class="room" x="640" y="${Y[0]}" width="450" height="${H}"/><text class="fl inv" x="652" y="${Y[0] + 20}">Bilik pelayan ${w.room.temp}°C</text>`;
    Object.values(w.srv).forEach((s, i) => {
      const x = 654 + i * 53, up = IT.srvUp(w, s.id), bad = !up || s.diskBad || s.psuBad || Object.values(s.svc).some(v => !v) || IT.full(s.disk), hot = s.cpu > 90;
      g += `<g class="hit" role="button" tabindex="0" data-go="pelayan:srv:${s.id}" aria-label="Pelayan ${s.id}, ${up ? 'hidup' : 'tidak menjawab'}"><rect class="rack" x="${x}" y="${Y[0] + 30}" width="46" height="70"/>${[0, 1, 2, 3].map(k => `<rect class="unit" x="${x + 4}" y="${Y[0] + 35 + k * 12}" width="38" height="8"/><circle class="${!up ? 'off' : bad && k < 2 ? 'warnl' : hot && k === 0 ? 'warnl' : 'on'}" cx="${x + 38}" cy="${Y[0] + 39 + k * 12}" r="1.8"/>`).join('')}<text class="rk" x="${x + 23}" y="${Y[0] + 95}">${s.id}</text></g>`;
    });
    // Kakitangan
    Object.values(w.users).forEach(u => {
      const x = deskX(seat[u.id]), fy = Y[u.floor] + H, t = open[u.id], pc = u.pc && w.pcs[u.pc], on = pc && pc.on, link = pc && IT.pcNet(w, u.pc).link;
      const label = `${u.name}, ${u.pc || 'tiada PC'}${t ? ', tiket ' + t.subj : ''}`;
      g += `<g class="hit" role="button" tabindex="0" data-go="${t ? 'tiket:' + t.id : 'peranti:pc:' + (u.pc || '')}" aria-label="${esc(label)}"><title>${esc(u.name)}</title><rect class="pad" x="${x - 14}" y="${fy - 84}" width="96" height="84"/>`;
      if (u.active) g += `<circle cx="${x + 12}" cy="${fy - 50}" r="8" class="skin"/><path d="M${x - 1} ${fy - 14}v-14a13 13 0 0 1 26 0v14z" fill="${COL[u.dept]}"/>`;
      g += `<rect class="desk" x="${x - 8}" y="${fy - 22}" width="84" height="5"/><path class="leg" d="M${x - 2} ${fy - 17}V${fy}M${x + 70} ${fy - 17}V${fy}"/>`;
      if (pc) g += `<rect class="mon ${on ? link ? 'live' : 'dim' : ''}" x="${x + 34}" y="${fy - 47}" width="32" height="20"/><path class="leg" d="M${x + 50} ${fy - 27}v5"/>`;
      if (t) g += `<g class="call p${t.pri}"><path d="M${x - 2} ${fy - 88}h30v20h-11l-4 7-4-7h-11z"/><text x="${x + 13}" y="${fy - 73}">P${t.pri}</text></g>`;
      g += '</g>';
    });
    // Lif dan juruteknik
    const j = S.jobs.find(k => k.on), dev = j && j.args[0]; let tx = 58, fl = S.loc;
    if (j) { const pc = w.pcs[dev] || (w.ext[dev] && w.pcs[w.users[w.ext[dev].user].pc]) || (String(dev).startsWith('TEL-') && w.pcs[w.users[w.ext[dev.slice(4)].user].pc]) || (w.users[dev] && { user: dev }); tx = pc ? deskX(seat[pc.user]) - 20 : String(dev).startsWith('PRN') ? (fl ? 978 : 458) : /^AP-/.test(dev) ? (fl ? 580 : 420) : /^PINTU-/.test(dev) ? 110 : fl === 0 ? 1066 : 1034; }
    g += `<rect class="lift" x="34" y="${Y[3]}" width="56" height="${Y[0] + H - Y[3]}"/><path class="rope" d="M62 ${Y[3]}V${Y[fl] + 30}"/><rect class="car" style="transform:translateY(${Y[fl] + 30}px)" x="40" y="0" width="44" height="82"/>`;
    g += `<g class="tech" style="transform:translate(${tx}px,${Y[fl] + H}px)"><circle class="skin" cx="0" cy="-51" r="8"/><path class="cap" d="M-9 -53a9 9 0 0 1 18 0h5v3h-23z"/><path class="vest" d="M-12 -14v-16a12 12 0 0 1 24 0v16z"/><path class="legs" d="M-7 -14h14l1 14h-6l-2-9-2 9h-6z"/><rect class="kitb" x="12" y="-14" width="15" height="11"/></g>`;
    const p = Math.max(0, Math.min(1, (S.t - 480) / 600));
    const wau = `<g class="wau" transform="translate(884 26)"><path class="tali" d="M-44 32Q-18 26 0 4"/><path d="M0 -20Q26 -14 34 2Q14 4 0 0Q-14 4 -34 2Q-26 -14 0 -20z"/><path d="M0 0l5 10h-10z"/><path class="bulan" d="M-13 10a13 10 0 0 0 26 0a13 14 0 0 1 -26 0z"/></g>`;
    return `<div class="scene"><svg viewBox="20 -4 1080 546" role="group" aria-label="Keratan rentas pejabat Wau Biru Logistik"><circle class="sun" cx="${120 + p * 640}" cy="${46 - Math.sin(p * Math.PI) * 30}" r="13"/><rect class="roof" x="30" y="58" width="1062" height="12"/><text class="sign" x="560" y="50">WAU BIRU LOGISTIK</text>${wau}${g}</svg></div>`;
  };
  IT.statusBoard = S => `<ul class="board" aria-label="Papan status">${IT.STATUS.map(([n, f]) => { const v = f(S.w); return `<li class="${v === 'ok' ? 'ok' : v === 'perlahan' ? 'warn' : 'bad'}"><b>${n}</b><span>${v === 'ok' ? 'berfungsi' : v}</span></li>`; }).join('')}</ul>`;
  IT.V.pejabat = S => `<div class="ph"><h2>Pejabat</h2><p>Tekan orang, pencetak, suis atau pelayan untuk membukanya</p></div>` + (IT.questStrip ? IT.questStrip(S) : '') + IT.scene(S) + IT.statusBoard(S);
})(typeof window !== 'undefined' ? window : globalThis);
