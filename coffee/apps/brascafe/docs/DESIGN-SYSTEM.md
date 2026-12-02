# BrasCafè — Design system «From Nature to Espresso»

Implementazione: `styles/globals.css` (custom properties su `:root`), componenti in `components/`.

## Palette
Derivata dal logo ufficiale (campionato: antracite `#3E3C3E`, mattone `#843B35`) e dai colori CSS del sito (`#391916`,
`#fcf5f4`), accostata a toni naturali.

| Token | Hex | Uso |
|---|---|---|
| `--leaf-950/900/800` | `#0d1711` `#13231a` `#1d3326` | notte della piantagione, hero, capitolo Chicco, finale |
| `--leaf-600` | `#3d5c44` | stelo, nodi, etichette «filiera» (testo AA su dawn) |
| `--moss` / `--sage` / `--sage-100` | `#6f8a5b` `#b9c6ae` `#e4eadc` | decoro, testo secondario su verde, card bar |
| `--dawn` / `--paper` / `--dawn-2` | `#f5eee3` `#fbf7f0` `#ebe0cf` | luce d'alba: fondi chiari |
| `--brick` / `--brick-ink` | `#843b35` `#6e2e29` | colore del logo: CTA, etichette «BrasCafè documentato» |
| `--cherry` | `#a3312a` | hover CTA, ciliegia |
| `--earth` | `#391916` | private label, CTA catalogo |
| `--ochre` / `--ochre-l` | `#c8964a` `#e9c88e` | sole d'alba, progressi, accenti su scuro |
| `--steel-950…100` | `#0f1316` → `#e3e8eb` | **solo** capitolo Tostatura: luce tecnica |
| `--ink` / `--ink-2` | `#1f1b17` `#4a433c` | testo su chiaro (≥ 8:1 su dawn) |

## Tipografia
- **Fraunces** (Google, servito in locale da `next/font`) con assi `SOFT 100` e `opsz` alto: titoli morbidi, umanisti.
  Corsivo Fraunces per le **note botaniche** («Coffea arabica · Coffea canephora»), citazioni e didascalie.
- **Instrument Sans** — lo stesso font self-hosted del sito ufficiale: testo corrente 17 px / 1.55.
- **Instrument Sans `wdth 75` maiuscolo** (classe `.mono`): voce «tecnica» del capitolo stabilimento (numeri, fasi, certificazioni).
- Scala: H1 hero `clamp(58px, 10.4vw, 176px)`; H2 capitolo `clamp(44px, 6.6–7vw, 104–112px)`; H3 `30–44px`; kicker 12.5 px +0.16em.

## Griglia e spaziature
- 12 colonne, max 1360 px, gutter `clamp(20px, 4.4vw, 72px)`; sezioni con padding verticale `clamp(110px, 16vh, 180px)`.
- Doppio binario: `1fr 96px 1fr` (subgrid) con stelo centrale SVG; la traccia BrasCafè è sfalsata in basso di 26vh: la
  composizione «scorre come un sentiero».

## Forme e componenti
- **Forma-foglia** `--r-leaf` (raggi asimmetrici) per immagini della natura, blob del catalogo, bullet a goccia ruotata.
- **Maschere**: natura = `ellipse()` che cresce; documento = `inset(round)` fotografico; stabilimento = `inset` a scatti (`steps()`).
- Barra superiore a sentiero (6 tappe a forma di seme, linea di riempimento ocra), chip di tappa compatto + menu a tutto
  schermo su mobile, «Shop ↗» sempre visibile, «← Lab» sempre visibile.
- Bottoni pill 48 px (`btn-solid` mattone, `btn-line`, `btn-ghost`, `btn-cream`); nel capitolo acciaio `btn-steel` a spigolo vivo.
- Card prodotto: blob color-packaging, packshot ufficiale scontornato, tipo, nome Fraunces, miscela in corsivo, note, formato, prezzo, link alla scheda.
- Tag di provenienza: `CGI · rappresentazione` (verde scuro) / `Foto: brascafe.it` (carta + mattone).

## Stile fotografico
- Generato (Higgsfield GPT Image 2.6 Flare + MAGI-2): documentario naturalistico, macro 100 mm, luce d'alba radente,
  rugiada, profondità di campo ridotta; nessuna persona, nessun testo, nessun logo inventato (unica eccezione: la tazzina
  ufficiale BrasCafè usata come riferimento per il beat finale, verificata).
- Ufficiale (brascafe.it): stabilimento, magazzino del verde, sacchi Resibras, packshot — leggermente desaturate nel capitolo acciaio.

## Motion language
- Organico, lento-medio: `sine.inOut`, `power2.out`; scrub 0.4–0.8; «crescita» (maschere che si allargano) e
  «respiro» (parallax lento, scala 1.12→1.02).
