# Immersive Collection Vol. 02 — prompt del committente e regole della collezione

Cinque micrositi 3D in tempo reale: **FOLD** (`sites/fold`), **CHROMA** (`sites/chroma`), **PLAYFORM** (`sites/playform`),
**MODULAR** (`sites/modular`), **KINETIC** (`sites/kinetic`). Ordine di produzione: FOLD → CHROMA → PLAYFORM → MODULAR → KINETIC.

## Come questo prompt si concilia con le regole della repo

Precedenza (CLAUDE.md): README del progetto > PROMPT-BASE > BRIEF. Questo prompt è il prompt di progetto dei cinque siti, quindi vince dove
contraddice le regole generali. In particolare:

| Regola generale | Decisione per Vol. 02 | Motivo |
|---|---|---|
| Video Higgsfield MAGI-2 obbligatorio (PROMPT-BASE, BRIEF §4-5) | **Nessun video, nessuna foto, nessuna immagine AI, nessun Higgsfield** | §1 del prompt: "Non utilizzare: Video. Fotografie. Immagini generate dall'IA. Higgsfield." |
| Logo e foto ufficiali del brand (BRIEF §2) | Logo **originale** disegnato in SVG/canvas per ogni brand | I cinque brand sono di fantasia: non esistono asset ufficiali |
| Link al sito ufficiale e CTA (BRIEF §2, §12.2) | Nessun link esterno; il finale offre "Rivedi in 30 secondi" | Brand di fantasia senza sito; la CTA la decide il concept (PROMPT-BASE) |
| React Three Fiber (§1 del prompt) | **Three.js vanilla** con moduli ES, nessun build step | §10: "adattati alle convenzioni esistenti", "non aggiungere dipendenze inutili"; la repo è statica senza bundler |
| Route `/chroma`, `/fold`, … (§10) | Cartelle `sites/<slug>/`, pubblicabili da sole su Netlify | Convenzione della repo: ogni sito è una cartella autonoma |
| Nessun dato inventato | Nessun prezzo, indirizzo, premio, cliente o numero commerciale. I testi sono quelli del prompt più frasi evocative che non affermano fatti | CLAUDE.md, BRIEF §2 |

## Motore condiviso (non il design)

`shared/engine/immersive/` (nuovo, solo aggiunte: i siti precedenti non lo caricano e non cambiano):

| Modulo | Ruolo |
|---|---|
| `scroll.js` | Scroll controller: timeline normalizzata 0 → 1 su scroll nativo (Lenis), battute `[data-beat][data-len]`, testi `[data-copy]` con `--v` e `--ph`, titoli cinetici `[data-kinetic]`, HUD |
| `demo.js` | DEMO PLAY: percorre la timeline in 30 s muovendo lo scroll reale; si ferma con rotella, touch, tastiera |
| `camera.js` | Camera rig: chiavi con spline di Hermite su p, hold, variante mobile per chiave (`m`), fov adattato al verticale, view offset |
| `lighting.js` | Ambiente HDR procedurale via PMREM (softbox), temperatura colore, ombre morbide, ombre di contatto |
| `materials.js` | Material library: texture procedurali periodiche (carta, kraft, cemento, rovere, travertino, pietra, acciaio, gomma, mandorlato, zigrinatura, pelle, tessuto) |
| `shaders.js` | Shader library: rumore GLSL, iniezione nei materiali standard (`patchMaterial`), cielo a gradiente |
| `geometry.js` | Geometry system: box raccordati, lastre smussate, archi, pareti con varco, tubi, cerniere, cache e fusione |
| `interaction.js` | Interaction controller: picking 3D mouse/touch (tap), hover, trascinamento orizzontale |
| `typography.js` | Typography system: testo su piani 3D (occludibile), attesa dei font |
| `perf.js` | Performance: livello di qualità, DPR adattivo, zone visibili per intervallo di timeline, caricamento progressivo |
| `app.js` | Collante: stage, loader con progresso reale, fallback senza WebGL, reduced-motion, `window.__exp` per i test |

Strumenti di verifica: `scripts/shots-p.mjs` (screenshot a progresso preciso) e `scripts/check-immersive.mjs`
(DEMO PLAY, reversibilità, reduced-motion, fallback senza WebGL, azioni del sito in `scripts/actions/<slug>.mjs`).

