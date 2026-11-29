# Caffè OPERA — QA (29/11/2026)

Build di produzione: `next build` (Next 16.4.6, export statico) → `apps/caffeopera/out` (18 MB, di cui sequenze 7,2 + 6,7 MB).
URL pubblico: **https://caffeopera-coffee-concept.netlify.app** (deploy `6b0c2104bc32bccee4b04d2f`, stato "ready").

## Test automatici (`scripts/test.mjs`, Playwright, desktop 1440×900 e mobile 390×844 touch)

Locale (ultima build):
```
PASS  caffeopera  http://127.0.0.1:…/
   desktop: sezioni 9 · trigger 15 · seq [{"state":"complete","frame":0,"variant":"desktop"}] · stati frame 3 · link 79
   mobile: sezioni 9 · trigger 15 · seq [{"state":"complete","frame":0,"variant":"mobile"}] · stati frame 3 · link 79
```
Remoto (Netlify):
```
PASS  caffeopera  https://caffeopera-coffee-concept.netlify.app
   desktop: sezioni 9 · trigger 15 · seq [{"state":"ready","frame":0,"variant":"desktop"}] · stati frame 3 · link 79
   mobile: sezioni 9 · trigger 15 · seq [{"state":"ready","frame":0,"variant":"mobile"}] · stati frame 4 · link 79
```
Verificati: HTTP 200, nessun errore JS/console, nessuna risorsa ≥ 400, `lang="it"`, noindex, description, un solo h1, ScrollTrigger attivi,
sequenza pronta con fotogrammi che cambiano allo scroll, 9 sezioni, concept-note, link al dominio ufficiale, nessuno scroll orizzontale,
immagini integre, nessun controllo fisso nella zona del badge Netlify (in basso a destra 210×72).

Problemi trovati dai test e corretti: scroll orizzontale di 5990 px (le sezioni pinnate perdevano `position:relative` dentro il pin-spacer:
la traccia orizzontale usciva dal contenitore); sequenza mobile con soli 2 stati di fotogramma (pin della hero allungato a +=520%).

## Lighthouse (`scripts/lh.mjs`, build di produzione)

| Contesto | Perf | LCP | CLS | TBT | A11y | BP | SEO* |
|---|---|---|---|---|---|---|---|
| Locale mobile (run 1 / run 2) | 99 / 99 | 1,20 s / 1,20 s | 0 / 0 | 103 / 124 ms | 100 | 100 | 63 |
| Locale desktop | 98 | 1,13 s | 0 | 9 ms | 100 | 100 | 63 |
| Remoto mobile (run 1 / run 2) | 80 / 95 | 0,93 s / 0,93 s | 0,003 / 0,003 | 834 / 254 ms | 100 | 100 | 63 |
| Remoto desktop | 100 | 0,53 s | 0,001 | 10 ms | 100 | 100 | 63 |

\* SEO basso per scelta (`noindex` del concept). Il CLS remoto 0,003 è del badge "Powered by Netlify" (`div.nl-wrap`), non del sito.

TBT remoto mobile: molto variabile tra run consecutive (254 ↔ 834 ms) sulla stessa build, con 10 siti che usano in parallelo le stesse 4 CPU;
sul server locale (stessa build, stesso throttling) resta 103–124 ms. Obiettivo ≤ 200 ms: **raggiunto in locale, non garantito in remoto**.

Ottimizzazioni fatte dopo la prima misura (mobile: perf 49, LCP 6,98 s, TBT 1562 ms):
- 1380 layout forzati in un unico task da 2,1 s: rivelazioni parola per parola e 270 punti ora guidati da **una sola variabile CSS** per
  contenitore (`--p`), piedistalli da `--k`/`--px`, rivelazioni con classi CSS + IntersectionObserver (59 → 15 ScrollTrigger).
- Allestimento delle sale sotto la piega in coda, una per task (`requestIdleCallback`), un solo `ScrollTrigger.refresh()` finale.
- I 186 fotogrammi partono dopo il `load` (+1,2 s) o al primo gesto, con concorrenza 3; il video della tazzina si monta solo vicino alla
  vetrina; immagini sopra i 2 schermi caricate dopo il load; font solo subset latin; Suspense per sezione.
