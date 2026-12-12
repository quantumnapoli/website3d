# Five Impossible Websites (Vol. 03) — prompt del committente e regole della collezione

Cinque esperienze 3D in tempo reale per cinque brand immaginari, progetti dimostrativi di **Two Buttons — Creative Tech Studio**:
**VISCERA** (`sites/viscera`), **STRATUM** (`sites/stratum`), **FREQUENZA** (`sites/frequenza`), **TEMPESTA** (`sites/tempesta`),
**KINETICA** (`sites/kinetica`). Il prompt testuale del committente è in fondo a questo documento.

> `kinetica` non è `kinetic`: quest'ultimo è il sito fitness della Vol. 02 e non va toccato.

## 1. Come questo prompt si concilia con le regole della repo

Precedenza (CLAUDE.md): README del progetto > PROMPT-BASE > BRIEF. Questo prompt è il prompt di progetto dei cinque siti.

| Regola generale | Decisione per Vol. 03 | Motivo |
|---|---|---|
| Video Higgsfield MAGI-2 obbligatorio (PROMPT-BASE, BRIEF §4-5) | **Nessun video, nessuna sequenza di immagini, nessuna foto, nessun Higgsfield** | §01 del prompt, "Vincolo fondamentale": tutto è generato in tempo reale dal codice |
| Logo e foto ufficiali del brand (BRIEF §2) | Logo **originale** in SVG per ogni brand | I brand sono immaginari |
| Link al sito ufficiale, CTA (BRIEF §2, §12.2) | Nessun link esterno. Il finale chiude con "Ricomincia" e, se utile, "Condividi" (Web Share API) | Brand immaginari; la CTA la decide il concept (PROMPT-BASE) |
| React Three Fiber, Drei, bundler, build (§01, §08 del prompt) | **Three.js vanilla r170, moduli ES nativi, nessun build step** | Regola fissa della repo; il prompt stesso dice "Non è necessario utilizzare tutte le tecnologie" |
| "Configurazione di build", "code splitting" (§07, §08) | Nessuna build: import map + `import()` dinamico per i moduli pesanti o tardivi (console, sintetizzatore, modalità CREATE, finale) | Il code splitting si ottiene con i moduli nativi |
| WebGPU con fallback (§01) | **WebGL2 ovunque** | Un solo percorso di rendering collaudabile su desktop e mobile; nessuna tecnica dei cinque siti richiede WebGPU |
| Rapier (§01) | Fisica scritta a mano dove serve (campi gravitazionali di KINETICA) | Evita 1,5 MB di WASM per un sistema di poche centinaia di corpi |
| `noindex` (BRIEF §2) | Resta `noindex`: sono concept. I metadati SEO e Open Graph ci sono tutti; per indicizzare basta togliere una riga | Regola non negoziabile della repo; la condivisione passa da Open Graph, non dall'indice |
| Nessun dato inventato | Nessun cliente, premio, certificazione, risultato scientifico, partnership, prezzo, indirizzo o contatto. I testi commerciali descrivono linee e servizi del brand immaginario senza affermare fatti reali | §08 del prompt, CLAUDE.md |
| Testi in italiano | Titoli e claim del prompt restano in inglese, testuali (`lang="en"`); il resto dei testi e tutti i commenti sono in italiano | CLAUDE.md |
| Nessun collegamento al portfolio (BRIEF §10) | Nota concept in fondo, senza link: "<BRAND> è un brand immaginario. Concept dimostrativo di Two Buttons — Creative Tech Studio." | Il prompt nomina lo studio; il sito resta autonomo |

## 2. Nucleo tecnico condiviso (`shared/engine/vol3/`)

Condiviso è solo ciò che non si vede. Regia, materiali, tipografia, interfaccia, navigazione e loader sono di ogni sito.
Solo aggiunte: i siti precedenti non lo caricano.

| Modulo | Cosa offre |
|---|---|
| `stage.js` | `createStage()` (renderer WebGL2, camera, ciclo sul ticker GSAP, pausa a pagina nascosta), `quality` (`tier` high/mid/low, `count`, `steps`, `pick(h,m,l)`), puntatore normalizzato e smorzato, **risoluzione dinamica** (`size.scale`, `onScale`), **perdita e ripristino del contesto** (`stage.lost`, `onRestore`), `stage.motion` (0.25 con reduced-motion), render su richiesta (`continuous`, `invalidate()`), `disposeTree()` |
| `post.js` | `createPost(stage, { msaa, bloom, shade, uniforms })`: target HDR, bloom per soglia (brilla solo ciò che supera 1 in HDR), passata finale `vec3 shade(vec2 uv)` scritta dal sito; `passMaterial`, `renderPass`, `scaledTarget` per passate a tutto schermo a risoluzione ridotta |
| `glsl.js` | `hash`, `valueNoise`, `simplex3`, `fbm`, `ridged`, `worley`, `curl`, `sdf`, `color`, `cameraRay`, `fullscreenVertex` |
| `math.js` | easing, `seg`, `env`, `damp`, `rng` deterministico, `track` (chiavi su p), `presetTrack` (insiemi di parametri interpolati) |
| `app.js` | `createApp({ build, loader, stage })`: Lenis, timeline 0..1, `ctx.load([{ label, weight, run }])` con progresso reale, fallback senza WebGL (`html.no-webgl`), `window.__exp` |
| riesportati | `createTimeline`, `kineticSplit` (da `immersive/scroll.js`), `CameraRig`, `makeSpline` (da `immersive/camera.js`) |

