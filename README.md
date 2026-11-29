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

## Stack

- **Three.js** (r170): scena 3D su canvas fisso a tutto schermo.
- **GSAP 3 + ScrollTrigger**: timeline sincronizzate allo scroll.
- **Lenis**: smooth scroll agganciato al ticker GSAP.
- **Higgsfield**: immagini e video generati con AI, ottimizzati in `sites/<slug>/media/`.
- **Higgsfield**, modello video di default **MAGI-2** (`magi_2`): video in **piano sequenza** (nessun taglio o dissolvenza)
  e senza testo nei frame. Li genera il subagente `regista-video` (`.claude/agents/`).
- HTML/CSS/JS statici, senza build: Netlify pubblica la cartella così com'è.

## Struttura

```
shared/                 motore condiviso (fonte unica)
  engine/core.js        stage Three.js, smooth scroll, reveal, scrub video, loader
  engine/base.css       reset, loader, split text, cursore, nota concept
  vendor/               three, gsap, ScrollTrigger, lenis
  gsap/                 libreria di effetti GSAP pronti (in arrivo)
sites/
  portfolio/            homepage che raccoglie tutti i siti (legge sites.json)
  _template/            punto di partenza per un nuovo sito (README.md con il modello del prompt di progetto)
  <slug>/               un sito per brand
    README.md           prompt e dati del progetto: la base del sito
    index.html  style.css  main.js  netlify.toml
    media/              immagini/video Higgsfield (thumb.jpg + preview.mp4 per il portfolio)
    _shared/            copia generata di shared/ (non modificare a mano)
scripts/
  sync-shared.mjs       copia shared/ in ogni sito e aggiorna il portfolio
  test-sites.mjs        test Playwright: WebGL, GSAP, ScrollTrigger, errori JS, media, screenshot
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