- Mobile: segnaposto LQIP di 328 byte sotto il canvas (l'LCP diventa il titolo; il fotogramma nitido arriva dal canvas dopo il load).

## Revisione visiva (screenshot 10/50/90% di ogni sezione, desktop e mobile)
Corretti: canvas della hero invisibile (wrapper del kit con `position:relative` inline → passato `style` assoluto); parole del manifesto
senza spazi (inline-block); didascalia della hero sotto la pianta; drop della CGI fuori asse rispetto alla cornice (scena traslata al centro
della cornice, senza scalare il canvas); sottotitolo h1 sovrapposto all'opera; colonne Robusta/Arabica che si scomponevano durante
l'animazione (ora clip-path dal basso, colonne più snelle con ombra); testo del varco sopra la porta su mobile; card "L'originale" sopra la
CGI su mobile; barra Pianta/Shop mobile spostata a `bottom: 84px` e offset di hero, varco, sala III e footer aggiornati (badge Netlify);
header sempre con fondo pietra (mai trasparente sul testo).

## Accessibilità
Lighthouse a11y 100 (desktop e mobile, locale e remoto) dopo la correzione di `label-content-name-mismatch` sul logo. Skip-link, focus
visibile, pianta navigabile da tastiera (role link, Enter/Spazio), dialog mobile con Esc e ritorno del focus, `aria-pressed` sui filtri,
alt descrittivi sulle foto ufficiali, sequenza con `aria-label` e beat in lista per screen reader, `prefers-reduced-motion` (nessun pin,
sequenza ferma sulla scultura, sala III impilata con luci accese).

## Non verificato
- fps reali e consumo di memoria su dispositivi fisici (solo emulazione Chromium headless);
- Safari/iOS e Firefox (test solo Chromium);
- INP reale (TBT è solo il proxy di laboratorio);
- `prefers-reduced-motion` verificato leggendo il codice e lo stile, non con un test automatico dedicato.

## Autovalutazione (1–10)
| Criterio | Voto | Nota |
|---|---|---|
| Originalità | 9 | galleria con pianta cliccabile, opera incorniciata che diventa schermo, varco, piedistalli, installazione "270" |
| Qualità cinematografica | 9 | sequenza MAGI-2 continua in 3 clip concatenate, packaging fedele nel beat VI, versione verticale dedicata |
| Impatto visivo | 9 | contrasto parete bianca / sala buia, spazio negativo monumentale |
| Fedeltà al brand | 9 | logo, packshot e colori delle miscele ufficiali; testi del brand; nessun dato inventato |
| Storytelling | 9 | otto sale con progressione: opera → manifesto → maestri → materia → inventario → installazione → visita → uscita |
| Qualità animazioni | 9 | lente e controllate, scrub, luci guidate da variabili; nessun rimbalzo |
| Design | 9 | sistema tipografico serif/grotesk, didascalie museali coerenti |
| Esperienza mobile | 8,5 | sequenza 9:16, layout dedicato, pianta a tutto schermo; la barra flottante a 84 px dal fondo (vincolo badge) è un compromesso |
| Prestazioni | 8,5 | LCP/CLS ottimi ovunque; TBT mobile remoto variabile |
| Completezza commerciale | 9 | shop, 23 schede prodotto collegate, 11 sistemi, spedizione/promo, WhatsApp/telefono/email, invito rivenditori |


## Loading e ingresso (30/11/2026) — esiti reali
Deploy: `6b0c6b16a05e20f353f1d8bf` su https://caffeopera-coffee-concept.netlify.app.

`test.mjs --only=caffeopera --remote`:
```
PASS  caffeopera  https://caffeopera-coffee-concept.netlify.app
   desktop: sezioni 9 · trigger 15 · seq [{"state":"ready","frame":0,"variant":"desktop"}] · stati frame 4 · link 79 · loading 3.6s · CLS 0.0011
   mobile: sezioni 9 · trigger 15 · seq [{"state":"ready","frame":0,"variant":"mobile"}] · stati frame 4 · link 79 · loading 3.5s · CLS 0.0021
```
Locale (build pubblicata): desktop loading 3,5 s CLS 0,0012; mobile loading 3,5 s CLS 0,0031. Reduced-motion: `done` a ~1,2 s, nessun overlay/inert, h1 visibile.
JS disattivato: overlay nascosto dal `<noscript>` (primo figlio del body, nessun `<head>` nel layout), pagina leggibile. Deep link `#manifesto`: `done` a ~0,8 s.

Lighthouse (`lh.mjs`, ripetuto; il TBT remoto varia con il carico della macchina condivisa):
| Contesto | Perf | LCP | CLS | TBT | A11y |
|---|---|---|---|---|---|
| Remoto mobile (3 run) | 85 / 79 / 85 | 1,03 / 0,95 / 1,0 s | 0,004–0,005 | 453 / 710 / 512 ms | 100 |
| Remoto desktop | 100 | 0,53 s | 0,003 | 4 ms | 100 |
| Locale mobile | 94 | 1,2 s | 0,003 | 186 ms | 100 |
| Locale desktop | 97 | 1,15 s | 0,002 | 2 ms | 100 |
`a11y.mjs`: axe WCAG 2.2 AA **0 violazioni**, Tab 77 elementi. `inp.mjs`: **INP stimato 64 ms** (6 interazioni, CPU 4×).
Il TBT locale mobile è salito da 103–124 a 186 ms (idratazione del loading); resta sotto 200 ms. Il TBT remoto era già variabile (254–834 ms) prima del loading.
LCP mobile invariato (~1 s): il titolo della hero è nell'HTML iniziale e viene nascosto da GSAP solo dopo il primo paint.

Verifica visiva con `intro-shots.mjs`: desktop, `--mobile` (390×844), `--throttle` (1,6 Mbit/s), locale e `--remote`; fogli in
`.test-output/coffee/intro/caffeopera*/foglio.jpg`. Rete lenta: SSR mostra pianta e goccia ferme finché arriva il JS (~4,5 s), poi progresso reale e uscita; `done` a 6,8 s locale, 4,4 s remoto.
Problemi trovati e corretti: classe `.pre` già usata da Collezione (rinominata `.opera-pre`); goccia sotto la pianta (z-order); pianta che non atterrava (il test `offsetParent` è null per gli elementi fixed);
filo del loading visibile sulla hero (ora risale); fili dell'opera su mobile attraversavano il titolo (nascosti); **viewport di layout mobile 404 px** (già presente prima, rilevato dal nuovo controllo di
`test.mjs`): ombra a pavimento delle colonne (`.materia`) e legenda della Family Box sporgevano dallo schermo → `overflow-x: clip` su `.materia, .family`, rapporti «62/38» ridotti su mobile.
Non verificato: fps su dispositivi fisici; Safari/Firefox (solo Chromium).

