# Coffee Cinematic Experience Lab

Dieci esperienze web cinematiche **indipendenti e non ufficiali** dedicate a torrefazioni italiane, più una homepage portfolio.
In ogni sito lo scroll guida un film CGI di 10–15 secondi; ogni sito ha la propria ricerca sul brand, il proprio design system, lo storyboard, il catalogo autentico e un percorso commerciale verso il sito ufficiale.

- **Portfolio:** https://coffee-cinematic-lab.netlify.app
- **Report finale** (risultati, misure, criticità): [`docs/REPORT.md`](docs/REPORT.md)
- **Brief del committente:** [`docs/BRIEF-COMMITTENTE.md`](docs/BRIEF-COMMITTENTE.md) · **Brief operativo di produzione:** [`docs/PRODUCTION.md`](docs/PRODUCTION.md)

| # | Brand | Concept | URL |
|---|---|---|---|
| 01 | Caffen | The Architecture of Aroma | https://caffen-coffee-concept.netlify.app |
| 02 | Caffè Moreno | Napoli Energy | https://caffemoreno-coffee-concept.netlify.app |
| 03 | Kenon | The Time Machine | https://kenon-coffee-concept.netlify.app |
| 04 | BrasCafè | From Nature to Espresso | https://brascafe-coffee-concept.netlify.app |
| 05 | Italmoka | Born from Fire | https://italmoka-coffee-concept.netlify.app |
| 06 | Evan Caffè | The Coffee Machine | https://evancaffe-coffee-concept.netlify.app |
| 07 | Pericaff | Coffee & Cinema | https://pericaff-coffee-concept.netlify.app |
| 08 | Caffè OPERA | The Art of Coffee | https://caffeopera-coffee-concept.netlify.app |
| 09 | Moka Extra | The Velvet Experience | https://mokaextra-coffee-concept.netlify.app |
| 10 | Caffè ACO | The Coffee Voyage | https://caffeaco-coffee-concept.netlify.app |

## Struttura

```
coffee/
├── package.json            workspace npm (apps/*, packages/*) · next 16 · react 19 · gsap 3 · lenis
├── sites.json              registro: slug, sito ufficiale, URL Netlify, siteId, stato e ultima verifica
├── packages/kit/           @lab/kit: le uniche parti condivise (tecniche, non visive)
│   ├── src/sequence.ts     FrameSequence: sequenza di fotogrammi WebP su <canvas> 2D, caricamento progressivo
│   ├── src/motion.ts       initMotion (GSAP + ScrollTrigger + Lenis solo desktop), scrollToTarget, reduced-motion
│   └── src/react.tsx       <ScrollSequence> (poster LCP + canvas) e <ScrubVideo>
│   └── src/preloader.ts    motore del loading: progresso reale, fasi data-intro, blocco scroll, a11y (la grafica è di ogni sito)
├── apps/<slug>/            un'app Next.js indipendente per brand (export statico)
│   ├── app/ components/ …  codice del sito: nessun componente visivo condiviso tra i brand
│   ├── docs/               RESEARCH · CREATIVE (+ moodboard.jpg) · DESIGN-SYSTEM · STORYBOARD · QA
│   └── public/
│       ├── seq/<nome>/{desktop,mobile}/   fotogrammi 0001.webp… + manifest.json + poster
│       ├── media/ …                       foto ufficiali ottimizzate, packshot scontornati, still CGI
│       └── portfolio/                     cover.webp 900×1125 · preview.mp4 ≤ 8 s · logo
├── apps/portfolio/         homepage del Lab (raccoglie gli asset di ogni sito al build)
└── scripts/                pipeline media, test, Lighthouse, deploy
```

Ogni sito ha la propria regia: palette, tipografia (nessuna coppia di font ripetuta), navigazione, linguaggio di movimento e struttura delle sezioni. Dal kit arrivano solo il motore della sequenza e l'inizializzazione di GSAP. Non c'è 3D interattivo: niente Three.js né WebGL.

## Pipeline video → scroll

1. **Keyframe**: generati con GPT Image 2.6 Flare (2k), usando le foto ufficiali del packaging come riferimento quando serve fedeltà.
2. **Clip**: MAGI-2 a 1080p, da 4–6 s ciascuna, concatenate partendo dall'ultimo fotogramma reale della clip precedente. Il risultato è una sequenza di 14,7–15,6 s, generata due volte: in 16:9 per desktop e in 9:16 nativo per mobile, non ritagliato.
3. **Fotogrammi**: `scripts/make-seq.sh <slug> <video> <nome> <desktop|mobile> [fps] [width]` estrae i WebP, scrive `manifest.json` e il poster.
4. **Web**: `<ScrollSequence>` disegna su canvas il fotogramma corrispondente al progresso di uno ScrollTrigger pinnato. I fotogrammi si caricano con passo 16 → 1, quindi la sequenza è navigabile subito. Il poster `<img fetchpriority="high">` fa da LCP.
5. **Chiusura**: dove esiste, sull'ultimo beat entra il packshot ufficiale in compositing.

I prompt, i job id e i crediti di ogni sito sono in `apps/<slug>/docs/STORYBOARD.md`.

> **BrasCafè** fa eccezione: l'hero è un unico video MAGI-2 da 10 s scelto dal committente (non clip concatenate) e il finale è un piano sequenza MiniMax H3 da 8 s.