## I cinque siti

| Sito | Cartella | Camera | Transizione | Meccanica interattiva |
|---|---|---|---|---|
| FOLD | `sites/fold` | teleobiettivo, da zenitale a prospettiva, carrelli laterali | piega su cerniere, retino di stampa | configuratore di stampa, slider della piega, apertura delle confezioni |
| CHROMA | `sites/chroma` | passeggiata in galleria a fov ampio | fronte di pittura in shader che segue la geometria | campioni 3D che ridipingono la sala, palette/finitura/luce |
| PLAYFORM | `sites/playform` | prima persona su un'unica curva, poi viste dall'alto | attraversamenti (portale, tunnel, stanze) | moduli da disporre e colorare, giochi che reagiscono |
| MODULAR | `sites/modular` | fotografia d'architettura con decentramento ottico | lama netta con filo d'acciaio | ante/cassetti al tocco, finiture, piano, pianta, giorno/sera |
| KINETIC | `sites/kinetic` | hero shot bassi, carrelli con pause, tunnel ad alta velocità | dal buio alla luce, nero → arancio | colorway dell'attrezzo, evidenziazione dei componenti, spinte su cavo e pedali |

Ogni sito ha il suo README con storyboard, checklist e limiti dichiarati. Verifiche eseguite su ciascuno:
`scripts/test-sites.mjs --only=<slug>` (PASS), `scripts/check-immersive.mjs --site=<slug> --actions=scripts/actions/<slug>.mjs`
(tutti i controlli superati), screenshot desktop 1440×900 e mobile 390×844 di ogni battuta con `scripts/shots-p.mjs`.
I cinque siti sono in `sites.json` con `"collection": "vol-02"` e sono pubblicati su Netlify (`<slug>-3d-concept.netlify.app`, 01/12/2026).
Il portfolio (`website3d-food-concepts.netlify.app`) li mostra nella sezione "Immersive Collection Vol. 02", separata dai progetti food.

---

## Prompt originale (testuale, non modificare)

IMMERSIVE COLLECTION VOL. 02

Five brands. Five worlds. Five different ways to experience the web.

MASTER PROMPT

Agisci come uno studio creativo internazionale specializzato in Creative Development, Interactive Design, Three.js, WebGL, React Three Fiber, GSAP, ScrollTrigger, Technical Art e Digital Art Direction.

Devi progettare e sviluppare cinque nuovi micrositi tridimensionali indipendenti, appartenenti a cinque differenti categorie commerciali.

Questi micrositi costituiscono la seconda collezione di un portfolio dedicato alle esperienze web immersive.

L'obiettivo è raggiungere una qualità visiva e interattiva paragonabile ai migliori progetti pubblicati su Awwwards, FWA e CSS Design Awards.

Non replicare le esperienze già realizzate.

Non utilizzare il classico schema del prodotto sospeso al centro dello schermo che ruota mentre cambiano sfondo e testi.

Ogni sito deve avere una propria meccanica narrativa, una propria identità visiva e un proprio linguaggio tridimensionale.

---

1. REQUISITI GENERALI

Realizza cinque esperienze con una durata dimostrativa indicativa di 30 secondi ciascuna, mai inferiore a 20 secondi alla velocità di scroll di riferimento.

Ogni esperienza deve prevedere almeno 8–10 momenti visivi significativi.

Almeno l'85% della navigazione deve essere tridimensionale e immersiva.

Utilizza:

- Three.js.
- React Three Fiber.
- GSAP.
- ScrollTrigger.
- WebGL.
- GLSL shaders.
- Geometrie procedurali.
- Modelli GLB/GLTF, quando necessari e disponibili con licenza adeguata.
- Materiali PBR.
- Illuminazione dinamica.
- Ombre e riflessi.
- Tipografia cinetica.
- Sistemi particellari controllati.
- Interazioni mouse e touch.

Non utilizzare:

- Video.
- Fotografie.
- Immagini generate dall'intelligenza artificiale.
- Higgsfield.
- Midjourney.
- Sequenze di frame.
- Rendering prerenderizzati.
- Esplosioni.
- Distruzioni artificiali.
- Morphing geometricamente incoerente.
- Animazioni decorative prive di significato.

