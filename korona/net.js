/* Kapcsolat a tablet (játékvezető) és a telefonok között.
   LocalNet:    egy böngészőn belül, több lapon (próbakör: ?local).
   FirebaseNet: valódi telefonokkal, Firebase Realtime Database + névtelen belépés.
   Mindkettőnek ugyanaz a felülete: tablet: onAction / publish, telefon: send / onState.

   Adatszerkezet a Firebase-ben (rooms/<SZOBA>/…), a jogosultságokat a database.rules.json védi:
     host        a tablet felhasználó-azonosítója (az első tablet foglalja le a szobát)
     pub         nyilvános állás (JSON-szöveg) — mindenki olvashatja, csak a tablet írhatja
     priv/<uid>  egy játékos privát nézete — csak ő és a tablet olvashatja, csak a tablet írja
     acts/<id>   a telefonok lépései {t: uid, a: JSON, ts} — bárki a SAJÁT nevében ír, csak a tablet olvassa
     save        a tablet mentése (frissítés / újraindítás után innen is folytatható) — csak a tablet */
(function (root) {
  'use strict';
  const SDK = 'https://www.gstatic.com/firebasejs/10.14.1/';

  class LocalNet {
    constructor(room) { this.ch = new BroadcastChannel('korona-' + room); this.handlers = {}; this.ch.onmessage = e => { const h = this.handlers[e.data.kind]; if (h) h(e.data); }; }
    get kind() { return 'local'; }
    serverOffset() { return 0; }
    clockOffset() { return 0; }
    ready() { return Promise.resolve(); }
    // tablet oldal
    onAction(cb) { this.handlers.act = d => cb(d.token, d.action); }
    publish(pub, privByToken) { this.ch.postMessage({ kind: 'state', pub, priv: privByToken }); }
    saveGame() {} loadGame() { return Promise.resolve(null); } clearGame() {}
    publishLive(str) { this.ch.postMessage({ kind: 'live', s: str }); }
    onLive(cb) { this.handlers.live = d => { try { cb(JSON.parse(d.s)); } catch (e) {} }; }
    // telefon oldal
    send(token, action) { this.ch.postMessage({ kind: 'act', token, action }); }
    onState(token, cb) { this.handlers.state = d => cb(d.pub, d.priv[token] || null); }
  }

  // ---------- Firebase ----------
  function loadScript(src) {
    return new Promise((ok, fail) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => fail(new Error('Nem tölthető: ' + src)); document.head.appendChild(s); });
  }
  let sdkP = null;
  function loadSdk() {
    // csak a helyi tesztoldalnak (_fbteszt.html): memóriabeli Firebase-utánzat
    try { if (root.parent !== root && root.parent.__KORONA_FBMOCK) { root.firebase = root.parent.__KORONA_FBMOCK(root); return Promise.resolve(); } } catch (e) {}
    if (!sdkP) sdkP = loadScript(SDK + 'firebase-app-compat.js')
      .then(() => Promise.all([loadScript(SDK + 'firebase-auth-compat.js'), loadScript(SDK + 'firebase-database-compat.js')]))
      .then(() => { if (!firebase.apps.length) firebase.initializeApp(root.KORONA_FIREBASE); });
    return sdkP;
  }
  // kis sáv a képernyő tetején, ha nincs kapcsolat / hiba van
  function banner(text, bad) {
    let b = document.getElementById('netBanner');
    if (!text) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'netBanner'; document.body.appendChild(b); }
    b.style.cssText = 'position:fixed;left:0;right:0;top:0;z-index:9999;padding:10px 14px;text-align:center;font:600 16px system-ui,sans-serif;color:#fff;background:' + (bad ? '#b3261e' : '#6b5a12');
    b.textContent = text;
  }

  class FirebaseNet {
    constructor(room, role) {
      this.room = room; this.role = role; this.uid = null; this.queue = [];
      this.lastPriv = {}; this.pubT = null; this.pending = null; this.offset = 0;
      this._ready = this.init().catch(e => { console.error(e); banner('⚠️ ' + (e.userText || 'Nem sikerült kapcsolódni a szerverhez. Van internet? Frissítsd az oldalt.'), true); throw e; });
    }
    get kind() { return 'firebase'; }
    // a Firebase-szerver órájához mért eltérés (ms): szerveridő = Date.now() + offset
    serverOffset() { return this.offset; }
    // telefon: mennyit kell a saját órához adni, hogy a TABLET óráját kapjuk (a tablet a pub.srvOff-ban küldi a sajátját).
    // Nem a pub.serverNow-ból számoljuk: a régebben érkezett állás időbélyege elavult, és elcsúsztatta a minijáték kezdetét.
    clockOffset(pub) { return this.offset - ((pub && pub.srvOff) || 0); }
    ready() { return this._ready; }
    async init() {
      let mock = false; try { mock = root.parent !== root && !!root.parent.__KORONA_FBMOCK; } catch (e) {}
      if (!root.KORONA_FIREBASE && !mock) { const e = new Error('no config'); e.userText = 'A Firebase még nincs beállítva (korona/firebase-config.js).'; throw e; }
      await loadSdk();
      const auth = firebase.auth();
      await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);   // ugyanaz a telefon = ugyanaz a játékos, frissítés után is
      const user = auth.currentUser || (await new Promise(ok => { const u = auth.onAuthStateChanged(x => { u(); ok(x); }); })) || (await auth.signInAnonymously()).user;
      this.uid = user.uid;
      const db = firebase.database();
      this.ref = db.ref('rooms/' + this.room);
      db.ref('.info/serverTimeOffset').on('value', s => { this.offset = s.val() || 0; });
      let wasOn = false;
      db.ref('.info/connected').on('value', s => {
        if (s.val()) { wasOn = true; banner(null); }
        else if (wasOn) banner('📵 Megszakadt a kapcsolat… újrapróbálom', false);
      });
      if (this.role === 'host') {
        const r = await this.ref.child('host').transaction(cur => (cur == null || cur === this.uid) ? this.uid : undefined);
        if (r.snapshot.val() !== this.uid) { const e = new Error('room taken'); e.userText = 'Ezt a szobát egy másik tablet vezeti. Nyiss új szobát (room= nélkül).'; throw e; }
      }
      const q = this.queue; this.queue = null; q.forEach(f => f());
    }
    later(f) { if (this.queue) this.queue.push(f); else f(); }

    // ---------- tablet ----------
    onAction(cb) {
      this.later(() => this.ref.child('acts').on('child_added', s => {
        const v = s.val(); s.ref.remove();
        if (!v || typeof v.t !== 'string' || v.t === 'host') return;
        if (Date.now() + this.offset - (v.ts || 0) > 60000) return;     // régi, a tablet kiesése előtti lépés
        let a; try { a = JSON.parse(v.a); } catch (e) { return; }
        cb(v.t, a);
      }));
    }
    // túl sűrű frissítésnél (minijáték, kincstár) 120 ms-onként egyszer írunk
    publish(pub, priv) {
      this.pending = { pub, priv };
      if (this.pubT) return;
      this.pubT = setTimeout(() => { this.pubT = null; const p = this.pending; this.pending = null; this.later(() => this.flush(p.pub, p.priv)); }, 120);
    }
    flush(pub, priv) {
      const up = { pub: JSON.stringify(pub) };
      for (const t in priv) { const s = JSON.stringify(priv[t]); if (this.lastPriv[t] !== s) { this.lastPriv[t] = s; up['priv/' + t] = s; } }
      this.ref.update(up).catch(e => console.warn('publish', e));
    }
    // párbaj közben a gyors állás külön, kicsi ágon megy (live), nem a teljes pub-bal; ha a szabály még nem engedi, csendben marad a pub.duelLive
    publishLive(str) {
      if (this.liveBad) return;
      this.later(() => this.ref.child('live').set(str).catch(e => { this.liveBad = true; console.warn('live: a database.rules.json-ba kell a live ág', e); }));
    }
    saveGame(str) { this.later(() => this.ref.child('save').set(str).catch(e => console.warn('save', e))); }
    loadGame() { return this._ready.then(() => this.ref.child('save').get()).then(s => s.val()); }
    clearGame() { return this._ready.then(() => this.ref.update({ save: null, pub: null, priv: null, acts: null, live: null })); }

    // ---------- telefon ----------
    send(_token, action) {
      this.later(() => this.ref.child('acts').push({ t: this.uid, a: JSON.stringify(action), ts: firebase.database.ServerValue.TIMESTAMP }).catch(e => console.warn('send', e)));
    }
    onState(_token, cb) {
      let pub = null, priv = null;
      const fire = () => { if (pub) cb(pub, priv); };
      this.later(() => {
        this.ref.child('pub').on('value', s => { try { pub = s.val() ? JSON.parse(s.val()) : null; } catch (e) { pub = null; } fire(); });
        this.ref.child('priv/' + this.uid).on('value', s => { try { priv = s.val() ? JSON.parse(s.val()) : null; } catch (e) { priv = null; } fire(); });
      });
    }
  }

  FirebaseNet.prototype.onLive = function (cb) {
    this.later(() => this.ref.child('live').on('value', s => { const v = s.val(); if (!v) return; try { cb(JSON.parse(v)); } catch (e) {} }));
  };

  function makeToken() { return Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join(''); }
  function getToken(room) {
    const local = new URLSearchParams(location.search).has('local');
    const store = local ? sessionStorage : localStorage, key = 'korona-token-' + room;
    let t = store.getItem(key); if (!t) { t = makeToken(); store.setItem(key, t); }
    return t;
  }
  const isLocal = () => new URLSearchParams(location.search).has('local');
  // role: 'host' (tablet) vagy 'phone'
  function open(room, role) { return isLocal() ? new LocalNet(room) : new FirebaseNet(room, role); }
  root.KoronaNet = { LocalNet, FirebaseNet, getToken, open, isLocal };
})(window);
