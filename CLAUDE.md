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
- `docs/gsap/`: **libreria di 163 effetti** con catalogo e guida al porting in `docs/gsap/README.md`: 000–050 serie MWG
  fornita dal committente (GSAP), 051–086 demo ispirate ai 5 studi di `docs/RIFERIMENTI-STUDI.md` (GSAP, Lenis, three.js, shader),
  087–091 morphing foto al passaggio del puntatore, 092–112 effetti gratuiti di GSAP Vault (MIT, codice originale),
  113–137 scroll cinematico rifatti da zero dalle idee della homepage di GSAP Vault, 138–149 "prodotto in scena" rifatti
  da zero dall'analisi di oryzo.ai (`docs/RIFERIMENTI-ORYZO.md`), 150 hero a particelle liquide rifatta su richiesta,
  151–162 "carte in scena" rifatte da zero dall'analisi di premotio.com (`docs/RIFERIMENTI-PREMOTIO.md`, foto Nano Banana 3).
  Niente link esterni nel catalogo: solo effetti con codice e demo nella libreria.
  Il **sito catalogo** `docs/gsap/index.html` li mostra tutti con nome, anteprima e demo dal vivo (`scripts/gsap-catalog.mjs` lo aggiorna).
  Sono riferimenti: si scelgono in base al concept e si riscrivono nel `main.js` del sito, mai linkati.
- `sites/<slug>/_shared/`: copia generata di `shared/`, non modificarla a mano.
- `.claude/agents/regista-video.md`: subagente che genera e verifica i video (MAGI-2, piano sequenza).
- `scripts/check-video.sh`: rileva tagli e dissolvenze in un video e crea il contact sheet da controllare.
- `sites/portfolio/`: homepage che raccoglie i siti (legge `sites.json`).
- `docs/RIFERIMENTI-ORYZO.md`: analisi degli effetti di oryzo.ai (Lusion) con la meccanica di ognuno e i 12 da rifare per la libreria.
- `docs/RIFERIMENTI-KILN75.md`: come è fatta la tastiera che si smonta allo scroll (sequenza di fotogrammi, configuratore, suoni Web Audio) e come rifarla.
- `docs/RIFERIMENTI-PREMOTIO.md`: analisi di premotio.com (una scena WebGL con le stesse carte che cambiano disposizione a ogni sezione, distorsioni Flare/Prism/Bend, cornice che cambia formato) e i 12 effetti da rifare.
- `docs/CONCEPTS.md`: concept della prima collezione (11 brand di burger/panini). Per i nuovi progetti il concept sta nel loro README.
- `docs/COLLECTION-VOL2.md`: **Immersive Collection Vol. 02** (FOLD, CHROMA, PLAYFORM, MODULAR, KINETIC): prompt testuale, deroghe
  alle regole generali (niente video né foto, brand di fantasia), motore condiviso.
- `shared/engine/immersive/`: motore della collezione Vol. 02 (timeline 0..1, rig camera, luci, materiali e shader procedurali,
  picking, DEMO PLAY, qualità adattiva). Usato solo dai siti Vol. 02; verifiche con `scripts/shots-p.mjs` e `scripts/check-immersive.mjs`.

## Strumenti di design installati nella repo

Installati a livello di progetto, quindi disponibili a ogni sessione che apre la cartella.

| Strumento | Dove | Quando usarlo |
|---|---|---|
| **impeccable** (skill + 5 agenti + hook) | `.claude/skills/impeccable`, `.claude/agents/impeccable-*.md`, hook in `.claude/settings.json` | Direzione visiva, critica, audit e rifinitura dell'interfaccia. L'hook controlla ogni Edit/Write su file UI (contrasto, testo minuscolo, font abusati…) e fa un passaggio completo a fine turno: triage di ogni segnalazione come indica l'hook. |
| **taste-skill** (`design-taste-frontend`) | `.claude/skills/design-taste-frontend` | Qualità di copy, tipografia, layout, sezioni e micro-interazioni; gate di finitura nel browser. |
| **img2threejs** | `.claude/skills/img2threejs` | Ricostruire in Three.js procedurale (solo codice) il prodotto eroe partendo da una foto di riferimento. |
| **playwright-cli** (skill) | `.claude/skills/playwright-cli` | Guidare il browser per verifiche manuali: navigazione, screenshot, snapshot, console. Si affianca a `scripts/test-sites.mjs`. |
| **awesome-design-md** | `docs/design-md/<brand>/DESIGN.md` | 84 sistemi di design di brand noti (colori, tipografia, componenti): riferimenti di qualità e di metodo, **non** da copiare per il brand del cliente. |

Precedenza: queste skill **non** prevalgono sulle regole della repo. In particolare taste-skill dice di usare scene 3D
e shader "solo su siti tech/gaming": qui vale `docs/PROMPT-BASE.md`, quindi 3D, video scroll-driven e motion restano
obbligatori in ogni settore. Delle skill si prende la qualità (tipografia, ritmo, contrasto, copy), non i divieti.

In un container nuovo: il motore di impeccable si scarica da solo da GitHub al primo uso (`~/.impeccable/bin`);
la CLI di playwright-cli va reinstallata con `npm install -g @playwright/cli@latest` (oppure `npx playwright cli`).

## Regole fisse

- Video: Higgsfield, modello di default **MAGI-2** (`magi_2`). Nessun testo, scritta o logo dentro i video generati.
- Video sempre in **piano sequenza**: un'unica ripresa continua, niente tagli né dissolvenze tra una scena e l'altra.
  Li genera il subagente `regista-video` (`.claude/agents/regista-video.md`); ogni clip passa `scripts/check-video.sh`.
- Ogni sito si verifica su **desktop e mobile**, con attenzione alla fluidità dello scroll (scrub video e 3D).
- Effetti: prima di inventarne uno, cerca nel catalogo `docs/gsap/README.md` (o nel sito `docs/gsap/index.html`); per gli effetti solo mouse/hover/wheel
  prevedi la variante touch.
- La call to action non è obbligatoria: la decide il concept nel README del progetto. Se c'è, segue `docs/BRIEF.md` §12.2.
- Nessun dato del brand inventato (prodotti, prezzi, premi, indirizzi, slogan): solo informazioni verificabili o fornite.
- HTML/CSS/JS statici, nessun build step: ogni `sites/<slug>/` è pubblicabile da sola su Netlify.
- Non modificare cartelle di altri siti né `_shared/` a mano.
- Testi e commenti in italiano.