- **Unico capitolo meccanico**: Tostatura — easing `none`/`steps(10–28)`, contatori a scatti, wipe orizzontali a gradini, scanline.
- Transizioni chiave: hero → seme (clip-path inset arrotondato); foglia → fessura di luce → acciaio; acciaio → petalo caldo (catalogo).
- `prefers-reduced-motion`: nessun pin, sequenza ferma sull'espresso, testi tutti visibili, transizioni CSS azzerate.

## Iconografia
Linee 1.6 px ocra disegnate con `stroke-dashoffset` (formati private label), foglie piene `leaf-600` per i passi; frecce «↗» per i link esterni.

## Navigazione
Desktop: barra 64 px — logo, sentiero Pianta → Ciliegia → Chicco → Tostatura → Tazzina → BrasCafè (cliccabile, riempimento
continuo con lo scroll, tappa attiva `aria-current="step"`), Shop, Lab. La barra cambia pelle col capitolo (trasparente
sull'hero, carta, verde notte, acciaio).
Mobile: logo · chip tappa (anello conico di avanzamento + nome) che apre un menu a tutto schermo con le 6 tappe in Fraunces 40 px,
Shop e Contatti · Shop · Lab. Target ≥ 44 px, `Esc` chiude il menu, Lenis fermato a menu aperto.

## Layout mobile
Sequenza verticale 9:16 dedicata (stessi prompt); doppio binario impilato con filetto mattone sulla traccia BrasCafè;
scala delle miscele in carosello orizzontale con snap; catalogo a 2 colonne; finale con immagine verticale sopra e testo sotto;
pin più corti (hero +380%, stabilimento +170%).

## Loading e ingresso — token di movimento
| Elemento | Token |
|---|---|
| Fondo del loading | `--leaf-900` (= `body`), alba `--ochre` a bassa opacità (radiale) |
| Pianta | stelo/radici `--sage`, foglie `--leaf-600` con bordo `--moss`, ciliegia `--moss` → `--ochre` → `#c2392f` (rosso ciliegia di regia, più luminoso di `--cherry` per leggersi su verde notte) |
| Testi | kicker `--ochre-l` 12,5 px +0,16em; didascalia Fraunces corsivo `--sage-100` 20–28 px; contatore `.mono` `--sage` 13 px |
| Progresso | `--pre` (0–1) → `stroke-dashoffset` (stelo 0,06–0,62; pedicelli 0,44–0,60), `scale` delle foglie (soglie 0,14/0,26/0,38/0,50/0,60, apertura su 0,22), maturazione ciliegie (colore su `clamp(0,(pre−lag)·1,15,1)`) |
| Uscita | ciliegia → seme: `scale` 2,5 + 1,98×2,7 (`power2.inOut`/`sine.inOut`, 0,5 s); apertura `clip-path: ellipse()` 1,05 s, `power3.inOut`, ry guida rx di 0,12; filo ocra `--ochre-l` 1,5 px |
| Ingresso hero | camera 1,12→1 in 2,4 s `power2.out`; lettere `power3.out` 1,05 s stagger 0,034; kicker/note `power2.inOut` 0,8–0,9 s; lede `power2.out` 0,9 s |
| Ingresso barra | filo del sentiero `--draw` 0→1 (scaleX) 1,3 s `power2.inOut`; tappe `back.out(1.8)` stagger 0,2 |
| Reduced motion / `#ancora` | solo dissolvenza (0,4 / 0,2 s) e pianta statica |


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.

## Effetti interattivi — «Polline e rugiada» (1/12/2026)
`components/Fx.tsx`, montato nel layout dopo i contenuti; parte con `onReveal`, quindi dopo il loading.
Canvas a densità 1 (~30 fps, fermo a scheda nascosta) con 30 granelli di polline (13 su touch) che salgono lenti e si scostano dal puntatore; una goccia di rugiada segue il cursore, si allunga con la velocità e torna tonda con un elastico.
Regole: elementi decorativi `aria-hidden` con `pointer-events: none`, il cursore di sistema resta visibile; solo `transform`/`opacity` (o canvas); nessun effetto con `prefers-reduced-motion`.

## Audio d'ambiente — «Piantagione all'alba» (2/12/2026)
`components/Sound.tsx`: vento tra le foglie (rumore filtrato, un LFO a 0,11 Hz apre e chiude il filtro), ogni 5–11 s il richiamo di un uccello (2–3 glissandi brevi tra 2,2 e 5 kHz).
Sintetizzato con Web Audio (nessun file, nessun costo di rete). Parte solo dal pulsante `.snd` (bordo destro, a metà altezza; 44×44 px, `aria-pressed`, etichetta «Attiva/Disattiva l'audio d'ambiente»), sfuma in 1,8 s, si spegne in 0,5 s e si sospende a scheda nascosta. Nessun avvio automatico.