Parametri d'URL utili in collaudo: `?q=low|mid|high` forza il livello, `?scale=0.5` blocca la risoluzione, `?fixed` spegne la
risoluzione dinamica, `?nowebgl` forza il fallback.

Grammatica dello scroll (invisibile, ogni sito la veste a modo suo): `<main data-track>` contiene le battute
`<section id data-beat="Nome" data-len="150">` (lunghezza in vh); dentro, i blocchi `[data-copy]` ricevono `--v` (0..1 visibilità),
`--ph` (−1..1 fase) e la classe `is-on`. Ogni stato della scena è funzione di `p`: lo scroll è reversibile.

Strumento di verifica: `scripts/vol3.mjs` (`shots`, `check`, `perf`), azioni del sito in `scripts/actions/<slug>.mjs`.

## 3. Regole comuni ai cinque siti

**Struttura di ogni cartella** (`sites/<slug>/`): `index.html`, `style.css`, `main.js` (avvio e collegamenti), `js/` (un modulo per
scena, shader in file propri con commenti che spiegano la tecnica, interfaccia, audio), `fonts/` (woff2 in locale), `media/`
(`logo.svg`, `favicon.svg`, `og.jpg` 1200×630 e `thumb.jpg` 900×1125 ricavati da screenshot veri), `README.md`, `netlify.toml`,
`_shared/` (generata da `node scripts/sync-shared.mjs <slug>`, mai a mano).

**Differenza tra i siti.** Cinque regie, non un template con cinque palette. Sono diversi: tecnica dominante, famiglia tipografica,
griglia, sistema di navigazione, loader, cursore, tono dei testi, tema chiaro o scuro, post-processing. Prima di consegnare ogni
sito si confronta con gli altri quattro.

**Qualità dell'immagine.** Niente oggetti che ruotano senza motivo, niente neon gratuito, niente vetro smerigliato, niente card
ripetute, niente gradienti decorativi. Ogni animazione ha una ragione narrativa. I contenuti restano leggibili sopra la scena
(contrasto verificato sugli screenshot, non a occhio sul codice).

**Camera.** Percorso a chiavi con `CameraRig` (o equivalente), accelerazioni morbide, mai attraverso la geometria per errore.
Regia mobile dedicata: chiavi `m: { pos, target, fov }`, composizione verticale, non la stessa inquadratura rimpicciolita.

**Prestazioni.**
- Raymarching e volumi a risoluzione interna ridotta (`scaledTarget`), passi e ottave scalati con `quality.steps`.
- Conteggi (particelle, istanze) scalati con `quality.count`; su `low` meno post-processing.
- Moduli tardivi caricati con `import()` quando la battuta si avvicina; risorse liberate con `disposeTree` quando non servono più.
- Zone di scena invisibili fuori dalla loro battuta (`visible = false`): niente draw call inutili.
- Ciò che vive solo sulla GPU (target di simulazione) si rigenera in `restore()`.
- CSS: si animano solo `transform` e `opacity`; niente `backdrop-filter` né `mix-blend-mode` su elementi grandi; i testi
  sovrapposti sono `position: fixed`, e l'altezza delle battute è già in CSS (`style="--len:150"` → `height: calc(var(--len) * 1vh)`)
  per non generare spostamenti di layout (CLS).
- Nessuna attesa artificiale nel loader: il progresso è quello delle tappe di `ctx.load`.

**Accessibilità.** Un solo `h1`, titoli in ordine, controlli veri (`button`, `input type="range"`) con etichette, tutto ciò che si fa
col mouse si fa anche da tastiera e col tocco, focus visibile, aree di tocco ≥ 44 px, `prefers-reduced-motion` rispettato
(`stage.motion`: niente lampi, scosse o movimenti autonomi ampi), audio sempre e solo su richiesta dell'utente.

**Fallback senza WebGL.** `html.no-webgl`: pagina editoriale leggibile, con il marchio in SVG e tutti i testi.

**Metadati.** `title`, `description`, Open Graph completo, `twitter:card`, `theme-color`, favicon SVG, `lang="it"`, `noindex`.

**Verifica (obbligatoria, per ogni sito).**
```bash
node scripts/sync-shared.mjs <slug>
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=<slug>
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=<slug> --vp=desktop,mobile --query="scale=0.6"
NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=<slug> --actions=scripts/actions/<slug>.mjs
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf  --site=<slug>            # e con --mobile
```
Ogni screenshot va guardato. Le misure di `perf` girano su GPU software (SwiftShader): nei README si riportano come tali, senza
dichiarare fps di hardware reale che non è stato misurato.

**Quality gate.** Nel README di ogni sito: voto 1–10 sui quindici criteri del §10 del prompt, separando ciò che è valutazione
soggettiva da ciò che è misurato, più i limiti noti.

## 4. Regia dei cinque siti

Le regie qui sotto fissano identità e meccaniche per garantire che i cinque siti siano diversi. Dentro questi confini chi sviluppa
può migliorare, purché rispetti il prompt.

### 4.1 VISCERA — The Future Is Alive

- **Tema**: scuro, quasi nero. **Tecnica dominante**: raymarching di metaball (SDF con unione morbida) a tutto schermo.
- **Palette**: nero organico `#030605`, verde bioluminescente `#3dffa2`, verde profondo `#0b3d2c`, bianco microscopico `#eef5ef`.
  L'iridescenza (film sottile) vive solo sulle membrane, mai nell'interfaccia.
- **Tipografia**: Jost (200/300/500) in maiuscolo con spaziatura ampia; Martian Mono per le didascalie da strumento.
- **Marchio**: una cellula in divisione (due cerchi fusi) accanto al wordmark.
- **Interfaccia**: il mirino di un microscopio. Angoli di reticolo sottili, barra di scala che cambia unità con la profondità,
  lettura dell'ingrandimento. Testi piccoli, molto nero intorno. Navigazione: la **scala verticale degli ingrandimenti** con cinque tacche.
