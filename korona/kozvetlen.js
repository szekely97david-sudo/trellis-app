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
      p = this.peers[id] = { key, remote, onMsg, state: 'connecting', dc: null, pc: null, rtt: [], lost: 0, sent: 0, q: [],
        send: s => { if (p.state === 'open') { try { p.dc.send(s); return true; } catch (e) {} } return false; } };
      if (!Direct.supported() || !this.net.myId || !this.net.myId()) { p.state = 'failed'; return p; }
      let pc; try { pc = p.pc = new RTCPeerConnection({ iceServers: ICE }); } catch (e) { p.state = 'failed'; return p; }
      pc.onicecandidate = e => { if (e.candidate) this.net.sendSig(remote, { k: key, c: e.candidate.toJSON() }); };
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
    ping(p) { p.sent++; return p.send('\u0001' + performance.now()); }
    close(key) {
      for (const id in this.peers) { const p = this.peers[id]; if (p.key !== key) continue;
        p.state = 'closed'; clearTimeout(p.timer); try { p.dc && p.dc.close(); } catch (e) {} try { p.pc && p.pc.close(); } catch (e) {} delete this.peers[id]; }
      for (const id in this.pending) if (id.startsWith(key + '|')) delete this.pending[id];
    }
  }
  root.KoronaDirect = Direct;
})(window);
