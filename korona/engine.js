/* A KORONA ÁRA — játékmotor (v0.6). Tiszta, determinisztikus függvények; böngészőben és szimulációban is fut.
   Nincs DOM, nincs hálózat. Minden szám a CONFIG-ban. */
(function (root) {
  'use strict';

  const CONFIG = {
    startGold: 0, startHp: 10, startArchers: 2, startSwords: 2,
    baseIncome: 200, skillIncomeMax: 200,
    archerCost: 40, swordCost: 50, fenceCost: 40, stoneCost: 90, upgradeCost: 50,
    swordArrows: 2,                 // ennyi nyíl kell egy kardoshoz (pajzs)
    wallBlock: [0, 1, 3],
    aiLootPerSurvivor: 20, humanLootPerSurvivor: 80,
    lootCapRatio: 0.75,
    lootRankBonus: 0.10,            // B5: rangsorhelyenként +10% zsákmányigény a hátrébb állóknak
    leaderBounty: 1.5,              // B6
    interestRate: 0.5, interestCap: 100, goldCap: null,
    maxSendPerPlayer: 6,
    pvpFromRound: 2, scFromRound: 2,   // 1. kör tanulókör
    incomingCapByTier: [5, 8, 10, 14],   // B4
    tierThresholds: [300, 600, 1000],    // B2: vagyon = arany + 50/katona
    aiTierMult: [0.75, 1.0, 1.2, 1.4],   // B3 (szimuláció után)
    aiBase: [[3, 4], [4, 5], [5, 7], [7, 8], [8, 10]],   // a párbaj miatt több az arany -> erősebb gépi sereg (szim. 3)   // nincs hírszerzés -> kisebb, szétszórtabb gépi sereg (szim. 2)
    aiSides: [[2, 3], [2, 3], [3, 4], [3, 4], [4, 4]],
    aiArcherRatio: [0.25, 0.45],
    vp: { duel: 5, hp: 5, noBreach: 10, heroicKills: 5, heroicThreshold: 5, raid: 5, tip: 5, taxQuota: 5, mission: 15 },
    tax: { perCap: [60, 0, 80, 0, 80], fine: [100, 0, 120, 0, 120] },
    treasuryP: [0, .02, .04, .06, .09, .12, .16, .20, .25, .32, .40, .50, .65, .80, 1],
    treasuryStep: 20,
    wallsDecayOnZeroHp: 'all',      // 'all' = v0.5 szabály
    wealthTaxByRank: [0.5, 0.3, 0.2],   // 1. hely, 2. hely, többiek
    goldPerVp: 25,                  // a játék legvégén: minden 25 G = 1 VP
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
      let mult = cfg.aiTierMult[tier(p, cfg)] * (mods.invasion ? 1.25 : 1) * ((mods.bandits || []).includes(p.id) ? 1.5 : 1);
      let total = Math.max(1, Math.round(base * mult));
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
  function melee(da, ds, ea, es) {
    let n = Math.min(ds, es); ds -= n; es -= n;
    n = Math.min(ds, Math.floor(ea / 2)); ds -= n; ea -= 2 * n;
    if (ds && ea) ea = 0;                     // 1 maradék íjász a kardos ellen: kardos nyer
    n = Math.min(es, Math.floor(da / 2)); es -= n; da -= 2 * n;
    if (es && da) da = 0;
    n = Math.min(da, ea); da -= n; ea -= n;
    return [da, ds, ea, es];
  }
  function removeByType(list, type, k) { // a lista elejéről (előre sorsolt sorrend) vesz el k darabot
    const out = []; let left = k;
    for (const u of list) { if (left > 0 && u.type === type) { left--; } else out.push(u); }
    return out;
  }
  /* def: {a,s} védők; wall: blokk; ai: {a,s}; hum: [{owner,type}] előre keverve.
     Visszaad: túlélők, áttörők, ölések, napló az animációhoz. */
  function fightSide(def, wall, ai, hum, cfg = CONFIG) {
    const SA = cfg.swordArrows;
    let da = def.a, ds = def.s, aa = ai.a, as = ai.s;
    let list = hum.slice();
    const ha0 = list.filter(u => u.type === 'a').length, hs0 = list.length - ha0;
    const startAtk = aa + as + list.length, startDef = da + ds;
    const log = { start: { def: { ...def }, ai: { ...ai }, hum: hum.map(u => ({ ...u })), wall } };
    // A) távolharc — szimultán, mindenki a fázis eleji létszámmal lő
    let hits = da;
    let n = Math.min(Math.floor(hits / SA), as); as -= n; hits -= n * SA;
    n = Math.min(hits, aa); aa -= n; hits -= n;
    const hsK = Math.min(Math.floor(hits / SA), hs0); hits -= hsK * SA;
    const haK = Math.min(hits, ha0); hits -= haK;
    list = removeByType(removeByType(list, 's', hsK), 'a', haK);
    let ah = Math.max(0, ai.a + ha0 - wall);
    const blocked = Math.min(wall, ai.a + ha0);
    n = Math.min(ds, Math.floor(ah / SA)); ds -= n; ah -= n * SA;
    da = Math.max(0, da - ah);
    log.afterRanged = { def: { a: da, s: ds }, ai: { a: aa, s: as }, hum: list.map(u => ({ ...u })), blocked };
    const rangedKills = startAtk - (aa + as + list.length);
    // B) közelharc: előbb a gépi hullám, utána az emberi
    [da, ds, aa, as] = melee(da, ds, aa, as);
    const ha1 = list.filter(u => u.type === 'a').length, hs1 = list.length - ha1;
    const [da2, ds2, ha2, hs2] = melee(da, ds, ha1, hs1);
    da = da2; ds = ds2;
    list = removeByType(removeByType(list, 's', hs1 - hs2), 'a', ha1 - ha2);
    const breachers = aa + as + list.length;
    log.end = { def: { a: da, s: ds }, ai: { a: aa, s: as }, hum: list.map(u => ({ ...u })) };
    return {
      def: { a: da, s: ds }, aiSurv: { a: aa, s: as }, humSurv: list,
      breachers, kills: startAtk - breachers, rangedKills, meleeKills: startAtk - breachers - rangedKills,
      defLost: startDef - da - ds, log,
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
    const res = {}; players.forEach(p => res[p.id] = { sides: [], breached: 0, kills: 0, lootLost: 0, lootGain: 0, interest: 0, vpGain: 0, raidedBy: {}, robbed: {}, rejectedHome: { a: 0, s: 0 }, sentSurvivors: 0, sentLost: 0 });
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
      const cap = cfg.incomingCapByTier[mods.tiers?.[p.id] ?? tier(p, cfg)];
      const order = r.shuffle(incoming[p.id]);
      const accepted = order.slice(0, cap), rejected = order.slice(cap);
      for (const u of rejected) { // hazatér a tartalék oldalra védeni
        const rs = plans[u.owner].reserveSide ?? 0;
        def[u.owner][rs][u.type]++; res[u.owner].rejectedHome[u.type]++;
      }
      humBySide[p.id] = [0, 1, 2, 3].map(sd => r.shuffle(accepted.filter(u => u.side === sd)));
    }

    // harc minden oldalon
    const humanSurvivors = {}; players.forEach(p => humanSurvivors[p.id] = []);
    for (const p of players) {
      let breached = 0, kills = 0, aiSurv = 0, keepA = 0, keepS = 0;
      for (let sd = 0; sd < 4; sd++) {
        const f = fightSide(def[p.id][sd], cfg.wallBlock[P[p.id].walls[sd]], ai[p.id].sides[sd], humBySide[p.id][sd], cfg);
        res[p.id].sides.push(f);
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

    // fosztogatás — egyszerre minden várnál
    const gains = {}; players.forEach(p => gains[p.id] = 0);
    const announcements = [];
    for (const t of players) {
      const rr = res[t.id];
      const claims = []; // [owner|null, amount]
      if (rr.aiSurv > 0) claims.push([null, rr.aiSurv * cfg.aiLootPerSurvivor]);
      const byOwner = {};
      for (const u of humanSurvivors[t.id]) byOwner[u.owner] = (byOwner[u.owner] || 0) + 1;
      for (const [own, k] of Object.entries(byOwner)) {
        const rankBonus = 1 + cfg.lootRankBonus * (rk[own] - 1);
        const bounty = leaderIds.includes(t.id) ? cfg.leaderBounty : 1;
        const per = cfg.humanLootPerSurvivor + (mods.lootersFeast ? 30 : 0);
        claims.push([own, Math.round(k * per * rankBonus * bounty)]);
        rr.raidedBy[own] = k;
      }
      const sum = claims.reduce((x, c) => x + c[1], 0);
      const cap = Math.floor(cfg.lootCapRatio * B[t.id]);
      const total = Math.min(B[t.id], cap, sum);
      const alloc = sum <= total ? claims.map(c => c[1]) : apportion(total, claims.map(c => c[1]), r);
      rr.lootLost = alloc.reduce((x, y) => x + y, 0);
      claims.forEach((c, i) => { if (c[0] !== null && alloc[i] > 0) { gains[c[0]] += alloc[i]; res[c[0]].robbed[t.id] = alloc[i]; announcements.push({ type: 'rob', by: c[0], from: t.id, gold: alloc[i] }); } });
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
      if (rr.sentSurvivors > 0) vp += cfg.vp.raid;
      rr.vpGain = vp; q.vp += vp;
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
