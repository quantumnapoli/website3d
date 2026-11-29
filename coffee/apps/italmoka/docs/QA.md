# Italmoka — QA (risultati reali, 29/11/2026)

## Test automatici (`scripts/test.mjs`)
**Locale** (`apps/italmoka/out`, ultima build):
```
PASS  italmoka  http://127.0.0.1:…/
   desktop: sezioni 7 · trigger 20 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 4 · link 19
   mobile: sezioni 7 · trigger 20 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 19
1/1 PASS
```
**Remoto** (https://italmoka-coffee-concept.netlify.app, deploy `6b0c0974ce552e5c1009515b`):
```
PASS  italmoka  https://italmoka-coffee-concept.netlify.app
   desktop: sezioni 7 · trigger 20 · seq [{"state":"ready","frame":0,"variant":"desktop"}] · stati frame 4 · link 19
   mobile: sezioni 7 · trigger 20 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 19
1/1 PASS   (errori: nessuno · avvisi: nessuno)
```
Variante mobile della sequenza caricata correttamente sul viewport 390×844.

## Lighthouse (`scripts/lh.mjs`, build di produzione)
| Ambiente | Form | Perf | A11y | BP | SEO* | LCP | CLS | TBT | Byte iniziali |
|---|---|---|---|---|---|---|---|---|---|
| locale | mobile | 98 | 100 | 100 | 63 | 1,05 s | 0 | 122 ms | 7 648 KB |
| locale | desktop | 100 | 100 | 100 | 63 | 0,28 s | 0 | 8 ms | 9 111 KB |
| remoto (run 1) | mobile | 90 | 100 | 100 | 63 | 0,93 s | 0,003 | 381 ms | 7 165 KB |
| remoto (run 2) | mobile | 96 | 100 | 100 | 63 | 0,99 s | 0,003 | 237 ms | 7 164 KB |
| remoto | desktop | 100 | 100 | 100 | 63 | 0,29 s | 0,001 | 19 ms | 8 626 KB |
\* SEO basso per scelta (`noindex`).

Obiettivi: LCP ≤ 2,5 s ✔ · CLS ≤ 0,1 ✔ · A11y ≥ 95 ✔ · **TBT ≤ 200 ms: ✔ in locale (97–155 ms in 4 run), ✗ in remoto
(237–497 ms in 5 run su due deploy successivi; ultimo deploy 381 e 237 ms)**. Le misure sono state fatte con 10 siti che compilano/testano in parallelo sulla stessa macchina
(load average ≈ 2–3 su 4 CPU): la varianza è alta. Il long task residuo principale è il primo calcolo di stile/layout
(≈ 120–220 ms con CPU ×4) e la valutazione del chunk React (~130 ms), non il codice di animazione.

Ottimizzazioni già applicate dopo la prima misura (TBT mobile locale 445 ms → 97–155 ms):
- sequenza di fotogrammi montata **dopo `load`** (requestIdleCallback): l'evento load non attende 148–178 immagini;
- refresh automatico di ScrollTrigger su `load` disattivato (immagini con dimensioni esplicite) + un solo refresh su `fonts.ready`;
- setup GSAP di ogni sezione in **task separati** in ordine di DOM (`lib/defer.ts`), niente più un unico long task da 320 ms;
- SplitText eseguito solo quando il titolo entra nel viewport;
- particelle di brace avviate in differita e ferme fuori schermo.
I "byte iniziali" includono i fotogrammi della sequenza che si caricano dopo il load (progressivi, il primo disegno è immediato).

## Accessibilità
- Lighthouse a11y 100 (mobile e desktop, locale e remoto). Corretto in QA: `label-content-name-mismatch` sul wordmark (rimosso `aria-label`).
- Skip-link, focus visibile (`outline` oro), un solo `h1`, gerarchia h2/h3, menu modale con Esc e focus, tablist delle miscele
  con frecce, `aria-label` su canvas e controlli, testo minimo 4.5:1 (avorio/cenere su nero), target ≥ 44 px.
- `prefers-reduced-motion` verificato con Playwright (`reducedMotion: 'reduce'`): nessun pin (0 `.pin-spacer`), sequenza ferma
  sull'ultimo fotogramma, tutte le didascalie visibili, nessun errore JS.

## Revisione visiva degli screenshot (desktop 1440×900, mobile 390×844, `--shots` 10/50/90% per sezione)
Problemi trovati e corretti:
1. Didascalie della hero spezzate parola per parola (`max-width` in `ch` del font sbagliato) → larghezza in `ch` sul testo.
2. Titolo della hero sovrapposto al beat «Prima, il buio» → il primo beat vive nel titolo; i beat II–VI partono dopo la dissolvenza.
3. Capitoli «La legna» e «Dal verde al bruno» **statici su desktop**: `gsap.matchMedia` con condizioni che non includevano il
   caso desktop → aggiunta la condizione `motion`; ora la torcia si muove e la fila di chicchi scorre.
4. Titolo del capitolo 04 tagliato a destra (colonna della griglia allargata dalla fascia `max-content`) → `grid-template-columns: minmax(0,1fr)`.
5. Pan della fascia: la striscia 21:9 era meno larga del viewport → ritagliata a 2688×550 per un pan reale; bordo destro visibile → pan a filo + maschera orizzontale.
6. Torcia invisibile (dietro la lista dei legni) → posizione iniziale e percorso automatico finché il puntatore resta fermo, raggio più ampio, lista meno opaca.
7. Finale: titolo tagliato dalla nav a fine scroll e CTA sopra la tazzina → scena sticky, titolo in alto, CTA in basso su gradiente; su mobile CTA a griglia 1+2.
8. CTA fissa sovrapposta ai bottoni del catalogo/contatti → si ritira dove i contatti sono già in scena.
9. Mobile: beat VI sovrapposto alla chiusa → posizioni separate; capitolo 04 con spazio per la CTA fissa.

## Non verificato
- fps reali su dispositivi fisici (solo emulazione Chromium headless);
- Safari/iOS e Firefox (solo Chromium);
- INP reale sul campo (TBT è il proxy di laboratorio);
- contenuti del sito ufficiale letti direttamente (bloccati dal certificato scaduto: vedi RESEARCH §0).

## Autovalutazione (1–10)
| Criterio | Voto | Nota |
|---|---|---|
| Originalità | 9 | luce come narratore: torcia, miccia, viraggio cromatico, menu che si accende dalla fiamma |
| Qualità cinematografica | 9 | sequenza MAGI-2 a 6 beat continua, low-key coerente in tutte le still |
| Impatto visivo | 9 | |
| Fedeltà al brand | 8 | tutti i fatti hanno fonte; ma logo, colori e packaging ufficiali non accessibili (blocco TLS) → wordmark tipografico dichiarato |
| Storytelling | 9 | buio → scintilla → legna → famiglia → tostatura → miscele → canali → finale |
| Qualità delle animazioni | 9 | scrub lenti, dissolvenze nel nero, solo transform/opacity |
| Design | 9 | didone ad alto contrasto, sistema "brace" coerente |
| Esperienza mobile | 9 | sequenza 9:16 dedicata, torcia guidata dallo scroll, caroselli touch |
| Prestazioni | 8 | LCP/CLS/A11y ok; TBT mobile remoto 237–381 ms sopra soglia nelle misure in parallelo |
| Completezza commerciale | 8,5 | solo canali reali (tel, email, indirizzo, pagine ufficiali); nessuno shop verificato |
L'unico criterio creativo sotto 9 (fedeltà al brand) dipende dal blocco di accesso, non da una scelta di regia.

## Revisione del coordinamento (2026-11-29)

- **Badge «Powered by Netlify»**: la piattaforma inietta `#nl-badge-frame` (iframe 201×64 in basso a destra, z-index massimo). Il dock «Contatta la torrefazione» finiva sotto il badge su desktop e su mobile.
  - Desktop: dock spostato in basso a sinistra.
  - Mobile: dock e pulsante di chiusura del menu alzati a `bottom ≥ 80px`; CTA del finale sticky a `max(8vh, 84px)`; etichetta CGI della hero spostata sopra il dock.
  - Il badge non è stato nascosto.
- **Header mobile**: con lo scroll ora ha uno sfondo quasi pieno, quindi non si sovrappone più al testo dei capitoli.
- **Verifica**: `node scripts/test.mjs --only=italmoka --remote` → PASS, compreso il nuovo controllo di sovrapposizione al badge. Deploy `6b0c13f0ef05c1991150aba1`.
