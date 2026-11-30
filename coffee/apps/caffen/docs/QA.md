# Caffen — QA (numeri reali, 29/11/2026)

Build di produzione: `next build` (Next 16.4.6, export statico) → `apps/caffen/out`. Deploy Netlify
`6b0c10725eb45554576ea093` → **https://caffen-coffee-concept.netlify.app** (stato "ready").

## 1. Test automatici (`scripts/test.mjs`)
| Ambiente | Esito | Desktop 1440×900 | Mobile 390×844 touch |
|---|---|---|---|
| Locale (`--only=caffen --shots`) | **PASS** | 10 sezioni · 62 trigger · sequenza `complete` variante desktop · 3 stati di fotogramma · 54 link esterni | 10 sezioni · 81 trigger · variante **mobile** · 3 stati · 54 link |
| Remoto (`--remote --shots`) | **PASS** | idem (sequenza `ready`) | idem |
Controlli inclusi: HTTP 200, nessun errore JS/console, nessuna risorsa ≥ 400, `lang="it"`, noindex, description, un solo
h1, ≥ 3 ScrollTrigger, fotogrammi che cambiano con lo scroll, ≥ 6 sezioni, `.concept-note`, ≥ 2 link al dominio
ufficiale, nessuno scroll orizzontale, immagini non rotte, nessun controllo fisso nella zona del badge Netlify.

Primo run: FAIL ("i fotogrammi non cambiano") → causa: i componenti figli creavano le timeline prima che `initMotion()`
registrasse ScrollTrigger; corretto chiamando `initMotion()` (idempotente) in ogni effetto. Secondo run: 2 stati su 3
→ pin della hero allungato a 600 vh e catalogo mobile trasformato in carosello (pagina mobile più corta).

## 2. Lighthouse (`scripts/lh.mjs`)
| Run | Perf | A11y | BP | SEO* | LCP | CLS | TBT | Byte iniziali |
|---|---|---|---|---|---|---|---|---|
| Locale mobile (finale) | 98 | **100** | 100 | 63 | **1,35 s** | **0** | **110 ms** | 7 777 KB |
| Locale desktop (finale) | 96 | **100** | 100 | 63 | 1,37 s | 0 | 7 ms | 9 219 KB |
| Remoto mobile (3 run) | 93 / 89 / 92 | 100 | 100 | 63 | 1,23 / 1,02 / 0,98 s | 0,003 | 307 / 440 / 328 ms | 7 227 KB |
| Remoto desktop | 100 | 100 | 100 | 63 | 0,74 s | 0,001 | 0 ms | 8 658 KB |
\* SEO basso per scelta (`noindex` dei concept).

- Storico mobile locale: TBT 908 → 562 → 327 → 190 → 163 → 110 ms dopo: rimozione dei `ScrollTrigger.refresh()`
  ridondanti e del refresh su `load`, fusione dei trigger delle schede, **coda di regie** (`components/queue.ts`) che
  crea pin e trigger in task separati nell'ordine del DOM.
- **Remoto mobile**: il long task più lungo (252 ms) è lo script iniettato da Netlify
  `/.netlify/scripts/hud?variant=public` (badge "Powered by Netlify", non rimovibile per vincolo di piattaforma); al netto,
  il contributo del sito è ~230 ms (idratazione React 227 ms). Obiettivo TBT ≤ 200 ms: **raggiunto in locale, non
  sempre in remoto** per lo script di piattaforma e la varianza del run.
- "Byte iniziali" alti perché Lighthouse conta il caricamento progressivo dei 181 fotogrammi della sequenza (desktop
  8,4 MB, mobile 6,9 MB); LCP resta il poster (≈ 40 KB WebP) e non ne risente.
- Accessibilità: risolti 2 fallimenti di contrasto (oro testo `#735a20` su `#d9d4cb` → `#66501a`; didascalie dei
  packshot invisibili con opacità ~0 → `visibility:hidden`).

## 3. Revisione visiva degli screenshot (desktop e mobile) e correzioni
Contact sheet da `.test-output/coffee/caffen/` riviste a ogni iterazione:
1. **Hero**: il titolo monumentale copriva il pacchetto → linea 1 a filo (text-stroke) in alto, "OF AROMA" pieno in
   basso, lede in alto a destra; il pacchetto resta leggibile. Kicker con fondo per contrasto.
2. **Compositing finale**: targa con foto ufficiale spostata "sul piedistallo" (desktop) e dentro il viewport (mobile).
3. **Pianta**: la pianta invadeva il pannello laterale → stage limitato alle colonne 4–12, inquadratura calcolata
   sull'ingombro isometrico, ordinamento in profondità dei packshot; mobile con camera che scorre e zoom ridotto.
4. **Catalogo**: packshot decentrati (GSAP assorbe la proprietà CSS `translate`) → contenitore flex; mobile in carosello.
5. **Fondamenta**: prospetto con molto vuoto → testi che "salgono" in cima ai pilastri (scala crescente).
6. **Manifesto**: numerale in basso e finestra piccola → griglia corretta, finestra a tutta altezza.
7. **Materia**: le pareti scorrevoli sembravano riquadri vuoti → tratteggio a 45° (sezione muraria) e bordi.
8. **Rail**: sezione attiva errata durante i pin → trigger sul pin-spacer.
9. **Vincolo Netlify**: barra indice mobile alzata a `bottom: 84px` (zona 210×72 in basso a destra libera), margini
   inferiori di hero/pianta/finale/indice adeguati; nessun header trasparente (il link "← Lab" ha fondo pieno).
