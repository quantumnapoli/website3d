# PERICAFF — QA (FASE 8–9)

Tutti i numeri sono **misurati** sulla build di produzione (`next build`, export statico) con gli script del Lab, sotto
`scripts/heavy.sh`. Data: 29/11/2026.

## 1. Test automatico locale (`node scripts/test.mjs --only=pericaff --shots`)
```
PASS  pericaff  http://127.0.0.1:45203/
   desktop: sezioni 9 · trigger 11 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 53
   mobile: sezioni 9 · trigger 11 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 53
1/1 PASS
```
Nota sui "trigger 11": la regia secondaria (iris, carrellate, cartellone, intervallo, titoli di coda: +32 trigger) si arma al primo
gesto dell'utente per tenere libero il main thread al caricamento; i valori pre-scroll sono quindi 11 (pin hero + 9 scene del rullo
+ 1). Con la regia armata i trigger sono 43 desktop / 34 mobile (misurato in una run precedente con avvio in idle).
Nessun errore console/JS, nessuna risorsa ≥ 400, nessuno scroll orizzontale, nessuna sovrapposizione con il badge Netlify.

## 2. Test remoto (`--remote`) — https://pericaff-coffee-concept.netlify.app
Deploy finale `6b0c190e8893aeaab03e0c66` (stato "ready").
```
PASS  pericaff  https://pericaff-coffee-concept.netlify.app
   desktop: sezioni 9 · trigger 11 · seq [{"state":"ready","frame":0,"variant":"desktop"}] · stati frame 3 · link 53
   mobile: sezioni 9 · trigger 11 · seq [{"state":"ready","frame":0,"variant":"mobile"}] · stati frame 3 · link 53
1/1 PASS
```
Badge «Powered by Netlify» verificato negli screenshot remoti: l'angolo in basso a destra è libero (rullo desktop fino a 220 px dal bordo).

## 3. Lighthouse (`node scripts/lh.mjs --only=pericaff`)
| Form | Perf | A11y | BP | SEO* | LCP | CLS | TBT | FCP | Byte iniziali |
|---|---|---|---|---|---|---|---|---|---|
| mobile (locale) | 96 | 100 | 100 | 63 | 1,5 s | 0 | 200 ms | 1,5 s | 7 313 KB |
| desktop (locale) | 100 | 100 | 100 | 63 | 0,34 s | 0 | 1 ms | 0,34 s | 11 483 KB |
| mobile (remoto, 2ª run) | 97 | 100 | 100 | 63 | 1,05 s | 0,003 | 190 ms | 1,05 s | 6 772 KB |
| mobile (remoto, 1ª run) | 92 | 100 | 100 | 63 | 0,96 s | 0,003 | 336 ms | 0,96 s | 6 771 KB |
| desktop (remoto) | 100 | 100 | 100 | 63 | 0,45 s | 0,001 | 28 ms | 0,45 s | 10 939 KB |
*SEO basso per il `noindex` voluto. Le run remote sono sul deploy `6b0c148d…`; il deploy finale cambia solo la corsa dei titoli di coda (SC. 9).

