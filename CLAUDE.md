# website3d — fabbrica di siti cinematici 3D

Questa repo serve a **generare siti web cinematici 3D** (scroll storytelling, video scroll-driven, Three.js, GSAP)
per brand di **qualsiasi settore**: paninoteche, torrefazioni, produttori di materassi, hotel, studi professionali, …
Il settore e il brand non sono noti finché il committente non passa il progetto: non dare per scontato il food.

## Leggere prima di tutto

1. `docs/PROMPT-BASE.md`: il prompt master che vale per **ogni** sito e la sua traduzione in requisiti verificabili.
2. `sites/<slug>/README.md`: il prompt e i dati del singolo progetto (è la base di tutto per quel sito).
3. `docs/BRIEF.md`: regole operative (brand, stack, asset Higgsfield, test, deploy, autovalutazione).

Precedenza in caso di conflitto: README del progetto > PROMPT-BASE > BRIEF.

## Come nasce un nuovo sito

1. Il committente passa un prompt di progetto (brand, settore, contenuti, eventuali materiali).
2. Si crea `sites/<slug>/` copiando `sites/_template/` (slug minuscolo, senza spazi).
3. Si scrive `sites/<slug>/README.md` partendo da `sites/_template/README.md`: il prompt del committente va
   riportato **testuale**, poi si compilano brand, settore, concept e checklist.
4. Si aggiunge il sito a `sites.json` con il campo `sector` (es. `"food"`, `"coffee"`, `"home"`, …).
5. `node scripts/sync-shared.mjs <slug>` copia il motore condiviso in `sites/<slug>/_shared/`.
6. Si sviluppa, si testa (`scripts/test-sites.mjs`, `scripts/shots.mjs`), si guarda ogni screenshot, si autovaluta.

## Struttura

- `shared/engine/`: motore condiviso (stage Three.js, smooth scroll Lenis, reveal, scrub video, loader). Fonte unica.
- `shared/vendor/`: Three.js, GSAP, ScrollTrigger, Lenis.
- `shared/vendor/gsap-plugins/`: plugin GSAP extra (Observer, CustomEase, InertiaPlugin), senza CDN.
- `docs/gsap/`: **51 effetti GSAP pronti** forniti dal committente, con catalogo e guida al porting in `docs/gsap/README.md`.
  Sono riferimenti: si scelgono in base al concept e si riscrivono nel `main.js` del sito, mai linkati.
- `sites/<slug>/_shared/`: copia generata di `shared/`, non modificarla a mano.
- `.claude/agents/regista-video.md`: subagente che genera e verifica i video (MAGI-2, piano sequenza).
- `scripts/check-video.sh`: rileva tagli e dissolvenze in un video e crea il contact sheet da controllare.
- `sites/portfolio/`: homepage che raccoglie i siti (legge `sites.json`).
- `docs/CONCEPTS.md`: concept della prima collezione (11 brand di burger/panini). Per i nuovi progetti il concept sta nel loro README.

## Regole fisse

- Video: Higgsfield, modello di default **MAGI-2** (`magi_2`). Nessun testo, scritta o logo dentro i video generati.
- Video sempre in **piano sequenza**: un'unica ripresa continua, niente tagli né dissolvenze tra una scena e l'altra.
  Li genera il subagente `regista-video` (`.claude/agents/regista-video.md`); ogni clip passa `scripts/check-video.sh`.
- Ogni sito si verifica su **desktop e mobile**, con attenzione alla fluidità dello scroll (scrub video e 3D).
- Effetti GSAP: prima di inventarne uno, cerca nel catalogo `docs/gsap/README.md`; per gli effetti solo mouse/hover/wheel
  prevedi la variante touch.
- La call to action non è obbligatoria: la decide il concept nel README del progetto. Se c'è, segue `docs/BRIEF.md` §12.2.
- Nessun dato del brand inventato (prodotti, prezzi, premi, indirizzi, slogan): solo informazioni verificabili o fornite.
- HTML/CSS/JS statici, nessun build step: ogni `sites/<slug>/` è pubblicabile da sola su Netlify.
- Non modificare cartelle di altri siti né `_shared/` a mano.
- Testi e commenti in italiano.