Tutto deve essere renderizzato in tempo reale nel browser.

I modelli tridimensionali devono essere curati anche quando completamente fermi.

Non sacrificare la qualità estetica per aumentare il numero degli effetti.

---

2. CHROMA

Categoria: vernici, colori e finiture per interni

Concept: COLOR CHANGES EVERYTHING.

Direzione artistica

Architettura surrealista, installazioni artistiche contemporanee, color blocking, minimalismo geometrico e design editoriale.

Riferimenti concettuali: installazioni immersive, architettura mediterranea contemporanea, musei di design e scenografie monocromatiche.

Palette:

- Terracotta.
- Blu cobalto.
- Giallo senape.
- Verde salvia.
- Rosa corallo.
- Bianco caldo.

Meccanica principale

L'utente attraversa un universo architettonico tridimensionale nel quale il colore modifica progressivamente la percezione dello spazio.

Non presentare semplicemente barattoli di vernice.

Mostra ciò che il colore può fare.

Sequenza immersiva

0–3 secondi — THE WHITE WORLD

L'esperienza si apre in un ambiente architettonico completamente bianco.

Grandi archi, scale, colonne, superfici curve e aperture geometriche.

Una luce naturale attraversa lo spazio.

La camera avanza lentamente.

Headline:

EVERYTHING STARTS WITH COLOR.

3–6 secondi — THE FIRST TOUCH

Una superficie comincia a colorarsi di terracotta.

Il colore si propaga lungo pareti, pavimenti e volumi architettonici attraverso una maschera shader tridimensionale.

La propagazione segue la geometria dello spazio.

Non utilizzare una semplice dissolvenza.

6–9 secondi — BLUE DIMENSION

La camera attraversa un grande arco.

L'ambiente successivo è interamente blu cobalto.

Superfici lucide e opache reagiscono diversamente alla luce.

La tipografia diventa parte dell'architettura.

Testo:

COLOR IS SPACE.

9–12 secondi — MATERIAL LAB

La camera raggiunge una parete composta da grandi pannelli tridimensionali.

I pannelli ruotano ordinatamente mostrando differenti finiture:

- Opaca.
- Satinata.
- Lucida.
- Materica.
- Effetto cemento.

Mostra le differenze attraverso illuminazione radente e macro dettagli.

12–15 secondi — THE WARM ROOM

La camera attraversa uno dei pannelli e raggiunge un soggiorno minimalista.

Pareti, arredi e superfici si coordinano progressivamente in una palette calda.

La luce cambia temperatura.

15–18 secondi — COLOR IN MOTION

Una successione di grandi portali tridimensionali modifica il colore dell'ambiente durante il passaggio della camera.

Ogni portale rappresenta una palette differente.

La transizione deve coinvolgere l'intera scena.

18–21 secondi — THE PALETTE

Campioni di colore tridimensionali emergono ordinatamente dal pavimento.

L'utente può selezionarli con il mouse.

La selezione modifica realmente i materiali dell'ambiente.

21–24 secondi — ARCHITECTURAL PLAY

Pareti e pannelli scorrevoli modificano la composizione architettonica.

Lo stesso spazio assume configurazioni differenti senza interrompere il movimento della camera.

24–27 secondi — YOUR COLOR

La camera raggiunge uno spazio aperto.

L'utente può scegliere una delle palette disponibili e vedere l'intero ambiente trasformarsi.

27–30 secondi — FINAL WORLD

La camera arretra e rivela un'installazione architettonica monumentale composta da tutti gli universi cromatici.

Headline finale:

CHROMA. COLOR WITHOUT LIMITS.

Interazioni specifiche

- Selezione interattiva delle palette.
- Cambio delle finiture.
- Propagazione del colore attraverso shader.
- Parallasse architettonico.
- Controllo dell'illuminazione.
- Transizioni spaziali continue.

Effetto WOW

L'utente deve avere la sensazione di dipingere e trasformare un mondo tridimensionale attraverso lo scroll.

---

3. FOLD

Categoria: packaging, cartotecnica e imballaggi

Concept: FROM FLAT TO EXTRAORDINARY.

Direzione artistica

