# website3d — fabbrica di siti cinematici 3D

Questa repo serve a **generare siti web cinematici 3D** (scroll storytelling, video scroll-driven, Three.js, GSAP)
per brand di **qualsiasi settore**: paninoteche, torrefazioni, produttori di materassi, hotel, studi professionali, …
Il settore e il brand non sono noti finché il committente non passa il progetto: non dare per scontato il food.

## Leggere prima di tutto

1. `docs/PROMPT-BASE.md`: il prompt master che vale per **ogni** sito e la sua traduzione in requisiti verificabili.
2. `sites/<slug>/README.md`: il prompt e i dati del singolo progetto (è la base di tutto per quel sito).
3. `docs/BRIEF.md`: regole operative (brand, stack, asset Higgsfield, test, deploy, autovalutazione).

Per l'ispirazione visiva consulta anche i siti elencati in `docs/ISPIRAZIONE.md` (tra cui https://vibeui.online e https://jitter.video).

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
- `docs/COLLECTION-VOL2.md`: **Immersive Collection Vol. 02** (FOLD, CHROMA, PLAYFORM, MODULAR, KINETIC): prompt testuale, deroghe
  alle regole generali (niente video né foto, brand di fantasia), motore condiviso.
- `shared/engine/immersive/`: motore della collezione Vol. 02 (timeline 0..1, rig camera, luci, materiali e shader procedurali,
  picking, DEMO PLAY, qualità adattiva). Usato solo dai siti Vol. 02; verifiche con `scripts/shots-p.mjs` e `scripts/check-immersive.mjs`.
- `docs/COLLECTION-VOL3.md`: **Flat Depth Collection Vol. 03** (VANO, PILA, TONDO, ECO, NUVOLA, MAZZO, FUCINA, ORBITA, LUME, PIEGA, BRINA, MINIMA):
  siti piatti con profondità simulata a partire da riferimenti del committente. Deroghe: niente video, 3D simulato (WebGL solo dove
  serve), brand di fantasia, immagini generate con Higgsfield quando servono.
- `docs/COLLECTION-VOL4.md`: **Collection Vol. 04 «Lo fai tu»** (FRANTUMA, PIROTECNICA SANTELMO, NOTTE EXPRESS, BIRILLANDO): siti in cui il visitatore compie
  il gesto (preme, tocca, sceglie, lancia). Brand di fantasia; contiene la regola su come usare i riferimenti di Scrolltide.
- `docs/COLLECTION-VOL7.md`: **Collection Vol. 07 «Un oggetto, un colore»** (SORDINA, CORSIA, TINTAUNITA): un oggetto 3D dello stesso colore del fondo pieno,
  titoli piccoli, un gesto. È la direzione di design preferita dal committente.
- `docs/COLLECTION-VOL8.md`: **Collection Vol. 08 «Dentro il prodotto»** (TIMPANO, pilota): prodotti di design in 3D che si aprono e mostrano gli interni.
- `docs/COLLECTION-VOL9.md`: **Collection Vol. 09 «Il rifacimento dei venti»** (da Meriggio a Teatro Corvino): venti siti rifatti da zero con foto e
  video Muse. È il livello di qualità di riferimento per i siti nuovi. `docs/VOL9-MEDIA.md`: come generare coppie di foto allineate e ricavarne
  fotogrammi. `docs/VOL9-SVILUPPO.md`: come si sviluppa e si verifica un sito di questa collezione.
- `shared/engine/film/`: motore della collezione Vol. 09, solo WebGL2 senza Three.js: `Quadro` (shader sopra foto allineate), `Sequenza` (video in
  fotogrammi comandati da scroll o trascinamento), gesti, scroll. Un `Quadro` resta nascosto finché le sue foto non sono
  arrivate: sotto deve esserci il colore della sezione.