10. **prefers-reduced-motion** (verificato con Playwright `reducedMotion: 'reduce'`, 0 errori): niente pin, sequenza
    ferma sull'espresso, prospetto a capo, pianta statica in assonometria; nascosti lede e CTA hero sovrapposti.

## 4. Non verificato
- fps reali e memoria su dispositivi fisici (iPhone/Android di fascia bassa); test solo su Chromium headless.
- Safari/Firefox (rendering di `-webkit-text-stroke`, `clip-path` animato).
- INP reale (solo TBT di laboratorio).
- Raggiungibilità di shop.caffen.it (bloccato dal proxy dell'ambiente): link presi dal sito ufficiale.

## 5. Autovalutazione (1–10)
| Criterio | Voto | Nota |
|---|---|---|
| Originalità | 9 | galleria-cantiere svizzera: griglia che si costruisce, quote dinamiche, pianta assonometrica esplosa con packshot reali |
| Qualità cinematografica | 9 | 4 clip MAGI-2 coerenti, packaging fedele, 6 beat leggibili, chiusura con foto ufficiale |
| Impatto visivo | 9 | hero con titolo a filo, assonometria, pareti tratteggiate |
| Fedeltà al brand | 9 | oro #b08f3e del tema, Cormorant, logo e packshot ufficiali, claim "Aroma di Napoli dal 1955" |
| Storytelling | 9 | trasformazione → acronimo → fondamenta → materia → linee → catalogo → premi → mondo → ingressi → espresso |
| Qualità animazioni | 9 | lineari e costruttive, solo transform/opacity/clip-path, nessun rimbalzo |
| Design | 9 | sistema coerente a 12 colonne, numerazione, quote |
| Esperienza mobile | 9 | sequenza 9:16 nativa, indice compatto, carosello, pianta con camera dedicata |
| Prestazioni | 8 | LCP ≤ 1,4 s, CLS ~0, TBT ok in locale; remoto penalizzato dallo script Netlify |
| Completezza commerciale | 9 | shop + 18 link di acquisto e 15 schede prodotto ufficiali, bar/horeca, vending, private label, formazione, export, contatti |

## 5. Loading «La pianta» e ingresso della hero (29/11/2026)
Build `next build` → `apps/caffen/out`; deploy Netlify `6b0c5f7efcb7299e5e4cebdf` → https://caffen-coffee-concept.netlify.app.

| Verifica | Esito reale |
|---|---|
| `test.mjs --only=caffen` (locale) | **PASS** · desktop loading **3,5 s**, CLS **0** · mobile loading **3,4 s**, CLS **0** |
| `test.mjs --only=caffen --remote` | **PASS** · desktop loading **3,4 s**, CLS **0,0008** · mobile loading **3,4 s**, CLS **0** · 62/81 trigger, sequenza complete, 3 stati di fotogramma |
| `intro-shots` desktop locale | `loading → reveal 2,69 s → done 3,45 s`, overlay rimosso a 3,47 s, 0 errori |
| `intro-shots --mobile` locale | `reveal 2,65 s → done 3,43 s` |
| `intro-shots --remote` | `reveal 2,72 s → done 3,46 s` |
| `intro-shots --throttle` (≈ 1,6 Mbit/s, 150 ms) | `done` a 8,3 s: il kit parte solo a idratazione avvenuta (JS scaricato a ≈ 6,1 s); prima la tavola sale da sola fino al 30 % (CSS), poi il progresso reale la completa e parte l'uscita |
| `lh.mjs --remote` | mobile: LCP **1,0–1,2 s**, CLS **0,003**, A11y 100, BP 100 · desktop: LCP **0,65–0,9 s**, CLS **0–0,001**, A11y 100 |
| `a11y.mjs` (axe WCAG 2.2 AA, sito pubblicato) | **0 violazioni** · 73 elementi in Tab |
| `inp.mjs` (sito pubblicato, CPU 4×) | INP stimato **104–120 ms** (6 interazioni) |
| `prefers-reduced-motion`, deep link `#catalogo`, senza JS (Playwright su build locale) | reduced: `done` a 1,2 s, nessun overlay/inert, 0 errori · deep link: `done` a 0,8 s, atterra sulla sezione, 0 errori · senza JS: overlay `display: none` |

**Come ho guardato** i fogli di `intro-shots` (desktop, `--mobile`, `--throttle`) a ogni iterazione. Correzioni: filo dorato dei
solai coperto di 1 px dalla lastra sotto (alzato di 1 px); numerale con «1» a piede (cifre tabulari) → rimosse e larghezza
fissa in `em` (nessun salto); su mobile numerale e cartiglio si toccavano (4,5 rem / 10,4 rem); con rete lenta la tavola
restava ferma 6 s prima dell'idratazione → salita CSS `--boot` (30 % in 8 s) combinata con `max(--pre, --boot)`.

**Criticità / non verificato**
- **TBT Lighthouse mobile remoto molto variabile**: 486, 903 e 1968 ms in tre run (prima 307–440 ms; script `hud` di Netlify e
  carico condiviso). Misurando i long task con CPU 4× in locale, il loading aggiunge circa 100–300 ms rispetto alla pagina senza overlay,
  ma la varianza tra run è dello stesso ordine. LCP, CLS e INP sono nei limiti; la guida non fissa un limite al TBT.
- I run `lh.mjs`/`a11y.mjs`/`inp.mjs` del primo passaggio sono stati lanciati senza `heavy.sh` per svista; sono stati ripetuti con `heavy.sh`.
- Con rete molto lenta il loading dipende dall'idratazione React (kit avviato dal componente): non modificabile senza toccare il kit.
- Non verificato su dispositivi fisici né su Safari/Firefox (`@property`, `max()` nei `calc`, `clip-path` animato).