Origami contemporaneo, design editoriale svizzero, geometrie precise, carta premium e composizioni tipografiche sperimentali.

Palette:

- Bianco carta.
- Nero inchiostro.
- Arancione fluorescente.
- Blu elettrico.
- Kraft naturale.

Meccanica principale

La piegatura.

Ogni elemento tridimensionale nasce da superfici bidimensionali che si piegano attraverso movimenti geometricamente coerenti.

Non utilizzare morphing arbitrario.

Costruisci pannelli collegati attraverso cerniere virtuali e punti di rotazione corretti.

Sequenza immersiva

0–3 secondi — THE SHEET

Un grande foglio di cartone occupa uno spazio tridimensionale minimale.

Linee tecniche, tratteggi e punti di piegatura appaiono sulla superficie.

La camera osserva il foglio dall'alto.

Headline:

IT ALL STARTS WITH A SHEET.

3–6 secondi — THE FIRST FOLD

Le superfici iniziano a piegarsi ordinatamente.

I pannelli ruotano attorno alle rispettive cerniere.

La camera passa gradualmente dalla vista superiore a una prospettiva tridimensionale.

Nasce una prima scatola.

6–9 secondi — THE BOX

La scatola si completa.

La grafica del packaging appare sulle superfici attraverso texture procedurali.

Il cartone deve avere spessore, bordi e materiali credibili.

9–12 secondi — THE UNBOXING

La scatola si apre.

All'interno compare un prodotto geometrico premium, creato appositamente per la demo.

La camera entra nell'imballaggio e mostra la struttura interna.

Testo:

DESIGNED TO REVEAL.

12–15 secondi — BEYOND THE BOX

La camera attraversa una serie di packaging differenti:

- Scatola magnetica.
- Packaging esagonale.
- Confezione a cassetto.
- Scatola cilindrica.

Ogni struttura si apre mostrando il proprio meccanismo.

15–18 secondi — PAPER ARCHITECTURE

Le scatole diventano elementi modulari di una grande installazione architettonica.

La camera attraversa corridoi costruiti con cartone e superfici piegate.

18–21 secondi — MATERIAL EXPERIENCE

Mostra macro dettagli di differenti materiali:

- Carta naturale.
- Cartone kraft.
- Superficie goffrata.
- Carta metallizzata.
- Finitura soft-touch simulata.

Utilizza shader procedurali e illuminazione radente.

21–24 secondi — CUSTOM DESIGN

Una confezione ruota lentamente.

L'utente può modificare colori, pattern e grafica attraverso controlli minimali.

La struttura tridimensionale rimane invariata.

24–27 secondi — THE COLLECTION

Una successione di packaging si apre e si chiude con movimenti sincronizzati.

Crea una coreografia geometrica elegante, precisa e reversibile.

27–30 secondi — FINAL COMPOSITION

Tutte le confezioni formano una grande composizione scultorea.

La camera arretra.

Headline:

FOLD. THINK OUTSIDE THE BOX.

Interazioni specifiche

- Apertura e chiusura dei packaging.
- Controllo delle piegature.
- Configurazione cromatica.
- Cambio dei pattern.
- Rotazione dei modelli.
- Esplorazione delle strutture interne.

Effetto WOW

Trasformare un semplice foglio di carta in un intero universo tridimensionale attraverso piegature realistiche e coreografie geometriche.

---

4. KINETIC

Categoria: attrezzature fitness e palestra

Concept: ENGINEERED FOR MOVEMENT.

Direzione artistica

Industrial design, sport premium, brutalismo contemporaneo e tecnologia applicata al movimento.

Palette:

- Nero grafite.
- Arancione segnaletico.
- Acciaio.
- Bianco.
- Verde acido.

Meccanica principale

Il movimento funzionale.

Ogni attrezzatura deve mostrare il proprio funzionamento attraverso animazioni meccaniche coerenti.

L'esperienza si svolge in una palestra futuristica tridimensionale.

Non utilizzare personaggi umani, avatar o animazioni anatomiche complesse.

Concentrati sui prodotti.

Sequenza immersiva

0–3 secondi — THE ARENA

Una palestra monumentale emerge dal buio.

Linee luminose attraversano il pavimento.

La camera avanza verso una grande struttura fitness.

Headline:

BUILT TO MOVE.

