# website3d

Monorepo per generare **siti cinematici 3D** (scroll storytelling, video scroll-driven, Three.js, GSAP)
per brand di qualsiasi settore: paninoteche, torrefazioni, produttori di materassi, hotel, studi professionali…
Ogni sito è una cartella autonoma in `sites/<slug>/`, pubblicata su un progetto Netlify separato.
La prima collezione contiene 11 concept per brand di burger e panini, più una homepage portfolio.

## Da dove partire

- **[`docs/PROMPT-BASE.md`](docs/PROMPT-BASE.md)**: il prompt master che vale per tutti i siti, tradotto in requisiti.
- **`sites/<slug>/README.md`**: il prompt del singolo progetto (modello in [`sites/_template/README.md`](sites/_template/README.md)).
- **[`docs/BRIEF.md`](docs/BRIEF.md)**: regole operative, asset, test, deploy.
- **[`CLAUDE.md`](CLAUDE.md)**: istruzioni per l'agente che lavora nella repo.

## Di base in ogni sito (senza che il committente debba chiederlo)

Ogni sito della repo ha **sempre** queste tre cose, qualunque sia il settore. Il README del progetto può cambiarne
lo stile, non toglierle.

1. **Loading vero.** Un loader a tema col brand (logo, colori, un gesto legato al concept), con **progresso reale**:
   conta font, primo video, scena 3D iniziale e musica, non un timer finto. Si chiude solo quando la prima scena è
   pronta, con un timeout di sicurezza (circa 12 s) per le reti lente. Lo scroll resta bloccato finché è aperto.
2. **Intro d'ingresso spettacolare.** Il loader non sparisce con una dissolvenza: si apre con una transizione di regia
   (wipe, maschera, zoom-through, onda…) che porta dentro la prima scena. Seguono il reveal del titolo, un effetto
   WebGL d'ingresso sulla scena (increspatura, dolly, ricomposizione) e l'entrata di header e navigazione, in 2–4 s.
   Con `prefers-reduced-motion` resta una versione breve, senza movimenti ampi.
3. **Musica.** Un loop strumentale senza voce (ElevenLabs Sound Effects v3, `loop: true`, 20 s, una sola variante)
   in `media/music.mp3`, a volume moderato. **Mai in autoplay**: parte solo per scelta dell'utente, di preferenza con
   la scelta "Entra con il suono / Entra senza suono" alla fine del loader. Un pulsante audio sempre visibile la
   spegne e la riaccende; con la scheda nascosta va in pausa. Il motore pronto è `shared/engine/audio.js`.

Nei test automatici (`navigator.webdriver`) la scelta audio si salta ed entra in silenzio, così screenshot e test
non restano fermi sul loader.

## Siti pubblicati

| Brand | URL |
|---|---|
| **Food Experience Lab** (portfolio) | https://website3d-food-concepts.netlify.app |
| Rock Burger | https://rockburger-3d-concept.netlify.app |
| Skassapanza | https://skassapanza-3d-concept.netlify.app |
| Ciciolio | https://ciciolio-3d-concept.netlify.app |
| Con Mollica o Senza | https://conmollicaosenza-3d-concept.netlify.app |
| Porcobrado | https://porcobrado-3d-concept.netlify.app |
| Tortora Chiaia | https://tortorachiaia-3d-concept.netlify.app |
| Ciccia e Briciole | https://cicciaebriciole-3d-concept.netlify.app |
| Smashamo | https://smashamoroma-3d-concept.netlify.app |
| Mando Burger | https://mandofirenze-3d-concept.netlify.app |
| Smash Tag | https://smashtag-3d-concept.netlify.app |
| All'Antico Vinaio | https://allanticovinaio-3d-concept.netlify.app |
| Jaked | https://jaked-3d-concept.netlify.app |

Report finale con test e criticità: [`docs/REPORT.md`](docs/REPORT.md). Brief di produzione: [`docs/BRIEF.md`](docs/BRIEF.md).
Concept: [`docs/CONCEPTS.md`](docs/CONCEPTS.md).

