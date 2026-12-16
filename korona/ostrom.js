/* A KORONA ÁRA — az ostrom rajza (telefon: a saját vár nagyban; tablet: minden vár kicsiben).
   Lépések (a játékvezető lépteti): 0 felvonulás · 1 nyílzápor · 2 közelharc · 3 betörés / eredmény.
   🟡 kör = íjász, 🔷 négyzet = páncélos kardos. Karika: fehér = a vár saját katonája, fekete = gépi támadó,
   színes = egy játékos serege (a gazdája színében). Adat: oldalanként a motor naplója (start, afterRanged, end). */
(function (root) {
  'use strict';
  const C = 200, HALF = 60;                     // vár közepe, fél oldalhossz (400×400-as rajzon)
  const ARCH = '#f5c542', SWORD = '#5aa9e6';
  // pont forgatása a vár közepe körül: 0 = észak (fent), 1 = kelet, 2 = dél, 3 = nyugat
  function rot(x, y, side) { let dx = x - C, dy = y - C; for (let k = 0; k < side; k++) [dx, dy] = [-dy, dx]; return [C + dx, C + dy]; }
  // egységek egy sorban (északi oldalra számolva), sorok kifelé / befelé
  function rowPos(i, n, y0, dir, per = 6, gap = 21) { const row = Math.floor(i / per), inRow = Math.min(per, n - row * per), k = i % per; return [C + (k - (inRow - 1) / 2) * gap, y0 + dir * row * gap]; }

  // egy oldal egységei (állandó sorrendben), és melyik lépésben esnek el
  function sideUnits(L) {
    const def = [], atk = [];
    const life = (n, a1, a2) => (i) => i >= a1 ? 1 : i >= a2 ? 2 : 9;   // 1: nyílzáporban esik el, 2: közelharcban, 9: túléli
    const st = L.start, ar = L.afterRanged, en = L.end;
    ['a', 's'].forEach(t => { const f = life(st.def[t], ar.def[t], en.def[t]); for (let i = 0; i < st.def[t]; i++) def.push({ t, dies: f(i), own: 'def' }); });
    ['a', 's'].forEach(t => { const f = life(st.ai[t], ar.ai[t], en.ai[t]); for (let i = 0; i < st.ai[t]; i++) atk.push({ t, dies: f(i), own: 'ai' }); });
    const cnt = (lst, o, t) => lst.filter(u => u.owner === o && u.type === t).length;
    const owners = [...new Set(st.hum.map(u => u.owner))];
    owners.forEach(o => ['a', 's'].forEach(t => { const n0 = cnt(st.hum, o, t), n1 = cnt(ar.hum, o, t), n2 = cnt(en.hum, o, t); for (let i = 0; i < n0; i++) atk.push({ t, own: o, dies: i >= n1 ? 1 : i >= n2 ? 2 : 9 }); }));
    // támogatók: a falon belül állnak, a küldő színében
    const sups = st.sup || [], supOwners = [...new Set(sups.map(u => u.owner))];
    supOwners.forEach(o => ['a', 's'].forEach(t => { const n0 = cnt(sups, o, t), n1 = cnt(ar.sup || [], o, t), n2 = cnt(en.sup || [], o, t); for (let i = 0; i < n0; i++) def.push({ t, own: o, sup: true, dies: i >= n1 ? 1 : i >= n2 ? 2 : 9 }); }));
    return { def, atk, owners, supOwners };
  }

  /* svg(sides, step, opt) — opt: { hexOf(ownerId), big, wallsOf: [0..2]×4, breached } */
  function svg(sides, step, opt = {}) {
    let out = '';
    const wallCol = ['#777', '#a0703c', '#b8b8c0'], wallW = [3, 9, 14];
    // vár
    out += `<rect x="${C - HALF}" y="${C - HALF}" width="${HALF * 2}" height="${HALF * 2}" rx="6" fill="#3b3226" stroke="#0007" stroke-width="2"/>`;
    sides.forEach((L, sd) => {
      const w = Math.max(0, Math.min(2, L.start.wall | 0));   // a fal szintje: 0 nincs, 1 fakerítés, 2 kőfal
      const [x1, y1] = rot(C - HALF, C - HALF, sd), [x2, y2] = rot(C + HALF, C - HALF, sd);
      out += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${wallCol[w]}" stroke-width="${wallW[w]}" stroke-linecap="round" ${w ? '' : 'stroke-dasharray="6 6"'}/>`;
    });
    const breached = sides.reduce((x, L) => x + L.end.ai.a + L.end.ai.s + L.end.hum.length, 0);   // (a sebesült a páncélosok között számít)
    out += `<text x="${C}" y="${C + 14}" text-anchor="middle" font-size="34" class="${step === 3 && breached ? 'castle-hit' : step === 3 ? 'castle-ok' : ''}">${step === 3 && breached ? '🔥' : '🏰'}</text>`;
    // egységek
    sides.forEach((L, sd) => {
      const U = sideUnits(L);
      const unit = (u, x, y, cls, extra = '') => {
        const ring = u.own === 'def' ? '#ffffff' : u.own === 'ai' ? '#111111' : (opt.hexOf ? opt.hexOf(u.own) : '#e53935');
        const lw = u.own === 'def' || u.own === 'ai' ? 2.5 : 4.5;
        const shape = u.t === 'a' ? `<circle r="9" fill="${ARCH}" stroke="${ring}" stroke-width="${lw}"/>` : `<rect x="-9" y="-9" width="18" height="18" rx="3" fill="${SWORD}" stroke="${ring}" stroke-width="${lw}"/>`;
        // játékos katonája: a gazdája kezdőbetűje is rajta van (ne csak a karika színe különböztesse meg)
        const ini = u.own !== 'def' && u.own !== 'ai' && opt.initOf ? opt.initOf(u.own) : '';
        const lab = ini ? `<text y="4.5" text-anchor="middle" font-size="12" font-weight="900" fill="#111" stroke="#fff" stroke-width="2.5" paint-order="stroke">${ini}</text>` : '';
        return `<g class="u ${cls}" style="transform:translate(${x}px,${y}px);${extra}">${shape}${lab}</g>`;
      };
      // védők a falon belül
      U.def.forEach((u, i) => {
        const [x, y] = rot(...rowPos(i, U.def.length, C - HALF + 15, 1, 5, 21), sd);
        const dead = u.dies < step, dying = u.dies === step && step <= 2;
        out += unit(u, x, y, dead ? 'dead' : dying ? 'dying' : '');
      });
      // támadók kívül: felvonulásnál messziről érkeznek, közelharcnál a falhoz lépnek, betörésnél be a várba
      U.atk.forEach((u, i) => {
        const far = rowPos(i, U.atk.length, C - HALF - 52, -1), near = rowPos(i, U.atk.length, C - HALF - 17, -1);
        const [fx, fy] = rot(...far, sd), [nx, ny] = rot(...near, sd);
        const dead = u.dies < step, dying = u.dies === step && step <= 2;
        let x = fx, y = fy, cls = dead ? 'dead' : dying ? 'dying' : '', st = '';
        if (step === 0) { const [ox, oy] = rot(far[0], far[1] - 70, sd); st = `--fx:${ox}px;--fy:${oy}px;`; cls += ' march'; }
        if (step >= 2 && !dead) { x = nx; y = ny; if (step === 2) { st = `--fx:${fx}px;--fy:${fy}px;`; cls += ' march'; } }
        if (step === 3 && u.dies === 9) { st = `--fx:${nx}px;--fy:${ny}px;`; x = C + (((i * 37 + sd * 11) % 9) - 4) * 9; y = C - 8 + (((i * 53 + sd * 7) % 7) - 3) * 9; cls += ' march breach'; }
        out += unit(u, x, y, cls, st);
      });
      // nyílzápor: nyilak a védő íjászoktól kifelé és a támadó íjászoktól a fal felé
      if (step === 1) {
        const nDef = Math.min(6, U.def.filter(u => u.t === 'a').length), nAtk = Math.min(6, U.atk.filter(u => u.t === 'a').length);
        for (let k = 0; k < nDef; k++) { const [x0, y0] = rot(C + (k - nDef / 2) * 16, C - HALF + 8, sd), [x1, y1] = rot(C + (k - nDef / 2) * 18, C - HALF - 70, sd); out += `<line class="arrow" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" style="animation-delay:${k * .12}s"/>`; }
        for (let k = 0; k < nAtk; k++) { const [x0, y0] = rot(C + (k - nAtk / 2) * 18, C - HALF - 70, sd), [x1, y1] = rot(C + (k - nAtk / 2) * 16, C - HALF + 4, sd); out += `<line class="arrow foe" x1="${x0}" y1="${y0}" x2="${x1}" y2="${y1}" style="animation-delay:${.3 + k * .12}s"/>`; }
        if (L.afterRanged.blocked) { const [bx, by] = rot(C + HALF - 6, C - HALF - 8, sd); out += `<text x="${bx}" y="${by}" font-size="13" text-anchor="middle" fill="#fff">🧱${L.afterRanged.blocked}</text>`; }
      }
      if (step === 2 && U.atk.some(u => u.dies >= 2)) { const [sx, sy] = rot(C, C - HALF - 6, sd); out += `<text class="clashfx" x="${sx}" y="${sy}" font-size="26" text-anchor="middle">⚔️</text>`; }
    });
    return `<svg viewBox="0 0 400 400" class="ostromsvg ${opt.big ? 'big' : ''}">${out}</svg>`;
  }
  root.KoronaOstrom = { svg, sideUnits, ARCH, SWORD };
})(typeof window !== 'undefined' ? window : globalThis);