- **Loader**: una cellula che si divide; lo stadio di divisione (1 → 2 → 4 → 8) è il progresso reale.
- **Battute**: hero (cellula che pulsa, membrana che reagisce al puntatore, moltiplicazione fino all'organismo, titolo che emerge) →
  01 Origine cellulare → attraversamento della membrana → 02 Struttura molecolare (reticolo ed elica di sfere istanziate) →
  03 Tessuti sintetici (tunnel organico: giroide in raymarching) → 04 Materiali autorigeneranti (membrana cellulare che il puntatore
  ferisce e che si richiude) → 05 Ecosistemi (campo largo, organismi alla deriva, plancton di particelle) → Editor del DNA → finale.
- **Interazione distintiva**: tre parametri (Struttura, Crescita, Luminosità) che cambiano i parametri dell'SDF: topologia e
  morbidezza dell'unione, numero e disposizione delle cellule, emissione dei nuclei. Sequenza di basi che si aggiorna coi valori.
- **Finale**: l'organismo si espande e si dissolve in migliaia di particelle che ricompongono il logo.
- **Post**: bloom solo su nuclei e particelle, grana fine, niente aberrazioni.

### 4.2 STRATUM — Earth Is Not Silent

- **Tema**: scuro minerale con didascalie beige. **Tecnica dominante**: geometria procedurale rasterizzata (terreno, pareti, istanze) con piani di taglio.
- **Palette**: nero basaltico `#0c0b0a`, grigio minerale `#8a8780`, arancione magmatico `#ff4d12`, beige sedimentario `#d9c7a3`,
  rame ossidato `#3f8f83`.
- **Tipografia**: Archivo variabile (larghezza e peso) in maiuscolo monumentale, tagliato dai bordi come un'iscrizione; Chivo Mono per i dati.
- **Marchio**: un quadrato tagliato in strati sfalsati da una faglia; wordmark con gli stessi tagli orizzontali.
- **Interfaccia**: museo e documentario. Titoli enormi allineati a sinistra, didascalie da sala in beige. Navigazione: l'**indicatore
  di profondità laterale**, una carota di perforazione colorata per strato con la quota che scorre.
- **Loader**: una stratificazione che si deposita dal basso; ogni strato è una tappa reale del caricamento, con il suo nome.
- **Battute**: hero (paesaggio montuoso procedurale, nebbia, luce radente; il puntatore sposta il punto di vista; la frattura divide
  la montagna in due blocchi e scopre la sezione) → Sezione interattiva (la sezione appena scoperta si esplora col taglio) →
  discesa continua nella frattura: strati sedimentari → formazioni rocciose (colonne basaltiche istanziate) → cavità cristalline
  (geode, cristalli istanziati, luce della macchina) → faglie (strati sfalsati, onde che passano) → zone magmatiche → finale.
- **Interazione distintiva**: un cursore rimuove gli strati superficiali con un piano di taglio (superficie tagliata piena, non cava);
  un comando accende le onde sismiche, che si propagano negli shader con velocità diversa per strato; un tocco sceglie l'ipocentro.
- **Finale**: camera magmatica; la roccia incandescente si raffredda in un monolite geometrico da cui emerge il logo.
- **Post**: bloom su lava e cristalli, foschia di calore nella zona magmatica, grana leggera. Niente fasce cinematografiche.

### 4.3 FREQUENZA — See What You Hear

- **Tema**: nero assoluto, cromo, ultravioletto. **Tecnica dominante**: mesh ad alta densità deformata dall'audio (FFT) e particelle su GPU.
- **Palette**: nero `#000000`, argento cromato `#c9ccd6`, ultravioletto `#6a2bff`, magenta `#ff2bd6`, blu elettrico `#2b6bff`.
- **Tipografia**: Unbounded (variabile) per i titoli larghi; Doto (a matrice di punti) per letture e valori. Le lettere dei titoli
  si comportano come bande di un equalizzatore (solo `transform`).
- **Marchio**: il wordmark disegnato come forma d'onda.
- **Interfaccia**: hardware da studio. Linee da 1 px, etichette ruotate lungo i bordi, numeri di sezione come frequenze.
  Navigazione: lo **spettro in basso**, barre FFT vive su tutta la larghezza divise in cinque bande cliccabili.
- **Loader**: una linea piatta che prende ampiezza; la parte che oscilla è la frazione caricata.
- **Battute**: hero (sfera di metallo liquido, attivazione volontaria del suono; in silenzio un segnale simulato dalla stessa
  partitura) → Frequency (onde stazionarie sulla sfera) → Rhythm (frammentazione in gocce a tempo, anello di sedici passi) →
  Resonance (figure di Chladni: grani che si raccolgono sulle linee nodali) → Distortion (materia saturata, quantizzata, strappata) →
  Sintetizzatore → Silence e finale.
- **Interazione distintiva**: sintetizzatore vero. Tastiera (QWERTY, mouse, tocco), otto pad, forma d'onda, frequenza e intensità,
  superficie XY che deforma la materia, registratore a ciclo per costruire una composizione. Ogni nota ha una risposta visiva.
- **Finale**: le frequenze convergono in un punto, il volume scende col progresso, silenzio; un'onda sola attraversa lo schermo e forma il logo.
- **Post**: bloom forte sugli emissivi, aberrazione cromatica legata agli acuti.

### 4.4 TEMPESTA — Beyond the Atmosphere

- **Tema**: blu e grigi atmosferici, finale caldo. **Tecnica dominante**: un solo simulatore atmosferico (nuvole volumetriche in
  raymarching, oceano, fulmini) i cui parametri sono guidati dallo scroll e, nella console, dall'utente.
- **Palette**: blu atmosferico `#3f6f9f`, grigio temporale `#4a525c`, bianco elettrico `#f2f7ff`, nero profondo `#05070a`,
  arancione `#ff7a2e` per allerta, sabbia e alba.
- **Tipografia**: Cormorant (chiaro e corsivo) per i titoli da cartello cinematografico; Sofia Sans Extra Condensed in maiuscolo per i dati.
- **Marchio**: isobare a spirale spezzate accanto al wordmark.
- **Interfaccia**: documentario scientifico. Fasce cinematografiche sottili che ospitano la striscia strumenti (quota, vento,
  copertura: valori del simulatore, dichiarati come simulazione creativa). Navigazione: la **striscia sinottica** con sei glifi disegnati.
- **Loader**: un vortice che si forma; bracci e velocità seguono il progresso.
- **Battute**: hero (oceano, tempesta all'orizzonte, un lampo, la camera avanza) → 1 oceano e formazione delle nuvole →
  2 temporale elettrico → 3 vortice atmosferico → 4 tempesta di sabbia (il mare diventa duna) → 5 aurora boreale →
  Console → 6 ritorno alla calma e finale.
- **Interazione distintiva**: console con vento, densità delle nuvole, precipitazioni, turbolenza, illuminazione atmosferica,
  attività elettrica; preset "Calma" e "Tempesta". Sono gli stessi parametri che lo scroll interpola: una sola scena.
- **Finale**: la tempesta si dissolve, la camera sale sopra le nuvole, luce calda, logo.
- **Sicurezza visiva**: mai più di tre lampi al secondo; con reduced-motion solo bagliori morbidi.

### 4.5 KINETICA — Motion Is Everything

- **Tema**: **chiaro**, avorio. **Tecnica dominante**: istanze su GPU con coreografie matematiche nel vertex shader, riflessi e render-to-texture.
- **Palette**: bianco avorio `#f4f1ea`, nero grafite `#1b1c1e`, rosso vermiglio `#e63a1e`, acciaio `#b9bec4`. Un solo elemento rosso per schermata.
- **Tipografia**: Geist (400–900) in stile svizzero monumentale, griglia a dodici colonne a bandiera; Geist Mono per i dati di catalogo.
- **Marchio**: studio di moto (un quadrato in tre rotazioni) e wordmark compatto.
- **Interfaccia**: catalogo di mostra. Numeri di sala giganti, didascalie d'opera. Navigazione: la **pianta della galleria** in
  linee sottili, sala corrente in rosso.
- **Loader**: una scultura di barre che si assembla; ogni barra è una frazione del caricamento.
- **Battute**: hero (sala bianca, scultura di centinaia di elementi che passa da sfera ad anello, spirale, forma monumentale) →
  01 Infinity → 02 Gravity (campi gravitazionali simulati, il puntatore è un attrattore) → 03 Reflection (specchi che moltiplicano e
  deformano) → 04 Impossible Space (architettura che si riconfigura, anamorfosi) → 05 The Human Trace (scultura che nasce dal gesto) →
  Create your own sculpture → finale.
- **Interazione distintiva**: generatore con numero di elementi, simmetria, rotazione, distribuzione, materiale, colore, velocità,
  comportamento; esportazione PNG dell'opera.
- **Finale**: gli elementi compongono il logo, la camera arretra e scopre l'intera galleria.
- **Post**: nessun bloom vistoso; tone mapping morbido che tiene puliti i bianchi, ombre di contatto, grana minima.

---

## Prompt originale (testuale, non modificare)

MISSION — FIVE IMPOSSIBLE WEBSITES

Agisci contemporaneamente come un Creative Director internazionale, un Senior Creative Developer, un Technical Artist 3D, un Motion Designer, un UX Designer e un esperto di esperienze digitali immersive di livello Awwwards, FWA e CSS Design Awards.

Il tuo obiettivo è progettare, sviluppare e rendere completamente funzionanti cinque siti web indipendenti, dedicati a cinque brand immaginari, da utilizzare come progetti dimostrativi per Two Buttons — Creative Tech Studio.

Non devi realizzare semplicemente cinque siti esteticamente belli.

Devi creare cinque esperienze digitali talmente sorprendenti che un visitatore, aprendole per la prima volta, abbia difficoltà a credere che stia navigando all’interno di un normale browser.

Il visitatore deve avere la sensazione di entrare in un videogioco AAA, in un’installazione artistica interattiva, in un ambiente cinematografico o in una simulazione digitale avanzata.

Ogni sito deve rappresentare una dimostrazione concreta di ciò che oggi è possibile realizzare attraverso il creative coding.

01 — REQUISITI TECNOLOGICI

Utilizza liberamente le tecnologie più appropriate per raggiungere il massimo risultato creativo e tecnico:

* Three.js
* WebGL 2
* WebGPU, quando supportato e con fallback adeguato
* GSAP
* GSAP ScrollTrigger
* GSAP Flip
* GLSL custom shaders
* React Three Fiber, se utile
* Drei
* Post-processing
* GPGPU particle systems
* GPU instancing
* Procedural geometry
* Procedural textures
* Raymarching
* Signed Distance Fields
* Render-to-texture
* Fluid simulation
* Particle simulation
* Physics engines come Rapier
* Custom camera systems
* Spatial audio
* Web Audio API
* Lenis smooth scrolling
* SVG animations
* Canvas API
* CSS avanzato
* View Transitions API
* Tecniche di rendering e ottimizzazione GPU

Non è necessario utilizzare tutte le tecnologie in ogni progetto. Seleziona quelle che producono il risultato migliore.

Vincolo fondamentale

Le esperienze principali devono essere generate realmente in tempo reale attraverso il codice.

Non utilizzare video preregistrati, sequenze di immagini o animazioni video come sostituti delle scene 3D.

Gli oggetti, gli ambienti, le particelle, le deformazioni, le luci, i materiali e le interazioni devono essere effettivamente renderizzati e manipolabili dal browser.

È consentito utilizzare asset 3D, texture e HDRI ottimizzati, purché siano funzionali alla qualità dell’esperienza e utilizzabili legalmente.

02 — DIREZIONE CREATIVA GENERALE

I cinque siti devono essere completamente diversi.

Non devono sembrare cinque template dello stesso sviluppatore con colori e contenuti differenti.

Ogni progetto deve avere:

* Un brand originale.
* Un logo originale.
* Una direzione artistica indipendente.
* Una palette cromatica esclusiva.
* Un sistema tipografico riconoscibile.
* Una propria grammatica visiva.
* Un sistema di navigazione coerente con il concept.
* Una hero section straordinaria.
* Almeno un’interazione mai banale.
* Una narrazione visiva completa.
* Una conclusione memorabile.
* Una versione mobile progettata appositamente.
* Contenuti editoriali e commerciali coerenti con il brand immaginario.

Non limitarti a costruire una hero spettacolare seguita da sezioni tradizionali.

L’intera esperienza deve mantenere un livello creativo elevato, dalla prima schermata fino al footer.

WEBSITE 01 — VISCERA

The Future Is Alive

Settore

Biotecnologia, materiali biologici avanzati, organismi sintetici e ricerca biomimetica.

Concept

Un laboratorio digitale vivente.

Il sito non contiene semplicemente elementi grafici: è esso stesso un organismo biologico che reagisce alla presenza del visitatore.

Identità visiva

* Nero organico.
* Verde bioluminescente.
* Bianco microscopico.
* Accenti iridescenti.
* Materiali traslucidi.
* Superfici cellulari.
* Membrane biologiche.
* Tipografia scientifica, minimale e contemporanea.

L’estetica deve combinare microscopia elettronica, ricerca scientifica futuristica e design editoriale di lusso.

Hero experience

La schermata iniziale è quasi completamente buia.

Al centro appare una minuscola cellula tridimensionale sospesa nello spazio.

La cellula pulsa lentamente, come un organismo vivente.

Avvicinando il cursore, la membrana si deforma e reagisce alla presenza dell’utente.

La cellula inizia a moltiplicarsi.

Da una cellula ne nascono due, poi quattro, poi decine, fino alla formazione di un organismo complesso, composto da membrane, filamenti, strutture vascolari e nuclei luminosi.

Tutto deve avvenire proceduralmente in tempo reale.

Il titolo emerge gradualmente dall’oscurità:

THE FUTURE IS ALIVE.

Il logo VISCERA deve essere integrato elegantemente nella composizione.

Esperienza durante lo scroll

Lo scroll permette al visitatore di entrare progressivamente all’interno dell’organismo.

La telecamera attraversa la membrana cellulare, esplora strutture molecolari, passa attraverso tunnel organici e raggiunge un ecosistema microscopico.

Ogni sezione rappresenta una diversa scala biologica:

1. Origine cellulare.
2. Struttura molecolare.
3. Tessuti sintetici.
4. Materiali autorigeneranti.
5. Ecosistemi biologici del futuro.

I contenuti devono emergere dall’ambiente tridimensionale senza compromettere la leggibilità.

Interazione distintiva

Il visitatore può modificare il DNA dell’organismo attraverso un’interfaccia minimale.

Tre parametri controllano:

* Struttura.
* Crescita.
* Luminosità.

La geometria dell’organismo cambia realmente in tempo reale.

Non deve essere una semplice animazione predefinita.

Finale

L’organismo raggiunge la sua forma definitiva, si espande e si dissolve in migliaia di particelle bioluminescenti.

Le particelle si ricompongono formando il logo VISCERA.

Tecnologie dominanti

Raymarching, GLSL, metaballs, procedural geometry, GPU particles, deformation shaders, bloom selettivo e simulazioni organiche.

WEBSITE 02 — STRATUM

Earth Is Not Silent

Settore

Geologia avanzata, esplorazione terrestre, ricerca ambientale e tecnologie per il sottosuolo.

Concept

Un viaggio interattivo dalla superficie terrestre fino alle profondità del pianeta.

Il browser diventa una macchina di esplorazione geologica.

Identità visiva

* Nero basaltico.
* Grigio minerale.
* Arancione magmatico.
* Beige sedimentario.
* Rame ossidato.
* Tipografia monumentale e brutalista.

L’estetica deve ricordare un documentario scientifico ad altissimo budget, combinato con un’esperienza museale contemporanea.

Hero experience

La scena iniziale mostra un enorme paesaggio montuoso tridimensionale.

Il terreno deve essere generato proceduralmente, con dettagli rocciosi, stratificazioni, nebbia volumetrica simulata e illuminazione cinematografica.

Il cursore modifica leggermente il punto di osservazione.

Dopo pochi istanti, una frattura attraversa il terreno.

La montagna si divide lentamente in due grandi blocchi.

L’utente può osservare una sezione geologica completa del sottosuolo.

Il titolo appare sopra il paesaggio:

THERE IS ANOTHER WORLD BENEATH YOUR FEET.

Esperienza durante lo scroll

Lo scroll controlla la discesa della telecamera attraverso differenti ambienti sotterranei.

La superficie scompare progressivamente.

Il visitatore attraversa:

* Strati sedimentari.
* Formazioni rocciose.
* Cavità cristalline.
* Faglie geologiche.
* Zone magmatiche.

Ogni ambiente deve avere materiali, illuminazione, densità atmosferica e comportamento visivo differenti.

Un indicatore laterale mostra la profondità raggiunta.

La narrazione deve essere continua, senza utilizzare cambi di pagina o tagli cinematografici artificiali.

Interazione distintiva

Il visitatore può esplorare una sezione tridimensionale del terreno attraverso un sistema interattivo di clipping.

Trascinando un controllo, può rimuovere progressivamente gli strati superficiali e osservare quelli sottostanti.

Può inoltre attivare una visualizzazione delle onde sismiche che attraversano le formazioni rocciose.

Le onde devono propagarsi attraverso shader animati.

Finale

La telecamera raggiunge una gigantesca camera magmatica.

La roccia incandescente si raffredda progressivamente, formando una struttura geometrica monolitica.

Da questa struttura emerge il logo STRATUM.

Tecnologie dominanti

Procedural terrain, displacement shaders, clipping planes, volumetric effects, noise functions, dynamic lighting, camera paths e GPU instancing.

WEBSITE 03 — FREQUENZA

See What You Hear

Settore

Sound design, audio sperimentale, strumenti musicali elettronici e installazioni sonore.

Concept

Un sito nel quale il suono diventa materia tridimensionale.

L’intera esperienza è costruita intorno alla trasformazione delle frequenze sonore in geometrie, particelle, onde e strutture visive.

Identità visiva

* Nero assoluto.
* Argento cromato.
* Viola ultravioletto.
* Magenta.
* Blu elettrico.
* Tipografia sperimentale.
* Estetica underground, elettronica e futuristica.

Deve sembrare il sito di uno studio che progetta il futuro della musica.

Hero experience

Al centro della scena è sospesa una gigantesca sfera metallica liquida.

La superficie vibra e si deforma seguendo una composizione sonora originale.

La sfera si trasforma in forme complesse, si frammenta, si ricompone e genera onde tridimensionali.

L’audio deve essere attivabile volontariamente dall’utente.

Prima dell’attivazione, il sito deve utilizzare un segnale procedurale simulato, mantenendo la stessa qualità visiva.

Il titolo:

SOUND HAS A SHAPE.

Esperienza durante lo scroll

Ogni sezione esplora una diversa dimensione del suono:

* Frequency.
* Rhythm.
* Resonance.
* Distortion.
* Silence.

La navigazione modifica progressivamente il comportamento della scena.

Le frequenze basse generano deformazioni monumentali.

Le frequenze medie producono strutture geometriche.

Le frequenze alte generano particelle sottili e filamenti luminosi.

Le transizioni devono sembrare trasformazioni della stessa materia, non cambi di sezione tradizionali.

Interazione distintiva

Realizza un vero sintetizzatore audiovisivo direttamente nel browser.

Il visitatore può:

* Suonare attraverso la tastiera.
* Interagire con pad virtuali.
* Modificare frequenza e intensità.
* Cambiare la forma d’onda.
* Controllare la deformazione della materia.
* Generare una composizione audiovisiva personale.

L’interazione deve funzionare realmente.

Non deve essere un mockup grafico.

Ogni input sonoro deve produrre una risposta visiva coerente.

Finale

Tutte le frequenze convergono progressivamente verso un unico punto.

Il suono si attenua.

La scena entra nel silenzio.

Una singola onda attraversa lo schermo e forma il logo FREQUENZA.

Tecnologie dominanti

Web Audio API, FFT analysis, audio-reactive shaders, GPU particles, custom GLSL, procedural meshes e real-time post-processing.

WEBSITE 04 — TEMPESTA

Beyond the Atmosphere

Settore

Meteorologia avanzata, ricerca climatica, fenomeni atmosferici e tecnologie di previsione.

Concept

Un simulatore atmosferico immersivo.

Il visitatore non osserva semplicemente i fenomeni meteorologici: entra al loro interno.

Identità visiva

* Blu atmosferico.
* Grigio temporale.
* Bianco elettrico.
* Nero profondo.
* Accenti arancioni.
* Tipografia tecnica ed editoriale.

L’estetica deve ricordare una produzione cinematografica scientifica, con una forte componente emozionale.

Hero experience

Il visitatore si trova sopra un oceano tridimensionale.

All’orizzonte si sta formando un’enorme tempesta.

Le nuvole si muovono, il mare reagisce al vento e l’atmosfera cambia progressivamente.

Un lampo illumina l’intera scena.

La telecamera avanza lentamente verso il centro della perturbazione.

Il titolo emerge tra le nuvole:

CHAOS HAS A PATTERN.

Esperienza durante lo scroll

Il visitatore attraversa differenti fenomeni atmosferici:

1. Oceano e formazione delle nuvole.
2. Temporale elettrico.
3. Vortice atmosferico.
4. Tempesta di sabbia.
5. Aurora boreale.
6. Ritorno alla calma.

Ogni fenomeno deve essere generato attraverso tecniche di rendering procedurale e simulazioni visive.

La telecamera deve muoversi in modo cinematografico, mantenendo sempre una percezione chiara dello spazio.

Interazione distintiva

Realizza una console meteorologica interattiva che permetta di modificare:

* Intensità del vento.
* Densità delle nuvole.
* Precipitazioni.
* Turbolenza.
* Illuminazione atmosferica.
* Attività elettrica.

La scena deve reagire realmente alle modifiche.

L’utente deve poter trasformare un ambiente tranquillo in una tempesta spettacolare e riportarlo alla calma.

La simulazione ha finalità creative e dimostrative, non di previsione meteorologica scientifica.

Finale

La tempesta si dissolve.

La telecamera sale sopra le nuvole.

La luce del sole attraversa l’atmosfera.

L’intero ambiente assume una tonalità calda e silenziosa.

Compare il logo TEMPESTA.

Tecnologie dominanti

Volumetric cloud raymarching, ocean shaders, procedural lightning, GPU particles, atmospheric scattering, wind simulation e dynamic lighting.

WEBSITE 05 — KINETICA

Motion Is Everything

Settore

Arte cinetica, sculture contemporanee, installazioni immersive e design computazionale.

Concept

Una galleria d’arte impossibile, nella quale ogni opera è generata matematicamente e può essere trasformata dal visitatore.

Non deve sembrare un museo tradizionale.

Deve essere uno spazio architettonico che sfida le leggi della geometria.

Identità visiva

* Bianco avorio.
* Nero grafite.
* Rosso vermiglio.
* Acciaio lucidato.
* Superfici specchianti.
* Tipografia svizzera monumentale.
* Estetica architettonica minimalista.

Il contrasto tra l’essenzialità dell’ambiente e la complessità delle sculture deve essere il punto di forza del progetto.

Hero experience

La schermata iniziale mostra una gigantesca sala espositiva bianca.

Al centro è presente una scultura apparentemente impossibile, composta da centinaia di elementi geometrici metallici sospesi nello spazio.

Gli elementi iniziano a muoversi seguendo una coreografia matematica perfettamente sincronizzata.

La scultura cambia continuamente configurazione.

Da una struttura sferica diventa un anello, poi una spirale, poi una forma astratta monumentale.

Il titolo:

NOTHING STANDS STILL.

Esperienza durante lo scroll

La telecamera attraversa cinque installazioni artistiche indipendenti.

INSTALLATION 01 — INFINITY

Una struttura geometrica che sembra ripiegarsi continuamente su se stessa.

INSTALLATION 02 — GRAVITY

Centinaia di elementi sospesi reagiscono a differenti campi gravitazionali simulati.

INSTALLATION 03 — REFLECTION

Un ambiente specchiante che moltiplica e deforma le sculture.

INSTALLATION 04 — IMPOSSIBLE SPACE

Una stanza nella quale pareti, pavimenti e soffitti cambiano configurazione, creando illusioni prospettiche.

INSTALLATION 05 — THE HUMAN TRACE

Una scultura generativa che reagisce ai movimenti del visitatore.

Ogni installazione deve essere una vera esperienza tridimensionale interattiva.

Interazione distintiva

Realizza una modalità CREATE YOUR OWN SCULPTURE.

Il visitatore può modificare:

* Numero di elementi.
* Simmetria.
* Rotazione.
* Distribuzione spaziale.
* Materiale.
* Colore.
* Velocità.
* Comportamento dinamico.

Il risultato deve essere una scultura generativa originale.

Consenti all’utente di esportare un’immagine PNG della propria opera.

Finale

Tutte le installazioni convergono in un’unica sala monumentale.

Gli elementi geometrici si dispongono nello spazio formando il logo KINETICA.

La telecamera arretra lentamente, rivelando l’intera galleria.

Tecnologie dominanti

GPU instancing, procedural geometry, physics simulation, mathematical morphing, reflection techniques, render-to-texture, custom shaders e GSAP choreography.

03 — STANDARD DI DESIGN

Tutti i progetti devono rispettare standard qualitativi estremamente elevati.

Evita categoricamente:

* Template riconoscibili.
* Layout generici da startup SaaS.
* Card ripetitive.
* Gradienti utilizzati senza motivazione.
* Glassmorphism indiscriminato.
* Effetti neon gratuiti.
* Animazioni scollegate dalla narrazione.
* Oggetti 3D che ruotano senza uno scopo.
* Interfacce che sembrano generate automaticamente dall’intelligenza artificiale.
* Testi illeggibili.
* Sezioni prive di contenuto.
* Pulsanti non funzionanti.
* Animazioni eccessive che compromettono l’esperienza.
* Cinque siti costruiti sulla stessa struttura visiva.

Ogni animazione deve avere una motivazione narrativa, estetica o funzionale.

La qualità non si misura attraverso il numero di effetti, ma attraverso la loro coerenza.

04 — CAMERA E MOTION DESIGN

Progetta il movimento della telecamera come farebbe un direttore della fotografia cinematografico.

Utilizza, quando coerente con il progetto:

* Dolly in e dolly out.
* Orbit camera.
* Macro exploration.
* Camera banking.
* Cinematic fly-through.
* Smooth camera tracking.
* Perspective transitions.
* Dynamic depth of field.
* Seamless environmental transitions.
* Scroll-driven camera choreography.

Le accelerazioni e decelerazioni devono essere naturali.

Evita movimenti bruschi, oscillazioni inutili, compenetrazioni tra oggetti e disorientamento.

Lo scroll deve controllare realmente l’avanzamento delle esperienze quando previsto, anche in direzione inversa.

05 — LOADING EXPERIENCE

Ogni sito deve avere una propria esperienza di caricamento, coerente con il brand.

VISCERA: una cellula che si sviluppa.

STRATUM: una stratificazione geologica che si compone.

FREQUENZA: una forma d’onda che prende vita.

TEMPESTA: un vortice atmosferico in formazione.

KINETICA: una scultura geometrica che si assembla.

Il caricamento deve riflettere il progresso effettivo degli asset quando misurabile.

Non introdurre attese artificiali.

06 — MOBILE EXPERIENCE

La versione mobile non deve essere una semplice riduzione della versione desktop.

Deve essere progettata come un’esperienza indipendente, mantenendo lo stesso impatto creativo.

Prevedi:

* Scene 3D adattate alla composizione verticale.
* Camera choreography specifica.
* Interazioni touch.
* Controlli utilizzabili con una sola mano.
* Riduzione dinamica della complessità geometrica.
* Adattamento del numero di particelle.
* Shader semplificati quando necessario.
* Device pixel ratio controllato.
* Riduzione del post-processing sui dispositivi meno potenti.
* Supporto all’orientamento verticale e orizzontale.
* Fallback per dispositivi privi di supporto WebGL adeguato.
* Supporto a prefers-reduced-motion.

Non sacrificare la fluidità per mantenere effetti visivi troppo pesanti.

07 — PERFORMANCE ENGINEERING

La performance è parte integrante della direzione creativa.

Implementa:

* Adaptive quality rendering.
* Dynamic resolution scaling.
* Lazy loading.
* Asset preloading selettivo.
* Texture compression.
* Mesh compression.
* Level of detail.
* Frustum culling.
* GPU instancing.
* Draw call optimization.
* Shader optimization.
* Resource disposal.
* Rendering on demand dove appropriato.
* Sospensione del rendering quando la pagina non è visibile.
* Gestione corretta della memoria GPU.
* Gestione della perdita del contesto WebGL.
* Code splitting.

Obiettivi:

* 60 FPS sui dispositivi desktop adeguati.
* Esperienza mobile stabile, idealmente tra 30 e 60 FPS.
* Interazioni responsive.
* Nessun blocco significativo del main thread.
* LCP inferiore a 2,5 secondi, quando realisticamente raggiungibile.
* CLS inferiore a 0,1.
* INP inferiore a 200 ms.

Misura le performance reali. Non dichiarare risultati che non hai verificato.

08 — ARCHITETTURA DEI PROGETTI

Realizza cinque siti completamente indipendenti, con codice organizzato, manutenibile e pronto per il deployment.

Ogni progetto deve includere:

* Codice sorgente completo.
* Struttura modulare.
* Componenti riutilizzabili.
* Scene 3D organizzate.
* Shader documentati.
* Gestione degli asset.
* Sistema responsive.
* Metadata SEO.
* Open Graph.
* Favicon.
* Logo.
* Contenuti editoriali.
* README.
* Istruzioni di avvio.
* Configurazione di build.
* Configurazione di deployment.

Utilizza infrastrutture condivise esclusivamente quando migliorano la qualità tecnica, senza rendere simili le esperienze visive.

Ogni sito deve essere pubblicabile autonomamente.

Non inventare clienti, certificazioni, premi, risultati scientifici o partnership reali. I cinque brand sono concept dimostrativi.

09 — PROCESSO OPERATIVO

Non fermarti alla progettazione teorica.

Per ciascuno dei cinque siti:

1. Definisci la direzione artistica.
2. Progetta il sistema visivo.
3. Definisci lo storyboard dell’esperienza.
4. Individua le tecnologie più appropriate.
5. Progetta l’architettura delle scene.
6. Sviluppa la hero experience.
7. Implementa tutte le sezioni.
8. Sviluppa le interazioni distintive.
9. Realizza la versione mobile.
10. Ottimizza le performance.
11. Esegui i test.
12. Analizza criticamente il risultato.
13. Correggi i problemi individuati.
14. Completa la build.
15. Prepara il progetto per il deployment.

Non consegnare semplici mockup, wireframe, screenshot o descrizioni.

Consegna cinque esperienze digitali realmente funzionanti.

10 — QUALITY GATE FINALE

Prima di considerare concluso ciascun progetto, valuta il risultato secondo questi criteri:

* Originalità creativa.
* Impatto della prima schermata.
* Qualità del rendering 3D.
* Qualità dei materiali.
* Fluidità delle animazioni.
* Qualità tipografica.
* Coerenza narrativa.
* Innovazione delle interazioni.
* Usabilità.
* Accessibilità.
* Esperienza mobile.
* Performance.
* Stabilità tecnica.
* Memorabilità del brand.
* Differenziazione rispetto agli altri quattro progetti.

Assegna un punteggio da 1 a 10 a ogni criterio, distinguendo le valutazioni soggettive dai risultati tecnicamente misurati.

Se un progetto presenta criticità significative, non considerarlo completato: intervieni, correggilo e verifica nuovamente.

DIRETTIVA CONCLUSIVA

Hai piena libertà creativa per migliorare, ampliare o reinterpretare le soluzioni proposte, purché venga rispettata l’identità di ciascun progetto.

Non scegliere automaticamente la soluzione più semplice da implementare.

Scegli quella che produce il maggiore impatto creativo, compatibilmente con la qualità tecnica, l’usabilità e le prestazioni.

Non creare cinque siti che dimostrino semplicemente di saper utilizzare Three.js.

Crea cinque siti che dimostrino perché il web tradizionale non rappresenta più il limite delle esperienze digitali.

Pensa come un artista.

Progetta come un architetto.

Sviluppa come un ingegnere.

Dirigi come un regista.

Il risultato finale deve essere qualcosa che le persone vogliano condividere spontaneamente, anche senza essere interessate ai prodotti o ai servizi dei cinque brand.

Make the impossible feel native to the browser.
