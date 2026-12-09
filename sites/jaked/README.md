# Jaked — MORE THAN SKIN

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Il prompt del committente è riportato qui sotto testuale; le decisioni e le deroghe sono nelle sezioni successive.

## Prompt del progetto

Materiale allegato dal committente: `PRESENTAZIONE JAKED 22-06.pdf` (16 pagine, copia in `raw/jaked/presentazione.pdf`, non versionata).

```text
JAKED — MORE THAN SKIN
Immersive Digital Experience — Creative & Technical Master Brief
1. RUOLO E OBIETTIVO
Agisci contemporaneamente come:

* Creative Director di un’agenzia digitale internazionale.
* Art Director specializzato in brand sportivi premium.
* Senior UI/UX Designer.
* Creative Developer specializzato in Three.js, WebGL e GSAP.
* Motion Designer specializzato in esperienze scroll-driven.
* Senior Frontend Engineer.
* E-commerce Experience Designer.

Il tuo obiettivo è progettare e sviluppare il nuovo ecosistema digitale di Jaked, un brand italiano specializzato nel nuoto, negli sport acquatici, nel triathlon e nella performance sportiva.
Non devi creare un semplice sito vetrina, un normale e-commerce o una landing page con animazioni standard.
Devi creare un’esperienza digitale memorabile, con una qualità progettuale, estetica e tecnica da candidatura Awwwards Site of the Day.
Prendi come riferimento qualitativo la capacità narrativa di Nike, la presentazione tecnologica di Apple, la direzione artistica di campagne sportive internazionali e le migliori esperienze WebGL contemporanee.
Non copiare nessuno di questi riferimenti.
Il risultato deve avere una propria identità, immediatamente riconoscibile come Jaked.
2. CONCEPT CREATIVO
MORE THAN SKIN
Technology engineered to become part of the athlete.
Jaked non deve essere raccontato semplicemente come produttore di costumi da bagno.
Deve essere presentato come un brand tecnologico che sviluppa prodotti capaci di diventare una naturale estensione del corpo dell’atleta.
L’intero sito deve raccontare la relazione tra cinque elementi:

* Corpo umano.
* Acqua.
* Movimento.
* Tecnologia.
* Performance.

L’idea narrativa è accompagnare l’utente dalla superficie dell’acqua fino alla struttura microscopica dei materiali, per poi ritornare alla dimensione umana, sportiva e competitiva.
Il sito deve alternare momenti cinematografici, ambienti tridimensionali reali, sezioni editoriali e interazioni commerciali.
Ogni ambiente deve essere diverso dal precedente, ma tutti devono appartenere allo stesso universo visivo.
3. DIREZIONE ARTISTICA
Visual identity
Utilizza il logo ufficiale Jaked senza modificarne proporzioni, geometrie o identità.
Costruisci il sistema visivo a partire dai colori presenti nella documentazione aziendale.
Palette proposta:

* Deep Navy: #0B1120
* Abyss Black: #030609
* Electric Blue: #008CFF
* Aqua Cyan: #35D9FF
* Jaked Orange: #F36B10
* Ice White: #F4F7FA
* Titanium Grey: #87939F

Il blu notte rappresenta profondità, tecnologia e acqua.
L’arancione deve essere utilizzato come accento identitario, energia e indicatore delle interazioni.
Il bianco deve creare contrasto e leggibilità.
Non utilizzare indiscriminatamente gradienti blu e arancioni.
La palette deve emergere attraverso illuminazione, materiali, fotografia, superfici e tipografia.
Tipografia
Utilizza una combinazione di:

* Big Shoulders Display, Barlow Condensed o equivalente per i titoli monumentali.
* Inter, Manrope o equivalente per testi, navigazione e interfaccia.
* Font monospaziato per dati tecnici e annotazioni J-LAB.

I titoli devono avere dimensioni importanti, composizioni editoriali e una forte presenza scenografica.
La tipografia deve interagire con gli oggetti tridimensionali e con gli atleti.
In alcune sezioni deve passare dietro le silhouette, in altre davanti.
Evita assolutamente il classico schema con titolo centrato, sottotitolo, due pulsanti e fotografia di sfondo ripetuto in ogni sezione.
Stile generale

* Cinematografico.
* Sportivo premium.
* Tecnologico.
* Essenziale.
* Editoriale.
* Fotorealistico.
* Immersivo.
* Preciso.
* Contemporaneo.

Evita estetiche gaming, cyberpunk, fantascienza eccessiva, neon gratuiti, glassmorphism abusato e interfacce da dashboard.
La tecnologia deve essere credibile, elegante e funzionale alla narrazione.
4. ARCHITETTURA DELL’ESPERIENZA
Il sito deve essere composto da cinque macroambienti principali:
01 — MORE THAN SKIN
Identità e immersione.
02 — J-LAB
Tecnologia e ricerca.
03 — RACING & SWIMMING
Prodotti e configurazione tridimensionale.
04 — BEYOND THE POOL
Triathlon e Open Water.
05 — ICON
Atleti, community e Jaked Experience.
A queste cinque macroaree si aggiungono:

* Shop.
* Schede prodotto.
* Store Locator.
* Ricerca.
* Carrello.
* Contatti.
* Footer.

La navigazione commerciale deve essere sempre disponibile.
L’utente non deve essere obbligato a completare l’esperienza immersiva per raggiungere un prodotto.
5. AREA 01 — MORE THAN SKIN
Concept: BREAK THE SURFACE
Tecnologia

* Video fotorealistico scroll-driven.
* GSAP.
* ScrollTrigger.
* WebGL shaders.
* Distorsioni ottiche.
* Compositing multilivello.

Schermata iniziale
Crea una hero fullscreen, 100svh.
L’ambiente è una piscina agonistica monumentale, quasi completamente buia.
Al centro o leggermente spostato verso destra si trova un atleta professionista sul blocco di partenza, con costume tecnico Jaked.
L’atleta è illuminato da una luce blu fredda e da una sottile luce arancione laterale.
La superficie dell’acqua riflette le luci dell’ambiente.
Il logo Jaked è posizionato in alto a sinistra.
La navigazione è minimale.
Sul lato sinistro compare una tipografia monumentale:
MORE
THAN
SKIN.
Sotto:
Technology engineered to become part of the athlete.
CTA principali:

* Explore Jaked
* Shop Performance

Aggiungi un indicatore di scroll elegante, ispirato alle linee delle corsie di una piscina.
Sequenza scroll-driven
La sequenza deve avere una durata cinematografica equivalente a circa 12-15 secondi, controllata dall’avanzamento dello scroll.
Non deve essere un video che parte automaticamente e obbliga l’utente ad aspettare.
Fase 1 — 0%-20%
L’atleta è immobile sul blocco di partenza.
La camera avanza lentamente.
Piccole gocce d’acqua, riflessi e particelle creano profondità.
Il titolo si separa in livelli e si sposta progressivamente dietro il corpo.
Fase 2 — 20%-40%
L’atleta assume la posizione di partenza.
La camera si abbassa verso la superficie dell’acqua.
La tipografia scompare attraverso una maschera fluida.
Fase 3 — 40%-65%
L’atleta si tuffa.
La camera segue il movimento in un unico piano sequenza.
La superficie dell’acqua attraversa completamente lo schermo.
Utilizza rifrazione, distorsione e bolle realistiche.
Fase 4 — 65%-85%
La camera è sott’acqua.
L’atleta avanza con un movimento fluido.
Linee luminose sottili visualizzano artisticamente il movimento dell’acqua intorno al corpo.
Compare il testo:
DESIGNED FOR THE WATER.
ENGINEERED FOR PERFORMANCE.
Fase 5 — 85%-100%
La camera si avvicina al costume.
La superficie del tessuto occupa progressivamente l’intero viewport.
Il tessuto del video si trasforma visivamente in una superficie tridimensionale reale.
Questa è la transizione verso J-LAB.
Il passaggio deve essere progettato come un match cut, con continuità di colore, materiale, scala e illuminazione.
Interazioni aggiuntive

* Distorsione molto leggera dell’acqua al movimento del mouse.
* Riflessi dinamici.
* Profondità multilivello.
* Indicatore di avanzamento della sequenza.
* Possibilità di saltare direttamente allo shop.

Non utilizzare audio automatico. Eventuali effetti sonori devono essere attivabili volontariamente.
6. AREA 02 — J-LAB
Concept: INSIDE THE SECOND SKIN
Questa deve essere la sezione tecnologicamente più impressionante dell’intero sito.
Non utilizzare un video come sostituto dell’interazione.
Realizza un ambiente tridimensionale realmente navigabile.
Tecnologia

* Three.js.
* React Three Fiber.
* WebGL.
* GLSL shaders.
* Materiali PBR.
* Texture ad alta definizione.
* GSAP ScrollTrigger.
* Camera animation.
* Instanced geometry.
* Raycasting.

Ambiente iniziale
Un costume tecnico Jaked tridimensionale fluttua al centro di uno spazio scuro.
Non deve essere indossato da un manichino tradizionale.
Deve mantenere una forma anatomica, come se fosse sostenuto da un corpo invisibile.
L’illuminazione deve evidenziare:

* Texture.
* Cuciture.
* Superfici.
* Geometria.
* Struttura del prodotto.

Sul lato sinistro compare:
J-LAB
ENGINEERING THE SECOND SKIN.
Sul lato destro sono presenti annotazioni tecniche minimali.
Esperienza 3D in cinque fasi
Fase A — Product Anatomy
Il costume ruota lentamente nello spazio.
La camera cambia prospettiva in funzione dello scroll.
L’utente può esplorarlo manualmente.
Hotspot tridimensionali evidenziano le caratteristiche del prodotto.
Fase B — Material Exploration
La camera si avvicina a una zona specifica del costume.
La trama del tessuto diventa visibile.
L’intera scena si trasforma progressivamente in un ambiente microscopico.
La camera entra realmente nella geometria tridimensionale delle fibre.
Fase C — Textile Architecture
Mostra una struttura tridimensionale di fibre intrecciate.
Le fibre si separano e si ricompongono attraverso animazioni geometriche.
L’utente può ruotare il materiale, osservarlo da diverse angolazioni e cambiare il livello di ingrandimento.
La rappresentazione deve essere visivamente sofisticata, non simile a una semplice texture piatta.
Fase D — Water Interaction
Genera gocce tridimensionali che interagiscono visivamente con il materiale.
Utilizza shader, riflessioni e rifrazioni per simulare il comportamento ottico dell’acqua.
L’utente può interagire con le gocce attraverso il mouse o il touch.
Presenta questa esperienza come visualizzazione illustrativa finché non sono disponibili dati scientifici approvati dal brand.
Fase E — Elasticity
La trama del tessuto si deforma progressivamente, mostrando una rappresentazione visiva della sua elasticità.
Le fibre si ricompongono.
La camera arretra e il materiale ritorna a essere il costume completo.
Modalità di esplorazione
Aggiungi un pulsante:
ENTER THE LAB
L’utente può passare dalla modalità narrativa scroll-driven alla modalità interattiva libera.
Prevedi:

* Rotazione manuale.
* Zoom.
* Selezione degli hotspot.
* Cambio delle modalità di visualizzazione.
* Modalità tessuto.
* Modalità wireframe.
* Modalità acqua.
* Modalità prodotto.

Il passaggio tra modalità narrativa e interattiva deve essere fluido e reversibile.
Non inventare percentuali di riduzione dell’attrito, compressione, vantaggio competitivo o prestazioni scientifiche.
Utilizza esclusivamente dati verificati e approvati da Jaked.
7. AREA 03 — RACING & SWIMMING
Concept: PERFORMANCE OBJECTS
Trasforma la presentazione dei prodotti in uno showroom tridimensionale interattivo.
Non creare una semplice griglia e-commerce come esperienza principale.
Tecnologia

* Three.js.
* React Three Fiber.
* GSAP.
* Material switching.
* Dynamic lighting.
* 3D product configurator.
* HTML overlays.

Layout
L’area è divisa in due universi visivi.
JAKED RACING

* Ambiente scuro.
* Illuminazione tecnica.
* Tipografia aggressiva.
* Prodotti agonistici.
* Accenti blu e arancioni.

JAKED SWIMMING

* Ambiente più luminoso.
* Colori dinamici.
* Superfici pulite.
* Maggiore componente lifestyle.
* Comunicazione accessibile e commerciale.

Interazione principale
Al centro dello schermo fluttua un prodotto tridimensionale.
Dietro il prodotto compare il suo nome in tipografia monumentale.
Quando l’utente seleziona un altro prodotto:

* Il prodotto precedente ruota e si allontana.
* Il nuovo prodotto entra nello spazio.
* Lo sfondo cambia colore.
* L’illuminazione si riconfigura.
* La tipografia si trasforma.
* Le informazioni tecniche vengono aggiornate.

Tutto deve avvenire attraverso una transizione continua, senza ricaricamento della pagina.
Configuratore
Implementa:

* Rotazione a 360°.
* Selezione del colore.
* Cambio texture.
* Zoom sui dettagli.
* Hotspot informativi.
* Selezione della taglia.
* Visualizzazione del prezzo.
* CTA per l’acquisto.

Prevedi prodotti appartenenti a categorie differenti:

* Costumi agonistici.
* Costumi da allenamento.
* Occhialini.
* Cuffie.
* Accessori.

Per gli occhialini, prevedi una modalità exploded view in cui le componenti tridimensionali si separano e si ricompongono.
Utilizza soltanto configurazioni coerenti con la reale struttura dei prodotti.
Effetto distintivo
Quando l’utente cambia colore, non modificare semplicemente la texture.
Trasforma l’intero ambiente visivo in funzione della variante selezionata.
Il prodotto deve determinare il colore dello spazio, delle luci, della tipografia e degli elementi grafici.
La sezione deve essere una vera esperienza commerciale, non soltanto un esercizio estetico.
8. AREA 04 — BEYOND THE POOL
Concept: NO LANES. NO LIMITS.
Racconta l’espansione di Jaked oltre il bordo vasca, nel mondo del triathlon e dell’Open Water.
Tecnologia

* Video scroll-driven.
* GSAP ScrollTrigger.
* WebGL transitions.
* Parallasse.
* Image masking.
* Typography animation.

Direzione artistica
Abbandona progressivamente l’ambiente controllato della piscina.
Introduci paesaggi naturali monumentali, mare aperto, luce naturale, asfalto e movimento.
L’esperienza deve comunicare libertà, resistenza e superamento dei propri limiti.
Sequenza narrativa
Realizza una sequenza cinematografica equivalente a circa 15-20 secondi.
WATER
La camera emerge dalle profondità del mare.
Un atleta nuota in acque libere.
L’inquadratura si allarga progressivamente fino a mostrare l’immensità dell’ambiente.
Titolo:
NO LANES.
BIKE
Il movimento circolare delle onde diventa, attraverso un match cut, il movimento della ruota di una bicicletta.
La camera segue un atleta durante una fase di ciclismo.
La tipografia si sviluppa orizzontalmente, seguendo la direzione del movimento.
Titolo:
NO BOUNDARIES.
RUN
La rotazione della ruota si trasforma nel movimento ritmico dei passi di un atleta.
La camera accompagna la corsa attraverso un paesaggio naturale.
Titolo:
NO LIMITS.
Interazione finale
I tre mondi convergono in un’unica composizione editoriale.
L’utente può selezionare:

* Open Water.
* Triathlon.
* Endurance.

Ogni selezione apre la relativa esperienza commerciale o informativa.
Utilizza transizioni coerenti tra video e contenuti HTML.
Non creare un montaggio pubblicitario generico composto da clip scollegate.
9. AREA 05 — ICON
Concept: THE HUMAN SIDE OF PERFORMANCE
Questa sezione deve riportare l’intera esperienza alla dimensione umana.
La tecnologia esiste per gli atleti.
Tecnologia

* GSAP.
* ScrollTrigger.
* CSS 3D transforms.
* Parallasse multilivello.
* Effetti 2.5D.
* Image masks.
* Transizioni editoriali.

Atleti
Prevedi la presentazione degli atleti ICON indicati nella documentazione aziendale:

* Carolina Marcialis.
* Domenico Acerenza.
* Giulio Molinari.
* Fabio Scozzoli.

Utilizza fotografie ufficiali autorizzate.
Non generare volti artificiali che possano essere scambiati per fotografie autentiche degli atleti.
Esperienza visiva
Ogni atleta occupa quasi interamente il viewport.
Il nome appare in dimensioni monumentali dietro la silhouette.
Crea tre livelli di profondità:

1. Background ambientale.
2. Tipografia e grafica.
3. Atleta scontornato.

Il movimento del mouse genera una parallasse controllata tra i livelli.
Scrollando, l’atleta precedente lascia spazio al successivo attraverso una transizione editoriale.
Ogni atleta dispone di:

* Nome.
* Disciplina.
* Biografia.
* Risultati verificati.
* Citazioni autorizzate.
* Prodotti associati.
* Eventuali contenuti video.

Jaked Experience
Integra una sottosezione dedicata a:

* Community.
* Formazione.
* Eventi.
* Giovani talenti.
* Cultura sportiva.
* Esperienze dentro e fuori dall’acqua.

Utilizza un layout fotografico editoriale, con composizioni dinamiche e transizioni GSAP.
Non trasformare questa sezione in una semplice griglia di notizie.
10. SISTEMA DI TRANSIZIONI
Il sito deve essere percepito come un unico viaggio, non come cinque landing page incollate insieme.
Progetta cinque transizioni distintive:
MORE THAN SKIN → J-LAB
Zoom nel tessuto del costume.
Passaggio dal video fotorealistico alla geometria tridimensionale reale.
J-LAB → RACING & SWIMMING
Le fibre si ricompongono formando il prodotto.
L’ambiente microscopico diventa uno showroom.
RACING & SWIMMING → BEYOND THE POOL
Una superficie riflettente del prodotto si trasforma nella superficie del mare.
BEYOND THE POOL → ICON
Il movimento cinematografico rallenta.
La silhouette dell’atleta diventa una composizione fotografica editoriale.
ICON → SHOP / FOOTER
La tipografia monumentale si ricompone in un layout commerciale pulito.
Non utilizzare fade-in standard come principale sistema di transizione.
Ogni passaggio deve avere una motivazione visiva e narrativa.
11. NAVIGAZIONE E INTERFACCIA
Crea un header premium e minimale.
Logo Jaked a sinistra.
Navigazione:

* Racing
* Swimming
* J-LAB
* Endurance
* ICON

A destra:

* Search.
* Account.
* Shopping Bag.
* Language selector.

L’header deve adattarsi cromaticamente all’ambiente attraversato.
Prevedi una navigazione laterale discreta con cinque indicatori numerati.
L’indicatore deve richiamare visivamente le corsie di una piscina.
Il menu fullscreen deve essere un’esperienza progettata, con tipografia monumentale, immagini contestuali e animazioni fluide.
L’utente deve poter raggiungere direttamente ogni macroarea.
12. MOTION DESIGN SYSTEM
Definisci un sistema di animazioni coerente per tutto il progetto.
Utilizza:

* GSAP timelines.
* ScrollTrigger.
* Scroll scrubbing.
* Pinned sections.
* Camera choreography.
* Text masking.
* Stagger controllati.
* Morphing.
* Shader transitions.
* Image displacement.
* Depth parallax.
* Product rotation.
* Microinterazioni.

Ogni animazione deve avere uno scopo.
Non animare indiscriminatamente tutti gli elementi.
Alterna momenti di forte impatto a momenti di calma visiva.
Evita scroll hijacking, ritardi artificiali e animazioni che impediscono la navigazione.
Lo scroll deve essere naturale, preciso e reversibile.
Le animazioni devono funzionare correttamente anche quando l’utente torna indietro.
13. STACK TECNOLOGICO
Utilizza:

* Next.js.
* React.
* TypeScript.
* Three.js.
* React Three Fiber.
* Drei.
* GSAP.
* ScrollTrigger.
* GLSL.
* Tailwind CSS.
* Lenis, soltanto se migliora realmente l’esperienza senza compromettere accessibilità e navigazione.
* GLTF / GLB.
* Draco compression.
* KTX2 / Basis texture compression.

Organizza il codice in componenti riutilizzabili e ambienti indipendenti.
Struttura indicativa:

* components/layout
* components/navigation
* components/motion
* components/webgl
* components/product
* scenes/hero
* scenes/jlab
* scenes/showroom
* scenes/endurance
* scenes/icon
* hooks
* shaders
* data
* assets
* lib

Utilizza caricamento dinamico delle scene tridimensionali.
Evita di mantenere contemporaneamente attivi più renderer WebGL non necessari.
Sospendi o disattiva il rendering delle scene non visibili.
Implementa una gestione centralizzata delle risorse e delle animazioni.
14. ASSET STRATEGY
Prima di sviluppare, definisci tutti gli asset necessari.
Asset video

* Hero: atleta, blocco di partenza, tuffo, sequenza sott’acqua, macro del costume.
* Endurance: Open Water, ciclismo, corsa.

Per ogni sequenza definisci:

* Storyboard.
* Frame iniziale.
* Frame finale.
* Movimento della camera.
* Durata.
* Illuminazione.
* Palette.
* Transizioni.
* Prompt per la generazione video.

Prevedi video ottimizzati per lo scrubbing e valuta sequenze di immagini compresse quando garantiscono un controllo più preciso e prestazioni migliori.
Asset tridimensionali

* Costume agonistico.
* Costume da allenamento.
* Occhialini.
* Cuffia.
* Tessuto microscopico.
* Fibre intrecciate.
* Gocce d’acqua.
* Componenti tecniche.

Per ogni modello definisci:

* Geometria.
* Materiali.
* Texture.
* Livello di dettaglio.
* Animazioni.
* Varianti.
* Interazioni.
* Formato di esportazione.

Se non sono disponibili modelli ufficiali, crea prototipi dimostrativi procedurali o asset provvisori chiaramente identificati.
Non sostituire le esperienze 3D richieste con immagini statiche o video.
Asset fotografici

* Atleti ICON.
* Campagne ufficiali.
* Prodotti.
* Community.
* Eventi.
* Jaked Experience.

Crea un asset manifest centralizzato per consentire la sostituzione dei materiali provvisori senza modificare il codice delle scene.
15. MOBILE EXPERIENCE
Non limitarti a rendere responsive il sito desktop.
Progetta un’esperienza mobile dedicata.
Sul mobile:

* Utilizza composizioni verticali.
* Ottimizza le sequenze video per il formato dello schermo.
* Riduci la complessità delle scene 3D.
* Mantieni le interazioni principali attraverso il touch.
* Evita effetti che dipendono esclusivamente dall’hover.
* Riduci le sezioni pinned eccessivamente lunghe.
* Mantieni lo shop facilmente accessibile.
* Adatta tipografia e navigazione.
* Utilizza asset a risoluzione adeguata al dispositivo.

L’esperienza mobile deve conservare l’effetto WOW senza compromettere fluidità e usabilità.
16. PERFORMANCE E ACCESSIBILITÀ
La qualità visiva non deve distruggere le prestazioni.
Implementa:

* Lazy loading.
* Dynamic imports.
* Adaptive device pixel ratio.
* Texture compression.
* Video compression.
* Progressive asset loading.
* Level of detail.
* GPU resource disposal.
* Fallback per dispositivi senza WebGL.
* Reduced motion.
* Navigazione da tastiera.
* Contrasto adeguato.
* Testi HTML accessibili e indicizzabili.

Obiettivi prestazionali:

* LCP inferiore a 2,5 secondi, dove tecnicamente raggiungibile.
* CLS inferiore a 0,1.
* INP inferiore a 200 ms.
* Animazioni fluide sui dispositivi compatibili.
* Degradazione progressiva sui dispositivi meno potenti.
* Accessibilità WCAG 2.2 AA.

La prima schermata deve essere disponibile rapidamente, anche mentre vengono caricati gli asset delle sezioni successive.
Non mostrare un preloader lungo e inutile.
17. ELEMENTI ASSOLUTAMENTE DA EVITARE
Non creare:

* Un normale template e-commerce.
* Una successione di hero tutte uguali.
* Una landing page composta soltanto da video.
* Prodotti 3D che ruotano senza alcuna funzione narrativa.
* Animazioni GSAP standard ripetute ovunque.
* Card arrotondate generiche.
* Interfacce da startup SaaS.
* Effetti neon eccessivi.
* Particelle decorative prive di significato.
* Gradienti casuali.
* Esplosioni spettacolari ma incoerenti.
* Testi generici sulla passione per lo sport.
* Dati scientifici inventati.
* Funzionalità simulate presentate come realmente operative.
* Pulsanti non funzionanti.
* Animazioni che compromettono l’acquisto.

Ogni elemento deve avere una funzione estetica, narrativa, tecnologica o commerciale.
18. PROCESSO DI SVILUPPO
Non iniziare immediatamente a scrivere componenti casuali.
Procedi in questo ordine.
Fase 1 — Creative Direction
Definisci:

* Concept definitivo.
* Design system.
* Palette.
* Tipografia.
* Griglia.
* Composizione.
* Motion language.
* Navigazione.
* Identità delle cinque macroaree.

Fase 2 — Storyboard
Produci uno storyboard dettagliato di almeno 25 frame complessivi.
Cinque frame principali per ciascuna macroarea.
Per ogni frame specifica:

* Composizione.
* Posizione della camera.
* Elementi visibili.
* Testi.
* Interazioni.
* Tecnologia utilizzata.
* Stato iniziale.
* Stato finale.
* Transizione successiva.

Distingui chiaramente video, 3D reale, elementi HTML e animazioni GSAP.
Fase 3 — Asset Manifest
Elenca tutti gli asset necessari, specificando quelli disponibili, quelli da generare e quelli provvisori.
Fase 4 — Implementation
Sviluppa tutte e cinque le macroaree.
Non fermarti alla hero.
Implementa almeno due ambienti tridimensionali realmente funzionanti:

1. J-LAB Interactive.
2. Product Showroom.

Implementa le due esperienze cinematografiche e la sezione editoriale ICON.
Fase 5 — Integration
Collega le cinque macroaree attraverso le transizioni previste.
Implementa navigazione, CTA, menu, interazioni e flusso commerciale dimostrativo.
Fase 6 — Quality Assurance
Verifica:

* Desktop.
* Tablet.
* Mobile.
* Chrome.
* Safari.
* Firefox.
* Scroll avanti e indietro.
* Prestazioni.
* Consumo di memoria.
* Errori WebGL.
* Accessibilità.
* Funzionamento delle interazioni.
* Assenza di overflow.
* Assenza di elementi sovrapposti involontariamente.

Correggi i problemi prima di considerare il progetto completato.
19. CRITERI DI ACCETTAZIONE
Il progetto può essere considerato completato soltanto quando:

* Le cinque macroaree sono presenti e funzionanti.
* La direzione artistica è coerente con Jaked.
* Le due esperienze 3D sono realmente interattive.
* L’utente può ruotare, esplorare e configurare i prodotti.
* Le transizioni tra gli ambienti sono fluide.
* La navigazione è sempre accessibile.
* La versione mobile è stata progettata e testata.
* Gli asset provvisori sono chiaramente documentati.
* Nessun dato tecnico non verificato viene presentato come reale.
* L’esperienza commerciale non viene sacrificata a favore delle animazioni.

20. RISULTATO FINALE ATTESO
Voglio un sito che, nei primi dieci secondi, comunichi immediatamente che Jaked non è un normale marchio di abbigliamento sportivo.
Voglio che l’utente possa:

* Immergersi nell’acqua.
* Entrare nella struttura del tessuto.
* Esplorare la tecnologia.
* Interagire con prodotti tridimensionali.
* Scoprire il mondo endurance.
* Conoscere gli atleti.
* Acquistare i prodotti.

Non voglio cinque sezioni animate.
Voglio cinque mondi digitali collegati da un’unica narrazione.
Il sito deve essere spettacolare senza diventare caotico, tecnologico senza sembrare artificiale, commerciale senza perdere la propria identità premium.
Il principio guida dell’intero progetto è:
MORE THAN A WEBSITE.
MORE THAN A PRODUCT.
MORE THAN SKIN.
Inizia ora dalla progettazione dell’intera esperienza e procedi fino alla realizzazione della demo funzionante. Non limitarti a descrivere il progetto: implementalo.
```

