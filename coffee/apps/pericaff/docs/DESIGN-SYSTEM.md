# PERICAFF — Design system "Coffee & Cinema"

Implementazione: `styles/globals.css` (custom properties su `:root`), componenti in `components/`, contenuti in `data/content.ts`.

## Palette
| Token | Valore | Uso |
|---|---|---|
| `--ink` | `#0b0a09` | fondo "sala buia" |
| `--ink-2/3` | `#141210` / `#1e1b18` | superfici, separatori |
| `--silver` / `--silver-2` | `#ece8df` / `#bdb7ab` | testo su nero (contrasto 16:1 / 9:1) |
| `--grey` | `#8f897e` | etichette piccole (≥ 5:1 su nero) |
| `--paper` | `#f3efe6` | scene "esterno giorno" (SC. 2, SC. 7), carta dei biglietti |
| `--rosso` | `#e0393e` | **rosso del logo**: grafica, filetti, matita grassa, barra di avanzamento |
| `--rosso-cta` | `#c62a2f` | CTA "Al bar / Shop" con testo bianco (5,6:1) |
| `--rosso-2` / `--rosso-ink` | `#ff5a5f` / `#a4161b` | testo rosso piccolo su nero / su carta |
| `--giallo` | `#ffdf1d` | **giallo del logo**: numeri di scena, CTA primaria, accenti |
| `--tostato` | `#150904` | bruno della cornice del logo |
Regola cromatica: l'ambiente è acromatico; il colore appartiene **solo** a caffè, packaging e segni del brand (rosso/giallo).

## Tipografia
- **Abril Fatface** (display, la stessa del sito ufficiale): titoli di scena, nomi prodotto, "Fine". `clamp(2.5rem, 6.4vw, 6.4rem)`.
- **Bodoni Moda** corsivo: sottotitoli, intertitoli, citazioni, profili in tazza.
- **Archivo** con asse `wdth` 62–75: sistema "titoli di coda" — `SC. n`, `Ciak`, timecode, etichette maiuscole spaziate 0.14–0.34em.
- Corpo: Archivo 16–18 px, interlinea 1.6. Font serviti in locale da `next/font/google`.

## Griglia e spaziature
- Gutter `--gut: clamp(16px, 4vw, 64px)`; contenuti max 1100–1320 px; scene `padding-block: clamp(96px, 14vh, 160px)`.
- Testata fissa 64 px nera (barra superiore del letterbox), rullo delle scene 64 px in basso.

## Componenti
- **Ciak** (`.ciak`): stecca a strisce che "batte" all'ingresso della scena + lavagna con PERICAFF / SC. / CIAK / titolo.
- **Numero di scena** (`.scene-n`): etichetta gialla "SC. n".
- **Intertitolo** (`.intertitle`): cartello nero con doppia cornice, testo Bodoni corsivo, fonte in maiuscoletto giallo.
- **Nota di regia** (`.nota`): box con etichetta rossa, dichiara la finzione.
- **Locandina** (`.poster`): proporzione ~2:3, "Pericaff presenta / N. 0x", packshot ufficiale su alone del colore del pack, titolo
  Abril maiuscolo, billing block (tag, composizione, formato), CTA sottolineata rossa.
- **Fotogramma del provino** (`.frame`): numerazione "1A ▸" color pellicola, perforazioni CSS, matita grassa SVG al hover/focus.
- **Tabellone** (`.board`): righe programma con miniatura, tipo, nome, dettaglio.
- **Biglietto** (`.ticket`): fustelle laterali (radial-gradient), cornice tratteggiata, matrice "N° 00x".
- **Bottoni**: `.btn` (filo), `.btn-solid` (giallo), `.cta-shop` (rosso brand, sempre visibile).

## Stile fotografico
CGI: bianco e nero argentico, grana, ottiche anamorfiche, luce motivata; colore solo su caffè/pack. Foto ufficiali: mostrate in B/N
e "sviluppate" a colori all'ingresso (SC. 4, SC. 7), i packshot sempre a colori.

## Motion language (grammatica di montaggio)
| Figura | Implementazione |
|---|---|
| Stacco netto | `[data-cut]`: `gsap.set` autoAlpha 0→1 al trigger, nessuna dissolvenza; sottotitoli hero a stacco |
| Dissolvenza incrociata | `[data-dissolve]`: opacity legata allo scroll (scrub) |
| Iris | `[data-iris]` e intervallo SC. 6: `clip-path: circle()` scrubbato |
| Carrellata | `[data-dolly]` (x in vw, scrub), cartellone orizzontale pinnato, cartello prodotto hero |
| Letterbox | bande `scaleY` 1→0 al beat 5 ("dalla pellicola al presente") |
| Grana | texture 180 px statica, 4 posizioni a scatti (`steps(4)`), solo `transform` |
| Sviluppo | classe `.is-dev`: `filter: grayscale(1)→0` su immagini piccole |
Solo `transform`/`opacity`/`clip-path`/`filter` locali; niente blend-mode o backdrop-filter.