3–6 secondi — STRENGTH

Un bilanciere tridimensionale viene mostrato in primo piano.

I dischi scorrono ordinatamente lungo il suo asse e raggiungono la posizione corretta.

La camera segue il movimento.

Mostra acciaio, gomma e dettagli industriali.

6–9 secondi — PRECISION

La camera raggiunge una macchina a cavi.

Pulegge, cavi e pesi si muovono in maniera coordinata.

Il movimento dei pesi deve corrispondere al movimento del sistema di trazione.

Testo:

PRECISION UNDER PRESSURE.

9–12 secondi — ENDURANCE

La camera passa accanto a una cyclette premium.

Pedali, ruota e componenti meccanici entrano in movimento.

Linee tridimensionali evidenziano le traiettorie senza alterare la struttura del prodotto.

12–15 secondi — PERFORMANCE

L'utente attraversa un tunnel geometrico.

La velocità del movimento della camera aumenta moderatamente.

La tipografia reagisce alla prospettiva.

L'ambiente cambia dal nero all'arancione intenso.

15–18 secondi — FUNCTIONAL TRAINING

La camera raggiunge una struttura modulare per allenamento funzionale.

Barre, supporti e accessori cambiano configurazione attraverso movimenti meccanici ordinati.

18–21 secondi — MATERIAL ENGINEERING

Macro dettagli di:

- Metallo verniciato.
- Acciaio satinato.
- Gomma.
- Superfici antiscivolo.
- Imbottiture.

L'illuminazione deve valorizzare ogni materiale.

21–24 secondi — CUSTOM PERFORMANCE

L'utente può modificare la configurazione cromatica di un'attrezzatura.

I componenti cambiano finitura in tempo reale.

24–27 secondi — THE TRAINING SPACE

La camera si solleva.

Si rivela l'intera palestra, con differenti zone di allenamento e attrezzature in movimento.

27–30 secondi — FINAL STATEMENT

Le luci della palestra si accendono progressivamente.

La camera raggiunge una composizione monumentale.

Headline:

KINETIC. MOVEMENT IS EVERYTHING.

Interazioni specifiche

- Movimento delle pulegge.
- Rotazione dei pedali.
- Configurazione dei pesi.
- Modifica dei materiali.
- Evidenziazione dei componenti.
- Esplorazione dello spazio.

Effetto WOW

La sensazione di entrare in una palestra futuristica in cui ogni prodotto mostra concretamente il proprio funzionamento.

---

5. PLAYFORM

Categoria: playground, parchi giochi e strutture ludiche

Concept: THE WORLD IS YOUR PLAYGROUND.

Direzione artistica

Design ludico contemporaneo, architettura surrealista, geometrie morbide, colori saturi e mondi tridimensionali ispirati ai videogiochi.

Palette:

- Giallo sole.
- Blu cielo.
- Rosa corallo.
- Verde menta.
- Viola.
- Arancione.

Meccanica principale

Viaggio immersivo in prima persona.

Lo scroll controlla il movimento della camera attraverso un percorso tridimensionale continuo.

Non creare una semplice esposizione di prodotti.

Crea un mondo percorribile.

Sequenza immersiva

0–3 secondi — ENTER THE WORLD

La camera si trova davanti a un grande portale colorato.

Dietro il portale si intravede un universo tridimensionale.

La tipografia è integrata nella struttura.

Headline:

PLAY HAS NO LIMITS.

3–6 secondi — THE SLIDE

La camera attraversa il portale e raggiunge uno scivolo curvo.

Lo scroll controlla la discesa lungo lo scivolo.

Il movimento deve essere fluido, divertente e privo di rotazioni disorientanti.

6–9 secondi — THE TUNNEL

La camera entra in un tunnel composto da anelli colorati.

Gli anelli cambiano orientamento e colore durante il passaggio.

L'illuminazione crea una forte sensazione di profondità.

9–12 secondi — THE BRIDGE

La camera emerge in uno spazio aperto e attraversa un ponte sospeso.

Sotto il ponte sono visibili strutture modulari e superfici colorate.

12–15 secondi — THE PLAYGROUND

Si raggiunge una grande area composta da torri, rampe, tunnel e scivoli.

Alcuni elementi si muovono attraverso animazioni leggere e controllate.