## Dati del progetto

- **Brand**: Jaked
- **Settore** (`sector` in `sites.json`): `sport` (nuoto, acque libere, triathlon)
- **Sito ufficiale**: https://www.jaked.com/ (non raggiungibile dal container: rete bloccata)
- **Pubblico / obiettivo**: nuotatori agonisti, triatleti, praticanti; dimostrare che Jaked è un brand tecnologico, non solo di costumi.
- **Materiali forniti**: presentazione PDF del committente (logo, palette, foto atleti ICON, foto Racing/Swimming/J-LAB/Endurance/Experience).
  Estratti in `raw/jaked/` e, ottimizzati, in `sites/jaked/media/official/`. Logo ricavato dal PDF (pag. 1), solo scontornato.
- **Informazioni verificate** (dal PDF del committente, citate in modo fedele):
  - "Jaked è una piattaforma tecnologica dedicata agli sport acquatici e alla performance. Attraverso ricerca proprietaria,
    sviluppo di materiali innovativi e collaborazione con gli atleti, trasforma la scienza in vantaggio competitivo."
  - "Dal nuoto agonistico al triathlon, Jaked unisce innovazione, cultura sportiva e benessere per creare prodotti che diventano
    una naturale estensione del corpo." · Claim: "MORE THAN SKIN — Technology engineered to become part of the athlete."
  - Valori: Innovazione, Performance, Atleti Icon, Cultura sportiva, Community, Benessere attivo.
  - Nuoto: "eccellenza tecnica, materiali evoluti, design innovativo · continua sperimentazione e sviluppo tecnologico ·
    massima vestibilità e durata nel tempo". "L'innovazione non è episodica, ma strutturale e continua."
  - Jaked Racing "cuore competitivo del brand" (nuoto, acque libere, triathlon, pallanuoto); Jaked Swimming "anima commerciale
    del brand" (piscine, palestre, centri sportivi).
  - J-LAB: "piattaforma interna a Jaked dedicata alla ricerca, sviluppo e validazione dei materiali". Integra: ingegneria tessile
    avanzata, tecno tessuti bi-elastici, test idrodinamici e meccanici. "J-LAB trasforma l'innovazione in know-how proprietario."
  - Triathlon & Openwater: "estensione naturale del DNA Performance".
  - ICON Team: Carolina Marcialis, Domenico Acerenza, Giulio Molinari, Fabio Scozzoli. "Atleti d'élite che incarnano l'eccellenza
    della performance ed una forte visibilità globale."
  - Jaked Experience (con Nuotopiù): "Per Jaked, lo sport è cultura, crescita e condivisione."
  - Store Italia: 6 diretti (Milano C.so Vercelli, Napoli Via Scarlatti, San Giuliano M.se, Bologna, Ferrara, Bolzano),
    5 affiliati (Roma, Ostia, Camaiore, Genova, Livigno), 1 outlet (Valdichiana Village), corner Miriade (Corridonia, Vibo Valentia).
  - I dati di fatturato del PDF sono riservati: **non** vanno sul sito.