- `scripts/provino.mjs` (schermate a vari punti, computer, tablet, telefono e movimento ridotto) e `scripts/griglia.py` (le unisce in un foglio).
- `scripts/server-funzioni.mjs <slug>`: serve in locale un sito con funzioni Netlify e archivio Blobs di prova (finora solo `quattropareti`, le partite a quattro).
- `scripts/salti.cjs`: con rete lenta salta a ogni voce del menu e segnala le schermate nere.
- `scripts/pacchetto.py`: prepara la cartella da pubblicare lasciando fuori i file non usati.
- `shared/engine/flat/`: motore della collezione Vol. 03 (puntatore con variante touch, piani `[data-depth]`, inclinazione,
  progresso di sezione, loader). Non importa Three.js; i siti senza canvas WebGL mettono `data-no-webgl` su `<body>`.

## Strumenti di design installati nella repo

Installati a livello di progetto, quindi disponibili a ogni sessione che apre la cartella.

| Strumento | Dove | Quando usarlo |
|---|---|---|
| **impeccable** (skill + 5 agenti + hook) | `.claude/skills/impeccable`, `.claude/agents/impeccable-*.md`, hook in `.claude/settings.json` | Direzione visiva, critica, audit e rifinitura dell'interfaccia. L'hook controlla ogni Edit/Write su file UI (contrasto, testo minuscolo, font abusati…) e fa un passaggio completo a fine turno: triage di ogni segnalazione come indica l'hook. |
| **taste-skill** (`design-taste-frontend`) | `.claude/skills/design-taste-frontend` | Qualità di copy, tipografia, layout, sezioni e micro-interazioni; gate di finitura nel browser. |
| **img2threejs** | `.claude/skills/img2threejs` | Ricostruire in Three.js procedurale (solo codice) il prodotto eroe partendo da una foto di riferimento. |
| **playwright-cli** (skill) | `.claude/skills/playwright-cli` | Guidare il browser per verifiche manuali: navigazione, screenshot, snapshot, console. Si affianca a `scripts/test-sites.mjs`. |
| **awesome-design-md** | `docs/design-md/<brand>/DESIGN.md` | 84 sistemi di design di brand noti (colori, tipografia, componenti): riferimenti di qualità e di metodo, **non** da copiare per il brand del cliente. |
| **hallmark** (skill, solo su richiesta) | `.claude/skills/hallmark` | Secondo parere anti «fatto con l'AI» e 50 temi come spunto. Parte **solo** quando il committente la nomina: `/hallmark audit <path>` (solo rapporto), `/hallmark redesign <path>`. Controllo statico: `node .claude/skills/hallmark/scripts/sloplint.mjs <cartella>`; gli esiti si valutano, non bloccano. |

Precedenza: queste skill **non** prevalgono sulle regole della repo. In particolare taste-skill dice di usare scene 3D
e shader "solo su siti tech/gaming": qui vale `docs/PROMPT-BASE.md`, quindi 3D, video scroll-driven e motion restano
obbligatori in ogni settore. Delle skill si prende la qualità (tipografia, ritmo, contrasto, copy), non i divieti.

In un container nuovo: il motore di impeccable si scarica da solo da GitHub al primo uso (`~/.impeccable/bin`);
la CLI di playwright-cli va reinstallata con `npm install -g @playwright/cli@latest` (oppure `npx playwright cli`).

## Regole fisse

- **Regola dei tre secondi** (`docs/BRIEF.md` §13): la prima schermata fa capire subito che attività è e cosa vende, con una frase
  concreta, il prodotto grande e gli elementi che fluttuano. Niente slogan enigmatici. Vale più di ogni effetto.
- Video: Higgsfield, modello di default **MAGI-2** (`magi_2`). Nessun testo, scritta o logo dentro i video generati.
- Musica ed effetti sonori: **solo da Envato Elements** tramite il suo MCP, royalty-free e con licenza intestata al
  progetto (`download_stock_item` con `project_name`). Mai generati con l'AI. Dettagli in `docs/BRIEF.md` §5bis.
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
