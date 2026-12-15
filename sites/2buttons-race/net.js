// Gioco online fra due persone: stanza con un codice di 4 lettere.
// Il segnale passa da un canale "broadcast" (Supabase Realtime, protocollo Phoenix scritto qui senza librerie);
// appena possibile i due browser si collegano direttamente con WebRTC (data channel non ordinato, senza ritrasmissioni)
// e lo stato delle auto viaggia da lì. Se il collegamento diretto non riesce, i messaggi passano dal canale.
// Con ?net=local il canale è un BroadcastChannel del browser: due schede sulla stessa macchina (solo per le prove).
import { NET } from './net-config.js';

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];

/** Codice stanza leggibile: niente lettere che si confondono (I, O, 0, 1). */
export function roomCode() {
  const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let s = '';
  for (let k = 0; k < 4; k++) s += A[Math.floor(Math.random() * A.length)];
  return s;
}

// --------------------------------------------------------------------------------------------
// Canale di segnale: Supabase Realtime (WebSocket Phoenix) oppure BroadcastChannel locale
// --------------------------------------------------------------------------------------------
function supabaseChannel(room, onMsg, onState) {
  const url = `${NET.url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(NET.key)}&vsn=1.0.0`;
  const topic = `realtime:twobuttons-race-${room}`;
  let ws, ref = 0, hb = null, joined = false, closed = false, retry = 0;
  const queue = [];
  const raw = (o) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify(o)); };
  const connect = () => {
    ws = new WebSocket(url);
    ws.onopen = () => {
      retry = 0;
      raw({ topic, event: 'phx_join', ref: String(++ref), payload: { config: { broadcast: { self: false, ack: false }, presence: { key: '' }, postgres_changes: [], private: false } } });
      hb = setInterval(() => raw({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: String(++ref) }), 25000);
    };
    ws.onmessage = (e) => {
      let m; try { m = JSON.parse(e.data); } catch (err) { return; }
      if (m.topic !== topic) return;
      if (m.event === 'phx_reply' && !joined) {
        if (m.payload && m.payload.status === 'ok') { joined = true; onState('open'); queue.splice(0).forEach(send); }
        else onState('error');
      } else if (m.event === 'broadcast' && m.payload && m.payload.event === 'm') onMsg(m.payload.payload);
    };
    ws.onclose = () => {
      clearInterval(hb); joined = false;
      if (closed) return;
      onState('reconnecting');
      setTimeout(connect, Math.min(8000, 500 * 2 ** retry++));
    };
    ws.onerror = () => {};
  };
  const send = (payload) => {
    if (!joined) { if (queue.length < 50) queue.push(payload); return; }
    raw({ topic, event: 'broadcast', ref: String(++ref), payload: { type: 'broadcast', event: 'm', payload } });
  };
  connect();
  return { send, close() { closed = true; raw({ topic, event: 'phx_leave', payload: {}, ref: String(++ref) }); clearInterval(hb); ws && ws.close(); } };
}

function localChannel(room, onMsg, onState) {
  const bc = new BroadcastChannel(`twobuttons-race-${room}`);
  bc.onmessage = (e) => onMsg(e.data);
  setTimeout(() => onState('open'), 0);
  return { send: (m) => bc.postMessage(m), close: () => bc.close() };
}

export const netAvailable = () => new URLSearchParams(location.search).get('net') === 'local' || !!(NET.url && NET.key);

// --------------------------------------------------------------------------------------------
// Stanza: chi crea è l'host (posizione 1 in griglia), chi entra è l'ospite
// --------------------------------------------------------------------------------------------
/**
 * joinRoom(code, { host, onMessage(msg), onPeer(bool), onStatus(text) })
 * Restituisce { send(msg), sendFast(msg), close(), link: 'diretto' | 'relay' }.
 * send: messaggi importanti (sempre consegnati: canale o data channel affidabile).
 * sendFast: stato delle auto (data channel non affidabile; senza WebRTC passa dal canale, a frequenza ridotta).
 */
