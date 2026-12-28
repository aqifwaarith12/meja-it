/* Enjin 3D sendiri dengan WebGL2, tanpa pustaka luar, supaya permainan masih boleh dibuka terus daripada fail.
   Pencahayaan berasaskan fizik (GGX), pantulan bilik, bayang lembut dan oklusi ambien. Bila adegan pegun, beberapa puluh
   bingkai dicampur supaya tepi, bayang dan pantulan menjadi licin; selepas itu GPU berehat.

   Satu adegan = senarai bahagian, setiap bahagian = senarai bentuk ['jenis', A, B, C, x, y, z, warna, pilihan]:
     k lebar, tinggi, dalam            kotak berserong          s jejari, panjang, paksi        silinder (r2 = jejari hujung)
     b rx, ry, rz                      bujur (q = kepetakan)    p lebar, tinggi, arah           satah satu muka
     o jejari, tebal, paksi            gelang (a = [dari, ke])  l [[r, h]...], paksi            bentuk larik
     e [[u, v]...], dalam, paksi       poligon disemperit       u [[x, y, z]...], jejari        tiub melalui titik
     h lebar, tinggi, [tebal, paksi, jejari]  plat berlubang    x lebar, tinggi, arah, ..., 'lukisan|hujah'  pelekat (lihat lukisan.js)
   Pilihan: b serong, m bahan, e cahaya, r [rx, ry, rz] putaran pada pusat bentuk, rr putaran kedua, g kekasaran. */
