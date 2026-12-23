/* Kis QR-kód készítő (bájt mód, M hibajavítás, 1–10. verzió). Külső szolgáltatás nélkül,
   hogy a csatlakozási cím ne menjen ki idegen szerverre. KoronaQR.svg(text) → SVG szöveg. */
(function (root) {
  'use strict';
  // [EC kódszó/blokk, [blokkszám, adatkódszó], ...] — M szint
  const EC_M = [null, [10, [1, 16]], [16, [1, 28]], [26, [1, 44]], [18, [2, 32]], [24, [2, 43]], [16, [4, 27]], [18, [4, 31]],
    [22, [2, 38], [2, 39]], [22, [3, 36], [2, 37]], [26, [4, 43], [1, 44]]];
  const ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

  // GF(256)
  const EXP = new Array(512), LOG = new Array(256);
  for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x & 256) x ^= 0x11d; }
  for (let i = 255; i < 512; i++) EXP[i] = EXP[i - 255];
  const mul = (a, b) => (a && b) ? EXP[LOG[a] + LOG[b]] : 0;
  function rsGen(n) { let g = [1]; for (let i = 0; i < n; i++) { const ng = new Array(g.length + 1).fill(0); for (let j = 0; j < g.length; j++) { ng[j] ^= g[j]; ng[j + 1] ^= mul(g[j], EXP[i]); } g = ng; } return g; }
  function rsRem(data, n) {
    const g = rsGen(n), r = new Array(n).fill(0);
    for (const d of data) { const f = d ^ r[0]; r.shift(); r.push(0); if (f) for (let j = 0; j < n; j++) r[j] ^= mul(g[j + 1], f); }
    return r;
  }
  function utf8(s) { return Array.from(new TextEncoder().encode(s)); }

  function encode(text) {
    const bytes = utf8(text);
    let ver = 0, spec;
    for (let v = 1; v <= 10; v++) {
      spec = EC_M[v]; const cap = spec.slice(1).reduce((a, [n, d]) => a + n * d, 0);
      const bits = 4 + (v <= 9 ? 8 : 16) + bytes.length * 8;
      if (bits <= cap * 8) { ver = v; break; }
    }
    if (!ver) throw new Error('Túl hosszú szöveg a QR-kódhoz');
    const blocks = spec.slice(1), ecn = spec[0], cap = blocks.reduce((a, [n, d]) => a + n * d, 0);
    // bitfolyam
    const bb = []; const put = (val, len) => { for (let i = len - 1; i >= 0; i--) bb.push((val >> i) & 1); };
    put(4, 4); put(bytes.length, ver <= 9 ? 8 : 16); bytes.forEach(b => put(b, 8));
    put(0, Math.min(4, cap * 8 - bb.length)); while (bb.length % 8) bb.push(0);
    const data = []; for (let i = 0; i < bb.length; i += 8) data.push(parseInt(bb.slice(i, i + 8).join(''), 2));
    for (let p = 0; data.length < cap; p++) data.push(p % 2 ? 0x11 : 0xec);
    // blokkok + hibajavítás, átfésülés
    const dB = [], eB = []; let k = 0;
    for (const [n, d] of blocks) for (let i = 0; i < n; i++) { const blk = data.slice(k, k + d); k += d; dB.push(blk); eB.push(rsRem(blk, ecn)); }
    const out = []; const maxD = Math.max(...dB.map(b => b.length));
    for (let i = 0; i < maxD; i++) dB.forEach(b => { if (i < b.length) out.push(b[i]); });
    for (let i = 0; i < ecn; i++) eB.forEach(b => out.push(b[i]));
    return { ver, codewords: out };
  }

  function matrix(text) {
    const { ver, codewords } = encode(text);
    const N = ver * 4 + 17;
    const M = [...Array(N)].map(() => new Array(N).fill(false)), F = [...Array(N)].map(() => new Array(N).fill(false));
    const set = (x, y, v) => { M[y][x] = v; F[y][x] = true; };
    // időzítő sávok
    for (let i = 0; i < N; i++) { set(6, i, i % 2 === 0); set(i, 6, i % 2 === 0); }
    // keresőminták
    const finder = (cx, cy) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) { const x = cx + dx, y = cy + dy; if (x < 0 || y < 0 || x >= N || y >= N) continue; const d = Math.max(Math.abs(dx), Math.abs(dy)); set(x, y, d !== 2 && d !== 4); } };
    finder(3, 3); finder(N - 4, 3); finder(3, N - 4);
    // igazító minták
    const al = ALIGN[ver];
    for (const ay of al) for (const ax of al) {
      if ((ax === 6 && ay === 6) || (ax === 6 && ay === N - 7) || (ax === N - 7 && ay === 6)) continue;
      for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) set(ax + dx, ay + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
    }
    // formátum- és verzióterület lefoglalása (ideiglenesen)
    const fmt = (mask, M2, setf) => {
      const d = (0 << 3) | mask; let r = d; for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 0x537);
      const bits = ((d << 10) | r) ^ 0x5412, b = i => ((bits >> i) & 1) === 1;
      for (let i = 0; i <= 5; i++) setf(8, i, b(i));
      setf(8, 7, b(6)); setf(8, 8, b(7)); setf(7, 8, b(8));
      for (let i = 9; i < 15; i++) setf(14 - i, 8, b(i));
      for (let i = 0; i < 8; i++) setf(N - 1 - i, 8, b(i));
      for (let i = 8; i < 15; i++) setf(8, N - 15 + i, b(i));
      setf(8, N - 8, true);
    };
    fmt(0, M, set);
    if (ver >= 7) {
      let r = ver; for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 0x1f25);
      const bits = (ver << 12) | r;
      for (let i = 0; i < 18; i++) { const bit = ((bits >> i) & 1) === 1, a = N - 11 + (i % 3), b = Math.floor(i / 3); set(a, b, bit); set(b, a, bit); }
    }
    // adat elhelyezése cikcakkban
    let bi = 0; const total = codewords.length * 8;
    for (let right = N - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let vert = 0; vert < N; vert++) for (let j = 0; j < 2; j++) {
        const x = right - j, up = ((right + 1) & 2) === 0, y = up ? N - 1 - vert : vert;
        if (F[y][x]) continue;
        M[y][x] = bi < total ? ((codewords[bi >> 3] >> (7 - (bi & 7))) & 1) === 1 : false; bi++;
      }
    }
    // maszk választása (egyszerűsített büntetőpontokkal)
    const MASKS = [(x, y) => (x + y) % 2 === 0, (x, y) => y % 2 === 0, (x, y) => x % 3 === 0, (x, y) => (x + y) % 3 === 0,
      (x, y) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2 === 0, (x, y) => (x * y) % 2 + (x * y) % 3 === 0,
      (x, y) => ((x * y) % 2 + (x * y) % 3) % 2 === 0, (x, y) => ((x + y) % 2 + (x * y) % 3) % 2 === 0];
    let best = null, bestScore = Infinity;
    for (let m = 0; m < 8; m++) {
      const T = M.map(r => r.slice());
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (!F[y][x] && MASKS[m](x, y)) T[y][x] = !T[y][x];
      fmt(m, T, (x, y, v) => { T[y][x] = v; });
      const s = penalty(T, N);
      if (s < bestScore) { bestScore = s; best = T; }
    }
    return best;
  }
  function penalty(T, N) {
    let s = 0, dark = 0;
    for (let y = 0; y < N; y++) for (let pass = 0; pass < 2; pass++) {
      let run = 1;
      for (let x = 1; x < N; x++) {
        const a = pass ? T[x][y] : T[y][x], b = pass ? T[x - 1][y] : T[y][x - 1];
        if (a === b) { run++; if (run === 5) s += 3; else if (run > 5) s++; } else run = 1;
      }
    }
    for (let y = 0; y < N - 1; y++) for (let x = 0; x < N - 1; x++) { const c = T[y][x]; if (c === T[y][x + 1] && c === T[y + 1][x] && c === T[y + 1][x + 1]) s += 3; }
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (T[y][x]) dark++;
    s += Math.floor(Math.abs(dark * 20 - N * N * 10) / (N * N)) * 10;
    return s;
  }
  function svg(text, { dark = '#000', light = '#fff', border = 4 } = {}) {
    const M = matrix(text), N = M.length, S = N + border * 2;
    let d = '';
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (M[y][x]) d += `M${x + border},${y + border}h1v1h-1z`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${S} ${S}" shape-rendering="crispEdges"><rect width="${S}" height="${S}" fill="${light}"/><path d="${d}" fill="${dark}"/></svg>`;
  }
  root.KoronaQR = { matrix, svg };
})(typeof window !== 'undefined' ? window : globalThis);