Testo:

IMAGINATION BUILDS WORLDS.

15–18 secondi — THE MODULES

La camera osserva dall'alto una struttura modulare.

I componenti scorrono lungo percorsi definiti e si dispongono in una nuova configurazione.

Non utilizzare esplosioni o assemblaggi casuali.

18–21 secondi — COLOR PLAY

L'utente attraversa una sequenza di ambienti monocromatici.

Ogni ambiente cambia forma, palette e tipografia.

21–24 secondi — BUILD YOUR WORLD

L'utente può modificare la disposizione e i colori di alcuni moduli attraverso controlli minimali.

Le modifiche avvengono direttamente nella scena tridimensionale.

24–27 secondi — THE BIG REVEAL

La camera si solleva progressivamente.

Tutto il percorso precedentemente attraversato diventa visibile dall'alto.

Il playground forma una grande installazione architettonica.

27–30 secondi — FINAL WORLD

La camera compie un movimento orbitale finale.

Il brand emerge attraverso una composizione tipografica monumentale.

Headline:

PLAYFORM. BUILT FOR IMAGINATION.

Interazioni specifiche

- Navigazione lungo un percorso tridimensionale.
- Parallasse.
- Configurazione dei moduli.
- Cambio dei colori.
- Elementi che reagiscono al passaggio della camera.
- Interazioni mouse e touch.

Effetto WOW

L'utente deve percepire il sito come un piccolo mondo tridimensionale esplorabile, non come una pagina web tradizionale.

---

6. MODULAR

Categoria: cucine componibili e interior design

Concept: SPACE THAT ADAPTS TO YOU.

Direzione artistica

Design italiano contemporaneo, minimalismo architettonico, materiali naturali, lusso discreto e composizioni editoriali.

Palette:

- Rovere naturale.
- Travertino.
- Grigio antracite.
- Verde oliva.
- Bianco avorio.
- Acciaio satinato.

Meccanica principale

La trasformazione funzionale dello spazio.

La stessa cucina cambia configurazione, materiali, disposizione e illuminazione durante lo scroll.

I componenti devono muoversi attraverso trasformazioni architettonicamente coerenti.

Sequenza immersiva

0–3 secondi — THE EMPTY SPACE

Un ambiente architettonico vuoto.

Grandi finestre, pavimento in pietra e luce naturale.

La camera avanza.

Headline:

EVERY SPACE HAS POTENTIAL.

3–6 secondi — THE FOUNDATION

Moduli di cucina entrano ordinatamente nello spazio.

Basi, colonne e superfici si posizionano attraverso movimenti lineari.

Il piano di lavoro raggiunge la posizione corretta.

Nasce una cucina completa.

6–9 secondi — THE ISLAND

Un'isola centrale entra nella composizione.

La camera ruota intorno all'isola.

Mostra proporzioni, materiali, bordi e dettagli costruttivi.

9–12 secondi — THE DETAILS

Cassetti e ante si aprono con movimenti realistici.

La camera si avvicina ai sistemi di apertura.

Mostra gli interni organizzati, i ripiani e i dettagli metallici.

12–15 secondi — MATERIAL CHANGE

La cucina cambia progressivamente finitura.

Dal rovere naturale passa al nero opaco.

Successivamente al verde oliva.

Il piano di lavoro cambia dal travertino alla pietra scura.

I materiali devono trasformare la percezione dell'intero ambiente.

15–18 secondi — THE NEW LAYOUT

I moduli si spostano attraverso traiettorie ordinate.

La cucina lineare si trasforma in una cucina a L.

Successivamente emerge una configurazione con isola.

Le configurazioni devono essere plausibili e utilizzabili.

18–21 secondi — HIDDEN DESIGN

Alcuni elementi scorrono e rivelano:

- Dispensa.
- Vani contenitivi.
- Piano di lavoro nascosto.
- Elettrodomestici integrati.

Mostra la funzionalità attraverso il movimento.

21–24 secondi — DAY TO NIGHT

La luce naturale diminuisce.

Si accendono le luci integrate nella cucina.

Le superfici assumono una nuova profondità.

L'ambiente passa dal giorno alla sera.

24–27 secondi — MAKE IT YOURS