## Comandi

Le macchine di sviluppo sono condivise: i comandi pesanti passano da `scripts/heavy.sh` (un `flock`).

```bash
npm install                                            # una volta, dalla cartella coffee/
bash scripts/heavy.sh npm run build -w apps/<slug>     # export statico in apps/<slug>/out
bash scripts/heavy.sh node scripts/test.mjs --only=<slug>           # test Playwright sul build locale
bash scripts/heavy.sh node scripts/test.mjs --remote                # tutti gli 11 siti pubblicati
bash scripts/heavy.sh node scripts/lh.mjs --only=<slug> [--remote] [--form=mobile] [--full] [--block='<pattern>']
bash scripts/heavy.sh node scripts/a11y.mjs [--only=<slug>]        # WCAG 2.2 AA: axe in 5 posizioni di scroll + percorso con Tab
bash scripts/heavy.sh node scripts/inp.mjs [--only=<slug>]         # INP stimato (mobile, CPU 4×) sui siti pubblicati
bash scripts/heavy.sh node scripts/intro-shots.mjs --only=<slug> [--remote] [--mobile] [--throttle]   # foto del loading a istanti fissi + fasi
bash scripts/heavy.sh node scripts/cls.mjs --only=<slug> [--runs=6] [--mobile] [--local]            # CLS su più giri, con gli elementi che si muovono
node scripts/collect-portfolio.mjs                     # (lo esegue già il build del portfolio)
bash scripts/deploy.sh <slug> "<proxy-path>"           # build + pubblicazione su Netlify (vedi sotto)
```

### Cosa verifica `scripts/test.mjs` (desktop 1440×900 e mobile 390×844)
- Risposta 200, nessun errore JS o di console, nessuna risorsa ≥ 400.
  - Un 5xx viene riscaricato fino a 3 volte dopo aver fermato la pagina: se poi risponde 200 è un guasto di trasporto del proxy di uscita e diventa un avviso.
- `lang`, meta robots `noindex`, meta description, un solo `h1`.
- Nessuno scroll orizzontale e nessuna immagine rotta.
- Solo per i siti dei brand:
  - ScrollTrigger attivo e sequenza pronta;
  - fotogrammi che cambiano con lo scroll (almeno 3 stati);
  - almeno 6 sezioni, footer `.concept-note` e almeno 2 link al sito ufficiale.
- Solo per il portfolio: almeno 10 link ai siti del Lab.
- Nessun controllo interattivo fisso, o sticky mentre è agganciato, sotto la zona del badge «Powered by Netlify» (205×68 px in basso a destra).
- Screenshot salvati in `.test-output/coffee/` (con `--shots`: 10/50/90 % di ogni sezione).

### Pubblicazione
Ogni sito è un progetto Netlify separato: i `siteId` sono in `sites.json`. Il flusso è questo:
1. lo strumento `deploy-site` del connettore Netlify rilascia un `proxy-path` temporaneo;
2. `scripts/deploy.sh` copia in `out/` un `netlify.toml` statico (`NETLIFY_NEXT_PLUGIN_SKIP`, header di cache e `X-Robots-Tag: noindex`) e un `package.json` minimale;
3. lo script carica la cartella con `npx @netlify/mcp`.

Netlify inietta da sé il badge «Powered by Netlify» (`/.netlify/scripts/hud`). I layout gli lasciano libero l'angolo, ma non va nascosto: si disattiva solo dalle impostazioni del progetto Netlify, se il piano lo consente.

## Loading e ingresso
Ogni sito ha un loading proprio e un'animazione d'ingresso nella hero (`apps/<slug>/components/Loader.tsx`). Il motore condiviso è nel kit e la specifica, con i vincoli (solo `transform`/`opacity`/`clip-path`, `<noscript>` nel `<body>`, ingresso con `onReveal`), è in [`docs/LOADER-GUIDE.md`](docs/LOADER-GUIDE.md). `test.mjs` verifica che il loading sia nell'HTML iniziale, termini e non lasci overlay o `inert`; misura anche il CLS fino a fine ingresso.

## Effetti e audio
Ogni sito ha un effetto interattivo proprio (`components/Fx.tsx`) e un audio d'ambiente sintetizzato nel browser (`components/Sound.tsx`, nessun file audio), che parte solo dal pulsante `.snd`. Verifica dell'audio: `node scripts/sound-check.cjs <porta> <prefisso-foto>` su un build locale servito su quella porta (contesto attivo, livello RMS e picco, silenzio allo spegnimento, comandi coperti dal pulsante). Dettagli in `docs/REPORT.md` §10.7 e §10.8.

## Regole di contenuto (tutti i siti)
- Nessuna informazione inventata. Ogni dato ha la sua fonte in `docs/RESEARCH.md`; ciò che non è verificabile non compare oppure è dichiarato.
- Le immagini e i video generati portano l'etichetta «CGI · rappresentazione» e non sono presentati come foto ufficiali.
- Footer `.concept-note` su ogni pagina: concept dimostrativo indipendente, non affiliato al brand; marchi e foto appartengono ai titolari.
- `noindex` ovunque.
- I CTA portano solo verso canali reali del brand (shop, contatti, sito ufficiale).
