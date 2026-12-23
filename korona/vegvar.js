/* A KORONA ÁRA — Végvári csata: közös, egyszerre játszott stratégiai játék a 4. körben (az Árnyéktanács után).
   Saját pálya és szabály (a „tornyok elfoglalása” műfajban): tornyok utakkal összekötve; koppints a saját tornyodra, aztán egy
   szomszédjára → a katonák fele elindul az úton. Aki több katonával ér oda, elfoglalja. A birtokolt helyek 5 mp-enként
   hadipontot (🚩) hoznak; a középső Fellegvár a legtöbbet. A saját fővárat nem lehet végleg elvenni.
   A tablet számolja (Sim), a telefonok parancsot küldenek és a tablet állásából rajzolnak (draw).
   genMap(n, seed) → { nodes:[{x,y,type,slot}], edges:[[a,b]], adj, home:[nodeIdx per játékos] }  (a világ közepe 0,0)  */
(function (root) {
  'use strict';
  const TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), hyp = Math.hypot;

  // ---------- szabályok (minden szám itt) ----------
  // 2026-12-19 (Dávid): csak a fővár termel, kicsit gyorsabban, és több katona fér el benne (régen 1,5/mp, 40; a többi hely is termelt)
  // 2026-12-23 (Dávid): minden semleges hely elfoglalása ugyanannyiba kerül: 8 katona áll bennük, és egyiknek sincs fal-levonása
  // (régen falu 5, kincses 7, híd-erőd 10, Fellegvár 14, és az utóbbi kettő a támadók ötödét elnyelte)
  const NEUTRAL = 8;
  const TYPES = {
    home:   { icon: '🏰', name: 'Fővár',             prod: 2.0, cap: 55, pts: 0, garrison: 0,  r: 50, fort: 1 },
    front:  { icon: '🏘️', name: 'Hídfő-falu',        prod: 0,   cap: 25, pts: 1, garrison: NEUTRAL,  r: 36, fort: 1 },
    rich:   { icon: '🌾', name: 'Kincses falu',      prod: 0,   cap: 25, pts: 2, garrison: NEUTRAL,  r: 38, fort: 1 },
    bridge: { icon: '🛡️', name: 'Híd-erőd',          prod: 0,   cap: 30, pts: 2, garrison: NEUTRAL, r: 40, fort: 1 },
    keep:   { icon: '👑', name: 'Királyi Fellegvár', prod: 0,   cap: 45, pts: 4, garrison: NEUTRAL, r: 56, fort: 1 },
  };
  const CFG = {
    dur: 300000,          // a csata hossza: 5 perc (ms), a játék sebességével osztva
    rush: 30000,          // az utolsó 30 mp: végső roham (Fellegvár 6 pont, termelés +25%)
    rushKeepPts: 6, rushProd: 1.25,
    ptsEvery: 5000,       // hadipont 5 mp-enként
    speed: 110,           // menetsebesség (világ-egység / mp)
    raidPts: 6, stunMs: 8000, restart: 6,   // fővár kiürítése: a támadónak +6 🚩, a vár 8 mp-ig füstöl, aztán 6 katonával újraindul
    startMin: 14, startMax: 35,             // kezdő katona a fővárban (a minijátékban legjobb 14, a leggyengébb 35)
    idleHelp: 0,          // várkapitány (tétlen ember helyett gépi döntés): 0 = kikapcsolva (2026-12-19: mindenki maga játsszon)
    step: 100,
    // jutalom a helyezés szerint (8 fős táblázat; kevesebb főnél arányosan választunk sort): [⭐, íjász, kardos]
    reward: [[20, 2, 3], [15, 2, 2], [12, 1, 2], [9, 2, 1], [6, 1, 1], [4, 1, 1], [2, 1, 0], [0, 1, 0]],
  };

  // ---------- pálya ----------
  // Játékosonként egy szelet: fővár (kint), előtte a saját hídfő-faluja, a két szomszéd között egy közös kincses falu,
  // beljebb egy híd-erőd (a belső gyűrűn), középen a Fellegvár. Teljesen forgásszimmetrikus, keresztező utak nélkül.
  function genMap(n) {
    n = clamp(n | 0, 2, 8);
    const nodes = [], edges = [], R3 = 560 + 30 * n, R2b = R3 - 170, R2f = R3 - 270, R1 = Math.max(250, 120 / Math.sin(Math.PI / n));
    const at = (a, r) => [Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r)];
    const add = (type, a, r, slot) => { const [x, y] = at(a, r); nodes.push({ x, y, type, slot }); return nodes.length - 1; };
    const th = i => -Math.PI / 2 + i * TAU / n;   // az 1. játékos fent
    const H = [], F = [], B = [], Br = [];
    for (let i = 0; i < n; i++) H.push(add('home', th(i), R3, i));
    for (let i = 0; i < n; i++) F.push(add('front', th(i), R2f, i));
    for (let i = 0; i < n; i++) B.push(add('rich', th(i) + Math.PI / n, R2b, i));
    for (let i = 0; i < n; i++) Br.push(add('bridge', th(i), Math.min(R1, R2f - 150), i));
    const C = add('keep', 0, 0, -1);
    const e = (a, b) => edges.push([a, b]);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      e(H[i], F[i]); e(H[i], B[i]); e(H[j], B[i]);    // a fővárból: saját hídfő + a két közös kincses falu
      e(F[i], B[i]); e(F[j], B[i]);                    // falvak gyűrűje (átkarolás)
      e(F[i], Br[i]);                                  // a szoros: hídfő → híd-erőd
      if (n > 2) e(Br[i], Br[j]);                      // belső gyűrű
      e(Br[i], C);                                     // a Fellegvárba
    }
    if (n === 2) { /* két főnél a belső gyűrű egyetlen él lenne kétszer */ e(Br[0], Br[1]); }
    const adj = nodes.map(() => []);
    edges.forEach(([a, b]) => { adj[a].push(b); adj[b].push(a); });
    return { n, nodes, edges, adj, home: H, keep: C, R: R3 + 80, angle: i => th(i) };
  }

  // ---------- szimuláció (a tableten) ----------
  // players: [{ id, bot: skill|null, start }], startAt, dur (ms, már a sebességgel osztva)
  class Sim {
    constructor(opt) {
      this.map = opt.map || genMap(opt.players.length);
      this.players = opt.players; this.startAt = opt.startAt; this.endAt = opt.startAt + opt.dur; this.t = opt.startAt;
      this.rushMs = CFG.rush * opt.dur / CFG.dur;   // gyorsított próbajátékban a végső roham is arányosan rövidebb
      const M = this.map, np = this.players.length;
      this.own = M.nodes.map(nd => nd.type === 'home' ? nd.slot : -1);
      this.cnt = M.nodes.map(nd => nd.type === 'home' ? (this.players[nd.slot]?.start ?? 20) : TYPES[nd.type].garrison);
      this.stun = M.nodes.map(() => 0);
      this.groups = []; this.gid = 0;
      this.hp = Array(np).fill(0); this.raids = Array(np).fill(0); this.caps = Array(np).fill(0);
      this.lastCmd = Array(np).fill(opt.startAt); this.helped = Array(np).fill(false); this.botNext = this.players.map((p, i) => opt.startAt + 1500 + i * 300);
      this.helpNext = Array(np).fill(0);
      this.nextPts = opt.startAt + CFG.ptsEvery; this.ev = []; this.flips = M.nodes.map(() => 0); this.keepHold = Array(np).fill(0);
      this.rushSaid = false; this.done = false; this.ack = Array(np).fill(null);   // ack[pi]: [parancsazonosító, 'ok' | ok-kód] a telefonnak
      if (opt.state) Object.assign(this, opt.state);
    }
    // a játékos hozzányúlt a térképhez (kijelölte a tornyát): a várkapitány azonnal átadja az irányítást
    touch(pi) { if (pi >= 0 && pi < this.lastCmd.length) { this.lastCmd[pi] = this.t; this.helped[pi] = false; } }
    rush(t = this.t) { return this.endAt - t <= this.rushMs; }
    dist(a, b) { const A = this.map.nodes[a], B = this.map.nodes[b]; return hyp(A.x - B.x, A.y - B.y); }
    // parancs: pi játékos, f → t, pct: a katonák hányad része (negyed / fele / háromnegyed: legalább 1 otthon marad; 1 = mind megy)
    // visszaad: true, vagy az elutasítás oka ('done' | 'own' | 'path' | 'stun' | 'few')
    cmd(pi, f, t, pct = .5, auto = false) {
      const M = this.map; if (this.done) return 'done';
      if (this.own[f] !== pi) return 'own';
      if (!M.adj[f] || !M.adj[f].includes(t)) return 'path';
      if (this.stun[f] > this.t) return 'stun';
      const all = pct >= 1, have = Math.floor(this.cnt[f]); if (have < (all ? 1 : 2)) return 'few';
      const k = all ? have : clamp(Math.floor(have * pct), 1, have - 1);
      this.cnt[f] -= k;
      const ms = this.dist(f, t) / CFG.speed * 1000;
      this.groups.push({ id: ++this.gid, o: pi, f, t, n: k, t0: this.t, t1: this.t + ms });
      if (!auto) { this.lastCmd[pi] = this.t; this.helped[pi] = false; }
      return true;
    }
    step(now) {
      while (!this.done && this.t + CFG.step <= Math.min(now, this.endAt)) this.tick(CFG.step);
      if (!this.done && now >= this.endAt) { this.t = this.endAt; this.done = true; }
    }
    tick(ms) {
      const M = this.map, dt = ms / 1000; this.t += ms;
      if (this.t <= this.startAt) return;
      const rushK = this.rush() ? CFG.rushProd : 1;
      M.nodes.forEach((nd, i) => {
        const T = TYPES[nd.type];
        if (nd.type === 'home' && this.stun[i] && this.stun[i] <= this.t) { this.stun[i] = 0; this.cnt[i] = Math.max(this.cnt[i], CFG.restart); }
        if (this.own[i] < 0 || this.stun[i] > this.t) return;
        // termelés csak a plafonig (utána megáll; ha elküldenek onnan katonát, újra indul). Beküldeni viszont korlátlanul lehet.
        if (this.cnt[i] < T.cap) this.cnt[i] = Math.min(T.cap, this.cnt[i] + T.prod * rushK * dt);
      });
      // érkezések
      const keep = [];
      for (const g of this.groups) { if (g.t1 <= this.t) this.arrive(g); else keep.push(g); }
      this.groups = keep;
      // hadipont
      if (this.t >= this.nextPts) {
        this.nextPts += CFG.ptsEvery;
        M.nodes.forEach((nd, i) => { const o = this.own[i]; if (o < 0) return; let p = TYPES[nd.type].pts; if (nd.type === 'keep') { if (this.rush()) p = CFG.rushKeepPts; this.keepHold[o] += CFG.ptsEvery; } this.hp[o] += p; });
      }
      // gépi játékosok (emberi tempóban: 6–10 mp-enként egy döntés) és a várkapitány (tétlen ember helyett)
      this.players.forEach((p, i) => {
        if (p.bot != null) { if (this.t >= this.botNext[i]) { this.botNext[i] = this.t + 6000 + (1 - p.bot) * 4000; this.ai(i, p.bot, false); } return; }
        if (CFG.idleHelp > 0 && this.t - this.lastCmd[i] >= CFG.idleHelp && this.t >= this.helpNext[i]) { this.helped[i] = true; this.helpNext[i] = this.t + 4000; this.ai(i, .55, true); }
      });
    }
    arrive(g) {
      const x = g.t, nd = this.map.nodes[x], T = TYPES[nd.type];
      if (this.own[x] === g.o) { this.cnt[x] += g.n; return; }   // erősítés: nincs felső határ
      if (nd.type === 'home') {   // a fővár nem foglalható el: ha kiürül, a támadó portyabónuszt kap, a vár füstöl, aztán újraindul
        if (this.stun[x] > this.t) return;
        if (g.n > this.cnt[x]) {
          this.cnt[x] = 0; this.stun[x] = this.t + CFG.stunMs; this.hp[g.o] += CFG.raidPts; this.raids[g.o]++;
          this.pushEv({ k: 'raid', o: g.o, v: nd.slot, x });
        } else this.cnt[x] -= g.n;
        return;
      }
      const eff = g.n * T.fort;     // fort: a fal szorzója (2026-12-23 óta mindenhol 1: egy támadó egy védőt üt ki)
      if (eff > this.cnt[x]) {
        const prev = this.own[x];
        this.own[x] = g.o; this.cnt[x] = Math.max(1, eff - this.cnt[x]); this.flips[x]++; this.caps[g.o]++;
        this.pushEv({ k: 'cap', o: g.o, p: prev, x });
      } else this.cnt[x] -= eff;
    }
    pushEv(e) { e.t = this.t; this.ev.push(e); if (this.ev.length > 8) this.ev.shift(); }
    // egyszerű, de értelmes gépi döntés: a legjobb pontú, elérhető célpont; ha nincs, erősítés előre (a közép felé)
    ai(pi, skill, helper) {
      const M = this.map; let best = null;
      const incoming = x => this.groups.filter(g => g.t === x && g.o !== pi).reduce((s, g) => s + g.n, 0);
      const mine = x => this.groups.filter(g => g.t === x && g.o === pi).reduce((s, g) => s + g.n, 0);   // a már úton lévő saját katonák
      M.nodes.forEach((nd, f) => {
        if (this.own[f] !== pi || this.stun[f] > this.t) return;
        const have = Math.floor(this.cnt[f]), T = TYPES[nd.type];
        if (have < (helper ? T.cap * .5 : 6)) return;
        if (incoming(f) >= have * .6) return;   // ha épp támadják, marad
        for (const t of M.adj[f]) {
          // ami nem termel (falu, híd, Fellegvár), onnan érdemes akár mindenkit továbbküldeni (2026-12-19: csak a fővár termel)
          const still = !(T.prod > 0);
          let send = Math.floor(have * (still ? .75 : .5)), pct = still ? .75 : .5;
          const tn = M.nodes[t], TT = TYPES[tn.type];
          let score;
          if (this.own[t] === pi) {   // erősítés: ha a célt fenyegetik, vagy előrébb (közelebb a Fellegvárhoz) van
            const thr = incoming(t) - this.cnt[t];
            const fwd = hyp(tn.x, tn.y) < hyp(nd.x, nd.y) - 50;
            // a fővárból előre gyűjt (a front nem termel, oda kell hordani), a nem termelő helyekről tovább a közép felé
            score = thr > 0 ? 6 + thr * .2 : !fwd ? -1 : still ? (have >= 8 && incoming(f) === 0 ? 4.5 : -1) : (have >= 24 ? 5.5 : -1);
          } else if (tn.type === 'home') {
            score = !this.stun[t] && send > this.cnt[t] + 2 ? 4 : -1;
          } else {
            const need = this.cnt[t] / TT.fort + incoming(t) * .3 + 1 - mine(t);
            if (send <= need && Math.floor(have * .75) > need && TT.pts >= 2) { send = Math.floor(have * .75); pct = .75; }   // értékes célért nagyobb roham
            if (send <= need && still && have > need && TT.pts >= 2) { send = have; pct = 1; }                                 // nem termelő helyről: mind megy
            // a középhez közelebbi cél többet ér (különben a két szomszéd közös kincses faluját cserélgetik, és senki nem indul a Fellegvár felé)
            const center = 6 * (1 - hyp(tn.x, tn.y) / (M.R - 80));
            score = send > need ? 3 + TT.pts - need * .08 + center + (this.own[t] >= 0 ? .5 : 0) : -1;
          }
          score += (skill - .5) * 2 * (Math.random() - .3);
          if (score > 0 && (!best || score > best.s)) best = { s: score, f, t, pct };
        }
      });
      if (best) this.cmd(pi, best.f, best.t, best.pct, true);
    }
    // eredmény: helyezés hadipont szerint (holtversenyben a tornyok száma, aztán a foglalások)
    result() {
      const towers = this.players.map((_, i) => this.own.filter(o => o === i).length);
      const order = this.players.map((p, i) => i).sort((a, b) => this.hp[b] - this.hp[a] || towers[b] - towers[a] || this.caps[b] - this.caps[a]);
      const keepMax = Math.max(...this.keepHold);
      return { hp: this.hp.slice(), towers, caps: this.caps.slice(), raids: this.raids.slice(), order, keepKing: keepMax > 0 ? this.keepHold.indexOf(keepMax) : -1,
               maxFlips: Math.max(...this.flips), keepFlips: this.flips[this.map.keep] };
    }
    save() { const { map, players, ...st } = this; return st; }
    // a telefonoknak: tömör állás (5/mp)
    snap() {
      return { t: Math.round(this.t), e: this.endAt, st: this.startAt, done: this.done, r: this.rush() ? 1 : 0,
        n: this.own.map((o, i) => [o, Math.floor(this.cnt[i]), this.stun[i] > this.t ? 1 : 0]),
        g: this.groups.map(g => [g.id, g.o, g.f, g.t, g.n, Math.round(g.t0), Math.round(g.t1)]),
        hp: this.hp.slice(), hl: this.helped.map(x => x ? 1 : 0), ev: this.ev.slice(-4), ak: this.ack.slice() };
    }
  }
  // gyors, teljes gépi lejátszás (ha nincs tablet-rajz, pl. motorteszt): minden játékos gépi
  function quickResult(players, seed) {
    const s = new Sim({ players: players.map(p => ({ ...p, bot: p.bot ?? .5 })), startAt: 0, dur: CFG.dur });
    s.step(CFG.dur + 1); return s.result();
  }
  // helyezés → jutalom-sor (kevesebb főnél arányosan választunk a 8 soros táblázatból)
  function rewardFor(rank, n) { const row = n <= 1 ? 0 : Math.round(rank * 7 / (n - 1)); return CFG.reward[clamp(row, 0, 7)]; }

  // ---------- rajz ----------
  // cam: { cx, cy, z, rot } — a világ (cx,cy) pontja kerül a vászon közepére, z nagyítás, rot forgatás (a saját fővár alul)
  function view(cv, cam) {
    const W = cv.width, H = cv.height, c = Math.cos(cam.rot), s = Math.sin(cam.rot);
    return {
      S: (x, y) => { const dx = x - cam.cx, dy = y - cam.cy; return [W / 2 + (dx * c - dy * s) * cam.z, H / 2 + (dx * s + dy * c) * cam.z]; },
      inv: (X, Y) => { const dx = (X - W / 2) / cam.z, dy = (Y - H / 2) / cam.z; return [cam.cx + dx * c + dy * s, cam.cy - dx * s + dy * c]; },
    };
  }
  const TREES = (() => { const r = []; let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 160; i++) r.push([rnd() * 2400 - 1200, rnd() * 2400 - 1200, .6 + rnd() * .6]); return r; })();
  // o: { now, cam, hex[], me (játékos-index vagy -1), sel (csomópont vagy -1), dpr }
  function draw(cv, map, snap, o) {
    const g = cv.getContext('2d'), W = cv.width, H = cv.height, { S } = view(cv, o.cam), z = o.cam.z, k = o.dpr || 1;
    g.setTransform(1, 0, 0, 1, 0, 0);
    // havas táj
    const bg = g.createRadialGradient(W / 2, H / 2, 10, W / 2, H / 2, Math.max(W, H)); bg.addColorStop(0, '#eef4fa'); bg.addColorStop(1, '#c9d8e6');
    g.fillStyle = bg; g.fillRect(0, 0, W, H);
    g.fillStyle = '#5d8a6a';
    for (const [x, y, sz] of TREES) { if (hyp(x, y) > map.R + 40) continue; let near = false; for (const nd of map.nodes) if (hyp(nd.x - x, nd.y - y) < 80) { near = true; break; } if (near) continue;
      const [X, Y] = S(x, y), h = 22 * sz * z; if (X < -30 || Y < -30 || X > W + 30 || Y > H + 30) continue;
      g.beginPath(); g.moveTo(X, Y - h); g.lineTo(X - h * .55, Y + h * .4); g.lineTo(X + h * .55, Y + h * .4); g.closePath(); g.fill(); }
    // utak
    const own = snap ? snap.n.map(a => a[0]) : map.nodes.map(nd => nd.type === 'home' ? nd.slot : -1);
    g.lineCap = 'round';
    // amelyik úton sereg vonul, az a küldő színét kapja (a legutóbb indult sereg színét), a közepén a menetirányba futó szaggatott csík
    const busy = {};
    if (snap) for (const q of snap.g) { const [, ow, f, to, , t0] = q, kk = Math.min(f, to) + ':' + Math.max(f, to); if (!busy[kk] || busy[kk][3] < t0) busy[kk] = [ow, f, to, t0]; }
    for (const [a, b] of map.edges) {
      const [x1, y1] = S(map.nodes[a].x, map.nodes[a].y), [x2, y2] = S(map.nodes[b].x, map.nodes[b].y), bz = busy[Math.min(a, b) + ':' + Math.max(a, b)];
      g.strokeStyle = '#a1887f'; g.lineWidth = Math.max(5, 16 * z); g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      if (bz) {
        const c = o.hex[bz[0]] || '#888', fw = bz[1] === a;
        g.strokeStyle = c; g.lineWidth = Math.max(5, 14 * z); g.stroke();
        g.beginPath(); fw ? (g.moveTo(x1, y1), g.lineTo(x2, y2)) : (g.moveTo(x2, y2), g.lineTo(x1, y1));
        const dl = Math.max(8, 18 * z); g.setLineDash([dl, dl]); g.lineDashOffset = -(o.now / 25) * Math.max(.5, z); g.strokeStyle = '#ffffffaa'; g.lineWidth = Math.max(2, 5 * z); g.stroke(); g.setLineDash([]);
      } else { g.strokeStyle = '#d7ccc8'; g.lineWidth = Math.max(2, 7 * z); g.stroke(); }
    }
    // kijelölés: a szomszédok felé világító nyíl
    if (o.sel >= 0 && snap) {
      const [sx, sy] = S(map.nodes[o.sel].x, map.nodes[o.sel].y);
      for (const t of map.adj[o.sel]) {
        const [tx, ty] = S(map.nodes[t].x, map.nodes[t].y), col = own[t] === o.me ? '#43a047' : own[t] < 0 ? '#f9a825' : '#e53935';
        if (o.aim && o.aim.to >= 0 && o.aim.to !== t) continue;          // húzás közben csak a kiszemelt út látszik
        g.strokeStyle = col; g.globalAlpha = .6; g.lineWidth = Math.max(6, 14 * z);
        g.beginPath(); g.moveTo(sx, sy); g.lineTo(tx, ty); g.stroke(); g.globalAlpha = 1;
      }
    }
    // húzott nyíl: a kijelölt toronyból az ujj felé; ha egy szomszéd fölött van, rápattan
    if (o.aim && o.sel >= 0) {
      const [sx, sy] = S(map.nodes[o.sel].x, map.nodes[o.sel].y);
      let ex = o.aim.X, ey = o.aim.Y, col = '#ffffff';
      if (o.aim.to >= 0) { [ex, ey] = S(map.nodes[o.aim.to].x, map.nodes[o.aim.to].y); col = own[o.aim.to] === o.me ? '#43a047' : own[o.aim.to] < 0 ? '#f9a825' : '#e53935'; }
      const ang = Math.atan2(ey - sy, ex - sx), L = hyp(ex - sx, ey - sy), rr = o.aim.to >= 0 ? Math.max(o.minR || 22, TYPES[map.nodes[o.aim.to].type].r * z) + 6 : 0;
      const hx = ex - Math.cos(ang) * rr, hy = ey - Math.sin(ang) * rr, hs = Math.max(18, 30 * k);
      if (L > 10) {
        g.strokeStyle = '#000a'; g.lineWidth = Math.max(10, 20 * k) + 6; g.beginPath(); g.moveTo(sx, sy); g.lineTo(hx - Math.cos(ang) * hs * .6, hy - Math.sin(ang) * hs * .6); g.stroke();
        g.strokeStyle = col; g.lineWidth = Math.max(10, 20 * k); g.stroke();
        g.fillStyle = col; g.strokeStyle = '#000a'; g.lineWidth = 3; g.beginPath(); g.moveTo(hx, hy);
        g.lineTo(hx - Math.cos(ang - .5) * hs * 1.3, hy - Math.sin(ang - .5) * hs * 1.3); g.lineTo(hx - Math.cos(ang + .5) * hs * 1.3, hy - Math.sin(ang + .5) * hs * 1.3); g.closePath(); g.fill(); g.stroke();
      }
    }
    // vonuló csapatok (a saját időből számolva: simán haladnak)
    const t = o.now;
    if (snap) for (const [id, ow, f, to, n, t0, t1] of snap.g) {
      const u = clamp((t - t0) / Math.max(1, t1 - t0), 0, 1), A = map.nodes[f], B = map.nodes[to];
      const [X, Y] = S(A.x + (B.x - A.x) * u, A.y + (B.y - A.y) * u), r = Math.max(11, Math.min(26, (12 + Math.sqrt(n) * 2.2) * Math.max(.6, z)));
      g.fillStyle = '#0005'; g.beginPath(); g.arc(X + 2, Y + 3, r, 0, TAU); g.fill();
      g.fillStyle = o.hex[ow] || '#888'; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill(); g.lineWidth = 3; g.strokeStyle = '#fff'; g.stroke();
      txt(g, String(n), X, Y + 1, Math.max(12, r * 1.05), '#fff');
    }
    // tornyok
    map.nodes.forEach((nd, i) => {
      const T = TYPES[nd.type], [X, Y] = S(nd.x, nd.y), r = Math.max(o.minR || 22, T.r * z), ow = own[i], cnt = snap ? snap.n[i][1] : (nd.type === 'home' ? '' : T.garrison), stun = snap && snap.n[i][2];
      if (X < -r * 2 || Y < -r * 2 || X > W + r * 2 || Y > H + r * 2) return;
      g.fillStyle = '#0004'; g.beginPath(); g.arc(X + 3, Y + 5, r, 0, TAU); g.fill();
      g.fillStyle = ow >= 0 ? o.hex[ow] : '#9e9e9e'; g.beginPath(); g.arc(X, Y, r, 0, TAU); g.fill();
      g.lineWidth = Math.max(3, r * .12); g.strokeStyle = nd.type === 'keep' ? '#ffd54f' : ow === o.me && o.me >= 0 ? '#fff' : '#263238'; g.stroke();
      if (i === o.sel) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(X, Y, r + 8 + 3 * Math.sin(o.now / 120), 0, TAU); g.stroke(); }
      g.font = `${Math.round(r * .95)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(stun ? '💨' : T.icon, X, Y - r * .12);
      txt(g, String(cnt), X, Y + r * .95, Math.max(15, r * .62), '#fff');
      if (nd.type === 'home' && o.me === nd.slot && i !== o.sel) txt(g, 'TE', X, Y - r * 1.25, Math.max(13, r * .45), '#fff');
      if (i === o.sel && o.selLabel) {   // kijelölt torony: fölötte, hányan indulnának
        const fs = Math.max(16, r * .5), w = g.measureText ? 0 : 0; g.font = `900 ${Math.round(fs)}px system-ui`; const tw = g.measureText(o.selLabel).width + fs;
        g.fillStyle = '#000d'; g.beginPath(); g.roundRect ? g.roundRect(X - tw / 2, Y - r - fs * 2.2, tw, fs * 1.5, fs * .5) : g.rect(X - tw / 2, Y - r - fs * 2.2, tw, fs * 1.5); g.fill();
        txt(g, o.selLabel, X, Y - r - fs * 1.45, fs, '#ffd54f');
      }
    });
  }
  function txt(g, s, x, y, size, col) {
    g.font = `900 ${Math.round(size)}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.lineWidth = Math.max(3, size * .28); g.strokeStyle = '#000c'; g.strokeText(s, x, y); g.fillStyle = col; g.fillText(s, x, y);
  }
  // érintés: melyik toronyra (képernyő-koordináta)
  function hit(cv, map, cam, X, Y, minR = 30) {
    const { S } = view(cv, cam); let best = -1, bd = Infinity;
    map.nodes.forEach((nd, i) => { const [x, y] = S(nd.x, nd.y), d = hyp(x - X, y - Y), r = Math.max(minR, TYPES[nd.type].r * cam.z) + 10; if (d < r && d < bd) { bd = d; best = i; } });
    return best;
  }

  root.KoronaVegvar = { TYPES, CFG, genMap, Sim, quickResult, rewardFor, draw, hit, view };
})(typeof window !== 'undefined' ? window : globalThis);
