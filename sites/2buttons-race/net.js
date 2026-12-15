// Gioco online da 2 a 4 persone: stanza con un codice di 4 lettere.
// La stanza è simmetrica: non c'è un "creatore" da aspettare. Chi è entrato per primo (ora di ingresso più vecchia)
// fa da host e dà il via; se esce, il ruolo passa da solo al successivo. Chiunque può premere "Start".
// Il segnale passa da un canale "broadcast" (Supabase Realtime, protocollo Phoenix scritto qui senza librerie);
// appena possibile ogni coppia di browser si collega direttamente con WebRTC (rete a maglia: al massimo 6 collegamenti)
// e lo stato delle auto viaggia da lì. Se il collegamento diretto non riesce, i messaggi passano dal canale.
// Con ?net=local il canale è un BroadcastChannel del browser: più schede sulla stessa macchina (solo per le prove).
import { NET } from './net-config.js';

const ICE = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }];
export const MAX_PLAYERS = 4;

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
  // il telefono torna in primo piano: se il socket è morto mentre la pagina era nascosta, si riapre subito
  const wake = () => { if (!document.hidden && !closed && ws && ws.readyState > 1) { retry = 0; connect(); } };
  document.addEventListener('visibilitychange', wake);
  connect();
  return {
    send,
    close() { closed = true; document.removeEventListener('visibilitychange', wake); raw({ topic, event: 'phx_leave', payload: {}, ref: String(++ref) }); clearInterval(hb); ws && ws.close(); },
  };
}

function localChannel(room, onMsg, onState) {
  const bc = new BroadcastChannel(`twobuttons-race-${room}`);
  bc.onmessage = (e) => onMsg(e.data);
  setTimeout(() => onState('open'), 0);
  return { send: (m) => bc.postMessage(m), close: () => bc.close() };
}

export const netAvailable = () => new URLSearchParams(location.search).get('net') === 'local' || !!(NET.url && NET.key);

// identità nella stanza: resta la stessa se la pagina si ricarica (succede sui telefoni quando si cambia app
// per mandare il link), così chi ha creato la stanza resta il primo e nessuno resta ad aspettare
function identity(code) {
  const k = `twobuttons-race-room-${code}`;
  try {
    const old = JSON.parse(sessionStorage.getItem(k) || 'null');
    if (old && old.id && old.t0) return old;
  } catch (e) { /* niente */ }
  const id = { id: Math.random().toString(36).slice(2, 10), t0: Date.now() };
  try { sessionStorage.setItem(k, JSON.stringify(id)); } catch (e) { /* niente */ }
  return id;
}

// --------------------------------------------------------------------------------------------
// Stanza
// --------------------------------------------------------------------------------------------
/**
 * joinRoom(code, { getInfo(), onMessage(msg, fromId), onMembers(list), onStatus(text) })
 * getInfo(): quello che gli altri vedono di me (nome, auto, colore).
 * onMembers(list): [{ id, t0, info, me, direct }] in ordine di posto (il primo è l'host), al massimo 4.
 * Restituisce { me, members(), send(msg, toId?), sendFast(msg), refresh(), close() }.
 */
