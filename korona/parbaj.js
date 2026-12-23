/* A KORONA ÁRA — párbaj-minijátékok: két játékos egymás ellen, mindenki a saját telefonján, egy gombbal.
   A működés a PARBAJ_MUKODES.md szerint (a 12 MiniBattles elve, saját kóddal és rajzzal):
     foci  — nyomva tartva fut előre, elengedve megáll és forog;
     hoki  — az ütő magától jár, a gomb megfordítja;
     kupa  — nyomva tartva fent a flipper; a labda annak a színét kapja, aki utoljára ütötte; a kupák elfoglalhatók;
     golf  — nyomás: rögzíti a lengő célzást; nyomva tartva jár az erőmérő; elengedés: ütés.
   Mindegyik 5 pontig megy, legfeljebb 90 mp-ig (akkor a vezető nyer).
   A tablet a bíró: KoronaParbaj.Sim futtatja a fizikát (botoknak is ő nyom); a telefonok a gomb lenyomását ÉS
   felengedését küldik időbélyeggel; a tablet kb. 8-szor mp-enként közzéteszi az állást, a telefon ebből rajzol,
   két állás között simítva. Oldalak: 0 = a pár első tagja, 1 = a második. A rajzon mindig a néző van alul / balra. */
(function (root) {
  'use strict';
  const mk = root.KoronaEngine.makeRng;
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const WIN = 5;
  const DUR = { foci: 90000, hoki: 90000, kupa: 90000, golf: 90000 };
  const SIZE = { foci: [600, 1000], hoki: [600, 1000], kupa: [1280, 720], golf: [1280, 720] };
  const STEP = 1000 / 60;
  const TAU = Math.PI * 2;
  const wrapA = a => { a %= TAU; if (a > Math.PI) a -= TAU; if (a < -Math.PI) a += TAU; return a; };
  const tri = (t, per) => { const x = ((t % per) + per) % per / per; return x < .5 ? x * 2 : 2 - x * 2; };
  const hyp = Math.hypot;

  // kör és szakasz (kapszula): a legközelebbi pont és a távolság
  function segHit(px, py, ax, ay, bx, by) {
    const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
    const u = clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1), qx = ax + dx * u, qy = ay + dy * u;
    return { qx, qy, u, d: hyp(px - qx, py - qy) };
  }
  // pattanás egy felületről (n irányú normális), a felület saját sebességével (vx0, vy0); fr: súrlódás
  function bounce(b, nx, ny, e, vx0 = 0, vy0 = 0, fr = 0) {
    let rx = b.vx - vx0, ry = b.vy - vy0; const vn = rx * nx + ry * ny;
    if (vn >= 0) return false;
    rx -= (1 + e) * vn * nx; ry -= (1 + e) * vn * ny;
    if (fr) { const tx = -ny, ty = nx, vt = rx * tx + ry * ty; rx -= fr * vt * tx; ry -= fr * vt * ty; }
    b.vx = rx + vx0; b.vy = ry + vy0; return true;
  }

  // ================= FOCI (felülnézet, 600×1000; a 0. oldal lent védi a kapuját, felfelé támad) =================
  const FO = { L: 20, R: 580, T: 20, B: 980, gL: 205, gR: 395, pr: 26, br: 15, rot: 4.2, acc: 1150, vmax: 440, kick: 95, bmax: 950, damp: .38 };
  // ================= LÉGHOKI (600×1000; az ütők vízszintesen járnak a saját kapujuk előtt) =================
  const HO = { L: 20, R: 580, T: 20, B: 980, gL: 185, gR: 415, py: [880, 120], mr: 38, pr: 20, spd: 560, minX: 190, minY: 340, vmax: 980 };
  const hoW = HO.R - HO.L - 2 * HO.mr;
  const hoX = u => HO.L + HO.mr + tri(u, 2 * hoW) * hoW;                // „kihajtogatott” helyzetből a valódi (a fal visszafordít)
  // ================= FLIPPERES KUPA (oldalnézet, 1280×720) =================
  const KU = { g: 1000, br: 15, cups: [384, 512, 640, 768, 896], cupTop: 498, cupBot: 590, cupHalf: 32, rimR: 6, floor: 690,
    pivot: [[86, 392], [1194, 392]], len: 165, fr: 11, rest: .55, up: -.5, wUp: 3.6, aim: [.25, .3, .34, .41, .53], wDown: 5, spawnX: [118, 1162], spawnY: 335, wallL: 16, wallR: 1264,
    ints: [3000, 2500, 2000, 1500, 600], maxBalls: 14 };
  // forgó négyzet fent középen (az eredeti működési elve: lassan, kb. 24 mp/fordulat, oda-vissza jár; a ferde oldaláról
  // a magasra ütött labda lepattan, így a közelebbi kupákba is be lehet találni). A szöge csak az időtől függ (visszatekerésnél is ugyanaz).
  const SPIN = { x: 640, y: 26, h: 120, rate: Math.PI / 12 };   // h: fél oldalhossz; rate: 15°/mp
  const kuSpin = (t, st) => tri(Math.max(0, t - st) / 1000 * SPIN.rate, 4 * Math.PI) * 2 * Math.PI;
  const kuTip = (side, th) => { const [px, py] = KU.pivot[side], c = Math.cos(th) * KU.len, s = Math.sin(th) * KU.len; return [side ? px - c : px + c, py + s]; };
  // ================= GOLF (oldalnézet, 1280×720) =================
  const GO = { g: 900, br: 9, tee: [[92, 343], [1188, 343]], cliffY: 352, cliffW: 180, water: 600, angMax: 75, angPer: 1667, powMin: 16, powMax: 184, powPer: 1400, vk: 5.3, rest: 45 };
  const goAng = (t, t0) => tri(t - t0, GO.angPer) * GO.angMax;                    // fokban, 0…75 között leng
  const goPow = (t, t0) => GO.powMin + tri(t - t0, GO.powPer) * (GO.powMax - GO.powMin);
  // felszínek: e = pattanás, fi = súrlódás becsapódáskor, roll = gördülési fékezés (px/s²)
  const GO_SURF = [
    { n: '🌱 Fű', e: .38, fi: .12, roll: 130, top: '#43a047', soil: '#8d6e63' },
    { n: '🏖️ Homok — hamar megáll', e: .2, fi: .3, roll: 340, top: '#e8c77e', soil: '#b0896a' },
    { n: '❄️ Hó — messzire gurul', e: .3, fi: .05, roll: 45, top: '#f4f8ff', soil: '#90a4ae' }];
  // a lyuk helye, a sziget szélessége, magassága, domborzata és felszíne a lyuk sorszámából (a telefon is ugyanígy számolja)
  function goHole(seed, n) {
    const r = mk(seed + 991 + n * 37); r.int(0, 2); const surf = 0;   // 2026-12-19: csak zöld fű (a homok / hó zavaró volt); a sorsolás megmarad, hogy a pályák alakja ne változzon
    const iL = Math.round(360 + r() * 110), iR = Math.round(800 + r() * 110), W = iR - iL;
    const base = 470 + r() * 75, tilt = (r() - .5) * 110, bumps = [];
    for (let i = 0, nb = r.int(1, 3); i < nb; i++) bumps.push([iL + r() * W, (r() < .6 ? -1 : 1) * (25 + r() * 85), 35 + r() * 110]);   // hely, magasság (− = domb), szélesség
    const top = x => { const k = (x - iL) / W; let y = base + tilt * (k - .5);
      for (const [c, h, w] of bumps) { const q = (x - c) / w; y += h * Math.exp(-q * q); }
      return clamp(y, 405, 565); };
    const hx = Math.round(iL + 70 + r() * (W - 140)), hy = top(hx), isl = [[iL, 720], [iL, top(iL)]];
    for (let x = iL + 16; x < hx - 14; x += 16) isl.push([x, top(x)]);
    isl.push([hx - 14, top(hx - 14)], [hx - 14, hy + 24], [hx + 14, hy + 24], [hx + 14, top(hx + 14)]);
    for (let x = Math.ceil((hx + 15) / 16) * 16; x < iR; x += 16) isl.push([x, top(x)]);
    isl.push([iR, top(iR)], [iR, 720]);
    const segs = [[0, GO.cliffY, GO.cliffW, GO.cliffY], [GO.cliffW, GO.cliffY, GO.cliffW, 720], [1280 - GO.cliffW, GO.cliffY, 1280, GO.cliffY], [1280 - GO.cliffW, 720, 1280 - GO.cliffW, GO.cliffY],
      [0, -4000, 0, GO.cliffY], [1280, -4000, 1280, GO.cliffY]];                 // a képernyő széle fal: a labda nem tűnik el oldalt
    for (let i = 0; i < isl.length - 1; i++) segs.push([isl[i][0], isl[i][1], isl[i + 1][0], isl[i + 1][1]]);
    return { v: surf, S: GO_SURF[surf], iL, iR, hx, hy, isl, segs };
  }

  // ============================== BÍRÓ (tablet) ==============================
  class Sim {
    /* opt: { game, seed, startAt, sides:[{id, bot:skill|null}, ...] } */
    constructor(opt) {
      Object.assign(this, opt); this.r = mk(opt.seed + 77); this.t = opt.startAt; this.score = [0, 0]; this.pc = [0, 0]; this.done = false;
      this.endAt = opt.startAt + DUR[opt.game]; this.hold = [false, false]; this.ev = []; this.pause = 0; this.botT = [0, 0]; this.bot = [{}, {}];
      this['init_' + this.game]();
    }
    // gomb le (down = true) vagy fel; t = a telefon (szinkronizált) ideje, legfeljebb 0,6 mp-et fogadunk el visszamenőleg
    input(side, down, t) {
      if (this.done) return; const now = this.t; t = clamp(t || now, Math.max(now - 600, this.startAt), now + STEP);
      down = !!down; if (this.hold[side] === down) return;
      this.hold[side] = down; if (down) this.pc[side]++;
      const f = this['in_' + this.game]; if (f) f.call(this, side, down, t);
    }
    step(now) {
      if (this.done) return;
      while (this.t + STEP <= now) {
        this.t += STEP; const t = this.t;
        if (t < this.startAt) continue;
        this.bots(t);
        this['step_' + this.game](t, STEP / 1000);
        if (this.score[0] >= WIN || this.score[1] >= WIN || t >= this.endAt) { this.done = true; this.endT = t; break; }
      }
    }
    bots(t) {
      for (let side = 0; side < 2; side++) {
        const sk = this.sides[side].bot; if (sk == null || t < this.botT[side]) continue;
        const want = this['bot_' + this.game](side, t, sk, this.bot[side]);
        if (want != null && want !== this.hold[side]) this.input(side, want, t);
      }
    }

    // ---------------- FOCI ----------------
    init_foci() { this.fo_reset(); this.pause = this.startAt + 600; }
    fo_reset() {
      this.p = [{ x: 220, y: 760, a: 0, vx: 0, vy: 0 }, { x: 380, y: 240, a: Math.PI, vx: 0, vy: 0 }];
      this.b = { x: 300, y: 500, vx: 0, vy: 0 };
    }
    step_foci(t, dt) {
      if (t < this.pause) return;
      if (this.resetAt) { if (t >= this.resetAt) { this.resetAt = 0; this.fo_reset(); this.pause = t + 500; } return; }
      for (let s = 0; s < 2; s++) {
        const P = this.p[s];
        if (this.hold[s]) { P.vx += Math.cos(P.a) * FO.acc * dt; P.vy += Math.sin(P.a) * FO.acc * dt; const v = hyp(P.vx, P.vy); if (v > FO.vmax) { P.vx *= FO.vmax / v; P.vy *= FO.vmax / v; } }
        else { P.vx = P.vy = 0; P.a = wrapA(P.a + (s ? -1 : 1) * FO.rot * dt); }
        P.x = clamp(P.x + P.vx * dt, FO.L + FO.pr, FO.R - FO.pr); P.y = clamp(P.y + P.vy * dt, FO.T + FO.pr, FO.B - FO.pr);
      }
      { const [A, B] = this.p, dx = B.x - A.x, dy = B.y - A.y, d = hyp(dx, dy), m = 2 * FO.pr;     // lökdösődés
        if (d < m && d > 0) { const nx = dx / d, ny = dy / d, k = (m - d) / 2; A.x -= nx * k; A.y -= ny * k; B.x += nx * k; B.y += ny * k; } }
      const b = this.b;
      b.x += b.vx * dt; b.y += b.vy * dt; const dmp = Math.max(0, 1 - FO.damp * dt); b.vx *= dmp; b.vy *= dmp;
      const inGoal = b.x > FO.gL + FO.br && b.x < FO.gR - FO.br;
      if (b.x < FO.L + FO.br) { b.x = FO.L + FO.br; b.vx = Math.abs(b.vx); }
      if (b.x > FO.R - FO.br) { b.x = FO.R - FO.br; b.vx = -Math.abs(b.vx); }
      if (!inGoal) {
        if (b.y < FO.T + FO.br) { b.y = FO.T + FO.br; b.vy = Math.abs(b.vy); }
        if (b.y > FO.B - FO.br) { b.y = FO.B - FO.br; b.vy = -Math.abs(b.vy); }
      }
      for (let s = 0; s < 2; s++) {
        const P = this.p[s], dx = b.x - P.x, dy = b.y - P.y, d = hyp(dx, dy), m = FO.pr + FO.br;
        if (d < m && d > 0) { const nx = dx / d, ny = dy / d; b.x = P.x + nx * m; b.y = P.y + ny * m;
          bounce(b, nx, ny, .5, P.vx, P.vy); b.vx += nx * FO.kick; b.vy += ny * FO.kick; }
      }
      const v = hyp(b.vx, b.vy); if (v > FO.bmax) { b.vx *= FO.bmax / v; b.vy *= FO.bmax / v; }
      const sc = b.y < FO.T - FO.br * 2 ? 0 : b.y > FO.B + FO.br * 2 ? 1 : -1;      // a 0. oldal a felső kapuba lő
      if (sc >= 0) { this.score[sc]++; this.ev.push({ t, k: 'goal', side: sc }); this.resetAt = t + 1500; b.vx = b.vy = 0; }
    }
    bot_foci(side, t, sk) {
      this.botT[side] = t + 60 + (1 - sk) * 120;
      const P = this.p[side], b = this.b, gy = side ? 1040 : -40;
      const ax = b.x - 300, ay = b.y - gy, al = hyp(ax, ay) || 1;
      const tx = b.x + ax / al * 34, ty = b.y + ay / al * 34;           // a labda mögé, a támadott kapu felől nézve
      const diff = Math.abs(wrapA(Math.atan2(ty - P.y, tx - P.x) - P.a)), tol = .2 + (1 - sk) * .35;
      return this.hold[side] ? diff < tol * 2.2 : diff < tol;
    }

    // ---------------- LÉGHOKI ----------------
    init_hoki() {
      this.pd = [0, 1].map(() => ({ u: hoW / 2 + this.r() * 40, sg: this.r() < .5 ? 1 : -1, last: this.startAt }));
      this.k = { x: 300, y: 500, vx: 0, vy: 0 }; this.serveAt = this.startAt + 600;
    }
    ho_padU(s, t) { const P = this.pd[s]; return P.u + P.sg * HO.spd * (t - P.last) / 1000; }
    in_hoki(side, down, t) {
      if (!down) return;
      const P = this.pd[side]; t = Math.max(t, P.last);
      P.u = this.ho_padU(side, t); P.last = t; P.sg = -P.sg;               // irányváltás, a lenyomás idejétől
    }
    step_hoki(t, dt) {
      const k = this.k;
      if (this.serveAt) { if (t < this.serveAt) return; this.serveAt = 0; k.x = 300; k.y = 500; k.vx = (this.r() < .5 ? 1 : -1) * 260; k.vy = (this.r() < .5 ? 1 : -1) * 420; }
      k.x += k.vx * dt; k.y += k.vy * dt;
      if (k.x < HO.L + HO.pr) { k.x = HO.L + HO.pr; k.vx = Math.abs(k.vx); }
      if (k.x > HO.R - HO.pr) { k.x = HO.R - HO.pr; k.vx = -Math.abs(k.vx); }
      const inGoal = k.x > HO.gL + HO.pr && k.x < HO.gR - HO.pr;
      if (!inGoal) { if (k.y < HO.T + HO.pr) { k.y = HO.T + HO.pr; k.vy = Math.abs(k.vy); } if (k.y > HO.B - HO.pr) { k.y = HO.B - HO.pr; k.vy = -Math.abs(k.vy); } }
      for (let s = 0; s < 2; s++) {
        const x = hoX(this.ho_padU(s, t)), x0 = hoX(this.ho_padU(s, t - STEP)), vx = (x - x0) / dt, y = HO.py[s];
        const dx = k.x - x, dy = k.y - y, d = hyp(dx, dy), m = HO.mr + HO.pr;
        if (d < m && d > 0) { const nx = dx / d, ny = dy / d; k.x = x + nx * m; k.y = y + ny * m; bounce(k, nx, ny, 1, vx, 0); k.vx += nx * 90; k.vy += ny * 90; }
      }
      // a korong soha nem lassul le (mint az eredetiben), és nem is gyorsul a végtelenségig
      if (Math.abs(k.vx) < HO.minX) k.vx = (k.vx < 0 ? -1 : 1) * HO.minX;
      if (Math.abs(k.vy) < HO.minY) k.vy = (k.vy < 0 ? -1 : 1) * HO.minY;
      const v = hyp(k.vx, k.vy); if (v > HO.vmax) { k.vx *= HO.vmax / v; k.vy *= HO.vmax / v; }
      const sc = k.y < HO.T - 30 ? 0 : k.y > HO.B + 30 ? 1 : -1;      // a 0. oldal a felső kapuba lő
      if (sc >= 0) { this.score[sc]++; this.ev.push({ t, k: 'goal', side: sc }); k.x = 300; k.y = 500; k.vx = k.vy = 0; this.serveAt = t + 900; }
    }
    bot_hoki(side, t, sk, st) {
      this.botT[side] = t + 40;
      if (this.hold[side]) return t - (st.lastRev || 0) > 80 ? false : null;
      const k = this.k, y = HO.py[side], toward = side ? k.vy < 0 : k.vy > 0;
      let tx = 300;
      if (toward && !this.serveAt) { const tt = (y - k.y) / k.vy, w = HO.R - HO.L - 2 * HO.pr; let x = k.x + k.vx * tt; x = HO.L + HO.pr + tri(x - HO.L - HO.pr, 2 * w) * w;
        if (st.err == null) st.err = (this.r() - .5) * 170 * (1 - sk); tx = x + st.err; }
      else st.err = null;
      const u = this.ho_padU(side, t), x = hoX(u), dir = Math.sign(hoX(u + this.pd[side].sg * 8) - x), need = Math.sign(tx - x);
      if (Math.abs(tx - x) > 25 && dir && need && dir !== need && t - (st.lastRev || 0) > 220 + (1 - sk) * 300) { st.lastRev = t; return true; }
      return null;
    }

    // ---------------- FLIPPERES KUPA ----------------
    init_kupa() {
      this.cups = [-1, -1, -1, -1, -1]; this.th = [KU.rest, KU.rest]; this.w = [0, 0]; this.balls = []; this.bid = 0;
      this.nextBall = [this.startAt + 300, this.startAt + 300];
    }
    step_kupa(t, dt) {
      for (let s = 0; s < 2; s++) {      // flipper: nyomva tartva fel, elengedve vissza
        const tgt = this.hold[s] ? KU.up : KU.rest, rate = this.hold[s] ? KU.wUp : KU.wDown, old = this.th[s];
        this.th[s] = old + clamp(tgt - old, -rate * dt, rate * dt); this.w[s] = (this.th[s] - old) / dt;
      }
      // új labda a két felső sarokból (aki vezet, gyakrabban kap — mint az eredetiben)
      for (let s = 0; s < 2; s++) if (t >= this.nextBall[s]) {
        const lead = this.cups.filter(c => c === s).length - this.cups.filter(c => c === 1 - s).length;
        if (this.balls.length < KU.maxBalls) this.balls.push({ id: ++this.bid, x: KU.spawnX[s], y: KU.spawnY, vx: s ? -40 : 40, vy: 0, c: -1 });
        this.nextBall[s] = t + KU.ints[clamp(lead, 0, 4)];
      }
      const keep = [];
      for (const b of this.balls) {
        b.vy += KU.g * dt; b.x += b.vx * dt; b.y += b.vy * dt;
        if (b.x < KU.wallL + KU.br) { b.x = KU.wallL + KU.br; b.vx = Math.abs(b.vx) * .5; }
        if (b.x > KU.wallR - KU.br) { b.x = KU.wallR - KU.br; b.vx = -Math.abs(b.vx) * .5; }
        b.onF = -1;
        for (let s = 0; s < 2; s++) {
          const [px, py] = KU.pivot[s], [tx, ty] = kuTip(s, this.th[s]), h = segHit(b.x, b.y, px, py, tx, ty), m = KU.br + KU.fr;
          if (h.d < m && h.d > 0) {
            const nx = (b.x - h.qx) / h.d, ny = (b.y - h.qy) / h.d; b.x = h.qx + nx * m; b.y = h.qy + ny * m;
            const r = h.u * KU.len, w = this.w[s], c = Math.cos(this.th[s]), sn = Math.sin(this.th[s]);
            bounce(b, nx, ny, Math.abs(w) > .5 ? .35 : .1, s ? r * w * sn : -r * w * sn, r * w * c, .02);   // a flipper adott pontjának sebességével
            if (Math.abs(w) > .5) b.c = s;                                            // aki ütötte, olyan színű lesz
            b.onF = s; b.s = h.u;
          }
        }
        {   // a forgó négyzet: a labda középpontját a négyzet saját koordinátáiba visszük, ott a legközelebbi pont
          const a = kuSpin(t, this.startAt), ca = Math.cos(a), sa = Math.sin(a), dx = b.x - SPIN.x, dy = b.y - SPIN.y;
          const lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca, H = SPIN.h;
          let qx = clamp(lx, -H, H), qy = clamp(ly, -H, H), nlx, nly, d;
          if (qx === lx && qy === ly) {   // a középpont bent van: a legközelebbi oldalon toljuk ki
            if (H - Math.abs(lx) < H - Math.abs(ly)) { qx = Math.sign(lx || 1) * H; nlx = Math.sign(lx || 1); nly = 0; } else { qy = Math.sign(ly || 1) * H; nlx = 0; nly = Math.sign(ly || 1); }
            d = 0;
          } else { d = hyp(lx - qx, ly - qy); nlx = (lx - qx) / d; nly = (ly - qy) / d; }
          if (d < KU.br) {
            const nx = nlx * ca - nly * sa, ny = nlx * sa + nly * ca, wx = qx * ca - qy * sa + SPIN.x, wy = qx * sa + qy * ca + SPIN.y;
            b.x = wx + nx * KU.br; b.y = wy + ny * KU.br; bounce(b, nx, ny, .5, 0, 0, .05);
          }
        }
        for (const cx of KU.cups) for (const ex of [cx - KU.cupHalf, cx + KU.cupHalf]) {   // a kupák pereme
          const h = segHit(b.x, b.y, ex, KU.cupTop, ex, KU.cupBot), m = KU.br + KU.rimR;
          if (h.d < m && h.d > 0) { const nx = (b.x - h.qx) / h.d, ny = (b.y - h.qy) / h.d; b.x = h.qx + nx * m; b.y = h.qy + ny * m; bounce(b, nx, ny, .45); }
        }
        for (const o of keep) { const dx = b.x - o.x, dy = b.y - o.y, d = hyp(dx, dy), m = 2 * KU.br;      // labdák egymással
          if (d < m && d > 0) { const nx = dx / d, ny = dy / d, k = (m - d) / 2; b.x += nx * k; b.y += ny * k; o.x -= nx * k; o.y -= ny * k;
            const rv = (b.vx - o.vx) * nx + (b.vy - o.vy) * ny; if (rv < 0) { const j = -1.8 * rv / 2; b.vx += j * nx; b.vy += j * ny; o.vx -= j * nx; o.vy -= j * ny; } } }
        let gone = false;
        KU.cups.forEach((cx, i) => { if (!gone && Math.abs(b.x - cx) < KU.cupHalf - KU.rimR && b.y > KU.cupTop + 18 && b.y < KU.cupBot + 10) {
          gone = true; if (b.c >= 0 && this.cups[i] !== b.c) { this.cups[i] = b.c; this.ev.push({ t, k: 'cup', side: b.c, cup: i }); } } });
        if (!gone && b.y < KU.floor && b.x > -40 && b.x < 1320) keep.push(b);
      }
      this.balls = keep;
      const n0 = this.cups.filter(c => c === 0).length, n1 = this.cups.filter(c => c === 1).length;
      this.score = [n0 === 5 ? WIN : Math.min(n0, WIN - 1), n1 === 5 ? WIN : Math.min(n1, WIN - 1)];   // mind az 5 kupa = győzelem
    }
    bot_kupa(side, t, sk, st) {
      this.botT[side] = t + 20;
      if (this.hold[side]) return t - st.at > 200 ? false : null;
      const b = this.balls.find(x => x.onF === side && x.vy > -50);
      if (!b) return null;
      if (st.ball !== b.id) { st.ball = b.id; const want = [0, 1, 2, 3, 4].filter(i => this.cups[i] !== side), c = want.length ? this.r.pick(want) : 2;
        st.aim = clamp(KU.aim[side ? 4 - c : c] + (this.r() - .5) * (.12 - sk * .1), .15, .98); }
      if (b.s >= st.aim) { st.at = t; return true; }
      return null;
    }

    // ---------------- GOLF ----------------
    init_golf() { this.hole = 0; this.T = goHole(this.seed, 0); this.gb = [0, 1].map(s => this.go_newBall(s, this.startAt)); }
    go_newBall(s, t) { return { ph: 'aim', a0: t + 200, x: GO.tee[s][0], y: GO.tee[s][1], vx: 0, vy: 0, lock: 0, p0: 0, still: 0, wait: 0, tl: 0 }; }
    in_golf(side, down, t) {
      const B = this.gb[side];
      if (down && B.ph === 'aim' && t >= B.a0) { B.lock = goAng(t, B.a0); B.p0 = t; B.ph = 'pow'; }
      else if (!down && B.ph === 'pow') {
        const p = goPow(t, B.p0), v = p * GO.vk, a = B.lock * Math.PI / 180;
        B.vx = (side ? -1 : 1) * Math.cos(a) * v; B.vy = -Math.sin(a) * v; B.ph = 'fly'; B.pw = Math.round(p);
      }
    }
    step_golf(t, dt) {
      if (this.pause) { if (t < this.pause) return; this.pause = 0; this.hole++; this.T = goHole(this.seed, this.hole); this.gb = [0, 1].map(s => this.go_newBall(s, t)); return; }
      for (let s = 0; s < 2; s++) {
        const B = this.gb[s];
        if (B.ph === 'wait') { if (t >= B.wait) this.gb[s] = this.go_newBall(s, t); continue; }
        if (B.ph !== 'fly') continue;
        // kis lépésekben (legfeljebb 4 px), hogy a gyors labda ne ugorhasson át a sziget felszínén
        const T = this.T, S = T.S, n = Math.max(1, Math.ceil(hyp(B.vx, B.vy) * dt / 4)), h = dt / n;
        let res = null;
        for (let k = 0; k < n && !res; k++) {
          B.vy += GO.g * h; B.x += B.vx * h; B.y += B.vy * h;
          let tn = null;
          for (const g of T.segs) { const c = segHit(B.x, B.y, g[0], g[1], g[2], g[3]);
            if (c.d < GO.br && c.d > 0) { const nx = (B.x - c.qx) / c.d, ny = (B.y - c.qy) / c.d; B.x = c.qx + nx * GO.br; B.y = c.qy + ny * GO.br;
              const vn = B.vx * nx + B.vy * ny;
              if (vn < -GO.rest) bounce(B, nx, ny, S.e, 0, 0, S.fi);           // becsapódás: pattan
              else if (vn < 0) { B.vx -= vn * nx; B.vy -= vn * ny; }          // gurul: a felszín mentén megy tovább
              tn = [nx, ny]; } }
          if (tn) { const tx = -tn[1], ty = tn[0], vt = B.vx * tx + B.vy * ty, d = Math.min(Math.abs(vt), S.roll * h) * Math.sign(vt);
            B.vx -= d * tx; B.vy -= d * ty; }                                    // gördülési fékezés
          if (Math.abs(B.x - T.hx) < 13 && B.y > T.hy + 6 && B.y < T.hy + 30) res = 'hole';
          else if (B.y > GO.water) res = 'water';
        }
        if (res === 'hole') { this.score[s]++; this.ev.push({ t, k: 'hole', side: s }); B.ph = 'in'; this.pause = t + 1300; return; }
        if (res === 'water') { B.ph = 'wait'; B.wait = t + 700; this.ev.push({ t, k: 'water', side: s }); continue; }
        // csak akkor ér véget, ha a labda tényleg megállt (amíg gurul, megy tovább); végső határ 20 mp
        B.tl = (B.tl || 0) + dt;
        if (hyp(B.vx, B.vy) < 6) { B.still += dt; if (B.still > .6) { B.ph = 'wait'; B.wait = t + 500; } } else B.still = 0;
        if (B.tl > 20) { B.ph = 'wait'; B.wait = t + 300; }
      }
    }
    bot_golf(side, t, sk, st) {
      this.botT[side] = t + 16;
      const B = this.gb[side];
      if (B.ph === 'aim') {
        const key = this.hole + ':' + B.a0;
        if (st.key !== key) {
          st.key = key; st.ang = 40 + this.r() * 12;
          const a = st.ang * Math.PI / 180, dx = Math.abs(this.T.hx - B.x), dy = this.T.hy - B.y;
          const v = Math.sqrt(GO.g * dx * dx / (2 * Math.cos(a) ** 2 * (dx * Math.tan(a) + dy)));
          st.pow = clamp(v / GO.vk * (1 + (this.r() - .5) * (.16 - sk * .13)), GO.powMin + 3, GO.powMax - 3);
        }
        if (t >= B.a0 && Math.abs(goAng(t, B.a0) - st.ang) < 1.6) return true;
        return this.hold[side] ? false : null;
      }
      if (B.ph === 'pow') return Math.abs(goPow(t, B.p0) - st.pow) < 2.5 ? false : true;
      return this.hold[side] ? false : null;
    }

    // a teljes, visszatölthető állapot szövegként (visszatekeréshez és a bíró igazításához)
    save() {
      const o = { rs: this.r.getState() };
      for (const k of SKEYS) if (this[k] !== undefined) o[k] = this[k];
      o.ev = this.ev.slice(-3);
      return JSON.stringify(o);
    }
    load(str) {
      const o = JSON.parse(str);
      for (const k of SKEYS) this[k] = o[k];
      this.r.setState(o.rs);
      if (this.game === 'golf') this.T = goHole(this.seed, this.hole);
    }
    // a közzétett állás (kicsi, hogy gyakran küldhető legyen)
    snap() {
      const g = this.game, R = Math.round, s = { t: R(this.t), st: this.startAt, end: this.endAt, sc: this.score, pc: this.pc, done: this.done, hd: this.hold.slice() };
      if (g === 'foci') Object.assign(s, { p: this.p.flatMap(P => [R(P.x), R(P.y), R(P.a * 100)]), pv: this.p.flatMap(P => [R(P.vx), R(P.vy)]), b: [R(this.b.x), R(this.b.y)], bvv: [R(this.b.vx), R(this.b.vy)], bv: R(hyp(this.b.vx, this.b.vy)), rs: this.resetAt || 0, pz: R(this.pause || 0) });
      if (g === 'hoki') Object.assign(s, { k: [R(this.k.x), R(this.k.y)], kv: [R(this.k.vx), R(this.k.vy)], sv: R(this.serveAt || 0), pd: [0, 1].map(i => [R(this.ho_padU(i, this.t)), this.pd[i].sg]) });
      if (g === 'kupa') Object.assign(s, { th: this.th.map(x => R(x * 1000)), cups: this.cups.slice(), bl: this.balls.flatMap(b => [b.id, R(b.x), R(b.y), b.c, R(b.vx), R(b.vy)]) });
      if (g === 'golf') Object.assign(s, { ho: this.hole, gb: this.gb.map(B => ({ ph: B.ph, a0: R(B.a0), lock: R(B.lock * 10) / 10, p0: R(B.p0), x: R(B.x), y: R(B.y), vx: R(B.vx), vy: R(B.vy) })), pz: R(this.pause || 0) });
      const e = this.ev[this.ev.length - 1]; if (e) s.ev = { t: R(e.t), k: e.k, side: e.side, cup: e.cup };
      return s;
    }
  }

  const SKEYS = ['t', 'score', 'pc', 'done', 'endT', 'hold', 'ev', 'pause', 'botT', 'bot', 'resetAt',
    'p', 'b', 'pd', 'k', 'serveAt', 'cups', 'th', 'w', 'balls', 'bid', 'nextBall', 'hole', 'gb'];

  /* ============================== MECCS (visszatekeréssel) ==============================
     Mindkét telefon és a tablet is ugyanazt a meccset számolja, ugyanabból a kezdésből és ugyanazokból a gombnyomásokból
     (a fizika determinisztikus). A saját nyomás azonnal hat; az ellenfélé később ér be — ilyenkor a meccs visszateker a
     nyomás előtti állapotra, és gyorsan újraszámolja a jelent (mint az online verekedős játékokban).
     Gombnyomás-lista oldalanként: ev[side][i] = [idő (ms, a tablet órája szerint), 1 = le / 0 = fel]; mindig a sorszám dönt,
     ezért mindegy, melyik úton (közvetlenül, szerveren, tableten át) és hányszor érkezik.
     c[side] = eddig az időpontig az oldal minden nyomását ismerjük (a bíró csak az ilyen, „lezárt” múltat teszi közzé). */
  const HIST = 260;
  class Match {
    constructor(opt) {
      this.sim = new Sim(opt); this.ev = [[], []]; this.n = [0, 0]; this.ap = [0, 0]; this.c = [0, 0];
      this.hist = [{ t: this.sim.t, s: this.sim.save(), ap: [0, 0] }]; this.rewinds = 0; this.fixes = 0;
      this.arch = [this.hist[0]];   // másodpercenként egy állapot a meccs elejéig (újratöltés után is visszatekerhető)
    }
    // nyomások beolvasása: base = az első elem sorszáma
    merge(side, base, list) {
      const E = this.ev[side]; if (!Array.isArray(list)) return;
      list.forEach((x, i) => { const idx = base + i; if (!E[idx] && Array.isArray(x)) E[idx] = [+x[0], x[1] ? 1 : 0]; });
      const old = this.n[side]; let n = old; while (n < E.length && E[n]) n++;
      if (n === old) return;
      this.n[side] = n; let minT = Infinity;
      for (let i = old; i < n; i++) minT = Math.min(minT, E[i][0]);
      if (minT <= this.sim.t) this.rewind(minT);
    }
    recv(side, m) { if (!m) return; this.merge(side, m.b | 0, m.e); if (m.c) this.c[side] = Math.max(this.c[side], +m.c || 0); }
    // vissza a t előtti utolsó mentett állapotra
    rewind(t) {
      let i = this.hist.length - 1; while (i > 0 && this.hist[i].t >= t) i--;
      let h = this.hist[i];
      if (h.t >= t) {      // a friss mentések nem érnek el odáig: a másodperces mentésekből
        let j = this.arch.length - 1; while (j > 0 && this.arch[j].t >= t) j--;
        h = this.arch[j]; this.hist = [h]; i = 0;
      }
      this.arch = this.arch.filter(x => x.t <= h.t);
      this.sim.load(h.s); this.ap = h.ap.slice(); this.hist.length = i + 1; this.rewinds++;
    }
    // előre a megadott időpontig, képkockánként (a nyomásokat mindig ugyanabban a sorrendben alkalmazva)
    advance(now) {
      const S = this.sim;
      while (!S.done && S.t + STEP <= now) {
        const nt = S.t + STEP;
        for (let s = 0; s < 2; s++) { const E = this.ev[s]; while (this.ap[s] < this.n[s] && E[this.ap[s]][0] <= nt) { const x = E[this.ap[s]++]; S.input(s, !!x[1], x[0]); } }
        S.step(nt);
        const h = { t: S.t, s: S.save(), ap: this.ap.slice() };
        this.hist.push(h); if (this.hist.length > HIST) this.hist.shift();
        if (Math.round((S.t - S.startAt) / STEP) % 60 === 0) this.arch.push(h);
      }
    }
    // a bíró: a lezárt múlt utolsó állapota + a legutóbbi nyomások (a telefonok ebből igazodnak)
    keyframe() {
      const lim = Math.min(this.c[0], this.c[1]); let h = null;
      for (let i = this.hist.length - 1; i >= 0; i--) if (this.hist[i].t < lim) { h = this.hist[i]; break; }
      const e = [0, 1].map(s => { const b = Math.max(0, this.n[s] - 16); return [b, this.ev[s].slice(b, this.n[s])]; });
      return h ? { t: h.t, s: h.s, ap: h.ap, e } : { e };
    }
    // telefon: a bíró állapota; ha nálunk ugyanakkor más volt, átvesszük, és onnan újraszámolunk
    applyKey(kf, now) {
      if (!kf) return;
      if (kf.e) kf.e.forEach((x, s) => x && this.merge(s, x[0] | 0, x[1]));
      if (!kf.s || !kf.ap || kf.t > this.sim.t + .5) return;
      const gap = kf.ap.some((a, s) => a > this.n[s]);
      const h = this.hist.find(x => Math.abs(x.t - kf.t) < .5);
      if (h && h.s === kf.s && !gap) return;
      if (gap) kf.ap.forEach((a, s) => {          // hiányzó régi nyomások (újratöltés után): a bíró állása már tartalmazza őket
        const E = this.ev[s]; for (let i = 0; i < a; i++) if (!E[i]) E[i] = [kf.t - 1, 0];
        let n = this.n[s]; while (n < E.length && E[n]) n++; this.n[s] = n; });
      this.sim.load(kf.s); this.ap = kf.ap.slice();
      const e = { t: this.sim.t, s: kf.s, ap: kf.ap.slice() };
      this.hist = gap ? [e] : this.hist.filter(x => x.t < kf.t - .5).concat([e]);
      this.arch = this.arch.filter(x => x.t < kf.t - .5); if (gap) this.arch = [e];
      this.fixes++; this.advance(now);
    }
    // a bíró szerint vége: a meccs véget ért, és a vége előtti minden nyomást ismerünk (vagy már 4 mp-e vége)
    final(now) { const S = this.sim; return S.done && (S.endT < Math.min(this.c[0], this.c[1]) || now - S.endT > 4000); }
  }

  // ============================== RAJZ (telefon és tablet) ==============================
  /* draw(cv, game, s, o): s = a legutóbbi állás, o = { now, me (0|1|null néző), seed, names[2], hex[2], prev (előző állás),
     hold (a néző gombja most lenyomva? csak a telefonon), downAt / upAt (a néző utolsó lenyomása / felengedése), pending (még be nem ért nyomás) } */
  function draw(cv, game, s, o) {
    const [W, H] = SIZE[game], g = cv.getContext('2d');
    // o.rot: a vászon fekvő (H×W); a pálya „alja” (a néző kapuja) balra kerül: (x, y) → (H − y, x)
    ROT = !!o.rot; const sc = ROT ? cv.height / W : cv.width / W;
    const reset = () => ROT ? g.setTransform(0, sc, -sc, 0, H * sc, 0) : g.setTransform(sc, 0, 0, sc, 0, 0);
    reset(); g.clearRect(0, 0, W, H);
    if (!s) { g.fillStyle = '#0b1020'; g.fillRect(0, 0, W, H); return; }
    const me = o.me ?? 0, t = Math.min(o.now, s.end);
    /* Simítás (2026-12-16 javítva): a labda MINDIG a fizika szerinti helyén van — korábban a simítás minden mozgást
       ~80 ms-mal késleltetett (aluláteresztő szűrő), ettől a pattanásnál „levágta a sarkot”, kanyarodott, és utána
       „felgyorsult”, mint egy szélben libegő falevél. Most csak akkor simítunk, ha a meccs ténylegesen igazodott
       (visszatekerés vagy a bíró javítása: o.corr változott): ilyenkor a régi pályán várt helyről ~0,1 mp alatt úszik át. */
    const V = o.vis; if (V) { const fdt = Math.max(0, (o.now - (V.last || o.now)) / 1000); V.last = o.now; V.decay = Math.exp(-fdt * 18); V.m = V.m || {};
      V.corr = o.corr != null && V.lastCorr != null && o.corr !== V.lastCorr; V.lastCorr = o.corr; }
    const dt = s.done ? 0 : clamp((t - s.t) / 1000, 0, .3);
    const sm = (id, x, y) => {
      if (!V) return [x, y];
      const e = V.m[id];
      if (!e || hyp(x - e.px, y - e.py) > 160 || o.now - e.at > 400) { V.m[id] = { px: x, py: y, vx: 0, vy: 0, ex: 0, ey: 0, at: o.now }; return [x, y]; }
      const d = (o.now - e.at) / 1000;
      let ex = e.ex * V.decay, ey = e.ey * V.decay;
      if (V.corr) { ex += e.px + e.vx * d - x; ey += e.py + e.vy * d - y; }     // a régi pálya szerinti hely és az új közti ugrás
      if (hyp(ex, ey) > 120) ex = ey = 0;                                     // nagy eltérésnél inkább ugrik (pl. gól utáni középkezdés)
      if (Math.abs(ex) < .2 && Math.abs(ey) < .2) ex = ey = 0;
      const vx = d > 0 ? (x - e.px) / d : e.vx, vy = d > 0 ? (y - e.py) / d : e.vy;
      V.m[id] = { px: x, py: y, vx: V.corr ? e.vx : vx, vy: V.corr ? e.vy : vy, ex, ey, at: o.now }; return [x + ex, y + ey];
    };
    ({ foci: drawFoci, hoki: drawHoki, kupa: drawKupa, golf: drawGolf })[game](g, s, dt, sm, o, t, me, W, H, reset);
    reset();
    if (o.now < s.st) { g.fillStyle = '#000a'; g.fillRect(0, 0, W, H); label(g, String(Math.ceil((s.st - o.now) / 1000)), W / 2, H / 2, '#fff', Math.min(W, H) / 3); }
    else if (s.done) { g.fillStyle = '#0009'; if (ROT) g.fillRect(0, 0, W, H); else g.fillRect(0, H / 2 - 60, W, 120); label(g, 'VÉGE', W / 2, H / 2, '#ffd54f', 70); }
  }
  const L = (a, b, k) => a + (b - a) * k;
  const circ = (g, x, y, r, fill, stroke, lw = 4) => { g.beginPath(); g.arc(x, y, r, 0, TAU); g.fillStyle = fill; g.fill(); if (stroke) { g.lineWidth = lw; g.strokeStyle = stroke; g.stroke(); } };
  let ROT = false;   // fekvő telefonon az álló pálya (foci, léghoki) negyedfordulattal: a felirat ilyenkor is álljon egyenesen
  const label = (g, txt, x, y, col, size = 26) => { g.save(); g.translate(x, y); if (ROT) g.rotate(-Math.PI / 2);
    g.font = `900 ${size}px system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#000b'; g.strokeText(txt, 0, 0); g.fillStyle = col; g.fillText(txt, 0, 0); g.restore(); };
  const nm = (o, side) => side === o.me ? 'TE' : o.names[side];

  // ---- foci ----
  function drawFoci(g, s, dt, sm, o, t, me, W, H, reset) {
    if ((s.rs && s.rs > s.t) || t < (s.pz || 0)) dt = 0;
    if (me === 1) { g.translate(W, H); g.rotate(Math.PI); }          // a néző mindig lent
    for (let i = 0; i < 10; i++) { g.fillStyle = i % 2 ? '#2e8b47' : '#339a4f'; g.fillRect(0, i * 100, W, 100); }
    g.strokeStyle = '#ffffffcc'; g.lineWidth = 5; g.strokeRect(FO.L, FO.T, FO.R - FO.L, FO.B - FO.T);
    g.beginPath(); g.moveTo(FO.L, 500); g.lineTo(FO.R, 500); g.stroke(); g.beginPath(); g.arc(300, 500, 70, 0, TAU); g.stroke();
    g.strokeRect(150, FO.T, 300, 120); g.strokeRect(150, FO.B - 120, 300, 120);
    // kapuk: a lenti a 0. oldalé (ő védi), a fenti az 1.-é; a háló a kapus színében
    [[FO.B, 0], [FO.T, 1]].forEach(([y, side]) => { const y0 = side ? y - 22 : y; g.fillStyle = '#ffffffdd'; g.fillRect(FO.gL - 8, y0 - 2, FO.gR - FO.gL + 16, 26); g.fillStyle = o.hex[side]; g.fillRect(FO.gL, y0 + 2, FO.gR - FO.gL, 18); });
    // a saját játékos a telefonon a SAJÁT gombállapottal mozog (azonnal reagál), a többit a bíró állása szerint számoljuk előre
    const pv = s.pv || [0, 0, 0, 0], mine = i => i === o.me && o.hold != null, hdOf = i => mine(i) ? o.hold : s.hd?.[i];
    const ang = i => s.p[i * 3 + 2] / 100 + (hdOf(i) ? 0 : (i ? -1 : 1) * FO.rot * dt);
    const pos = i => { let x = s.p[i * 3], y = s.p[i * 3 + 1];
      if (hdOf(i)) { let vx = pv[i * 2], vy = pv[i * 2 + 1];
        if (mine(i) && !s.hd?.[i]) { const a = ang(i), v = Math.min(FO.vmax, FO.acc * dt); vx = Math.cos(a) * v / 2; vy = Math.sin(a) * v / 2; }   // most nyomta meg: indul
        x = clamp(x + vx * dt, FO.L + FO.pr, FO.R - FO.pr); y = clamp(y + vy * dt, FO.T + FO.pr, FO.B - FO.pr); }
      return sm('p' + i, x, y); };
    const bvv = s.bvv || [0, 0], bw = FO.R - FO.L - 2 * FO.br;
    const [bx, by] = sm('b', FO.L + FO.br + tri(s.b[0] - FO.L - FO.br + bvv[0] * dt, 2 * bw) * bw, s.b[1] + bvv[1] * dt), big = 1 + clamp((s.bv - 450) / 900, 0, .45);
    circ(g, bx + 6 * big, by + 8 * big, FO.br, '#0004');
    [0, 1].forEach(i => { const [x, y] = pos(i), a = ang(i), hold = i === o.me && o.hold != null ? o.hold : s.hd?.[i];
      g.save(); g.translate(x, y); g.rotate(a);
      circ(g, 4, 6, FO.pr, '#0005');
      g.fillStyle = o.hex[i]; g.beginPath(); g.ellipse(0, 0, FO.pr * .8, FO.pr * 1.08, 0, 0, TAU); g.fill(); g.lineWidth = 4; g.strokeStyle = '#000a'; g.stroke();
      circ(g, 2, 0, FO.pr * .5, '#f2c9a0', '#0006', 3);
      g.fillStyle = '#fff'; g.beginPath(); g.moveTo(FO.pr + 18, 0); g.lineTo(FO.pr + 3, -11); g.lineTo(FO.pr + 3, 11); g.closePath(); g.fill();   // merre néz
      if (hold) { g.strokeStyle = '#ffffffaa'; g.lineWidth = 4; for (const d of [-14, 0, 14]) { g.beginPath(); g.moveTo(-FO.pr - 8, d); g.lineTo(-FO.pr - 26, d); g.stroke(); } }
      g.restore(); });
    circ(g, bx, by, FO.br * big, '#fff', '#111', 3); circ(g, bx, by, FO.br * big * .42, '#111');
    reset();
    if (s.rs && t < s.rs) label(g, 'GÓÓÓL!', 300, 500, '#ffeb3b', 90);
  }

  // ---- léghoki ----
  function drawHoki(g, s, dt, sm, o, t, me, W, H, reset) {
    if (me === 1) { g.translate(W, H); g.rotate(Math.PI); }
    g.fillStyle = '#e3f2fd'; g.fillRect(0, 0, W, H);
    g.strokeStyle = '#90caf9'; g.lineWidth = 8; g.strokeRect(HO.L, HO.T, HO.R - HO.L, HO.B - HO.T);
    g.strokeStyle = '#ef9a9a'; g.lineWidth = 5; g.beginPath(); g.moveTo(HO.L, 500); g.lineTo(HO.R, 500); g.stroke(); g.beginPath(); g.arc(300, 500, 60, 0, TAU); g.stroke();
    [[HO.B, 0], [HO.T, 1]].forEach(([y, side]) => { g.fillStyle = o.hex[side]; g.fillRect(HO.gL, y - 9, HO.gR - HO.gL, 18); g.strokeStyle = o.hex[side] + '99'; g.lineWidth = 4; g.beginPath(); g.arc(300, y, 130, side ? 0 : Math.PI, side ? Math.PI : 0); g.stroke(); });
    // ütők: helyzet + irány az állásból, onnan folyamatosan számolva; a saját irányváltás azonnal látszik
    [0, 1].forEach(side => {
      let [u, sg] = s.pd[side], from = s.t;
      if (side === o.me && o.pending && o.downAt > s.t) { u += sg * HO.spd * (o.downAt - s.t) / 1000; sg = -sg; from = o.downAt; }
      const x = hoX(u + sg * HO.spd * Math.max(0, t - from) / 1000), y = HO.py[side];
      circ(g, x + 3, y + 5, HO.mr, '#0003'); circ(g, x, y, HO.mr, o.hex[side], '#0007', 5); circ(g, x, y, HO.mr * .45, '#ffffff88', '#0004', 3);
    });
    const kv = s.kv || [0, 0], kd = s.sv && s.sv > s.t ? clamp((t - s.sv) / 1000, 0, dt) : dt, kw = HO.R - HO.L - 2 * HO.pr;
    const [kx, ky] = sm('k', HO.L + HO.pr + tri(s.k[0] - HO.L - HO.pr + kv[0] * kd, 2 * kw) * kw, s.k[1] + kv[1] * kd);
    circ(g, kx + 3, ky + 5, HO.pr, '#0003'); circ(g, kx, ky, HO.pr, '#212121', '#555', 4);
    reset();
    if (s.ev?.k === 'goal' && t - s.ev.t < 900) label(g, 'GÓL!', 300, 500, '#e53935', 90);
  }

  // ---- flipperes kupa ----
  function drawKupa(g, s, dt, sm, o, t, me, W, H, reset) {
    const flip = me === 1; if (flip) { g.translate(W, 0); g.scale(-1, 1); }
    const n0 = s.cups.filter(c => c === 0).length, n1 = s.cups.filter(c => c === 1).length, mid = 640 + (n0 - n1) * 110;
    g.fillStyle = o.hex[0] + '55'; g.fillRect(0, 0, mid, H); g.fillStyle = o.hex[1] + '55'; g.fillRect(mid, 0, W - mid, H);   // a határ a kupák szerint tolódik
    g.fillStyle = '#0b1020'; g.globalAlpha = .45; g.fillRect(0, 0, W, H); g.globalAlpha = 1;
    g.fillStyle = '#4e342e'; g.fillRect(0, 0, KU.wallL, H); g.fillRect(KU.wallR, 0, W - KU.wallR, H);
    g.fillStyle = '#6d4c41'; g.fillRect(320, KU.cupBot, 640, 26);
    { const a = kuSpin(t, s.st); g.save(); g.translate(SPIN.x, SPIN.y); g.rotate(a);   // a forgó négyzet
      g.fillStyle = '#8d6e63'; g.fillRect(-SPIN.h, -SPIN.h, 2 * SPIN.h, 2 * SPIN.h); g.lineWidth = 8; g.strokeStyle = '#3e2723'; g.strokeRect(-SPIN.h, -SPIN.h, 2 * SPIN.h, 2 * SPIN.h);
      g.fillStyle = '#ffd54f'; g.beginPath(); g.arc(0, 0, 16, 0, TAU); g.fill(); g.restore(); }
    KU.cups.forEach((cx, i) => { const own = s.cups[i], x0 = cx - KU.cupHalf, x1 = cx + KU.cupHalf;
      g.beginPath(); g.moveTo(x0 - 4, KU.cupTop); g.lineTo(x1 + 4, KU.cupTop); g.lineTo(x1 - 4, KU.cupBot); g.lineTo(x0 + 4, KU.cupBot); g.closePath();
      g.fillStyle = own < 0 ? '#ffffff22' : o.hex[own]; g.fill(); g.lineWidth = 6; g.strokeStyle = own < 0 ? '#ffffffcc' : '#000a'; g.setLineDash(own < 0 ? [12, 8] : []); g.stroke(); g.setLineDash([]);
      g.fillStyle = '#ffffff55'; g.fillRect(x0, KU.cupTop, 2 * KU.cupHalf, 8);
      if (s.ev?.k === 'cup' && s.ev.cup === i && t - s.ev.t < 700) { g.strokeStyle = '#fff'; g.lineWidth = 5; g.beginPath(); g.arc(cx, KU.cupTop + 40, 50 + (t - s.ev.t) / 10, 0, TAU); g.stroke(); } });
    [0, 1].forEach(side => {
      let th = s.th[side] / 1000;
      if (side === o.me && o.hold) th = Math.min(th, Math.max(KU.up, KU.rest - KU.wUp * Math.max(0, o.now - o.downAt) / 1000));   // a saját flipper azonnal felcsap
      const [px, py] = KU.pivot[side], [tx, ty] = kuTip(side, th);
      const cx0 = KU.spawnX[side]; g.fillStyle = '#90a4ae'; g.fillRect(cx0 - 22, 0, 44, KU.spawnY - 18); g.fillStyle = '#607d8b'; g.fillRect(cx0 - 28, KU.spawnY - 34, 56, 16);
      g.fillStyle = '#4e342e'; g.fillRect(side ? KU.wallR - 34 : KU.wallL, py - 20, 34, 40);
      g.lineCap = 'round'; g.strokeStyle = '#111'; g.lineWidth = 2 * KU.fr + 8; g.beginPath(); g.moveTo(px, py); g.lineTo(tx, ty); g.stroke();
      g.strokeStyle = o.hex[side]; g.lineWidth = 2 * KU.fr; g.stroke(); circ(g, px, py, 10, '#eee');
    });
    const bd = Math.min(dt, .15);
    for (let i = 0; i < s.bl.length; i += 6) { const id = s.bl[i], c = s.bl[i + 3];
      const [x, y] = sm('u' + id, clamp(s.bl[i + 1] + s.bl[i + 4] * bd, KU.wallL + KU.br, KU.wallR - KU.br), s.bl[i + 2] + s.bl[i + 5] * bd + KU.g * bd * bd / 2);
      circ(g, x, y, KU.br, c < 0 ? '#eeeeee' : o.hex[c], c < 0 ? '#9e9e9e' : '#fff', 4); }
    reset();
    [0, 1].forEach(side => { const left = (side === 0) !== flip; label(g, `${nm(o, side)}: ${s.cups.filter(c => c === side).length} kupa`, left ? 170 : W - 170, 44, '#fff', 34); });
  }

  // ---- golf ----
  const golfCache = {};
  function drawGolf(g, s, dt, sm, o, t, me, W, H, reset) {
    const key = o.seed + ':' + s.ho, T = golfCache[key] || (golfCache[key] = goHole(o.seed, s.ho));
    const flip = me === 1; if (flip) { g.translate(W, 0); g.scale(-1, 1); }
    const sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#4fc3f7'); sky.addColorStop(1, '#b3e5fc'); g.fillStyle = sky; g.fillRect(0, 0, W, H);
    [[260, 110], [620, 70], [900, 130]].forEach(([x, y]) => { circ(g, x, y, 34, '#fff'); circ(g, x + 40, y + 6, 28, '#fff'); circ(g, x - 36, y + 8, 24, '#fff'); });
    g.fillStyle = '#1e88e5'; g.fillRect(0, GO.water - 10, W, H); g.fillStyle = '#64b5f6'; g.fillRect(0, GO.water - 10, W, 8);
    [[0, GO.cliffW], [W - GO.cliffW, W]].forEach(([a, b]) => { g.fillStyle = '#795548'; g.fillRect(a, GO.cliffY, b - a, H); g.fillStyle = '#43a047'; g.fillRect(a, GO.cliffY - 8, b - a, 12); });
    g.beginPath(); T.isl.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fillStyle = T.S.soil; g.fill();
    g.strokeStyle = T.S.top; g.lineWidth = 10; g.beginPath(); T.isl.slice(1, -1).forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke();
    g.fillStyle = '#111'; g.fillRect(T.hx - 14, T.hy, 28, 24);
    g.fillStyle = '#eee'; g.fillRect(T.hx + 10, T.hy - 110, 4, 110); g.fillStyle = '#e53935'; g.beginPath(); g.moveTo(T.hx + 14, T.hy - 108); g.lineTo(T.hx + 62, T.hy - 94); g.lineTo(T.hx + 14, T.hy - 80); g.fill();
    const bars = [];
    [0, 1].forEach(side => {
      const B = s.gb[side], [tx, ty] = GO.tee[side], dir = side ? -1 : 1, col = o.hex[side];
      g.fillStyle = col; g.fillRect(tx - dir * 36 - 10, ty - 72, 20, 64); circ(g, tx - dir * 36, ty - 84, 13, '#f2c9a0', '#0006', 3);
      let ph = B.ph, lock = B.lock, p0 = B.p0;
      if (side === o.me && o.hold && ph === 'aim' && o.downAt >= B.a0) { ph = 'pow'; lock = goAng(o.downAt, B.a0); p0 = o.downAt; }   // a saját gomb azonnal látszik
      if (side === o.me && o.hold === false && ph === 'pow' && o.upAt > p0) ph = 'shot';
      if (ph === 'aim' || ph === 'pow') {
        const a = (ph === 'aim' ? goAng(Math.max(t, B.a0), B.a0) : lock) * Math.PI / 180, len = 130, ex = tx + dir * Math.cos(a) * len, ey = ty - Math.sin(a) * len;
        g.strokeStyle = ph === 'aim' ? '#fff' : '#ffeb3b'; g.lineWidth = 9; g.lineCap = 'round'; g.setLineDash(ph === 'aim' ? [14, 10] : []); g.beginPath(); g.moveTo(tx, ty); g.lineTo(ex, ey); g.stroke(); g.setLineDash([]);
        circ(g, ex, ey, 11, ph === 'aim' ? '#fff' : '#ffeb3b', '#0008', 3);
        if (ph === 'pow') bars.push([side, (goPow(t, p0) - GO.powMin) / (GO.powMax - GO.powMin)]);
      }
      const fd = B.ph === 'fly' ? Math.min(dt, .12) : 0;
      const [x, y] = sm('g' + side, B.x + (B.vx || 0) * fd, B.y + (B.vy || 0) * fd + GO.g * fd * fd / 2);
      if (ph !== 'in' && ph !== 'wait') circ(g, x, y, GO.br + 2, '#fff', col, 4);
    });
    reset();
    for (const [side, pw] of bars) { const left = (side === 0) !== flip, bx0 = left ? 24 : W - 264;      // erőmérő
      g.fillStyle = '#000a'; g.fillRect(bx0 - 4, 196, 248, 46);
      const gr = g.createLinearGradient(bx0, 0, bx0 + 240, 0); gr.addColorStop(0, '#66bb6a'); gr.addColorStop(.6, '#ffeb3b'); gr.addColorStop(1, '#e53935'); g.fillStyle = gr; g.fillRect(bx0, 200, 240 * pw, 38); }
    [0, 1].forEach(side => { const left = (side === 0) !== flip; label(g, nm(o, side), left ? 96 : W - 96, 400, '#fff', 32); });
    if (T.v) label(g, T.S.n, W / 2, 680, '#fff', 30);
    if (s.ev && t - s.ev.t < 1200) { const m = { hole: 'BETALÁLT! ⛳' }[s.ev.k]; if (m) label(g, (s.ev.side === o.me ? '' : nm(o, s.ev.side) + ': ') + m, W / 2, 250, '#ffeb3b', 48); }
  }

  root.KoronaParbaj = { Sim, Match, STEP, draw, SIZE, DUR, WIN, goAng, goPow, _KU: KU, _GO: GO, _goHole: goHole };
})(typeof window !== 'undefined' ? window : globalThis);
