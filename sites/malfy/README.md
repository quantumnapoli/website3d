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
- **Materiali forniti** (dal committente, in chat, il 02/12/2026): le **cinque foto ufficiali delle bottiglie** prese da
  malfygin.com (Originale, Con Limone, Gin Rosa, Con Arancia, Malfy × Missoni), salvate in `media/official/*.webp`, e il
  **video ufficiale** su YouTube (`Bgd6DmDjQmE`), incorporato in `#film` (youtube-nocookie, caricato solo al clic).
  Il sito ufficiale non è raggiungibile dal container (Cloudflare blocca l'IP; non si aggira l'anti-bot), quindi nessun testo preso da lì.
- **Informazioni verificate** (fonte: voce Wikipedia "Malfy Gin", letta il 02/12/2026):
  - gin italiano, distillato da Torino Distillati a Moncalieri (Piemonte); la famiglia Vergnano distilla gin lì dagli anni Settanta;
  - introdotto nel 2016 (Originale e Con Limone); distribuito da Pernod Ricard, che ha acquisito il marchio nel 2019;
  - **Malfy Originale**: ginepro italiano e cinque botaniche, spirito di grano tenero invernale italiano, acqua del Monviso, 41% vol;
  - **Malfy Con Limone**: scorze di limoni della Costiera Amalfitana e di Sicilia in infusione in alcol di grano italiano,
    pressate in un torchio tradizionale; botaniche: ginepro italiano, coriandolo, cassia, liquirizia, scorza di pompelmo,
    scorza d'arancia; distillato in alambicco sottovuoto a bassa temperatura; 41% vol;
  - imbottigliato in Italia.
  - Gin Rosa, Con Arancia e Malfy × Missoni: dalle **etichette delle foto ufficiali** si leggono solo nome, "pink grapefruit",
    "blood orange", 70 cl · 41% vol ed edizione Missoni; nessun'altra informazione (botaniche, prezzi) è riportata.

## Concept

- **Idea portante**: la costa in una bottiglia. Lo scroll è una giornata sul mare: dalla luce piena del mattino al tramonto dell'aperitivo.
- **Prodotto eroe**: le **foto ufficiali** delle bottiglie su un piano in Three.js con shader dedicato: dissolvenza a rumore con bordo
  luminoso da una referenza all'altra, bianchi del vetro resi trasparenti sul mare, lama di luce, riflesso ondulato nell'acqua.
  (La prima versione con bottiglia procedurale è stata scartata dal committente: si usano solo le immagini originali.)
- **Processo raccontato dallo scroll**: emergere dal mare → cinque referenze (Originale, Con Limone, Rosa, Arancia, Missoni) → viaggio delle scorze
  (Costiera, Sicilia, infusione e torchio, Moncalieri) → alambicco sottovuoto (bollicine dentro il vetro) → rito al tramonto → brindisi.
- **Particelle**: spruzzi/polline, bacche di ginepro, scorza a spirale, ruota d'agrume, bollicine, zig-zag (Missoni).
- **Morphing**: un unico sistema di particelle che passa da una forma all'altra (esplosione e ricomposizione) in shader.
- **Video**: **nessun video generato** (richiesta del committente: niente Higgsfield); c'è il film ufficiale fornito dal committente. La parte "cinematografica" di sfondo è
  un mare con cielo in shader GLSL in tempo reale, guidato dallo scroll (sole, colori, riflessi): fa le veci dello scroll-driven video.
- **Palette e font**: navy `#0d2238`, azzurro `#1d5f8c`, limone `#f2cf3c`, crema `#f5eedd`, corallo `#e0673f`.
  Josefin Sans (display, vicino al lettering geometrico delle etichette) + Jost (testo), Google Fonts. Font ufficiali non verificabili.
- **Call to action**: sì. "Sito ufficiale ↗" nella nav (sempre visibile) e "Scopri Malfy ↗" nel finale, verso https://www.malfygin.com/.
  Verifica dell'età all'ingresso (nessun dato raccolto: solo `sessionStorage`).

## Storyboard

