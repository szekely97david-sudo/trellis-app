/* A KORONA ÁRA — játékvezető (a tableten fut). Egyetlen hiteles állapot; a telefonok csak műveleteket küldenek.
   publicView(): ami bárkinek látható. privateView(pid): csak az adott játékosé. */
(function (root) {
  'use strict';
  const E = root.KoronaEngine;

  const COLORS = [
    { hex: '#e53935', name: 'Piros', icon: '🦊' }, { hex: '#1e88e5', name: 'Kék', icon: '🐳' },
    { hex: '#43a047', name: 'Zöld', icon: '🐸' }, { hex: '#fdd835', name: 'Sárga', icon: '🐝' },
    { hex: '#b05bd6', name: 'Lila', icon: '🦄' }, { hex: '#fb8c00', name: 'Narancs', icon: '🦁' },
    { hex: '#00bfa5', name: 'Türkiz', icon: '🦉' }, { hex: '#f06292', name: 'Rózsaszín', icon: '🦩' },
  ];
  const SIDES = ['Észak', 'Kelet', 'Dél', 'Nyugat'];
  const T = { secret: 60, mgIntro: 16, minigame: 60, mgResult: 6, tax: 35, taxResult: 9, tips: 20, treasuryResult: 9,
              council: 12, planning: 75, siege: 26, results: 16, vote: 15, voteResult: 7, draw: 9 };
  const MG = {
    szinkaosz:   { name: 'Színkáosz', target: 250, intro: 'Következik a Színkáosz! Érintsd meg a kért színt. Figyelj: néha a felirat jelentése, néha a betű színe a feladat. A végén a gombok is ugrálnak. Hiba esetén pontlevonás.' },
    szallitmany: { name: 'Hibás szállítmány', target: 200, intro: 'Következik a Hibás szállítmány! A rácsban egyetlen jel más, mint a többi. Találd meg minél gyorsabban. A rács egyre nagyobb lesz.' },
    futar:       { name: 'Királyi futár', target: 150, intro: 'Következik a Királyi futár! Egy útvonal villan fel a rácson. Jegyezd meg, és érintsd vissza a mezőket sorrendben. Az útvonal egyre hosszabb.' },
    kovacs:      { name: 'Kovácsmester', target: 230, intro: 'Következik a Kovácsmester! A fehér mutató ide-oda szalad. Üss, amikor a zöld sávban van. Mellé ütés után 1 másodpercig nem üthetsz.' },
  };
  // párbajok: minden körben a minijáték után, a rangsor szerinti párokban (1–2, 3–4…). Egygombos játékok.
  // A párbaj a tableten fut (közös képernyő), a két játékos telefonja egy-egy nagy gomb. A párok egymás után jönnek.
  const DUELS = {
    hoki:  { name: 'Léghoki', icon: '🏒' },
    kupa:  { name: 'Flipperes kupadobás', icon: '🥤' },
    foci:  { name: 'Foci', icon: '⚽' },
    golf:  { name: 'Golf', icon: '⛳' },
  };
  const ROUND_PLAN = [{ mg: 'szinkaosz', duel: 'hoki', ev: 'duel' }, { mg: 'szallitmany', duel: 'foci', ev: 'treasury' }, { mg: 'futar', duel: 'kupa', ev: 'duel' }, { mg: 'kovacs', duel: 'golf', ev: 'treasury' }];

  // ---------- küldetések ----------
  const MISSIONS = [
    { id: 'kapzsi', name: 'Kapzsi', text: 'Hozz ki a kincstárból legalább 180 G-t.', gold: 100, ev: 'treasury', check: c => c.tr && c.tr.gain >= 180 },
    { id: 'megfontolt', name: 'Megfontolt', text: 'Szerezz legalább 100 G-t a kincstárból úgy, hogy legfeljebb 16%-os veszélynél szállsz ki.', gold: 70, ev: 'treasury', check: c => c.tr && c.tr.gain >= 100 && c.tr.risk <= 0.16 },
    { id: 'vakmero', name: 'Vakmerő', text: 'Légy az utolsó sikeres kiszálló a kincstárból, legalább 120 G-vel.', gold: 100, ev: 'treasury', check: c => c.tr && c.tr.lastExit && c.tr.gain >= 120 },
    { id: 'onfelaldozo', name: 'Önfeláldozó', text: 'Ragadj bent a kincstárban, és ne essen el a várad.', gold: 0, ev: 'treasury', check: c => c.tr && c.tr.stuck && c.noBreach },
    { id: 'parbajhos', name: 'Párbajhős', text: 'Nyerd meg ebben a körben a minipárbajodat (a kétszemélyes meccset a minijáték után).', gold: 80, check: c => c.duelWon },
    { id: 'hosszu', name: 'Rendíthetetlen', text: 'Nyerd meg a minipárbajodat (a kétszemélyes meccset a minijáték után), és ne essen el a várad.', gold: 100, check: c => c.duelWon && c.noBreach },
    { id: 'latnok', name: 'Jó szimat', text: 'Mindkét tipped legyen helyes ebben a körben.', gold: 80, check: c => c.tipsCorrect >= 2 },
    { id: 'hodito', name: 'Hódító', text: 'Legalább 2 katonád jusson be egy ellenfél várába.', gold: 100, minRound: 2, check: c => c.sentSurvivors >= 2 },
    { id: 'portyazo', name: 'Gazdag portyázó', text: 'Rabolj legalább 120 G-t, és maradjon legalább 1 védőd otthon. (Egy bejutott katona 100 G-t hoz, ha van mit elvinni: 2 katona elég.)', gold: 100, minRound: 2, check: c => c.lootGain >= 120 && c.defLeft >= 1 },
    { id: 'meztelen', name: 'Meztelen vár', text: 'Egyik oldalon se legyen falad, és ne essen el a várad.', gold: 80, minRound: 2, check: c => c.noWalls && c.noBreach },
    { id: 'kardmester', name: 'Kard mestere', text: 'Ne legyen egyetlen íjászod sem, és ne essen el a várad.', gold: 90, check: c => c.noArchers && c.noBreach },
    { id: 'utolso', name: 'Utolsó emberig', text: 'Ne essen el a várad, és legfeljebb 1 védőd maradjon életben.', gold: 100, check: c => c.noBreach && c.defLeft <= 1 },
    { id: 'bevehetetlen', name: 'Bevehetetlen erőd', text: 'Legalább 3 oldalon legyen falad, és ne essen el a várad.', gold: 100, minRound: 3, check: c => c.wallSides >= 3 && c.noBreach },
    { id: 'nyilzapor', name: 'Nyílzápor', text: 'Védő íjászaid lőjenek le legalább 4 támadót, és legfeljebb 1 íjászod vesszen oda.', gold: 80, check: c => c.archerKills >= 4 && c.archerLoss <= 1 },
    { id: 'mindent', name: 'Mindent vagy semmit', text: 'Küldd támadni a sereged legalább felét (min. 2 katona), és ne essen el a várad.', gold: 100, minRound: 2, check: c => c.sentTotal >= 2 && c.sentTotal * 2 >= c.armyStart && c.noBreach },
    { id: 'kiralyvadasz', name: 'Királyvadász', text: 'Legalább 1 katonád jusson be az élen álló játékos várába.', gold: 100, minRound: 2, leaderHunt: true, check: c => c.hitLeader },
  ];
  const MISSION_BY_ID = Object.fromEntries(MISSIONS.map(m => [m.id, m]));

  // ---------- Árnyéktanács ----------
  // 2026-12-19 (Dávid): régen soha senki nem fogadta el. Most minden lap ingyenes, és a mindenkit sújtó lap az elfogadót NEM sújtja.
  const COUNCIL = {
    global: [
      { id: 'wealthTax', name: 'Rendkívüli vagyonadó', text: 'Mindenki MÁS elveszti aranya egy részét: az élen álló 50%-ot, a második 30%-ot, a többiek 20%-ot. Téged nem érint.', cost: 0 },
      { id: 'plague', name: 'Fekete járvány', text: 'Mindenki MÁS elveszti katonái felét, az élen álló kétharmadát. Téged nem érint.', cost: 0 },
      { id: 'fire', name: 'Tűzvész', text: 'Mindenki MÁS falai egy szintet romlanak. A tieid maradnak.', cost: 0 },
      { id: 'strike', name: 'Kovácssztrájk', text: 'Ebben a körben mindenki MÁSNAK 20 G-vel drágább minden katona. Neked nem.', cost: 0 },
      { id: 'famine', name: 'Éhínség', text: 'Mindenki MÁS katonánként 10 G-t veszít (legfeljebb 100 G-t). Téged nem érint.', cost: 0 },
      { id: 'invasion', name: 'Invázió', text: 'Mindenki MÁS várára 25%-kal több gépi támadó érkezik. A tiédre nem.', cost: 0 },
    ],
    targeted: [
      { id: 'bandits', name: 'Rablóbandák', text: 'A célpontra másfélszer annyi gépi támadó jön.', cost: 0 },
      { id: 'sabotage', name: 'Szabotőrök', text: 'A célpont legerősebb fala egy szintet romlik.', cost: 0, needWall: true },
      { id: 'fine', name: 'Pénzbírság', text: 'A célpont legfeljebb 100 G-t veszít.', cost: 0 },
      { id: 'gates', name: 'Zárt kapuk', text: 'A célpont ebben a körben nem küldhet ki katonát: se támadni, se támogatni.', cost: 0 },
      { id: 'embargo', name: 'Embargó', text: 'A célpont ebben a körben legfeljebb 3 katonát vehet.', cost: 0 },
    ],
    positive: [
      { id: 'halfWalls', name: 'Féláras falak', text: 'Ebben a körben minden fal fél áron épül — mindenkinek, NEKED IS.', cost: 0 },
      { id: 'feast', name: 'Fosztogatók ünnepe', text: 'Ebben a körben minden bejutott emberi katona +30 G zsákmányt visz — a tieid is, de az ellenfeleidé is.', cost: 0 },
      { id: 'mercy', name: 'Királyi kegyelem', text: 'Mindenki — TE IS! — visszakap 2 várpontot (legfeljebb 10-ig).', cost: 0, needHurt: true },
    ],
  };

  function now() { return Date.now(); }
  const HELP = new Proxy({}, { get: (_, k) => root.KoronaHelp[k] });   // a help.js akár később is betöltődhet
  // ezekben a fázisokban ketyeg óra; minden más fázisból a tabletes lép tovább
  const TIMED = ['secret', 'minigame', 'treasury'];
  // Poénok a narrátornak: körönként legfeljebb 2, és egyik sem hangzik el kétszer egy játékban. {n} = játékos neve
  // (a név után sosem jön rag, így bármilyen névvel helyes). Részben a Gemini ötletei (_gemini_narracio/LELET-gemini.md).
  const QUIPS = {
    // fázisok elejére (körönként legfeljebb 1)
    secret: ['Takarjátok el a telefont! Most még a szomszéd se lássa, miben sántikáltok, főleg ha ő a házastársatok!',
      'Titkos küldetés: a pókerarcot most vegyétek elő, a bejgli várhat.'],
    treasury: ['Most kiderül, kinek vannak kötélből az idegei, és ki szalad ki már az első csilingelésre!',
      'A kincstárnok elfordult egy pillanatra. Ki mer tovább maradni?'],
    planning: ['Karácsony van, szeretet van… de a szomszéd aranya azért csillog!',
      'Nyugodtan gondolkodjatok: amíg a haditanács ülésezik, szabad még egy szelet bejglit venni.',
      'A krónikás már hegyezi a lúdtollát, a katonák meg fáznak a barakkban.',
      'Hallom a gyanús kuncogást… valaki itt nagyon készül egy baráti ostromra!'],
    duel: ['Két várúr, egy gomb, zéró kegyelem. A meccs végén azért még megosztozhattok a mézeskalácson!',
      'Párbaj! A vesztes viszi ki a szemetet. Na jó, ez nem szabály… csak javaslat.'],
    council_quiet: ['Úgy látszik, még az összeesküvők is elmentek töltött káposztáért.'],
    tr_closed: ['Aki bent maradt, annak idén a Jézuska hoz aranyat, mert a kincstár bezárt.'],
    tr_allout: ['Ilyen óvatos várurakat még a királyi kincstárnok sem látott!'],
    vote_yes: ['Úgy látszik, még nem fogyott el a töltött káposzta!'],
    // az eredményhirdetésben, névvel
    held: ['A várkapitány ma nyugodtan eheti a bejglit!', 'A falak kitartottak, mint a nagymama bejglijében a mákos töltelék.', 'Az ostromlók hazamehetnek forralt borozni.',
      'Egy ostromló sem jutott be a vacsoraasztalig: a töltött káposzta biztonságban van.', 'A falak állnak, a korona biztonságban. Most már tényleg jár egy bögre forralt bor!'],
    failAtk: ['{n} serege elindult hódítani… most a tábori konyhán kérnek egy kis forró teát.', '{n} katonái úgy rohamoztak, mint a rokonok a hidegtálra, csak éppen nem jutottak oda.',
      '{n} hódító serege végül csak városnézésig jutott, hazafelé már a forralt bor illata tartotta bennük a lelket.'],
    bigLoot: ['{n} úgy hordta haza az aranyat, mint gyerek a szaloncukrot a fáról: senki nem látta, de mind eltűnt.', '{n} zsákja ma gyanúsan nehéz. A Jézuska is megnézi kétszer, mit hozott.',
      '{n} csapatai udvariasan bekopogtak a szomszédba, aztán elvitték a családi ezüstöt is!'],
    breached: ['{n}, a falaidon most több a lyuk, mint a nagyi horgolt terítőjén.', '{n} vára ma nyitott ház volt. Mindenki bejött, csak éppen bejgli nem maradt.'],
    heroDef: ['{n} vára állt, mint a karácsonyfa a nappali sarkában: kicsit ferdén, de állt.', '{n} falairól úgy pattantak vissza a támadók, mint a gyerekek az ajtóról, amíg bent díszítenek.',
      '{n} vára ma bevehetetlen volt! A támadók még a lábtörlőig sem jutottak el.'],
    last: ['{n}, ne csüggedj: a legszebb ajándékot mindig a végére hagyják.', '{n}, ne búsulj! A legjobb karácsonyi meglepetések mindig az utolsó pillanatban bújnak elő a fa alól.'],
    leader: ['{n} most olyan magasan ül a trónon, hogy lassan a csillagszórót is ő gyújtja meg a fa tetején!', '{n} vezet. Tisztelt várurak, nem mondok semmit, de egy kis szomszédi látogatás néha csodát tesz!'],
    rich: ['{n} ládájában annyi az arany, hogy már nem fér be tőle a bejgli a spájzba!'],
    support: ['{n} igazi karácsonyi angyal volt: a katonái nemcsak meglátogatták a szomszédot, rendet is raktak a falon!'],
    // Végvári csata
    vvKeep: ['{n} úgy beköltözött a Fellegvárba, mint aki karácsonyi ebéd után elsőként foglalja le a kanapét.'],
    vvFlips: ['A Fellegvár ma többször cserélt gazdát, mint a távirányító a nappaliban.'],
    vvComeback: ['{n} a minijátékokban még csak bemelegített, most viszont úgy söpört végig a térképen, mint a hóeke!'],
    vvRaid: ['{n} katonái bekopogtak a szomszéd fővárába, és nem csak egy szelet bejgliért.'],
  };

  class GameMaster {
    constructor(opts = {}) {
      this.cfg = { ...E.CONFIG, ...(opts.cfg || {}) };
      this.speed = opts.speed || 1;
      this.seed = opts.seed ?? (Math.random() * 2 ** 31) | 0;
      this.r = E.makeRng(this.seed);
      this.onChange = opts.onChange || (() => {});
      this.hasClip = opts.hasClip || null;   // (id) => van-e ilyen felvett hangfájl; a tablet adja meg (nevek)
      this.G = { phase: 'lobby', round: 0, maxRounds: 4, bonusAsked: false, deadline: null, players: [], narr: { seq: 0, text: '', parts: [] }, ann: [], history: [], seen: {}, help: null, brief: false, introStep: 0 };
      this.R = null;
      this.narrSeq = 0;
    }
    // ---------- segédek ----------
    P(id) { return this.G.players.find(p => p.id === id); }
    byToken(t) { return this.G.players.find(p => p.token === t); }
    active() { return this.G.players; }
    say(text) {
      const clean = t => t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\uFE0F?/gu, '').replace(/ +([,.])/g, '$1').replace(/  +/g, ' ');
      const parts = Array.isArray(text) ? text.filter(Boolean).map(p => ({ id: p.id || null, text: clean(p.say) })) : [{ id: null, text: clean(text) }];
      if (!parts.length) return;
      this.G.narr = { seq: ++this.narrSeq, text: parts.map(p => p.text).join(' '), parts };
    }
    // állandó narráció a súgóból: első alkalommal a hosszabb, később a rövidebb szöveg
    narrate(key, extra) {
      const h = HELP.PHASE[key], G = this.G; G.help = key;
      if (!h) return;
      const first = !G.seen[key]; G.seen[key] = 1;
      const n = first ? (h.first || h.short) : h.short;
      const parts = [n, ...(extra || [])].filter(Boolean);
      if (parts.length) this.say(parts);
    }
    setDeadline(sec) { this.G.phaseStart = now(); this.G.deadline = sec == null ? null : now() + Math.round(sec * 1000 / this.speed); }
    changed() { this.onChange(); }
    name(id) { return this.P(id)?.name || '?'; }
    ranks() { return E.ranks(this.G.players); }
    leaderId(excl) { const c = this.G.players.filter(p => p.id !== excl).sort((a, b) => b.vp - a.vp || this.r() - .5); return c[0]?.id; }
    roundInfo(round) { return round <= 4 ? ROUND_PLAN[round - 1] : this.G.bonusPlan; }

    // ---------- műveletek ----------
    handle(token, a) {
      const G = this.G;
      if (a.type === 'hello') return this.changed();
      if (a.type === 'join') return this.join(token, a);
      if (a.type === 'leave' && G.phase === 'lobby') { G.players = G.players.filter(q => q.token !== token); return this.changed(); }   // lobbyban kiléphet
      if (a.type === 'rename' && G.phase === 'lobby') { const q = this.byToken(token); if (q) { const n = this.lobbyName(a.name, q); q.name = n.name; q.renamed = n.renamed; q.color = this.lobbyColor(a.color, q); } return this.changed(); }
      if (a.type?.startsWith('host_')) return token === 'host' ? this.hostAction(a) : undefined;   // csak a tablet
      const p = this.byToken(token); if (!p) return;
      const wasOff = !p.connected; p.connected = true; p.lastSeen = now();
      if (a.type === 'ping') { if (wasOff) this.changed(); return; }
      // lejárt fázis: előbb lezárjuk, a késve érkező döntés már nem számít
      if (G.deadline && now() >= G.deadline) { this.tick(); }
      const R = this.R;
      if (G.brief && ['activate', 'offer', 'prophecy', 'decoy', 'exit'].includes(a.type)) return;
      switch (a.type) {
        case 'activate':
          if (G.phase !== 'secret') return;
          if (a.card == null) { R.missionAct[p.id] = null; break; }
          if (p.hand.includes(a.card) && this.canActivate(a.card)) R.missionAct[p.id] = a.card;
          break;
        case 'offer': {
          if (G.phase !== 'secret' || !R.offers[p.id]) return;
          const o = R.offers[p.id];
          o.decided = true; o.accept = !!a.accept;
          if (o.kind === 'targeted' && a.target && a.target !== p.id && this.P(a.target)) o.target = a.target;
          break; }
        case 'prophecy':   // jóslat: ki szenvedi el a legtöbb betörést? (mindenki, kivéve a célzott levél gazdáját)
          if (G.phase !== 'secret' || R.offers[p.id]?.kind === 'targeted') return;
          R.prophecy[p.id] = a.target && a.target !== p.id && this.P(a.target) ? a.target : null; break;
        case 'decoy':      // az ál-levél gombjai: nincs hatásuk, csak hogy a képernyő ugyanúgy nézzen ki
          if (G.phase !== 'secret' || R.offers[p.id]) return;
          R.decoy[p.id] = !!a.accept; break;
        case 'mgProgress':
          if (G.phase !== 'minigame' || R.mgScores[p.id] != null) return;
          R.mgPartial[p.id] = Math.floor(+a.score || 0); return;   // a legutóbbi részpont számít (a hibapont-levonás is)
        case 'mgScore':
          if (G.phase !== 'minigame' || R.mgScores[p.id] != null) return;
          R.mgScores[p.id] = Math.floor(+a.score || 0); R.ready.add(p.id); break;   // a telefon újratöltéskor a részpontról folytat, így a végső pont már tartalmazza
        case 'tax':
          if (G.phase !== 'tax') return;
          R.taxPay[p.id] = Math.max(0, Math.min(p.gold, Math.floor(+a.amount || 0))); R.ready.add(p.id); break;
        case 'tip':
          if (G.phase !== 'tips' || ![0, 1].includes(a.q)) return;
          if (a.target === p.id) return;
          (R.tips[p.id] ||= [null, null])[a.q] = a.target && this.P(a.target) ? a.target : null; break;
        case 'exit':
          if (G.phase !== 'treasury' || !R.tr.open || R.tr.exits[p.id] != null) return;
          R.tr.exits[p.id] = { tick: R.tr.tick, gain: R.tr.tick * this.cfg.treasuryStep, risk: this.cfg.treasuryP[R.tr.tick] ?? 1, at: now() };
          if (this.active().every(q => R.tr.exits[q.id] != null)) this.endTreasury();
          break;
        case 'plan':
          if (G.phase !== 'planning') return;
          if (JSON.stringify(R.plans[p.id]) !== JSON.stringify(a.plan)) R.ready.delete(p.id);   // módosított terv = nincs kész
          R.plans[p.id] = a.plan; break;
        case 'vote':
          if (G.phase !== 'vote') return;
          R.votes[p.id] = !!a.yes; R.ready.add(p.id); break;   // a szavazat egyben „kész”
        case 'ready':
          if (!['secret', 'tax', 'tips', 'tips_result', 'planning', 'vote', 'mg_result', 'tax_result', 'treasury_result', 'results', 'siege', 'duel_result', 'vegvar_result'].includes(G.phase)) return;
          if (G.phase === 'secret' && G.brief) return;   // az óra indulása előtt még nem lehet kész
          R.ready.add(p.id); break;
        default: return;
      }
      if (R && R.ready && G.phase === 'minigame' && this.active().every(q => R.ready.has(q.id))) return this.advance();
      // titkos fázis: ha minden ember megnyomta a Kész gombot, nem kell kivárni az órát (2026-12-19)
      if (R && R.ready && G.phase === 'secret' && !G.brief && this.active().every(q => q.isBot || R.ready.has(q.id))) return this.advance();
      this.changed();
    }
    join(token, a) {
      const G = this.G;
      let p = this.byToken(token);
      if (p) { p.connected = true; return this.changed(); }       // visszacsatlakozás
      if (G.phase !== 'lobby' || G.players.length >= 8) return;
      const n = this.lobbyName(a.name), np = this.newPlayer(token, n.name, this.lobbyColor(a.color), false);
      np.renamed = n.renamed; G.players.push(np);
      this.changed();
    }
    // név: egyedi legyen (azonos névnél számot kap — a telefon megmondja, miért); self: a saját régi neve nem ütközik
    lobbyName(raw, self) {
      const base = String(raw || '').trim().slice(0, 14) || 'Játékos'; let name = base, k = 1;
      while (this.G.players.some(q => q !== self && q.name.toLowerCase() === name.toLowerCase())) name = base.slice(0, 12) + ' ' + (++k);
      return { name, renamed: name !== base };
    }
    lobbyColor(c, self) {
      c = +c; const used = x => this.G.players.some(q => q !== self && q.color === x);
      return c >= 0 && c < 8 && !used(c) ? c : (self && !used(self.color) ? self.color : [0, 1, 2, 3, 4, 5, 6, 7].find(x => !used(x)));
    }
    newPlayer(token, name, color, isBot) {
      const c = this.cfg;
      return { id: 'p' + (this.G.players.length + 1) + '_' + Math.floor(this.r() * 1e6), token, name, color, isBot, skill: isBot ? .3 + this.r() * .5 : null,
        connected: true, lastSeen: now(), gold: c.startGold, hp: c.startHp, walls: [0, 0, 0, 0], a: c.startArchers, s: c.startSwords, vp: 0,
        hand: [], missionsDone: [], stats: { loot: 0, lootLost: 0, taxPaid: 0, treasury: 0, bestExit: 0, kills: 0, held: 0, duelsWon: 0, mgSum: 0 }, lastIncome: 0, msgs: [] };
    }
    hostAction(a) {
      const G = this.G;
      if (a.type === 'host_addBot' && G.phase === 'lobby' && G.players.length < 8) {
        const names = ['Mátyás', 'Ilona', 'Botond', 'Réka', 'Kende', 'Emese', 'Zsolt', 'Csenge'];
        const name = names.find(n => !G.players.some(p => p.name.startsWith(n))) || 'Bot';
        const color = [0, 1, 2, 3, 4, 5, 6, 7].find(c => !G.players.some(q => q.color === c));
        G.players.push(this.newPlayer('bot-' + this.r(), name + ' 🤖', color, true));
      }
      if (a.type === 'host_duelResult' && G.phase === 'duel') return this.duelResult(a);
      if (a.type === 'host_vvRush' && G.phase === 'vegvar' && this.R.vv?.running && !this.R.vv.rushSaid) { this.R.vv.rushSaid = true; this.say([HELP.OUTCOME.vegvar_rush]); return this.changed(); }
      if (a.type === 'host_vvResult' && G.phase === 'vegvar' && this.R.vv?.running) return this.vvResult(a.res);
      if (a.type === 'host_kick' && G.phase === 'lobby') G.players = G.players.filter(p => p.id !== a.id);
      if (a.type === 'host_start' && G.phase === 'lobby' && G.players.length >= 2) { this.setupGame(); this.enter('intro'); return; }
      if (a.type === 'host_next') {
        if (G.phase === 'intro' && G.introStep < HELP.INTRO.length - 1) { G.introStep++; const s = HELP.INTRO[G.introStep]; this.say([s]); return this.changed(); }
        if (G.brief) return this.startTimed();
        if (G.phase === 'duel') return this.duelNext();
        if (G.phase === 'vegvar') {   // futó csata: a tablet zárja le az eddigi állással (első nyomás); ha 3 mp múlva sem zárta le, a mentett állásból
          const V = this.R.vv; if (!V.running) return;
          if (!V.stopReq) { V.stopReq = now(); return this.changed(); }
          // ismételt lezárás (ha a tablet-szimuláció nem zárta le): csak a mentett állás számít, új gépi csata nem
          if (now() - V.stopReq < 3000) return;
          const S = root.KoronaVegvar; if (!S) return;
          return this.vvResult(new S.Sim({ players: V.players, startAt: V.startAt, dur: V.dur, state: V.state || null }).result());
        }
        if (G.phase === 'siege' && (G.siegeStep || 0) < 3) { G.siegeStep++; this.say([HELP.SIEGE_STEP[G.siegeStep]]); return this.changed(); }
        return this.advance();
      }
      this.changed();
    }

    // a briefing után a tabletes indítja az órát
    startTimed() {
      const G = this.G, R = this.R; G.brief = false;
      if (G.phase === 'secret') this.setDeadline(T.secret);
      if (G.phase === 'treasury') { R.tr.nextTickAt = now() + 4000 / this.speed; R.tr.startAt = now(); this.setDeadline(null); }
      if (G.phase === 'duel') { const D = R.duel; D.running = true; D.startAt = now() + 3500; G.phaseStart = now(); this.say([HELP.BRIEF_START.duel]); return this.changed(); }
      if (G.phase === 'vegvar') { const V = R.vv; V.running = true; V.startAt = now() + 3000; V.endAt = V.startAt + V.dur; G.phaseStart = now(); G.deadline = V.endAt; this.say([HELP.BRIEF_START.vegvar]); return this.changed(); }
      this.say([HELP.BRIEF_START[G.phase], ...(G.phase === 'treasury' ? this.quipPart('treasury') : [])]);
      this.changed();
    }

    // ---------- játék indítása ----------
    setupGame() {
      const ids = this.G.players.map(p => p.id);
      // Árnyéktanács-kiosztás a 2–4. körre: körönként 3 különböző ember, mindenki legalább egyszer (ha lehet)
      const per = Math.min(3, ids.length);
      for (let tries = 0; tries < 500; tries++) {
        let pool = this.r.shuffle(ids);
        while (pool.length < per * 3) pool.push(this.r.pick(ids));
        pool = pool.slice(0, per * 3);
        const rounds = [pool.slice(0, per), pool.slice(per, 2 * per), pool.slice(2 * per)];
        if (rounds.every(x => new Set(x).size === x.length)) { this.councilTable = { 2: rounds[0], 3: rounds[1], 4: rounds[2] }; break; }
      }
      this.G.councilCount = {}; ids.forEach(id => this.G.councilCount[id] = 0);
    }

    // ---------- fázisok ----------
    advance() {
      const G = this.G, ev = G.round ? this.roundInfo(G.round).ev : null;
      const seq = {
        intro: () => this.startRound(1),
        secret: () => this.enter('mg_intro'),
        mg_intro: () => this.enter('minigame'),
        minigame: () => this.enter('mg_result'),
        mg_result: () => this.enter('duel'),
        duel: () => this.enter('duel_result'),
        duel_result: () => this.enter(ev === 'treasury' ? 'tips' : 'council'),
        tax: () => this.enter('tax_result'),
        tax_result: () => this.enter('tips'),
        tips: () => { if (ev === 'tax') { this.scoreTaxTips(); this.enter('tips_result'); } else this.enter('treasury'); },
        tips_result: () => this.enter('council'),
        treasury: () => this.endTreasury(true),
        treasury_result: () => this.enter('council'),
        council: () => this.enter(this.vvOn() ? 'vegvar' : 'planning'),
        vegvar: () => {},                       // a csata végét a tablet jelenti (host_vvResult)
        vegvar_result: () => this.enter('planning'),
        planning: () => this.enter('siege'),
        siege: () => this.enter('results'),
        results: () => this.afterRound(),
        vote: () => this.enter('vote_result'),
        vote_result: () => this.R.voteYes ? this.enter('draw') : this.enter('final'),
        draw: () => this.startRound(5),
      };
      (seq[G.phase] || (() => {}))();
    }
    afterRound() {
      const G = this.G;
      if (G.round < 4) return this.startRound(G.round + 1);
      if (G.round === 4 && !G.bonusAsked) { G.bonusAsked = true; return this.enter('vote'); }
      this.enter('final');
    }
    startRound(n) {
      const G = this.G;
      G.round = n; G.maxRounds = Math.max(G.maxRounds, n);
      const info = this.roundInfo(n);
      this.R = { mg: info.mg, ev: info.ev, duelGame: info.duel, ready: new Set(), missionAct: {}, offers: {}, prophecy: {}, decoy: {}, mgPartial: {}, mgScores: {}, taxPay: {}, tips: {}, plans: {}, votes: {},
                 mods: {}, effects: [], freeUnits: {}, ctx: {}, priv: {} };
      G.ann = [];
      this.drawMissions();
      this.setupCouncil();
      this.enter('secret');
    }
    enter(phase) {
      const G = this.G, R = this.R;
      G.phase = phase; G.brief = false; G.help = HELP.PHASE[phase] ? phase : null;
      if (R) R.ready = new Set();
      const ev = R?.ev;
      switch (phase) {
        case 'intro':
          G.introStep = 0; G.help = 'intro'; this.say([HELP.INTRO[0]]);
          break;
        case 'secret': {
          const hasCouncil = G.round >= this.cfg.scFromRound;
          G.brief = true; this.narrate(hasCouncil ? 'secret_letter' : 'secret', G.round >= 2 ? this.quipPart('secret') : []);
          break; }
        case 'mg_intro': this.narrate('mg_intro', [HELP.PHASE['mg_' + R.mg]]); break;
        case 'minigame': R.mgSeed = Math.floor(this.r() * 1e9); R.mgStart = now() + 4500; this.G.phaseStart = now(); this.G.deadline = R.mgStart + Math.round(T.minigame * 1000 / this.speed) + 4000; this.narrate('minigame'); break;
        case 'mg_result': {
          for (const p of this.active()) R.mgScores[p.id] = R.mgScores[p.id] ?? R.mgPartial[p.id] ?? (p.isBot ? Math.round(MG[R.mg].target * Math.min(1, p.skill + (this.r() - .5) * .2)) : 0);
          // 2026-12-19: a bónusz a pontszám arányában jár; a mérce a kör legjobbja (ha a célpontszám fölé ment), így aki
          // kétszer annyi pontot ér el, az kétszer annyi bónuszt kap (régen a célpontszámnál megállt, és mindenki ugyanannyit kapott)
          R.mgScale = Math.max(MG[R.mg].target, ...this.active().map(p => R.mgScores[p.id] || 0));
          for (const p of this.active()) {
            const raw = R.mgScores[p.id];
            const inc = this.cfg.baseIncome + Math.floor(this.cfg.skillIncomeMax * Math.max(0, Math.min(1, raw / R.mgScale)));
            p.gold += inc; p.lastIncome = inc;
            p.stats.mgSum = (p.stats.mgSum || 0) + Math.max(0, Math.min(1, raw / MG[R.mg].target));   // a Végvári csata felzárkóztatásához
          }
          const best = this.active().slice().sort((a, b) => R.mgScores[b.id] - R.mgScores[a.id])[0];
          this.narrate('mg_result');
          break; }
        case 'duel': {
          G.brief = true; this.setupDuel();
          this.narrate('duel', [HELP.PHASE['duel_' + R.duelGame], ...(G.round >= 2 ? this.quipPart('duel') : [])]);
          break; }
        case 'duel_result': this.endDuel(); break;
        case 'tax': {

          const pc = this.cfg.tax.perCap[G.round - 1] || this.cfg.tax.perCap[2];
          R.taxTarget = pc * this.active().length; R.perCap = pc;
          this.narrate('tax');
          break; }
        case 'tax_result': {
          const contrib = {}; this.active().forEach(p => contrib[p.id] = R.taxPay[p.id] ?? (p.isBot ? Math.min(p.gold, Math.round(R.perCap * (.5 + this.r()))) : 0));
          R.taxPay = contrib;
          const ri = Math.min(G.round, 5) - 1;
          const cfg = { ...this.cfg, tax: { perCap: this.cfg.tax.perCap.map((x, i) => i === ri ? R.perCap : x), fine: this.cfg.tax.fine.map((x, i) => i === ri ? (x || 120) : x) } };
          const res = E.resolveTax(this.active(), contrib, G.round, cfg);
          res.players.forEach(q => { const p = this.P(q.id); const before = p.gold; p.gold = q.gold; p.vp = q.vp; p.stats.taxPaid += contrib[p.id]; R.priv[p.id] = { taxLoss: before - q.gold }; });
          R.taxResult = { sum: res.sum, target: res.target, success: res.success };
          if (res.success) this.active().forEach(p => R.freeUnits[p.id] = 1);
          this.say([res.success ? HELP.OUTCOME.tax_ok : HELP.OUTCOME.tax_fail]);
          break; }
        case 'tips': {

          R.tipQs = ev === 'tax'
            ? (G.round >= 3 ? ['Ki fizette a legtöbb adót?', 'Ki fizetett nulla adót?'] : ['Ki fizette a legtöbb adót?', 'Ki fizette a legkevesebb adót?'])
            : ['Ki száll ki elsőként a kincstárból?', 'Ki viszi haza a legtöbb aranyat a kincstárból?'];
          this.narrate(ev === 'tax' ? 'tips_tax' : 'tips_treasury');
          break; }
        case 'treasury': {
          G.brief = true;
          R.tr = { open: true, tick: 0, close: E.drawTreasuryClose(this.r, this.cfg), exits: {}, nextTickAt: now() + 4000 / this.speed, startAt: now() };
          // botok kiszállási terve
          R.botExit = {}; this.active().filter(p => p.isBot).forEach(p => R.botExit[p.id] = this.r.int(3, 9));
          this.narrate('treasury');
          break; }
        case 'treasury_result': break;
        case 'council': this.enterCouncil(); break;
        case 'vegvar': G.brief = true; this.setupVegvar(); this.narrate('vegvar'); break;
        case 'vegvar_result': this.narrate('vegvar_result', this.vvSpeech()); break;
        case 'planning': {

          R.tiers = {}; this.active().forEach(p => R.tiers[p.id] = E.tier(p, this.cfg));
          this.R.ai = E.genAI(this.active(), G.round, this.r, this.cfg, { invasion: R.mods.invasion, invasionEx: R.mods.invasionEx, bandits: R.mods.bandits || [] });
          this.narrate(G.round < this.cfg.pvpFromRound ? 'planning1' : 'planning2', this.quipPart('planning'));
          break; }
        case 'siege': this.runSiege(); G.siegeStep = 0; G.help = 'siege'; this.say([HELP.SIEGE_STEP[0]]); break;
        case 'results': this.announceResults(); G.help = 'results'; break;
        case 'vote': this.narrate('vote'); break;
        case 'tips_result': this.say([HELP.OUTCOME.tips_res]); break;
        case 'vote_result': {
          const humans = this.active().filter(p => !p.isBot), voters = humans.length ? humans : this.active();
          if (!humans.length) voters.forEach(p => R.votes[p.id] ??= this.r() < .5);
          const yes = voters.filter(p => R.votes[p.id]).length, need = Math.floor(voters.length / 2) + 1;
          R.voteYes = yes >= need; R.voteCount = { yes, need };
          this.say([R.voteYes ? HELP.OUTCOME.vote_yes : HELP.OUTCOME.vote_no, ...(R.voteYes ? this.quipPart('vote_yes') : [])]);
          break; }
        case 'draw': {
          const mg = this.r.pick(Object.keys(MG)), duel = this.r.pick(Object.keys(DUELS));
          G.bonusPlan = { mg, duel, ev: 'treasury' };
          this.say([HELP.SPOKEN['draw_mg_' + mg], HELP.SPOKEN['draw_du_' + duel]]);
          break; }
        case 'final': this.finalize(); break;
      }
      if (!TIMED.includes(phase) || G.brief) { if (!(phase === 'council' && G.round < this.cfg.scFromRound)) this.setDeadline(null); }
      if (this.R) this.botsAct(phase);
      this.changed();
    }
    tick() {
      const G = this.G, t = now();
      if (G.phase === 'treasury') {
        const tr = this.R.tr; if (G.brief) return;
        // botok kiszállnak
        for (const p of this.active()) if (p.isBot && tr.exits[p.id] == null && tr.tick >= this.R.botExit[p.id] && tr.open) this.handle(p.token, { type: 'exit' });
        if (G.phase === 'treasury' && t >= tr.nextTickAt) {
          tr.tick++;
          if (tr.tick >= tr.close) { tr.open = false; return this.endTreasury(); }
          tr.nextTickAt += 4000 / this.speed;
          this.changed();
        }
        return;
      }
      // kapcsolat: 15 mp jel nélkül = megszakadt (a telefon 5 mp-enként jelez)
      let flip = false;
      for (const p of G.players) if (!p.isBot && p.connected && t - (p.lastSeen || 0) > 15000) { p.connected = false; flip = true; }
      if (G.deadline && t >= G.deadline) return this.advance();
      if (flip) this.changed();
    }

    // ---------- küldetések ----------
    // Minden körben mindenki KÉT friss kártyát kap, mindkettő ebben a körben teljesíthető; egyet választ (vagy egyiket sem).
    // A ki nem választott kártyák a kör végén elvesznek — így egyszerű elmondani: „két kártya, válassz egyet”.
    eligibleMissions(p) {
      const G = this.G, R = this.R;
      const vps = G.players.map(q => q.vp).sort((a, b) => b - a);
      const leaderGap = (vps[0] || 0) - (vps[1] || 0);
      return MISSIONS.filter(m => !p.missionsDone.includes(m.id)
        && (!m.ev || m.ev === R.ev) && (!m.minRound || m.minRound <= G.round)
        && (!m.leaderHunt || leaderGap >= 15)
        && m.id !== 'kardmester'                                    // a kezdő íjászok mindig védenek: nem teljesíthető
        && !(m.id === 'meztelen' && p.walls.some(w => w > 0))       // falat lebontani nem lehet
        && !(m.id === 'latnok' && R.ev !== 'treasury'));          // tippelés csak a kincstáras körben van
    }
    drawMissions() {
      for (const p of this.active()) {
        const el = this.r.shuffle(this.eligibleMissions(p).slice());
        p.hand = el.slice(0, 2).map(m => m.id);
      }
    }
    canActivate(id) { const m = MISSION_BY_ID[id], R = this.R; return (!m.ev || m.ev === R.ev) && (!m.minRound || m.minRound <= this.G.round); }

    // ---------- Árnyéktanács ----------
    setupCouncil() {
      const G = this.G, R = this.R;
      if (G.round < this.cfg.scFromRound) return;
      let who;
      if (G.round <= 4) who = this.councilTable?.[G.round] || [];
      else { const ids = this.active().map(p => p.id).sort((a, b) => G.councilCount[a] - G.councilCount[b] || this.r() - .5); who = ids.slice(0, Math.min(3, ids.length)); }
      const anyWall = this.active().some(p => p.walls.some(w => w > 0)), anyHurt = this.active().some(p => p.hp < 10);
      const g = this.r.pick(COUNCIL.global.filter(c => !(c.id === 'plague' && G.round < 2)));
      const tList = COUNCIL.targeted.filter(c => !(c.needWall && !anyWall) && !(g.id === 'plague' && c.id === 'bandits') && !(g.id === 'invasion' && c.id === 'bandits') && !(g.id === 'fire' && c.id === 'sabotage'));
      const t = this.r.pick(tList);
      const pos = this.r.pick(COUNCIL.positive.filter(c => !(c.needHurt && !anyHurt)));
      const cards = this.r.shuffle([['global', g], ['targeted', t], ['positive', pos]]);
      who.forEach((id, i) => { const [kind, card] = cards[i]; R.offers[id] = { kind, card: card.id, decided: false, accept: null, target: null }; G.councilCount[id]++; });
    }
    cardDef(o) { return COUNCIL[o.kind].find(c => c.id === o.card); }
    enterCouncil() {
      const G = this.G, R = this.R;
      // időtúllépés: negatív lap -> elfogadva (célpont: az élen álló), pozitív -> elutasítva
      for (const [id, o] of Object.entries(R.offers)) {
        if (!o.decided) o.accept = false;   // aki nem döntött, az nem fogadta el (egyszerű szabály)
        if (o.kind === 'targeted' && !o.target) o.target = this.leaderId(id);
        const c = this.cardDef(o), p = this.P(id);
        if (o.accept && p.gold < c.cost) o.accept = false;
      }
      const eff = [];
      const order = ['global', 'targeted', 'positive'];
      for (const kind of order) for (const [id, o] of Object.entries(R.offers)) {
        if (o.kind !== kind || !o.accept) continue;
        const c = this.cardDef(o);
        if (this.P(id).gold < c.cost) { o.accept = false; continue; }   // az előző lapok után már nincs rá pénze
        this.P(id).gold -= c.cost;
        o.by = id; const e = this.applyCard(o, c);
        if (e && kind === 'global') e.say += ' Aki az ajánlatot elfogadta, azt nem érinti.';
        if (e) { const cl = HELP.SPOKEN['ce_' + c.id]; e.parts = cl ? [...(o.target ? this.nameP(this.name(o.target)) : []), cl] : []; eff.push(e); }
      }
      R.effects = eff.filter(Boolean);
      if (G.round < this.cfg.scFromRound) { this.setDeadline(0.1); return; }
      if (R.effects.length) { G.help = 'council'; this.say([HELP.PHASE.council.first, ...R.effects.flatMap(e => e.parts || [])]); }
      else { G.help = 'council_quiet'; this.say([HELP.PHASE.council_quiet.first, ...this.quipPart('council_quiet')]); }
    }
    applyCard(o, c) {
      const R = this.R, hit = q => !(o.kind === 'global' && o.by && q.id === o.by), all = this.active(), ps = all.filter(hit);   // a mindenkit sújtó lap az elfogadót kihagyja (a rangsor viszont a teljes mezőnyé)
      const setAll = (arr) => arr.forEach(q => Object.assign(this.P(q.id), { gold: q.gold, a: q.a, s: q.s, walls: q.walls, hp: q.hp }));
      const tn = o.target ? this.name(o.target) : '';
      switch (c.id) {
        case 'wealthTax': setAll(E.sc_wealthTax(all, this.cfg).filter(hit)); return { name: c.name, say: 'Rendkívüli vagyonadó! Mindenki aranyat veszít, az élen állók többet.' };
        case 'plague': setAll(E.sc_plague(all, this.r).filter(hit)); return { name: c.name, say: 'Fekete járvány! Mindenki elveszíti a katonái felét, az élen álló pedig a kétharmadát.' };
        case 'fire': setAll(E.sc_fire(ps)); return { name: c.name, say: 'Tűzvész! Minden fal meggyengült: a kőfalból fakerítés lett, a fakerítés pedig leégett.' };
        case 'strike': R.mods.strike = o.by || true; return { name: c.name, say: 'Kovácssztrájk! Ebben a körben minden katona húsz arannyal drágább.' };
        case 'famine': ps.forEach(p => { const q = this.P(p.id); q.gold -= Math.min(q.gold, 100, 10 * (q.a + q.s)); }); return { name: c.name, say: 'Éhínség! Mindenki katonánként tíz aranyat veszít.' };
        case 'invasion': R.mods.invasion = true; R.mods.invasionEx = o.by || null; return { name: c.name, say: 'Invázió! Minden várra a szokásosnál több támadó érkezik.' };
        case 'bandits': (R.mods.bandits ||= []).push(o.target); return { name: c.name, say: `Rablóbandák indultak ${tn} vára felé: most másfélszer annyi támadó jön rá!` };
        case 'sabotage': { const q = this.P(o.target); const mx = Math.max(...q.walls); if (mx > 0) q.walls[q.walls.indexOf(mx)]--; return { name: c.name, say: `Szabotőrök rongálták meg ${tn} falát!` }; }
        case 'fine': { const q = this.P(o.target), lost = Math.min(q.gold, 100); q.gold -= lost; return { name: c.name, say: lost ? `Pénzbírság! ${tn} ${lost} aranyat veszített.` : `Pénzbírság sújtotta ${tn} kincstárát, de üres ládából nem volt mit elvinni!` }; }
        case 'gates': (R.mods.closedGates ||= []).push(o.target); return { name: c.name, say: `Zárt kapuk! ${tn} ebben a körben nem küldhet ki katonát: se támadni, se segíteni.` };
        case 'embargo': (R.mods.embargo ||= []).push(o.target); return { name: c.name, say: `Embargó! ${tn} ebben a körben legfeljebb három katonát vehet.` };
        case 'halfWalls': R.mods.halfWalls = true; return { name: c.name, say: 'Féláras falak! Ebben a körben minden fal fél áron épül.' };
        case 'feast': R.mods.lootersFeast = true; return { name: c.name, say: 'Fosztogatók ünnepe! A bejutott katonák több zsákmányt visznek.' };
        case 'mercy': setAll(E.sc_mercy(ps)); return { name: c.name, say: 'Királyi kegyelem! Mindenki visszakap két várpontot.' };
      }
    }

    // ---------- párbaj ----------
    setupDuel() {
      const R = this.R, rk = this.ranks();
      const order = this.active().slice().sort((a, b) => rk[a.id] - rk[b.id] || this.r() - .5).map(p => p.id);
      const pairs = []; for (let i = 0; i < order.length; i += 2) pairs.push([order[i], order[i + 1] || 'lovag']);   // páratlan létszámnál a Királyi lovag a pár
      R.duel = { game: R.duelGame, pairs, seed: Math.floor(this.r() * 1e9), score: {}, finished: {}, running: false, startAt: null };
      pairs.flat().forEach(id => R.duel.score[id] = 0);
    }
    // minden pár egyszerre játszik; a tablet (bíró) jelenti a meccsek végét
    // a párbaj gépi oldalainak ügyessége (null = ember); a telefon és a tablet is ebből építi fel ugyanazt a meccset
    // ---------- Végvári csata (4. kör, az Árnyéktanács után) ----------
    vvOn() { return this.G.round === 4 && !!root.KoronaVegvar && this.active().length >= 2; }
    setupVegvar() {
      const VV = root.KoronaVegvar, C = VV.CFG, ps = this.active().slice(), n = ps.length;
      // felzárkóztatás: a minijátékokban (4 kör átlaga) legjobb kezd a legkevesebb katonával
      const byMg = ps.slice().sort((a, b) => (b.stats.mgSum || 0) - (a.stats.mgSum || 0) || (b.stats.duelsWon || 0) - (a.stats.duelsWon || 0) || b.vp - a.vp);
      const start = {}; byMg.forEach((p, i) => start[p.id] = Math.round(C.startMin + (C.startMax - C.startMin) * (n > 1 ? i / (n - 1) : 0)));
      // ültetés a kör mentén: az erősek ne kerüljenek egymás mellé, és ne fogják közre a leggyengébbet
      const half = Math.ceil(n / 2), seat = [];
      for (let i = 0; i < half; i++) { seat.push(byMg[i]); if (byMg[i + half]) seat.push(byMg[i + half]); }
      this.R.vv = { ids: seat.map(p => p.id), players: seat.map(p => ({ id: p.id, bot: p.isBot ? p.skill : null, start: start[p.id] })),
        dur: Math.round(C.dur / this.speed), running: false, startAt: null, endAt: null, result: null };
    }
    vvResult(res) {
      const V = this.R.vv, VV = root.KoronaVegvar, n = V.ids.length; if (!V.running || !res) return;
      V.running = false; V.result = { hp: res.hp, towers: res.towers, raids: res.raids, order: res.order, keepKing: res.keepKing, keepFlips: res.keepFlips, rewards: {} };
      res.order.forEach((pi, rank) => {
        const p = this.P(V.ids[pi]); if (!p) return;
        const [vp, a, sw] = VV.rewardFor(rank, n);
        p.vp += vp; p.a += a; p.s += sw;
        V.result.rewards[p.id] = { rank: rank + 1, vp, a, s: sw, hp: res.hp[pi], towers: res.towers[pi] };
      });
      this.G.deadline = null;
      this.enter('vegvar_result');
    }
    vvSpeech() {
      const V = this.R.vv, r = V.result; if (!r) return [];
      const nm = pi => this.P(V.ids[pi])?.name || '?', w = r.order[0], lines = this.nameOk(nm(w)) ? [HELP.SPOKEN.vvWin, ...this.nameP(nm(w))] : [];
      const cand = [];
      if (r.keepKing >= 0) cand.push(['vvKeep', nm(r.keepKing)]);
      if (r.keepFlips >= 4) cand.push(['vvFlips', '']);
      const big = r.order.slice(0, 3).find(pi => V.players[pi].start >= 28); if (big != null) cand.push(['vvComeback', nm(big)]);
      const raider = r.raids.indexOf(Math.max(...r.raids)); if (r.raids[raider] > 0) cand.push(['vvRaid', nm(raider)]);
      if (cand.length) { const [cat, n] = this.r.pick(cand); const q = this.quip(cat, n); if (q) lines.push(...q.parts); }
      return lines;
    }
    duelBots() { const D = this.R.duel; return D.pairs.map(pr => pr.map(id => id === 'lovag' ? .45 : (this.P(id)?.isBot ? this.P(id).skill : null))); }
    duelNext() { const D = this.R.duel; if (D.running) return; return this.advance(); }
    duelResult(a) {
      const D = this.R.duel, pi = a.pi | 0, pr = D.pairs[pi]; if (!D.running || !pr || D.finished[pi]) return;
      const sa = Math.max(0, a.scores?.[0] | 0), sb = Math.max(0, a.scores?.[1] | 0);
      D.score[pr[0]] = sa; D.score[pr[1]] = sb; D.finished[pi] = sa > sb ? pr[0] : sb > sa ? pr[1] : 'tie';
      if (D.pairs.every((_, i) => D.finished[i])) D.running = false;
      this.changed();
    }
    endDuel() {
      const R = this.R, D = R.duel, c = this.cfg; D.prize = {}; D.running = false;
      D.pairs.forEach((pr, pi) => {
        const w = D.finished[pi], win = w && w !== 'tie' ? w : null;
        for (const id of pr) {
          if (id === 'lovag') continue;
          const p = this.P(id), g = win == null ? Math.round((c.duelWin + c.duelLose) / 2) : id === win ? c.duelWin : c.duelLose;
          p.gold += g; if (id === win) { p.vp += c.vp.duel; p.stats.duelsWon = (p.stats.duelsWon || 0) + 1; }
          D.prize[id] = { gold: g, won: id === win, tie: win == null, vp: id === win ? c.vp.duel : 0 };
          R.ctx[id] = { ...(R.ctx[id] || {}), duelWon: id === win };
        }
      });
      this.narrate('duel_result');
    }

    // ---------- kincstár ----------
    endTreasury(manual) {
      const R = this.R, tr = R.tr; if (this.G.phase !== 'treasury') return;
      if (tr.open) {   // még nyitva volt: vagy mindenki kiszállt, vagy a játékvezető zárta be kézzel
        tr.close = tr.tick + 1;
        tr.allOut = this.active().every(q => tr.exits[q.id] != null);
        if (manual && !tr.allOut) tr.manual = true;
      }
      tr.open = false;
      const exits = Object.entries(tr.exits).filter(([, e]) => e.tick < tr.close);
      const lastTick = exits.length ? Math.max(...exits.map(([, e]) => e.tick)) : -1;
      for (const p of this.active()) {
        const e = tr.exits[p.id];
        const gain = e && e.tick < tr.close ? e.gain : 0;
        p.gold += gain; p.stats.treasury += gain; p.stats.bestExit = Math.max(p.stats.bestExit, gain);
        R.ctx[p.id] = { ...(R.ctx[p.id] || {}), tr: { gain, risk: e ? e.risk : 1, stuck: !e, lastExit: !!e && e.tick === lastTick && gain > 0, tick: e?.tick } };
      }
      // kincstári tippek
      const ex = Object.entries(tr.exits);
      // az első kiszálló a tényleges beérkezési sorrend szerint (nem az egész 4 mp-es ütem)
      const firstAt = ex.length ? Math.min(...ex.map(([, e]) => e.at ?? e.tick)) : null;
      const first = firstAt == null ? [] : ex.filter(([, e]) => (e.at ?? e.tick) === firstAt).map(([id]) => id);
      const maxGain = Math.max(0, ...this.active().map(p => R.ctx[p.id].tr.gain));
      const most = maxGain > 0 ? this.active().filter(p => R.ctx[p.id].tr.gain === maxGain).map(p => p.id) : [];
      this.scoreTips([first, most]);
      const stuck = this.active().filter(p => R.ctx[p.id].tr.stuck).map(p => p.name);
      this.say([tr.allOut ? HELP.OUTCOME.tr_allout : tr.manual ? HELP.SPOKEN.trManual : HELP.OUTCOME.tr_closed,
        ...(tr.manual ? [] : this.quipPart(tr.allOut ? 'tr_allout' : 'tr_closed'))]);
      this.enter('treasury_result');
    }
    scoreTaxTips() {
      const R = this.R, pay = R.taxPay, ids = this.active().map(p => p.id);
      const mx = Math.max(...ids.map(i => pay[i] || 0)), mn = Math.min(...ids.map(i => pay[i] || 0));
      const most = ids.filter(i => (pay[i] || 0) === mx);
      const second = this.G.round >= 3 ? ids.filter(i => (pay[i] || 0) === 0) : ids.filter(i => (pay[i] || 0) === mn);
      this.scoreTips([most, second]);
    }
    scoreTips(correctSets) { // correctSets: [ids helyes az 1. kérdésre, ids a 2.-ra]; üres = érvénytelen
      const R = this.R; R.tipCorrect = correctSets;
      for (const p of this.active()) {
        let tips = R.tips[p.id];
        if (!tips && p.isBot) tips = [this.r.pick(this.active().filter(q => q.id !== p.id)).id, this.r.pick(this.active().filter(q => q.id !== p.id)).id];
        let n = 0;
        (tips || []).forEach((t, i) => { if (t && correctSets[i]?.length && correctSets[i].length < this.active().length && correctSets[i].includes(t)) n++; });
        p.gold += 25 * n; p.vp += this.cfg.vp.tip * n;
        R.ctx[p.id] = { ...(R.ctx[p.id] || {}), tipsCorrect: n };
        R.priv[p.id] = { ...(R.priv[p.id] || {}), tipsCorrect: n };
      }
    }

    // ---------- haditervezés -> ostrom ----------
    prices(pid) {
      const c = this.cfg, R = this.R, add = R.mods.strike && R.mods.strike !== pid ? 20 : 0, h = R.mods.halfWalls ? .5 : 1;
      return { archer: c.archerCost + add, sword: c.swordCost + add, fence: Math.round(c.fenceCost * h), stone: Math.round(c.stoneCost * h), upgrade: Math.round(c.upgradeCost * h) };
    }
    wallCost(from, to, pr) { if (to <= from) return 0; if (from === 0 && to === 1) return pr.fence; if (from === 0 && to === 2) return pr.stone; return pr.upgrade; }
    sanitizePlan(p, raw) {
      const R = this.R, pr = this.prices(p.id), G = this.G;
      const plan = raw || {};
      let ba = Math.max(0, plan.buy?.a | 0), bs = Math.max(0, plan.buy?.s | 0);
      const free = R.freeUnits[p.id] || 0;
      let fa = Math.min(free, Math.max(0, plan.free?.a | 0)), fs = Math.min(free - fa, Math.max(0, plan.free?.s | 0));
      if (fa + fs < free) fs += free - fa - fs;                 // az ingyen katonát nem lehet elveszíteni: alapból kardos
      if ((R.mods.embargo || []).includes(p.id)) { while (ba + bs > 3) { if (ba >= bs) ba--; else bs--; } }
      const walls = p.walls.map((w, i) => Math.max(w, Math.min(2, (plan.walls?.[i] ?? w) | 0)));
      const cost = () => ba * pr.archer + bs * pr.sword + walls.reduce((x, w, i) => x + this.wallCost(p.walls[i], w, pr), 0);
      while (cost() > p.gold && (ba + bs) > 0) { if (ba >= bs) ba--; else bs--; }
      for (let i = 3; i >= 0 && cost() > p.gold; i--) walls[i] = p.walls[i];
      const totA = p.a + ba + fa, totS = p.s + bs + fs;
      // támadás
      let atk = null;
      if (G.round >= this.cfg.pvpFromRound && plan.atk && plan.atk.target && plan.atk.target !== p.id && this.P(plan.atk.target)) {
        let a = Math.max(0, plan.atk.a | 0), s = Math.max(0, plan.atk.s | 0);
        a = Math.min(a, totA); s = Math.min(s, totS);
        while (a + s > this.cfg.maxSendPerPlayer) { if (a >= s) a--; else s--; }
        if (a + s > 0) atk = { target: plan.atk.target, side: Math.max(0, Math.min(3, plan.atk.side | 0)), a, s };
      }
      // támogatás: más játékos várának egy oldalára (nem ugyanoda, akit támadsz), legfeljebb maxSend katona
      let sup = null;
      if (G.round >= this.cfg.pvpFromRound && plan.sup && plan.sup.target && plan.sup.target !== p.id && this.P(plan.sup.target) && plan.sup.target !== atk?.target) {
        let a = Math.max(0, plan.sup.a | 0), s = Math.max(0, plan.sup.s | 0);
        a = Math.min(a, totA - (atk ? atk.a : 0)); s = Math.min(s, totS - (atk ? atk.s : 0));
        while (a + s > this.cfg.maxSendPerPlayer) { if (a >= s) a--; else s--; }
        if (a + s > 0) sup = { target: plan.sup.target, side: Math.max(0, Math.min(3, plan.sup.side | 0)), a, s };
      }
      // védők: amit kért, a maradékot egyenletesen
      let remA = totA - (atk ? atk.a : 0) - (sup ? sup.a : 0), remS = totS - (atk ? atk.s : 0) - (sup ? sup.s : 0);
      const def = [0, 1, 2, 3].map(i => {
        const a = Math.min(remA, Math.max(0, plan.def?.[i]?.a | 0)); remA -= a;
        const s = Math.min(remS, Math.max(0, plan.def?.[i]?.s | 0)); remS -= s;
        return { a, s };
      });
      for (let k = 0; remA > 0; k++, remA--) def[k % 4].a++;
      for (let k = 0; remS > 0; k++, remS--) def[(k + 2) % 4].s++;
      return { buy: { a: ba, s: bs }, free: { a: fa, s: fs }, walls, cost: cost(), def, atk, sup, reserveSide: Math.max(0, Math.min(3, plan.reserveSide | 0)) };
    }
    runSiege() {
      const G = this.G, R = this.R;
      const final = {};
      for (const p of this.active()) {
        if (p.isBot && !R.plans[p.id]) R.plans[p.id] = this.botPlan(p);
        const sp = this.sanitizePlan(p, R.plans[p.id]);
        final[p.id] = sp;
        p.gold -= sp.cost; p.walls = sp.walls; p.a += sp.buy.a + sp.free.a; p.s += sp.buy.s + sp.free.s;
      }
      R.finalPlans = final;
      R.armyStart = {}; this.active().forEach(p => R.armyStart[p.id] = p.a + p.s);
      R.pre = {}; this.active().forEach(p => R.pre[p.id] = { gold: p.gold, hp: p.hp, vp: p.vp, a: p.a, s: p.s, walls: p.walls.slice() });
      R.rankBefore = this.ranks(); R.leaderBefore = this.active().filter(p => R.rankBefore[p.id] === 1).map(p => p.id);
      const res = E.resolveSiege(this.active(), final, R.ai, G.round, this.r, this.cfg, { closedGates: R.mods.closedGates || [], lootersFeast: R.mods.lootersFeast, tiers: R.tiers });
      res.players.forEach(q => { const p = this.P(q.id); Object.assign(p, { gold: q.gold, hp: q.hp, walls: q.walls, a: q.a, s: q.s, vp: q.vp }); });
      R.siege = res;
      // statisztika + küldetés-kontextus
      for (const p of this.active()) {
        const rr = res.results[p.id], sp = final[p.id];
        p.stats.loot += rr.lootGain; p.stats.lootLost += rr.lootLost; p.stats.kills += rr.kills; if (rr.noBreach) p.stats.held++;
        const enemies = rr.sides.reduce((x, f) => x + f.log.start.ai.a + f.log.start.ai.s + f.log.start.hum.length, 0);
        const sidesAttacked = rr.sides.filter(f => f.log.start.ai.a + f.log.start.ai.s + f.log.start.hum.length > 0).length;
        const archerKills = rr.sides.reduce((x, f) => x + f.ownRangedKills, 0);
        const archerLoss = rr.sides.reduce((x, f) => x + f.log.start.def.a - f.def.a, 0);
        const hitLeader = R.leaderBefore.some(l => l !== p.id && (res.results[l].raidedBy[p.id] || 0) > 0);
        R.ctx[p.id] = { ...(R.ctx[p.id] || {}), noBreach: rr.noBreach, aiTotal: R.ai[p.id].total, enemies, sidesAttacked, archerKills, archerLoss,
          sentSurvivors: rr.sentSurvivors, lootGain: rr.lootGain, defLeft: rr.keep.a + rr.keep.s, noWalls: sp.walls.every(w => w === 0), wallSides: sp.walls.filter(w => w > 0).length,
          noArchers: sp.def.every(d => d.a === 0) && (!sp.atk || sp.atk.a === 0), sentTotal: sp.atk ? sp.atk.a + sp.atk.s : 0, armyStart: R.armyStart[p.id], hitLeader };
      }
    }
    // poén: ha van még a körben keret (legfeljebb 2, fázis elején legfeljebb 1) és van még el nem hangzott a fajtából
    quip(cat, n, intro) {
      const R = this.R, G = this.G; if (!R) return null;
      R.quipN = R.quipN || 0; if (R.quipN >= 2) return null;
      if (intro && (R.quipIntro || this.r() > .45)) return null;   // fáziskezdésnél körönként legfeljebb egy, kb. 45%-os eséllyel
      const used = G.usedQuips || (G.usedQuips = {}), list = (QUIPS[cat] || []).map((t, i) => [cat + i, t]).filter(([id]) => !used[id]);
      if (!list.length) return null;
      const [id, t] = this.r.pick(list);
      const named = t.includes('{n}'); if (named && !this.nameOk(n)) return null;   // a név nincs felvéve: inkább nincs poén, mint idegen hang
      used[id] = 1; R.quipN++; if (intro) R.quipIntro = 1;
      // a felvett poén a név NÉLKÜLI rész (q_<fajta><sorszám>.mp3), a név előtte külön fájl
      const rest = t.replace('{n}', '').replace(/^[\s,]+/, '');
      return { t: t.replace(/\{n\}/g, n || ''), parts: [...(named ? this.nameP(n) : []), { id: 'q_' + id, say: rest }] };
    }
    quipPart(cat) { const q = this.quip(cat, null, true); return q ? q.parts : []; }
    // név hangfájlja: hang/nev_<ékezet nélkül>.mp3 (az eszkozok/hang_keszites.py ugyanígy nevezi el)
    nameId(n) { return 'nev_' + String(n || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, ''); }
    nameOk(n) { return !!n && (!this.hasClip || this.hasClip(this.nameId(n))); }
    nameP(n) { return this.nameOk(n) ? [{ id: this.nameId(n), say: n }] : []; }
    namesP(a) { const ok = a.filter(n => this.nameOk(n)), out = []; ok.forEach((n, i) => { if (i && i === ok.length - 1) out.push(HELP.SPOKEN.es); out.push(...this.nameP(n)); }); return out; }
    // névsor magyarul: „Anna”, „Anna és Béla”, „Anna, Béla és Csaba”
    listHu(a) { return a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' és ' + a[a.length - 1]; }
    announceResults() {
      const G = this.G, R = this.R, res = R.siege, lines = [], L = a => this.listHu(a);
      // küldetések
      R.missionResults = {};
      for (const p of this.active()) {
        const mid = R.missionAct[p.id] ?? (p.isBot ? R.botMission?.[p.id] : null); if (!mid) continue;
        const m = MISSION_BY_ID[mid];
        const c = { ...R.ctx[p.id], tax: R.ev === 'tax' ? { paid: R.taxPay[p.id] || 0, perCap: R.perCap, success: R.taxResult?.success } : null };
        const ok = !!m.check(c);
        p.hand = p.hand.filter(x => x !== mid);
        if (ok) { p.gold += m.gold; p.vp += this.cfg.vp.mission; p.missionsDone.push(mid); }
        R.missionResults[p.id] = { id: mid, name: m.name, ok, gold: m.gold };
      }
      const held = this.active().filter(p => res.results[p.id].noBreach).map(p => p.name);
      const fell = this.active().filter(p => !res.results[p.id].noBreach);
      const sp = [], S = HELP.SPOKEN;   // sp: ami elhangzik (felvett darabokból); lines: ami a képernyőn látszik
      if (held.length) { const q = this.r() < .5 ? this.quip('held') : null; lines.push(`${L(held)} ${held.length > 1 ? 'megvédték a várukat' : 'megvédte a várát'}.${q ? ' ' + q.t : ''}`);
        const hn = this.namesP(held); if (hn.length) sp.push(...hn, held.filter(n => this.nameOk(n)).length > 1 ? S.heldN : S.held1); if (q) sp.push(...q.parts); }
      for (const p of fell) {
        const rr = res.results[p.id];
        const robbers = res.announcements.filter(a => a.type === 'rob' && a.from === p.id && (a.gold > 0 || a.vp > 0));   // „0 aranyat rabolt” ne hangozzék el
        let t = `${p.name} várába ${rr.breached} ellenség tört be, ez ${rr.hpLost ?? rr.breached} várpontjába került`;
        const humanLoot = robbers.reduce((x, a) => x + a.gold, 0), aiLoot = Math.max(0, (rr.lootLost || 0) - humanLoot);
        if (robbers.length) t += ', ' + robbers.map(a => `${this.name(a.by)} ${a.gold} aranyat${a.vp ? ` és ${a.vp} győzelmi pontot` : ''} rabolt tőle`).join(', ');
        if (aiLoot) t += `${robbers.length ? ', és ' : '. '}${robbers.length ? 'a' : 'A'} portyázó sereg ${aiLoot} aranyat vitt el`;
        lines.push(t + '.');
        if (this.nameOk(p.name)) sp.push(...this.nameP(p.name), S.breached);
        robbers.forEach(a => { if (this.nameOk(this.name(a.by))) sp.push(...this.nameP(this.name(a.by)), S.loot); });
      }
      // jóslatok: ki szenvedte el a legtöbb betörést?
      const maxB = Math.max(...this.active().map(p => res.results[p.id].breached));
      R.prophecyHits = [];
      if (maxB > 0) for (const [id, t] of Object.entries(R.prophecy)) if (t && res.results[t]?.breached === maxB && this.P(id)) { this.P(id).gold += 10; R.prophecyHits.push(id); R.priv[id] = { ...(R.priv[id] || {}), prophecyHit: true }; }
      for (const p of this.active()) {          // támogatás
        const rr = res.results[p.id], su = R.finalPlans[p.id]?.sup; if (!su) continue;   // su, nem sp: az sp a kimondandó darabok listája (2026-12-23: ettől összeomlott az eredményhirdetés)
        let t = `${p.name} ${su.a + su.s} katonával támogatta ${this.name(su.target)} várát`;
        t += rr.supKills ? `, és ${rr.supKills} támadót győztek le. Ez ${rr.supKills * this.cfg.vp.supportKill} győzelmi pontot ért.` : '.';
        lines.push(t); if (this.nameOk(p.name)) sp.push(...this.nameP(p.name), S.support);
      }
      for (const p of this.active()) { const n = res.results[p.id].supKilledN; if (n) { lines.push(`${p.name} katonái ${n} segítő katonát győztek le a falon. Ez ${n * this.cfg.vp.killSupporter} győzelmi pontot ért.`); if (this.nameOk(p.name)) sp.push(...this.nameP(p.name), S.supKill); } }
      const pq = this.personalQuips(res, held); lines.push(...pq.map(q => q.t)); pq.forEach(q => sp.push(...q.parts));
      const done = this.active().filter(p => R.missionResults[p.id]?.ok);
      if (done.length) { lines.push(`Küldetést teljesített: ${L(done.map(p => p.name))}.`); const dn = this.namesP(done.map(p => p.name)); if (dn.length) sp.push(S.mission, ...dn); }
      const rk = this.ranks(); const lead = this.active().filter(p => rk[p.id] === 1);
      lines.push(`Az élen: ${L(lead.map(p => p.name))}, ${lead[0].vp} győzelmi ponttal.`);
      { const ln = this.namesP(lead.map(p => p.name)); if (ln.length) sp.push(S.lead, ...ln); }
      G.ann = lines;
      G.history.push({ round: G.round, lines, robs: res.announcements.filter(a => a.type === 'rob') });
      this.say([HELP.PHASE.results.first, ...sp]);
    }
    // a narrátor kicsit „személyeskedik”: körönként legfeljebb 2 baráti beszólás, névvel
    personalQuips(res, held) {
      // helyzetek névvel; ebből a kör keretéig (összesen legfeljebb 2 poén) véletlenszerűen, ismétlés nélkül
      const R = this.R, cand = [];
      const rk = this.ranks(), order = this.active().slice().sort((a, b) => a.vp - b.vp);
      for (const p of this.active()) {
        const rr = res.results[p.id], c = R.ctx[p.id] || {}, n = p.name;
        if (c.sentTotal > 0 && !c.sentSurvivors && !rr.lootGain) cand.push(['failAtk', n]);
        if (rr.lootGain >= 150) cand.push(['bigLoot', n]);
        if (rr.breached >= 3) cand.push(['breached', n]);
        if (rr.noBreach && c.enemies >= 6) cand.push(['heroDef', n]);
        if (rr.supKills > 0) cand.push(['support', n]);
        if (p.gold >= 300) cand.push(['rich', n]);
        if (this.G.round >= 2 && rk[p.id] === 1 && this.active().filter(q => rk[q.id] === 1).length === 1) cand.push(['leader', n]);
      }
      // csak ha lesz még kör, és egyértelmű, ki az utolsó
      if (this.G.round >= 2 && this.G.round < this.G.maxRounds && order.length > 2 && order[0].vp < order[1].vp) cand.push(['last', order[0].name]);
      const out = [];
      while (cand.length && out.length < 2) { const [cat, n] = cand.splice(this.r.int(0, cand.length - 1), 1)[0]; const q = this.quip(cat, n); if (q) out.push(q); else if ((R.quipN || 0) >= 2) break; }
      return out;
    }
    finalize() {
      const G = this.G;
      for (const p of this.active()) { p.finalHpVp = p.hp * this.cfg.vp.hp; p.finalGoldVp = Math.floor(p.gold / this.cfg.goldVpUnit) * this.cfg.goldVpEach; p.finalArmyVp = (p.a + p.s) * (this.cfg.vp.soldier || 0); p.vpBeforeFinal = p.vp; p.vp += p.finalHpVp + p.finalGoldVp + p.finalArmyVp; }
      const order = this.active().slice().sort((a, b) => b.vp - a.vp || b.gold - a.gold);
      const posOf = p => order.findIndex(q => q.vp === p.vp && q.gold === p.gold) + 1;   // holtversenyben azonos helyezés
      G.final = order.map(p => ({ id: p.id, pos: posOf(p), vp: p.vp, hpVp: p.finalHpVp, goldVp: p.finalGoldVp, armyVp: p.finalArmyVp, gold: p.gold, hp: p.hp, missions: p.missionsDone.length }));
      const best = (f, label, unit) => { const m = Math.max(...this.active().map(f)); if (m <= 0) return null; return { label, who: this.active().filter(p => f(p) === m).map(p => p.name), value: m + unit }; };
      G.awards = [best(p => p.stats.loot, 'Legnagyobb fosztogató', ' G'), best(p => p.stats.duelsWon || 0, 'Párbajbajnok (legtöbb megnyert párbaj)', ''),
        best(p => p.stats.bestExit, 'Legvakmerőbb kincstári kiszálló', ' G'), best(p => p.missionsDone.length, 'Legtöbb teljesített küldetés', ''),
        best(p => p.stats.held, 'Bevehetetlen vár (legtöbb megvédett ostrom)', ' kör')].filter(Boolean);
      const w = order.filter(p => p.vp === order[0].vp && p.gold === order[0].gold);
      const wn = this.namesP(w.map(p => p.name)), S = HELP.SPOKEN;
      this.say([HELP.PHASE.final.first, S.finalRule, ...(wn.length ? [w.length > 1 ? S.winN : S.win1, ...wn] : []), S.congrats]);
    }

    // ---------- botok ----------
    botsAct(phase) {
      const R = this.R;
      for (const p of this.active().filter(q => q.isBot)) {
        if (phase === 'secret') {
          const ok = p.hand.filter(id => this.canActivate(id));
          (R.botMission ||= {})[p.id] = ok.length && this.r() < .6 ? this.r.pick(ok) : null;
          if (R.offers[p.id]) { const o = R.offers[p.id]; o.decided = true; o.accept = this.r() < .6; }
        }
        if (phase === 'tips') R.tips[p.id] = [0, 1].map(() => this.r.pick(this.active().filter(q => q.id !== p.id)).id);
        if (['tax', 'tips', 'tips_result', 'planning', 'vote', 'mg_result', 'tax_result', 'treasury_result', 'results', 'siege', 'duel_result', 'vegvar_result'].includes(phase)) R.ready.add(p.id);
        if (phase === 'minigame') R.ready.add(p.id);
      }
    }
    botPlan(p) {
      const pr = this.prices(p.id), n = Math.floor(p.gold * .7 / pr.archer);
      const ba = Math.round(n * .5), bs = n - ba;
      const walls = p.walls.slice(); if (this.G.round >= 2 && p.gold - n * pr.archer >= pr.fence) { const i = walls.indexOf(Math.min(...walls)); if (walls[i] === 0) walls[i] = 1; }
      let atk = null;
      const army = p.a + p.s + n;
      if (this.G.round >= this.cfg.pvpFromRound && army >= 5 && this.r() < .5) {
        const t = this.leaderId(p.id), k = Math.min(3, army - 3);
        atk = { target: t, side: this.r.int(0, 3), a: 0, s: Math.min(k, p.s + bs) };
      }
      return { buy: { a: ba, s: bs }, walls, def: [], atk };
    }

    // ---------- nézetek ----------
    // ostrom alatt az ostrom ELŐTTI állapot látszik, hogy az animáció ne lője le a poént
    phaseKey() { const G = this.G; return G.phase + ':' + G.round + ':' + (G.brief ? 1 : 0); }
    shown(p) { const pre = this.G.phase === 'siege' && this.R?.pre?.[p.id]; return pre ? { ...p, ...pre, walls: pre.walls } : p; }
    publicView() {
      const G = this.G, R = this.R, sp = G.players.map(p => this.shown(p)), rk = E.ranks(sp);
      const v = {
        ph: this.phaseKey(), phase: G.phase, speed: this.speed, round: G.round, maxRounds: G.maxRounds, bonusAsked: G.bonusAsked, deadline: G.deadline, phaseStart: G.phaseStart, serverNow: now(), narr: G.narr,
        players: sp.map(p => ({ id: p.id, name: p.name, color: p.color, isBot: p.isBot, renamed: G.phase === 'lobby' ? !!p.renamed : undefined, nid: p.isBot ? null : p.token, connected: p.connected, hp: p.hp, vp: p.vp, walls: p.walls, gold: p.gold,
          army: p.a + p.s, tier: R?.tiers && G.phase === 'planning' ? R.tiers[p.id] : E.tier(p, this.cfg), rank: rk[p.id], ready: !!R?.ready?.has(p.id) })),
        ann: G.ann, mg: R?.mg, ev: R?.ev, mgName: R ? MG[R.mg].name : null, help: G.help, brief: G.brief, introStep: G.introStep,
      };
      if (!R) return v;
      if (['tax', 'tax_result', 'tips'].includes(G.phase) && R.ev === 'tax') v.tax = { target: R.taxTarget, perCap: R.perCap, fine: this.cfg.tax.fine[G.round - 1] || 120, ...(R.taxResult || {}) };
      if (G.phase === 'tips') v.tipQs = R.tipQs;
      if ((G.phase === 'tips_result' || G.phase === 'treasury_result') && R.tipCorrect) v.tipResult = { qs: R.tipQs, correct: R.tipCorrect.map(ids => (ids || []).length && ids.length < this.active().length ? ids : []) };
      if (G.phase === 'treasury' || G.phase === 'treasury_result') {
        const tr = R.tr;
        v.treasury = { open: tr.open, tick: tr.tick, pot: tr.tick * this.cfg.treasuryStep, nextRisk: this.cfg.treasuryP[tr.tick] ?? 1, nextTickAt: tr.nextTickAt,
          exits: Object.entries(tr.exits).map(([id, e]) => ({ id, gain: e.tick < tr.close || tr.open ? e.gain : 0, tick: e.tick })),
          inside: this.active().filter(p => tr.exits[p.id] == null).map(p => p.id), closedAt: tr.open ? null : tr.close, allOut: !!tr.allOut, manual: !!tr.manual };
      }
      if ((G.phase === 'duel' || G.phase === 'duel_result') && R.duel) { const D = R.duel; v.duel = { game: D.game, name: DUELS[D.game].name, icon: DUELS[D.game].icon, pairs: D.pairs, running: D.running,
        startAt: D.startAt, seed: D.seed, bots: this.duelBots(), score: D.score, finished: D.finished, prize: G.phase === 'duel_result' ? D.prize : null, win: this.cfg.duelWin, lose: this.cfg.duelLose }; }
      if (G.phase === 'siege') v.siegeStep = G.siegeStep || 0;
      if (G.phase === 'council') v.effects = R.effects.map(e => ({ name: e.name, say: e.say }));
      if (G.phase === 'vote_result') v.vote = R.voteCount && { ...R.voteCount, yes_: R.voteYes };
      if (G.phase === 'draw' || (G.round === 5)) v.bonusPlan = G.bonusPlan && { mgName: MG[G.bonusPlan.mg].name, ev: G.bonusPlan.ev };
      if (G.phase === 'final') { v.final = G.final; v.awards = G.awards; v.history = G.history; }
      if ((G.phase === 'vegvar' || G.phase === 'vegvar_result') && R?.vv) { const V = R.vv; v.vv = { ids: V.ids, starts: V.players.map(p => p.start), running: V.running, startAt: V.startAt, endAt: V.endAt, stopReq: V.stopReq || null, result: V.result }; }
      if (G.phase === 'results') {
        v.robs = R.siege.announcements.filter(a => a.type === 'rob');
        // ki rabolt kitől és mennyit (a gépi rablókkal együtt)
        v.robTable = this.active().map(p => { const rr = R.siege.results[p.id], by = v.robs.filter(a => a.from === p.id).map(a => ({ by: a.by, gold: a.gold, vp: a.vp || 0 }));
          const hum = by.reduce((x, a) => x + a.gold, 0); return { id: p.id, lost: rr.lootLost || 0, by, ai: Math.max(0, (rr.lootLost || 0) - hum), breached: rr.breached, hpLost: rr.hpLost ?? rr.breached, gain: rr.lootGain || 0 }; });
      }
      if (G.phase === 'planning') v.mods = { strike: !!R.mods.strike, halfWalls: !!R.mods.halfWalls };
      // ostrom: váranként az összesített létszámok a tábla animációjához (a sereg felállása ekkor már nem titok)
      if (G.phase === 'siege' && R.siege) v.siegeAll = this.active().map(p => {
        const rr = R.siege.results[p.id], sum = (k, f) => rr.sides.reduce((x, sd) => x + f(sd.log[k]), 0);
        const atk = l => l.ai.a + l.ai.s + l.hum.length, def = l => l.def.a + l.def.s;
        return { id: p.id, atk: [sum('start', atk), sum('afterRanged', atk), sum('end', atk)], def: [sum('start', def), sum('afterRanged', def), sum('end', def)],
          breached: rr.breached, hpLost: rr.hpLost ?? rr.breached, held: rr.noBreach, lootLost: rr.lootLost, walls: (R.pre[p.id]?.walls || p.walls).filter(w => w).length, sides: rr.sides.map(f => f.log) };
      });
      return v;
    }
    privateView(pid) {
      const G = this.G, R = this.R, p0 = this.P(pid); if (!p0) return null; const p = this.shown(p0);
      const v = { ph: this.phaseKey(), vvMe: R?.vv ? R.vv.ids.indexOf(pid) : -1, you: { id: p.id, name: p.name, color: p.color, gold: p.gold, hp: p.hp, walls: p.walls, a: p.a, s: p.s, vp: p.vp, lastIncome: p.lastIncome,
        hand: p.hand.map(id => ({ ...MISSION_BY_ID[id], check: undefined, usable: R ? this.canActivate(id) : false })), missionsDone: p.missionsDone.length } };
      if (!R) return v;
      v.priv = R.priv[pid] || {};
      if (G.phase === 'secret') {
        v.activeMission = R.missionAct[pid] ?? null;
        const o = R.offers[pid];
        if (o) { const c = this.cardDef(o); v.letter = { real: true, kind: o.kind, name: c.name, text: c.text, cost: c.cost, decided: o.decided, accept: o.accept, target: o.target, affordable: p.gold >= c.cost }; }
      }
      if (G.phase === 'minigame') v.mgResume = R.mgPartial[pid] || 0, v.mgSeed = R.mgSeed, v.mgStart = R.mgStart, v.mgSubmitted = R.mgScores[pid] != null, v.mgTarget = MG[R.mg].target, v.mgDuration = T.minigame * 1000 / this.speed;
      if (G.phase === 'mg_result') v.mgRaw = R.mgScores[pid], v.mgBase = this.cfg.baseIncome, v.mgBonusMax = this.cfg.skillIncomeMax, v.mgScale = R.mgScale;
      if (G.phase === 'tax') v.taxPaid = R.taxPay[pid] ?? null;
      if (G.phase === 'tax_result') v.taxPaid = R.taxPay[pid];
      if (G.phase === 'tips') v.myTips = R.tips[pid] || [null, null];
      if (G.phase === 'treasury' || G.phase === 'treasury_result') v.myExit = R.tr.exits[pid] || null;
      if (G.phase === 'council') v.councilMine = R.offers[pid] ? { accepted: !!R.offers[pid].accept, kind: R.offers[pid].kind } : null;
      if (G.phase === 'planning') {
        v.prices = this.prices(pid); v.freeUnits = R.freeUnits[pid] || 0; v.plan = R.plans[pid] || null;
        v.embargo = (R.mods.embargo || []).includes(pid); v.gates = (R.mods.closedGates || []).includes(pid);
        v.pvp = G.round >= this.cfg.pvpFromRound; v.maxSend = this.cfg.maxSendPerPlayer;
        v.targets = this.active().filter(q => q.id !== pid).map(q => q.id);
      }
      if (G.phase === 'siege' || G.phase === 'results') {
        const rr = R.siege.results[pid];
        v.siege = { sides: rr.sides.map(f => f.log), breached: rr.breached, hpLost: rr.hpLost ?? rr.breached, kills: rr.kills, lootLost: rr.lootLost, lootGain: rr.lootGain, interest: rr.interest,
          vpGain: rr.vpGain, robbed: rr.robbed, raidedBy: rr.raidedBy, sentSurvivors: rr.sentSurvivors, sentLost: rr.sentLost, wallsDecayed: rr.wallsDecayed,
          atk: R.finalPlans[pid].atk, sup: R.finalPlans[pid].sup, supKills: rr.supKills, supKilledN: rr.supKilledN, supBack: rr.supBack, supLost: rr.supLost,
          rejectedHome: (rr.rejectedHome?.a || 0) + (rr.rejectedHome?.s || 0), reserveSide: R.finalPlans[pid].reserveSide ?? 0, vpStolen: rr.vpStolen || 0 };
        if (G.phase === 'results') v.mission = R.missionResults?.[pid] || null;
      }
      if (G.phase === 'vote') v.myVote = R.votes[pid] ?? null;
      return v;
    }
    // ---------- mentés / visszaállítás (a tablet frissítése ne vigye el a játékot) ----------
    save() {
      const R = this.R && { ...this.R, ready: [...(this.R.ready || [])] };
      return JSON.stringify({ v: 1, G: this.G, R, seed: this.seed, rng: this.r.getState(), narrSeq: this.narrSeq, councilTable: this.councilTable, speed: this.speed });
    }
    static restore(json, opts = {}) {
      const d = JSON.parse(json); if (d.v !== 1) return null;
      const gm = new GameMaster({ ...opts, seed: d.seed, speed: d.speed });
      gm.r.setState(d.rng); gm.G = { seen: {}, help: null, brief: false, introStep: 0, ...d.G }; gm.narrSeq = d.narrSeq; gm.councilTable = d.councilTable;
      gm.R = d.R && { ...d.R, ready: new Set(d.R.ready) };
      if (gm.G.phase === 'treasury' && gm.R?.tr?.open && !gm.G.brief) gm.R.tr.nextTickAt = now() + 4000 / gm.speed;
      if (gm.G.phase === 'duel' && gm.R?.duel?.running) {   // félbeszakadt párbaj: a tablet utoljára mentett állása dönt (egyenlőnél döntetlen)
        const D = gm.R.duel;
        D.pairs.forEach((pr, i) => { if (D.finished[i]) return; const sc = (D.live && D.live[i]) || [0, 0];
          D.score[pr[0]] = sc[0]; D.score[pr[1]] = sc[1]; D.finished[i] = sc[0] > sc[1] ? pr[0] : sc[1] > sc[0] ? pr[1] : 'tie'; });
        D.running = false;
      }
      return gm;
    }
  }

  root.Korona = { GameMaster, COLORS, SIDES, MG, DUELS, MISSIONS, COUNCIL, T };
})(typeof window !== 'undefined' ? window : globalThis);
