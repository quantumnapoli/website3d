# Malfy Gin — La costa in una bottiglia

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> https://www.malfygin.com/
>
> Puoi ricreare questo sito utilizzando GSAP, effetti fighissimi, rendendolo un sito straordinario. Non utilizzare Higgsfield.

## Dati del progetto

- **Brand**: Malfy Gin
- **Settore** (`sector` in `sites.json`): `spirits`
- **Sito ufficiale**: https://www.malfygin.com/
- **Pubblico / obiettivo**: concept dimostrativo che reinterpreta il sito ufficiale come esperienza cinematica 3D.
- **Materiali forniti**: nessuno. Il sito ufficiale non è raggiungibile dal container (proxy: host non consentito;
  la modifica dell'ambiente è stata rifiutata), quindi niente logo, foto o testi presi dal sito.
  Wordmark ed etichetta sono **ricostruzioni tipografiche** (Bodoni Moda), non il logo ufficiale.
- **Informazioni verificate** (fonte: voce Wikipedia "Malfy Gin", letta il 02/12/2026):
  - gin italiano, distillato da Torino Distillati a Moncalieri (Piemonte); la famiglia Vergnano distilla gin lì dagli anni Settanta;
  - introdotto nel 2016 (Originale e Con Limone); distribuito da Pernod Ricard, che ha acquisito il marchio nel 2019;
  - **Malfy Originale**: ginepro italiano e cinque botaniche, spirito di grano tenero invernale italiano, acqua del Monviso, 41% vol;
  - **Malfy Con Limone**: scorze di limoni della Costiera Amalfitana e di Sicilia in infusione in alcol di grano italiano,
    pressate in un torchio tradizionale; botaniche: ginepro italiano, coriandolo, cassia, liquirizia, scorza di pompelmo,
    scorza d'arancia; distillato in alambicco sottovuoto a bassa temperatura; 41% vol;
  - imbottigliato in Italia.
  - Le altre referenze della gamma non risultano dalla fonte consultata e **non** sono nel sito.

## Concept

- **Idea portante**: la costa in una bottiglia. Lo scroll è una giornata sul mare: dalla luce piena del mattino al tramonto dell'aperitivo.
- **Prodotto eroe**: la bottiglia di vetro in Three.js (vetro con trasmissione e rifrazione reale del mare, liquido, etichetta disegnata in canvas, tappo).
- **Processo raccontato dallo scroll**: emergere dal mare → due gin (Originale, Con Limone) → botaniche → viaggio delle scorze
  (Costiera, Sicilia, infusione e torchio, Moncalieri) → alambicco sottovuoto (bollicine dentro il vetro) → rito al tramonto → brindisi.
- **Particelle**: spruzzi/polline, bacche di ginepro, scorza di limone a spirale, ruota d'agrume, bollicine.
- **Morphing**: un unico sistema di particelle che passa da una forma all'altra (esplosione e ricomposizione) in shader.
- **Video**: **nessun video generato** (richiesta del committente: niente Higgsfield). La parte "cinematografica" di sfondo è
  un mare con cielo in shader GLSL in tempo reale, guidato dallo scroll (sole, colori, riflessi): fa le veci dello scroll-driven video.
- **Palette e font**: navy `#0d2238`, azzurro `#1d5f8c`, limone `#f2cf3c`, crema `#f5eedd`, corallo `#e0673f`.
  Bodoni Moda (display) + Jost (testo), entrambi Google Fonts. Font ufficiali non verificabili.
- **Call to action**: sì. "Sito ufficiale ↗" nella nav (sempre visibile) e "Scopri Malfy ↗" nel finale, verso https://www.malfygin.com/.
  Verifica dell'età all'ingresso (nessun dato raccolto: solo `sessionStorage`).

## Storyboard

| # | Sezione | Scena 3D | DOM / GSAP |
|---|---|---|---|
| 1 | `#hero` | la bottiglia emerge dal mare, le lettere MALFY salgono dall'acqua dietro di lei e si vedono rifratte nel vetro | dolly della camera, kicker e testo |
| 2 | `#gamma` (pin 500%) | colore pieno che si apre a cerchio dal vetro (azzurro → limone → crema), etichetta che cambia, particelle ginepro → scorza → ruota | titoli a righe mascherate, botaniche con lettere mescolate (046) |
| 3 | `#costa` (pin orizzontale) | canvas spento | wipe circolare, scorrimento orizzontale (011), percorso SVG disegnato, limoni su tre piani di parallasse |
| 4 | `#distilla` (pin 250%) | bottiglia a lato, bollicine che salgono nel vetro, camera che si avvicina | paragrafo che si accende parola per parola (006), manometro fino a 41% |
| 5 | `#rito` | il colore pieno si richiude sulla bottiglia e rivela il mare al tramonto | marquee contrapposti (024), titolo a parole |
| 6 | `#finale` | ruota di limone alle spalle della bottiglia come un sole | "Salute." e CTA magnetica |

## Checklist (PROMPT-BASE)

- [x] Hero con wordmark e primo effetto entro 2 s
- [ ] Video scroll-driven: **sostituito** da shader del mare guidato dallo scroll (niente Higgsfield per richiesta)
- [x] Three.js nella narrazione (bottiglia, wordmark, particelle)
- [x] Parallax multilivello (limoni su tre piani, puntatore sulla camera)
- [x] Camera movement 3D (dolly, avvicinamento, cambio di quota)
- [x] Morphing (particelle tra cinque forme)
- [x] Transizioni non a fade (cerchi di colore pieno in shader, wipe circolare, iris di chiusura)
- [x] Reveal tipografici, sezioni pinnate, luce dinamica (sole e cielo che cambiano), particelle
- [x] Microinterazioni (cursore, bottoni magnetici, parallasse col puntatore)
- [x] Fallback mobile (meno particelle, vetro senza trasmissione, shader del mare semplificato) e senza WebGL
- [x] `prefers-reduced-motion`, `noindex`, concept-note

## Test e verifiche (02/12/2026)

- `scripts/test-sites.mjs --only=malfy`: **PASS** desktop e mobile (WebGL, GSAP, 19 ScrollTrigger, nessun errore JS, nessun 404).
- `scripts/shots.mjs` desktop + mobile: ogni sezione guardata a 10/50/90%; corretti testo hero poco contrastato, titolo
  "Originale" tagliato, copy del rito fuori schermo, bottiglia sopra i testi su mobile (gamma, distilleria, rito, finale).
- `scripts/perf.mjs`: **non completato** (timeout: su GPU software la trasmissione del vetro è troppo lenta da misurare).
  Su mobile il vetro non usa la trasmissione e lo shader del mare è semplificato; il canvas si spegne durante la sezione orizzontale.
- Pubblicato su Netlify: https://malfy-costa-3d-concept.netlify.app (progetto `malfy-costa-3d-concept`). Test `--remote` non eseguibile dal container (host non raggiungibile dal proxy).

## Autovalutazione

| Criterio | Voto | Nota |
|---|---|---|
| Impatto visivo | 9 | mare in shader, vetro che rifrange il wordmark, cerchi di colore pieno |
| Originalità | 9 | regia propria: la giornata dal mattino al tramonto |
| Fedeltà al brand | 7 | dati verificati, ma niente logo/foto/font ufficiali (sito non raggiungibile) |
| Animazioni | 9 | |
| Qualità media | 8 | tutto procedurale, nessun video (richiesta del committente) |
| Fluidità scroll | 8 | da misurare su hardware reale |
| Mobile | 8 | |
| Prestazioni | 8 | |
| Storytelling | 9 | |
| Qualità complessiva | 9 | |
