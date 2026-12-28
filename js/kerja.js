/* Kerja fizikal: adegan 3D dan langkah untuk setiap tindakan di lokasi. Data sahaja, tanpa DOM, supaya boleh diuji dengan Node.
   IT.K3[tindakan](w, ...hujah) memulangkan { scene, steps }.
   Langkah: { p: bahagian (atau senarai), t: arahan, v: sudut kamera, h: perlu ditahan, f: kesan [[bahagian, anjakan]], no: { bahagian: sebab ia salah } }
   Semua anjakan dikira daripada kedudukan asal bahagian. Jenis bentuk dan bahan diterangkan dalam tiga.js, pelekat dalam lukisan.js.
   Ukuran PC dan perabot: 1 unit kira-kira 4 cm. Penyambung dibesarkan sedikit supaya senang ditekan. */
(function (root) {
  'use strict';
  const IT = root.IT, K3 = IT.K3 = {};
  const C = { wall: '#e3e0d7', floor: '#6d777a', skirt: '#efeee9', wood: '#a97c4c', leg: '#454d50', dark: '#33393c', black: '#16191b', metal: '#a4abae', steel: '#ccd1d3', galv: '#c2c8ca', white: '#eeefec', beige: '#d9dad5', rack: '#1f2426', tape: '#ffd23f', blue: '#1f55a5', teal: '#24686c', board: '#123026', red: '#b3261e', aqua: '#2fb0a4', orange: '#d9772b', green: '#2e8b4d', brown: '#7a4a2a', gold: '#d9b45a', chip: '#1b1e20' };
  const AUTO = { [C.wall]: 'dinding', [C.floor]: 'permaidani', [C.wood]: 'kayu', [C.metal]: 'berus', [C.steel]: 'logam', [C.galv]: 'galvani', [C.leg]: 'cat', [C.rack]: 'cat', [C.gold]: 'emas', [C.board]: 'pcb' };
  const P = (k, a, b, c, x, y, z, col, o) => [k, a, b, c, x, y, z, col, o && o.m ? o : Object.assign({ m: AUTO[col] || 'plastik' }, o)];
  const K = (w, h, d, x, y, z, c, o) => P('k', w, h, d, x, y, z, c, o), S = (r, h, a, x, y, z, c, o) => P('s', r, h, a, x, y, z, c, o), B = (a, b, c, x, y, z, col, o) => P('b', a, b, c, x, y, z, col, o), W = (w, h, d, x, y, z, c, o) => P('p', w, h, d, x, y, z, c, o);
  const O = (R, r, a, x, y, z, c, o) => P('o', R, r, a, x, y, z, c, o), L = (prof, a, x, y, z, c, o) => P('l', prof, a, 0, x, y, z, c, o), E = (poly, d, a, x, y, z, c, o) => P('e', poly, d, a, x, y, z, c, o), U = (pts, r, c, o) => P('u', pts, r, 0, 0, 0, 0, c, o), H = (w, h, t, a, R, x, y, z, c, o) => P('h', w, h, [t, a, R], x, y, z, c, o);
  const X = (w, h, d, x, y, z, s, o) => ['x', w, h, d, x, y, z, s, o || {}];
  const RR = (w, h, r) => [[1, 1], [-1, 1], [-1, -1], [1, -1]].flatMap(([a, b], q) => times(5, i => { const t = (q * 90 + i * 22.5) * Math.PI / 180; return [a * (w / 2 - r) + Math.cos(t) * r, b * (h / 2 - r) + Math.sin(t) * r]; }));   // segi empat bucu bulat
  const part = (id, n, p, m, o) => Object.assign({ id, n, p, m }, o);
  const ON = ['#46e07c', 1], OFF = ['#2d3634', 0], AMB = ['#ffab1f', 1], RED = ['#ff4b3e', 1];
  function times(n, f) { return Array.from({ length: n }, (_, i) => f(i)); }
  const polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r], move = (m, x, y, z) => m.map(a => { const b = a.slice(); b[4] += x; b[5] += y; b[6] += z; return b; });

  /* ===================== Alat kecil yang dikongsi ===================== */
  // Susunan papan kekunci penuh: [huruf, x, baris, lebar] dalam unit kekunci
  const KB = IT.KB = [];
  const row = (r, x, s) => s.split(' ').forEach(t => { const [a, w] = t.split('~'), n = +(w || 1); if (a !== '_') KB.push([a === '.sp' ? '' : a, x, r, n]); x += n; });
  row(0, 0, 'Esc _ F1 F2 F3 F4 _~0.5 F5 F6 F7 F8 _~0.5 F9 F10 F11 F12 _~0.25 PrtSc ScrLk Pause'); row(1, 0, '` 1 2 3 4 5 6 7 8 9 0 - = Bksp~2 _~0.25 Ins Home PgUp _~0.25 Num / * -');
  row(2, 0, 'Tab~1.5 Q W E R T Y U I O P [ ] \\~1.5 _~0.25 Del End PgDn _~0.25 7 8 9 +'); row(3, 0, "Caps~1.75 A S D F G H J K L ; ' Enter~2.25 _~3.5 4 5 6 .sp");
  row(4, 0, 'Shift~2.25 Z X C V B N M , . / Shift~2.75 _~1.25 ↑ _~1.25 1 2 3 Enter'); row(5, 0, 'Ctrl~1.25 Win~1.25 Alt~1.25 .sp~6.25 Alt~1.25 Fn~1.25 Menu~1.25 Ctrl~1.25 _~0.25 ← ↓ → _~0.25 0~2 . .sp');
  const keys = (u, v, max, y, h, c, x0, z0) => KB.filter(k => k[1] + k[3] <= max + 0.01).map(([, x, r, n]) => K(n * u - 0.05, h, v - 0.05, x0 + (x + n / 2) * u, y, z0 + (r + 0.5) * v, c, { b: 0.05, m: 'plastik' }));
  const screwX = (x, y, z, r, o) => [S(r, 0.3, 'x', x, y, z, C.steel, Object.assign({ n: 14, b: 0.03 }, o)), S(r * 0.72, 0.12, 'x', x + 0.18, y, z, C.steel), K(0.05, r * 1.1, 0.06, x + 0.23, y, z, C.black, { b: 0 })];
  const screwZ = (x, y, z, r, c) => [L([[0, -0.06], [r, -0.06], [r, 0.02], [r * 0.7, 0.07], [0, 0.09]], 'z', x, y, z, c || C.steel), K(r * 1.15, r * 0.22, 0.05, x, y, z + 0.075, C.black, { b: 0, r: [0, 0, 35] }), K(r * 0.22, r * 1.15, 0.05, x, y, z + 0.075, C.black, { b: 0, r: [0, 0, 35] })];
  // Palam RJ45 menghala ke paksi (d = 1 atau -1) dengan but getah
  const rj = (axis, d, c, s = 1) => { const q = (a, b, e) => axis === 'x' ? [a, b, e] : [e, b, a], bx = (a, b, e, x, y, z, col, o) => K(...q(a, b, e), ...q(x, y, z), col, o); return [bx(0.8 * s, 0.44 * s, 0.46 * s, -0.1 * d * s, 0, 0, '#cfd8da', { m: 'licin', b: 0.03 }), bx(0.5 * s, 0.05 * s, 0.2 * s, -0.1 * d * s, 0.28 * s, 0, '#dfe6e8', { m: 'licin', b: 0.015, r: axis === 'x' ? [0, 0, -7 * d] : [7 * d, 0, 0] }), ...times(8, i => bx(0.2 * s, 0.04 * s, 0.025 * s, -0.38 * d * s, -0.2 * s, (-0.175 + i * 0.05) * s, C.gold, { b: 0 })), L([[0, -0.32], [0.27, -0.32], [0.27, -0.1], [0.19, 0.02], [0.16, 0.34], [0, 0.34]][d > 0 ? 'slice' : 'reverse']().map(([r, h]) => [r * s, h * s * d]), axis, ...q(0.62 * d * s, 0, 0), c, { m: 'getah', sm: 1 })]; };
  const fan = (R, n, axis, x, y, z, c, pitch) => times(n, i => { const a = i / n * 360, [u, v] = polar(R * 0.62, a * Math.PI / 180); return axis === 'x' ? K(0.05, R * 0.7, R * 0.62, x, y + u, z + v, c, { b: 0.02, r: [0, pitch, 0], rr: [a, 0, 0] }) : K(R * 0.7, R * 0.62, 0.05, x + u, y + v, z, c, { b: 0.02, r: [pitch, 0, 0], rr: [0, 0, a] }); });

  /* ===================== PC di atas meja ===================== */
  const KIT = {
    'Tetikus': () => [B(0.62, 0.42, 1.02, 0, 0.02, 0, C.dark, { q: 2.7 }), K(0.025, 0.3, 0.95, 0, 0.32, -0.55, C.black, { b: 0, r: [-14, 0, 0] }), S(0.17, 0.13, 'x', 0, 0.36, -0.58, C.black, { m: 'getah', n: 20 }), X(0.42, 0.16, 'y', 0, 0.447, 0.38, 'teks|WAU|#aab4b6')],
    'Papan kekunci': () => [E(RR(8.75, 3.02, 0.18), 0.3, 'y', 0, -0.02, 0, C.dark, { b: 0.08 }), ...keys(0.372, 0.45, 22.5, 0.2, 0.2, '#4a5255', -4.185, -1.35), X(8.37, 2.7, 'y', 0, 0.306, 0, 'kekunci', { q: 150 })],
    'Set kepala': () => [O(1.42, 0.09, 'z', 0, 1.75, 0, C.steel, { a: [2, 178] }), O(1.36, 0.17, 'z', 0, 1.8, 0, C.black, { a: [38, 142], m: 'kain' }), ...[-1, 1].flatMap(s => [K(0.14, 0.95, 0.3, s * 1.42, 1.45, 0, C.dark), S(0.82, 0.42, 'x', s * 1.4, 0.86, 0, C.dark, { b: 0.14 }), O(0.58, 0.23, 'x', s * 1.08, 0.86, 0, C.black, { m: 'kain' }), X(0.6, 0.24, s > 0 ? 'x' : '-x', s * 1.615, 0.86, 0, 'teks|WAU|#aab4b6')]), U([[-1.5, 0.75, 0.5], [-1.6, 0.42, 1.2], [-1.35, 0.3, 1.9], [-1, 0.32, 2.2]], 0.05, C.dark), B(0.17, 0.17, 0.27, -0.9, 0.33, 2.3, C.black, { m: 'kain' })],
    'Monitor': () => [E(RR(4.4, 2.7, 0.5), 0.14, 'y', 0, 0.07, 0, C.dark, { m: 'cat' }), K(0.95, 4.6, 0.26, 0, 2.4, -0.62, C.metal, { r: [-4, 0, 0], b: 0.08 }), S(0.36, 1.1, 'x', 0, 5.4, -0.62, C.dark), K(6.6, 3.9, 0.5, 0, 5.8, -0.36, C.black, { b: 0.2 }), E(RR(11.05, 6.5, 0.16), 0.34, 'z', 0, 5.95, 0, C.black, { b: 0.06 }), K(10.75, 0.42, 0.04, 0, 2.95, 0.17, C.dark, { b: 0.02 }), X(0.9, 0.2, 'z', 0, 2.96, 0.196, 'teks|WAU|#b9c2c4'), S(0.05, 0.03, 'z', 5.05, 2.95, 0.19, '#7fd0ff', { e: 1 })]
  };
  const SCR = [-6.4, 6.13, -2.415];
  function screen(p) { // isi skrin monitor mengikut keadaan sebenar
    if (!p.on) return [K(10.7, 5.92, 0.02, 0, 0, 0, '#0a0c0e', { b: 0, m: 'licin' })];
    return [K(10.7, 5.92, 0.02, 0, 0, 0, '#0a0c0e', { b: 0, m: 'licin' }), X(10.55, 5.78, 'z', 0, 0, 0.02, p.noVideo ? 'tiada' : 'desktop|' + (p.kit.Monitor ? 'warna' : p.stat ? 'amaran' : 'biasa'), { e: 1, g: 0.25 })];
  }
  const mug = (x, y, z, c) => [L([[0, 0], [0.62, 0], [0.7, 0.08], [0.72, 1.5], [0.64, 1.5], [0.62, 0.2], [0, 0.2]], 'y', x, y, z, c, { m: 'licin' }), L([[0, 1.18], [0.64, 1.18]], 'y', x, y, z, '#3a2114', { m: 'licin' }), O(0.42, 0.1, 'z', x + 0.82, y + 0.76, z, c, { m: 'licin', a: [-100, 100] })];
  const room = (deskW, z) => part('bilik', '', [0, 0, 0], [
    W(120, 80, 'z', 0, 20, -8.5, C.wall), W(90, 80, 'x', -38, 20, 36, C.wall), W(120, 90, 'y', 0, -14, 30, C.floor), K(120, 1.5, 0.22, 0, -13.25, -8.4, C.skirt, { m: 'cat' }),
    K(deskW, 0.62, z + 8.1, 0, -0.31, (z - 8.1) / 2, C.wood, { b: 0.05 }), ...[-1, 1].flatMap(s => [K(0.8, 13, 0.8, s * (deskW / 2 - 1.6), -7.2, z - 1.6, C.leg), K(0.8, 13, 0.8, s * (deskW / 2 - 1.6), -7.2, -6.6, C.leg), K(0.8, 0.8, z + 4.4, s * (deskW / 2 - 1.6), -1.05, (z - 8.2) / 2, C.leg)]), K(deskW - 4, 0.9, 0.5, 0, -1.1, -6.6, C.leg),
    ...mug(-18.4, 0, -4.4, C.teal)]);
  const PCV = { depan: [10, 17, 40, 1, 4, 0], dalam: [6, 9, 21, 6.4, 4.6, 0], belakang: [64, 15, 24, 11.6, 4.3, -2.2], alas: [4, 36, 26, 3, 1, 3], siap: [24, 24, 38, 7, 2.5, 0], dinding: [22, 10, 20, 14.6, 4, -5], skrin: [-6, 8, 25, -6, 5, 0] };
  const plate = (z0, z1, y0, y1) => K(0.1, y1 - y0, z1 - z0, 10.95, (y0 + y1) / 2, (z0 + z1) / 2, C.galv, { b: 0.012 });
  const usbA = (y, z, c) => [K(0.12, 0.54, 0.28, 11.0, y, z, C.steel, { b: 0.02 }), K(0.14, 0.46, 0.2, 11.0, y, z, C.black, { b: 0 }), K(0.15, 0.38, 0.07, 11.0, y, z - 0.04, c, { b: 0 })];
  // Panel belakang PC seperti menara ATX sebenar: perisai I/O, kipas ekzos, penutup slot dan ruang bekalan kuasa
  const rear = () => [
    plate(-3, -2.9, 0.38, 8.85), plate(0.6, 1.2, 0.38, 8.85), plate(-2.9, 0.6, 8.55, 8.85), plate(-1.75, -1.62, 4.75, 8.55), plate(-2.9, -1.75, 4.75, 4.95), plate(-1.62, 0.6, 4.75, 6.2), plate(-2.9, 0.6, 2.95, 3.14), plate(-2.9, 0.6, 0.38, 0.55), plate(-2.9, -2.72, 0.55, 2.95), plate(0.48, 0.6, 0.55, 2.95),
    X(1.95, 1.15, 'x', 11.004, 5.46, -0.51, 'sarang'),
    H(2.22, 2.35, 0.1, 'x', 1.03, 10.95, 7.375, -0.51, C.galv), H(2.2, 2.3, 0.55, 'x', 1.0, 10.6, 7.375, -0.51, C.black, { m: 'plastik' }), ...fan(0.98, 7, 'x', 10.62, 7.375, -0.51, '#3b4245', 34), S(0.34, 0.4, 'x', 10.6, 7.375, -0.51, C.black, { m: 'plastik' }), X(0.5, 0.5, 'x', 10.805, 7.375, -0.51, 'kipas'),
    ...[0.3, 0.54, 0.78, 1.0].map(r => O(r, 0.022, 'x', 11.04, 7.375, -0.51, C.steel, { m: 'krom' })), ...[45, 135].map(a => S(0.022, 2.7, 'y', 11.06, 7.375, -0.51, C.steel, { m: 'krom', r: [a, 0, 0], b: 0 })), ...[[-0.95, -0.95], [0.95, -0.95], [-0.95, 0.95], [0.95, 0.95]].map(([a, b]) => L([[0, -0.03], [0.1, -0.03], [0.09, 0.03], [0, 0.05]], 'x', 11.05, 7.375 + a, -0.51 + b, C.steel)),
    // Perisai I/O dan port
    K(0.05, 3.6, 1.15, 10.95, 6.75, -2.325, '#8d9598', { m: 'berus', b: 0.02 }), S(0.21, 0.08, 'x', 11, 8.2, -2.03, '#2f9a6a'), S(0.13, 0.1, 'x', 11, 8.2, -2.03, C.black), S(0.21, 0.08, 'x', 11, 8.2, -2.6, '#6b4fa0'), S(0.13, 0.1, 'x', 11, 8.2, -2.6, C.black),
    E(RR(0.46, 1.08, 0.13), 0.16, 'x', 11, 7.25, -2.42, C.steel, { b: 0.02 }), E(RR(0.34, 0.92, 0.1), 0.2, 'x', 11, 7.25, -2.42, C.blue, { b: 0.01 }), ...[-0.66, 0.66].map(a => S(0.09, 0.2, 'x', 11.05, 7.25 + a, -2.42, C.gold, { n: 6 })), ...times(15, i => S(0.022, 0.03, 'x', 11.1, 6.95 + (i % 5) * 0.15 + (i > 4 && i < 10 ? 0.05 : 0), -2.52 + Math.floor(i / 5) * 0.1, C.black, { b: 0 })),
    K(0.14, 0.56, 0.2, 11, 7.25, -1.94, C.steel, { b: 0.03 }), K(0.16, 0.44, 0.08, 11, 7.25, -1.94, C.black, { b: 0 }), ...usbA(6.42, -2.62, C.blue), ...usbA(6.42, -2.2, C.blue),
    K(0.16, 0.68, 0.72, 11, 5.72, -2.4, C.steel, { b: 0.02 }), K(0.18, 0.46, 0.5, 11, 5.66, -2.4, C.black, { b: 0 }), ...times(8, i => K(0.2, 0.05, 0.025, 11, 5.46, -2.575 + i * 0.05, C.gold, { b: 0 })), ...usbA(5.72, -1.9, C.black),
    ...[['#4fb3d9', -2.68], [C.green, -2.32], ['#d77a93', -1.96]].flatMap(([c, z]) => [S(0.14, 0.12, 'x', 11, 5.14, z, c), S(0.075, 0.14, 'x', 11, 5.14, z, C.black, { b: 0 })]),
    // Penutup slot pengembangan
    K(0.04, 1.6, 3.45, 10.9, 3.94, -1.15, '#2e3436', { b: 0 }), ...times(4, i => K(0.08, 0.32, 2.85, 10.95, 3.34 + i * 0.4, -1.4, C.steel, { b: 0.02, m: 'berus' })), ...times(4, i => X(2.3, 0.14, 'x', 10.995, 3.34 + i * 0.4, -1.5, 'lubang')), ...times(4, i => L([[0, -0.03], [0.12, -0.03], [0.1, 0.04], [0, 0.06]], 'x', 11, 3.34 + i * 0.4, 0.25, C.steel)), plate(0.05, 0.6, 3.14, 4.75)
  ];
  const psuBody = baru => [K(2.9, 2.32, 3.12, 0.1, 0, 0, '#3f474a', { m: 'cat', b: 0.04 }), X(1.75, 2.1, 'x', 1.556, 0, 0.6, 'sarang|#3f474a'), X(2.4, 1.5, 'z', 0.05, 0.05, 1.566, 'psu' + (baru ? '|baru' : '')), ...[[1, -1.42], [-1, -1.42], [1, 1.42], [-1, 1.42]].map(([y, z]) => L([[0, -0.03], [0.1, -0.03], [0.09, 0.03], [0, 0.05]], 'x', 1.58, y, z, C.steel)),
    E(RR(1.0, 0.86, 0.06), 0.1, 'x', 1.57, 0.15, -0.8, C.black, { b: 0.02 }), E([[-0.36, -0.28], [0.36, -0.28], [0.36, 0.14], [0.2, 0.3], [-0.2, 0.3], [-0.36, 0.14]], 0.05, 'x', 1.61, 0.15, -0.8, '#07090a', { b: 0 }), K(0.12, 0.24, 0.07, 1.64, 0.2, -0.8, C.steel, { b: 0.01 }), K(0.12, 0.24, 0.07, 1.64, 0.06, -0.98, C.steel, { b: 0.01 }), K(0.12, 0.24, 0.07, 1.64, 0.06, -0.62, C.steel, { b: 0.01 }),
    E(RR(0.36, 0.62, 0.04), 0.1, 'x', 1.57, -0.72, -0.8, C.black, { b: 0.02, r: [90, 0, 0] }), K(0.14, 0.22, 0.48, 1.62, -0.72, -0.8, C.black, { b: 0.04, r: [0, 0, 7] }), X(0.4, 0.16, 'x', 1.7, -0.72, -0.8, 'teks|I  O|#ffffff')];
  const ramStick = c => [K(0.07, 3.6, 1.05, 0, 0, 0, '#17402f', { m: 'pcb', b: 0.01 }), ...times(8, i => K(0.2, 0.34, 0.5, 0, -1.5 + i * 0.43, 0.12, C.chip, { b: 0.02 })), ...times(26, i => K(0.09, 0.09, 0.14, 0, -1.66 + i * 0.133, -0.46, C.gold, { b: 0 })), X(1.5, 0.36, 'x', 0.104, 0.5, 0.12, `label|WAU DDR4|8GB 3200|${c || '#f4f4ef'}`, { r: [90, 0, 0] })];
  const ssdBody = (cap, st) => [E(RR(2.1, 3, 0.1), 0.24, 'z', 0, 0, 0, '#30373a', { m: 'berus', b: 0.04 }), X(1.9, 1.95, 'z', 0, 0.3, 0.125, `ssd|${cap}|${st || ''}`), K(1.3, 0.1, 0.12, -0.1, -1.5, 0, C.black, { b: 0 })];
  const cell = [L([[0, -0.1], [0.4, -0.1], [0.46, -0.05], [0.46, 0.08], [0.42, 0.11], [0, 0.11]], 'z', 0, 0, 0, C.steel), X(0.62, 0.42, 'z', 0, 0.02, 0.113, 'teks|+ CR2032|#5b6467')];
  const plug13 = () => [E([[-0.6, -0.5], [0.6, -0.5], [0.66, -0.2], [0.56, 0.42], [0.44, 0.56], [-0.44, 0.56], [-0.56, 0.42], [-0.66, -0.2]], 0.42, 'z', 0, 0, -0.05, C.black, { b: 0.1 }), E([[-0.42, -0.4], [0.42, -0.4], [0.46, 0], [0.32, 0.4], [-0.32, 0.4], [-0.46, 0]], 0.36, 'z', 0, 0, 0.2, C.black, { b: 0.14 }), X(0.42, 0.2, 'z', 0, 0.08, 0.386, 'teks|13A|#8c979a'), L([[0, -0.3], [0.15, -0.3], [0.17, 0], [0.22, 0.3], [0, 0.3]], 'y', 0, -0.72, 0.05, C.black, { m: 'getah' }), ...times(3, i => O(0.17, 0.035, 'y', 0, -0.62 - i * 0.13, 0.05, C.black))];
  const facePlate = (w, extra) => [E(RR(w, w, 0.12), 0.18, 'z', 0, 0, 0, C.white, { m: 'licin', b: 0.05 }), ...screwZ(-w * 0.41, 0, 0.09, 0.09), ...screwZ(w * 0.41, 0, 0.09, 0.09), ...extra];
  const jackM = bad => facePlate(1.95, [K(0.92, 0.86, 0.06, 0, -0.08, 0.1, '#dfe0db', { b: 0.03 }), K(0.52, 0.48, 0.05, 0, -0.1, 0.12, '#0b0d0e', { b: 0 }), ...times(8, i => K(0.03, 0.16, 0.05, -0.175 + i * 0.05, 0.03, 0.125, C.gold, { b: 0 })), X(0.95, 0.24, 'z', 0, 0.62, 0.095, 'teks|DATA 14|#3a4446')].concat(bad ? [X(1.8, 1.8, 'z', 0, 0, 0.135, 'retak')] : []));

  function pc(w, id, extra, o) {
    const p = Object.assign({ on: true, kit: {}, cable: true, psu: true }, w.pcs[id]), link = w.pcs[id] && IT.pcNet(w, id).link, x = 6.25, bent = p.jackBad ? { rz: 24, y: -0.4, z: 0.3 } : {};
    const parts = [
      room(46, 11),
      part('rangka', '', [0, 0, 0], [K(9.4, 0.12, 4.2, x, 0.32, -0.9, C.dark, { m: 'cat', b: 0.03 }), K(9.6, 0.14, 4.25, x, 8.92, -0.9, C.dark, { m: 'cat', b: 0.04 }), K(9.4, 8.6, 0.1, x, 4.62, -2.95, C.galv, { b: 0.02 }), K(0.5, 8.75, 4.3, 1.35, 4.62, -0.88, C.black, { m: 'licin', b: 0.16, g: 0.32 }), X(3.3, 7.4, '-x', 1.09, 4.5, -0.88, 'sarang|#23282a'), K(0.1, 8.4, 4, 1.75, 4.62, -0.95, C.galv, { b: 0.01 }), K(2.6, 0.08, 1.4, 3.45, 0.62, -1.3, C.galv, { b: 0.02 }),
        ...[2.4, 10].flatMap(a => [-2.4, 0.6].map(b => S(0.4, 0.26, 'y', a, 0.13, b, C.black, { m: 'getah' }))), ...rear(), X(2.6, 1.7, 'y', 8.6, 8.996, -0.9, 'sarang'),
        S(0.12, 0.05, 'y', 4.95, 9, -0.6, '#4fb3d9'), S(0.06, 0.07, 'y', 4.95, 9, -0.6, C.black, { b: 0 }), S(0.12, 0.05, 'y', 4.95, 9, -1.1, '#d77a93'), S(0.06, 0.07, 'y', 4.95, 9, -1.1, C.black, { b: 0 })]),
      part('papan', '', [6.85, 5.85, -2.85], [K(7.5, 5.5, 0.1, 0, 0, 0, C.board, { b: 0.01 }), X(7.5, 5.5, 'z', 0, 0, 0.055, 'pcb', { g: 0.4, q: 130 }),
        ...[[2.55, 0.62], [1.7, 1.25], [0.72, 0.78], [-0.1, 0.62], [-0.55, 0.3]].map(([y, h]) => K(0.75, h, 1.02, 3.42, y - 0.02, 0.56, C.steel, { b: 0.03 })), ...times(8, i => K(0.07, 1.7, 0.62, 2.15 + i * 0.11, 1.0, 0.38, '#4a5356', { m: 'berus', b: 0.01 })), K(0.86, 1.7, 0.2, 2.53, 1.0, 0.16, '#4a5356', { m: 'berus' }), ...times(7, i => K(0.24, 0.62, 0.4, -1.0 + i * 0.3, 2.48, 0.25, '#4a5356', { m: 'berus', b: 0.02 })),
        ...times(6, i => S(0.13, 0.34, 'z', 1.75, -0.35 + i * 0.32, 0.22, i % 3 ? '#2a3033' : '#24406a')).flatMap(c => [c, S(0.11, 0.02, 'z', c[4], c[5], 0.4, C.steel, { b: 0 })]), ...times(4, i => S(0.13, 0.34, 'z', -1.4 + i * 0.32, -1.05, 0.22, '#2a3033')).flatMap(c => [c, S(0.11, 0.02, 'z', c[4], c[5], 0.4, C.steel, { b: 0 })]),
        K(1.15, 1.05, 0.2, -0.85, -1.98, 0.16, '#4a5356', { m: 'berus' }), ...times(5, i => K(0.08, 1.0, 0.14, -1.25 + i * 0.2, -1.98, 0.3, '#4a5356', { m: 'berus', b: 0.01 })), X(0.62, 0.24, 'z', -0.85, -1.98, 0.376, 'teks|WAU|#dfe5e5'),
        ...[[-1.5, 3.5, 1.65], [-2.05, 1.2, 2.8], [-2.45, 3.5, 1.65]].flatMap(([y, l, a]) => [K(l, 0.24, 0.42, a, y, 0.26, C.black, { b: 0.03 }), K(l - 0.3, 0.05, 0.02, a, y, 0.47, '#3d4649', { b: 0 })]), ...[-3.15, -2.5].map(a => K(0.24, 4.0, 0.36, a, 0.5, 0.23, C.black, { b: 0.03 })), ...[-3.15, -2.5].map(a => K(0.24, 0.26, 0.6, a, -1.55, 0.35, '#d6d8d4', { b: 0.04 })),
        K(0.24, 1.8, 0.5, -3.58, 0.9, 0.3, '#e6e6df', { b: 0.03 }), K(0.3, 1.7, 0.5, -3.58, 0.9, 0.75, C.black, { b: 0.03 }), ...times(6, i => U([[-3.58, 0.2 + i * 0.28, 0.9], [-3.95, 0.05 + i * 0.22, 1.3], [-4.35, -1.4 + i * 0.1, 0.9], [-4.2, -4.3, 0.5 + i * 0.08], [-1.5, -4.75 + i * 0.05, 0.5 + i * 0.12], [1.4, -4.6 + i * 0.1, 0.9 + i * 0.12]], 0.075, C.black, { m: 'getah' })), ...times(2, i => K(0.55, 0.26, 0.42, -3.1, -2.05 - i * 0.36, 0.26, i ? '#b3261e' : '#1f55a5', { b: 0.03 })),
        U([[-3.1, -2.05, 0.4], [-3.1, -2.1, 1.1], [-3.6, -3.4, 1.9], [-3.75, -5.1, 1.75], [-3.62, -5.08, 1.62]], 0.09, C.red, { m: 'getah' }), S(0.58, 0.16, 'z', -1.85, -1.55, 0.13, C.black), K(0.2, 0.2, 0.3, -1.85, -1.0, 0.2, C.steel, { b: 0.02 }),
        ...[[-3.6, 2.6], [3.0, -2.6], [-3.6, -2.6], [0, 2.62], [0.1, -2.6]].map(([a, b]) => L([[0, -0.02], [0.13, -0.02], [0.11, 0.05], [0, 0.07]], 'z', a, b, 0.08, C.steel))]),
      part('kipas', 'Kipas CPU', [6.9, 6.75, -1.75], [K(2.7, 2.7, 0.12, 0, 0, -0.92, C.black), S(0.55, 0.75, 'z', 0, 0, -0.5, '#b87446', { m: 'logam' }), ...times(36, i => { const [a, b] = polar(0.88, i / 36 * Math.PI * 2); return K(0.72, 0.035, 0.7, a, b, -0.48, '#aeb6b9', { m: 'berus', b: 0, r: [0, 0, i * 10] }); }), H(2.65, 2.65, 0.42, 'z', 1.2, 0, 0, 0.12, C.black, { m: 'plastik' }), ...fan(1.16, 7, 'z', 0, 0, 0.14, '#3b4245', 32), S(0.44, 0.38, 'z', 0, 0, 0.16, C.black), X(0.78, 0.78, 'z', 0, 0, 0.355, 'kipas'), ...[45, 135, 225, 315].flatMap(a => { const [u, v] = polar(1.68, a * Math.PI / 180); return [S(0.16, 0.9, 'z', u, v, -0.45, C.white), S(0.2, 0.12, 'z', u, v, 0.05, C.black)]; }), ...times(4, i => U([[1.2, -0.9 + i * 0.07, 0.1], [1.75, -1.2 + i * 0.07, -0.1], [2.0, -1.0 + i * 0.05, -0.75]], 0.032, [C.black, C.red, '#e0b020', C.blue][i]))]),
      part('ram1', 'RAM slot 1', [3.7, 6.35, -2.05], ramStick()),
      part('ram2', 'RAM slot 2', [4.35, 6.35, -2.05], ramStick()),
      part('klip', 'Klip slot 2', [4.35, 8.3, -2.3], [K(0.3, 0.3, 0.85, 0, 0, 0, C.white, { b: 0.05 }), K(0.26, 0.3, 0.22, 0, 0.14, 0.36, C.white, { b: 0.05 })]),
      part('psu', 'Bekalan kuasa', [9.4, 1.75, -1.1], psuBody()),
      part('ssd', 'SSD', [3.4, 2.25, -1.15], ssdBody(256, p.ssdBad ? 'rosak' : '')),
      part('cmos', 'Bateri CMOS', [5.0, 4.3, -2.58], cell),
      part('panel', 'Panel sisi', [x, 4.62, 1.27], [K(9.4, 8.56, 0.12, 0, 0, 0, '#3a4144', { m: 'cat', b: 0.04 }), K(0.12, 8.3, 0.3, 4.6, 0, -0.14, '#3a4144', { m: 'cat', b: 0.02 }), X(2.5, 2.5, 'z', 0.9, 1.9, 0.063, 'lubang'), X(3.4, 1.2, 'z', -2.6, -2.9, 0.063, 'lubang'), E(RR(0.42, 1.9, 0.2), 0.05, 'z', 4.1, 0, 0.05, '#1a1e20', { b: 0.02 }), X(1.95, 0.82, 'z', -3.35, 3.55, 0.068, 'aset|' + id)]),
      part('skru', 'Skru panel', [11.12, 4.62, 0.9], [3.75, -3.75].flatMap(y => screwX(0, y, 0, 0.26)), { at: [0.1, 3.75, 0] }),
      part('butang', 'Butang kuasa', [2.5, 9.0, -0.9], [S(0.4, 0.1, 'y', 0, 0.02, 0, C.white, { m: 'licin' }), O(0.46, 0.05, 'y', 0, 0.02, 0, C.white)], { tint: p.on ? ON : OFF }),
      part('usb', 'Port USB', [3.9, 9.0, -0.9], [-0.36, 0.36].flatMap(z => [K(0.62, 0.06, 0.32, 0, 0, z, C.steel, { b: 0.02 }), K(0.52, 0.08, 0.22, 0, 0, z, C.black, { b: 0 }), K(0.42, 0.09, 0.07, 0, 0, z - 0.04, C.blue, { b: 0 })])),
      part('kuasa', 'Kabel kuasa', [11.4, 1.9, -1.9], [E([[-0.43, -0.34], [0.43, -0.34], [0.43, 0.14], [0.22, 0.36], [-0.22, 0.36], [-0.43, 0.14]], 0.74, 'x', 0, 0, 0, C.black, { b: 0.05 }), E([[-0.34, -0.26], [0.34, -0.26], [0.34, 0.12], [0.18, 0.28], [-0.18, 0.28], [-0.34, 0.12]], 0.3, 'x', -0.4, 0, 0, C.dark, { b: 0.02 }), L([[0, 0.3], [0.3, 0.3], [0.26, 0.5], [0.17, 0.62], [0.16, 1.0], [0, 1.0]], 'x', 0, 0, 0, C.black, { m: 'getah', sm: 1 }), ...times(3, i => O(0.18, 0.035, 'x', 0.7 + i * 0.12, 0, 0, C.black)), X(0.5, 0.16, 'z', 0, 0.02, 0.434, 'teks|10A 250V|#8c979a')], { o: p.loose ? { x: 1.0, y: -0.16, rz: -17 } : {} }),
      part('lan', 'Kabel LAN', [11.45, 5.66, -2.4], p.cable ? rj('x', 1, C.blue) : [K(0.7, 0.44, 0.46, -0.1, 0, 0, '#cfd8da', { m: 'licin', b: 0.03 }), ...times(8, i => U([[0.2, 0.12 - i * 0.03, -0.16 + i * 0.045], [0.6, 0.1 - i * 0.05, -0.2 + i * 0.06], [0.95 - (i % 3) * 0.12, 0.25 - i * 0.09, -0.35 + i * 0.1]], 0.035, [C.orange, C.white, C.blue, C.green, C.white, C.brown, C.white, C.orange][i]))], { o: p.cable ? {} : { x: 0.6, rz: -12 } }),
      part('ledlan', '', [11.085, 5.98, -2.4], [K(0.03, 0.08, 0.14, 0, 0, -0.24, C.dark, { b: 0 }), K(0.03, 0.08, 0.14, 0, 0, 0.24, C.dark, { b: 0 })], { tint: link ? ON : OFF }),
      part('video', 'Kabel video', [11.55, 7.25, -2.42], [E(RR(0.36, 0.94, 0.1), 0.24, 'x', -0.42, 0, 0, C.steel, { b: 0.02 }), E(RR(0.58, 1.5, 0.16), 0.3, 'x', -0.2, 0, 0, C.blue, { b: 0.06 }), E(RR(0.5, 0.95, 0.16), 0.75, 'x', 0.15, 0, 0, C.blue, { b: 0.1 }), L([[0, 0.45], [0.23, 0.45], [0.18, 0.75], [0.16, 1.05], [0, 1.05]], 'x', 0, 0, 0, C.black, { m: 'getah', sm: 1 }), ...[-0.62, 0.62].flatMap(y => [S(0.1, 0.62, 'x', 0.1, y, 0, C.white, { n: 12 }), S(0.05, 0.3, 'x', -0.4, y, 0, C.steel)])], { o: p.noVideo ? { x: 0.7, rz: -11 } : {} }),
      part('jack', 'Soket LAN dinding', [14.2, 4.4, -8.4], jackM(p.jackBad), { o: bent }),
      part('lan2', '', [14.2, 4.3, -7.98], rj('z', 1, C.blue, 0.95), { o: bent }),
      part('soketkuasa', 'Suis dinding', [17.4, 4.4, -8.4], facePlate(2.2, [K(0.16, 0.3, 0.04, -0.12, 0.34, 0.09, C.black, { b: 0 }), E(RR(0.46, 0.66, 0.05), 0.12, 'z', 0.74, 0.62, 0.1, '#d8d9d4', { b: 0.02 }), K(0.34, 0.52, 0.12, 0.74, 0.62, 0.15, C.white, { m: 'licin', b: 0.04, r: [7, 0, 0] }), K(0.34, 0.1, 0.05, 0.74, 0.82, 0.21, C.red, { b: 0.01, r: [7, 0, 0] }), S(0.05, 0.04, 'z', 0.74, 0.14, 0.1, '#ff5a3c', { e: 1 }), X(0.5, 0.14, 'z', -0.62, 0.86, 0.095, 'teks|WAU 13A|#8c979a')])),
      part('palam', '', [17.28, 4.22, -8.0], plug13()),
      part('Monitor', 'Monitor', [-6.4, 0, -2.6], KIT.Monitor()),
      part('skrin', '', SCR, screen(p)),
      part('Papan kekunci', 'Papan kekunci', [-6.6, 0.2, 3.2], KIT['Papan kekunci'](), p.kit['Papan kekunci'] ? { r: [0, 0, 3] } : {}),
      part('Tetikus', 'Tetikus', [-0.7, 0.4, 3.4], KIT.Tetikus()),
      part('Set kepala', 'Set kepala', [-15.6, 0.02, 1.6], KIT['Set kepala'](), { r: [0, 24, 0] })
    ];
    if (p.jackBad) parts.push(part('wayar', '', [14.2, 4.4, -8.3], times(8, i => U([[-0.35 + i * 0.1, 0.5, 0], [-0.5 + i * 0.14, 1.15, 0.2 + (i % 3) * 0.12], [-0.3 + i * 0.12, 1.5, -0.15]], 0.045, [C.orange, C.white, C.green, C.blue, C.white, C.green, C.white, C.brown][i]))));
    if (p.hot) parts.push(part('habuk', 'Habuk', [6.9, 6.75, -1.35], times(34, i => { const [a, b] = polar(0.15 + (i * 0.618 % 1) * 1.05, i * 2.4); return B(0.18 + (i % 4) * 0.07, 0.13 + (i % 3) * 0.05, 0.1, a, b, 0.02 + (i % 3) * 0.05, ['#8d8a82', '#a3a097', '#787570'][i % 3], { m: 'kain', r: [0, 0, i * 47] }); })));
    if (extra) parts.push(part('alas', '', [4.6, 0.04, 6.6], [E(RR(7.4, 4.4, 0.2), 0.07, 'y', 0, 0, 0, C.teal, { m: 'getah', b: 0.02 }), X(7.2, 4.2, 'y', 0, 0.037, 0, 'alas', { g: 0.8 })]), ...extra);
    return { parts, r: 25, c: [2, 2, 0], views: PCV, bg: '#e2dfd3', cables: [
      { a: 'kuasa', ao: [0.98, 0, 0], da: [2.4, -0.7, 0.3], b: 'palam', bo: [0, -1.0, 0.05], db: [-0.1, -2.6, 0.6], c: C.black, r: 0.15 },
      { a: 'lan', ao: [0.9, 0, 0], da: [1.8, -0.5, 0.2], b: 'lan2', bo: [0, 0, 0.9], db: [0, -1.1, 2], c: C.blue, r: 0.11, on: (o && o.cable) || 'lan', m: 'plastik' },
      { a: 'video', ao: [1.0, 0, 0], da: [2.2, 0.8, -1.6], b: 'Monitor', bo: [0, 5, -0.6], db: [4, -1, -3], c: C.black, r: 0.15 }
    ] };
  }
  const NEW = (m, n, pos, o) => part('baru', n, pos || [4.6, 0.3, 6.6], m, o);
  const LIVE = 'Kuasa masih bersambung. Cabut kabel kuasa dahulu.';
  const inside = ['kipas', 'ram1', 'ram2', 'klip', 'psu', 'ssd', 'cmos', 'habuk', 'panel', 'skru'].reduce((o, k) => { o[k] = LIVE; return o; }, {});
  const open = () => [
    { p: 'kuasa', t: 'Cabut kabel kuasa', v: 'belakang', f: [['kuasa', { x: 1.7, y: -0.5, rz: -14 }], ['butang', { tint: OFF }], ['ledlan', { tint: OFF }]], no: inside },
    { p: 'skru', t: 'Buka skru panel sisi', h: 'x', v: 'belakang', f: [['skru', { x: 1.6, hide: true }]] },
    { p: 'panel', t: 'Tanggalkan panel sisi', v: 'dalam', f: [['panel', { x: 11.6, y: -4.5, z: 5.4, rx: -90 }]] }
  ];
  const shut = on => [
    { p: 'panel', t: 'Pasang semula panel dan skru', v: 'siap', f: [['panel', { x: 0, y: 0, z: 0, rx: 0 }], ['skru', { x: 0, show: true }]], no: { kuasa: 'Tutup panel dahulu sebelum menyambung kuasa.' } },
    { p: 'kuasa', t: 'Sambung semula kabel kuasa', v: 'belakang', f: [['kuasa', { x: 0, y: 0, rz: 0 }]] },
    { p: 'butang', t: on || 'Hidupkan PC dan lihat lampunya', v: 'depan', f: [['butang', { tint: ON }], ['ledlan', { tint: ON }]] }
  ];
  const strap = { p: 'gelang', t: 'Pakai gelang antistatik', v: 'alas', f: [['gelang', { y: 3, z: 6, hide: true }]], no: Object.assign({ baru: 'Pakai gelang antistatik dahulu. Elektrik statik boleh merosakkan cip.' }, inside) };
  const gelang = part('gelang', 'Gelang antistatik', [0.2, 0.3, 7.4], [L([[0.78, -0.24], [0.84, -0.24], [0.86, 0.24], [0.8, 0.24], [0.78, -0.24]], 'y', 0, 0, 0, C.blue, { m: 'kain', n: 48 }), K(0.5, 0.42, 0.14, 0, 0, 0.88, C.steel, { b: 0.05 }), S(0.12, 0.14, 'z', 0, 0, 0.98, C.black), U(times(40, i => [0.1 + Math.cos(i * 1.05) * 0.13 - i * 0.045, -0.12 + Math.sin(i * 1.05) * 0.13, 1.15 + i * 0.012]), 0.035, C.black, { n: 3 }), K(0.5, 0.16, 0.2, -1.95, -0.2, 1.62, C.red, { b: 0.04 })]);
  const wireOn = [['ledlan', { tint: ON }]];

  K3['pc.plug'] = (w, p) => ({ scene: pc(w, p), steps: [
    { p: 'kuasa', t: 'Tolak kabel kuasa sehingga rapat', v: 'belakang', f: [['kuasa', { x: 0, y: 0, rz: 0 }]], no: { psu: 'Belum tentu rosak. Kabelnya longgar.', panel: 'Tidak perlu buka PC. Lihat kabel kuasa di belakang.' } },
    { p: 'soketkuasa', t: 'Pastikan suis dinding hidup', v: 'dinding' },
    { p: 'butang', t: 'Tekan butang kuasa', v: 'depan', f: w.pcs[p].psu ? [['butang', { tint: ON }], ['ledlan', { tint: ON }]] : [] }] });
  K3['pc.video'] = (w, p) => ({ scene: pc(w, p), steps: [
    { p: 'video', t: 'Tolak kabel video sehingga rapat', v: 'belakang', f: [['video', { x: 0, rz: 0 }]] },
    { p: 'video', t: 'Ketatkan dua skru kabel video', h: 'none', v: 'belakang' },
    { p: 'Monitor', t: 'Semak gambar pada monitor', v: 'skrin', f: [['skrin', { hide: true }], ['skrinok', { show: true }]] }], more: [part('skrinok', '', SCR, screen({ on: true, kit: {} }), { hide: true })] });
  const tin = part('tin', 'Tin udara termampat', [4.4, 0.08, 6.6], [L([[0, 0], [0.86, 0], [0.9, 0.05], [0.9, 0.12], [0.86, 0.16], [0.86, 3.3], [0.9, 3.36], [0.88, 3.46], [0.62, 3.72], [0.4, 3.82], [0.3, 3.84], [0, 3.84]], 'y', 0, 0, 0, C.red, { m: 'licin' }), S(0.868, 1.5, 'y', 0, 1.9, 0, C.white, { m: 'licin', b: 0.01 }), S(0.872, 0.22, 'y', 0, 2.3, 0, C.tape, { m: 'licin', b: 0.01 }), L([[0.62, 3.6], [0.9, 3.42]], 'y', 0, 0, 0, C.steel), S(0.24, 0.3, 'y', 0, 3.95, 0, C.white), K(0.3, 0.26, 0.62, 0, 4.18, 0.08, C.white, { b: 0.06 }), K(0.22, 0.6, 0.1, 0, 3.98, -0.38, C.white, { b: 0.04, r: [-18, 0, 0] }), S(0.045, 2.0, 'z', 0, 4.2, 1.35, C.orange, { b: 0 }), X(1.0, 0.5, 'z', 0, 1.78, 0.905, 'teks|UDARA|#b3261e')]);
  K3['pc.fan'] = (w, p) => ({ scene: pc(w, p, [tin]), steps: [...open(),
    { p: 'tin', t: 'Ambil tin udara termampat', v: 'alas', f: [['tin', { x: 2.5, y: 2.4, z: -3.4, ry: 180 }]] },
    { p: w.pcs[p].hot ? ['habuk', 'kipas'] : 'kipas', t: 'Tiup habuk keluar', h: true, v: 'dalam', f: [['habuk', { y: 3, z: 5, hide: true }], ['tin', { x: 0, y: 0, z: 0, ry: 0 }]].slice(w.pcs[p].hot ? 0 : 1) }, ...shut('Hidupkan PC dan dengar kipasnya')] });
  K3['pc.ram'] = (w, p) => ({ scene: pc(w, p, [gelang, NEW(ramStick('#ffd23f'), 'RAM baharu 16 GB', [4.8, 0.2, 6.6], { r: [0, 0, 90] })]), steps: [...open(), strap,
    { p: 'klip', t: 'Buka klip slot 2', v: 'dalam', f: [['klip', { y: 0.3, rx: 28 }]], no: { ram1: 'Slot 1 masih elok. Ralat memori datang daripada slot 2.', ram2: 'Buka klipnya dahulu, jangan tarik paksa.' } },
    { p: 'ram2', t: 'Tarik keluar RAM slot 2', v: 'dalam', f: [['ram2', { z: 6, hide: true }]], no: { ram1: 'Slot 1 masih elok. Ralat memori datang daripada slot 2.' } },
    { p: 'baru', t: 'Pasang RAM baharu ke slot 2', v: 'dalam', f: [['baru', { x: -0.45, y: 6.15, z: -8.65, rz: -90 }], ['klip', { y: 0, rx: 0 }]] }, ...shut('Hidupkan PC dan lihat ujian memori')] });
  K3['pc.psu'] = (w, p) => ({ scene: pc(w, p, [NEW(psuBody(true), 'Bekalan kuasa baharu', [4.6, 1.25, 6.6])]), steps: [...open(),
    { p: 'psu', t: 'Tanggalkan sambungan bekalan kuasa lama', h: 'none', v: 'dalam', no: { baru: 'Keluarkan unit lama dahulu.' } },
    { p: 'psu', t: 'Tarik keluar unit lama', v: 'dalam', f: [['psu', { z: 8, hide: true }]] },
    { p: 'baru', t: 'Pasang bekalan kuasa baharu', v: 'dalam', f: [['baru', { x: 4.8, y: 0.5, z: -7.7 }]] }, ...shut()] });
  K3['pc.ssd'] = (w, p) => ({ scene: pc(w, p, [gelang, NEW(ssdBody(512, 'baru'), 'SSD baharu 512 GB', [4.8, 0.22, 6.6], { r: [-90, 0, 0] })]), steps: [
    { p: 'baru', t: 'Klon data ke SSD baharu melalui USB', h: 'none', v: 'alas', no: { kuasa: 'Klon data dahulu. Selepas dibuka, SSD lama mungkin tidak hidup lagi.', ssd: 'Klon data dahulu.' } }, ...open(), strap,
    { p: 'ssd', t: 'Tanggalkan SSD lama', v: 'dalam', f: [['ssd', { z: 7, hide: true }]] },
    { p: 'baru', t: 'Pasang SSD baharu', v: 'dalam', f: [['baru', { x: -1.4, y: 2.03, z: -7.75, rx: 90 }]] }, ...shut('Hidupkan PC dan semak data')] });
  K3['pc.cmos'] = (w, p) => ({ scene: pc(w, p, [gelang, NEW(cell, 'Bateri CMOS baharu', [4.8, 0.2, 6.6], { r: [-90, 0, 0] })]), steps: [...open(), strap,
    { p: 'cmos', t: 'Cungkil keluar bateri CMOS lama', v: 'dalam', f: [['cmos', { z: 6, hide: true }]] },
    { p: 'baru', t: 'Tekan bateri baharu, sisi rata ke atas', v: 'dalam', f: [['baru', { x: 0.2, y: 4.1, z: -9.18, rx: 90 }]] }, ...shut('Hidupkan PC dan lihat jamnya')] });
  K3['pc.cable'] = (w, p) => ({ scene: pc(w, p, [part('gelung', 'Kabel LAN baharu', [4.4, 0.18, 6.6], [...times(5, i => O(1.32 - (i % 3) * 0.13, 0.11, 'y', 0.02 * i, 0.03 + i * 0.09, 0.015 * i, C.tape, { m: 'plastik' })), O(0.24, 0.05, 'x', 1.2, 0.2, 0, C.black), ...move(rj('x', -1, C.tape), 2.1, 0.12, 0.75), ...move(rj('x', -1, C.tape), 2.1, 0.12, -0.75), U([[1.55, 0.1, 0.75], [0.9, 0.1, 1.05], [0.2, 0.12, 1.2]], 0.11, C.tape), U([[1.55, 0.1, -0.75], [0.9, 0.1, -1.05], [0.2, 0.12, -1.2]], 0.11, C.tape)]), part('port', 'Port LAN', [11.0, 5.66, -2.4], [K(0.17, 0.5, 0.54, 0, 0, 0, '#0b0d0e', { b: 0 })]), part('hujung', '', [11.45, 5.66, -2.4], rj('x', 1, C.tape), { hide: true, o: { x: 2 } }), part('hujung2', '', [14.2, 4.3, -7.98], rj('z', 1, C.tape, 0.95), { hide: true, o: { z: 1.6 } })]), wire: true, steps: [
    { p: 'lan', t: 'Cabut kabel lama daripada PC', v: 'belakang', f: [['lan', { x: 2.4 }], ['ledlan', { tint: OFF }]] },
    { p: 'jack', t: 'Cabut hujung yang satu lagi daripada dinding', v: 'dinding', f: [['lan', { y: -8, hide: true }], ['lan2', { z: 2, y: -5, hide: true }]] },
    { p: 'gelung', t: 'Ambil kabel LAN baharu', v: 'alas', f: [['gelung', { y: 3, hide: true }], ['hujung', { show: true }], ['hujung2', { show: true }]] },
    { p: 'jack', t: 'Cucuk kabel baharu ke soket dinding', v: 'dinding', f: [['hujung2', { z: 0 }]] },
    { p: ['port', 'hujung'], t: 'Cucuk hujung satu lagi ke PC sehingga berbunyi klik', v: 'belakang', f: [['hujung', { x: 0 }]].concat(w.pcs[p].jackBad ? [] : wireOn) }] });
  const kit = (k, from, to, last) => (w, p) => ({ scene: pc(w, p, [NEW(KIT[k](), k + ' baharu', from)]), steps: [
    { p: k, t: `Cabut dan alihkan ${k.toLowerCase()} lama`, v: 'depan', f: [[k, { z: 12, hide: true }]], no: { baru: 'Alihkan yang lama dahulu.' } },
    { p: 'baru', t: `Letakkan ${k.toLowerCase()} baharu`, v: 'depan', f: [['baru', to]] },
    { p: 'usb', t: last, v: 'siap', f: [] }] });
  K3['kit.Tetikus'] = kit('Tetikus', [4.6, 0.48, 6.6], { x: -5.3, y: -0.08, z: -3.2 }, 'Cucuk kabelnya ke port USB dan uji klik');
  K3['kit.Papan kekunci'] = kit('Papan kekunci', [5.4, 0.28, 6.6], { x: -12, y: -0.08, z: -3.4 }, 'Cucuk kabelnya ke port USB dan uji semua huruf');
  K3['kit.Set kepala'] = kit('Set kepala', [4.6, 0.1, 6.6], { x: -20.2, y: -0.08, z: -5 }, 'Cucuk kabelnya ke port USB dan uji mikrofon');
  K3['kit.Monitor'] = (w, p) => ({ scene: pc(w, p, [NEW(KIT.Monitor(), 'Monitor baharu', [5, 0.1, 7]), part('skrinok', '', SCR, screen({ on: true, kit: {} }), { hide: true })]), steps: [
    { p: 'video', t: 'Cabut kabel video', v: 'belakang', f: [['video', { x: 1.6 }], ['skrin', { hide: true }]], no: { Monitor: 'Cabut kabel videonya dahulu.' } },
    { p: 'Monitor', t: 'Alihkan monitor lama', v: 'depan', f: [['Monitor', { x: -22, z: 4 }]] },
    { p: 'baru', t: 'Letakkan monitor baharu', v: 'depan', f: [['baru', { x: -11.4, y: -0.1, z: -9.6 }]] },
    { p: 'video', t: 'Sambung kabel video dan semak gambar', v: 'depan', f: [['video', { x: 0, rz: 0 }], ['skrinok', { show: true }]] }] });

  /* ===================== Soket LAN dinding (dekat) ===================== */
  const T568B = [['Putih jingga', C.orange, 1], ['Jingga', C.orange], ['Putih hijau', C.green, 1], ['Biru', C.blue], ['Putih biru', C.blue, 1], ['Hijau', C.green], ['Putih coklat', C.brown, 1], ['Coklat', C.brown]];
  K3['pc.jack'] = (w, p) => {
    const seat = [4, 1, 6, 3, 0, 7, 2, 5], n = +String(p).slice(-2) || 0;   // susunan wayar terbiar, berbeza mengikut PC
    const wires = T568B.map(([nm, c, s], i) => part('w' + (i + 1), 'Wayar ' + nm.toLowerCase(), [-6.3 + ((seat[i] + n) % 8) * 1.8, 11.2 + ((seat[i] + n) % 2) * 0.9, 1.6], [S(0.21, 1.7, 'y', 0, 0, 0, s ? '#f2f2ee' : c, { b: 0.02 }), S(0.09, 0.55, 'y', 0, -1.05, 0, '#c77f3d', { m: 'logam' })].concat(s ? times(4, k => S(0.216, 0.17, 'y', 0, 0.62 - k * 0.4, 0, c, { b: 0, r: [0, 0, 14] })) : []), { hide: true }));
    const cover = extra => [E(RR(9, 9, 0.55), 0.42, 'z', 0, 0, 0, C.white, { m: 'licin', b: 0.14 }), K(3.4, 3.1, 0.14, 0, 0, 0.18, '#dcddd8', { b: 0.05 }), K(2.5, 2.2, 0.1, 0, -0.1, 0.23, '#0b0d0e', { b: 0 }), ...times(8, i => K(0.12, 0.7, 0.1, -0.84 + i * 0.24, 0.6, 0.25, C.gold, { b: 0.02 })), K(0.8, 0.35, 0.1, 0, -1.2, 0.235, '#0b0d0e', { b: 0 }), ...extra];
    return {
      scene: {
        r: 17, c: [0, 7, 0], bg: '#e2dfd3', views: { depan: [0, 6, 29, 0, 7.5, 0], dekat: [-8, 14, 25, 0, 7.6, 0.6], bawah: [10, 20, 27, 1, 5, 2] },
        parts: [
          part('dinding', '', [0, 0, 0], [W(80, 60, 'z', 0, 10, 0, C.wall), W(80, 40, 'y', 0, -3, 18, C.floor), K(80, 1.2, 0.4, 0, -2.4, 0.2, C.skirt, { m: 'cat' }), E(RR(24, 7, 0.4), 0.5, 'y', 0, -2.7, 6, C.teal, { m: 'getah', b: 0.08 }), X(23, 6.4, 'y', 0, -2.44, 6, 'alas', { g: 0.8 })]),
          part('lubang', '', [0, 9, 0], [H(7.6, 7.6, 0.24, 'z', 2.9, 0, 0, 0.12, C.galv), K(6, 6, 0.06, 0, 0, 0.03, '#17191a', { b: 0 }), ...[-3.3, 3.3].map(x => S(0.34, 0.14, 'z', x, 0, 0.26, C.gold))]),
          part('plat', 'Plat pecah', [0, 9, 0.45], cover([X(8.6, 8.6, 'z', 0, 0, 0.29, 'retak'), X(3, 0.7, 'z', 0, 3.0, 0.216, 'teks|DATA 14|#3a4446')]), { r: [0, 0, 11] }),
          part('skru', 'Skru plat', [0, 9, 0.72], [-3.5, 3.5].flatMap(x => screwZ(x, 0, 0, 0.42)), { r: [0, 0, 11], at: [3.5, 0, 0.1] }),
          part('lama', 'Modul soket pecah', [0, 9, 0.75], [K(3.4, 3, 1.3, 0, 0, 0, '#c9c6b8'), K(2.5, 2.1, 0.05, 0, -0.1, 0.65, '#0b0d0e', { b: 0 }), X(3.2, 2.8, 'z', 0, 0, 0.69, 'retak'), ...times(4, i => K(0.36, 0.5, 0.8, -1.2 + i * 0.8, 1.6, -0.1, '#c9c6b8', { b: 0.04 }))], { hide: true, r: [0, 0, 11], o: { z: -0.9 } }),
          part('modul', 'Modul baharu', [0, 5.3, 1.6], [K(15.4, 1.6, 1.5, 0, -0.1, 0, '#e4e4dd', { b: 0.08 }), X(14.4, 1.25, 'z', 0, -0.16, 0.757, 't568'), ...times(8, i => [-0.42, 0.42].flatMap(a => [K(0.42, 1.15, 1.2, -6.3 + i * 1.8 + a, 1.15, 0, '#f1f1ec', { b: 0.06 })])).flat(), ...times(8, i => K(0.3, 0.9, 0.12, -6.3 + i * 1.8, 0.95, 0.2, C.gold, { b: 0.02 }))], { hide: true }),
          part('baru', 'Plat baharu', [-7.4, -2.1, 6], cover([X(3, 0.7, 'z', 0, 3.0, 0.216, 'teks|DATA 14|#3a4446'), ...screwZ(-3.5, 0, 0.22, 0.4), ...screwZ(3.5, 0, 0.22, 0.4)]), { r: [-90, 0, 0] }),
          part('penguji', 'Penguji kabel', [6.6, -2.05, 6], [E(RR(4, 5.4, 0.6), 0.85, 'y', 0, 0, 0, C.tape, { b: 0.16 }), E(RR(3.4, 4.7, 0.4), 0.12, 'y', 0, 0.4, 0, C.dark, { b: 0.03 }), X(3.2, 1.7, 'y', 0, 0.466, -1.1, 'uji'), S(0.55, 0.16, 'y', 0, 0.5, 1.4, C.red), K(1.1, 0.5, 0.2, 0, 0, -2.75, '#0b0d0e', { b: 0 })]),
          part('ledok', '', [6.6, -1.56, 6], times(8, i => S(0.13, 0.08, 'y', -1.4 + i * 0.4, 0, -0.35, C.dark)), { tint: OFF }), ...wires
        ],
        cables: T568B.map(([, c, s], i) => ({ a: [(i - 3.5) * 0.22, 11.4, 0.1], da: [0, 1.0, 1.4], b: 'w' + (i + 1), bo: [0, 0.8, 0], db: [0, 1.5, 0], c: s ? '#e9e8e2' : c, r: 0.15, m: 'plastik' }))
      },
      steps: [
        { p: 'skru', t: 'Buka dua skru plat', h: 'none', v: 'depan', f: [['skru', { z: 2.5, hide: true }]] },
        { p: 'plat', t: 'Tanggalkan plat yang pecah', v: 'depan', f: [['plat', { y: -14, z: 6, hide: true }], ['lama', { show: true, z: 0 }]] },
        { p: 'lama', t: 'Potong wayar daripada modul lama', v: 'dekat', f: [['lama', { y: -12, z: 5, hide: true }], ['modul', { show: true }], ...wires.map(x => [x.id, { show: true }])] },
        ...T568B.map(([nm], i) => ({ p: 'w' + (i + 1), t: `Slot ${i + 1}: ${nm.toLowerCase()}`, v: 'dekat', f: [['w' + (i + 1), { x: -6.3 + i * 1.8 - wires[i].p[0], y: 7.4 - wires[i].p[1], z: 0.2 }]], wrong: `Bukan yang itu. Slot ${i + 1} memerlukan ${nm.toLowerCase()}. Lihat tanda warna pada modul.` })),
        { p: 'modul', t: 'Tekan modul sehingga semua wayar terkunci', h: 'none', v: 'dekat', f: [['modul', { z: -1.2, y: 3, hide: true }], ...wires.map(x => [x.id, { hide: true }])] },
        { p: 'baru', t: 'Pasang plat baharu', v: 'depan', f: [['baru', { x: 7.4, y: 11.1, z: -5.55, rx: 90 }]] },
        { p: 'penguji', t: 'Uji kelapan-lapan wayar', v: 'bawah', f: [['ledok', { tint: ON }]] }]
    };
  };

  /* ===================== Laptop dan telefon ===================== */
  const SL = 16, top = z => 0.5 + (3.4 - z) * Math.tan(SL * Math.PI / 180), on = (z, k = 0) => top(z) + k;   // muka telefon condong 16 darjah
  const telBody = c => [E([[-3.4, 0.12], [3.3, 0], [3.42, 0.12], [3.42, 0.42], [3.3, 0.5], [-3.1, top(-3.1)], [-3.4, top(-3.1) - 0.2]], 7.2, 'x', 0, 0, 0, c, { b: 0.14 }), E(RR(1.7, 6.2, 0.5), 0.05, 'y', -2.42, on(0.05), 0.05, C.black, { r: [SL, 0, 0], b: 0.02 }),
    ...times(12, i => { const z = 0.22 + Math.floor(i / 3) * 0.78; return E(RR(0.78, 0.56, 0.12), 0.2, 'y', -0.42 + (i % 3) * 0.98, on(z, 0.06), z, '#e6e8e6', { r: [SL, 0, 0], b: 0.05 }); }), X(2.94, 3.25, 'y', 0.56, on(1.39, 0.175), 1.39, 'dail', { r: [SL, 0, 0] }),
    ...times(4, i => { const z = 0.22 + i * 0.78; return E(RR(0.7, 0.5, 0.12), 0.18, 'y', 2.78, on(z, 0.05), z, [C.red, '#59676b', '#59676b', C.green][i], { r: [SL, 0, 0], b: 0.05 }); }), ...times(4, i => E(RR(0.62, 0.26, 0.08), 0.12, 'y', 0 + i * 0.82, on(-0.36, 0.05), -0.36, '#59676b', { r: [SL, 0, 0], b: 0.03 }))];
  const telScreen = (num, st) => [E(RR(4.3, 2.35, 0.2), 0.22, 'y', 0, 0, 0, C.black, { m: 'licin', b: 0.05 }), X(3.7, 1.75, 'y', 0, 0.115, 0, `tel|${num}|${st || ''}`, { e: st === 'x' ? 0 : 1, g: 0.2 })];
  const handset = () => [U([[0, 0.02, -2.5], [0, 0.42, -1.5], [0, 0.55, 0], [0, 0.42, 1.5], [0, 0.02, 2.5]], 0.42, C.black, { k: 16 }), B(0.66, 0.42, 0.86, 0, -0.06, -2.45, C.black, { q: 3 }), B(0.66, 0.42, 0.86, 0, -0.06, 2.45, C.black, { q: 3 }), X(0.8, 0.2, 'y', 0, 0.975, 0, 'teks|WAU|#8c979a')];
  const rj9 = (x, y, z, c) => [K(0.7, 0.32, 0.36, x, y, z, c, { m: 'licin', b: 0.03 }), S(0.13, 0.4, 'x', x - 0.5, y, z, C.black, { m: 'getah' })];
  function phoneParts(e, x, z, live, num) {
    return [
      part('telefon', 'Telefon meja', [x, 0.02, z], telBody(C.dark)),
      part('skrin', 'Skrin telefon', [x + 1.2, 2.1, z - 1.75], [E(RR(4.3, 2.35, 0.2), 0.22, 'y', 0, 0, 0, C.black, { m: 'licin', b: 0.05 })].concat(e.hw ? [] : [X(3.9, 2, 'y', 0.1, 0.13, 0, 'retak')]), { r: [SL, 0, 0] }),
      part('paparan', '', [x + 1.2, 2.1, z - 1.75], [X(3.7, 1.75, 'y', 0, 0.12, 0, 'tel|' + (num || 100), { g: 0.2 })], { r: [SL, 0, 0], tint: live ? ['#7fd0d6', 1] : ['#15201f', 0] }),
      part('gagang', 'Gagang', [x - 2.42, 1.98, z + 0.05], handset(), { r: [SL, 0, 0] }),
      part('kabel', 'Kabel rangkaian', [x + 1.4, 0.62, z - 3.75], rj('z', -1, C.blue))
    ];
  }
  const PHV = { depan: [-14, 38, 25, 0, 0.6, 1], sisi: [-58, 26, 22, -2, 0.8, 1.5], belakang: [152, 34, 24, 1, 0.8, -3], alas: [22, 40, 27, 4, 0, 3] };
  const phone = (w, n, extra) => { const e = w.ext[n], live = IT.powered(w, 'TEL-' + n) && e.hw; return { r: 18, c: [2, 0, 0], bg: '#e2dfd3', views: PHV, parts: [part('bilik', '', [0, 0, 0], [K(46, 0.62, 24, 0, -0.31, 1, C.wood, { b: 0.05 }), W(120, 70, 'y', 0, -14, 10, C.floor), K(8.2, 0.06, 10.6, -13, 0.03, 3, '#f7f6f0', { m: 'kertas', b: 0, r: [0, 5, 0] }), X(8, 10.4, 'y', -13, 0.065, 3, 'nota', { r: [0, 5, 0], g: 0.9, q: 90 }), S(0.13, 5.6, 'z', -8.2, 0.14, 3.4, C.teal, { r: [0, 24, 0] }), L([[0, 0], [0.13, 0], [0.02, 0.5], [0, 0.5]], 'z', -7.06, 0.14, 5.96, C.steel, { r: [0, 24, 0] }), ...mug(-13, 0, -6.4, C.teal)]), ...phoneParts(e, 0, 0, live, n), part('kord', 'Kord gagang', [-3.75, 0.42, 2.3], rj9(0, 0, 0, e.cordBad ? '#c9a5a0' : '#cfd8da').concat(e.cordBad ? times(4, i => U([[-0.62, 0, 0], [-0.9, 0.1 + i * 0.05, -0.1 + i * 0.09], [-1.1 - (i % 2) * 0.15, 0.3 + i * 0.03, -0.24 + i * 0.16]], 0.04, [C.red, C.green, C.tape, C.black][i])) : [])), ...(extra || [])], cables: [e.cordBad ? { a: [-5.4, 0.35, 3.4], da: [-0.6, 0.1, 0.9], b: 'gagang', bo: [0, -0.1, 3.25], db: [-0.8, -0.9, 2.0], c: '#4a3a38', r: 0.085, coil: 13, cr: 0.27, on: 'kord' } : { a: 'kord', ao: [-0.7, 0, 0], da: [-1.6, 0.1, 1.2], b: 'gagang', bo: [0, -0.1, 3.25], db: [-0.8, -0.9, 2.0], c: C.black, r: 0.085, coil: 18, cr: 0.27, on: 'kord' }, { a: 'kabel', ao: [0, 0, -0.9], da: [0, 0, -2.4], b: [9, -0.2, -11], db: [-1, 1, 2], c: C.blue, r: 0.12, m: 'plastik' }] }; };
  K3['ext.cord'] = (w, n) => ({ scene: phone(w, n, [part('baru', 'Kord baharu', [7.4, 0.35, 5], [U(times(150, i => { const a = i * 0.075, b = i * 0.62; return [Math.cos(a * 0.52) * (1.35 + Math.cos(b) * 0.24), Math.sin(b) * 0.24, Math.sin(a * 0.52) * (1.35 + Math.cos(b) * 0.24)]; }), 0.085, C.black, { n: 2, k: 7 }), ...rj9(0.4, 0, -1.7, '#cfd8da')]), part('kordok', '', [-3.75, 0.42, 2.3], rj9(0, 0, 0, '#cfd8da'), { hide: true })]), cord: true, steps: [
    { p: 'gagang', t: 'Angkat gagang', v: 'sisi', f: [['gagang', { x: -2.6, y: 0.2, rz: 10 }]], no: { telefon: 'Telefonnya elok. Hanya kordnya yang putus.' } },
    { p: 'kord', t: 'Tekan klip dan cabut kord lama', v: 'sisi', f: [['kord', { x: -3, z: 2, hide: true }]] },
    { p: 'baru', t: 'Cucuk kord baharu pada telefon dan gagang', v: 'sisi', f: [['baru', { x: -10, y: 0.4, z: -1.6, hide: true }], ['kordok', { show: true }]] },
    { p: 'gagang', t: 'Dengar nada dail, kemudian letak gagang', v: 'depan', f: [['gagang', { x: 0, y: 0, rz: 0 }]] }] });
  const tilt = (m, x, y, z) => m.map(a => { const b = a.slice(), t = SL * Math.PI / 180, q = [b[4], b[5] * Math.cos(t) - b[6] * Math.sin(t), b[5] * Math.sin(t) + b[6] * Math.cos(t)]; b[4] = q[0] + x; b[5] = q[1] + y; b[6] = q[2] + z; b[8] = Object.assign({}, b[8], { rr: [SL, 0, 0] }); return b; });
  const gripU = (x, y, z) => tilt([K(0.86, 0.62, 3.6, 0, 0.42, 0, C.black, { b: 0.22 }), B(0.66, 0.42, 0.86, 0, -0.06, -2.45, C.black, { q: 3 }), B(0.66, 0.42, 0.86, 0, -0.06, 2.45, C.black, { q: 3 }), K(0.8, 0.5, 1, 0, 0.2, -1.9, C.black, { b: 0.2 }), K(0.8, 0.5, 1, 0, 0.2, 1.9, C.black, { b: 0.2 })], x, y, z);
  const wholePhone = (c, num) => [...telBody(c), ...tilt(telScreen(num, 'x'), 1.2, 2.08, -1.75), ...gripU(-2.42, 1.96, 0.05)];
  K3['ext.new'] = (w, n) => ({ scene: phone(w, n, [part('baru', 'Telefon baharu', [9.5, 0.02, 4], wholePhone('#2d5f66', n)), part('paparbaru', '', [1.2, 2.1, -1.75], [X(3.7, 1.75, 'y', 0, 0.13, 0, 'tel|' + n, { e: 1, g: 0.2 })], { r: [SL, 0, 0], hide: true })]), steps: [
    { p: 'kabel', t: 'Cabut kabel rangkaian daripada telefon lama', v: 'belakang', f: [['kabel', { z: -2.2 }], ['paparan', { tint: ['#15201f', 0] }]] },
    { p: ['telefon', 'skrin', 'gagang'], t: 'Alihkan telefon lama', v: 'depan', f: ['telefon', 'skrin', 'paparan', 'gagang', 'kord'].map(k => [k, { x: -22, z: 6, hide: true }]) },
    { p: 'baru', t: 'Letakkan telefon baharu', v: 'depan', f: [['baru', { x: -9.5, z: -4 }]] },
    { p: 'kabel', t: 'Sambung kabel rangkaian. Kuasanya datang dari kabel yang sama', v: 'belakang', f: [['kabel', { z: 0 }], ['paparbaru', { show: true }]] }] });
  K3['pc.deploy'] = () => ({ scene: {
    r: 22, c: [2, 1, 0], bg: '#e2dfd3', views: { depan: [-10, 26, 36, 1, 2, 1], dekat: [-6, 20, 27, -1, 2.4, 1], kanan: [24, 24, 32, 6, 2, -1] },
    parts: [room(46, 11),
      part('kotak', 'Kotak laptop', [-1, 2.02, 1.5], [K(12, 4, 8.5, 0, 0, 0, '#bd935f', { m: 'kotak', b: 0.05 }), K(0.06, 0.03, 8.4, 0, 2, 0, '#5d4526', { b: 0 }), K(1.3, 0.03, 8.52, 0, 2.01, 0, '#d8c69c', { m: 'licin', b: 0 }), K(1.3, 1.6, 0.03, 0, 1.2, 4.26, '#d8c69c', { m: 'licin', b: 0 }), X(5.6, 2.6, 'z', -2.8, -0.3, 4.27, 'kotak', { g: 0.9 }), X(3, 1.6, 'z', 3.6, 0.4, 4.27, 'label|WAU BOOK 14|S/N WB14-0417|#f4f4ef')]),
      part('laptop', 'Laptop', [-1, 0.22, 1], [E(RR(9.6, 6.6, 0.45), 0.3, 'y', 0, 0, 0, C.metal, { b: 0.06 }), K(8.6, 0.02, 2.95, 0, 0.15, -1.2, '#1b1f21', { b: 0 }), ...keys(0.56, 0.47, 15, 0.17, 0.05, '#31383b', -4.2, -2.62), X(8.4, 2.82, 'y', 0, 0.2, -1.21, 'kekunci|laptop', { q: 140 }), E(RR(3, 1.9, 0.15), 0.02, 'y', 0, 0.155, 1.75, '#959da0', { m: 'licin', b: 0 }), ...times(4, i => S(0.2, 0.06, 'y', i % 2 ? 4.2 : -4.2, -0.18, i > 1 ? 2.7 : -2.7, C.black, { m: 'getah' })), S(0.3, 7.6, 'x', 0, 0.12, -3.2, C.dark), K(0.06, 0.12, 0.42, 4.8, 0, -1.6, C.black, { b: 0 }), K(0.06, 0.1, 0.36, 4.8, 0, -0.8, C.black, { b: 0 })], { hide: true }),
      part('penutup', 'Skrin laptop', [-1, 0.46, -2.2], [E(RR(9.6, 6.2, 0.4), 0.18, 'z', 0, 3.15, 0, C.metal, { b: 0.05 }), E(RR(9.35, 5.95, 0.32), 0.03, 'z', 0, 3.15, 0.09, C.black, { m: 'licin', b: 0 }), S(0.05, 0.02, 'z', 0, 5.98, 0.11, '#23405f', { m: 'licin' }), X(1.6, 0.5, '-z', 0, 3.2, -0.096, 'teks|WAU|#5b6467')], { hide: true, r: [90, 0, 0] }),
      part('paparan', '', [-1, 0.46, -2.2], [X(9, 5.35, 'z', 0, 3.2, 0.12, 'desktop|masuk', { e: 1, g: 0.25 })], { hide: true, r: [-14, 0, 0] }),
      part('adaptor', 'Penyesuai kuasa', [9, 0.42, 5], [K(3, 0.8, 1.5, 0, 0, 0, C.black, { b: 0.18 }), X(2.2, 0.95, 'y', 0, 0.405, 0, 'label|PENYESUAI 65W|20V 3.25A|#1b1e20'), U([[-1.4, 0, 0], [-1.9, -0.1, 0.5], [-1.6, -0.2, 1.3], [-2.6, -0.2, 1.4], [-3.2, -0.15, 0.4]], 0.08, C.black), S(0.14, 0.9, 'x', -3.6, -0.13, 0.12, C.black, { r: [0, 20, 0] }), S(0.08, 0.35, 'x', -4.15, -0.13, 0.32, C.gold, { r: [0, 20, 0] })]),
      part('lan', 'Kabel LAN', [9, 0.35, 1.4], rj('x', 1, C.blue)),
      part('tel', 'Telefon meja', [14.5, 0.02, 2.5], wholePhone(C.dark, 118)),
      part('paptel', '', [15.7, 2.1, 0.75], [X(3.7, 1.75, 'y', 0, 0.13, 0, 'tel|118', { e: 0, g: 0.2 })], { r: [SL, 0, 0], tint: ['#15201f', 0] })],
    cables: [{ a: 'adaptor', ao: [1.4, 0, 0], da: [3, 0, 0], b: [17, 4, -8.2], db: [0, -3, 3], c: C.black, r: 0.13 }, { a: 'lan', ao: [0.9, 0, 0], da: [2, 0, 0], b: [13, 4, -8.2], db: [0, -2, 3], c: C.blue, r: 0.11, m: 'plastik' }] }, steps: [
    { p: 'kotak', t: 'Buka kotak dan keluarkan laptop', h: 'none', v: 'depan', f: [['kotak', { x: -26, hide: true }], ['laptop', { show: true }], ['penutup', { show: true }]] },
    { p: 'penutup', t: 'Buka skrin laptop', v: 'dekat', f: [['penutup', { rx: -104 }]] },
    { p: 'adaptor', t: 'Sambung penyesuai kuasa', v: 'kanan', f: [['adaptor', { x: -1.0, z: -5.0, y: 0 }]] },
    { p: 'lan', t: 'Sambung kabel LAN', v: 'kanan', f: [['lan', { x: -4.75, y: -0.13, z: -1.2 }]] },
    { p: 'laptop', t: 'Hidupkan laptop dan masuk domain syarikat', v: 'dekat', f: [['paparan', { show: true }]] },
    { p: 'tel', t: 'Sambung telefon meja dan tunggu ia berdaftar', v: 'kanan', f: [['paptel', { tint: ['#7fd0d6', 1] }]] }] });

  /* ===================== Pencetak ===================== */
  const PRV = { depan: [-18, 20, 38, 0, 5, 0], muka: [-10, 24, 29, 0, 6, 3], belakang: [160, 20, 32, 0, 5, -2], skrin: [-6, 44, 25, 1.5, 9, 3], dulang: [-26, 26, 32, 0, 3.5, 5] };
  const BODY = '#e2e2dd', INN = '#33393c';
  const pickup = worn => [S(0.16, 9.8, 'x', 0, 0, 0, C.steel), ...[-1.6, 1.6].flatMap(x => [S(0.56, 1.6, 'x', x, 0, 0, worn ? '#8f938e' : C.black, { m: worn ? 'licin' : 'getah', b: 0.08 }), S(0.34, 1.75, 'x', x, 0, 0, C.white), ...(worn ? [] : times(12, i => { const [a, b] = polar(0.555, i / 12 * Math.PI * 2); return K(1.5, 0.05, 0.05, x, a, b, '#0b0d0e', { b: 0, r: [i * 30, 0, 0] }); }))]), S(0.4, 0.3, 'x', 4.6, 0, 0, C.white, { n: 16 })];
  const tonerM = baru => [E([[-2.1, -0.9], [1.9, -1.0], [2.2, -0.6], [2.2, 0.7], [1.7, 1.05], [-1.5, 1.05], [-2.1, 0.5]], 9.6, 'x', 0, 0, 0, C.black, { b: 0.1 }), S(0.62, 9.2, 'x', 0, -0.75, -1.35, '#1c7a5f', { m: 'licin' }), E(RR(4.2, 0.6, 0.25), 0.4, 'z', 0, 0.2, 2.3, baru ? C.tape : '#59676b', { b: 0.1 }), K(3.3, 0.26, 0.2, 0, 0.2, 2.5, C.black, { b: 0.05 }), X(3.2, 1.0, 'y', -2.6, 1.055, 0.2, 'toner' + (baru ? '|baru' : '')), ...[-4.95, 4.95].map(x => S(0.34, 0.3, 'x', x, 0, 0.4, C.white, { n: 18 }))];
  function printer(w, id, extra) {
    const p = w.prn[id] || {}, bad = p.jam || p.worn || p.toner <= 0, why = p.jam ? 'Kertas tersangkut' : p.worn ? 'Kertas tidak ditarik' : 'Toner habis';
    return { r: 20, c: [0, 3, 0], bg: '#e2dfd3', views: PRV, parts: [
      part('bilik', '', [0, 0, 0], [W(120, 70, 'z', 0, 20, -20, C.wall), W(120, 90, 'y', 0, -8, 10, C.floor), K(120, 1.5, 0.3, 0, -7.25, -19.9, C.skirt, { m: 'cat' }), K(15, 7.7, 13, 0, -4.05, 0, '#8b9497', { m: 'cat', b: 0.1 }), ...[-3.65, 3.65].flatMap(x => [K(7.1, 7.2, 0.22, x, -4.05, 6.55, '#98a1a4', { m: 'cat', b: 0.05 }), U([[x > 0 ? 0.7 : -0.7, -3.2, 6.65], [x > 0 ? 0.7 : -0.7, -3.2, 7.05], [x > 0 ? 0.7 : -0.7, -4.6, 7.05], [x > 0 ? 0.7 : -0.7, -4.6, 6.65]], 0.11, C.steel, { n: 6 })])]),
      part('badan', '', [0, 0, 0], [K(12, 0.75, 10.4, 0, 0.42, 0, BODY, { b: 0.12 }), ...[-1, 1].flatMap(s => [E([[-5.2, 0.7], [5.2, 0.7], [5.2, 8.9], [4.9, 9.3], [-5.2, 9.3]], 0.6, 'x', s * 5.7, 0, 0, BODY, { b: 0.12 }), K(0.06, 8, 9.6, s * 5.38, 4.8, 0, INN, { b: 0 }), X(4.4, 2.6, s > 0 ? 'x' : '-x', s * 6.004, 6.2, -2, 'bilah|#5b6467')]), K(10.9, 0.12, 10, 0, 8.7, 0, INN, { b: 0 }), K(12, 0.7, 10.4, 0, 9.2, 0, BODY, { b: 0.16 }), E(RR(9.4, 7, 0.4), 0.05, 'y', -0.4, 9.56, 0.4, '#c9cac5', { b: 0 }),
        ...times(5, i => K(7.2, 0.02, 5.4, -0.6 + (i % 2) * 0.05, 9.6 + i * 0.022, 0.6 - i * 0.04, '#fafaf6', { m: 'kertas', b: 0, r: [2, i * 0.6, 0] })), K(12, 1.4, 1.8, 0, 10.15, -4.2, BODY, { b: 0.12 }), K(1.2, 1.4, 7, -5.4, 10.15, -0.4, BODY, { b: 0.12 }), K(12, 0.95, 9.6, 0, 11.1, -0.3, BODY, { b: 0.18 }), K(11.6, 0.06, 9.2, 0, 11.6, -0.3, C.dark, { b: 0 }), K(11.7, 0.9, 9.0, 0, 12.05, -0.4, '#4a5356', { b: 0.3 }), K(8, 0.7, 3.6, -1, 12.7, -1.9, '#4a5356', { b: 0.3 }), K(6.6, 0.12, 4.2, -1, 13.1, 0.4, '#5b6467', { b: 0.04, r: [-13, 0, 0] }),
        K(10.8, 2.6, 0.3, 0, 7.3, -4.9, INN), K(10.8, 0.3, 9.4, 0, 3.25, 0, INN), K(10.8, 5.2, 0.2, 0, 5.9, -2.3, INN, { b: 0 }), ...[-5.2, 5.2].map(x => K(0.25, 0.3, 6, x, 5.4, 1.6, C.white)), K(11.4, 0.55, 0.5, 0, 8.72, 4.95, BODY, { b: 0.08 }), X(2.9, 0.42, 'z', -3.9, 8.74, 5.206, 'teks|WAU LaserPro 400|#3a4446|l'), X(1.7, 0.5, 'z', -4.6, 0.46, 5.21, 'aset|' + id)]),
      part('dulang', 'Dulang kertas', [0, 2, 0.1], [K(10.6, 0.2, 9.8, 0, -0.95, 0, INN), ...[-5.2, 5.2].map(x => K(0.2, 1.5, 9.8, x, -0.3, 0, INN)), E(RR(11.5, 2.25, 0.2), 0.5, 'z', 0, 0, 5.05, BODY, { b: 0.1 }), E(RR(3.8, 0.62, 0.28), 0.06, 'z', 0, 0.42, 5.28, '#23282a', { b: 0.02 }), K(0.34, 1.1, 0.06, 4.9, 0, 5.29, '#23282a', { b: 0.02 }), K(0.24, 0.6, 0.08, 4.9, -0.2, 5.3, '#59b2e8', { b: 0.01 }), X(0.8, 0.4, 'z', -4.9, -0.6, 5.306, 'teks|A4|#3a4446'), ...times(9, i => K(8.4, 0.1, 8.6, (i % 3) * 0.02, -0.76 + i * 0.115, (i % 2) * 0.03, i % 2 ? '#fbfbf7' : '#efefe9', { m: 'kertas', b: 0 }))]),
      part('penggelek', 'Penggelek kertas', [0, 4.1, 2.6], pickup(p.worn)),
      part('toner', 'Toner', [0, 6.3, 1.6], tonerM()),
      part('penutup', 'Penutup depan', [0, 3.7, 5.2], [E(RR(11.5, 4.75, 0.25), 0.45, 'z', 0, 2.45, 0, BODY, { b: 0.12 }), E(RR(3.4, 0.55, 0.25), 0.06, 'z', 0, 4.25, 0.22, '#23282a', { b: 0.02 }), K(3.0, 0.16, 0.16, 0, 4.42, 0.28, BODY, { b: 0.05 }), K(10.6, 3.6, 0.05, 0, 2.3, -0.24, INN, { b: 0 }), X(2.6, 0.9, 'z', 4, 0.8, 0.232, 'label|WAU 400|Laser mono|#e2e2dd')]),
      part('belakang', 'Pintu belakang', [0, 1.8, -5.2], [E(RR(11.4, 4.75, 0.25), 0.4, 'z', 0, 2.4, 0, BODY, { b: 0.1 }), E(RR(3.4, 0.6, 0.25), 0.06, 'z', 0, 4.2, -0.2, '#23282a', { b: 0.02 }), X(6, 1.6, '-z', 0, 1.7, -0.206, 'bilah|#5b6467'), K(10.4, 3.4, 0.05, 0, 2.2, 0.22, INN, { b: 0 })]),
      part('gelekb', '', [0, 5, -4.2], [S(0.42, 10, 'x', 0, 0.6, 0, C.orange, { m: 'getah' }), S(0.42, 10, 'x', 0, -0.6, 0, C.black, { m: 'getah' }), S(0.14, 10.6, 'x', 0, 0.6, 0, C.steel), S(0.14, 10.6, 'x', 0, -0.6, 0, C.steel), ...[-5, 5].map(x => S(0.62, 0.28, 'x', x, 0.6, 0, C.white, { n: 20 })), X(2.4, 0.5, '-z', 3.6, 2.3, -0.4, 'hati|AWAS PANAS')]),
      part('skrin', 'Skrin pencetak', [3.4, 11.0, 5.1], [E(RR(4.6, 2.9, 0.25), 0.36, 'y', 0, 0, 0, C.dark, { m: 'licin', b: 0.09 }), K(3.4, 0.6, 1.2, 0, -0.3, -1.0, BODY, { b: 0.1 })], { r: [34, 0, 0] }),
      part('paparan', '', [3.4, 11.0, 5.1], [X(4.05, 2.35, 'y', 0, 0.19, 0, `cetak|${bad ? why : 'ok'}|${id}`, { e: 1, g: 0.2 })], { r: [34, 0, 0] }),
      part('paparok', '', [3.4, 11.0, 5.1], [X(4.05, 2.35, 'y', 0, 0.19, 0, `cetak|ok|${id}`, { e: 1, g: 0.2 })], { r: [34, 0, 0], hide: true })
    ].concat(p.jam ? [part('kertas', 'Kertas tersangkut', [0.4, 4.9, -4.75], [...times(5, i => K(7.2, 0.035, 0.62, (i % 2) * 0.1, 1.3 - i * 0.5, -0.12 + (i % 2) * 0.06, i % 2 ? '#efeee8' : '#fbfbf7', { m: 'kertas', b: 0, r: [i % 2 ? 52 : -52, 0, (i % 3) * 2 - 2] })), K(6.8, 1.5, 0.03, 0.3, -1.5, 0.05, '#fbfbf7', { m: 'kertas', b: 0, r: [10, 0, 4] })], { r: [8, 0, 5] }), part('cebis', 'Cebisan koyak', [-3.8, 3, -4.6], [E([[-0.8, -0.5], [0.3, -0.62], [0.9, -0.1], [0.5, 0.2], [0.62, 0.55], [-0.2, 0.42], [-0.7, 0.6]], 0.03, 'z', 0, 0, 0, '#fbfbf7', { m: 'kertas', b: 0 })], { r: [12, 0, -20] })] : [], extra || []) };
  }
  const okScr = [['paparan', { hide: true }], ['paparok', { show: true }]];
  K3['prn.jam'] = (w, id) => ({ scene: printer(w, id), steps: [
    { p: 'skrin', t: 'Jeda pencetak pada skrin', v: 'skrin', no: { belakang: 'Jeda pencetak dahulu. Penggeleknya boleh berpusing.', kertas: 'Jeda pencetak dahulu.' } },
    { p: 'belakang', t: 'Buka pintu belakang', v: 'belakang', f: [['belakang', { rx: -100 }]] },
    ...(w.prn[id].jam ? [{ p: 'kertas', t: 'Tarik kertas perlahan-lahan supaya tidak koyak', h: 'none', v: 'belakang', f: [['kertas', { z: -7, y: 1, hide: true }]] }, { p: 'cebis', t: 'Keluarkan cebisan yang tertinggal', v: 'belakang', f: [['cebis', { z: -7, hide: true }]], no: { belakang: 'Masih ada cebisan kertas di dalam. Itu punca ia tersangkut lagi.' } }] : []),
    { p: 'belakang', t: 'Tutup pintu belakang', v: 'belakang', f: [['belakang', { rx: 0 }]] },
    { p: 'skrin', t: 'Sambung semula cetakan', v: 'skrin', f: [...okScr] }] });
  K3['prn.toner'] = (w, id) => ({ scene: printer(w, id, [part('baru', 'Toner baharu', [12, -6.9, 9], tonerM(true))]), steps: [
    { p: 'penutup', t: 'Buka penutup depan', v: 'muka', f: [['penutup', { rx: 96 }]] },
    { p: 'toner', t: 'Tarik keluar toner lama', v: 'muka', f: [['toner', { z: 11, hide: true }]], no: { baru: 'Keluarkan toner lama dahulu.' } },
    { p: 'baru', t: 'Goncang toner baharu supaya serbuknya rata', h: 'z', v: 'depan', f: [['baru', { rz: 0 }]] },
    { p: 'baru', t: 'Masukkan toner baharu', v: 'muka', f: [['baru', { x: -12, y: 13.2, z: -7.4 }]] },
    { p: 'penutup', t: 'Tutup penutup depan', v: 'depan', f: [['penutup', { rx: 0 }], ...okScr] }] });
  K3['prn.roller'] = (w, id) => ({ scene: printer(w, id, [part('baru', 'Penggelek baharu', [12, -7.4, 8], pickup())]), steps: [
    { p: 'dulang', t: 'Tarik keluar dulang kertas', v: 'dulang', f: [['dulang', { z: 7.5 }]] },
    { p: 'penutup', t: 'Buka penutup depan', v: 'dulang', f: [['penutup', { rx: 96 }]] },
    { p: 'penggelek', t: 'Tanggalkan penggelek yang licin', h: 'x', v: 'dulang', f: [['penggelek', { z: 9, y: 2, hide: true }]] },
    { p: 'baru', t: 'Pasang penggelek baharu', v: 'dulang', f: [['baru', { x: -12, y: 11.5, z: -5.4 }]] },
    { p: 'penutup', t: 'Tutup penutup depan', v: 'dulang', f: [['penutup', { rx: 0 }]] },
    { p: 'dulang', t: 'Tolak masuk dulang dan uji satu helaian', v: 'depan', f: [['dulang', { z: 0 }], ...okScr] }] });

  /* ===================== Bilik pelayan ===================== */
  const RKV = { depan: [-20, 10, 58, 1, 12, 0], unit: [-16, 12, 27, 0, 13, 4], belakang: [164, 10, 30, 0, 13, -4], atas: [-14, 12, 27, 0, 20.5, 4], ups: [-16, 18, 30, 1, 3.5, 6], ac: [26, 15, 40, 13, 9.5, -12] };
  const caddy = latch => [K(2.3, 2.0, 0.3, 0, 0, 0, '#3a4144', { m: 'cat', b: 0.06 }), X(1.55, 1.1, 'z', -0.18, 0.32, 0.155, 'sarang|#4a5356'), K(1.75, 0.36, 0.2, -0.1, -0.62, 0.2, latch || '#7d878a', { b: 0.06 }), K(0.3, 0.36, 0.24, 0.92, -0.62, 0.2, C.red, { b: 0.05 }), K(2.0, 1.65, 4, 0, 0, -2.2, C.metal, { b: 0.04 }), X(1.5, 2.6, 'y', 0, 0.83, -2.1, 'ssd|4000|')];
  const srvPsu = tag => [K(2.4, 1.95, 0.4, 0, 0, 0, '#4a5356', { m: 'cat', b: 0.05 }), H(1.42, 1.42, 0.1, 'z', 0.6, 0.38, 0.1, -0.24, '#3a4144'), ...fan(0.58, 7, 'z', 0.38, 0.1, -0.16, C.black, -30), S(0.2, 0.2, 'z', 0.38, 0.1, -0.2, C.black), ...[0.25, 0.42].map(r => O(r, 0.018, 'z', 0.38, 0.1, -0.31, C.steel, { m: 'krom' })), E(RR(0.62, 0.72, 0.06), 0.08, 'z', -0.72, 0.36, -0.22, '#0b0d0e', { b: 0.01 }), U([[-0.95, -0.35, -0.2], [-0.95, -0.42, -0.62], [-0.3, -0.42, -0.72], [-0.3, -0.38, -0.2]], 0.07, tag || C.steel, { n: 6 }), K(0.5, 0.14, 0.3, 0.75, -0.8, -0.3, tag || C.red, { b: 0.04 }), K(2.1, 1.7, 4, 0, 0, 2.15, C.metal, { b: 0.04 }), X(1.7, 2.4, 'y', 0, 0.855, 2, 'psu')];
  const BX = i => -4.15 + i * 2.35;
  const slot = (i, yy) => [K(2.2, 1.95, 0.06, BX(i), yy, 5.8, '#07090a', { b: 0 }), K(1.5, 0.2, 0.05, BX(i), yy - 0.55, 5.83, '#1f5a45', { b: 0 }), ...[-1, 1].map(q => K(0.08, 1.95, 0.1, BX(i) + q * 1.08, yy, 5.83, C.galv, { b: 0.01 }))];
  function rack(w, target, extra) {
    const names = Object.keys(w.srv), t = names.includes(target) ? target : 'FS01', s = w.srv[t], others = names.filter(n => n !== t).slice(0, 3), ys = [16.2, 10, 7.1], y = 13.1, lit = IT.srvUp(w, t), r = w.room, acOk = r['ac' + r.ac];
    const ears = yy => [-1, 1].flatMap(q => [K(0.75, 2.45, 0.16, q * 5.75, yy, 5.95, '#3a4144', { m: 'cat', b: 0.03 }), ...screwZ(q * 5.85, yy + 0.85, 6.05, 0.13), ...screwZ(q * 5.85, yy - 0.85, 6.05, 0.13), U([[q * 5.5, yy + 0.7, 6], [q * 5.5, yy + 0.7, 6.5], [q * 5.5, yy - 0.7, 6.5], [q * 5.5, yy - 0.7, 6]], 0.09, C.steel, { n: 6 })]);
    const back = (yy, nm) => [X(10.6, 2.3, '-z', 0, yy, -5.012, 'pelayan'), X(1.5, 0.5, '-z', -0.9, yy - 0.75, -5.03, 'label|' + nm)];
    const face = (yy, nm) => [K(10.6, 2.5, 10.8, 0, yy, 0.4, '#2a2f32', { m: 'cat', b: 0.04 }), ...ears(yy), ...times(4, i => move(caddy().slice(0, 4), BX(i), yy, 5.95)).flat(), ...times(4, i => S(0.08, 0.06, 'z', BX(i) + 0.88, yy + 0.72, 6.12, '#46e07c', { e: 1 })), X(1.12, 0.44, 'z', 4.73, yy + 0.9, 5.82, 'teks|' + nm + '|#dfe5e5'), ...back(yy, nm)];
    const isp = k => w.net.isp[k], modem = (k, x) => { const good = isp(k).up && !isp(k).hang, A = k === 'A', c = A ? C.white : '#22585c'; return [part('modem' + k, 'Modem ' + isp(k).name, [x, 19.95, 1.5], [E(RR(4.9, 5, 0.6), 1.2, 'y', 0, 0, 0, c, { m: 'licin', b: 0.2 }), X(3.2, 0.6, 'z', -0.7, 0.05, 2.51, `modem|${isp(k).name}|${A ? '#23292b' : '#ffffff'}`), ...[-1.7, 1.7].map(a => S(0.13, 2.6, 'y', a, 1.6, -2.1, A ? '#d9dad5' : C.black, { r: [-10, 0, a * -5] })), X(2.6, 2.2, 'y', 0, 0.602, 0.2, 'lubang|' + (A ? '#9aa3a5' : '#0e2a2c')), ...times(3, i => K(0.5, 0.44, 0.08, -1.2 + i * 0.7, 0, -2.49, '#0b0d0e', { b: 0 }))]), part('los' + k, '', [x + 0.33, 20.05, 4.02], times(3, i => S(0.09, 0.06, 'z', i * 0.35, 0.06, 0, C.dark)), { tint: good ? ON : isp(k).hang ? AMB : RED })]; };
    return {
      r: 30, c: [4, 8, 0], bg: '#d5dcda', views: RKV, far: 70, parts: [
        part('bilik', '', [0, 0, 0], [W(110, 60, 'z', 0, 24, -18, '#dfe3e2', { m: 'dinding' }), W(110, 80, 'y', 0, 0, 12, '#c3cacb', { m: 'jubin' }), K(110, 1, 0.3, 0, 0.5, -17.85, '#aab2b4', { m: 'cat' }), ...times(3, i => K(60, 0.28, 0.28, 0, 29 + i * 0.7, -17.4, [C.steel, C.galv, C.steel][i])), K(60, 0.2, 3.2, 0, 27.6, 0, C.galv, { b: 0.02 }), ...times(24, i => K(0.18, 0.5, 3.4, -28 + i * 2.4, 27.6, 0, C.galv, { b: 0.02 }))]),
        part('rak', '', [0, 0, 0], [[-6.25, 5.6], [6.25, 5.6], [-6.25, -5.6], [6.25, -5.6]].flatMap(([a, b]) => [K(0.75, 26, 0.75, a, 13, b, C.rack, { b: 0.05 }), X(0.42, 24, b > 0 ? 'z' : '-z', a, 13.2, b + Math.sign(b) * 0.38, 'tiang')]).concat([K(13.4, 0.6, 12.2, 0, 26.2, 0, C.rack), K(13.4, 0.9, 12.2, 0, 0.55, 0, C.rack), ...[-1, 1].flatMap(q => [K(0.4, 0.5, 10.6, q * 6.3, 25, 0, C.rack), K(0.4, 0.5, 10.6, q * 6.3, 2, 0, C.rack)]), K(12, 0.18, 9, 0, 19.2, 0.6, '#3a4144', { m: 'cat', b: 0.03 }), X(9, 6, 'y', 0, 19.295, 0.4, 'lubang'),
          K(12.2, 1.7, 7, 0, 23.6, 1.9, '#2a2f32', { m: 'cat', b: 0.05 }), ...times(24, i => K(0.34, 0.36, 0.06, -4.9 + i * 0.41 + Math.floor(i / 6) * 0.12, 23.5, 5.4, '#050607', { b: 0 })), ...times(4, i => X(2.4, 0.22, 'z', -3.87 + i * 2.58, 23.95, 5.41, `port|6|${1 + i * 6}`)), ...times(24, i => S(0.05, 0.05, 'z', -4.9 + i * 0.41 + Math.floor(i / 6) * 0.12, 23.18, 5.41, i % 7 === 3 ? '#ffab1f' : '#46e07c', { e: 1 })), X(1.3, 0.3, 'z', 5.0 - 0.1, 24.2, 5.41, 'teks|TERAS|#dfe5e5'), ...[0, 2, 5, 8, 11, 14, 17, 20].flatMap((i, k) => { const a = -4.9 + i * 0.41 + Math.floor(i / 6) * 0.12, c = [C.blue, C.tape, C.steel, C.blue][k % 4]; return [K(0.3, 0.3, 0.55, a, 23.5, 5.65, '#cfd8da', { m: 'licin', b: 0.02 }), U([[a, 23.5, 5.9], [a, 23.4, 6.6], [a + 0.1, 22.4, 6.8], [a - 0.5 - k * 0.55, 21.9, 6.5], [-5.6, 21.6 - k * 0.03, 5.6 - k * 0.12], [-5.75, 18, 5 - k * 0.12]], 0.085, c, { m: 'plastik' })]; })])),
        part('lain', '', [0, 0, 0], others.flatMap((n, i) => face(ys[i], n))),
        part('pelayan', 'Pelayan ' + t, [0, y, 0], [K(10.6, 2.55, 10.8, 0, 0, 0.4, '#3c4a4c', { m: 'cat', b: 0.04 }), ...ears(0), ...times(4, i => slot(i, 0)).flat(), X(1.16, 0.5, 'z', 4.73, 0.86, 5.815, 'aset|' + t), ...back(0, t), ...[3.6, 0.95].flatMap(x => [K(2.42, 1.96, 0.04, x, 0, -5.03, '#07090a', { b: 0 }), K(1.3, 0.3, 0.04, x, -0.5, -5.05, '#1f5a45', { b: 0 })])]),
        ...times(4, i => part('bay' + (i + 1), 'Cakera bay ' + (i + 1), [BX(i), y, 5.95], [...caddy(), X(0.4, 0.34, 'z', -0.86, 0.76, 0.17, 'teks|' + (i + 1) + '|#ffffff')])),
        ...times(4, i => part('lb' + (i + 1), '', [BX(i) + 0.88, y + 0.72, 6.13], [S(0.11, 0.07, 'z', 0, 0, 0, C.dark)], { tint: s.diskBad === i + 1 ? AMB : ON })),
        ...[1, 2].map(i => part('psu' + i, 'Bekalan kuasa ' + i, [i === 1 ? 3.6 : 0.95, y, -5.2], srvPsu())),
        ...[1, 2].map(i => part('lp' + i, '', [i === 1 ? 2.62 : -0.03, y + 0.78, -5.43], [S(0.12, 0.08, 'z', 0, 0, 0, C.dark)], { tint: !s.on ? OFF : i === 2 && s.psuBad ? AMB : ON })),
        part('lan', 'Kabel rangkaian', [-3.4, y, -5.6], rj('z', -1, C.blue, 1.15), { o: s.unplug ? { z: -1.6, y: -0.9, rx: 28 } : {} }),
        part('llan', '', [-2.75, y + 0.2, -5.05], [K(0.26, 0.16, 0.06, 0, 0, 0, C.dark, { b: 0 })], { tint: lit ? ON : OFF }), part('plan', '', [-3.4, y, -5.04], [K(0.76, 0.7, 0.06, 0, 0, 0, C.steel, { b: 0.01 }), K(0.6, 0.54, 0.08, 0, 0, 0, '#050607', { b: 0 })]),
        part('pc13', '', [0, y, -5.62], [3.6, 0.95].flatMap(x => [K(0.5, 0.56, 0.5, x - 0.72, 0.36, -0.1, C.black, { b: 0.06 }), L([[0, -0.5], [0.13, -0.5], [0.16, 0], [0, 0]], 'z', x - 0.72, 0.36, -0.3, C.black, { m: 'getah' })]).slice(0, 2)),
        ...modem('A', -3), ...modem('B', 2.8),
        part('ups', 'UPS', [0, 3.2, 0], [K(11.2, 4.4, 0.2, 0, 0, -4.9, C.rack), K(0.2, 4.4, 10.4, -5.6, 0, 0.1, C.rack), K(0.2, 4.4, 10.4, 5.6, 0, 0.1, C.rack), K(11.2, 0.2, 10.4, 0, 2.15, 0.1, C.rack), K(11.2, 0.2, 10.4, 0, -2.15, 0.1, C.rack), X(6, 3, '-z', -1.5, 0, -5.01, 'sarang|#1f2426')]),
        part('bateri', 'Bateri UPS lama', [0, 3.1, 0.6], [K(8.6, 3.2, 7, 0, 0, 0, '#3a4144', { b: 0.08 }), X(7, 1.7, 'z', -0.6, 0.35, 3.505, 'bateri' + (r.upsOld ? '|lama' : '')), U([[-1.6, -0.95, 3.5], [-1.6, -1.1, 4.0], [1.6, -1.1, 4.0], [1.6, -0.95, 3.5]], 0.12, C.black, { n: 6 })]),
        part('konektor', 'Penyambung bateri', [3.9, 2.6, 4.75], [K(0.62, 0.95, 0.9, -0.33, 0, 0, C.red, { b: 0.06 }), K(0.62, 0.95, 0.9, 0.33, 0, 0, C.black, { b: 0.06 }), X(0.4, 0.3, 'z', -0.33, 0, 0.456, 'teks|+|#ffffff'), X(0.4, 0.3, 'z', 0.33, 0, 0.456, 'teks|-|#ffffff')]),
        part('muka', 'Panel depan UPS', [0, 3.2, 5.55], [K(11.6, 4.3, 0.36, 0, 0, 0, '#2a2f32', { b: 0.1 }), X(6.2, 2.9, 'z', -2, -0.2, 0.183, 'sarang|#2a2f32'), E(RR(3, 1.15, 0.12), 0.1, 'z', 3.6, -1.1, 0.17, C.black, { m: 'licin', b: 0.02 }), X(2.7, 0.92, 'z', 3.6, -1.1, 0.224, 'ups' + (r.upsOld ? '|lama' : ''), { e: 1, g: 0.2 }), X(2.4, 0.36, 'z', -3.7, 1.7, 0.186, 'teks|WAU UPS 3000|#dfe5e5|l'), X(1.5, 0.26, 'z', 3.6, 1.62, 0.186, 'teks|PINTAS|#dfe5e5')]),
        part('pintas', 'Suis pintas UPS', [3.6, 3.95, 5.8], [S(0.62, 0.14, 'z', 0, 0, 0, C.steel), S(0.46, 0.34, 'z', 0, 0, 0.12, C.black, { n: 24 }), K(0.16, 0.86, 0.22, 0, 0, 0.3, C.black, { b: 0.05 }), K(0.06, 0.34, 0.05, 0, 0.22, 0.41, C.white, { b: 0 })]),
        part('lups', '', [2.45, 3.95, 5.76], [S(0.15, 0.1, 'z', 0, 0, 0, C.dark)], { tint: r.upsOld ? RED : ON }),
        part('ac', 'Penyaman udara', [15, 20, -15.6], [E([[-2.3, -2.4], [1.2, -2.4], [2.1, -1.9], [2.5, -0.8], [2.5, 1.7], [2.2, 2.3], [1.6, 2.5], [-2.3, 2.5]], 13.4, 'x', 0, 0, 0, '#f1f2ef', { m: 'licin', b: 0.1 }), K(12.2, 0.75, 0.3, 0, -1.72, 2.0, '#17191a', { b: 0.05, r: [28, 0, 0] }), K(12.2, 0.08, 0.95, 0, -1.72, 2.32, '#e7e8e4', { b: 0.03, r: [34, 0, 0] }), ...times(9, i => K(12.4, 0.035, 0.05, 0, -0.5 + i * 0.26, 2.505, '#c4c8c6', { b: 0 })), X(1.5, 0.56, 'z', 3.4, 1.95, 2.44, 'ac', { e: 1, r: [-30, 0, 0] }), X(1.7, 0.4, 'z', -5.2, -0.9, 2.51, 'teks|WAU AIR|#5b6467|l')]),
        part('lac', '', [20.4, 18.95, -13.05], [S(0.13, 0.08, 'z', 0, 0, 0, C.dark)], { tint: acOk ? ON : RED }),
        part('paip', 'Paip saliran', [11, 10, -15.8], [S(0.42, 15.4, 'y', 0, 0.2, 0, C.white, { m: 'licin' }), S(0.56, 0.9, 'y', 0, 5, 0, C.white, { m: 'licin' }), S(0.56, 0.9, 'y', 0, -4, 0, C.white, { m: 'licin' }), U([[0, -7.4, 0], [0, -8.0, 0.1], [0.4, -8.4, 1.4], [0.8, -8.6, 2.6]], 0.36, C.white, { m: 'licin' }), ...[6.8, 1, -6].map(a => K(1.3, 0.3, 0.5, 0, a, -0.4, C.galv))]),
        part('dulang', 'Dulang air', [12, 0.62, -12], [K(7, 0.12, 5, 0, -0.5, 0, C.galv), K(7.1, 1.1, 0.12, 0, 0, 2.5, C.galv), K(7.1, 1.1, 0.12, 0, 0, -2.5, C.galv), K(0.12, 1.1, 5, 3.5, 0, 0, C.galv), K(0.12, 1.1, 5, -3.5, 0, 0, C.galv), ...[-1, 1].map(q => S(0.09, 7.2, 'x', 0, 0.56, q * 2.52, C.steel))])
      ].concat(r.leak ? [part('airdulang', '', [12, 1, -12], [K(6.8, 0.06, 4.85, 0, 0, 0, '#3f5f69', { m: 'air', b: 0 })]), part('air', 'Air di lantai', [9.4, 0.03, -7], [[4.4, 2.5, 0, 0], [2.1, 1.5, -3.7, 1.9], [1.2, 0.8, 3.9, 1.7], [0.6, 0.45, -1.2, 3.1]].map(([a, b, x, z]) => B(a, 0.07, b, x, 0, z, '#6e8286', { m: 'air' })))] : [], extra || []),
      cables: [{ a: 'lan', ao: [0, 0, -1.05], da: [0, 0, -2], b: [-5.9, 23.4, -4], db: [0, -4, -3], c: C.blue, r: 0.13, m: 'plastik' }, { a: [2.88, y + 0.36, -6.1], da: [0, -0.2, -1.8], b: [4.8, 5, -5], db: [0, 1, -2.2], c: C.black, r: 0.14 }, { a: 'psu2', ao: [-0.72, 0.36, -0.55], da: [0, -0.2, -2], b: [4.2, 5, -5], db: [0, 1, -2.8], c: C.black, r: 0.14, on: 'psu2' }]
    };
  }
  const floorNew = (m, n) => part('baru', n, [11, 1.6, 9], m);
  const cellPack = [K(8.6, 3.2, 7, 0, 0, 0, '#3a4144', { b: 0.08 }), X(7, 1.7, 'z', -0.6, 0.35, 3.505, 'bateri'), X(7, 3.4, 'y', 0, 1.606, 0, 'bateri'), U([[-1.6, -0.95, 3.5], [-1.6, -1.1, 4.0], [1.6, -1.1, 4.0], [1.6, -0.95, 3.5]], 0.12, C.black, { n: 6 })];
  K3['srv.hdd'] = (w, s, b) => {
    const good = +b === w.srv[s].diskBad, no = {}; [1, 2, 3, 4].forEach(i => { if (i !== +b) no['bay' + i] = `Bay ${i} masih sihat. Mencabutnya sekarang boleh memusnahkan semua data ${s}.`; });
    return { scene: rack(w, s, [floorNew(move(caddy(C.tape), 0, 0, 2.2), 'Cakera baharu')]), steps: [
      { p: 'bay' + b, t: `Cari bay ${b} dan tekan butang lepasnya`, v: 'unit', f: [['bay' + b, { z: 0.8 }]], no },
      { p: 'bay' + b, t: 'Tunggu cakera berhenti berpusing, kemudian tarik keluar', h: 'none', v: 'unit', f: [['bay' + b, { z: 9, hide: true }], ['lb' + b, { tint: OFF }]], no },
      { p: 'baru', t: 'Masukkan cakera baharu sehingga rapat', v: 'unit', f: [['baru', { x: BX(b - 1) - 11, y: 11.5, z: -5.25 }]] },
      { p: ['pelayan', 'baru'], t: 'Pastikan lampu berkelip hijau. RAID membina semula', v: 'unit', f: [['lb' + b, { tint: good ? ON : AMB }]] }] };
  };
  K3['srv.psu'] = (w, s) => ({ scene: rack(w, s, [part('baru', 'Bekalan kuasa baharu', [-11, 1.0, -13], srvPsu(C.tape))]), steps: [
    { p: 'psu2', t: 'Tekan pengunci unit yang lampunya kuning', v: 'belakang', f: [['psu2', { z: -0.7 }]], no: { psu1: 'Unit 1 satu-satunya yang membekalkan kuasa. Mencabutnya akan mematikan pelayan.', lan: 'Kabel rangkaian elok. Biarkan.' } },
    { p: 'psu2', t: 'Tarik keluar unit 2', v: 'belakang', f: [['psu2', { z: -9, hide: true }], ['lp2', { tint: OFF }]], no: { psu1: 'Unit 1 satu-satunya yang membekalkan kuasa.' } },
    { p: 'baru', t: 'Masukkan unit baharu sehingga berbunyi klik', v: 'belakang', f: [['baru', { x: 11.95, y: 12.1, z: 7.8 }]] },
    { p: ['pelayan', 'baru'], t: 'Pastikan kedua-dua lampu hijau', v: 'belakang', f: [['lp2', { tint: ON }]] }] });
  K3['srv.cable'] = (w, s) => ({ scene: rack(w, s), steps: [
    { p: 'lan', t: 'Cari kabel yang tercabut dan cucuk semula', v: 'belakang', f: [['lan', { z: 0, y: 0, rx: 0 }]], no: { psu1: 'Kuasa pelayan elok.', psu2: 'Kuasa pelayan elok.' } },
    { p: 'lan', t: 'Tarik perlahan untuk pastikan klipnya terkunci', v: 'belakang', f: [['llan', { tint: w.srv[s].on ? ON : OFF }]] },
    { p: 'pelayan', t: 'Semak lampu di depan pelayan', v: 'unit' }] });
  K3['room.ups'] = w => ({ scene: rack(w, 'FS01', [floorNew(cellPack, 'Bateri UPS baharu')]), steps: [
    { p: 'pintas', t: 'Pusing suis ke PINTAS supaya pelayan tidak terputus', v: 'ups', f: [['pintas', { rz: -90 }], ['lups', { tint: AMB }]], no: { muka: 'Pusing suis pintas dahulu. Tanpanya semua pelayan akan mati.', baru: 'Pusing suis pintas dahulu.' } },
    { p: 'muka', t: 'Tanggalkan panel depan', v: 'ups', f: [['muka', { x: -15, z: 7, y: -0.6 }], ['pintas', { x: 1.1, z: 0.2 }]] },
    { p: 'konektor', t: 'Cabut penyambung bateri', h: 'none', v: 'ups', f: [['konektor', { z: 1.6, x: 1 }]], no: { bateri: 'Cabut penyambungnya dahulu.' } },
    { p: 'bateri', t: 'Tarik keluar bateri lama. Berat, guna dua tangan', v: 'ups', f: [['bateri', { z: 14, x: -4, y: -1.2, hide: true }]] },
    { p: 'baru', t: 'Masukkan bateri baharu', v: 'ups', f: [['baru', { x: -11, y: 1.5, z: -8.4 }]] },
    { p: 'konektor', t: 'Sambung semula penyambung', v: 'ups', f: [['konektor', { z: 0, x: 0 }]] },
    { p: 'muka', t: 'Pasang semula panel depan', v: 'ups', f: [['muka', { x: 0, y: 0, z: 0 }], ['pintas', { x: 0, z: 0 }]], no: { pintas: 'Pasang panel dahulu.' } },
    { p: 'pintas', t: 'Kembalikan suis dan tunggu lampu hijau', v: 'ups', f: [['pintas', { rz: 0 }], ['lups', { tint: ON }]] }] });
  K3['room.drain'] = w => ({ scene: rack(w, 'FS01', [part('mop', 'Mop', [21, 0.1, -6], [...times(26, i => { const [a, b] = polar(1.15 + (i % 3) * 0.3, i * 0.2417); return U([[a * 0.12, 0.85, b * 0.12], [a * 0.6, 0.55, b * 0.6], [a, 0.14, b], [a * 1.3, 0.1, b * 1.3]], 0.13, i % 4 ? '#d9d8ce' : '#b9b8ac', { m: 'kain', n: 3, k: 6 }); }), L([[0, 0.6], [0.55, 0.6], [0.3, 1.5], [0.2, 1.7], [0, 1.7]], 'y', 0, 0, 0, C.blue), S(0.17, 13, 'y', 0, 8, 0, C.wood), S(0.19, 1.6, 'y', 0, 14, 0, C.blue)])]), steps: [
    { p: 'dulang', t: 'Angkat dan kosongkan dulang air', h: 'none', v: 'ac', f: [['dulang', { z: 9, y: 2 }]].concat(w.room.leak ? [['airdulang', { z: 9, y: 2, hide: true }]] : []) },
    { p: 'paip', t: 'Sedut sumbatan daripada paip saliran', h: 'none', v: 'ac' },
    { p: ['mop'].concat(w.room.leak ? ['air'] : []), t: 'Lap air di lantai', h: 'none', v: 'ac', f: [['mop', { x: -11.5, z: -1 }]].concat(w.room.leak ? [['air', { hide: true }]] : []) },
    { p: 'dulang', t: 'Letak semula dulang di bawah paip', v: 'ac', f: [['dulang', { z: 0, y: 0 }]] }] });
  K3['isp.modem'] = (w, i) => { const m = 'modem' + i, o = i === 'A' ? 'B' : 'A'; return { scene: rack(w, 'FS01'), steps: [
    { p: m, t: `Tahan butang kuasa modem ${w.net.isp[i].name}`, h: 'none', v: 'atas', f: [['los' + i, { tint: OFF }]], no: { ['modem' + o]: `Itu modem ${w.net.isp[o].name}. Jangan matikan talian yang satu lagi.` } },
    { p: m, t: 'Tunggu sepuluh saat, kemudian hidupkan semula', v: 'atas', f: [['los' + i, { tint: AMB }]] },
    { p: m, t: 'Baca lampu isyarat', v: 'atas', f: [['los' + i, { tint: w.net.isp[i].up ? ON : RED }]] }] }; };
  K3['nvr.disk'] = w => ({ scene: rack(w, 'FS01', [part('nvr', 'Perakam CCTV', [0, 21.9, 0.6], [K(10.8, 0.1, 9, 0, 0.7, 0, '#2a2f32', { m: 'cat' }), K(10.8, 0.1, 9, 0, -0.7, 0, '#2a2f32', { m: 'cat' }), ...[-1, 1].map(q => K(0.1, 1.5, 9, q * 5.35, 0, 0, '#2a2f32', { m: 'cat' })), K(5.4, 1.4, 0.2, -2.6, 0, 4.42, '#2a2f32', { m: 'licin' }), K(0.6, 1.4, 0.2, 5.0, 0, 4.42, '#2a2f32', { m: 'licin' }), K(10.6, 1.3, 0.1, 0, 0, -4.4, '#2a2f32'), X(3.2, 0.5, 'z', -3.2, 0.18, 4.526, 'teks|WAU NVR 16|#dfe5e5|l'), ...times(4, i => S(0.08, 0.05, 'z', -4.6 + i * 0.5, -0.34, 4.53, i === 1 ? '#ffab1f' : '#46e07c', { e: 1 }))]), part('laci', 'Laci cakera', [2.6, 21.9, 4.9], [K(4.1, 1.25, 0.24, 0, 0, 0, '#3a4144', { m: 'cat', b: 0.05 }), X(2.4, 0.7, 'z', -0.7, 0.1, 0.125, 'sarang|#4a5356'), K(1.2, 0.3, 0.26, 1.1, -0.2, 0.2, C.steel, { b: 0.06 }), K(3.9, 0.1, 5.4, 0, -0.5, -2.8, C.galv, { b: 0.02 }), ...[-1, 1].map(q => K(0.1, 0.7, 5.4, q * 1.92, -0.2, -2.8, C.galv, { b: 0.02 }))]), floorNew([K(3.4, 0.86, 5, 0, 0, 0, C.metal, { b: 0.08 }), X(2.9, 3.2, 'y', 0, 0.432, 0.3, 'ssd|6000|baru'), ...[[-1.4, -2.2], [1.4, -2.2], [-1.4, 2.2], [1.4, 2.2]].map(([a, b]) => S(0.14, 0.06, 'y', a, 0.44, b, C.steel))], 'Cakera 6 TB')]), steps: [
    { p: 'laci', t: 'Buka laci cakera perakam', v: 'atas', f: [['laci', { z: 5 }]] },
    { p: 'baru', t: 'Masukkan cakera ke dalam laci', v: 'atas', f: [['baru', { x: -8.4, y: 20.3, z: -1.9 }]] },
    { p: 'laci', t: 'Tolak laci sehingga terkunci', v: 'atas', f: [['laci', { z: 0 }], ['baru', { z: -6.9 }]] }] });

  /* ===================== Suis setiap aras ===================== */
  const SFPM = tag => [K(1.0, 0.72, 2.3, 0, 0, -0.6, C.steel, { b: 0.05 }), K(0.38, 0.46, 0.1, -0.22, -0.04, 0.55, '#050607', { b: 0 }), K(0.38, 0.46, 0.1, 0.22, -0.04, 0.55, '#050607', { b: 0 }), U([[-0.46, 0.2, 0.5], [-0.46, 0.45, 0.85], [0.46, 0.45, 0.85], [0.46, 0.2, 0.5]], 0.05, tag, { n: 5 }), K(0.9, 0.1, 0.26, 0, 0.42, 0.68, tag, { b: 0.03 }), X(0.8, 1.2, 'y', 0, 0.366, -0.7, 'label|10G SR|850nm')];
  function cabinet(w, id, extra) {
    const s = w.sw[id] || { on: true }, lit = s.on, px = i => -7.2 + (i % 12) * 0.68 + (i % 12 > 5 ? 0.3 : 0), py = i => i < 12 ? 0.5 : -0.35;
    const patch = times(11, i => { const k = i + (i > 5 ? 1 : 0), a = -0.4 + px(12 + k), b = -6.6 + k * 0.68, c = [C.blue, C.tape, '#cfd5d6', C.blue, C.green][i % 5]; return [K(0.42, 0.36, 0.7, a, 0.25, 3.75, '#cfd8da', { m: 'licin', b: 0.03 }), K(0.42, 0.36, 0.7, b, -4.05, 3.35, '#cfd8da', { m: 'licin', b: 0.03 }), U([[a, 0.25, 4.05], [a, 0.1, 4.7], [a + 0.05, -0.8, 5.1 + (i % 3) * 0.14], [(a + b) / 2 + 0.1, -2.0, 5.15 + (i % 2) * 0.2], [b, -3.4, 4.7], [b, -4.0, 4.2], [b, -4.05, 3.6]], 0.115, c, { m: 'plastik', n: 6 })]; }).flat();
    return { r: 20, c: [0, 10, 0], bg: '#e2dfd3', views: { depan: [-24, 8, 40, 0, 10, 0], dalam: [-8, 8, 25, 0.6, 10, 2], uplink: [14, 8, 19, 3.4, 10, 3] }, parts: [
      part('bilik', '', [0, 0, 0], [W(110, 70, 'z', 0, 16, -4, C.wall), W(110, 60, 'y', 0, -8, 20, C.floor), K(110, 1.6, 0.3, 0, -7.2, -3.8, C.skirt, { m: 'cat' }), K(1.6, 24, 1.1, 5, 28.4, -3.4, C.white), K(1.75, 0.05, 1.2, 5, 22, -3.4, '#c9cac5', { b: 0 })]),
      part('kabinet', '', [0, 10, 0], [K(18.4, 0.3, 8, 0, 6.3, 0, C.rack), K(18.4, 0.3, 8, 0, -6.3, 0, C.rack), ...[-1, 1].flatMap(q => [K(0.3, 12.9, 8, q * 9.05, 0, 0, C.rack), K(0.5, 12.3, 0.5, q * 8.55, 0, 3.0, '#59676b', { m: 'cat', b: 0.04 }), X(0.34, 12, 'z', q * 8.55, 0, 3.255, 'tiang'), X(5, 3, q > 0 ? 'x' : '-x', q * 9.205, 2, 0, 'lubang')]), K(18.2, 12.8, 0.2, 0, 0, -3.8, '#23282a', { m: 'cat' }), K(16.9, 1.5, 3, 0, -4, 1.4, '#2a2f32', { m: 'cat', b: 0.04 }), ...times(20, i => K(0.46, 0.44, 0.06, -6.6 + i * 0.68, -4.05, 2.9, '#050607', { b: 0 })), X(13.6, 0.32, 'z', -0.14, -3.55, 2.915, 'port|20|1'), K(16.9, 1.1, 0.12, 0, -1.7, 2.8, '#2a2f32', { m: 'cat' }), ...times(5, i => U([[-6.4 + i * 3.2, -1.35, 2.85], [-6.4 + i * 3.2, -1.35, 4.9], [-6.4 + i * 3.2, -2.1, 4.9], [-6.4 + i * 3.2, -2.1, 2.85]], 0.07, '#59676b', { m: 'cat', n: 5 })), X(3, 0.4, 'z', -5.4, 5.55, 3.27, 'teks|KABINET ' + id + '|#dfe5e5|l'), ...patch]),
      part('suis', 'Suis ' + id, [-0.4, 10.6, 0.4], [K(16.2, 2.3, 5.4, 0, 0, 0.3, '#3c4a4c', { m: 'cat', b: 0.05 }), ...[-1, 1].flatMap(q => [K(0.7, 2.2, 0.14, q * 8.35 + 0.4, 0, 2.95, '#3c4a4c', { m: 'cat', b: 0.03 }), ...screwZ(q * 8.4 + 0.4, 0.7, 3.05, 0.13), ...screwZ(q * 8.4 + 0.4, -0.7, 3.05, 0.13)]), ...[0, 1].flatMap(g => [K(4.15, 1.75, 0.06, -5.5 + g * 4.38, 0.07, 3.02, C.steel, { b: 0.02 })]), ...times(24, i => K(0.54, 0.56, 0.08, px(i), py(i), 3.03, '#050607', { b: 0 })), ...times(24, i => K(0.32, 0.05, 0.1, px(i), py(i) + (i < 12 ? 0.2 : -0.2), 3.03, C.gold, { b: 0 })), ...[0, 1].map(g => X(4.1, 0.2, 'z', -5.5 + g * 4.38, 1.03, 3.02, `port|6|${1 + g * 6}`)), X(1.9, 0.62, 'z', 2.75, 0.62, 3.012, 'aset|' + id), X(2.4, 0.34, 'z', 2.7, -0.62, 3.012, 'teks|WAU SWITCH 24|#dfe5e5'), K(1.3, 0.96, 0.08, 5.0, -0.2, 3.02, C.steel, { b: 0.02 }), K(1.06, 0.78, 0.1, 5.0, -0.2, 3.02, '#050607', { b: 0 }), X(1.2, 0.2, 'z', 5.0, 0.44, 3.012, 'teks|UPLINK|#dfe5e5'), E(RR(0.96, 1.0, 0.06), 0.08, 'z', 7.3, -0.2, 3.02, '#050607', { b: 0.01 })]),
      part('lport', '', [-0.4, 10.6, 3.44], times(24, i => K(0.13, 0.07, 0.04, px(i) + 0.19, i < 12 ? 0.86 : -0.71, 0, C.dark, { b: 0 })), { tint: lit ? ON : OFF }),
      part('uplink', 'Modul SFP uplink', [4.6, 10.4, 3.6], SFPM(s.sfpBad ? C.red : C.blue)),
      part('fiber', 'Kabel fiber', [4.6, 10.36, 4.75], [K(0.36, 0.42, 1.0, -0.22, 0, 0, C.aqua, { b: 0.05 }), K(0.36, 0.42, 1.0, 0.22, 0, 0, C.aqua, { b: 0.05 }), K(0.9, 0.16, 0.3, 0, 0.24, 0.1, C.white, { b: 0.04 }), ...[-0.22, 0.22].map(x => L([[0, 0.45], [0.15, 0.45], [0.08, 1.1], [0, 1.1]], 'z', x, 0, 0, C.aqua, { m: 'getah' }))]),
      part('luplink', '', [5.95, 10.75, 3.46], [S(0.11, 0.06, 'z', 0, 0, 0, C.dark)], { tint: lit && !s.sfpBad ? ON : OFF }),
      part('kuasa', 'Kabel kuasa suis', [6.9, 10.4, 3.8], [E([[-0.42, -0.34], [0.42, -0.34], [0.42, 0.14], [0.22, 0.36], [-0.22, 0.36], [-0.42, 0.14]], 0.9, 'z', 0, 0, 0, C.black, { b: 0.06 }), L([[0, 0.4], [0.24, 0.4], [0.17, 0.62], [0.16, 0.95], [0, 0.95]], 'z', 0, 0, 0, C.black, { m: 'getah', sm: 1 })]),
      part('lkuasa', '', [6.9, 11.4, 3.46], [S(0.11, 0.06, 'z', 0, 0, 0, C.dark)], { tint: lit ? ON : OFF }),
      part('pintu', 'Pintu kabinet', [-9.05, 10, 4.3], [K(18.2, 0.9, 0.3, 9.1, 5.95, 0, C.rack), K(18.2, 0.9, 0.3, 9.1, -5.95, 0, C.rack), K(0.9, 12.8, 0.3, 0.45, 0, 0, C.rack), K(0.9, 12.8, 0.3, 17.75, 0, 0, C.rack), E(RR(0.5, 1.7, 0.2), 0.16, 'z', 17.75, 0, 0.2, C.steel, { b: 0.04 }), S(0.16, 0.12, 'z', 17.75, 0.45, 0.32, C.gold), ...[-4.6, 4.6].map(y => S(0.18, 1.1, 'y', 0, y, 0.1, C.steel))])
    ].concat(extra || []), cables: [{ a: 'fiber', ao: [0, 0, 1.05], da: [0, 0, 1.0], b: [5, 16, 0], db: [0, -3, 2.4], c: C.aqua, r: 0.1, m: 'plastik' }, { a: 'kuasa', ao: [0, 0, 0.9], da: [0, -0.5, 1.4], b: [7.8, 3.9, 0], db: [0, 2, 2.4], c: C.black, r: 0.15 }] };
  }
  const door1 = { p: 'pintu', t: 'Buka pintu kabinet', v: 'depan', f: [['pintu', { ry: -118 }]] }, door2 = { p: 'pintu', t: 'Tutup pintu kabinet', v: 'depan', f: [['pintu', { ry: 0 }]] };
  K3['sw.restart'] = (w, s) => ({ scene: cabinet(w, s), steps: [door1,
    { p: 'kuasa', t: 'Cabut kabel kuasa suis', v: 'dalam', f: [['kuasa', { z: 2 }], ['lkuasa', { tint: OFF }], ['lport', { tint: OFF }], ['luplink', { tint: OFF }]], no: { fiber: 'Jangan cabut fiber. Mulakan dengan kuasa.' } },
    { p: 'kuasa', t: 'Tunggu sepuluh saat, kemudian sambung semula', h: 'none', v: 'dalam', f: [['kuasa', { z: 0 }], ['lkuasa', { tint: ON }]] },
    { p: 'suis', t: 'Pastikan lampu port menyala', v: 'dalam', f: [['lport', { tint: ON }], ['luplink', { tint: w.sw[s].sfpBad ? OFF : ON }]] }, door2] });
  K3['sw.sfp'] = (w, s) => ({ scene: cabinet(w, s, [part('baru', 'Modul SFP baharu', [-4, 5, 6.4], SFPM(C.green)), part('talam', '', [-4, 4.45, 6], [E(RR(5, 3.8, 0.4), 0.24, 'y', 0, 0, 0, C.teal, { m: 'getah', b: 0.08 }), K(1, 5, 1, 0, -2.6, -1.4, C.galv)])]), steps: [door1,
    { p: 'fiber', t: 'Cabut kabel fiber. Jangan pandang hujungnya', v: 'uplink', f: [['fiber', { z: 1.8, y: 0.6 }]], no: { uplink: 'Cabut kabel fiber dahulu.', kuasa: 'Modul SFP boleh ditukar tanpa mematikan suis.' } },
    { p: 'uplink', t: 'Tarik keluar modul SFP yang rosak', v: 'uplink', f: [['uplink', { z: 6, hide: true }]] },
    { p: 'baru', t: 'Tolak masuk modul baharu', v: 'uplink', f: [['baru', { x: 8.6, y: 5.4, z: -2.8 }]] },
    { p: 'fiber', t: 'Sambung semula kabel fiber', v: 'uplink', f: [['fiber', { z: 0, y: 0 }], ['luplink', { tint: w.sw[s].on ? ON : OFF }]] }, door2] });

  /* ===================== Pusat akses, kamera dan pintu ===================== */
  const lamp = (w, id, g) => !IT.powered(w, id) || g.dead ? OFF : g.hang ? RED : ON;
  const puck = c => [L([[0, -0.72], [1.6, -0.7], [2.6, -0.58], [3.3, -0.3], [3.62, 0.08], [3.7, 0.4], [3.6, 0.55], [0, 0.55]], 'y', 0, 0, 0, c, { m: 'licin', sm: 1 }), O(2.35, 0.03, 'y', 0, -0.63, 0, '#b9bdbb'), X(1.5, 0.42, '-y', 0, -0.725, 1.15, 'teks|WAU|#8c979a')];
  function ceiling(w, id, extra) {
    return { r: 22, c: [2, 12, 0], low: -50, key: 1.7, sun: [-0.5, -0.75, 0.8], bg: '#d8d5c8', views: { bawah: [-14, -24, 32, 4, 17.6, 0], dekat: [10, -20, 23, 2.4, 19, 0], tangga: [-20, -4, 38, 4, 13, 2] }, parts: [
      part('siling', '', [0, 0, 0], [W(110, 90, '-y', 0, 20.6, 10, '#f4f4f0', { m: 'siling' }), ...times(8, i => K(0.3, 0.1, 90, -31.5 + i * 9, 20.58, 10, '#fbfbf9', { m: 'cat', b: 0.02 })), ...times(8, i => K(110, 0.1, 0.3, 0, 20.58, -17.5 + i * 9, '#fbfbf9', { m: 'cat', b: 0.02 })), ...[[-18, 5], [18, -13]].flatMap(([a, b]) => [K(8.5, 0.12, 8.5, a, 20.55, b, C.white, { b: 0.04 }), K(7.9, 0.06, 7.9, a, 20.48, b, '#fffdf4', { e: 1, b: 0 })]), W(110, 70, 'z', 0, -8, -24, C.wall)]),
      part('pendakap', '', [0, 20.3, 0], [S(2.2, 0.16, 'y', 0, 0.16, 0, C.galv), K(4.2, 0.12, 0.9, 0, 0.02, 0, C.galv), K(0.9, 0.12, 4.2, 0, 0.02, 0, C.galv), S(0.62, 0.14, 'y', 8.4, 0.2, -2, C.white, { m: 'licin' }), S(0.36, 0.16, 'y', 8.4, 0.19, -2, '#101314'), ...[0, 90, 180, 270].map(a => { const [u, v] = polar(1.7, a * Math.PI / 180); return S(0.16, 0.12, 'y', u, -0.06, v, C.steel); })]),
      part('ap', 'Pusat akses ' + id, [0, 19.6, 0], puck('#e4e3da')),
      part('lampu', 'Lampu status', [0, 18.9, -0.4], [S(0.2, 0.06, 'y', 0, 0, 0, C.dark)], { tint: lamp(w, id, w.aps[id]) }),
      part('kabel', 'Kabel rangkaian', [4.1, 19.75, 0], rj('x', 1, C.blue, 1.15)),
      part('tangga', '', [12, 4, 5], [...[-2.6, 2.6].flatMap(x => [K(0.34, 30, 0.95, x, -4, 0, C.tape, { m: 'licin', b: 0.05 }), K(0.38, 30, 0.12, x, -4, 0.42, '#d8a91a', { b: 0.02 })]), ...times(6, i => K(5, 0.3, 1.3, 0, 8 - i * 4, 0, C.metal, { b: 0.05 })), K(6.4, 0.45, 4, 0, 11, 0, '#23282a', { b: 0.12 }), X(3, 0.6, 'z', 0, 11, 2.006, 'hati|HAD 120 kg'), ...[-2.6, 2.6].map(x => K(0.3, 30, 0.6, x, -4, -3.2, C.metal, { r: [5, 0, 0] }))])
    ].concat(extra || []), cables: [{ a: 'kabel', ao: [1.05, 0, 0], da: [1.6, -0.3, 0], b: [8.4, 20.7, -2], db: [0, -2, 0], c: C.blue, r: 0.13, m: 'plastik' }] };
  }
  K3['ap.new'] = (w, a) => ({ scene: ceiling(w, a, [part('baru', 'Pusat akses baharu', [12, 15.9, 5], puck('#f4f5f2'))]), steps: [
    { p: 'kabel', t: 'Cabut kabel rangkaian', v: 'dekat', f: [['kabel', { x: 2.4, y: -0.6 }], ['lampu', { tint: OFF }]], no: { ap: 'Cabut kabelnya dahulu.' } },
    { p: 'ap', t: 'Pusing pusat akses lama untuk membuka kuncinya', h: 'y', v: 'bawah', f: [['ap', { ry: 60 }]] },
    { p: 'ap', t: 'Turunkan unit lama', v: 'bawah', f: [['ap', { y: -9, x: -12, hide: true }], ['lampu', { hide: true }]] },
    { p: 'baru', t: 'Naikkan unit baharu ke pendakap', v: 'tangga', f: [['baru', { x: -12, y: 3.7, z: -5 }]] },
    { p: 'baru', t: 'Pusing sehingga terkunci', h: 'y', v: 'bawah', f: [['baru', { ry: 90 }]] },
    { p: 'kabel', t: 'Sambung kabel dan tunggu lampu hijau', v: 'dekat', f: [['kabel', { x: 0, y: 0 }], ['lampu', { show: true, tint: IT.powered(w, a) ? ON : OFF }]] }] });
  function camera(w, id, extra) {
    const g = w.cams[id];
    return { r: 17, c: [0, 9, 3], bg: '#e2dfd3', low: -20, views: { depan: [-32, 4, 30, 0, 10, 3], dekat: [-20, 2, 18, 0, 10, 6], belakang: [60, 14, 27, 1, 10, 1] }, parts: [
      part('dinding', '', [0, 0, 0], [W(90, 70, 'z', 0, 12, -4, C.wall), K(30, 0.8, 9, 0, -2.4, 1, C.wood, { b: 0.05 }), ...[-9, 9].map(x => K(0.4, 3, 6, x, -4.2, -1, C.leg)), E(RR(6, 5, 0.3), 0.04, 'y', -6, -1.98, 4, C.teal, { m: 'getah', b: 0 })]),
      part('pendakap', '', [0, 11, -2], [S(1.75, 0.4, 'z', 0, 1.5, -1.8, '#dcdedb', { m: 'cat', b: 0.1 }), ...times(3, i => { const [a, b] = polar(1.25, i * 2.094 + 0.5); return screwZ(a, 1.5 + b, -1.58, 0.17); }).flat(), U([[0, 1.5, -1.7], [0, 1.5, 0.2], [0, 1.45, 1.6], [0, 1.1, 2.5]], 0.42, '#dcdedb', { m: 'cat', k: 18 }), S(0.6, 0.9, 'x', 0, 0.95, 2.7, '#c4c9c8', { m: 'cat' }), S(0.22, 1.3, 'x', 0, 0.95, 2.7, C.steel, { n: 6 })]),
      part('badan', 'Kamera ' + id, [0, 10, 3], [L([[0, -3.6], [1.5, -3.6], [1.85, -3.3], [1.9, -3.0], [1.9, 3.1], [2.05, 3.2], [2.05, 3.75], [1.95, 3.85], [1.72, 3.85], [1.72, 3.5], [0, 3.5]], 'z', 0, 0, 0, '#eceeeb', { m: 'cat' }), O(1.92, 0.035, 'z', 0, 0, -2.2, '#b9bdbb'), E([[-2.35, 0], [2.35, 0], [2.35, 0.1], [1.9, 0.42], [-1.9, 0.42], [-2.35, 0.1]], 8.8, 'z', 0, 1.9, 0.7, '#e4e6e3', { m: 'cat', b: 0.03 }), X(2.2, 0.9, '-x', -1.905, 0, 0.4, 'aset|' + id), X(1.8, 0.5, 'x', 1.905, 0.1, 0.6, 'teks|WAU CAM|#5b6467'), S(0.3, 0.5, 'z', 0.6, -0.4, -3.75, C.black, { m: 'getah' })]),
      part('kanta', 'Kanta', [0, 10, 6.62], [S(1.7, 0.12, 'z', 0, 0, -0.06, '#101314', { m: 'licin' }), L([[0.98, 0], [0.98, 0.2], [0.8, 0.26], [0.62, 0.1], [0.62, 0]], 'z', 0, 0, 0, '#23282a', { m: 'cat' }), B(0.64, 0.64, 0.26, 0, 0, 0.02, '#0c1a33', { m: 'kaca' }), B(0.3, 0.3, 0.06, 0, 0, 0.27, '#1c2f6b', { m: 'kaca' }), ...times(12, i => { const [a, b] = polar(1.33, i * Math.PI / 6); return [S(0.13, 0.08, 'z', a, b, 0.03, C.steel, { m: 'krom' }), B(0.085, 0.085, 0.08, a, b, 0.06, '#5a1c1c', { m: 'kaca' })]; }).flat()]),
      part('lampu', 'Lampu status', [1.34, 8.55, 6.9], [S(0.13, 0.1, 'z', 0, 0, 0, C.dark)], { tint: lamp(w, id, g) }),
      part('kabel', 'Kabel rangkaian', [0.6, 9.6, -1.35], rj('z', -1, C.blue, 0.95))
    ].concat(g.dirty ? [part('sarang', 'Sarang labah-labah', [0, 10, 7.0], [...times(16, i => { const [a, b] = polar(0.25 + (i * 0.618 % 1) * 1.1, i * 2.4); return B(0.3 + (i % 3) * 0.12, 0.2 + (i % 2) * 0.1, 0.05, a, b, -0.06, ['#9b968a', '#b3aea1', '#878277'][i % 3], { m: 'kain', r: [0, 0, i * 50] }); }), ...times(12, i => { const [a, b] = polar(2.1, i / 12 * Math.PI * 2 + 0.1), [c, d] = polar(0.1, i); return U([[c, d, 0.1], [(a + c) / 2, (b + d) / 2 - 0.05, 0.16], [a, b, -0.05]], 0.016, '#f4f4ee', { m: 'licin', k: 4, n: 4 }); }), ...times(6, r => U(times(37, i => { const q = 0.3 + r * 0.29, k = i % 3 ? 0.93 : 1, [a, b] = polar(q * k, i / 36 * Math.PI * 2 + 0.1); return [a, b, 0.14 - r * 0.012]; }), 0.012, '#f4f4ee', { m: 'licin', k: 4, n: 1 }))])] : [], extra || []), cables: [{ a: 'kabel', ao: [0, 0, -0.9], da: [0.3, -0.6, -0.8], b: [3, 7, -4], db: [0, 0.4, 1.4], c: C.blue, r: 0.12, m: 'plastik' }] };
  }
  K3['cam.clean'] = (w, c) => ({ scene: camera(w, c, [part('berus', 'Berus lembut', [6, -1.55, 4], [L([[0, -0.4], [0.3, -0.4], [0.42, 0.6], [0.3, 2.4], [0.36, 4.0], [0.2, 4.4], [0, 4.4]], 'x', -1.4, 0, 0, C.wood, { sm: 1 }), S(0.42, 0.8, 'x', -2.1, 0, 0, C.steel), ...times(40, i => { const [a, b] = polar(0.06 + (i * 0.618 % 1) * 0.32, i * 2.4); return U([[-2.4, a, b], [-3.2, a * 1.25, b * 1.25], [-4.0, a * 1.5, b * 1.5]], 0.045, i % 3 ? '#2a2422' : '#4a3d36', { m: 'kain', k: 4, n: 2 }); })]), part('kain', 'Kain mikrofiber', [-6, -1.82, 4], [B(2.1, 0.14, 1.8, 0, 0, 0, C.tape, { m: 'kain', q: 5 }), B(2.0, 0.13, 1.0, 0.05, 0.2, 0.5, '#f0c431', { m: 'kain', q: 5, r: [2, 4, 1] }), ...times(3, i => U([[-1.9, 0.3, -0.2 + i * 0.5], [-0.6, 0.38, -0.05 + i * 0.5], [0.8, 0.33, -0.2 + i * 0.5], [2, 0.3, 0 + i * 0.5]], 0.05, '#e0b51f', { m: 'kain' }))])]), steps: [
    { p: 'berus', t: 'Ambil berus lembut', v: 'depan', f: [['berus', { x: -2, y: 11.4, z: 5 }]], no: { kain: 'Buang habuk kasar dahulu, jika tidak kain akan mencalarkan kanta.' } },
    { p: w.cams[c].dirty ? ['sarang', 'kanta'] : 'kanta', t: 'Buang sarang dan habuk kasar', h: 'none', v: 'dekat', f: (w.cams[c].dirty ? [['sarang', { y: -8, z: 3, hide: true }]] : []).concat([['berus', { x: 0, y: 0, z: 0 }]]) },
    { p: 'kain', t: 'Ambil kain mikrofiber', v: 'depan', f: [['kain', { x: 6.3, y: 11.8, z: 4.6, rx: 90 }]] },
    { p: ['kain', 'kanta'], t: 'Lap kanta dalam gerakan bulat', h: 'none', v: 'dekat', f: [['kain', { x: 0, y: 0, z: 0, rx: 0 }]] },
    { p: 'lampu', t: 'Semak lampu status', v: 'dekat' }] });
  function doorway(w, id) {
    const g = w.doors[id], FR = '#7c8689';
    return { r: 28, c: [0, 13, 0], bg: '#e2dfd3', low: -20, far: 70, views: { depan: [-14, 6, 58, 1, 13, 0], atas: [-18, -4, 26, 0, 23.4, 1], tepi: [8, 6, 28, 9, 13, 2] }, parts: [
      part('dinding', '', [0, 0, 0], [W(40, 60, 'z', -27, 24, -1, C.wall), W(40, 60, 'z', 27, 24, -1, C.wall), W(14.2, 34, 'z', 0, 43, -1, C.wall), W(110, 60, 'y', 0, 0, 20, C.floor), ...[-1, 1].flatMap(s => [K(1, 26, 2, s * 7.4, 13, -0.4, FR, { m: 'cat', b: 0.08 }), K(0.3, 26, 1.2, s * 6.95, 13, -1.0, FR, { m: 'cat' })]), K(15.8, 1.2, 2, 0, 26, -0.4, FR, { m: 'cat', b: 0.08 }), W(20, 30, 'z', 0, 13, -14, '#b9c6c3', { m: 'dinding' }), W(20, 14, 'y', 0, 0.01, -7.5, C.floor), ...[-27.9, 27.9].map(x => K(40, 1.4, 0.24, x, 0.7, -0.9, C.skirt, { m: 'cat' })), E(RR(4.4, 1.7, 0.15), 0.12, 'z', 12.4, 20, -0.9, C.teal, { b: 0.03 }), X(4, 1.3, 'z', 12.4, 20, -0.835, 'teks|' + id.replace('-', ' ') + '|#ffffff')]),
      part('daun', 'Daun pintu', [-6.8, 12.6, -0.4], [...[[13.6, 3.4, 6.8, -10.7], [13.6, 2.9, 6.8, 10.95]].map(([a, b, x, y]) => K(a, b, 0.7, x, y, 0, '#b98a5c', { m: 'kayu', b: 0.03 })), K(13.6, 9.6, 0.7, 6.8, -4.2, 0, '#b98a5c', { m: 'kayu', b: 0.03 }), K(4, 9, 0.7, 2, 5.05, 0, '#b98a5c', { m: 'kayu', b: 0.03 }), K(4.6, 9, 0.7, 11.3, 5.05, 0, '#b98a5c', { m: 'kayu', b: 0.03 }), K(5, 8.9, 0.16, 6.5, 5.05, 0, '#9fc0c4', { m: 'kaca', b: 0 }), ...[[5.4, 0.36, 6.5, 9.55], [5.4, 0.36, 6.5, 0.55]].map(([a, b, x, y]) => K(a, b, 0.82, x, y, 0, FR, { m: 'cat', b: 0.04 })), ...[3.95, 9.05].map(x => K(0.36, 9.3, 0.82, x, 5.05, 0, FR, { m: 'cat', b: 0.04 })), K(12.6, 2.2, 0.04, 6.8, -11.0, 0.36, C.steel, { m: 'berus', b: 0 }), U([[12.4, 1.6, 0.3], [12.4, 1.6, 1.35], [12.4, 1.3, 1.5], [12.4, -2.5, 1.5], [12.4, -2.8, 1.35], [12.4, -2.8, 0.3]], 0.24, C.steel, { n: 5, k: 16 }), ...[1.6, -2.8].map(y => S(0.46, 0.12, 'z', 12.4, y, 0.4, C.steel)), X(1.5, 0.5, 'z', 12.0 - 1.6, 0.1, 0.356, 'hati|TARIK'), ...[-10, 0, 10].map(y => S(0.24, 1.5, 'y', -0.05, y, 0.42, C.steel))]),
      part('elektro', 'Magnet pengunci', [2.6, 24.4, 0.9], [K(7.2, 1.6, 1.5, 0, 0, 0, C.metal, { b: 0.06 }), K(5.6, 0.06, 0.95, 0, -0.81, 0, '#59676b', { m: 'logam', b: 0 }), ...[-3.3, 3.3].map(x => K(0.4, 1.64, 1.54, x, 0, 0, '#3a4144', { b: 0.04 })), X(2.4, 0.56, 'z', -0.2, 0.2, 0.755, 'teks|MAGLOCK 280 kg|#2f3638'), S(0.1, 0.06, 'z', 2.7, 0.25, 0.76, '#46e07c', { e: 1 })]),
      part('magnet', 'Plat magnet', [2.6, 23, 0.9], [K(5.8, 0.6, 1.15, 0, 0, 0, C.steel, { b: 0.05 }), K(3.4, 0.9, 0.3, 0, -0.55, -0.6, C.galv, { b: 0.03 }), S(0.34, 0.1, 'y', 0, 0.3, 0, '#59676b', { m: 'logam' })], { o: g.loose ? { rz: -11, y: -0.5 } : {} }),
      part('skru', 'Skru plat', [2.6, 22.3, 1.5], [-1.8, 1.8].flatMap(x => [S(0.42, 0.42, 'z', x, 0, 0, C.gold, { n: 6 }), S(0.56, 0.1, 'z', x, 0, -0.2, C.steel), S(0.2, 0.04, 'z', x, 0, 0.215, '#17191a', { n: 6, b: 0 })]), { at: [1.8, 0, 0.2] }),
      part('pembaca', 'Pembaca kad', [10.4, 13, -0.6], [E(RR(2.7, 4.4, 0.4), 0.8, 'z', 0, 0, 0, C.black, { m: 'licin', b: 0.16 }), X(1.7, 1.7, 'z', 0, -0.5, 0.405, 'kad'), O(1.0, 0.03, 'z', 0, -0.5, 0.41, '#59676b')]),
      part('lampu', 'Lampu pembaca', [10.4, 14.4, -0.18], [K(1.4, 0.18, 0.08, 0, 0, 0, C.dark, { b: 0.02 })], { tint: lamp(w, id, g) }),
      part('kabel', 'Kabel rangkaian', [10.4, 15.65, -0.7], [K(0.62, 0.7, 0.5, 0, 0, 0, C.dark, { b: 0.08 }), S(0.2, 0.3, 'y', 0, 0.42, 0, C.black, { m: 'getah' })])
    ], cables: [{ a: 'kabel', ao: [0, 0.5, 0], da: [0, 2, 0], b: [8, 26.4, -0.6], db: [2, -1, 0], c: C.blue, r: 0.12, m: 'plastik' }] };
  }
  K3['door.align'] = (w, d) => ({ scene: doorway(w, d), steps: [
    { p: 'daun', t: 'Buka pintu supaya platnya mudah dicapai', v: 'depan', f: [['daun', { ry: -20 }], ['magnet', { ry: -20, x: -1.01, z: 3.14 }], ['skru', { ry: -20, x: -1.22, z: 3.1 }]] },
    { p: 'skru', t: 'Longgarkan dua skru plat', h: 'z', v: 'atas', f: [['skru', { z: 3.5, x: -1.36 }]], no: { elektro: 'Magnetnya elok. Platnya yang senget.', magnet: 'Longgarkan skrunya dahulu.' } },
    { p: 'magnet', t: 'Luruskan plat supaya selari dengan magnet', v: 'atas', f: [['magnet', { rz: 0, y: 0.18 }]] },
    { p: 'skru', t: 'Ketatkan semula skru', h: 'z', v: 'atas', f: [['skru', { z: 3.1, x: -1.22 }]] },
    { p: 'daun', t: 'Tutup pintu dan dengar bunyi klik magnet', v: 'depan', f: [['daun', { ry: 0 }], ['magnet', { ry: 0, x: 0, z: 0 }], ['skru', { ry: 0, x: 0, z: 0 }]] },
    { p: 'pembaca', t: 'Uji dengan kad akses', v: 'tepi', f: [['lampu', { tint: lamp(w, d, w.doors[d]) }]] }] });

  /* ===================== Pemeriksaan ===================== */
  const VIEW = { kuasa: 'belakang', lan: 'belakang', jack: 'dinding', Monitor: 'skrin', kipas: 'dalam', 'Papan kekunci': 'depan', Tetikus: 'depan', 'Set kepala': 'depan', butang: 'depan' };
  const T = { kuasa: 'Periksa kabel kuasa', butang: 'Lihat butang kuasa', lan: 'Periksa kabel LAN', jack: 'Periksa soket dinding', kipas: 'Dengar kipas CPU', Monitor: 'Lihat monitor', skrin: 'Baca skrin', kord: 'Periksa kord gagang', kabel: 'Periksa kabel rangkaian', belakang: 'Buka laluan kertas belakang', dulang: 'Periksa dulang dan penggelek', uplink: 'Lihat lampu uplink', cakera: 'Lihat lampu empat cakera', psu: 'Lihat bekalan kuasa', ac: 'Periksa penyaman udara', ups: 'Lihat lampu UPS', lampu: 'Lihat lampu status', kanta: 'Periksa kanta', magnet: 'Periksa plat magnet' };
  K3.look = (w, d) => {
    let scene, map = {}, views = VIEW, side = d.startsWith('PRN') || d === 'BILIK' ? {} : null, T2 = {};
    if (d === 'BILIK') { scene = rack(w, 'FS01'); views = { ac: 'ac', dulang: 'ac', ups: 'ups' }; map = { ups: ['ups', 'muka', 'pintas'] }; T2 = { dulang: 'Periksa dulang air' }; }
    else if (w.pcs[d]) { scene = pc(w, d); map = { kuasa: ['kuasa', 'soketkuasa'], kipas: ['panel', 'kipas'], psu: ['panel'] }; views = Object.assign({}, VIEW, { kipas: 'siap' }); T2 = { kipas: 'Dengar kipas di sebalik panel sisi' }; }
    else if (d.startsWith('TEL-')) { scene = phone(w, d.slice(4)); views = { skrin: 'depan', kord: 'sisi', kabel: 'belakang' }; map = { skrin: ['skrin', 'telefon'], kord: ['kord', 'gagang'] }; }
    else if (w.prn[d]) { scene = printer(w, d); views = { skrin: 'skrin', belakang: 'belakang', dulang: 'dulang' }; }
    else if (w.sw[d]) { scene = cabinet(w, d); views = { kuasa: 'dalam', uplink: 'uplink' }; map = { uplink: ['uplink', 'fiber'], kuasa: ['kuasa', 'suis'] }; T2 = { kuasa: 'Lihat lampu kuasa suis' }; }
    else if (w.srv[d]) { scene = rack(w, d); views = { cakera: 'unit', psu: 'belakang', lan: 'belakang' }; map = { cakera: ['bay1', 'bay2', 'bay3', 'bay4', 'pelayan'], psu: ['psu1', 'psu2'] }; T2 = { lan: 'Periksa kabel rangkaian' }; }
    else if (w.aps[d]) { scene = ceiling(w, d); views = { lampu: 'bawah', kabel: 'dekat' }; map = { lampu: ['lampu', 'ap'] }; }
    else if (w.cams[d]) { scene = camera(w, d); views = { lampu: 'dekat', kanta: 'dekat', kabel: 'belakang' }; map = { kanta: w.cams[d].dirty ? ['kanta', 'sarang'] : ['kanta'] }; }
    else { scene = doorway(w, d); views = { lampu: 'tepi', magnet: 'atas', kabel: 'tepi' }; map = { magnet: ['magnet', 'elektro', 'skru'], lampu: ['lampu', 'pembaca'] }; }
    const fx = { belakang: [['belakang', { rx: -100 }]], dulang: side && w.prn[d] ? [['dulang', { z: 7.5 }], ['penutup', { rx: 96 }]] : [] };
    if (w.sw[d]) scene.parts = scene.parts.filter(p => p.id !== 'pintu');   // pintu kabinet dibuka semasa memeriksa
    return { any: true, scene, steps: IT.inspect(w, d).map(([p, text, bad]) => ({ p: map[p] || p, t: T2[p] || T[p] || 'Periksa ' + p.toLowerCase(), v: views[p] || 'depan', say: text, bad, f: fx[p] || [] })) };
  };

  // Tampung bahagian tambahan dan pilihan kabel yang diisytiharkan oleh kerja
  Object.keys(K3).forEach(k => {
    const f = K3[k]; K3[k] = (...a) => {
      const j = f(...a);
      if (j.more) j.scene.parts.push(...j.more);
      if (j.wire) j.scene.cables.push({ a: 'hujung', ao: [0.9, 0, 0], da: [1.8, -0.5, 0.2], b: 'hujung2', bo: [0, 0, 0.9], db: [0, -1.1, 2], c: C.tape, r: 0.11, m: 'plastik' });
      if (j.cord) j.scene.cables.push({ a: 'kordok', ao: [-0.7, 0, 0], da: [-1.6, 0.1, 1.2], b: 'gagang', bo: [0, -0.1, 3.25], db: [-0.8, -0.9, 2.0], c: C.black, r: 0.085, coil: 18, cr: 0.27 });
      return j;
    };
  });
})(typeof window !== 'undefined' ? window : globalThis);
