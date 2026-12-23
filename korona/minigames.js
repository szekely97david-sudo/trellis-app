/* A KORONA ÁRA — négy minijáték. run(key, el, {seed, startAt, durationMs, onEnd}) -> leállító függvény.
   Mindenki ugyanazt a feladatsort kapja (közös mag). Helyes +10, hibás −5 és rövid zárolás; a pont nem lehet negatív. */
(function (root) {
  'use strict';
  const mk = root.KoronaEngine.makeRng;

  function frame(el, title) {
    el.innerHTML = `<div class="mg"><div class="row"><b class="grow">${title}</b><span class="score">0 pont</span><span class="timer mgt">60</span></div><div class="body"></div></div>`;
    return { body: el.querySelector('.body'), scoreEl: el.querySelector('.score'), tEl: el.querySelector('.mgt'), root: el.querySelector('.mg') };
  }
  function base(el, title, opt, setup) {
    const f = frame(el, title);
    if (!(opt.durationMs > 0)) opt.durationMs = 60000;
    if (!(opt.startAt > 0)) opt.startAt = Date.now() + 3000;
    let lastSentAt = 0, score = Math.max(0, opt.initScore | 0), lockUntil = 0, ended = false, timers = [], lastSent = -1;
    f.scoreEl.textContent = score + ' pont';
    const api = {
      body: f.body,
      get locked() { return performance.now() < lockUntil || Date.now() < opt.startAt || ended; },
      good(n = 10) { score += n; f.scoreEl.textContent = score + ' pont'; f.root.classList.remove('flash-good'); void f.root.offsetWidth; f.root.classList.add('flash-good'); },
      bad(n = 5, lock = 300) { score = Math.max(0, score - n); lockUntil = performance.now() + lock; f.scoreEl.textContent = score + ' pont'; f.root.classList.remove('flash-bad'); void f.root.offsetWidth; f.root.classList.add('flash-bad'); },
      elapsed() { return (Date.now() - opt.startAt) / 1000; },
      after(ms, fn) { timers.push(setTimeout(fn, ms)); },
      init: Math.max(0, opt.initScore | 0),   // újratöltés után: ennyi ponttal folytat (a nehézséget is ehhez igazítjuk)
      shownAt: 0,
      shown() { this.shownAt = performance.now(); },   // új feladat jelent meg: az ezután 150 ms-on belül kezdett érintés nem számít (dupla koppintás)
      // érintés a body gombjain: felengedéskor értékel, ha az ujj nem mozdult el (görgetés) és nem a feladatváltás pillanatában kezdődött
      tap(fn) {   // ujjanként külön követjük (gyors, egymásra csúszó koppintásnál se vesszen el egy sem)
        const d = new Map();
        f.body.onpointerdown = e => { const b = e.target.closest('button[data-i]'); if (b) d.set(e.pointerId, { b, x: e.clientX, y: e.clientY, t: performance.now() }); else d.delete(e.pointerId); };
        f.body.onpointercancel = e => { d.delete(e.pointerId); };
        f.body.onpointerup = e => { const q = d.get(e.pointerId); d.delete(e.pointerId); if (!q || !q.b.isConnected) return;
          if (Math.hypot(e.clientX - q.x, e.clientY - q.y) > 16 || q.t < api.shownAt + 150) return;
          fn(q.b); };
      },
    };
    const iv = setInterval(() => {
      const left = (opt.startAt + opt.durationMs - Date.now()) / 1000;
      if (Date.now() < opt.startAt) { const k = Math.ceil((opt.startAt - Date.now()) / 1000); f.tEl.textContent = 'Rajt: ' + k; const cd = f.body.querySelector('.cdown'); if (cd) cd.textContent = k; return; }
      f.tEl.textContent = Math.max(0, Math.ceil(left)) + ' mp'; f.tEl.classList.toggle('low', left <= 10);
      // részpontszám a játékvezetőnek (ha a telefon újratölt, nem vész el)
      if (opt.onProgress && score !== lastSent && Date.now() - lastSentAt > 1000) { lastSent = score; lastSentAt = Date.now(); opt.onProgress(score); }
      if (left <= 0 && !ended) { ended = true; clearInterval(iv); timers.forEach(clearTimeout); stop && stop(); f.body.innerHTML = `<h2 class="center">Vége! ${score} pont</h2>`; opt.onEnd(score); setTimeout(() => opt.onEnd(score), 1500); }
    }, 100);
    let stop = null;
    const startFn = () => { stop = setup(api) || null; };
    const wait = Math.max(0, opt.startAt - Date.now());
    f.body.innerHTML = '<h2 class="center">Készülj…</h2><div class="cdown center" style="font-size:110px;font-weight:900;color:var(--gold2)"></div>';
    const st = setTimeout(startFn, wait);
    return () => { ended = true; clearInterval(iv); clearTimeout(st); timers.forEach(clearTimeout); stop && stop(); };
  }

  // ---------- 1. Színkáosz ----------
  const COLS = [{ n: 'PIROS', h: '#e53935' }, { n: 'KÉK', h: '#1e88e5' }, { n: 'ZÖLD', h: '#2e9e44' }, { n: 'SÁRGA', h: '#f2c200' }];
  function szinkaosz(el, opt) {
    const r = mk(opt.seed + (opt.initScore | 0) * 7);
    return base(el, '🎨 Színkáosz', opt, api => {
      let order = [0, 1, 2, 3], task;
      api.tap(b => { if (api.locked) return; if (+b.dataset.i === task.answer) { api.good(); next(); } else { api.bad(5, 300); } });
      function next() {
        const t = api.elapsed();
        const stage = t < 15 ? 1 : t < 35 ? 2 : 3;
        const target = r.int(0, 3);
        if (stage === 1) task = { prompt: `Érintsd meg: <span style="color:#fff">${COLS[target].n}</span>`, answer: target, hint: '' };
        else {
          let ink = r.int(0, 3); if (ink === target) ink = (ink + 1 + r.int(0, 2)) % 4;
          const byMeaning = r() < .5;
          // a feladat és a szó egy sorban: a szemnek nem kell ugrálnia a felirat és a szó között
          task = { prompt: `<span style="color:var(--gold);font-size:22px;vertical-align:middle">${byMeaning ? '📖 Jelentése:' : '🎨 Betű színe:'}</span> <span style="color:${COLS[ink].h};font-size:44px;vertical-align:middle">${COLS[target].n}</span>`,
                   answer: byMeaning ? target : ink, hint: '' };
        }
        if (stage === 3) order = r.shuffle(order);
        draw();
      }
      function draw() {
        api.body.innerHTML = `<div class="prompt" style="white-space:nowrap">${task.prompt}</div>
          <div class="mgbtns">${order.map(i => `<button data-i="${i}" style="background:${COLS[i].h}"></button>`).join('')}</div>`;
        api.shown();
      }
      next();
    });
  }

  // ---------- 2. Hibás szállítmány ----------
  const PAIRS = [['B', '8'], ['O', 'Q'], ['E', 'F'], ['M', 'N'], ['6', '9'], ['b', 'd'], ['p', 'q'], ['C', 'G'], ['V', 'U'], ['3', '8'], ['S', '5'], ['Z', '2'], ['◐', '◑'], ['▲', '▶']];
  function szallitmany(el, opt) {
    const r = mk(opt.seed + 1 + (opt.initScore | 0) * 7);
    return base(el, '📦 Hibás szállítmány', opt, api => {
      let found = Math.floor(api.init / 10), oddIdx = -1;
      // kis kijelzőn (keskeny vagy fekve alacsony) legfeljebb 5×5, hogy a célok ne zsugorodjanak túl kicsire
      const cap = Math.min(innerWidth, innerHeight) < 400 ? 5 : 6;
      api.tap(b => { if (api.locked) return; if (+b.dataset.i === oddIdx) { found++; api.good(); next(); } else api.bad(5, 400); });
      function next() {
        const n = Math.min(cap, found < 3 ? 3 : found < 8 ? 4 : found < 14 ? 5 : 6);
        const pair = r.pick(PAIRS), flip = r() < .5, common = flip ? pair[1] : pair[0], odd = flip ? pair[0] : pair[1];
        oddIdx = r.int(0, n * n - 1);
        api.body.innerHTML = `<p class="center muted">Melyik más? (${n}×${n})</p><div class="oddgrid" style="grid-template-columns:repeat(${n},1fr)">${Array.from({ length: n * n }, (_, i) => `<button data-i="${i}" style="font-size:${n >= 6 ? 26 : n === 5 ? 28 : 32}px">${i === oddIdx ? odd : common}</button>`).join('')}</div>`;
        api.shown();
      }
      next();
    });
  }

  // ---------- 3. Királyi futár ----------
  function futar(el, opt) {
    const r = mk(opt.seed + 2 + (opt.initScore | 0) * 7);
    return base(el, '🐎 Királyi futár', opt, api => {
      let len = Math.min(9, 3 + Math.floor(api.init / 60)), fails = 0, path = [], pos = 0, showing = false, note = '';
      api.tap(b => tap(+b.dataset.i));
      function newPath() {
        path = []; let cur = r.int(0, 15);
        while (path.length < len) { path.push(cur); const nb = [cur - 4, cur + 4, cur % 4 ? cur - 1 : -1, cur % 4 < 3 ? cur + 1 : -1].filter(x => x >= 0 && x < 16 && !path.includes(x)); cur = nb.length ? r.pick(nb) : r.int(0, 15); if (path.includes(cur)) cur = [...Array(16).keys()].find(x => !path.includes(x)); }
        pos = 0; show();
      }
      // a rácsot egyszer építjük fel, utána csak a mezők jelölése változik (újraépítéskor a gyors második koppintás elveszett)
      function grid(cls = {}, msg) {
        let g = api.body.querySelector('.pathgrid');
        if (!g) { api.body.innerHTML = `<p class="center muted"></p><div class="pathgrid">${Array.from({ length: 16 }, (_, i) => `<button data-i="${i}"></button>`).join('')}</div>`; g = api.body.querySelector('.pathgrid'); }
        api.body.querySelector('p').textContent = `${msg || (showing ? 'Jegyezd meg az útvonalat!' : 'Érintsd vissza sorrendben!')} (${len} mező)`;
        g.querySelectorAll('button').forEach((b, i) => { b.className = cls[i]?.c || ''; b.textContent = cls[i]?.t || ''; });
      }
      function show() {
        showing = true; let k = 0; const step = Math.max(550, 800 - (len - 3) * 50);
        const lit = () => { if (k > path.length) return; const cls = {}; if (k < path.length) cls[path[k]] = { c: 'lit', t: k + 1 }; grid(cls); k++; if (k <= path.length) api.after(step, lit); else { showing = false; grid(); api.shown(); } };
        lit();
      }
      function tap(i) {
        if (showing || api.locked) return;
        if (i === path[pos]) { pos++; const cls = {}; path.slice(0, pos).forEach((x, j) => cls[x] = { c: 'ok', t: j + 1 }); grid(cls);
          if (pos === path.length) { showing = true; api.good(len * 10); fails = 0; len = Math.min(9, len + 1); api.after(400, newPath); } }
        else {   // hiba: megmutatjuk, melyik mező jött volna, aztán UGYANAZT az útvonalat még egyszer; második hibánál rövidebb új jön
          showing = true; api.bad(5, 600); fails++;
          const cls = {}; path.slice(0, pos).forEach((x, j) => cls[x] = { c: 'ok', t: j + 1 }); cls[path[pos]] = { c: 'want', t: pos + 1 };
          if (fails >= 2) { len = Math.max(3, len - 1); fails = 0; grid(cls, 'Ez jött volna. Rövidebb útvonal jön!'); api.after(1300, newPath); }
          else { grid(cls, 'Ez jött volna. Még egyszer megmutatom!'); api.after(1300, () => { pos = 0; show(); }); }
        }
      }
      newPath();
    });
  }

  // ---------- 4. Kovácsmester ----------
  // A mutató ide-oda szalad; akkor üss, amikor a zöldben van. Mellé ütés után 1 mp-ig nem lehet újra ütni
  // (így a folyamatos nyomkodás nem éri meg). A zöld sáv csak sikeres ütés után költözik, és a gyorsulás mérsékelt.
  function kovacs(el, opt) {
    return base(el, '🔨 Kovácsmester', opt, api => {
      let hits = Math.floor(api.init / 10), phase0 = performance.now(), period = 1700, green = 0.18, center = .5, lockedUntil = 0, raf;
      const r = mk(opt.seed + 3 + (opt.initScore | 0) * 7);
      // 2026-12-19: a szöveg a gomb ALATT van (fölötte a gomb mellé nyúlva kijelölték), és a gomb nagyobb
      api.body.innerHTML = `<div class="forge"><div class="y"></div><div class="g"></div><div class="ptr"></div></div>
        <button class="big primary kbtn" style="height:190px;font-size:38px">🔨 ÜTÉS!</button><p class="center" id="kres" style="font-size:22px;font-weight:800;min-height:30px">&nbsp;</p>
        <p class="center kinfo" style="font-size:18px;margin:4px 0">Üss, amikor a <b style="color:#4caf50">fehér mutató</b> a <b style="color:#4caf50">ZÖLD</b> sávban van!</p>
        <p class="center muted small">🟩 zöld: +10 · 🟨 sárga: +3 · 🟥 mellé: 1 mp-ig nem üthetsz</p>`;
      const y = api.body.querySelector('.y'), g = api.body.querySelector('.g'), ptr = api.body.querySelector('.ptr'), res = api.body.querySelector('#kres'), btn = api.body.querySelector('button');
      function layout() { const yw = green * 2.4; y.style.left = (center - yw / 2) * 100 + '%'; y.style.width = yw * 100 + '%'; g.style.left = (center - green / 2) * 100 + '%'; g.style.width = green * 100 + '%'; }
      function pos(t) { const x = ((t - phase0) % period) / period; return x < .5 ? x * 2 : 2 - x * 2; }
      function loop() {
        const t = performance.now(); ptr.style.left = pos(t) * 100 + '%';
        const lk = t < lockedUntil; btn.disabled = lk; btn.style.opacity = lk ? .45 : 1;
        if (lk) btn.textContent = '⏳ ' + ((lockedUntil - t) / 1000).toFixed(1) + ' mp'; else if (btn.textContent !== '🔨 ÜTÉS!') btn.textContent = '🔨 ÜTÉS!';
        raf = requestAnimationFrame(loop);
      }
      period = Math.max(950, 1700 - hits * 25); green = Math.max(.10, .18 - hits * .003); layout(); loop();
      btn.onpointerdown = () => {
        const t = performance.now(); if (t < lockedUntil || api.locked) return;
        const x = pos(t), d = Math.abs(x - center);
        if (d <= green / 2) { api.good(10); res.textContent = 'Tökéletes! +10'; res.style.color = '#4caf50'; }
        else if (d <= green * 1.2) { api.good(3); res.textContent = 'Jó! +3'; res.style.color = '#f5c542'; }
        else { lockedUntil = t + 1000; res.textContent = 'Mellé! 1 mp szünet'; res.style.color = '#e0383e'; return; }
        lockedUntil = t + 250;
        // csak sikeres ütés után nehezedik, és csak mérsékelten: legfeljebb kb. kétszer olyan gyors lesz
        hits++; period = Math.max(950, 1700 - hits * 25); green = Math.max(.10, .18 - hits * .003); center = .25 + r() * .5; layout();
      };
      return () => cancelAnimationFrame(raf);
    });
  }

  root.KoronaMG = { run(key, el, opt) { return ({ szinkaosz, szallitmany, futar, kovacs })[key](el, opt); } };
})(window);