## Stack

- **Three.js** (r170): scena 3D su canvas fisso a tutto schermo.
- **GSAP 3 + ScrollTrigger**: timeline sincronizzate allo scroll.
- **Lenis**: smooth scroll agganciato al ticker GSAP.
- **Higgsfield**: immagini e video generati con AI, ottimizzati in `sites/<slug>/media/`.
- **Higgsfield**, modello video di default **MAGI-2** (`magi_2`): video in **piano sequenza** (nessun taglio o dissolvenza)
  e senza testo nei frame. Li genera il subagente `regista-video` (`.claude/agents/`).
- HTML/CSS/JS statici, senza build: Netlify pubblica la cartella così com'è.

## Strumenti di design (skill per Claude Code)

Installati nella repo in `.claude/` e `docs/`: **impeccable** (skill, agenti e hook di controllo design),
**taste-skill**, **img2threejs** (foto → modello Three.js procedurale), **playwright-cli** e la raccolta
**awesome-design-md** (`docs/design-md/`). Dettagli e precedenze in [`CLAUDE.md`](CLAUDE.md).

## Struttura

```
shared/                 motore condiviso (fonte unica)
  engine/core.js        stage Three.js, smooth scroll, reveal, scrub video, loader
  engine/base.css       reset, loader, split text, cursore, nota concept
  vendor/               three, gsap, ScrollTrigger, lenis
  vendor/gsap-plugins/  Observer, CustomEase, InertiaPlugin (per gli effetti di docs/gsap)
docs/
  gsap/                 51 effetti GSAP pronti, catalogo e guida al porting in docs/gsap/README.md
  design-md/            84 DESIGN.md di brand noti (awesome-design-md, licenza MIT)
.claude/
  agents/               regista-video + 5 agenti impeccable
  skills/               impeccable, design-taste-frontend, img2threejs, playwright-cli
  settings.json         hook di impeccable (controllo design dopo ogni modifica)
sites/
  portfolio/            homepage che raccoglie tutti i siti (legge sites.json)
  _template/            punto di partenza per un nuovo sito (README.md con il modello del prompt di progetto)
  <slug>/               un sito per brand
    README.md           prompt e dati del progetto: la base del sito
    index.html  style.css  main.js  netlify.toml
    media/              immagini/video Higgsfield (thumb.jpg + preview.mp4 per il portfolio)
    _shared/            copia generata di shared/ (non modificare a mano)
scripts/
  audit_brand.py        audit del sito ufficiale (font, colori, testi, logo, foto) in raw/<slug>/
  process-media.sh      ottimizza immagini/video Higgsfield (limiti di peso automatici)
  sync-shared.mjs       copia shared/ in ogni sito; con "portfolio" aggiorna anteprime e registry
  test-sites.mjs        test Playwright: WebGL, GSAP, ScrollTrigger, errori JS, media, screenshot
  shots.mjs             screenshot di regia a 10/50/90% di ogni sezione
  contact_sheet.py      unisce gli screenshot in un'unica immagine di revisione
  check-video.sh        controllo piano sequenza: tagli, dissolvenze, contact sheet, ultimo fotogramma
sites.json              registro dei siti (nome, settore, concept, colori, URL Netlify)
```

## Comandi

```bash
node scripts/sync-shared.mjs          # dopo ogni modifica a shared/ o sites.json
node scripts/test-sites.mjs           # test locale di tutti i siti
node scripts/test-sites.mjs --remote  # test sugli URL pubblici Netlify
```

## Deploy

Ogni cartella `sites/<slug>` ha il suo `netlify.toml` (`publish = "."`) ed è collegata a un progetto Netlify proprio.
In alternativa al deploy diretto, si può collegare la repo a ogni progetto Netlify impostando la **Base directory** su `sites/<slug>`.

## Nota

Sono concept dimostrativi a scopo di portfolio. I marchi citati appartengono ai rispettivi titolari e i progetti non sono affiliati né approvati dai brand.