export function joinRoom(code, { host, onMessage, onPeer, onStatus }) {
  const me = Math.random().toString(36).slice(2, 10);
  const local = new URLSearchParams(location.search).get('net') === 'local';
  let peer = null, lastSeen = 0, pc = null, dcFast = null, dcSafe = null, makingOffer = false;
  const api = { link: 'relay', peer: () => !!peer, close };

  const ch = (local ? localChannel : supabaseChannel)(code, onSignal, (s) => {
    if (s === 'open') { onStatus('waiting'); ch.send({ k: 'hello', from: me, host }); }
    if (s === 'error') onStatus('error');
    if (s === 'reconnecting') onStatus('reconnecting');
  });

  // presenza: un saluto ogni 2 s; se l'altro tace per 6 s è uscito
  const ping = setInterval(() => {
    ch.send({ k: 'hello', from: me, host });
    if (peer && performance.now() - lastSeen > 6000) dropPeer();
  }, 2000);

  function dropPeer() {
    peer = null; api.link = 'relay';
    if (pc) { pc.close(); pc = null; dcFast = dcSafe = null; }
    onPeer(false);
  }

  function onSignal(m) {
    if (!m || m.from === me) return;
    if (m.to && m.to !== me) return;
    if (peer && m.from !== peer) return;     // la stanza è per due: un terzo viene ignorato
    lastSeen = performance.now();
    if (m.k === 'hello' || m.k === 'hi') {
      if (m.host === host) { onStatus(host ? 'taken' : 'nohost'); return; }
      if (!peer) {
        peer = m.from; onPeer(true);
        if (m.k === 'hello') ch.send({ k: 'hi', from: me, to: peer, host });
        if (host) startRtc();                 // è l'host a proporre il collegamento diretto
      }
      return;
    }
    if (m.k === 'bye') { dropPeer(); return; }
    if (m.k === 'rtc') { onRtc(m); return; }
    if (m.k === 'msg') onMessage(m.d);
  }

  // ------------------------------------------------------------------ WebRTC
  function wire(dc) {
    dc.onopen = () => { if (dcFast && dcFast.readyState === 'open' && dcSafe && dcSafe.readyState === 'open') { api.link = 'direct'; onStatus('direct'); } };
    dc.onclose = () => { api.link = 'relay'; };
    dc.onmessage = (e) => { lastSeen = performance.now(); try { onMessage(JSON.parse(e.data)); } catch (err) { /* messaggio rotto */ } };
  }
  function newPc() {
    if (typeof RTCPeerConnection === 'undefined') return null;
    pc = new RTCPeerConnection({ iceServers: ICE });
    pc.onicecandidate = (e) => { if (e.candidate) ch.send({ k: 'rtc', from: me, to: peer, ice: e.candidate.toJSON() }); };
    pc.ondatachannel = (e) => {
      if (e.channel.label === 'fast') dcFast = e.channel; else dcSafe = e.channel;
      wire(e.channel);
    };
    pc.onconnectionstatechange = () => { if (pc && pc.connectionState === 'failed') { api.link = 'relay'; onStatus('relay'); } };
    return pc;
  }
  async function startRtc() {
    if (!newPc()) return;
    dcFast = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 });
    dcSafe = pc.createDataChannel('safe');
    wire(dcFast); wire(dcSafe);
    makingOffer = true;
    try {
      await pc.setLocalDescription(await pc.createOffer());
      ch.send({ k: 'rtc', from: me, to: peer, sdp: pc.localDescription.toJSON() });
    } finally { makingOffer = false; }
  }
  async function onRtc(m) {
    try {
      if (m.sdp) {
        if (m.sdp.type === 'offer') {
          if (pc) pc.close();
          newPc();
          await pc.setRemoteDescription(m.sdp);
          await pc.setLocalDescription(await pc.createAnswer());
          ch.send({ k: 'rtc', from: me, to: peer, sdp: pc.localDescription.toJSON() });
        } else if (pc && !makingOffer) await pc.setRemoteDescription(m.sdp);
      } else if (m.ice && pc) await pc.addIceCandidate(m.ice);
    } catch (err) { console.warn('WebRTC', err); }
  }

  // ------------------------------------------------------------------ invio
  let relayT = 0;
  api.send = (d) => {
    if (dcSafe && dcSafe.readyState === 'open') dcSafe.send(JSON.stringify(d));
    else ch.send({ k: 'msg', from: me, to: peer, d });
  };
  api.sendFast = (d) => {
    if (dcFast && dcFast.readyState === 'open') { dcFast.send(JSON.stringify(d)); return; }
    // senza collegamento diretto: al massimo 10 messaggi al secondo sul canale
    const now = performance.now();
    if (now - relayT < 100) return;
    relayT = now;
    ch.send({ k: 'msg', from: me, to: peer, d });
  };
  function close() {
    clearInterval(ping);
    ch.send({ k: 'bye', from: me });
    if (pc) pc.close();
    setTimeout(() => ch.close(), 100);
  }
  return api;
}