## Deroghe e decisioni (dichiarate)

1. **Stack**: il prompt chiede Next.js/React/R3F/TypeScript/Tailwind. Le regole fisse della repo (`CLAUDE.md`) impongono
   HTML/CSS/JS statici senza build step, pubblicabili da soli su Netlify. Si usa quindi lo **stesso modello architetturale
   in ES modules nativi**: `components/`, `scenes/`, `shaders/`, `data/`, `lib/`, scene caricate con `import()` dinamico,
   **un solo renderer WebGL** condiviso tra le scene, render sospeso fuori viewport, `dispose()` delle risorse.
   La migrazione a Next.js + R3F è diretta (ogni scena è già un modulo con `mount/update/unmount`).
2. **Modelli 3D**: nessun GLB ufficiale disponibile → **prototipi procedurali** (Three.js, solo codice), dichiarati in UI
   ("Modello 3D dimostrativo") e nel manifest `data/manifest.js`. Sostituibili con GLB/Draco/KTX2 senza toccare le scene.
3. **Prodotti, prezzi, taglie**: lo showroom mostra **solo gli 8 prodotti della presentazione**, ciascuno abbinato a un
   articolo reale di jaked.com (feed pubblico `https://jaked.com/products.json`, letto l'8 dicembre 2026): nome, prezzo di
   listino, colori, taglie e link alla scheda sono quelli del negozio. Il resto del catalogo non entra nella landing.
   Le tinte a schermo (`hex`) e gli ambienti dello showroom sono scelte di regia. La scelta della texture è tolta dalla
   scheda, perché gli articoli reali non la offrono come variante. Il carrello è un **carrello dimostrativo** dichiarato
   come tale (nessun pagamento, nessun dato raccolto); il checkout rimanda a jaked.com.
4. **Dati tecnici J-LAB**: nessuna percentuale o prestazione. Le annotazioni riportano solo le frasi del PDF; le fasi acqua ed
   elasticità sono etichettate "Visualizzazione illustrativa".
5. **Atleti ICON**: solo la foto ufficiale di gruppo del PDF (scontornata per livelli). Nessun volto generato. Bio, risultati e
   citazioni non sono forniti: campi segnaposto dichiarati "In approvazione Jaked".
6. **Video**: atleti generati anonimi (cuffia e occhialini, volto non riconoscibile), nessun logo nei frame.

## Concept

- **Idea portante**: un unico viaggio in profondità e ritorno — superficie → acqua → tessuto → fibra → prodotto → mare aperto → persona.
  Ogni passaggio è un match cut (stesso colore, stessa scala, stessa luce) e non una dissolvenza.
- **Prodotto eroe**: il costume tecnico (kneeskin) — "seconda pelle".
- **Processo raccontato dallo scroll**: il tuffo e la discesa nella struttura del materiale, poi la risalita verso l'atleta.
- **Particelle**: gocce in superficie e microbolle sott'acqua (hero), fibre instanziate e gocce a trasmissione (J-LAB). Mai decorative.
- **Morphing**: la trama del tessuto si scompone in fibre 3D e si ricompone nel costume; le fibre diventano il prodotto dello showroom.
- **Palette e font**: palette del prompt; Big Shoulders Display (titoli), Manrope (testi/UI), JetBrains Mono (dati J-LAB).
- **Call to action**: sì. Header sempre con Shop + Bag; hero "Explore Jaked" / "Shop Performance"; configuratore "Acquista su
  jaked.com"; endurance tre ingressi; finale shop + store locator + contatti.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste**:
  - `hero-a` — piscina agonistica buia monumentale, atleta anonimo (cuffia, occhialini, costume tecnico navy con sottili profili
    arancioni, nessun logo) sul blocco di partenza, leggermente a destra; luce blu fredda + rim arancione laterale; acqua che
    riflette; la camera avanza lenta e si abbassa verso la superficie mentre l'atleta prende la posizione di partenza. ~8 s.
  - `hero-b` — continua dall'ultimo fotogramma di `hero-a`: l'atleta si tuffa, la camera lo segue e attraversa la superficie
    dell'acqua, entra sott'acqua tra bolle e rifrazioni, l'atleta scivola in streamline. ~8 s.
  - `hero-c` — continua dall'ultimo fotogramma di `hero-b`: sott'acqua, la camera si avvicina al fianco dell'atleta fino a
    riempire il quadro con la trama del tessuto navy del costume (macro). ~6 s. L'ultimo fotogramma è il match cut verso il 3D.
  - `end-water` — mare aperto: la camera risale dalle profondità blu, attraversa la superficie, un atleta nuota a crawl in
    muta, la camera si alza e allarga fino a mostrare l'immensità del mare e della costa. Luce naturale del mattino. ~8 s.
  - `end-bike` — strada costiera: primo piano della ruota di una bici da triathlon che gira, la camera carrella di lato e si
    allarga sull'atleta che pedala. Luce dorata. ~7 s.
  - `end-run` — sentiero/strada naturale: carrello basso sui passi ritmici di un runner, la camera sale e accompagna la corsa
    nel paesaggio. ~7 s.
- **Piano sequenza**: ogni clip è un'unica ripresa continua. Le tre clip hero formano una catena (ognuna parte dall'ultimo
  fotogramma reale della precedente). Le tre clip endurance sono tre mondi distinti per scelta di concept (acqua, bici, corsa):
  i **match cut** onda → ruota → passi si fanno in WebGL/HTML (maschere circolari e wipe direzionali), mai dentro il video.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` nella tabella.
- **Nessun testo nei frame**.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero-a | piscina buia, atleta sul blocco | keyframe gpt_image_2_6_flare (blocchi/costume senza marchi, spazio scuro a sinistra) → MAGI-2: dolly lento in avanti e in basso, l'atleta si piega nella posizione di partenza | 8,1 s | 20 (+2,25 keyframe) | OK (nessun taglio/salto/dissolvenza) | `media/hero-a.mp4`, `-mobile.mp4`, `-poster.jpg` |
| hero-b | tuffo → sott'acqua | start = ultimo frame reale di hero-a; tuffo, camera che attraversa la superficie, streamline tra le bolle. v1 scartata (corpo che si avvita in modo non fisico); v2 tagliata a 6,0 s perché dopo 6,4 s compare una scritta sul fianco del costume | 6,0 s | 40 (v1 + v2) | salti segnalati 2,5-3,4 s = schizzi e passaggio fisico della camera sotto la superficie, verificati fotogramma per fotogramma: nessun taglio | `media/hero-b.mp4`, `-mobile.mp4`, `-poster.jpg` |
| hero-c | push-in macro sul tessuto | start = ultimo frame reale di hero-b (trim), end = keyframe macro del tessuto navy con caustiche (stessa luce); push-in continuo fino al tessuto a pieno quadro | 6,2 s | 15 (+2,25 keyframe) | OK sul render; sul file finale un picco isolato a 3,5 s (YDIF 9,3 contro 7,1) dovuto al passaggio 25→24 fps, ripresa continua al controllo visivo | `media/hero-c.mp4`, `-mobile.mp4`, `-poster.jpg`, `hero-c-last.jpg` |
| end-water | mare aperto, risalita | keyframe dal basso verso la superficie → camera che risale, attraversa la superficie dietro al triatleta in muta nera e si allarga su mare e costa. v1 scartata (etichetta bianca sulla muta) | 8,1 s | 40 (v1 + v2) (+2,25 keyframe) | salti segnalati 2,6-2,8 s = attraversamento fisico della superficie (velo d'acqua sull'obiettivo), nessun taglio | `media/end-water.mp4`, `-mobile.mp4`, `-poster.jpg` |
| end-bike | strada costiera, luce dorata | keyframe ruota posteriore in carbonio senza marchi → carrello laterale che si allarga sull'atleta in posizione aero. v1 scartata (piccole etichette sui pantaloncini) | 7,1 s | 35 (v1 + v2) (+2,25 keyframe) | OK | `media/end-bike.mp4`, `-mobile.mp4`, `-poster.jpg` |
| end-run | sentiero mediterraneo | keyframe passi a terra → carrello basso che sale e accompagna il runner verso il mare. Tagliati i primi 0,92 s (la scarpa si girava in modo non fisico) | 6,2 s | 17,5 (+2,25 keyframe) | OK | `media/end-run.mp4`, `-mobile.mp4`, `-poster.jpg` |

Crediti totali spesi: **182** (6 immagini gpt_image_2_6_flare + 9 render MAGI-2, di cui 3 scartati). Tutti i video sono ricodificati
all-intra (`scripts/encode-scrub.sh`, 1280 px e 960 px mobile, 24 fps; le versioni mobile sono state ricodificate da 720 a 960 px perché in verticale si usa solo una fascia del fotogramma). Portfolio: `media/thumb.jpg` (900×1125, da hero-a) e
`media/preview.mp4` (4,4 s del tuffo di hero-b, 720 px).

## Storyboard

Vedi `STORYBOARD.md` (25 frame, 5 per macroarea) e `ASSETS.md` (asset manifest).

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame): hero (3 clip) e Beyond the Pool (3 clip), all-intra
- [x] Scena Three.js narrativa con camera movement: J-LAB (zoom-out dal tessuto, orbita, ingresso nella trama), showroom, match cut
- [x] Parallax multilivello (≥ 3 piani): titolo hero su tre piani di profondità; ICON con fondale, nomi e team (scroll + puntatore)
- [x] Morphing: costume → fibre → trama → costume; prodotto che si dissolve e si ricompone nello showroom
- [x] Transizioni non banali tra le scene: cinque, tutte diverse (vedi `STORYBOARD.md`)
- [x] Reveal tipografici: righe in maschera, maschera fluida, tipografia che si ricompone nello Shop
- [x] Almeno una sezione pinned: cinque
- [x] Illuminazione dinamica e profondità: luci dello showroom guidate dalla variante, rim arancio, fondale per scena
- [x] Effetti particellari: gocce e bolle nell'hero, gocce interattive in J-LAB
- [x] Microinterazioni: cursore, bottoni magnetici, hotspot, gocce respinte dal puntatore, increspatura del video al passaggio del mouse
- [x] Fallback senza WebGL (immagini ufficiali e video DOM), `prefers-reduced-motion`, DPR adattivo, render sospeso fuori sezione
- [x] Caricamento: scene con `import()` quando ci si avvicina, video della sequenza successiva precaricati, mobile a 960 px
- [x] Loading con progresso reale (font, poster, buffer video, scena WebGL, musica a byte), uscita a tende con onda
- [x] Intro d'ingresso: anello d'urto e increspature sul video hero, reveal del titolo, scroll sbloccato a fine intro
- [x] Musica in loop (ElevenLabs, 20 s senza giunture, -18 LUFS) solo su scelta: "Entra con il suono" o bottone in header
- [x] J-LAB leggibile: barra A–E a segmenti cliccabili, lettera e nome della fase in grande, camera diversa per ogni fase
- [x] Store locator con mappa dell'Italia a particelle (Natural Earth) che si compone entrando, pin collegati a lista e filtri
- [x] Contatti con ingresso GSAP: pannello che si apre, lettere che cadono, MORE THAN SKIN. che si riempie
- [x] Endurance: acqua → bici e bici → corsa con la stessa panoramica a frusta
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=jaked`: PASS desktop e mobile)
- [x] Screenshot desktop e mobile controllati per ogni fase dei pin, più overlay, configuratore, ENTER THE LAB e fallback
- [ ] 60 FPS da misurare su GPU reale (il container rende con SwiftShader, senza GPU)
- [x] Prodotti dello showroom con nomi, prezzi, colori, taglie e link reali da jaked.com (8 dicembre 2026)
- [ ] Dati ufficiali ancora mancanti: GLB, ritratti ICON (vedi `ASSETS.md`, sezione "Da ricevere da Jaked")