L'utente può selezionare differenti combinazioni di:

- Materiali.
- Colori.
- Piani di lavoro.
- Configurazioni.

La scena si aggiorna in tempo reale.

27–30 secondi — THE PERFECT SPACE

La camera arretra lentamente.

La cucina completa appare in una composizione architettonica premium.

Headline:

MODULAR. DESIGNED AROUND LIFE.

Interazioni specifiche

- Apertura di ante e cassetti.
- Cambio delle finiture.
- Configurazione dei moduli.
- Modifica del layout.
- Illuminazione giorno/notte.
- Selezione dei materiali.

Effetto WOW

Mostrare come uno spazio completamente vuoto possa trasformarsi in differenti cucine di design attraverso una singola esperienza di scroll.

---

7. CINQUE LINGUAGGI VISIVI INDIPENDENTI

Non utilizzare lo stesso template grafico.

CHROMA deve sembrare un'installazione artistica contemporanea.

FOLD deve sembrare un esperimento di design geometrico ed editoriale.

KINETIC deve sembrare una campagna sportiva industriale.

PLAYFORM deve sembrare un mondo tridimensionale ludico ed esplorabile.

MODULAR deve sembrare un'esperienza di architettura e interior design italiana.

Ogni sito deve avere:

- Logo originale.
- Tipografia dedicata.
- Palette indipendente.
- Interfaccia specifica.
- Differente comportamento della camera.
- Differente ritmo narrativo.
- Differente sistema di transizioni.
- Differente meccanica interattiva.

Condividi il motore tecnologico, non il design.

---

8. TIPOGRAFIA IMMERSIVA

La tipografia non deve essere semplicemente sovrapposta al canvas.

Integra i testi nella composizione tridimensionale.

Utilizza:

- Testi monumentali.
- Maschere prospettiche.
- Occlusioni.
- Kinetic typography.
- Reveal geometrici.
- Sovrapposizioni tra testo e oggetti.
- Testi che accompagnano il movimento della camera.
- Cambi cromatici sincronizzati con gli ambienti.

Mantieni i testi leggibili e accessibili.

Utilizza HTML per i contenuti semantici e, quando necessario, elementi tipografici tridimensionali per gli effetti visivi.

Evita paragrafi lunghi.

Ogni frase deve avere un forte impatto comunicativo.

---

9. SISTEMA DI SCROLL

Utilizza una timeline normalizzata da 0 a 1.

Ogni esperienza deve essere controllabile attraverso lo scroll nativo.

Prevedi:

- Canvas persistente.
- Sezioni pinned quando necessarie.
- ScrollTrigger.
- Interpolazioni fluide.
- Timeline reversibili.
- Camera path personalizzati.
- Stati deterministici.
- Transizioni continue.

Non imporre all'utente una velocità di navigazione.

La durata di 30 secondi rappresenta il ritmo dimostrativo di riferimento.

Configura una distanza di scroll indicativa tra 600vh e 900vh, da calibrare per ogni esperienza attraverso test reali.

Quando l'utente interrompe lo scroll, le trasformazioni principali devono fermarsi.

Le microanimazioni ambientali possono continuare.

Prevedi anche una modalità DEMO PLAY facoltativa che percorra automaticamente l'intera esperienza in 30 secondi.

Questa modalità deve utilizzare lo stesso motore tridimensionale e la stessa timeline.

Non deve registrare, generare o riprodurre video.

---

10. ARCHITETTURA TECNICA

Prima di sviluppare, analizza il repository esistente.

Identifica le tecnologie, le convenzioni e i componenti condivisi già disponibili.

Non modificare o sovrascrivere le esperienze precedentemente realizzate.

Non alterare le loro route, i loro asset o le loro configurazioni.

Crea cinque nuove route indipendenti:

- /chroma
- /fold
- /kinetic
- /playform
- /modular

Se il progetto utilizza una struttura differente, adattati alle convenzioni esistenti.

Riutilizza i componenti tecnici soltanto quando non compromette l'identità delle nuove esperienze.

Prevedi moduli dedicati per:

- Scroll controller.
- Camera rig.
- Lighting system.
- Material library.
- Shader library.
- Interaction controller.
- Geometry system.
- Typography system.
- Performance management.
- Demo playback.

