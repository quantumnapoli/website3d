# website3d

Monorepo con 11 siti dimostrativi cinematici 3D per brand food, più una homepage portfolio.
Ogni sito è una cartella autonoma in `sites/<slug>/`, pubblicata su un progetto Netlify separato.

Il [Coffee Cinematic Experience Lab](coffee/README.md) è la raccolta dedicata a dieci torrefazioni italiane, con build statiche e portfolio propri.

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

Report finale con test e criticità: [`docs/REPORT.md`](docs/REPORT.md). Brief di produzione: [`docs/BRIEF.md`](docs/BRIEF.md).
Concept: [`docs/CONCEPTS.md`](docs/CONCEPTS.md).

## Stack

- **Three.js** (r170): scena 3D su canvas fisso a tutto schermo.
- **GSAP 3 + ScrollTrigger**: timeline sincronizzate allo scroll.
- **Lenis**: smooth scroll agganciato al ticker GSAP.
- **Higgsfield**: immagini e video generati con AI, ottimizzati in `sites/<slug>/media/`.
- HTML/CSS/JS statici, senza build: Netlify pubblica la cartella così com'è.

## Struttura

```
shared/                 motore condiviso (fonte unica)
  engine/core.js        stage Three.js, smooth scroll, reveal, scrub video, loader
  engine/base.css       reset, loader, split text, cursore, nota concept
  vendor/               three, gsap, ScrollTrigger, lenis
sites/
  portfolio/            homepage che raccoglie tutti i siti (legge sites.json)
  <slug>/               un sito per brand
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
sites.json              registro dei siti (nome, concept, colori, URL Netlify)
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