## Stato e note

- Stato: demo funzionante, pubblicata su Netlify l'8 dicembre 2026 (`sites.json`: `live`, progetto `jaked-3d-concept`).
- URL: https://jaked-3d-concept.netlify.app (deploy `ready`; test remoto non eseguibile dal container, che blocca `netlify.app`).
- Autovalutazione (0–10, severa):
  - Narrazione e transizioni: 8,5. Il viaggio superficie → tessuto → prodotto → mare → persone regge; i match cut sono veri passaggi di scala.
  - Qualità 3D: 7. I modelli procedurali sono credibili come prototipi ma non valgono un GLB fotogrammetrico; le gocce
    a trasmissione vanno verificate su GPU reale.
  - Video: 8. Piano sequenza pulito; hero-a ha poco movimento di camera, compensato con una spinta in WebGL.
  - UI e commercio: 8. Tutti i bottoni funzionano (borsa con totale indicativo, store locator con indicazioni, ricerca);
    gli 8 prodotti hanno nomi, prezzi e link reali. Le foto prodotto ufficiali non sono raggiungibili dal container.
  - Mobile: 7,5. Composizioni dedicate; lo showroom su telefono resta denso (scheda + prodotto + rail).
  - Contenuti verificati: 9. Nessun dato inventato; i vuoti sono dichiarati.
- Prossimi passi: GLB ufficiali, foto prodotto ufficiali, misura FPS su dispositivi reali, riallineare prezzi e
  colori a jaked.com prima della pubblicazione (cambiano con le stagioni).