Non aggiungere dipendenze inutili.

---

11. QUALITÀ DEL RENDERING

Il rendering tridimensionale deve essere curato come una produzione pubblicitaria professionale.

Presta particolare attenzione a:

- Proporzioni.
- Spessore delle geometrie.
- Raccordi e smussature.
- Ombre di contatto.
- Riflessi.
- Materiali.
- Illuminazione.
- Profondità.
- Composizione.
- Coerenza spaziale.
- Leggibilità del prodotto.

Non utilizzare primitive elementari senza lavorazione.

Non creare ambienti che sembrino demo tecniche di Three.js.

Utilizza geometrie procedurali quando consentono di ottenere risultati di qualità.

Quando necessario, utilizza modelli tridimensionali originali o legalmente disponibili.

Non inventare disponibilità di asset che non possiedi.

---

12. PERFORMANCE E RESPONSIVE

Obiettivi:

- 60 FPS su desktop adeguati.
- 30 FPS stabili sui dispositivi mobili supportati.
- Caricamento progressivo.
- Rendering adattivo.
- Gestione efficiente delle risorse GPU.

Utilizza:

- InstancedMesh.
- Geometry reuse.
- Material reuse.
- Adaptive DPR.
- Frustum culling.
- Lazy loading.
- Livelli di dettaglio.
- Shader ottimizzati.
- Cleanup delle risorse.

Progetta una regia mobile specifica.

Non limitarti a ridimensionare il desktop.

Prevedi supporto per prefers-reduced-motion e una modalità alternativa accessibile quando WebGL non è disponibile.

---

13. PROCESSO PRODUTTIVO

Sviluppa i cinque micrositi uno alla volta.

Ordine consigliato:

1. FOLD.
2. CHROMA.
3. PLAYFORM.
4. MODULAR.
5. KINETIC.

Per ogni sito:

FASE A — Direzione artistica.

Definisci palette, tipografia, geometrie, materiali e composizioni.

FASE B — Qualità statica.

Costruisci la scena tridimensionale e verifica che sia visivamente straordinaria anche senza animazioni.

FASE C — Regia.

Implementa la timeline, i movimenti della camera e le trasformazioni principali.

FASE D — Interazioni.

Collega mouse, touch, scroll e controlli specifici.

FASE E — Validazione.

Avvia il progetto, verifica gli errori, controlla il rendering e testa le interazioni.

FASE F — Ottimizzazione.

Correggi problemi visivi, prestazionali e responsive.

Completa e verifica ogni esperienza prima di passare alla successiva.

Non fermarti alla generazione del codice.

Se disponi degli strumenti necessari, esegui il progetto nel browser, acquisisci screenshot dei momenti principali e valuta criticamente il risultato.

Correggi autonomamente le scene visivamente deboli.

---

14. CRITERI DI ACCETTAZIONE

Ogni microsito deve rispettare tutti i seguenti requisiti:

- Almeno 20 secondi di esperienza dimostrativa, con target di 30 secondi.
- Almeno 8–10 momenti visivi significativi.
- Almeno l'85% dell'esperienza immersiva.
- Rendering 3D in tempo reale.
- Nessun video.
- Nessuna fotografia.
- Nessuna esplosione.
- Nessuna deformazione incoerente.
- Scroll reversibile.
- Interazioni realmente funzionanti.
- Modelli credibili.
- Materiali curati.
- Transizioni fluide.
- Identità visiva indipendente.
- Meccanica narrativa originale.
- Versione mobile utilizzabile.
- Nessuna regressione nei micrositi precedenti.

Non dichiarare completata un'esperienza che non hai verificato.

Se una funzionalità non può essere implementata correttamente, semplificala mantenendo la qualità estetica e documenta la limitazione.

OBIETTIVO FINALE

Queste cinque esperienze devono dimostrare che il web tridimensionale non è semplicemente un prodotto che ruota sullo schermo.

Può essere uno spazio da attraversare.

Un materiale da trasformare.

Un oggetto da costruire.

Un meccanismo da comprendere.

Un ambiente da configurare.

Realizza cinque esperienze memorabili, commercialmente credibili e tecnicamente funzionanti.

Non creare cinque semplici siti web.

Crea cinque mondi interattivi.