## Iconografia
Nessuna icon font: segni tipografici (→ ▸ ✦ ·), perforazioni e strisce del ciak in CSS, ellisse SVG "matita grassa".

## Navigazione
- Desktop: **rullo** fisso in basso con 9 fotogrammi-scena (SC. n + titolo), stato attivo rosso; testata con "← Lab", logo, scena corrente, CTA.
- Mobile: pulsante **"Scene · SC. n"** in basso a sinistra → elenco a tutto schermo (dialog modale, Esc, focus gestito); CTA in testata.
- Skip-link "Salta la sequenza iniziale".

## Layout mobile
Sequenza verticale 9:16 dedicata (non crop), letterbox ridotto a 9svh, cartello prodotto a tutta larghezza in basso; cartellone in
scroll orizzontale nativo con scroll-snap (niente pin); provino a una colonna; biglietti impilati; target ≥ 44 px.
`prefers-reduced-motion`: nessun pin, sequenza ferma sul fotogramma del prodotto, grana ferma, tutto leggibile.


## Motion language — Loading e ingresso (token usati)
| Token / figura | Valore | Dove |
|---|---|---|
| Conto alla rovescia | 8 → 2, 7 numeri, uno ogni 1/7 di `--pre`; cambio a stacco (nessuna dissolvenza) | `Loader.tsx` |
| Ago (sweep) | rotazione lineare 1,15 s/giro, CSS puro, `--rosso` | `.pre-sweep` |
| Perforazioni di avanzamento | `scaleX(var(--pre))` sotto maschera, `--rosso` | `.pre-perf-fill` |
| Graffi / grana / ballo | `steps(1)` / `steps(4)` 0,5 s / traslazioni ±1 px; opacità del ballo 0,96–1 | `.pre-scr`, `.pre-grain`, `.pre-weave` |
| Flash di fotogramma | bianco, 1 volta, ≈ 100 ms pieno + 0,3 s `power2.out` | `.pre-flash` |
| Apertura letterbox (loading) | bande `y` ±101 %, 0,95 s `expo.inOut`, anticipazione 10 px 0,14 s | `.pre-band-*` |
| Assestamento di camera (ingresso) | `scale 1.1→1`, 2,4 s `expo.out` | `.hero-media` |
| Ciak che richiude il quadro | `.lb-fill scaleY 0→1`, 0,6 s `expo.inOut` (origine ai bordi) | `Hero.tsx` |
| Stecca del ciak | `rotate -24→0`, 0,2 s `power4.in` | `.slate-arm` |
| Titoli di testa | stacco netto (`autoAlpha` con `set`) a 1,48 / 1,62 / 1,8 / 1,95 / 2,1 s | `Hero.tsx` |
| Rullo delle scene | accensione a stacco, passo 0,05 s | `.reel li` |
Solo `transform`/`opacity`/`clip-path`/pittura: nessuna animazione di layout (misurato CLS 0–0,016). Bande del loading: `--pre-lb = max(var(--lb), 10svh)`
(desktop: le stesse della hero) e 22 svh su mobile. Rete di sicurezza CSS: `pre-failsafe` a 14 s.


> **Nota (30/11/2026):** il collegamento «← Lab» / «Coffee Cinematic Lab» citato sopra è stato rimosso da navigazione, menu e footer: dal portfolio si arriva ai siti, non viceversa. Il layout della testata è stato ricomposto senza quella voce.

## Effetti interattivi — «Occhio di bue» (1/12/2026)
`components/Fx.tsx`, montato nel layout dopo i contenuti; parte con `onReveal`, quindi dopo il loading.
Un seguipersona caldo insegue il puntatore con 0,9 s di ritardo e la sala si abbassa del 34 % (un solo elemento 512 px scalato ×9, nessun ridisegno a tutto schermo); sui comandi il cerchio si stringe. `.btn` magnetici. **Touch**: ogni tocco è un lampo di proiettore.
Regole: elementi decorativi `aria-hidden` con `pointer-events: none`, il cursore di sistema resta visibile; solo `transform`/`opacity` (o canvas); nessun effetto con `prefers-reduced-motion`.

## Audio d'ambiente — «Cabina di proiezione» (2/12/2026)
`components/Sound.tsx`: proiettore (un secondo di nastro con 24 scatti in ciclo, in banda a 2,3 kHz), motore a 72 Hz, silenzio della sala, ogni 6–13 s il tonfo di una giunta.
Sintetizzato con Web Audio (nessun file, nessun costo di rete). Parte solo dal pulsante `.snd` (bordo destro al 60 % dell'altezza (sotto il sottotitolo della hero); 44×44 px, `aria-pressed`, etichetta «Attiva/Disattiva l'audio d'ambiente»), sfuma in 1,8 s, si spegne in 0,5 s e si sospende a scheda nascosta. Nessun avvio automatico.
