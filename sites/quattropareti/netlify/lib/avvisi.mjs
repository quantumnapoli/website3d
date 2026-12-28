// Notifiche: elenco in pagina per ogni iscritto e, se l'ha attivata, notifica push sul telefono o sul computer.
// Le chiavi per il push nascono al primo uso e restano nell'archivio privato del sito.
import { generateVAPIDKeys, sendNotification } from 'web-push';
import { archivio, leggi, modifica, Errore } from './archivio.mjs';

export async function chiavi() {
  const c = await leggi('config/push');
  if (c) return c;
  await archivio().setJSON('config/push', generateVAPIDKeys(), { onlyIfNew: true });
  return leggi('config/push');
}

// si accettano solo i servizi di notifica dei browser: il server non deve chiamare indirizzi scelti da chiunque
const SERVIZI = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];

export function iscrizioneValida(s) {
  let u;
  try { u = new URL(s?.endpoint); } catch { throw new Errore(400, 'Notifiche non disponibili su questo browser.'); }
  const k = s.keys ?? {};
  if (u.protocol !== 'https:' || !SERVIZI.some((r) => r.test(u.hostname)) || typeof k.p256dh !== 'string' || typeof k.auth !== 'string' || k.p256dh.length > 200 || k.auth.length > 100) throw new Errore(400, 'Notifiche non disponibili su questo browser.');
  return { endpoint: u.href, keys: { p256dh: k.p256dh, auth: k.auth } };
}

export const salvaPush = (id, s) => modifica(`push/${id}`, (d) => ({ lista: [s, ...(d?.lista ?? []).filter((x) => x.endpoint !== s.endpoint)].slice(0, 5) }));
export const togliPush = (id, endpoint) => modifica(`push/${id}`, (d) => d && { lista: d.lista.filter((x) => x.endpoint !== endpoint) });

export async function avvisa(ids, avviso, sito) {
  await Promise.all([...new Set(ids)].map(async (id) => {
    const voce = { n: `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`, t: Date.now(), letto: false, ...avviso };
    await modifica(`avvisi/${id}`, (d) => ({ lista: [voce, ...(d?.lista ?? [])].slice(0, 30) }));
    const push = await leggi(`push/${id}`);
    if (!push?.lista.length) return;
    const k = await chiavi();
    await Promise.all(push.lista.map((s) => sendNotification(s, JSON.stringify({ titolo: 'Quattropareti', testo: voce.testo, url: '/#prenota' }), { vapidDetails: { subject: sito, publicKey: k.publicKey, privateKey: k.privateKey }, TTL: 6 * 3600 })
      .catch((e) => (e.statusCode === 404 || e.statusCode === 410 ? togliPush(id, s.endpoint) : console.error('push', e.statusCode ?? e.message)))));
  }).map((p) => p.catch((e) => console.error('avviso', e.message))));
}
