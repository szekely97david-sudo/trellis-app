/* Közvetlen kapcsolat két telefon között (WebRTC adatcsatorna), ugyanazon a Wi-Fi-n / hotspoton.
   A felépítéshez a szerver kell (sig ág), utána a csomagok nem mennek ki az internetre: ~10–30 ms.
   Ha nem jön létre (a hotspot / router nem engedi), a state 'failed' lesz, és minden megy tovább a szerveren át —
   a játék ezt csak gyorsításnak használja, sosem várja meg. */
(function (root) {
  'use strict';
  const ICE = [{ urls: 'stun:stun.l.google.com:19302' }];
  class Direct {
    constructor(net) {
      this.net = net; this.peers = {}; this.pending = {};
      if (net.onSig) net.onSig((from, m) => this.sig(from, m));
    }
    static supported() { return typeof RTCPeerConnection === 'function'; }
    // key: a kapcsolat közös neve (pl. a párbaj azonosítója), remote: a másik telefon azonosítója
    open(key, remote, onMsg) {
      const id = key + '|' + remote; let p = this.peers[id];
      if (p) { p.onMsg = onMsg; return p; }
      p = this.peers[id] = { key, remote, onMsg, state: 'connecting', dc: null, pc: null, rtt: [], lost: 0, sent: 0, q: [], gotSig: false, rTypes: {}, lTypes: {}, ice: '',
        send: s => { if (p.state === 'open') { try { p.dc.send(s); return true; } catch (e) {} } return false; } };
      if (!Direct.supported() || !this.net.myId || !this.net.myId()) { p.state = 'failed'; return p; }
      let pc; try { pc = p.pc = new RTCPeerConnection({ iceServers: ICE }); } catch (e) { p.state = 'failed'; return p; }
      pc.onicecandidate = e => { if (e.candidate) { const t = Direct.cType(e.candidate.candidate); if (t) p.lTypes[t] = 1; this.net.sendSig(remote, { k: key, c: e.candidate.toJSON() }); } };
      pc.oniceconnectionstatechange = () => { p.ice = pc.iceConnectionState; };
      pc.onconnectionstatechange = () => { if (['failed', 'closed', 'disconnected'].includes(pc.connectionState) && p.state !== 'closed') p.state = 'failed'; };
      const setup = dc => {
        p.dc = dc;
        dc.onopen = () => { p.state = 'open'; p.openAt = performance.now(); };
        dc.onclose = () => { if (p.state !== 'closed') p.state = 'failed'; };
        dc.onmessage = e => this.msg(p, e.data);
      };
      if (this.net.myId() < remote) {
        setup(pc.createDataChannel('k', { ordered: false, maxRetransmits: 0 }));
        pc.createOffer().then(o => pc.setLocalDescription(o)).then(() => this.net.sendSig(remote, { k: key, sdp: pc.localDescription.toJSON() })).catch(() => { p.state = 'failed'; });
      } else pc.ondatachannel = e => setup(e.channel);
      p.timer = setTimeout(() => { if (p.state === 'connecting') p.state = 'failed'; }, 12000);
      (this.pending[id] || []).forEach(m => this.sig(remote, m)); delete this.pending[id];
      return p;
    }
    async sig(from, m) {
      if (!m || !m.k) return;
      const id = m.k + '|' + from, p = this.peers[id];
      if (!p) { (this.pending[id] = this.pending[id] || []).push(m); return; }
      const pc = p.pc; if (!pc) return;
      p.gotSig = true; if (m.c) { const t = Direct.cType(m.c.candidate); if (t) p.rTypes[t] = 1; }
      try {
        if (m.sdp) {
          await pc.setRemoteDescription(m.sdp);
          for (const c of p.q.splice(0)) await pc.addIceCandidate(c).catch(() => {});
          if (m.sdp.type === 'offer') { const a = await pc.createAnswer(); await pc.setLocalDescription(a); this.net.sendSig(from, { k: m.k, sdp: pc.localDescription.toJSON() }); }
        } else if (m.c) {
          if (pc.remoteDescription) await pc.addIceCandidate(m.c).catch(() => {}); else p.q.push(m.c);
        }
      } catch (e) { console.warn('közvetlen kapcsolat', e); p.state = 'failed'; }
    }
    msg(p, data) {
      if (typeof data !== 'string') return;
      if (data[0] === '\u0001') { p.send('\u0002' + data.slice(1)); return; }                       // ping → pong
      if (data[0] === '\u0002') { const t = +data.slice(1); if (t) p.rtt.push(performance.now() - t); return; }
      if (p.onMsg) p.onMsg(data);
    }
    // egy jelölt típusa: host (helyi cím; „mdns”, ha a böngésző elrejti xxx.local névvel) / srflx (a kifelé látszó cím) / relay
    static cType(c) {
      const f = String(c || '').split(' '); if (f.length < 8) return '';
      return f[7] === 'host' && /\.local$/i.test(f[4]) ? 'mdns' : f[7];
    }
    // Melyik hálózaton van ez az eszköz? A böngésző a Wi-Fi nevét nem árulja el, de a STUN-szerver megmondja, milyen
    // internet-címen látszunk kifelé. Akik ugyanazon a routeren / hotspoton vannak, ugyanazon a címen jönnek ki.
    // A címet nem küldjük el, csak egy rövid ujjlenyomatát (grp), így a tablet csoportosítani tud, de a címet nem látja.
    static async probe(ms = 3000) {
      const out = { grp: null, host: 'none', stun: false };
      if (!Direct.supported()) return out;
      let pc; try { pc = new RTCPeerConnection({ iceServers: ICE }); pc.createDataChannel('p'); } catch (e) { return out; }
      const v4 = [], v6 = [];
      pc.onicecandidate = e => {
        const c = e.candidate && e.candidate.candidate; if (!c) return;
        const f = c.split(' '), t = Direct.cType(c);
        if (t === 'mdns') { if (out.host === 'none') out.host = 'mdns'; }
        else if (t === 'host') out.host = 'ip';
        else if (t === 'srflx') { out.stun = true; (f[4].includes(':') ? v6 : v4).push(f[4]); }
      };
      try {
        await pc.setLocalDescription(await pc.createOffer());
        await new Promise(r => { const tm = setTimeout(r, ms); pc.onicegatheringstatechange = () => { if (pc.iceGatheringState === 'complete') { clearTimeout(tm); r(); } }; });
      } catch (e) {}
      try { pc.close(); } catch (e) {}
      // IPv4: a teljes cím (a router mögött mindenki ugyanazt kapja); IPv6: az első 4 tag (a helyi hálózat előtagja)
      const key = v4.length ? v4[0] : v6.length ? v6[0].split(':').slice(0, 4).join(':') : null;
      if (key) out.grp = await Direct.fp('korona|' + key);
      return out;
    }
    static async fp(s) {
      try { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
        return Array.from(h.slice(0, 5), b => b.toString(16).padStart(2, '0')).join(''); }
      catch (e) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(16); }
    }
    ping(p) { p.sent++; return p.send('\u0001' + performance.now()); }
    close(key) {
      for (const id in this.peers) { const p = this.peers[id]; if (p.key !== key) continue;
        p.state = 'closed'; clearTimeout(p.timer); try { p.dc && p.dc.close(); } catch (e) {} try { p.pc && p.pc.close(); } catch (e) {} delete this.peers[id]; }
      for (const id in this.pending) if (id.startsWith(key + '|')) delete this.pending[id];
    }
  }
  root.KoronaDirect = Direct;
})(window);