(function () {
  'use strict';
  const IT = window.IT, RAD = Math.PI / 180, TAU = Math.PI * 2;
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const norm = a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const mul = (a, b) => { const o = new Float32Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; };
  const persp = (fov, asp, n, f) => { const t = 1 / Math.tan(fov / 2); return new Float32Array([t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]); };
  const ortho = (r, n, f) => new Float32Array([1 / r, 0, 0, 0, 0, 1 / r, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1]);
  const look = (e, t, up) => { const z = norm(sub(e, t)), x = norm(cross(up, z)), y = cross(z, x); return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]); };
  const pose = (p, r) => { // putar x, kemudian y, kemudian z
    const cx = Math.cos(r[0] * RAD), sx = Math.sin(r[0] * RAD), cy = Math.cos(r[1] * RAD), sy = Math.sin(r[1] * RAD), cz = Math.cos(r[2] * RAD), sz = Math.sin(r[2] * RAD);
    return new Float32Array([cz * cy, sz * cy, -sy, 0, cz * sy * sx - sz * cx, sz * sy * sx + cz * cx, cy * sx, 0, cz * sy * cx + sz * sx, sz * sy * cx - cz * sx, cy * cx, 0, p[0], p[1], p[2], 1]);
  };
  const xf = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14]];
  const rot = (m, p) => [m[0] * p[0] + m[4] * p[1] + m[8] * p[2], m[1] * p[0] + m[5] * p[1] + m[9] * p[2], m[2] * p[0] + m[6] * p[1] + m[10] * p[2]];
  const inv = (m, p, dir) => { const q = dir ? p : [p[0] - m[12], p[1] - m[13], p[2] - m[14]]; return [m[0] * q[0] + m[1] * q[1] + m[2] * q[2], m[4] * q[0] + m[5] * q[1] + m[6] * q[2], m[8] * q[0] + m[9] * q[1] + m[10] * q[2]]; };
  const lin = {}, rgb = h => lin[h] || (lin[h] = [1, 3, 5].map(i => Math.pow(parseInt(h.slice(i, i + 2), 16) / 255, 2.2)));

  /* ---- Bahan: [kekasaran, logam, corak] ---- */
  const MAT = {
    plastik: [0.48, 0, 5], licin: [0.2, 0, 0], getah: [0.72, 0, 5], cat: [0.42, 0, 5], logam: [0.34, 1, 0], berus: [0.4, 1, 4], krom: [0.14, 1, 0], galvani: [0.42, 0.6, 9],
    kayu: [0.42, 0, 1], dinding: [0.92, 0, 2], permaidani: [1, 0, 3], jubin: [0.3, 0, 7], siling: [0.95, 0, 8], kaca: [0.05, 0, 0], kertas: [0.85, 0, 0], kotak: [0.88, 0, 10], kain: [1, 0, 11], pcb: [0.38, 0, 0], emas: [0.25, 1, 0], air: [0.04, 0, 0]
  };

  /* ---- Bentuk: setiap fungsi menambah segi tiga [titik, normal, uv] di sekitar asalan ---- */
  const Z2 = [0, 0];
  function tri(o, a, b, c, na, nb, nc, ta, tb, tc) { const n = cross(sub(b, a), sub(c, a)); if (n[0] * n[0] + n[1] * n[1] + n[2] * n[2] < 1e-14) return; if (dot(n, add(add(na, nb), nc)) < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; [tb, tc] = [tc, tb]; } o.push([a, na, ta || Z2], [b, nb, tb || Z2], [c, nc, tc || Z2]); }
  const quad = (o, p, n, t) => { t = t || [Z2, Z2, Z2, Z2]; tri(o, p[0], p[1], p[2], n[0], n[1], n[2], t[0], t[1], t[2]); tri(o, p[0], p[2], p[3], n[0], n[2], n[3], t[0], t[2], t[3]); };
  // (u, v, w): w sepanjang paksi. z: u=x v=y, x: u=z v=y, y: u=x v=z
  const put3 = { z: (u, v, w) => [u, v, w], x: (u, v, w) => [w, v, u], y: (u, v, w) => [u, w, v] };
  function box(o, w, h, d, opt) {
    const H = [w / 2, h / 2, d / 2], b = Math.min(opt.b === undefined ? 0.07 : opt.b, ...H.map(x => x * 0.45)), S = [-1, 1];
    const at = (a, x, y, z) => { const v = [0, 0, 0]; v[a] = x; v[(a + 1) % 3] = y; v[(a + 2) % 3] = z; return v; }, ax = (a, s) => { const v = [0, 0, 0]; v[a] = s; return v; };
    for (let a = 0; a < 3; a++) {
      const u = H[(a + 1) % 3] - b, v = H[(a + 2) % 3] - b;
      for (const s of S) { const n = ax(a, s); quad(o, [[-u, -v], [u, -v], [u, v], [-u, v]].map(q => at(a, s * H[a], q[0], q[1])), [n, n, n, n]); }
      if (b > 0) for (const s of S) for (const t of S) { const n1 = ax((a + 1) % 3, s), n2 = ax((a + 2) % 3, t), l = H[a] - b; quad(o, [at(a, -l, s * H[(a + 1) % 3], t * v), at(a, l, s * H[(a + 1) % 3], t * v), at(a, l, s * u, t * H[(a + 2) % 3]), at(a, -l, s * u, t * H[(a + 2) % 3])], [n1, n1, n2, n2]); }
    }
    if (b > 0) for (const x of S) for (const y of S) for (const z of S) { const i = H.map(q => q - b); tri(o, [x * H[0], y * i[1], z * i[2]], [x * i[0], y * H[1], z * i[2]], [x * i[0], y * i[1], z * H[2]], [x, 0, 0], [0, y, 0], [0, 0, z]); }
  }
  function lathe(o, P, axis, opt) {
    const F = put3[axis], big = Math.max(...P.map(p => p[0])), N = opt.n || (big > 2.5 ? 64 : big > 0.7 ? 40 : big > 0.25 ? 24 : 14);
    const seg = P.slice(1).map((q, i) => { const a = q[0] - P[i][0], b = q[1] - P[i][1], l = Math.hypot(a, b) || 1; return [b / l, -a / l]; });
    const soft = (i, j) => { const a = seg[i], b = seg[j]; if (!b || a[0] * b[0] + a[1] * b[1] < (opt.sm ? 0.3 : 0.94)) return a; const l = Math.hypot(a[0] + b[0], a[1] + b[1]); return [(a[0] + b[0]) / l, (a[1] + b[1]) / l]; };
    for (let k = 0; k < seg.length; k++) {
      const [r0, h0] = P[k], [r1, h1] = P[k + 1], n0 = soft(k, k - 1), n1 = soft(k, k + 1);
      for (let i = 0; i < N; i++) { const a = i / N * TAU, b = (i + 1) / N * TAU, c1 = Math.cos(a), s1 = Math.sin(a), c2 = Math.cos(b), s2 = Math.sin(b); quad(o, [F(c1 * r0, s1 * r0, h0), F(c2 * r0, s2 * r0, h0), F(c2 * r1, s2 * r1, h1), F(c1 * r1, s1 * r1, h1)], [F(c1 * n0[0], s1 * n0[0], n0[1]), F(c2 * n0[0], s2 * n0[0], n0[1]), F(c2 * n1[0], s2 * n1[0], n1[1]), F(c1 * n1[0], s1 * n1[0], n1[1])]); }
    }
  }
  function cyl(o, r, h, axis, opt) {
    const q = opt.r2 === undefined ? r : opt.r2, b = Math.min(opt.b === undefined ? 0.05 : opt.b, r * 0.3, h * 0.3);
    lathe(o, [[0, -h / 2], [Math.max(0, r - b), -h / 2], [r, -h / 2 + b], [q, h / 2 - b], [Math.max(0, q - b), h / 2], [0, h / 2]], axis, opt);
  }
  function ball(o, R, opt) {
    const N = 32, M = 20, e = 2 / (opt.q || 2), pw = (x, k) => Math.sign(x) * Math.pow(Math.abs(x), k);
    const at = (i, j) => { const t = j / M * Math.PI, f = i / N * TAU, st = Math.sin(t), ct = Math.cos(t), cf = Math.cos(f), sf = Math.sin(f), g = 2 - e; return [[R[0] * pw(st, e) * pw(cf, e), R[1] * pw(ct, e), R[2] * pw(st, e) * pw(sf, e)], norm([pw(st, g) * pw(cf, g) / R[0], pw(ct, g) / R[1], pw(st, g) * pw(sf, g) / R[2]])]; };
    for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const q = [at(i, j), at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]; quad(o, q.map(v => v[0]), q.map(v => v[1])); }
  }
  function sweep(o, C, r, K, closed) { // tiub mengikut senarai pusat; bingkai diangkut supaya tidak berpintal
    let ref = Math.abs(norm(sub(C[1], C[0]))[1]) > 0.9 ? [1, 0.1, 0] : [0.05, 1, 0.1]; const L = C.length, ring = [];
    for (let i = 0; i < L; i++) { const d = norm(sub(C[closed ? (i + 1) % L : Math.min(L - 1, i + 1)], C[closed ? (i + L - 1) % L : Math.max(0, i - 1)])), u = norm(cross(ref, d)), v = cross(d, u); ref = v; ring.push(Array.from({ length: K }, (_, k) => { const a = k / K * TAU, n = add([u[0] * Math.cos(a), u[1] * Math.cos(a), u[2] * Math.cos(a)], v, Math.sin(a)); return [add(C[i], n, r), n]; })); if (!closed && (i === 0 || i === L - 1)) { const n = i ? d : [-d[0], -d[1], -d[2]], R = ring[i]; for (let k = 0; k < K; k++) tri(o, C[i], R[k][0], (R[k + 1] || ringAt(C[i], u, v, 0, r))[0], n, n, n); } }
    for (let i = 0; i < L - 1; i++) for (let k = 0; k < K; k++) { const q = [ring[i][k], ring[i][(k + 1) % K], ring[i + 1][(k + 1) % K], ring[i + 1][k]]; quad(o, q.map(x => x[0]), q.map(x => x[1])); }
  }
  const ringAt = (c, u, v, a, r) => [add(add(c, u, Math.cos(a) * r), v, Math.sin(a) * r)];
  function torus(o, R, r, axis, opt) { const F = put3[axis], a = opt.a || [0, 360], N = Math.max(8, Math.round((a[1] - a[0]) / (R > 1 ? 7 : 12))); sweep(o, Array.from({ length: N + 1 }, (_, i) => { const t = (a[0] + (a[1] - a[0]) * i / N) * RAD; return F(Math.cos(t) * R, Math.sin(t) * R, 0); }), r, r > 0.12 ? 14 : 7); }
  function smooth(P, n) { // Catmull-Rom
    const o = [], g = i => P[Math.max(0, Math.min(P.length - 1, i))];
    for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1, 2].map(j => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t))); }
    o.push(P[P.length - 1]); return o;
  }
  function extrude(o, poly, d, axis, opt) {
    const F = put3[axis]; let area = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length]; area += p[0] * q[1] - q[0] * p[1]; }); const P = area < 0 ? poly.slice().reverse() : poly, L = P.length, b = Math.min(opt.b === undefined ? 0.06 : opt.b, d * 0.45);
    const E = P.map((p, i) => { const q = P[(i + 1) % L], x = q[1] - p[1], y = p[0] - q[0], l = Math.hypot(x, y) || 1; return [x / l, y / l]; });
    const avg = i => { const a = E[(i + L - 1) % L], c = E[i], l = Math.hypot(a[0] + c[0], a[1] + c[1]) || 1; return [(a[0] + c[0]) / l, (a[1] + c[1]) / l, a[0] * c[0] + a[1] * c[1]]; }, V = P.map((_, i) => avg(i));
    const I = P.map((p, i) => { const k = b / Math.max(0.5, Math.sqrt((1 + V[i][2]) / 2)); return [p[0] - V[i][0] * k, p[1] - V[i][1] * k]; }), mid = I.reduce((a, p) => [a[0] + p[0] / L, a[1] + p[1] / L], [0, 0]);
    for (let i = 0; i < L; i++) {
      const j = (i + 1) % L, n1 = V[i][2] > 0.8 ? V[i] : E[i], n2 = V[j][2] > 0.8 ? V[j] : E[i], h = d / 2 - b, a = F(n1[0], n1[1], 0), c = F(n2[0], n2[1], 0);
      quad(o, [F(P[i][0], P[i][1], -h), F(P[j][0], P[j][1], -h), F(P[j][0], P[j][1], h), F(P[i][0], P[i][1], h)], [a, c, c, a]);
      for (const s of [-1, 1]) { const f = F(0, 0, s); if (b > 0) quad(o, [F(P[i][0], P[i][1], s * h), F(P[j][0], P[j][1], s * h), F(I[j][0], I[j][1], s * d / 2), F(I[i][0], I[i][1], s * d / 2)], [a, c, f, f]); tri(o, F(mid[0], mid[1], s * d / 2), F(I[i][0], I[i][1], s * d / 2), F(I[j][0], I[j][1], s * d / 2), f, f, f); }
    }
  }
  function holed(o, w, h, spec) {
    const [t, axis, R] = spec, F = put3[axis], c = Math.atan2(h, w), A = [c, Math.PI - c, Math.PI + c, TAU - c].concat(Array.from({ length: 48 }, (_, i) => i / 48 * TAU)).sort((a, b) => a - b).filter((a, i, l) => !i || a - l[i - 1] > 1e-4);
    const out = a => { const x = Math.cos(a), y = Math.sin(a), k = Math.min(w / 2 / Math.max(1e-6, Math.abs(x)), h / 2 / Math.max(1e-6, Math.abs(y))); return [x * k, y * k]; };
    A.forEach((a, i) => { const b = i + 1 < A.length ? A[i + 1] : A[0] + TAU, p = out(a), q = out(b), r = [Math.cos(a) * R, Math.sin(a) * R], s = [Math.cos(b) * R, Math.sin(b) * R], e = norm([q[1] - p[1], p[0] - q[0], 0]), ne = F(e[0], e[1], 0);
      for (const g of [-1, 1]) { const n = F(0, 0, g); quad(o, [F(...p, g * t / 2), F(...q, g * t / 2), F(...s, g * t / 2), F(...r, g * t / 2)], [n, n, n, n]); }
      quad(o, [F(...p, -t / 2), F(...q, -t / 2), F(...q, t / 2), F(...p, t / 2)], [ne, ne, ne, ne]); const n1 = F(-Math.cos(a), -Math.sin(a), 0), n2 = F(-Math.cos(b), -Math.sin(b), 0); quad(o, [F(...r, -t / 2), F(...s, -t / 2), F(...s, t / 2), F(...r, t / 2)], [n1, n2, n2, n1]); });
  }
  const DIR = { z: [[0, 0, 1], [1, 0, 0], [0, 1, 0]], '-z': [[0, 0, -1], [-1, 0, 0], [0, 1, 0]], x: [[1, 0, 0], [0, 0, -1], [0, 1, 0]], '-x': [[-1, 0, 0], [0, 0, 1], [0, 1, 0]], y: [[0, 1, 0], [1, 0, 0], [0, 0, -1]], '-y': [[0, -1, 0], [1, 0, 0], [0, 0, 1]] };
  function plane(o, w, h, dir, T) { const [n, u, v] = DIR[dir]; quad(o, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(q => add(add([0, 0, 0], u, q[0] * w / 2), v, q[1] * h / 2)), [n, n, n, n], T && [[T[0], T[3]], [T[2], T[3]], [T[2], T[1]], [T[0], T[1]]]); }

  function pack(o, tris, col, e, mt) { for (const [p, n, t] of tris) o.push(p[0], p[1], p[2], n[0], n[1], n[2], col[0], col[1], col[2], e, mt[0], mt[1], mt[2], t[0], t[1]); }
  function build(m, atlas) {
    const o = [], dec = [], hit = [];
    for (const a of m) {
      const [k, A, B, C, x, y, z, col] = a, opt = a[8] || {}, T = [];
      if (k === 'k') box(T, A, B, C, opt); else if (k === 's') cyl(T, A, B, C, opt); else if (k === 'b') ball(T, [A, B, C], opt); else if (k === 'p') plane(T, A, B, C); else if (k === 'o') torus(T, A, B, C, opt);
      else if (k === 'l') lathe(T, A, B, opt); else if (k === 'e') extrude(T, A, B, C, opt); else if (k === 'u') sweep(T, opt.lurus ? A : smooth(A, opt.n || 9), B, opt.k || (B > 0.12 ? 12 : 8)); else if (k === 'h') holed(T, A, B, C); else if (k === 'x') plane(T, A, B, C, atlas[col + '@' + A + 'x' + B]);
      const R = opt.rr ? mul(pose([0, 0, 0], opt.rr), pose([0, 0, 0], opt.r || [0, 0, 0])) : opt.r && pose([0, 0, 0], opt.r), lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
      for (const v of T) { if (R) { v[0] = rot(R, v[0]); v[1] = rot(R, v[1]); } v[0] = [v[0][0] + x, v[0][1] + y, v[0][2] + z]; for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], v[0][i]); hi[i] = Math.max(hi[i], v[0][i]); } }
      if (k !== 'p') hit.push([lo.map((v, i) => (v + hi[i]) / 2), lo.map((v, i) => (hi[i] - v) / 2), k === 'x' ? -1 : o.length / 15, T.length]);
      const mt = (MAT[opt.m] || MAT.plastik).slice(); if (opt.g !== undefined) mt[0] = opt.g;
      if (k === 'x') pack(dec, T, [1, 1, 1], opt.e || 0, [opt.g === undefined ? 0.5 : opt.g, opt.m === 'logam' ? 1 : 0, 6]); else pack(o, T, rgb(col), opt.e || 0, mt);
    }
    const solid = o.length / 15; for (const v of dec) o.push(v);
    return { data: new Float32Array(o), hit, solid };
  }

  /* ---- Pelekat: semua lukisan satu adegan dikumpul dalam satu tekstur ---- */
  function paint(parts, cv) {
    const want = new Map(); parts.forEach(p => p.m.forEach(a => { if (a[0] === 'x') want.set(a[7] + '@' + a[1] + 'x' + a[2], { s: a[7], w: a[1], h: a[2], q: (a[8] || {}).q || 100 }); }));
    const SZ = 2048, L = [...want.entries()], map = {}; cv.width = cv.height = SZ; const g = cv.getContext('2d');
    for (let k = 1; k > 0.05; k *= 0.8) {
      let x = 4, y = 4, row = 0, ok = true; const box = [];
      L.map(([id, d]) => { const f = Math.min(1, 1000 / (Math.max(d.w, d.h) * d.q)) * k * d.q; return [id, d, Math.max(8, Math.round(d.w * f)), Math.max(8, Math.round(d.h * f))]; }).sort((a, b) => b[3] - a[3]).forEach(q => { if (x + q[2] + 8 > SZ) { x = 4; y += row + 8; row = 0; } if (y + q[3] + 4 > SZ) ok = false; box.push([q, x, y]); x += q[2] + 8; row = Math.max(row, q[3]); });
      if (!ok) continue;
      box.forEach(([[id, d, w, h], X, Y]) => { g.save(); g.beginPath(); g.rect(X, Y, w, h); g.clip(); g.translate(X, Y); const [name, ...args] = d.s.split('|'); (IT.Lukis[name] || IT.Lukis.teks)(g, w, h, args); g.restore(); map[id] = [X / SZ, Y / SZ, (X + w) / SZ, (Y + h) / SZ]; }); break;
    }
    return map;
  }

  /* ---- Penterjemah GPU ---- */
  const HEAD = '#version 300 es\nprecision highp float;precision highp int;precision highp sampler2DShadow;\n';
  const VS = HEAD + `layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec3 aM;layout(location=4) in vec2 aU;
    uniform mat4 uM,uV,uP;out vec3 vP,vL,vN,vW;out vec4 vC;flat out vec3 vM;out vec2 vU;
    void main(){vec4 w=uM*vec4(aP,1.);vP=aP;vL=aN;vW=w.xyz;vN=mat3(uM)*aN;vC=aC;vM=aM;vU=aU;gl_Position=uP*(uV*w);}`;
  const FS = HEAD + `in vec3 vP,vL,vN,vW;in vec4 vC;flat in vec3 vM;in vec2 vU;out vec4 oC;
    uniform sampler2DShadow uT;uniform sampler2D uD,uA;uniform mat4 uV,uP,uL;uniform vec3 uEye,uSun;uniform vec4 uTint;uniform float uTe,uHi,uSeed,uAcc,uKey;uniform vec2 uNF,uRes;
    float h1(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
    float no(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fb(vec3 p){return no(p)*.55+no(p*2.1+7.)*.28+no(p*4.3+3.)*.17;}
    vec3 bump(vec3 p,float f,float a){vec2 e=vec2(.35,0.);p*=f;float c=no(p);return a*vec3(no(p+e.xyy)-c,no(p+e.yxy)-c,no(p+e.yyx)-c)/.35;}
    // Bilik di sekeliling adegan: lantai, dinding, siling berlampu dan tingkap besar. Inilah yang dilihat dalam pantulan.
    vec3 env(vec3 d,float r){vec3 c=mix(vec3(.17,.155,.14),vec3(.50,.49,.47),smoothstep(-.3-r*.5,.12+r*.4,d.y));c=mix(c,vec3(.72,.73,.74),smoothstep(.3-r*.3,.8+r*.2,d.y));
      float w=.03+r*.6;if(d.y>.03){vec2 q=abs(fract(d.xz/d.y*.42+vec2(.31,.12))-.5);float l=smoothstep(.17+w*.5,.17-w*.4,q.x)*smoothstep(.36+w*.5,.36-w*.4,q.y);c+=vec3(3.4,3.5,3.6)*l*smoothstep(.03,.3,d.y)*mix(1.,.55,r);}
      vec3 s=normalize(vec3(uSun.x,.18,uSun.z)),u=normalize(cross(vec3(0,1,0),s));float k=dot(d,s);if(k>0.){vec2 q=abs(vec2(dot(d,u),d.y-.16)/k);float b=smoothstep(.62+w,.62-w*.6,q.x)*smoothstep(.34+w,.34-w*.6,q.y);b*=mix(smoothstep(.0,.03+r*.4,abs(q.x-.2)),1.,min(1.,r*2.));c+=vec3(3.6,3.7,3.9)*b*mix(1.,.6,r);}return c;}
    vec3 amb(vec3 n){vec3 c=mix(vec3(.30,.27,.24),vec3(.86,.88,.90),n.y*.5+.5);vec3 s=normalize(vec3(uSun.x,.25,uSun.z));return c+vec3(.26,.27,.29)*max(dot(n,s)*.6+.3,0.);}
    float gn(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
    float shade(vec3 n){vec4 s=uL*vec4(vW+n*.05,1.);vec3 p=s.xyz*.5+.5;if(p.x<.0||p.x>1.||p.y<.0||p.y>1.||p.z>1.)return 1.;p.z-=.0005;float a=(gn(gl_FragCoord.xy)+uSeed*.618)*6.2832,o=0.;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));for(int i=0;i<9;i++){float f=float(i);vec2 q=R*vec2(cos(f*2.4),sin(f*2.4))*sqrt((f+.5)/9.);o+=texture(uT,vec3(p.xy+q*mix(.0016,.0007,uAcc),p.z));}return o/9.;}
    float vz(float d){return -2.*uNF.x*uNF.y/(uNF.x+uNF.y-(d*2.-1.)*(uNF.y-uNF.x));}
    float occ(vec3 n){vec3 p=(uV*vec4(vW,1.)).xyz,m=normalize(mat3(uV)*n),t=normalize(cross(m,abs(m.y)<.9?vec3(0,1,0):vec3(1,0,0))),b=cross(m,t);float g=fract(gn(gl_FragCoord.xy)+uSeed*.618),h=fract(gn(gl_FragCoord.yx+17.)+uSeed*.7548),o=0.;
      for(int i=0;i<12;i++){float f=float(i),u=(f+g)/12.,a=f*2.39996+h*6.2832,r=sqrt(u);float l=.06+2.6*pow(fract(h+f*.618),1.8);vec3 s=p+m*.035+(t*cos(a)*r+b*sin(a)*r+m*sqrt(1.-u))*l;vec4 c=uP*vec4(s,1.);vec2 q=c.xy/c.w*.5+.5;float z=vz(texture(uD,q).r);o+=step(s.z+.03,z)*smoothstep(1.,0.,(z-s.z-l*1.2)/2.);}return 1.-o/12.;}
    void main(){
      vec3 n=normalize(vN),g=n,v=normalize(uEye-vW),c=vC.rgb;float e=vC.a,ro=vM.x,me=vM.y;int k=int(vM.z+.5);
      vec3 p=vP,w=fwidth(vP);float px=max(w.x,max(w.y,w.z)),fade;
      if(k==6){vec4 t=texture(uA,vU);if(t.a<mix(.5,clamp(h1(vec3(gl_FragCoord.xy,uSeed*7.+1.)),.02,.98),uAcc))discard;c=pow(t.rgb/max(t.a,.001),vec3(2.2));if(uTint.a>.5){if(uTe<.5)c=uTint.rgb;e=max(e,uTe);}}
      else if(uTint.a>.5){c=uTint.rgb;e=uTe;}
      else if(k==1){vec3 q=vec3(p.x*.16,p.y*2.,p.z*1.5);float r=fb(q+fb(q*.7)*1.6),l=no(vec3(p.x*.9,p.y*20.,p.z*26.));fade=1./(1.+px*px*900.);c*=mix(.72,1.18,r)*(1.-.16*l*fade)*vec3(1.,.985,.96);ro+=.16*r-.05;n=normalize(n+mat3(1.)*bump(vec3(p.x*.08,p.y,p.z),22.,.03)*fade);}
      else if(k==2){fade=1./(1.+px*px*160.);n=normalize(n+bump(p,5.,.035)*fade);c*=.985+.03*fb(p*.25);}
      else if(k==3){fade=1./(1.+px*px*500.);vec2 q=p.xz/6.2,i=floor(q),f=fract(q);float a=mod(i.x+i.y,2.);c*=mix(1.,.62+.76*no(p*vec3(a>.5?26.:11.,14.,a>.5?11.:26.)),fade)*(.95+.07*a)*(.9+.2*fb(p*.6));vec2 s=min(f,1.-f)*6.2;c*=mix(.72,1.,smoothstep(.0,.07+px*2.,min(s.x,s.y)));n=normalize(n+bump(p,18.,.22)*fade);}
      else if(k==4){vec3 a=abs(vL);float l=a.x>.6?no(vec3(p.x,p.y*2.,p.z*70.)):a.y>.6?no(vec3(p.x*2.,p.y,p.z*70.)):no(vec3(p.x*2.,p.y*70.,p.z));fade=1./(1.+px*px*3000.);c*=1.-.14*l*fade;ro+=.14*l*fade;}
      else if(k==5){fade=1./(1.+px*px*2600.);n=normalize(n+bump(p,30.,.05)*fade);ro+=.06*fb(p*1.7)-.03;}
      else if(k==7){vec2 q=p.xz/4.6,f=fract(q);vec2 s=min(f,1.-f)*4.6;float l=min(s.x,s.y);c*=.93+.12*fb(p*2.2)*(.6+.8*h1(vec3(floor(q),3.)));fade=1./(1.+px*px*500.);c*=1.-.12*step(.72,no(p*16.))*fade;float j=smoothstep(.035+px,.02,l);c*=1.-.62*j;ro=mix(ro+.12*fb(p*1.3),.9,j);}
      else if(k==8){fade=1./(1.+px*px*260.);float h=smoothstep(.70,.78,no(p*vec3(5.,1.,9.)));c*=1.-.42*h*fade;c*=.96+.06*no(p*3.);n=normalize(n+bump(p,8.,.08)*fade);}
      else if(k==9){vec3 a=abs(vL),q=p*2.6;float l=a.x>.6?no(vec3(q.z*1.1,q.y*.6,1.)+fb(q)*1.2):no(vec3(q.x,q.y*.6,q.z)+fb(q)*1.2);l=floor(l*5.)/5.;c*=.86+.22*l;ro+=.12*l-.04;}
      else if(k==10){fade=1./(1.+px*px*900.);c*=.9+.16*fb(p*vec3(1.2,6.,1.2))-.05*step(.6,no(p*18.))*fade;n=normalize(n+bump(p,14.,.05)*fade);}
      else if(k==11){fade=1./(1.+px*px*400.);c*=mix(1.,.66+.68*no(p*15.),fade);n=normalize(n+bump(p,11.,.5)*fade);}
      ro=clamp(ro,.05,1.);float nv=max(dot(n,v),.02),ao=occ(g),nl=max(dot(n,uSun),0.),sh=nl>0.?shade(g):0.;
      vec3 f0=mix(vec3(.045),c,me),df=c*(1.-me),h=normalize(uSun+v);float nh=max(dot(n,h),0.),a=ro*ro,a2=a*a,dn=nh*nh*(a2-1.)+1.,D=a2/(3.1416*dn*dn),kk=(ro+1.)*(ro+1.)/8.,G=.25/((nv*(1.-kk)+kk)*(nl*(1.-kk)+kk)),fr=pow(1.-max(dot(h,v),0.),5.);
      vec3 key=vec3(1.,.955,.88)*uKey*sh*nl,o=key*(df+(f0+(1.-f0)*fr)*min(D*G*3.1416,24.));
      vec3 mao=mix(vec3(ao),vec3(1.),c*.35*(1.-ao));o+=df*amb(n)*mao;
      vec4 q=ro*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04);float a4=min(q.x*q.x,exp2(-9.28*nv))*q.x+q.y;vec2 ab=vec2(-1.04,1.04)*a4+q.zw;vec3 R=reflect(-v,n);
      o+=env(R,ro)*(f0*ab.x+ab.y)*clamp(pow(nv+ao,exp2(-12.*ro-1.))-1.+ao,0.,1.);
      o=mix(o,c*1.3+env(R,.12)*.03,e);float rim=pow(1.-max(dot(g,v),0.),2.);o=mix(o,vec3(1.5,.86,.06),uHi*(.30+.5*rim));
      o*=.70;o=(o*(2.51*o+.03))/(o*(2.43*o+.59)+.14);o=pow(clamp(o,0.,1.),vec3(1./2.2));vec2 s=gl_FragCoord.xy/uRes-.5;o*=1.-.22*dot(s,s);oC=vec4(o+(gn(gl_FragCoord.xy)-.5)/255.,1.);}`;
  const DV = HEAD + 'layout(location=0) in vec3 aP;uniform mat4 uM,uL;void main(){gl_Position=uL*(uM*vec4(aP,1.));}', DF = HEAD + 'out vec4 o;void main(){o=vec4(1.);}';
  const QV = HEAD + 'void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0.,1.);}', QF = HEAD + 'uniform sampler2D uA;uniform float uK;out vec4 o;void main(){o=vec4(texelFetch(uA,ivec2(gl_FragCoord.xy),0).rgb*uK,1.);}';

  function create(cv) {
    const gl = cv.getContext('webgl2', { antialias: true, alpha: false, powerPreference: 'high-performance' }); if (!gl) return null;
    const prog = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const h = gl.createShader(t); gl.shaderSource(h, s); gl.compileShader(h); if (!gl.getShaderParameter(h, gl.COMPILE_STATUS) && !gl.isContextLost()) throw Error(gl.getShaderInfoLog(h)); gl.attachShader(p, h); } gl.linkProgram(p); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const x = gl.getActiveUniform(p, i).name; u[x] = gl.getUniformLocation(p, x); } return { p, u }; };
    const main = prog(VS, FS), depth = prog(DV, DF), blit = prog(QV, QF), SZ = 2048, blend = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float'), aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    const T = (unit, set) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); set.forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
    const NR = [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]];
    // 0 bayang, 1 kedalaman kamera, 2 pelekat, 3 bingkai, 4 himpunan
    const tSh = T(0, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], NR[2], NR[3], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_COMPARE_FUNC, gl.LEQUAL]]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SZ, SZ, 0, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    const tD = T(1, NR), tA = T(2, [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], NR[2], NR[3]]), tF = T(3, NR), tH = T(4, NR); if (aniso) { gl.activeTexture(gl.TEXTURE2); gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); }
    const fSh = gl.createFramebuffer(), fD = gl.createFramebuffer(), fF = gl.createFramebuffer(), fH = gl.createFramebuffer(), rb = gl.createRenderbuffer(), empty = gl.createVertexArray();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fSh); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tSh, 0); gl.enable(gl.DEPTH_TEST); gl.enable(gl.CULL_FACE); gl.depthFunc(gl.LEQUAL);
    let size = [0, 0]; const sheet = document.createElement('canvas');
    function resize(W, H) {
      size = [W, H]; const up = (u, f, a, b) => { gl.activeTexture(gl.TEXTURE0 + u); gl.texImage2D(gl.TEXTURE_2D, 0, f, W, H, 0, a, b, null); };
      up(1, gl.DEPTH_COMPONENT24, gl.DEPTH_COMPONENT, gl.UNSIGNED_INT); gl.bindFramebuffer(gl.FRAMEBUFFER, fD); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, tD, 0);
      if (!blend) return; up(3, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE); up(4, gl.RGBA16F, gl.RGBA, gl.HALF_FLOAT);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fF); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tF, 0); gl.bindRenderbuffer(gl.RENDERBUFFER, rb); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, W, H); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fH); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tH, 0);
    }

    let parts = {}, cables = [], sc = null, bg = [0, 0, 0], dirty = true, view = null, eye = [0, 0, 1], n = 0, slow = 0, last = 0;
    const FULL = 32, cam = { yaw: 0, pitch: 20, dist: 30, t: [0, 0, 0] }; let camTo = null;
    const ZERO = () => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0 });
    const calm = window.matchMedia('(prefers-reduced-motion:reduce)');
    function mesh() { const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[3, 0], [3, 12], [4, 24], [3, 40], [2, 52]].forEach(([k, off], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, k, gl.FLOAT, false, 60, off); }); gl.bindVertexArray(null); return { vao, buf }; }
    const fill = (q, d, use) => { gl.bindBuffer(gl.ARRAY_BUFFER, q.buf); gl.bufferData(gl.ARRAY_BUFFER, d, use); q.count = d.length / 15; }, drop = q => { gl.deleteBuffer(q.buf); gl.deleteVertexArray(q.vao); };

    function load(scene) {
      Object.values(parts).forEach(p => drop(p.g)); cables.forEach(c => drop(c.g)); parts = {}; sc = scene; bg = rgb(scene.bg || '#cfdcdb');
      const atlas = paint(scene.parts, sheet); gl.activeTexture(gl.TEXTURE2); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, sheet); gl.generateMipmap(gl.TEXTURE_2D);
      for (const d of scene.parts) { const b = build(d.m, atlas), g = mesh(); fill(g, b.data, gl.STATIC_DRAW); g.solid = b.solid; const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; b.hit.forEach(([c, h]) => c.forEach((v, i) => { lo[i] = Math.min(lo[i], v - h[i]); hi[i] = Math.max(hi[i], v + h[i]); })); parts[d.id] = { id: d.id, n: d.n, p: d.p, r: d.r || [0, 0, 0], g, hit: b.hit, tri: b.data, mid: d.at || lo.map((v, i) => (v + hi[i]) / 2), hide: !!d.hide, tint: d.tint ? { c: rgb(d.tint[0]), e: d.tint[1] || 0 } : null, off: Object.assign(ZERO(), d.o), anim: null, hi: 0 }; }
      cables = (scene.cables || []).map(c => Object.assign({ g: mesh(), key: '' }, c)); dirty = true;
    }
    const mat = p => pose([p.p[0] + p.off.x, p.p[1] + p.off.y, p.p[2] + p.off.z], [p.r[0] + p.off.rx, p.r[1] + p.off.ry, p.r[2] + p.off.rz]);
    function reach(v, id) { // undurkan dan alihkan kamera sedikit sehingga bahagian sasaran berada dalam bingkai
      const g = xf(mat(parts[id]), parts[id].mid), asp = cv.clientWidth / cv.clientHeight || 1.6, k = Math.tan(17 * RAD) * Math.max(1, 1.25 / asp); v = v.slice();
      for (let i = 0; i < 24; i++) {
        const cp = Math.cos(v[1] * RAD), b = [Math.sin(v[0] * RAD) * cp, Math.sin(v[1] * RAD), Math.cos(v[0] * RAD) * cp], f = b.map(q => -q), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), t = v.slice(3, 6), w = sub(g, add(t, b, v[2])), dot = (a, c) => a[0] * c[0] + a[1] * c[1] + a[2] * c[2], z = dot(w, f), x = dot(w, r) / (z * k * asp), y = dot(w, u) / (z * k);
        if (z > 1 && Math.abs(x) < 0.76 && y < 0.72 && y > -0.52) break;
        const n = add(t, sub(g, t), 0.07); v[3] = n[0]; v[4] = n[1]; v[5] = n[2]; v[2] = Math.min(sc.far || 58, v[2] * 1.05);
      }
      return v;
    }
    const end = (e, o) => typeof e === 'string' ? xf(mat(parts[e]), o || [0, 0, 0]) : e;
    function cable(c) { // lengkung Bezier; coil = bilangan gelung untuk kord telefon
      const a = end(c.a, c.ao), b = end(c.b, c.bo), key = a.concat(b).map(x => x.toFixed(2)).join(); if (key === c.key) return; c.key = key;
      const turn = (e, d) => typeof e === 'string' ? rot(mat(parts[e]), d) : d, P = [a, add(a, turn(c.a, c.da)), add(b, turn(c.b, c.db)), b], at = t => { const s = 1 - t; return [0, 1, 2].map(i => s * s * s * P[0][i] + 3 * s * s * t * P[1][i] + 3 * s * t * t * P[2][i] + t * t * t * P[3][i]); };
      let L; if (!c.coil) L = Array.from({ length: 41 }, (_, i) => at(i / 40)); else { let ref = [0.2, 1, 0.1]; const M = c.coil * 12; L = Array.from({ length: M + 1 }, (_, i) => { const t = i / M, d = norm(sub(at(Math.min(1, t + 0.01)), at(Math.max(0, t - 0.01)))), u = norm(cross(ref, d)), v = cross(d, u), k = i / 12 * TAU, R = (c.cr || 0.3) * Math.min(1, t * 14, (1 - t) * 14); ref = v; return add(add(at(t), u, Math.cos(k) * R), v, Math.sin(k) * R); }); }
      const o = [], tr = []; sweep(tr, L, c.r || 0.14, c.coil ? 7 : 12); pack(o, tr, rgb(c.c), 0, MAT[c.m] || MAT.getah); fill(c.g, new Float32Array(o), gl.DYNAMIC_DRAW);
    }
    const cableOn = c => [c.a, c.b, c.on].every(e => typeof e !== 'string' || !parts[e].hide), ID = pose([0, 0, 0], [0, 0, 0]);
    const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
    function render(target, k) { // k: nombor sampel; 0 = bingkai pantas semasa bergerak
      const [W, H] = size, acc = target ? 1 : 0, asp = W / H, cp = Math.cos(cam.pitch * RAD); eye = add(cam.t, [Math.sin(cam.yaw * RAD) * cp * cam.dist, Math.sin(cam.pitch * RAD) * cam.dist, Math.cos(cam.yaw * RAD) * cp * cam.dist]);
      const N = Math.max(0.6, cam.dist * 0.12), F = 240, P = persp(2 * Math.atan(Math.tan(17 * RAD) * Math.max(1, 1.25 / asp)), asp, N, F), V = look(eye, cam.t, [0, 1, 0]); view = mul(P, V);
      if (acc) { P[8] += (halton(k + 1, 2) - 0.5) * 2 / W; P[9] += (halton(k + 1, 3) - 0.5) * 2 / H; }
      let sun = norm(sc.sun || [-0.5, 0.92, 0.74]); const real = sun; if (acc) { const a = halton(k + 1, 5) * TAU, r = 0.055 * Math.sqrt(halton(k + 1, 7)), u = norm(cross([0, 0, 1], sun)), v = cross(sun, u); sun = norm(add(add(sun, u, Math.cos(a) * r), v, Math.sin(a) * r)); }
      const c = sc.c || [0, 4, 0], L = mul(ortho(sc.r || 22, 1, 170), look(add(c, sun, 80), c, [0, 0, 1])), list = Object.values(parts).filter(p => !p.hide).map(p => [p, mat(p)]), on = cables.filter(cableOn); on.forEach(cable);
      const solid = (M, x) => { gl.useProgram(depth.p); gl.uniformMatrix4fv(depth.u.uL, false, M); list.forEach(([p, m]) => { gl.uniformMatrix4fv(depth.u.uM, false, m); gl.bindVertexArray(p.g.vao); gl.drawArrays(gl.TRIANGLES, 0, p.g.solid); }); gl.uniformMatrix4fv(depth.u.uM, false, ID); on.forEach(q => { gl.bindVertexArray(q.g.vao); gl.drawArrays(gl.TRIANGLES, 0, q.g.count); }); };
      gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fSh); gl.viewport(0, 0, SZ, SZ); gl.clear(gl.DEPTH_BUFFER_BIT); solid(L);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fD); gl.viewport(0, 0, W, H); gl.clear(gl.DEPTH_BUFFER_BIT); solid(mul(P, V));
      gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.clearColor(...bg.map(x => Math.pow(x, 1 / 2.2)), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      const u = main.u; gl.useProgram(main.p); gl.uniformMatrix4fv(u.uV, false, V); gl.uniformMatrix4fv(u.uP, false, P); gl.uniformMatrix4fv(u.uL, false, L); gl.uniform3f(u.uEye, ...eye); gl.uniform3f(u.uSun, ...real); gl.uniform1i(u.uT, 0); gl.uniform1i(u.uD, 1); gl.uniform1i(u.uA, 2); gl.uniform1f(u.uSeed, acc ? k + 1 : 0); gl.uniform1f(u.uAcc, acc); gl.uniform1f(u.uKey, sc.key || 2.1); gl.uniform2f(u.uNF, N, F); gl.uniform2f(u.uRes, W, H);
      list.forEach(([p, m]) => { gl.uniformMatrix4fv(u.uM, false, m); gl.uniform4f(u.uTint, ...(p.tint ? p.tint.c : [0, 0, 0]), p.tint ? 1 : 0); gl.uniform1f(u.uTe, p.tint ? p.tint.e : 0); gl.uniform1f(u.uHi, p.hi); gl.bindVertexArray(p.g.vao); gl.drawArrays(gl.TRIANGLES, 0, p.g.count); });
      gl.uniformMatrix4fv(u.uM, false, ID); gl.uniform4f(u.uTint, 0, 0, 0, 0); gl.uniform1f(u.uHi, 0); on.forEach(q => { gl.bindVertexArray(q.g.vao); gl.drawArrays(gl.TRIANGLES, 0, q.g.count); });
      gl.bindVertexArray(null);
    }
    function flat(target, unit, k, mix) { gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.disable(gl.DEPTH_TEST); if (mix) { gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); } else gl.disable(gl.BLEND); gl.useProgram(blit.p); gl.uniform1i(blit.u.uA, unit); gl.uniform1f(blit.u.uK, k); gl.bindVertexArray(empty); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null); }
    function more() { // tambah satu sampel pada gambar pegun
      render(fF, n); if (!n) { gl.bindFramebuffer(gl.FRAMEBUFFER, fH); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); } flat(fH, 3, 1, true); n++;
    }
    const fit = () => { const dpr = Math.min(slow > 6 ? 1 : 2, window.devicePixelRatio || 1), W = Math.max(1, Math.round(cv.clientWidth * dpr)), H = Math.max(1, Math.round(cv.clientHeight * dpr)); if (size[0] === W && size[1] === H) return; cv.width = W; cv.height = H; resize(W, H); };
    const ease = t => 1 - Math.pow(1 - t, 3);
    function step(now) { // pulangkan true jika sesuatu bergerak
      let on = false; if (!sc || gl.isContextLost()) return false;
      Object.values(parts).forEach(p => { const a = p.anim; if (!a) return; on = true; const t = Math.min(1, (now - a.t0) / a.ms), k = ease(t); for (const q in a.to) p.off[q] = a.from[q] + (a.to[q] - a.from[q]) * k; if (t >= 1) { p.anim = null; if (a.hide) p.hide = true; if (a.done) a.done(); } });
      if (camTo) { on = true; const t = Math.min(1, (now - camTo.t0) / camTo.ms), k = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2, f = camTo.from, g = camTo.to; ['yaw', 'pitch', 'dist'].forEach(q => { cam[q] = f[q] + (g[q] - f[q]) * k; }); cam.t = f.t.map((v, i) => v + (g.t[i] - v) * k); if (t >= 1) camTo = null; }
      if (on && last) slow = Math.max(0, Math.min(12, slow + (now - last > 42 && now - last < 400 ? 1 : -0.5))); last = on ? now : 0;   // komputer perlahan: kurangkan resolusi
      if (on || dirty) { dirty = false; fit(); n = 0; render(null, 0); return true; }
      if (blend && n < FULL) { const c = slow > 3 ? 1 : 2; for (let i = 0; i < c && n < FULL; i++) more(); if (n >= 6) flat(null, 4, 1 / n, false); }
      return false;
    }
    return {
      gl, load, step, parts: () => parts, touch() { dirty = true; }, settle() { fit(); dirty = false; n = 0; while (blend && n < FULL) more(); if (blend) flat(null, 4, 1 / n, false); else render(null, 0); },
      has: id => !!parts[id], shown: id => !!parts[id] && !parts[id].hide,
      move(id, o, ms, done) { // gerakkan satu bahagian ke kedudukan relatif kepada asalnya
        const p = parts[id], to = {}; ['x', 'y', 'z', 'rx', 'ry', 'rz'].forEach(k => { if (o[k] !== undefined) to[k] = o[k]; });
        if (o.show) p.hide = false; if (o.tint !== undefined) p.tint = o.tint ? { c: rgb(o.tint[0]), e: o.tint[1] || 0 } : null; dirty = true;
        const d = calm.matches ? 1 : ms; if (!Object.keys(to).length) { if (o.hide) p.hide = true; if (done) done(); return; }
        p.anim = { from: Object.assign({}, p.off), to, t0: performance.now(), ms: d, hide: o.hide, done };
      },
      turn(id, deg, axis) { const p = parts[id]; if (p.anim) return; p.off['r' + axis] = deg; dirty = true; },
      glow(id, v) { const p = parts[id]; if (p && p.hi !== v) { p.hi = v; dirty = true; } },
      view(v, ms, id) { if (id && parts[id]) v = reach(v, id); const to = { yaw: v[0], pitch: v[1], dist: v[2], t: v.slice(3, 6) }; const from = { yaw: cam.yaw, pitch: cam.pitch, dist: cam.dist, t: cam.t.slice() }; while (to.yaw - from.yaw > 180) from.yaw += 360; while (from.yaw - to.yaw > 180) from.yaw -= 360; camTo = { from, to, t0: performance.now(), ms: calm.matches ? 1 : ms || 700 }; },
      orbit(dx, dy, z) { camTo = null; cam.yaw += dx; cam.pitch = Math.max(sc.low === undefined ? 2 : sc.low, Math.min(82, cam.pitch + dy)); cam.dist = Math.max(8, Math.min(sc.far || 58, cam.dist * (z || 1))); dirty = true; },
      place(id) { const p = parts[id]; if (!p || !view) return null; const w = xf(mat(p), p.mid), q = [0, 1, 3].map(i => view[i] * w[0] + view[4 + i] * w[1] + view[8 + i] * w[2] + view[12 + i]); return q[2] <= 0 ? null : [(q[0] / q[2] * 0.5 + 0.5) * cv.clientWidth, (0.5 - q[1] / q[2] * 0.5) * cv.clientHeight, q[2]]; },
      pick(px, py) { // bahagian bernama yang terdekat di bawah penuding, dengan sedikit kelonggaran untuk jari
        if (!view) return null; const f = norm(sub(cam.t, eye)), r = norm(cross(f, [0, 1, 0])), u = cross(r, f), asp = cv.clientWidth / cv.clientHeight, k = Math.tan(17 * RAD) * Math.max(1, 1.25 / asp), nx = (px / cv.clientWidth * 2 - 1) * k * asp, ny = (1 - py / cv.clientHeight * 2) * k, dir = norm(add(add(f, r, nx), u, ny));
        let best = null, bt = 1e9;
        for (const p of Object.values(parts)) { if (p.hide) continue; const m = mat(p), o = inv(m, eye), d = inv(m, dir, true); for (const [c, h, s, l] of p.hit) { let t0 = -1e9, t1 = 1e9; for (let i = 0; i < 3; i++) { const iv = 1 / (d[i] || 1e-9), a = (c[i] - h[i] - o[i]) * iv, b = (c[i] + h[i] - o[i]) * iv; t0 = Math.max(t0, Math.min(a, b)); t1 = Math.min(t1, Math.max(a, b)); } if (t1 < Math.max(t0, 0) || t0 >= bt) continue; const t = s < 0 ? t0 : ray(p.tri, s, l, o, d); if (t < bt) { bt = t; best = p; } } }
        if (best && best.n) return best.id;
        let near = null, nd = 26; for (const p of Object.values(parts)) { if (p.hide || !p.n) continue; const q = this.place(p.id); if (!q || q[2] > bt + 3) continue; const e = Math.hypot(q[0] - px, q[1] - py); if (e < nd) { nd = e; near = p.id; } } return near;
      }
    };
  }
  function ray(D, s, l, o, d) { // jarak ke segi tiga terdekat, supaya klik mengikut bentuk sebenar dan bukan kotaknya
    let best = 1e9;
    for (let i = s * 15, z = (s + l) * 15; i < z; i += 45) {
      const ax = D[i], ay = D[i + 1], az = D[i + 2], ux = D[i + 15] - ax, uy = D[i + 16] - ay, uz = D[i + 17] - az, vx = D[i + 30] - ax, vy = D[i + 31] - ay, vz = D[i + 32] - az;
      const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, k = ux * px + uy * py + uz * pz; if (Math.abs(k) < 1e-9) continue;
      const tx = o[0] - ax, ty = o[1] - ay, tz = o[2] - az, a = (tx * px + ty * py + tz * pz) / k; if (a < 0 || a > 1) continue;
      const qx = ty * uz - tz * uy, qy = tz * ux - tx * uz, qz = tx * uy - ty * ux, b = (d[0] * qx + d[1] * qy + d[2] * qz) / k; if (b < 0 || a + b > 1) continue;
      const t = (vx * qx + vy * qy + vz * qz) / k; if (t > 0 && t < best) best = t;
    }
    return best;
  }
  let can = null;
  IT.Tiga = { create, bahan: Object.keys(MAT), ok() { if (can === null) { try { can = !!document.createElement('canvas').getContext('webgl2'); } catch (e) { can = false; } } return can; } };
})();
