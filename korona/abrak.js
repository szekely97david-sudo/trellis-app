/* Szemléltető ábrák a szabályokhoz (SVG-szövegként), a tableten és a telefonon is.
   Ugyanazok a jelek, mint az ostrom rajzán: sárga kör = íjász, kék négyzet = kardos;
   fehér karika = a te katonád, fekete = ellenséges; ✖ = elesett, narancs = sebesült.
   A fal-példa a játék saját számolásával készül (KoronaEngine.fightSide), tehát mindig a valódi szabályt mutatja. */
(function (root) {
  'use strict';
  const ARCH = '#f5c542', SWORD = '#5aa9e6', WOUND = '#ff9800';
  const T = (x, y, txt, o = {}) => `<text x="${x}" y="${y}" font-size="${o.size || 20}" font-weight="${o.w || 700}" fill="${o.fill || '#fff'}" text-anchor="${o.anchor || 'start'}" font-family="system-ui,sans-serif">${txt}</text>`;
  function unit(type, x, y, o = {}) {
    const ring = o.enemy ? '#111' : '#fff', r = o.r || 12, op = o.dead ? .35 : 1, fill = o.wound ? WOUND : type === 'a' ? ARCH : SWORD;
    let s = type === 'a' ? `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${ring}" stroke-width="3" opacity="${op}"/>`
      : `<rect x="${x - r}" y="${y - r}" width="${2 * r}" height="${2 * r}" rx="3" fill="${fill}" stroke="${ring}" stroke-width="3" opacity="${op}"/>`;
    if (o.dead) s += `<path d="M${x - r} ${y - r}L${x + r} ${y + r}M${x + r} ${y - r}L${x - r} ${y + r}" stroke="#e53935" stroke-width="4" stroke-linecap="round"/>`;
    return s;
  }
  function arrow(x1, y1, x2, y2, col) {
    return `<line x1="${x1}" y1="${y1}" x2="${x2 - 10}" y2="${y2}" stroke="${col}" stroke-width="3"/><path d="M${x2} ${y2}l-12 -6v12z" fill="${col}"/>`;
  }
  function wallShape(w, x, y0, y1) {
    if (w === 0) return `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="#ffffff33" stroke-width="3" stroke-dasharray="6 8"/>`;
    if (w === 1) { let s = ''; for (let y = y0; y < y1; y += 16) s += `<rect x="${x - 6}" y="${y}" width="12" height="14" rx="3" fill="#a0703c" stroke="#5d3a17" stroke-width="2"/>`; return s; }
    let s = ''; for (let y = y0, row = 0; y < y1; y += 13, row++) for (let k = 0; k < 2; k++) s += `<rect x="${x - 14 + k * 14 - (row % 2) * 7}" y="${y}" width="14" height="13" fill="#b8b8c0" stroke="#6b6b75" stroke-width="2"/>`;
    return s;
  }
  // egy sor: a csapat egységei {type, dead, wound}
  function units(list, x0, y0, enemy) {
    return list.map((u, i) => unit(u.type, x0 + (i % 2) * 34, y0 + Math.floor(i / 2) * 32, { enemy, dead: u.dead, wound: u.wound })).join('');
  }
  const expand = (start, after) => {   // start {a,s}, after {a,s ép,w sebesült} → egységlista
    const out = [];
    for (let i = 0; i < start.a; i++) out.push({ type: 'a', dead: i >= after.a });
    for (let i = 0; i < start.s; i++) out.push({ type: 's', dead: i >= after.s + after.w, wound: i >= after.s && i < after.s + after.w });
    return out;
  };

  /* A fal-példa: ugyanaz a támadás három falszinttel. def = a te katonáid, ai = az ellenség. */
  function wall(opt = {}) {
    const E = root.KoronaEngine, def = opt.def || { a: 1, s: 2 }, ai = opt.ai || { a: 4, s: 0 };
    const names = ['nincs fal', '🪵 fakerítés', '🧱 kőfal'], PH = 150, W = 780;
    let s = '';
    [0, 1, 2].forEach((w, k) => {
      const f = E.fightSide(def, w, ai, []), R = f.log.afterRanged, y = k * PH + 4, br = f.breachers;
      s += `<g transform="translate(0 ${y})"><rect x="0" y="0" width="${W}" height="${PH - 10}" rx="14" fill="#16203a" stroke="${br ? '#e5393588' : '#43a04788'}" stroke-width="3"/>`;
      s += `<rect x="372" y="4" width="200" height="${PH - 18}" rx="12" fill="#3b3226"/>` + T(562, 28, '🏰 várad', { anchor: 'end', size: 20, fill: '#d7c9b0' });
      s += T(14, 30, names[w], { size: 26 });
      // ellenség (balra): akit a te íjászod lelőtt, áthúzva
      s += units(expand(ai, R.ai), 40, 58, true);
      // nyilak: az első „blocked” darab a falban akad el
      const n = R.arrows, lane = i => 40 + i * (64 / Math.max(1, n - 1));
      for (let i = 0; i < n; i++) { const yy = n === 1 ? 72 : lane(i), stuck = i < R.blocked;
        s += arrow(120, yy, stuck ? 344 : 440, yy, stuck ? '#9e9e9e' : '#ff8a80'); }
      s += wallShape(w, 356, 34, 112);
      // a te védőid (jobbra), a nyílzápor után
      s += units(expand(def, R.def), 470, 58, false);
      s += T(676, 72, br ? `💥 ${br} betör` : '🏰 senki', { size: 28, fill: br ? '#ff8a80' : '#81c784', anchor: 'middle' });
      s += T(676, 102, br ? `−${br} ❤️` : 'nem tör be', { size: 20, fill: br ? '#ff8a80' : '#81c784', anchor: 'middle' });
      s += T(14, PH - 20, `${n} nyíl` + (R.blocked ? ` → a fal elnyel ${R.blocked}` : '') + ` → ${n - R.blocked} talál`, { size: 21, w: 600, fill: '#d8dff2' });
      s += '</g>';
    });
    const L = (x, u, txt) => u + T(x + 18, 24, txt, { size: 22 });
    const legend = `<g transform="translate(0 ${3 * PH + 4})">${L(16, unit('a', 16, 16, { r: 11 }), 'íjász')}${L(120, unit('s', 120, 16, { r: 11 }), 'kardos')}${L(250, unit('a', 250, 16, { r: 11, enemy: true }), 'ellenség')}${L(400, unit('s', 400, 16, { r: 11, wound: true }), 'sebesült')}${L(550, unit('a', 550, 16, { r: 11, dead: true }), 'elesett')}</g>`;
    const title = opt.noTitle ? '' : '';
    return `<svg class="abra" viewBox="0 0 ${W} ${3 * PH + 40}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Fal-példa">${title}${s}${legend}</svg>`;
  }
  // a példa szövege a rajz fölé
  function wallCaption(opt = {}) {
    const def = opt.def || { a: 1, s: 2 }, ai = opt.ai || { a: 4, s: 0 };
    return `Ugyanaz a támadás háromféle fallal: ${ai.a} ellenséges íjász${ai.s ? ` és ${ai.s} kardos` : ''} jön egy oldalra, ahol ${def.a} íjászod és ${def.s} kardosod áll.`;
  }

  /* A katonák: négy kis kép. */
  function soldiers() {
    const card = (x, y, title, body, cap) => `<g transform="translate(${x} ${y})"><rect width="310" height="200" rx="14" fill="#16203a" stroke="#3a4670" stroke-width="2"/>
      ${T(14, 30, title, { size: 21 })}${body}${T(14, 186, cap, { size: 19, w: 600, fill: '#d8dff2' })}</g>`;
    const c1 = card(0, 0, '🏹 Íjász · 40 arany',
      unit('a', 50, 100, {}) + arrow(70, 100, 230, 100, '#ff8a80') + unit('a', 255, 100, { enemy: true, dead: true }) + T(150, 86, 'messziről', { size: 15, anchor: 'middle', fill: '#cfd6ea' }),
      'Előre lő. 1 nyíl leteríti.');
    const c2 = card(320, 0, '🛡️ Kardos · 50 arany',
      unit('s', 50, 100, {}) + T(50, 140, 'ép', { size: 15, anchor: 'middle' }) +
      arrow(100, 80, 140, 80, '#ff8a80') + unit('s', 160, 100, { wound: true }) + T(160, 140, '1 nyíl', { size: 15, anchor: 'middle' }) +
      arrow(200, 80, 240, 80, '#ff8a80') + unit('s', 265, 100, { dead: true }) + T(265, 140, '2 nyíl', { size: 15, anchor: 'middle' }),
      '1 nyíltól megsebesül, 2 kell hozzá.');
    const c3 = card(0, 210, '⚔️ Közelharc',
      unit('s', 70, 100, {}) + T(155, 108, '⚔️', { size: 30, anchor: 'middle' }) + unit('a', 235, 80, { enemy: true }) + unit('a', 235, 120, { enemy: true }) +
      T(155, 150, 'mindhárom elesik', { size: 15, anchor: 'middle', fill: '#cfd6ea' }),
      '1 ép kardos bír el 2 íjásszal.');
    const c4 = card(320, 210, '💥 Betörés',
      `<rect x="150" y="56" width="140" height="96" rx="10" fill="#3b3226"/>` + T(220, 120, '🏰', { size: 38, anchor: 'middle' }) +
      unit('s', 40, 104, { enemy: true }) + arrow(60, 104, 168, 104, '#ffd54f') +
      T(220, 76, '−1 ❤️', { size: 16, anchor: 'middle', fill: '#ff8a80' }) + T(220, 146, '−100 💰 −1 ⭐', { size: 15, anchor: 'middle', fill: '#ffd54f' }),
      'Aki talpon marad, betör és rabol.');
    return `<svg class="abra" viewBox="0 0 630 410" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="A katonák">${c1}${c2}${c3}${c4}</svg>`;
  }
  root.KoronaAbrak = { wall, wallCaption, soldiers };
})(typeof window !== 'undefined' ? window : globalThis);
