/* A KORONA ÁRA — játékmotor (v0.6). Tiszta, determinisztikus függvények; böngészőben és szimulációban is fut.
   Nincs DOM, nincs hálózat. Minden szám a CONFIG-ban. */
(function (root) {
  'use strict';

  const CONFIG = {
    startGold: 0, startHp: 10, startArchers: 2, startSwords: 2,
    baseIncome: 200, skillIncomeMax: 200,
    archerCost: 40, swordCost: 50, fenceCost: 40, stoneCost: 90, upgradeCost: 50,
    swordArrows: 2,                 // ennyi nyíl kell egy kardoshoz (pajzs)
    wallEvery: [0, 3, 2],           // a fal minden hányadik nyilat nyeli el: nincs fal 0, fakerítés minden 3.-at, kőfal minden 2.-at
    aiLootPerSurvivor: 20, humanLootPerSurvivor: 100,   // emberi betörő: 100 G és 1 ⭐ fejenként (ők rabolnak először)
    vpStealPerHuman: 1,
    lootCapRatio: 0.75,
    interestRate: 1.0, interestCap: 300, goldCap: null,    // kamat: a megmaradt arany +100%-a, körönként legfeljebb +300 G
    maxSendPerPlayer: 999,          // 2026-12-16: nincs személyes plafon, az egész barakk mehet
    pvpFromRound: 2, scFromRound: 2,   // 1. kör tanulókör
    incomingCapByTier: [999, 999, 999, 999],   // 2026-12-19: nincs befogadási plafon, minden támadó bejut a vár alá (régen 5/8/10/14 összefogásnál)
    tierThresholds: [300, 600, 1000],    // B2: vagyon = arany + 50/katona
    aiTierMult: [0.75, 1.0, 1.2, 1.4],   // B3 (szimuláció után)
    aiBase: [[3, 4], [4, 5], [5, 7], [7, 8], [8, 10]],   // a párbaj miatt több az arany -> erősebb gépi sereg (szim. 3)   // nincs hírszerzés -> kisebb, szétszórtabb gépi sereg (szim. 2)
    aiSides: [[2, 3], [2, 3], [3, 4], [3, 4], [4, 4]],
    // 2026-12-19: a gépi sereg a játékos várható seregéhez is igazodik (a már meglévő katonák + amit az aranyából vehet);
    // körönként ekkora hányad legalább jön. Az 1. körben 0: az ott „pont jó” volt. Régen csak a fix alap nőtt, és később nevetséges lett.
    aiArmyShare: [0, .3, .4, .45, .5], aiGoldPerUnit: 45,
    aiArcherRatio: [0.25, 0.45],
    vp: { duel: 5, hp: 5, soldier: 2, perBreacher: 2, supportKill: 5, killSupporter: 1, noBreach: 10, heroicKills: 5, heroicThreshold: 5, raid: 10, tip: 5, taxQuota: 5, mission: 15 },
    tax: { perCap: [60, 0, 80, 0, 80], fine: [100, 0, 120, 0, 120] },
    treasuryP: [0, .02, .04, .06, .09, .12, .16, .20, .25, .32, .40, .50, .65, .80, 1],
    treasuryStep: 20,
    wallsDecayOnZeroHp: 'all',      // 'all' = v0.5 szabály
    wealthTaxByRank: [0.5, 0.3, 0.2],   // 1. hely, 2. hely, többiek
    goldVpUnit: 25, goldVpEach: 10,  // a játék legvégén: minden megmaradt 25 G = 10 ⭐
    duelWin: 150, duelLose: 50,     // párbaj: győztes / vesztes aranya (döntetlen: a kettő átlaga)
    hpLossCap: 4,                   // egy ostromban legfeljebb ennyi várpont veszhet el
  };

  // ---------- véletlen ----------
  function makeRng(seed) {
    let a = seed >>> 0;
    const r = function () {
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = (lo, hi) => lo + Math.floor(r() * (hi - lo + 1)); // zárt intervallum
    r.pick = (arr) => arr[Math.floor(r() * arr.length)];
    r.getState = () => a; r.setState = v => { a = v >>> 0; };
    r.shuffle = (arr) => { const b = arr.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };
    return r;
  }

  // ---------- rangsor, vagyon ----------
  function ranks(players) { // 1 = legjobb; azonos VP-nél mindenki a jobb helyet kapja (B10)
    const out = {};
    for (const p of players) out[p.id] = 1 + players.filter(q => q.vp > p.vp).length;
    return out;
  }
  function wealth(p, cfg = CONFIG) { return p.gold + (p.a + p.s) * cfg.archerCost; }
  function tier(p, cfg = CONFIG) { const w = wealth(p, cfg); let t = 0; for (const th of cfg.tierThresholds) if (w >= th) t++; return t; }
  const TIER_NAMES = ['Szegény', 'Közepes', 'Gazdag', 'Dúsgazdag'];

  // ---------- gépi sereg ----------
  function intelLabel(n) { return n === 0 ? 'nincs' : n <= 2 ? 'gyenge' : n <= 4 ? 'közepes' : 'erős'; }
  function genAI(players, round, r, cfg = CONFIG, mods = {}) {
    const ri = Math.min(round, cfg.aiBase.length) - 1;
    const base = r.int(cfg.aiBase[ri][0], cfg.aiBase[ri][1]);   // azonos körben mindenkinek közös alap
    const out = {};
    for (const p of players) {
      let mult = cfg.aiTierMult[tier(p, cfg)] * (mods.invasion && mods.invasionEx !== p.id ? 1.25 : 1) * ((mods.bandits || []).includes(p.id) ? 1.5 : 1);
      const share = (cfg.aiArmyShare || [])[ri] || 0, pot = p.a + p.s + Math.floor(Math.max(0, p.gold) / (cfg.aiGoldPerUnit || 45));
      let total = Math.max(1, Math.round(base * mult), Math.round(share * pot * (mods.invasion && mods.invasionEx !== p.id ? 1.25 : 1) * ((mods.bandits || []).includes(p.id) ? 1.5 : 1)));
      const nSides = r.int(cfg.aiSides[ri][0], cfg.aiSides[ri][1]);
      const sideIdx = r.shuffle([0, 1, 2, 3]).slice(0, nSides);
      const ratio = cfg.aiArcherRatio[0] + r() * (cfg.aiArcherRatio[1] - cfg.aiArcherRatio[0]);
      let archers = Math.round(total * ratio);
      const sides = [0, 1, 2, 3].map(() => ({ a: 0, s: 0 }));
      const units = r.shuffle(Array.from({ length: total }, (_, i) => i < archers ? 'a' : 's'));
      // minden aktív oldal kap legalább egyet, a többi véletlenszerűen
      units.forEach((u, i) => { const sd = i < nSides ? sideIdx[i] : r.pick(sideIdx); sides[sd][u]++; });
      out[p.id] = { sides, intel: sides.map(x => intelLabel(x.a + x.s)), total };
    }
    return out;
  }

  // ---------- harc egy oldalon ----------
  /* Közelharc: páncélos = 2 erő, íjász = 1, sebesült páncélos = 1 (a fél életerejű páncélos íjásznyit ér).
     D, E: {a: íjász, s: ép páncélos, w: sebesült páncélos}. A veszteség a sebesültekkel kezdődik. */
  function lose(X, k) { const t = Math.min(X.w, k); X.w -= t; X.a = Math.max(0, X.a - (k - t)); }
  function swordsHit(X, Y) {                  // X ép páncélosai Y könnyű egységei (íjász + sebesült) ellen
    let L = Y.a + Y.w; const n = Math.min(X.s, Math.floor(L / 2));
    X.s -= n; lose(Y, 2 * n); L -= 2 * n;     // 1 páncélos 2 könnyűvel: mindhárom elesik
    if (X.s > 0 && L === 1) { lose(Y, 1); X.s--; X.w++; }   // 1 könnyű ellen: a páncélos nyer, de megsebesül
  }
  function melee(D, E) {
    D = { a: D.a, s: D.s, w: D.w || 0 }; E = { a: E.a, s: E.s, w: E.w || 0 };
    const n = Math.min(D.s, E.s); D.s -= n; E.s -= n;       // páncélos ↔ páncélos: 1-1
    swordsHit(D, E); swordsHit(E, D);
    const m = Math.min(D.a + D.w, E.a + E.w); lose(D, m); lose(E, m);   // könnyű ↔ könnyű: 1-1
    return [D, E];
  }
  function removeByType(list, type, k, w) { // a lista elejéről (előre sorsolt sorrend) vesz el k darabot; w: csak sebesült / csak ép páncélos
    const out = []; let left = k;
    for (const u of list) { if (left > 0 && u.type === type && (w == null || !!u.w === w)) { left--; } else out.push(u); }
    return out;
  }
  function woundOne(list) { const u = list.find(x => x.type === 's' && !x.w); if (u) u.w = true; return !!u; }
  /* def: {a,s} védők; wall: blokk; ai: {a,s}; hum: [{owner,type}] előre keverve.
     Visszaad: túlélők, áttörők, ölések, napló az animációhoz. */
  // ---- lövés: hits nyíl egy csoportra. Sorrend: sebesült páncélos (1 nyíl), ép páncélos (2 nyíl; a magányos nyíl megsebzi), íjász.
  function shootCounts(X, hits) {        // X: {a, s, w} — gépi sereg vagy a vár saját védői
    let k = Math.min(hits, X.w); X.w -= k; hits -= k; let killed = k;
    k = Math.min(Math.floor(hits / 2), X.s); X.s -= k; hits -= 2 * k; killed += k;
    if (hits === 1 && X.s > 0) { X.s--; X.w++; hits = 0; }
    k = Math.min(hits, X.a); X.a -= k; hits -= k; killed += k;
    return { hits, killed };
  }
  function shootList(list, hits) {       // list: [{owner, type, w}] — emberi támadók vagy támogatók; a sorrend megmarad
    const killed = [];
    const take = pred => { const i = list.findIndex(pred); return i < 0 ? null : list.splice(i, 1)[0]; };
    for (let u; hits > 0 && (u = take(x => x.type === 's' && x.w));) { killed.push(u); hits--; }
    for (let u; hits >= 2 && (u = take(x => x.type === 's'));) { killed.push(u); hits -= 2; }
    if (hits === 1) { const u = list.find(x => x.type === 's' && !x.w); if (u) { u.w = true; hits = 0; } }
    for (let u; hits > 0 && (u = take(x => x.type === 'a'));) { killed.push(u); hits--; }
    return { hits, killed };
  }
  const countsOf = l => ({ a: l.filter(u => u.type === 'a').length, s: l.filter(u => u.type === 's' && !u.w).length, w: l.filter(u => u.type === 's' && u.w).length });
  // a lista a közelharc utáni létszámra (C: {a, s ép, w sebesült}); a sorrend megmarad
  function fitList(list, C) {
    let a = C.a, s = C.s, w = C.w; const out = [];
    for (const u of list) {
      if (u.type === 'a') { if (a > 0) { a--; out.push(u); } continue; }
      if (!u.w && s > 0) { s--; out.push(u); continue; }
      if (w > 0) { w--; out.push({ ...u, w: true }); continue; }
      if (s > 0) { s--; out.push({ ...u, w: false }); }
    }
    return out;
  }
  // n darab érdem szétosztása gazdák között súly szerint: {owner: súly} -> {owner: db}
  function credit(n, weights, r) {
    const ks = Object.keys(weights).filter(k => weights[k] > 0), out = {};
    if (!n || !ks.length) return out;
    const parts = apportion(n, ks.map(k => weights[k]), r);
    ks.forEach((k, i) => { if (parts[i]) out[k] = parts[i]; });
    return out;
  }
  const strengthBy = l => { const o = {}; for (const u of l) o[u.owner] = (o[u.owner] || 0) + (u.type === 's' && !u.w ? 2 : 1); return o; };
  const archersBy = l => { const o = {}; for (const u of l) if (u.type === 'a') o[u.owner] = (o[u.owner] || 0) + 1; return o; };

  /* Egy oldal harca. def: {a,s} a vár saját védői; wall: a fal SZINTJE (0 nincs, 1 fakerítés, 2 kőfal); ai: {a,s};
     hum: [{owner,type}] emberi támadók; sup: [{owner,type}] más játékosok TÁMOGATÓI ezen az oldalon.
     Nyílzápor: minden íjász 1 nyilat lő; páncélost 2 nyíl öl meg, 1 megsebzi (fél életerő: közelharcban íjásznyit ér).
     A fal a támadók nyilaiból minden 3. (fakerítés) / 2. (kőfal) nyilat elnyeli.
     A támogatók az emberi támadókra lőnek és velük harcolnak először, és utolsóként esnek el (előbb a vár saját védői).
     Visszaad: túlélők, áttörők, ölések, kinek jár érdem (supKills: támogató gazdája -> megölt emberi támadó;
     supKilledBy: támadó gazdája -> megölt támogató), napló a rajzhoz. */
  function fightSide(def, wall, ai, hum, cfg = CONFIG, sup = []) {
    const every = cfg.wallEvery[wall] || 0, r = makeRng(7 + hum.length * 31 + sup.length * 17 + ai.a * 5 + ai.s);
    const D = { a: def.a, s: def.s, w: 0 }, A = { a: ai.a, s: ai.s, w: 0 };
    let list = hum.map(u => ({ owner: u.owner, type: u.type, w: false })), S = sup.map(u => ({ owner: u.owner, type: u.type, w: false }));
    const ha0 = list.filter(u => u.type === 'a').length, humArchers = archersBy(list), supArchers = archersBy(S);
    const startAtk = A.a + A.s + list.length, startDef = D.a + D.s;
    const snap = l => l.map(u => ({ owner: u.owner, type: u.type, w: !!u.w }));
    const cnt = X => ({ a: X.a, s: X.s + X.w, w: X.w });
    const supKills = {}, supKilledBy = {};
    const add = (o, m) => { for (const k in m) o[k] = (o[k] || 0) + m[k]; };
    const log = { start: { def: { ...def }, ai: { ...ai }, hum: snap(list), sup: snap(S), wall } };
    // A) nyílzápor — mindenki a fázis eleji létszámmal lő
    const hitsS = S.filter(u => u.type === 'a').length, hitsD = D.a, arrows = ai.a + ha0;
    let h = shootList(list, hitsS);                                   // a támogatók előbb a játékosok katonáira lőnek
    add(supKills, credit(h.killed.length, supArchers, r));
    h = shootCounts(A, h.hits);
    h = shootCounts(A, hitsD); const ownRangedKills = h.killed + shootList(list, h.hits).killed.length;   // a vár íjászai előbb a gépi seregre (ownRangedKills: támogatók nélkül, a küldetéshez)
    const blocked = every ? Math.floor(arrows / every) : 0;
    h = shootCounts(D, arrows - blocked);                             // a támadók nyilai: előbb a vár saját védői…
    const supShot = shootList(S, h.hits).killed.length;              // …a támogatók utoljára
    if (supShot && arrows) add(supKilledBy, credit(Math.round(supShot * ha0 / arrows), humArchers, r));
    log.afterRanged = { def: cnt(D), ai: cnt(A), hum: snap(list), sup: snap(S), blocked, arrows };
    const rangedKills = startAtk - (A.a + A.s + A.w + list.length);
    // B) közelharc: előbb a gépi hullám (a vár saját védői fogják, utána a támogatók), aztán a játékosok katonái
    let D2, A2; [D2, A2] = melee(D, A); Object.assign(D, D2); Object.assign(A, A2);
    if (A.a + A.s + A.w && S.length) { const [S2, A3] = melee(countsOf(S), A); S = fitList(S, S2); Object.assign(A, A3); }
    const H = countsOf(list), Sc = countsOf(S);
    if (H.a + H.s + H.w) {
      const pool = { a: D.a + Sc.a, s: D.s + Sc.s, w: D.w + Sc.w }, hStr = strengthBy(list), sStr = strengthBy(S);
      const [P2, H2] = melee(pool, H);
      // a túlélők közül a támogatók maradnak meg (ők esnek el utoljára)
      const keep = { a: Math.min(Sc.a, P2.a), s: Math.min(Sc.s, P2.s) }; keep.w = Math.min(Sc.w + Sc.s - keep.s, P2.w);
      const lostSup = S.length - (keep.a + keep.s + keep.w);
      S = fitList(S, keep); D.a = P2.a - keep.a; D.s = P2.s - keep.s; D.w = P2.w - keep.w;
      const killedH = list.length - (H2.a + H2.s + H2.w);
      list = fitList(list, H2);
      // érdem: az emberi támadók legyőzését előbb a támogatók kapják (amennyi az erejükből telik)
      const sTot = Object.values(sStr).reduce((x, y) => x + y, 0);
      add(supKills, credit(Math.min(killedH, sTot), sStr, r));
      if (lostSup) add(supKilledBy, credit(lostSup, hStr, r));
    }
    const breachers = A.a + A.s + A.w + list.length;
    log.end = { def: cnt(D), ai: cnt(A), hum: snap(list), sup: snap(S) };
    return {
      def: { a: D.a, s: D.s + D.w }, aiSurv: { a: A.a, s: A.s + A.w }, humSurv: list, supSurv: S,   // a sebesültek a csata után meggyógyulnak
      breachers, kills: startAtk - breachers, rangedKills, ownRangedKills, meleeKills: startAtk - breachers - rangedKills,
      defLost: startDef - D.a - D.s - D.w, supKills, supKilledBy, log,
    };
  }
  // ---------- arányos elosztás legnagyobb maradékkal ----------
  function apportion(total, weights, r) {
    const sum = weights.reduce((x, y) => x + y, 0);
    if (sum <= 0) return weights.map(() => 0);
    const raw = weights.map(w => total * w / sum), base = raw.map(Math.floor);
    let left = total - base.reduce((x, y) => x + y, 0);
    const order = raw.map((v, i) => [v - base[i], r ? r() : 0, i]).sort((x, y) => y[0] - x[0] || y[1] - x[1]);
    for (let k = 0; k < left; k++) base[order[k][2]]++;
    return base;
  }

  /* ---------- teljes ostrom (9.8 sorrend) ----------
     players: [{id,gold,hp,walls[4],a,s,vp}]  (vásárlás UTÁNI állapot)
     plans: {id: {def:[{a,s}x4], atk:{target,side,a,s}|null, reserveSide}}
     ai: genAI kimenete. Visszaad: {players(új állapot), results{id:...}, announcements[]} */
  function resolveSiege(players, plans, ai, round, r, cfg = CONFIG, mods = {}) {
    const P = {}; players.forEach(p => P[p.id] = { ...p, walls: p.walls.slice() });
    const rk = ranks(players);
    const n = players.length;
    const leaderIds = players.filter(p => rk[p.id] === 1).map(p => p.id);
    const B = {}; players.forEach(p => B[p.id] = p.gold);
    const res = {}; players.forEach(p => res[p.id] = { sides: [], breached: 0, kills: 0, lootLost: 0, lootGain: 0, interest: 0, vpGain: 0, raidedBy: {}, robbed: {}, rejectedHome: { a: 0, s: 0 }, sentSurvivors: 0, sentLost: 0, supKills: 0, supKilledN: 0, supBack: 0, supLost: 0 });
    const def = {}; players.forEach(p => def[p.id] = plans[p.id].def.map(x => ({ ...x })));

    // PvP beosztás célpontonként, a célpont szintje szerinti plafonnal
    const incoming = {}; players.forEach(p => incoming[p.id] = []);
    for (const p of players) {
      const atk = plans[p.id].atk; if (!atk || mods.closedGates?.includes(p.id)) continue;
      for (let i = 0; i < atk.a; i++) incoming[atk.target].push({ owner: p.id, type: 'a', side: atk.side });
      for (let i = 0; i < atk.s; i++) incoming[atk.target].push({ owner: p.id, type: 's', side: atk.side });
    }
    const humBySide = {};
    for (const p of players) {
      // a plafon csak az összefogás ellen véd: aki egyedül támad, annak a teljes serege bejut (a legnagyobb egy-játékos csapat mindig befér)
      const per = {}; incoming[p.id].forEach(u => per[u.owner] = (per[u.owner] || 0) + 1);
      const cap = Math.max(cfg.incomingCapByTier[mods.tiers?.[p.id] ?? tier(p, cfg)], ...Object.values(per), 0);
      const order = r.shuffle(incoming[p.id]);
      const accepted = order.slice(0, cap), rejected = order.slice(cap);
      for (const u of rejected) { // hazatér a tartalék oldalra védeni
        const rs = plans[u.owner].reserveSide ?? 0;
        def[u.owner][rs][u.type]++; res[u.owner].rejectedHome[u.type]++;
      }
      humBySide[p.id] = [0, 1, 2, 3].map(sd => r.shuffle(accepted.filter(u => u.side === sd)));
    }
    // támogatók: más játékos várának egy oldalára küldött katonák (zárt kapuval nem mehetnek ki)
    const supBySide = {}; players.forEach(p => supBySide[p.id] = [0, 1, 2, 3].map(() => []));
    for (const p of players) {
      const sp = plans[p.id].sup; if (!sp || !P[sp.target] || sp.target === p.id || mods.closedGates?.includes(p.id)) continue;
      for (let i = 0; i < sp.a; i++) supBySide[sp.target][sp.side].push({ owner: p.id, type: 'a' });
      for (let i = 0; i < sp.s; i++) supBySide[sp.target][sp.side].push({ owner: p.id, type: 's' });
    }

    // harc minden oldalon
    const humanSurvivors = {}; players.forEach(p => humanSurvivors[p.id] = []);
    const supSurvivors = [];
    for (const p of players) {
      let breached = 0, kills = 0, aiSurv = 0, keepA = 0, keepS = 0;
      for (let sd = 0; sd < 4; sd++) {
        const f = fightSide(def[p.id][sd], P[p.id].walls[sd], ai[p.id].sides[sd], humBySide[p.id][sd], cfg, r.shuffle(supBySide[p.id][sd]));
        res[p.id].sides.push(f);
        for (const u of f.supSurv) supSurvivors.push(u);
        for (const o in f.supKills) res[o].supKills += f.supKills[o];
        for (const o in f.supKilledBy) res[o].supKilledN += f.supKilledBy[o];
        breached += f.breachers; kills += f.kills; aiSurv += f.aiSurv.a + f.aiSurv.s;
        keepA += f.def.a; keepS += f.def.s;
        for (const u of f.humSurv) humanSurvivors[p.id].push(u);
      }
      res[p.id].breached = breached; res[p.id].kills = kills; res[p.id].aiSurv = aiSurv;
      res[p.id].keep = { a: keepA, s: keepS };
    }

    // vársebzés, falromlás, sereg frissítése
    for (const p of players) {
      const q = P[p.id], rr = res[p.id];
      const wasZero = q.hp === 0;
      rr.hpLost = Math.min(q.hp, rr.breached, cfg.hpLossCap ?? 99);   // egy ostrom legfeljebb ennyi várpontot vihet el
      q.hp -= rr.hpLost;
      rr.wallsDecayed = false;
      if (rr.breached > 0 && q.hp === 0 && cfg.wallsDecayOnZeroHp === 'all') { q.walls = q.walls.map(w => Math.max(0, w - 1)); rr.wallsDecayed = true; }
      rr.hpZeroNow = !wasZero && q.hp === 0;
      q.a = rr.keep.a; q.s = rr.keep.s;   // a tartalékba hazaküldöttek már a def-ben vannak
    }
    // túlélő támadók hazatérnek; elküldött veszteség
    for (const p of players) {
      const atk = plans[p.id].atk; if (!atk) continue;
      let surv = 0;
      for (const t of players) for (const u of humanSurvivors[t.id]) if (u.owner === p.id) { P[p.id][u.type]++; surv++; }
      const sentAccepted = atk.a + atk.s - res[p.id].rejectedHome.a - res[p.id].rejectedHome.s;
      res[p.id].sentSurvivors = surv; res[p.id].sentLost = mods.closedGates?.includes(p.id) ? 0 : sentAccepted - surv;
      if (mods.closedGates?.includes(p.id)) { P[p.id].a += atk.a; P[p.id].s += atk.s; }
    }

    // a túlélő támogatók hazatérnek
    for (const p of players) {
      const sp = plans[p.id].sup; if (!sp) continue;
      if (mods.closedGates?.includes(p.id)) { P[p.id].a += sp.a; P[p.id].s += sp.s; continue; }
      let back = 0; for (const u of supSurvivors) if (u.owner === p.id) { P[p.id][u.type]++; back++; }
      res[p.id].supBack = back; res[p.id].supLost = sp.a + sp.s - back;
    }

    // fosztogatás — egyszerre minden várnál. Előbb az emberi betörők visznek (fejenként 100 G és 1 ⭐; ha nincs elég arany,
    // a bejutott katonáik arányában osztoznak), a gépi túlélők csak a maradékból (fejenként 20 G). Egy várból az arany legfeljebb 75%-a vihető el.
    const gains = {}; players.forEach(p => gains[p.id] = 0);
    const vpMove = {}; players.forEach(p => vpMove[p.id] = 0);
    const announcements = [];
    for (const t of players) {
      const rr = res[t.id];
      const byOwner = {};
      for (const u of humanSurvivors[t.id]) byOwner[u.owner] = (byOwner[u.owner] || 0) + 1;
      const owners = Object.keys(byOwner).sort((x, y) => byOwner[y] - byOwner[x]);
      const per = cfg.humanLootPerSurvivor + (mods.lootersFeast ? 30 : 0);
      let avail = Math.min(B[t.id], Math.floor(cfg.lootCapRatio * B[t.id]));
      const want = owners.map(o => byOwner[o] * per), wantSum = want.reduce((x, y) => x + y, 0);
      const alloc = wantSum <= avail ? want : apportion(avail, owners.map(o => byOwner[o]), r);
      let lost = 0;
      // győzelmi pont: betörő emberi katonánként 1 ⭐-ot visz el a vár gazdájától (amíg van neki)
      let vpLeft = Math.max(0, P[t.id].vp);
      owners.forEach((o, i) => {
        rr.raidedBy[o] = byOwner[o];
        const g = alloc[i]; lost += g; gains[o] += g; if (g > 0) res[o].robbed[t.id] = g;
        const v = Math.min(vpLeft, byOwner[o] * cfg.vpStealPerHuman); vpLeft -= v; vpMove[o] += v; vpMove[t.id] -= v;
        res[o].vpStolen = (res[o].vpStolen || 0) + v; rr.vpLostToRaid = (rr.vpLostToRaid || 0) + v;
        announcements.push({ type: 'rob', by: o, from: t.id, gold: g, vp: v, n: byOwner[o] });
      });
      avail -= lost;
      const aiLoot = Math.min(avail, rr.aiSurv * cfg.aiLootPerSurvivor);
      rr.aiLoot = aiLoot; rr.lootLost = lost + aiLoot;
    }

    // kamat a saját maradványra, majd zsákmány
    for (const p of players) {
      const q = P[p.id], rr = res[p.id];
      const M = B[p.id] - rr.lootLost;
      let interest = Math.floor(M * cfg.interestRate);
      if (cfg.interestCap != null) interest = Math.min(interest, cfg.interestCap);
      rr.interest = interest; rr.lootGain = gains[p.id];
      q.gold = M + interest + gains[p.id];
      if (cfg.goldCap != null) q.gold = Math.min(q.gold, cfg.goldCap);
      // VP
      let vp = 0;
      rr.noBreach = rr.breached === 0;
      if (rr.noBreach) vp += cfg.vp.noBreach;
      if (rr.kills >= cfg.vp.heroicThreshold) vp += cfg.vp.heroicKills;
      if (rr.sentSurvivors > 0) vp += cfg.vp.raid + rr.sentSurvivors * (cfg.vp.perBreacher || 0);   // +10, és bejutott katonánként +2 (a rablott 1 ⭐ külön jön)
      vp += rr.supKills * (cfg.vp.supportKill || 0) + rr.supKilledN * (cfg.vp.killSupporter || 0);   // támogatóként legyőzött támadó: +5; megölt támogató: +1
      rr.vpGain = vp; q.vp += vp + vpMove[p.id];
      announcements.push({ type: rr.noBreach ? 'held' : 'fell', who: p.id, breached: rr.breached, hp: q.hp });
    }
    return { players: players.map(p => P[p.id]), results: res, announcements };
  }

  // ---------- közös esemény: adó ----------
  function resolveTax(players, contrib, round, cfg = CONFIG) {
    const ri = round - 1, n = players.length;
    const target = cfg.tax.perCap[ri] * n, sum = players.reduce((x, p) => x + contrib[p.id], 0);
    const success = sum >= target;
    const out = players.map(p => {
      const q = { ...p }; const c = contrib[p.id];
      q.gold -= c;
      if (!success) q.gold -= Math.min(q.gold, Math.max(0, cfg.tax.fine[ri] - c));
      if (c >= cfg.tax.perCap[ri]) q.vp += cfg.vp.taxQuota;
      return q;
    });
    return { players: out, success, sum, target };
  }

  // ---------- közös esemény: kincstár ----------
  function drawTreasuryClose(r, cfg = CONFIG) { // hányadik ütem végén zár (1..15)
    for (let k = 1; k <= cfg.treasuryP.length; k++) if (r() < cfg.treasuryP[k - 1]) return k;
    return cfg.treasuryP.length;
  }
  function treasuryPayout(exitAfter, closeAt, cfg = CONFIG) { // exitAfter: hány ütem után száll ki (0 = azonnal)
    return exitAfter < closeAt ? exitAfter * cfg.treasuryStep : 0;
  }

  // ---------- Árnyéktanács (rangfüggő lapok) ----------
  function sc_wealthTax(players, cfg = CONFIG) {
    const rk = ranks(players);
    return players.map(p => { const pct = cfg.wealthTaxByRank[Math.min(rk[p.id], 3) - 1]; return { ...p, gold: p.gold - Math.floor(p.gold * pct) }; });
  }
  function sc_plague(players, r) { // a vezető 2/3-ot veszít, mindenki más a felét
    const rk = ranks(players);
    return players.map(p => {
      const tot = p.a + p.s, loss = rk[p.id] === 1 ? Math.floor(tot * 2 / 3) : Math.floor(tot / 2);
      let a = p.a, s = p.s;
      for (let i = 0; i < loss; i++) { if ((r() < a / (a + s) && a > 0) || s === 0) a--; else s--; }
      return { ...p, a, s };
    });
  }
  function sc_fine(players, target, amount = 100) { return players.map(p => p.id === target ? { ...p, gold: p.gold - Math.min(p.gold, amount) } : p); }
  function sc_fire(players) { return players.map(p => ({ ...p, walls: p.walls.map(w => Math.max(0, w - 1)) })); }
  function sc_mercy(players) { return players.map(p => ({ ...p, hp: Math.min(10, p.hp + 2) })); }

  root.KoronaEngine = {
    CONFIG, TIER_NAMES, makeRng, ranks, wealth, tier, genAI, intelLabel, melee, fightSide, apportion,
    resolveSiege, resolveTax, drawTreasuryClose, treasuryPayout,
    sc_wealthTax, sc_plague, sc_fine, sc_fire, sc_mercy,
  };
})(typeof window !== 'undefined' ? window : globalThis);
