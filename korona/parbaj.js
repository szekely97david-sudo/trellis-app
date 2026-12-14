/* A KORONA ÁRA — párbaj-minijátékok: két játékos egymás ellen, mindenki a saját telefonján, egy gombbal.
   A tablet a bíró: KoronaParbaj.Sim futtatja a fizikát és a pontozást (botoknak is ő nyom).
   A telefonok a gombnyomást időbélyeggel küldik; a tablet kb. 8-szor másodpercenként közzéteszi az állást (snap),
   a telefon ebből rajzol (KoronaParbaj.draw), két állás között simítva. Ami az időből kiszámolható
   (erőmérő, gurulás, akadályok), azt a telefon maga számolja, így folyamatos marad.
   Oldalak: 0 = a pár első tagja, 1 = a második. A rajzon mindig a néző van alul / balra. */
(function (root) {
  'use strict';
  const mk = root.KoronaEngine.makeRng;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const WIN = 3;   // ennyi pontig megy (vagy az idő végéig)
  const DUR = { hoki: 50000, kupa: 40000, auto: 45000, golf: 45000 };
  const SIZE = { hoki: [500, 760], auto: [500, 760], kupa: [1000, 620], golf: [1000, 560] };

  // ---------- közös: háromszögjel (erőmérő, oda-vissza mozgás) ----------
  const tri = (t, per) => { const x = ((t % per) + per) % per / per; return x < .5 ? x * 2 : 2 - x * 2; };

  // ================= LÉGHOKI (álló pálya 500×760; 0. oldal lent, 1. fent) =================
  const HK = { L: 20, R: 480, T: 20, B: 740, gL: 165, gR: 335, pr: 17, mr: 30, base: [660, 100], lunge: 170 };
  const hkMalletX = (side, t, t0) => 250 + 185 * Math.sin((t - t0) / 1250 + (side ? Math.PI * .7 : 0));
  const hkLunge = (t, at) => { if (at == null) return 0; const d = t - at; return d < 0 ? 0 : d < 170 ? HK.lunge * d / 170 : d < 520 ? HK.lunge * (1 - (d - 170) / 350) : 0; };
  function hkMallet(side, t, t0, lungeAt) { const l = hkLunge(t, lungeAt); return { x: hkMalletX(side, t, t0), y: HK.base[side] + (side ? l : -l) }; }

  // ================= AUTÓVERSENY (500×760; két út, mindegyiken két sáv) =================
  const AU = { carY: 640, laneX: [62, 184], speed: t => Math.min(640, 300 + t * 7) };   // t: mp
  function auObstacles(seed) { const r = mk(seed + 5), o = []; let d = 700; for (let i = 0; i < 400; i++) { o.push({ id: i, d, lane: r.int(0, 1) }); d += 230 + r() * 200; } return o; }

  // ================= FLIPPERES KUPADOBÁS (1000×620; 0. oldal bal, 1. jobb) =================
  const KU = { cupX: [300, 400, 500, 600, 700], cupY: 520, cupHalf: 33, pivot: [70, 300], tip: [235, 395], roll: 950, fall: 650, fly: 1100, wait: 700 };
  const kuLand = s => 290 + 440 * s;   // a 0. oldal szemszögéből (a jobb oldal tükrözve)
  // a labda életciklusa egy oldalon: esik -> gurul a flipperen -> (lövés) repül / leesik -> vár
  function kuBallAt(b, t) {
    if (!b) return null;
    const d = t - b.t0;
    if (b.st === 'drop') { if (d < KU.fall) { const k = d / KU.fall; return { x: 150, y: 40 + (KU.pivot[1] - 50) * k * k, st: 'drop' }; } return kuBallAt({ st: 'roll', t0: b.t0 + KU.fall }, t); }
    if (b.st === 'roll') { const s = clamp(d / KU.roll, 0, 1.2); if (s <= 1) return { x: KU.pivot[0] + 40 + (KU.tip[0] - KU.pivot[0] - 40) * s, y: KU.pivot[1] + 12 + (KU.tip[1] - KU.pivot[1]) * s - 14, s, st: 'roll' };
      const k = (d - KU.roll) / 400; return { x: KU.tip[0] + 30 * k, y: KU.tip[1] + 200 * k * k, st: 'lost' }; }
    if (b.st === 'fly') { const k = clamp(d / KU.fly, 0, 1), x = b.x0 + (b.x1 - b.x0) * k, y = b.y0 + (KU.cupY - b.y0) * k - 420 * k * (1 - k); return { x, y, st: 'fly', k }; }
    return null;
  }

  // ================= GOLF (1000×560; 0. oldal bal szikla, 1. jobb) =================
  const GO = { ballX: 95, ballY: 322, hole: 500, holeHalf: 38, islL: 410, islR: 590, per: 1700, fly: 1200 };
  const goNeed = (seed, hole) => { const r = mk(seed + 31 + hole * 101); return .45 + r() * .3; };   // ennyi erő kell az adott lyukhoz (a szél miatt változik)
  const goLand = (p, need) => GO.hole + (p - need) * 500;   // a lövés helye (0. oldal szemszögéből)

  // ============================== BÍRÓ (tablet) ==============================
  class Sim {
    /* opt: { game, seed, startAt, sides:[{id, bot:skill|null}, ...] } */
    constructor(opt) {
      Object.assign(this, opt); this.r = mk(opt.seed + 77); this.t = opt.startAt; this.score = [0, 0]; this.pc = [0, 0]; this.done = false; this.endAt = opt.startAt + DUR[opt.game];
      this.botNext = [0, 0]; this.ev = []; this.botAim = [null, null];
      const g = this.game;
      if (g === 'hoki') { this.p = { x: 250, y: 380, vx: 0, vy: 0 }; this.lungeAt = [null, null]; this.slow = 0; this.serve(0); }
      if (g === 'auto') { this.d = 0; this.lane = [0, 1]; this.obs = auObstacles(this.seed); this.gone = []; this.crash = [null, null]; this.pauseUntil = 0; this.lastSw = [0, 0]; }
      if (g === 'kupa') { this.cups = [-1, -1, -1, -1, -1]; this.ball = [{ st: 'drop', t0: this.startAt }, { st: 'drop', t0: this.startAt + 300 }]; this.flip = [null, null]; this.botAim = [null, null]; }
      if (g === 'golf') { this.hole = [0, 0]; this.shot = [null, null]; this.ready = [this.startAt, this.startAt]; }
    }
    serve(dir) { const a = (this.r() - .5) * 1.2; this.p = { x: 250, y: 380, vx: Math.sin(a) * 120, vy: (dir ? -1 : 1) * 160 }; }
    // gombnyomás: t = a telefon (szinkronizált) ideje; legfeljebb 0,8 mp-et fogadunk el visszamenőleg
    press(side, t) {
      if (this.done) return; const now = this.t; t = clamp(t || now, now - 800, now);
      if (t < this.startAt) return;
      this.pc[side]++;
      const g = this.game;
      if (g === 'hoki') { const la = this.lungeAt[side]; if (la == null || now - la > 560) this.lungeAt[side] = now; }
      if (g === 'auto') { if (now >= this.pauseUntil && now - this.lastSw[side] > 120) { this.lane[side] = 1 - this.lane[side]; this.lastSw[side] = now; } }
      if (g === 'kupa') {
        const b = this.ball[side], pos = kuBallAt(b, t);
        this.flip[side] = now;
        if (pos && pos.st === 'roll') {
          const land = kuLand(pos.s), x1 = side ? 1000 - land : land, x0 = side ? 1000 - pos.x : pos.x;
          this.ball[side] = { st: 'fly', t0: now, x0, y0: pos.y, x1, s: pos.s };
        }
      }
      if (g === 'golf') {
        if (now < this.ready[side] || this.shot[side]?.flying) return;
        const p = tri(t - this.startAt, GO.per), need = goNeed(this.seed, this.hole[side]), land = goLand(p, need);
        const inHole = Math.abs(land - GO.hole) <= GO.holeHalf, onIsl = land >= GO.islL && land <= GO.islR;
        this.shot[side] = { t0: now, p, land, res: inHole ? 'hole' : onIsl ? 'isl' : 'water', flying: true };
      }
    }
    bots(t) {
      for (let side = 0; side < 2; side++) {
        const sk = this.sides[side].bot; if (sk == null || t < this.botNext[side]) continue;
        const g = this.game, r = this.r;
        if (g === 'hoki') {
          const m = hkMallet(side, t, this.startAt, null), p = this.p, toward = side ? p.vy < 40 : p.vy > -40;
          const dy = side ? p.y - m.y : m.y - p.y;
          if (dy > 30 && dy < 175 && Math.abs(p.x - m.x) < 40 + sk * 25 && toward && r() < .25 + sk * .5) { this.press(side, t); this.botNext[side] = t + 560; }
          else this.botNext[side] = t + 50;
        }
        if (g === 'auto') {
          const reach = 170 + sk * 220, next = this.obs.find(o => o.d > this.d && !this.gone.includes(o.id) && o.lane === this.lane[side]);
          if (next && next.d - this.d < reach) { if (r() < .82 + sk * .17) this.press(side, t); else this.botNext[side] = t + 900; }
          this.botNext[side] = Math.max(this.botNext[side], t + 60);
        }
        if (g === 'kupa') {
          const b = kuBallAt(this.ball[side], t);
          if (b && b.st === 'roll') {
            if (this.botAim[side] == null) { const want = [0, 1, 2, 3, 4].filter(i => this.cups[i] !== side); const c = r.pick(want.length ? want : [2]); const cx = side ? 1000 - KU.cupX[c] : KU.cupX[c]; this.botAim[side] = clamp((cx - 290) / 440 + (r() - .5) * (.22 - sk * .18), 0, 1); }
            if (b.s >= this.botAim[side]) { this.press(side, t); this.botAim[side] = null; }
          }
          this.botNext[side] = t + 30;
        }
        if (g === 'golf') {
          if (t >= this.ready[side] && !this.shot[side]?.flying) {
            const need = goNeed(this.seed, this.hole[side]), aim = this.botAim[side] ?? (this.botAim[side] = need + (r() - .5) * (.16 - sk * .13));
            if (Math.abs(tri(t - this.startAt, GO.per) - aim) < .02) { this.press(side, t); this.botAim[side] = null; }
          }
          this.botNext[side] = t + 20;
        }
      }
    }
    step(now) {
      if (this.done) return;
      while (this.t < now) {
        const dt = Math.min(16, now - this.t); this.t += dt; const t = this.t;
        if (t < this.startAt) continue;
        this.bots(t); this['step_' + this.game](t, dt / 1000);
        if (this.score[0] >= WIN || this.score[1] >= WIN || t >= this.endAt) { this.done = true; this.endT = t; break; }
      }
    }
    step_hoki(t, dt) {
      const p = this.p;
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .998; p.vy *= .998;
      const sp = Math.hypot(p.vx, p.vy);
      if (sp < 60) { this.slow += dt; if (this.slow > 1.2) { p.vy += (p.y < 380 ? 1 : -1) * 90; this.slow = 0; } } else this.slow = 0;
      if (p.x < HK.L + HK.pr) { p.x = HK.L + HK.pr; p.vx = Math.abs(p.vx); } if (p.x > HK.R - HK.pr) { p.x = HK.R - HK.pr; p.vx = -Math.abs(p.vx); }
      const inGoal = p.x > HK.gL && p.x < HK.gR;
      if (p.y < HK.T + HK.pr && !inGoal) { p.y = HK.T + HK.pr; p.vy = Math.abs(p.vy); }
      if (p.y > HK.B - HK.pr && !inGoal) { p.y = HK.B - HK.pr; p.vy = -Math.abs(p.vy); }
      if (p.y < HK.T - 10) { this.score[0]++; this.ev.push({ t, k: 'goal', side: 0 }); this.serve(1); }
      if (p.y > HK.B + 10) { this.score[1]++; this.ev.push({ t, k: 'goal', side: 1 }); this.serve(0); }
      for (let side = 0; side < 2; side++) {
        const m = hkMallet(side, t, this.startAt, this.lungeAt[side]), m0 = hkMallet(side, t - 16, this.startAt, this.lungeAt[side]);
        const dx = p.x - m.x, dy = p.y - m.y, dist = Math.hypot(dx, dy), min = HK.pr + HK.mr;
        if (dist < min && dist > 0) {
          const nx = dx / dist, ny = dy / dist; p.x = m.x + nx * min; p.y = m.y + ny * min;
          const mvx = (m.x - m0.x) / .016, mvy = (m.y - m0.y) / .016;
          const rel = (p.vx - mvx) * nx + (p.vy - mvy) * ny;
          if (rel < 0) { p.vx -= 1.9 * rel * nx; p.vy -= 1.9 * rel * ny; }
          p.vx += mvx * .25; p.vy += mvy * .25 + (side ? 90 : -90);
          const s2 = Math.hypot(p.vx, p.vy); if (s2 > 950) { p.vx *= 950 / s2; p.vy *= 950 / s2; }
        }
      }
    }
    step_auto(t, dt) {
      if (t < this.pauseUntil) return;
      this.d += AU.speed((t - this.startAt) / 1000) * dt;
      const hit = [0, 1].map(side => this.obs.find(o => !this.gone.includes(o.id) && o.lane === this.lane[side] && Math.abs(o.d - this.d) < 34));
      if (hit[0] || hit[1]) {
        if (hit[0] && !hit[1]) this.score[1]++; if (hit[1] && !hit[0]) this.score[0]++;
        [0, 1].forEach(s => { if (hit[s]) { this.crash[s] = t; this.gone.push(hit[s].id); } });
        this.pauseUntil = t + 1300; this.ev.push({ t, k: 'crash' });
      }
    }
    step_kupa(t, dt) {
      for (let side = 0; side < 2; side++) {
        const b = this.ball[side], pos = kuBallAt(b, t);
        if (b.st === 'fly' && pos.k >= 1) {
          const lx = side ? 1000 - b.x1 : b.x1; let cup = -1;
          KU.cupX.forEach((cx, i) => { if (Math.abs(b.x1 - cx) <= KU.cupHalf) cup = i; });
          if (cup >= 0) { this.cups[cup] = side; this.ev.push({ t, k: 'cup', side, cup }); }
          this.ball[side] = { st: 'wait', t0: t };
          this.score = [0, 1].map(s => this.cups.filter(c => c === s).length);
          if (this.cups.every(c => c === side)) this.score[side] = WIN + 2;   // mind az öt kupa: azonnali győzelem
          void lx;
        } else if ((b.st === 'drop' || b.st === 'roll') && pos && pos.st === 'lost' && pos.y > 640) this.ball[side] = { st: 'wait', t0: t };
        else if (b.st === 'wait' && t - b.t0 > KU.wait) this.ball[side] = { st: 'drop', t0: t };
      }
      this.score = this.cups.every(c => c === 0) ? [WIN + 2, 0] : this.cups.every(c => c === 1) ? [0, WIN + 2] : [0, 1].map(s => this.cups.filter(c => c === s).length);
    }
    step_golf(t) {
      for (let side = 0; side < 2; side++) {
        const sh = this.shot[side];
        if (sh && sh.flying && t - sh.t0 >= GO.fly) { sh.flying = false; if (sh.res === 'hole') { this.score[side]++; this.hole[side]++; } this.ready[side] = t + 600; this.ev.push({ t, k: sh.res, side }); }
      }
    }
    // a közzétett állás (kicsi, hogy gyakran küldhető legyen)
    snap() {
      const g = this.game, s = { t: Math.round(this.t), st: this.startAt, end: this.endAt, sc: this.score, pc: this.pc, done: this.done };
      if (g === 'hoki') Object.assign(s, { p: [Math.round(this.p.x), Math.round(this.p.y), Math.round(this.p.vx), Math.round(this.p.vy)], la: this.lungeAt });
      if (g === 'auto') Object.assign(s, { d: Math.round(this.d), ln: this.lane, gone: this.gone.slice(-12), cr: this.crash, pu: this.pauseUntil });
      if (g === 'kupa') Object.assign(s, { cups: this.cups, b: this.ball, fl: this.flip });
      if (g === 'golf') Object.assign(s, { h: this.hole, sh: this.shot, rd: this.ready });
      return s;
    }
  }

  // ============================== RAJZ (telefon és tablet) ==============================
  /* draw(cv, game, s, o): s = a legutóbbi állás (snap), o = { now, me (0|1|null néző), seed, names[2], hex[2], prev (előző snap), pending (még be nem ért saját nyomások), myPressAt } */
  function draw(cv, game, s, o) {
    const [W, H] = SIZE[game], g = cv.getContext('2d'), sc = cv.width / W;
    g.setTransform(sc, 0, 0, sc, 0, 0); g.clearRect(0, 0, W, H);
    if (!s) { g.fillStyle = '#0b1020'; g.fillRect(0, 0, W, H); return; }
    const me = o.me ?? 0, t = Math.min(o.now, s.end), flip = me === 1;
    ({ hoki: drawHoki, auto: drawAuto, kupa: drawKupa, golf: drawGolf })[game](g, s, o, t, flip, W, H);
    if (o.now < s.st) { g.fillStyle = '#000a'; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.font = `900 ${W / 6}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(Math.ceil((s.st - o.now) / 1000), W / 2, H / 2); }
  }
  const circ = (g, x, y, r, fill, stroke, lw = 4) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };

  function drawHoki(g, s, o, t, flip, W, H) {
    const Y = y => flip ? H - y : y;
    g.fillStyle = '#dbeefc'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#9cc3e4'; g.lineWidth = 6; g.strokeRect(HK.L, HK.T, HK.R - HK.L, HK.B - HK.T);
    g.strokeStyle = '#4caf50'; g.lineWidth = 4; g.beginPath(); g.moveTo(HK.L, 380); g.lineTo(HK.R, 380); g.stroke(); g.beginPath(); g.arc(250, 380, 55, 0, 7); g.stroke();
    // kapuk (a 0. oldalé lent), a saját színükkel
    [0, 1].forEach(side => { const y = Y(side ? HK.T : HK.B); g.fillStyle = o.hex[side]; g.fillRect(HK.gL, y - 7, HK.gR - HK.gL, 14);
      g.strokeStyle = o.hex[side] + '88'; g.lineWidth = 4; g.beginPath(); g.arc(250, y, 120, side ^ flip ? 0 : Math.PI, side ^ flip ? Math.PI : 0); g.stroke(); });
    // korong: a két utolsó állás között simítva
    let px = s.p[0], py = s.p[1];
    if (o.prev && o.prev.p && s.t > o.prev.t) { const k = clamp((t - 110 - o.prev.t) / (s.t - o.prev.t), 0, 1.4); px = o.prev.p[0] + (s.p[0] - o.prev.p[0]) * k; py = o.prev.p[1] + (s.p[1] - o.prev.p[1]) * k; }
    circ(g, px, Y(py), HK.pr, '#111', '#444', 3);
    [0, 1].forEach(side => {
      let la = s.la?.[side]; if (side === o.me && o.myPressAt && (la == null || o.myPressAt - la > 400)) la = o.myPressAt;   // saját ütés azonnal látszik
      const m = hkMallet(side, t, s.st, la); circ(g, m.x, Y(m.y), HK.mr, o.hex[side], '#0006', 5); circ(g, m.x, Y(m.y), 11, '#fff6');
    });
  }

  function drawAuto(g, s, o, t, flip, W, H) {
    const obs = (drawAuto.c && drawAuto.c.seed === o.seed) ? drawAuto.c.o : (drawAuto.c = { seed: o.seed, o: auObstacles(o.seed) }).o;
    // a megtett út: a legutóbbi állásból az idővel előre számolva
    const paused = t < s.pu, d = paused ? s.d : s.d + AU.speed((t - s.st) / 1000) * Math.max(0, (t - Math.max(s.t, s.pu || 0)) / 1000);
    g.fillStyle = '#6f6a5e'; g.fillRect(0, 0, W, H);
    const roads = flip ? [1, 0] : [0, 1];
    roads.forEach((side, k) => {
      const ox = k * 255;
      g.fillStyle = '#5a5649'; g.fillRect(ox, 0, 245, H); g.fillStyle = '#8b7d4e'; g.fillRect(ox, 0, 10, H); g.fillRect(ox + 235, 0, 10, H);
      g.fillStyle = '#d8c26a'; for (let y = -40; y < H; y += 60) g.fillRect(ox + 120, ((y + d * .8) % 600 + 600) % 600 - 40, 5, 30);
      g.font = '54px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (const ob of obs) { const ahead = ob.d - d; if (ahead < -60 || ahead > 700) continue; if ((s.gone || []).includes(ob.id)) continue; g.fillText('📦', ox + AU.laneX[ob.lane], AU.carY - ahead); }
      let lane = s.ln[side]; if (side === o.me && o.pending % 2) lane = 1 - lane;
      const crashed = s.cr?.[side] != null && t - s.cr[side] < 1300;
      g.save(); g.translate(ox + AU.laneX[lane], AU.carY); g.fillStyle = o.hex[side]; g.fillRect(-24, -36, 48, 72); g.fillStyle = '#222'; g.fillRect(-28, -30, 8, 20); g.fillRect(20, -30, 8, 20); g.fillRect(-28, 12, 8, 20); g.fillRect(20, 12, 8, 20);
      g.fillStyle = '#fff8'; g.fillRect(-16, -26, 32, 16); g.restore();
      if (crashed) { g.font = '70px serif'; g.fillText('💥', ox + AU.laneX[lane], AU.carY - 30); }
      g.fillStyle = '#0008'; g.fillRect(ox + 10, 10, 225, 40); g.fillStyle = o.hex[side]; g.font = '800 24px system-ui'; g.fillText(side === o.me ? 'TE' : o.names[side], ox + 122, 31);
    });
    g.fillStyle = '#2a2a2a'; g.fillRect(245, 0, 10, H);
  }

  function drawKupa(g, s, o, t, flip, W, H) {
    const X = x => flip ? W - x : x;
    g.fillStyle = o.hex[flip ? 1 : 0] + '55'; g.fillRect(0, 0, W / 2, H); g.fillStyle = o.hex[flip ? 0 : 1] + '55'; g.fillRect(W / 2, 0, W / 2, H);
    g.fillStyle = '#0b1020'; g.globalAlpha = .55; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    // kupák
    KU.cupX.forEach((cx, i) => { const x = X(cx), own = s.cups[i]; g.fillStyle = own < 0 ? '#f4f4f4' : o.hex[own]; g.beginPath(); g.moveTo(x - 34, KU.cupY); g.lineTo(x + 34, KU.cupY); g.lineTo(x + 26, KU.cupY + 80); g.lineTo(x - 26, KU.cupY + 80); g.closePath(); g.fill(); g.strokeStyle = '#0006'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#fff5'; g.fillRect(x - 32, KU.cupY, 64, 8); });
    // flipperek és labdák
    [0, 1].forEach(side => {
      const fl = s.fl?.[side] != null && t - s.fl[side] < 220 || (side === o.me && o.myPressAt && o.now - o.myPressAt < 220);
      const px = side ? 1000 - KU.pivot[0] : KU.pivot[0], tx = side ? 1000 - KU.tip[0] : KU.tip[0], ty = fl ? KU.tip[1] - 150 : KU.tip[1];
      g.lineCap = 'round'; g.strokeStyle = '#222'; g.lineWidth = 34; g.beginPath(); g.moveTo(X(px), KU.pivot[1]); g.lineTo(X(tx), ty); g.stroke();
      g.strokeStyle = o.hex[side]; g.lineWidth = 24; g.stroke(); circ(g, X(px), KU.pivot[1], 9, '#ddd');
      const b = kuBallAt(s.b?.[side], t); if (!b) return;
      const bx = side && b.st !== 'fly' ? 1000 - b.x : b.x;
      circ(g, X(bx), b.y, 15, o.hex[side], '#fff', 3);
    });
    g.fillStyle = '#fff'; g.font = '800 30px system-ui'; g.textAlign = 'center'; g.fillText('Lőj, amikor a labda a flipper megfelelő pontján gurul!', W / 2, 40);
  }

  function drawGolf(g, s, o, t, flip, W, H) {
    const X = x => flip ? W - x : x;
    g.fillStyle = '#1f7fc4'; g.fillRect(0, 0, W, H); g.fillStyle = '#43d6e8'; g.fillRect(0, 340, W, H - 340);
    g.fillStyle = '#fff'; [[200, 90], [520, 60], [780, 110]].forEach(([x, y]) => { g.fillRect(x, y, 90, 18); g.fillRect(x + 20, y - 14, 50, 16); });
    // sziget a lyukkal
    g.fillStyle = '#7a4f2a'; g.fillRect(GO.islL, 290, GO.islR - GO.islL, 120); g.fillStyle = '#3fae3f'; g.beginPath(); g.moveTo(GO.islL, 290); g.lineTo(GO.hole - 40, 270); g.lineTo(GO.hole + 40, 270); g.lineTo(GO.islR, 290); g.fill();
    g.fillStyle = '#111'; g.fillRect(GO.hole - 12, 268, 24, 6); g.fillStyle = '#ddd'; g.fillRect(GO.hole - 2, 170, 4, 100); g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(GO.hole + 2, 172); g.lineTo(GO.hole + 52, 186); g.lineTo(GO.hole + 2, 200); g.fill();
    // két szikla, rajta a játékosok
    [0, 1].forEach(side => {
      const sx = side ? 1000 - 110 : 0; g.fillStyle = '#7a4f2a'; g.fillRect(X(sx) - (flip ? 110 : 0), 330, 110, 230); g.fillStyle = '#3fae3f'; g.fillRect(X(sx) - (flip ? 110 : 0), 322, 110, 12);
      const bx = side ? 1000 - GO.ballX : GO.ballX;
      g.fillStyle = o.hex[side]; g.fillRect(X(bx) + (side ^ flip ? 14 : -34), 240, 20, 80);
      // erőmérő: az időből számolva, folyamatos
      const sh = s.sh?.[side], ready = !sh?.flying && t >= (s.rd?.[side] || 0);
      const need = goNeed(o.seed, s.h[side]), by = 30;
      const barX = (side ^ flip) ? W - 260 : 30;
      g.fillStyle = '#222'; g.fillRect(barX - 4, by - 4, 238, 36);
      const grd = g.createLinearGradient(barX, 0, barX + 230, 0); grd.addColorStop(0, '#fff'); grd.addColorStop(.3, '#ffeb3b'); grd.addColorStop(.5, '#4caf50'); grd.addColorStop(.75, '#ff9800'); grd.addColorStop(1, '#e53935'); g.fillStyle = grd; g.fillRect(barX, by, 230, 28);
      g.fillStyle = '#0f0'; g.fillRect(barX + need * 230 - 4, by - 8, 8, 44);   // ide kell lőni
      const pw = ready ? tri(t - s.st, GO.per) : sh?.p ?? 0;
      g.fillStyle = '#000'; g.beginPath(); const mx = barX + pw * 230; g.moveTo(mx, by + 30); g.lineTo(mx - 10, by + 46); g.lineTo(mx + 10, by + 46); g.fill();
      g.font = '800 22px system-ui'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText(side === o.me ? 'TE' : o.names[side], barX + 115, by + 72);
      // labda: repül / áll
      let lx = bx, ly = GO.ballY;
      if (sh && sh.flying) { const k = clamp((t - sh.t0) / GO.fly, 0, 1), land = side ? 1000 - sh.land : sh.land; lx = bx + (land - bx) * k; ly = GO.ballY + (sh.res === 'water' ? 60 : sh.res === 'hole' ? -52 : -40) * k - 260 * k * (1 - k); }
      circ(g, X(lx), ly, 9, '#fff', o.hex[side], 3);
      if (sh && !sh.flying && t - sh.t0 < GO.fly + 900) { g.font = '900 34px system-ui'; g.fillStyle = sh.res === 'hole' ? '#ffeb3b' : '#fff'; g.fillText(sh.res === 'hole' ? 'LYUK! ⛳' : sh.res === 'water' ? 'Csobb… 💦' : 'A szigeten…', X(side ? 1000 - 250 : 250), 250); }
    });
  }

  root.KoronaParbaj = { Sim, draw, SIZE, DUR, WIN };
})(typeof window !== 'undefined' ? window : globalThis);