### Layout shift intermittente al primo paint (corretto, deploy `6b0c703aaf7b64b33bd28edd`)
**Sintomo** (`scripts/cls.mjs`, sito pubblicato, desktop): 1 giro su 8 con CLS 0,079 a ~340 ms: `SPAN.hw` «caffè» passava da (56,286) a (424,167), `SPAN.sub` da 585×106 a 564×66, `P` saliva di ~170 px.
**Causa**: il markup SSR del titolo era identico prima e dopo l'idratazione, ma il testo andava a capo in modo diverso tra il font di ripiego (se Instrument Serif non è ancora pronto al primo paint) e il font vero (swap
`display: swap`): con il ripiego più largo «caffè» finiva sulla seconda riga e il sottotitolo (`max-width: 11.5em`) su tre righe; a font caricato tutto risaliva su una riga/due righe. Dipende dalla gara tra primo paint e font, perciò intermittente.
**Correzione**: righe fisse, indipendenti dal font. Il titolo è in un `<span class="ttl">` con `white-space: nowrap` (una riga), il sottotitolo è composto da due `<span>` a blocco `nowrap` («Più di un caffè,» / «un'opera d'arte.») senza `max-width`.
Il numero di righe (e quindi l'altezza) non cambia più allo swap: il solo effetto è una variazione orizzontale della larghezza del testo, che non sposta altri elementi. Markup SSR e client identici, nessun cambio di display/width al mount.
**Prova** (`cls.mjs`): sito pubblicato desktop 16 giri → CLS massimo **0,0016**; mobile 16 giri → massimo **0,0049**; locale 12 giri desktop 0,0012, mobile 0,0049. `test.mjs --remote` PASS (desktop CLS 0,0009, mobile 0,0021).