| # | Sezione | Scena 3D | DOM / GSAP |
|---|---|---|---|
| 1 | `#hero` | la bottiglia ufficiale emerge dal mare col suo riflesso, le lettere MALFY ad arco salgono dall'acqua dietro di lei | dolly della camera, kicker e testo |
| 2 | `#gamma` (pin 800%) | cinque referenze: colore pieno a cerchio dal vetro (azzurro → limone → rosa → arancio → blu), foto che si dissolve nella successiva, particelle ginepro → scorza → ruota → scorza → zig-zag | titoli a righe mascherate, indicatore a 5 punti |
| 3 | `#costa` (pin orizzontale) | canvas spento | wipe circolare, scorrimento orizzontale (011), percorso SVG disegnato, limoni su tre piani di parallasse |
| 4 | `#distilla` (pin 250%) | bottiglia a lato, bollicine che salgono nel vetro, camera che si avvicina | paragrafo che si accende parola per parola (006), manometro fino a 41% |
| 5 | `#rito` | il colore pieno si richiude sulla bottiglia e rivela il mare al tramonto | marquee contrapposti (024), titolo a parole |
| 6 | `#film` | la bottiglia si fa da parte | riquadro che si apre a clip-path con lo scroll, video ufficiale al clic |
| 7 | `#finale` | Con Arancia davanti alla ruota d'agrume al tramonto | "Salute." e CTA magnetica |

## Checklist (PROMPT-BASE)

- [x] Hero con wordmark e primo effetto entro 2 s
- [ ] Video scroll-driven: **sostituito** da shader del mare guidato dallo scroll (niente Higgsfield per richiesta)
- [x] Three.js nella narrazione (foto ufficiali in shader, wordmark, particelle)
- [x] Parallax multilivello (limoni su tre piani, puntatore sulla camera)
- [x] Camera movement 3D (dolly, avvicinamento, cambio di quota)
- [x] Morphing (particelle tra sei forme, foto che si trasformano l'una nell'altra)
- [x] Transizioni non a fade (cerchi di colore pieno in shader, wipe circolare, iris di chiusura)
- [x] Reveal tipografici, sezioni pinnate, luce dinamica (sole e cielo che cambiano), particelle
- [x] Microinterazioni (cursore, bottoni magnetici, parallasse col puntatore)
- [x] Fallback mobile (meno particelle, shader del mare semplificato, inquadrature dedicate) e senza WebGL
- [x] `prefers-reduced-motion`, `noindex`, concept-note

## Test e verifiche (02/12/2026)

- `scripts/test-sites.mjs --only=malfy`: **PASS** desktop e mobile (WebGL, GSAP, 19 ScrollTrigger, nessun errore JS, nessun 404).
- `scripts/shots.mjs` desktop + mobile: ogni sezione guardata a 10/50/90%; corretti testo hero poco contrastato, titolo
  "Originale" tagliato, copy del rito fuori schermo, bottiglia sopra i testi su mobile (gamma, distilleria, rito, finale).
- `scripts/perf.mjs`: **non completato** nella prima versione (timeout su GPU software) e non rieseguito dopo il rifacimento (il vetro con trasmissione non c'è più).
  Su mobile lo shader del mare è semplificato; il canvas si spegne durante la sezione orizzontale.
- Rifacimento con le foto ufficiali: test PASS, screenshot desktop e mobile di ogni sezione guardati; corretti bottiglia troppo
  grande in distilleria, bottiglia sotto il film, contatore coperto su mobile.
- Pubblicato su Netlify: https://malfy-costa-3d-concept.netlify.app (progetto `malfy-costa-3d-concept`). Test `--remote` non eseguibile dal container (host non raggiungibile dal proxy).

## Autovalutazione

| Criterio | Voto | Nota |
|---|---|---|
| Impatto visivo | 9 | mare in shader, foto ufficiali che si trasformano, cerchi di colore pieno |
| Originalità | 9 | regia propria: la giornata dal mattino al tramonto |
| Fedeltà al brand | 9 | foto e film ufficiali, tutta la gamma; font ufficiali non verificabili |
| Animazioni | 9 | |
| Qualità media | 9 | foto e film ufficiali |
| Fluidità scroll | 8 | da misurare su hardware reale |
| Mobile | 8 | |
| Prestazioni | 8 | |
| Storytelling | 9 | |
| Qualità complessiva | 9 | |