export function joinRoom(code, { getInfo, onMessage, onMembers, onStatus }) {
  const { id: me, t0 } = identity(code);
  const sid = Math.random().toString(36).slice(2, 8);   // cambia a ogni caricamento della pagina
  const local = new URLSearchParams(location.search).get('net') === 'local';
  const peers = new Map();      // id → { t0, info, seen, pc, fast, safe, direct, makingOffer }
  let lastList = '';
  const api = { me, t0 };

  const ch = (local ? localChannel : supabaseChannel)(code, onSignal, (s) => {
    if (s === 'open') { onStatus('open'); hello(); }
    if (s === 'error') onStatus('error');
    if (s === 'reconnecting') onStatus('reconnecting');
  });
  const hello = (to) => ch.send({ k: 'hello', from: me, sid, t0, info: getInfo(), to });

  // presenza: un saluto ogni 2 s; chi tace per 15 s è uscito (un telefono lento può fermarsi qualche secondo mentre
  // prepara la grafica); chi chiude la pagina manda "bye" ed esce subito
  const ping = setInterval(() => {
    hello();
    const now = performance.now();
    for (const [id, p] of peers) if (now - p.seen > 15000) drop(id);
  }, 2000);

  function members() {
    const list = [{ id: me, t0, info: getInfo(), me: true, direct: true }];
    for (const [id, p] of peers) list.push({ id, t0: p.t0, info: p.info, me: false, direct: p.direct });
    list.sort((a, b) => a.t0 - b.t0 || (a.id < b.id ? -1 : 1));
    return list;
  }
  function changed(force) {
    const list = members();
    const sig = JSON.stringify(list.map((m) => [m.id, m.info, m.direct]));
    if (!force && sig === lastList) return;
    lastList = sig;
    onMembers(list);
  }
  function drop(id) {
    const p = peers.get(id);
    if (!p) return;
    if (p.pc) p.pc.close();
    peers.delete(id);
    changed(true);
  }

  function onSignal(m) {
    if (!m || m.from === me) return;
    if (m.to && m.to !== me) return;
    let p = peers.get(m.from);
    if (m.k === 'bye') { drop(m.from); return; }
    if (m.k === 'hello') {
      // stesso giocatore con la pagina ricaricata: il vecchio collegamento diretto non vale più
      if (p && p.sid !== m.sid) { if (p.pc) p.pc.close(); peers.delete(m.from); p = null; }
      if (!p) {
        p = { sid: m.sid, t0: m.t0, info: m.info, seen: 0, pc: null, fast: null, safe: null, direct: false, makingOffer: false };
        peers.set(m.from, p);
        hello(m.from);                       // risposta subito: l'altro mi vede senza aspettare il prossimo giro
        if (me < m.from) startRtc(m.from, p); // il collegamento diretto lo propone l'id più basso
      }
      p.t0 = m.t0; p.info = m.info; p.seen = performance.now();
      changed();
      return;
    }
    if (!p) return;
    p.seen = performance.now();
    if (m.k === 'rtc') { onRtc(m.from, p, m); return; }
    if (m.k === 'msg') {
      // stato delle auto arrivato dal relay mentre c'è il collegamento diretto: è un doppione
      if (m.fast && p.direct) return;
      onMessage(m.d, m.from);
    }
  }

  // ------------------------------------------------------------------ WebRTC, uno per ogni altro giocatore
  function wire(id, p, dc) {
    dc.onopen = () => {
      if (p.fast && p.fast.readyState === 'open' && p.safe && p.safe.readyState === 'open') { p.direct = true; changed(); }
    };
    dc.onclose = () => { p.direct = false; changed(); };
    dc.onmessage = (e) => { p.seen = performance.now(); try { onMessage(JSON.parse(e.data), id); } catch (err) { /* messaggio rotto */ } };
  }
  function newPc(id, p) {
    if (typeof RTCPeerConnection === 'undefined') return null;
    if (p.pc) p.pc.close();
    const pc = new RTCPeerConnection({ iceServers: ICE });
    p.pc = pc; p.direct = false;
    pc.onicecandidate = (e) => { if (e.candidate) ch.send({ k: 'rtc', from: me, to: id, ice: e.candidate.toJSON() }); };
    pc.ondatachannel = (e) => {
      if (e.channel.label === 'fast') p.fast = e.channel; else p.safe = e.channel;
      wire(id, p, e.channel);
    };
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') { p.direct = false; changed(); } };
    return pc;
  }
  async function startRtc(id, p) {
    const pc = newPc(id, p);
    if (!pc) return;
    p.fast = pc.createDataChannel('fast', { ordered: false, maxRetransmits: 0 });
    p.safe = pc.createDataChannel('safe');
    wire(id, p, p.fast); wire(id, p, p.safe);
    p.makingOffer = true;
    try {
      await pc.setLocalDescription(await pc.createOffer());
      ch.send({ k: 'rtc', from: me, to: id, sdp: pc.localDescription.toJSON() });
    } catch (err) { console.warn('WebRTC', err); } finally { p.makingOffer = false; }
  }
  async function onRtc(id, p, m) {
    try {
      if (m.sdp) {
        if (m.sdp.type === 'offer') {
          const pc = newPc(id, p);
          if (!pc) return;
          await pc.setRemoteDescription(m.sdp);
          await pc.setLocalDescription(await pc.createAnswer());
          ch.send({ k: 'rtc', from: me, to: id, sdp: pc.localDescription.toJSON() });
        } else if (p.pc && !p.makingOffer) await p.pc.setRemoteDescription(m.sdp);
      } else if (m.ice && p.pc) await p.pc.addIceCandidate(m.ice);
    } catch (err) { console.warn('WebRTC', err); }
  }

  // ------------------------------------------------------------------ invio
  /** messaggi importanti, a tutti o a uno solo: canale affidabile diretto, altrimenti il relay */
  api.send = (d, to) => {
    let relay = false;
    for (const [id, p] of peers) {
      if (to && id !== to) continue;
      if (p.safe && p.safe.readyState === 'open') p.safe.send(JSON.stringify(d));
      else relay = true;
    }
    if (relay) ch.send({ k: 'msg', from: me, to, d });
  };
  /** stato delle auto: diretto senza ritrasmissioni; chi non ha il diretto lo riceve dal relay a 10 Hz */
  let relayT = 0;
  api.sendFast = (d) => {
    let relay = false;
    const s = JSON.stringify(d);
    for (const p of peers.values()) {
      if (p.fast && p.fast.readyState === 'open' && p.direct) p.fast.send(s);
      else relay = true;
    }
    if (!relay) return;
    const now = performance.now();
    if (now - relayT < 100) return;
    relayT = now;
    ch.send({ k: 'msg', from: me, fast: true, d });
  };
  api.members = members;
  api.refresh = () => { hello(); changed(true); };
  api.close = () => {
    clearInterval(ping);
    ch.send({ k: 'bye', from: me });
    for (const p of peers.values()) if (p.pc) p.pc.close();
    setTimeout(() => ch.close(), 100);
  };
  // al primo giro la lista contiene solo me
  setTimeout(() => changed(true), 0);
  return api;
}