Variabilità TBT mobile osservata sulla macchina condivisa (10 siti in parallelo): prima delle ottimizzazioni 231–444 ms; dopo
(regia armata al gesto, sezioni in `<Suspense>` per idratazione a blocchi, sequenza mobile 125 fotogrammi) 112–236 ms, ultima run
200 ms. I byte "iniziali" comprendono i fotogrammi della sequenza caricati progressivamente dopo il `load` (il poster è l'LCP).

## 4. Accessibilità
- axe-core (color-contrast) eseguito anche a mano: corretti il rosso della CTA (`#c62a2f`, 5,6:1), l'etichetta "Nota di regia" e il
  titolo del ciak su carta (`#a4161b`). Lighthouse a11y 100 mobile/desktop.
- Skip-link, un solo `h1`, `lang="it"`, focus visibile giallo, `aria-current` sulla scena attiva, dialog "Scene" con Esc e focus,
  target ≥ 44 px, alt descrittivi sui packshot (decorativi vuoti dove ridondanti), sottotitoli come `ol` testuale (nessuna
  informazione affidata solo al movimento).
- `prefers-reduced-motion` verificato con Playwright (`reducedMotion: 'reduce'`): nessun pin, hero ferma sul fotogramma del prodotto
  con il cartello finale visibile, cartellone scorrevole, intervallo statico, nessun errore.

## 5. Revisione visiva degli screenshot (desktop 1440×900, mobile 390×844) e correzioni
| Problema trovato | Correzione |
|---|---|
| Canvas della sequenza a altezza 0 (stile inline `position:relative` del kit) → si vedeva solo il poster | `style={{position:'absolute', inset:0}}` passato a `<ScrollSequence>` |
| Packshot ufficiali con fondo bianco/ombra sulle locandine scure | scontorno PIL (flood-fill dai bordi + rimozione ombra per le buste) |
| Packshot che coprivano i titoli delle locandine | stage a riempimento assoluto con `object-fit: contain` |
| Grana troppo evidente sulle immagini chiare | opacità 0,55 → 0,32 |
| Testata trasparente su sezioni chiare (contrasto) | testata nera piena (continuità con il letterbox) |
| Mobile: pacco ufficiale e video duplicati nel cartello finale | packshot nascosto su mobile, cartello compatto |
| Mobile: etichetta CGI sopra il timecode | riposizionata sotto la banda |
| Mobile: locandine con poco spazio per il pack | locandine più alte, note sensoriali solo su desktop |
| Reduced-motion: sottotitolo del beat 1 sul fotogramma finale | ordine di `setBeat` corretto |
| Vincolo badge Netlify (201×64 in basso a destra) | rullo scene desktop `right: 220px`; pulsante "Scene" mobile spostato in testata |
| Grana/contrasto e TBT | vedi §3–4 |

## 6. Cosa non è stato verificato
- fps reali su dispositivi fisici (iPhone/Android di fascia bassa) e Safari iOS reale: verificato solo Chromium headless con emulazione.
- INP reale (solo TBT di laboratorio come proxy).
- Comportamento con rete reale 3G e cache fredda dei 125/187 fotogrammi oltre a Lighthouse.

## 7. Autovalutazione (1–10, criteri del committente)
| Criterio | Voto | Motivazione |
|---|---|---|
| Originalità | 9 | Il sito *è* una proiezione: scene numerate, ciak, sottotitoli, timecode, intervallo, titoli di coda; gancio autentico De Paolis usato solo come citazione |
| Qualità cinematografica | 9 | Sequenza 15,6 s coerente (sipario→strada→bar→espresso→viraggio al colore→pack fedele), letterbox che si apre al presente |
| Impatto visivo | 9 | B/N + accento selettivo rigoroso; locandine a colori nel buio |
| Fedeltà al brand | 9 | Logo e packshot ufficiali, Abril Fatface del sito, rosso/giallo del logo, testi e dati delle schede |
| Storytelling | 9 | Bottega → cast → metodo → cartellone → secondo tempo → programma → botteghino → coda |
| Qualità animazioni | 9 | Grammatica di montaggio (stacco, iris, dissolvenza, carrellata) solo transform/opacity/clip-path |
| Design | 9 | Design system tipografico indipendente, riconoscibile senza logo |
| Esperienza mobile | 9 | Sequenza 9:16 dedicata, cartellone touch con snap, menu Scene a tutto schermo |
| Prestazioni | 9 | LCP 1,5 s mobile, CLS 0, TBT ≤ 200 ms nell'ultima misura (variabile su macchina condivisa) |
| Completezza commerciale | 9 | 31 referenze reali con link alle schede, shop, contatti B2B, WhatsApp ordini, orari, indirizzo |

## Revisione del coordinamento (2026-11-29)

- **INP.** La regia secondaria (`components/Direction.tsx`) si costruiva dentro l'handler del primo gesto, compreso `ScrollTrigger.refresh()`.
  - Correzione: ora parte dopo il paint successivo (`requestAnimationFrame` → `setTimeout`).
  - INP stimato (`scripts/inp.mjs`, mobile, CPU 4×): da **192 ms a 88–104 ms**.
- **Verifica.** Test locale e remoto PASS. Deploy `6b0c29eba1a456e9c2c0d723`.
