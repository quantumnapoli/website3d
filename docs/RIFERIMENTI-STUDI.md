# Riferimenti: effetti dei 5 studi di punta

Analisi del 5 dicembre 2026 dei siti di Active Theory, Immersive Garden, Locomotive, Resn e Unseen Studio.
Serve a scegliere gli effetti per i concept dei siti della repo: **si studia il metodo, non si copia il sito**.

**Demo pronte:** la maggior parte di questi effetti è riprodotta in `docs/gsap/051–086` (codice originale, tabella in
`docs/gsap/README.md`, colonna «Rif.» = codici qui sotto) e si sfoglia nel sito catalogo `docs/gsap/index.html`.

## Come leggere questo documento

- **Limite della fonte.** La rete del container non apre questi domini, né i siti degli studi né Awwwards, CommArts o Codrops.
  Per questo l'analisi si basa su fonti secondarie: case study ufficiali su Awwwards (lo studio racconta il proprio sito),
  schede CommArts, CSSDA, FWA e One Page Love, più due analisi di terzi del codice di Immersive Garden pubblicate su GitHub.
  Non ho guardato il codice né gli shader dei siti.
- **Grado di certezza.**
  - **V** = lo descrive lo studio o una fonte autorevole.
  - **D** = dedotto, oppure preso da una fonte debole o da un'analisi di terzi non confermata.
- **Input** = cosa attiva l'effetto: `scroll`, `wheel`, `mouse`, `hover`, `click`, `hold` (tenere premuto), `drag`,
  `touch`, `tempo`, `rete`, `testo`.
- **Catalogo** = effetto simile già presente in `docs/gsap/` (numero), oppure `—` se va scritto da zero.

---

## 1. Active Theory, esperienze WebGL e ambienti immersivi

Versione V6, Awwwards SOTD e SOTM febbraio 2024. Stack: framework proprietario **Hydra**, con un motore 3D che
sostituisce three.js e un editor di scene; codice state-based; mesh Draco (D).

| # | Effetto | Dove | Tecnica | Input | Cert. | Catalogo |
|---|---|---|---|---|---|---|
| AT1 | Tubi colorati generati dal cursore, condivisi in tempo reale con gli altri visitatori (multiplayer) | testata e fondo pagina | geometria a tubo WebGL su scia di punti, sincronizzazione via rete (D) | mouse, touch, rete | V | — |
| AT2 | Navigazione a "pillola" che reagisce alla velocità di scroll | nav fissa | velocità di scroll applicata alla deformazione della pillola (D) | scroll, wheel | V | ~019 |
| AT3 | Chat AI che guida la navigazione: domande suggerite, filtro dei lavori, porta al progetto | interfaccia principale | LLM e routing della scena | testo, click | V | — |
| AT4 | Ambiente 3D a tutto schermo con camera guidata dallo scroll | tutto il sito | WebGL, Hydra | scroll | V | — |
| AT5 | Estetica liquida e cromatica con "nuovi metodi di rendering" | scena | shader custom con superfici liquide o rifrangenti (D) | tempo, mouse | D | — |
| AT6 | Particelle in tempo reale | scena | GPU particles; nei progetti dello studio la simulazione gira in WebWorker con Float32Array (D) | tempo | V | — |
| AT7 | Interfaccia HTML monocromatica sopra un mondo 3D a colori | layout | il colore sta tutto nel WebGL | — | D | — |
| AT8 | Livello di testo nascosto sotto lo stage WebGL, per accessibilità e SEO | DOM | HTML semantico parallelo | — | D | — |

Versioni precedenti, come metodo:
- **V5 (2019):** otto ambienti 3D tra cui passare, con un grande schermo centrale che riproduce i video dei lavori e transizioni da scena a scena.
- **V4 (2018):** corsa infinita in un vicolo al neon, fatto di cinque moduli che si ripetono, con i lavori su schermi traslucidi. Il **colore della scena segue il colore medio del fotogramma video**. Awwwards cita anche un menu tipografico interattivo.

## 2. Immersive Garden, cinematografia e transizioni

Versione 2025, Awwwards SOTD 7/1/2025 e SOTM gennaio 2025. Stack (V): Nuxt/Vue, three.js, Blender, Houdini e ZBrush,
texture KTX2 con channel packing, pipeline gltf-transform. Dettagli dal bundle (D): three r151, GSAP 3.12.5 **senza
ScrollTrigger**, Lenis, Lottie; nessuna `@keyframes`, tutto il motion è in JS.

| # | Effetto | Dove | Tecnica | Input | Cert. | Catalogo |
|---|---|---|---|---|---|---|
| IG1 | Bassorilievo in gesso, con fiori e uccelli, rivelato dalla scia del mouse; da fermo parte uno sweep automatico | hero | flowmap GPU (dissipazione ~0.95) che spinge il rilievo nel vertex shader e mescola due texture baked; tinta cromatica sui bordi ricavata dalle normali | mouse, tempo | V concept / D tecnica | — |
| IG2 | Il rilievo scorre in verticale e mostra creature diverse; la camera resta quasi ferma (fov 30) | hero | si muovono gli oggetti, non la camera | scroll | D | — |
| IG3 | Parallasse di logo, motto e "scroll down" | hero | `translateY(scrollY*0.2)` | scroll | D | (motore) |
| IG4 | Loader con logo SVG a maschera che scorre, percentuale con barra, uscita in fade con puntini sfalsati e scroll bloccato fino alla fine | loader | GSAP, 2,5 s quart.out | tempo | D | — |
| IG5 | Smooth scroll: Lenis `lerp 0.05` su desktop, scroll nativo su mobile | globale | Lenis | scroll | D | (motore) |
| IG6 | **Rapid Scroll**: con uno scroll veloce l'interfaccia sparisce e compare una scia di ~120 puntini mossi dalla velocità | globale | velocità di Lenis, punti animati | scroll veloce | V elemento / D tecnica | — |
| IG7 | Lista progetti: piani WebGL agganciati agli slot del DOM, che **si piegano con la velocità di scroll** | home | mesh sincronizzate al DOM, curvatura quadratica nel vertex shader | scroll | V elemento / D tecnica | ~019 |
| IG8 | Hover sul progetto: il piano rimpicciolisce, si scurisce, prende un bordo e il cursore mostra "View project" | lista | uniform dello shader | hover | D | — |
| IG9 | Modelli GLB (gioielli) che si inclinano con lo scroll e ruotano piano da fermi | lista | render target trasparente | scroll, tempo | D | — |
| IG10 | Reveal: media in fade (1,9 s), paragrafi spezzati per carattere con opacità sfalsata, righe che salgono | sezioni | IntersectionObserver e GSAP | scroll | D | 005, 006 |
| IG11 | Cursore a tre puntini (uno immediato, due in lerp) con etichette contestuali e inversione del colore sui fondi scuri | globale | JS | mouse | D | — |
| IG12 | Menu con **numeri romani in 3D** per sezione e transizione d'apertura dedicata | menu | WebGL | click | V | — |
| IG13 | Transizione tra pagine con crossfade sobrio (0,7 s), la nuova pagina entra sopra la vecchia | routing | Nuxt `<NuxtPage>` | click | D | — |
| IG14 | Sezione **"Backstage"** nascosta in ogni case study: dietro le quinte, micro-interazioni, easter egg | pagina progetto | — | click | V | — |
| IG15 | Footer WebGL: il rilievo grigio sfuma in un giardino scuro con la stessa scia del mouse; variante DOM sui dispositivi deboli | footer | GLB e flowmap | mouse, scroll | D | — |
| IG16 | Micro-interazioni: sottolineatura che si ritrae da destra (scaleX), icona Lottie in crossfade | link e bottoni | CSS/JS e Lottie | hover | D | — |
| IG17 | Audio opzionale, muto di default, interruttore disegnato in un piccolo canvas Three.js | UI | — | click | D | — |

Linguaggio visivo: due colori (#E8E8E8 / #030303), titoli serif PSTimes, testo corrente in Helvetica Neue.

## 3. Locomotive, tipografia e scroll

Versione 2023 "Reinventing Locomotive", Awwwards SOTM marzo 2023 e CSSDA WOTD. Stack (V): locomotive-scroll,
Three.js, GSAP, modularJS/modularLoad, CMS Charcoal. Filosofia dichiarata: **più leggero, niente gadget di troppo**.

| # | Effetto | Dove | Tecnica | Input | Cert. | Catalogo |
|---|---|---|---|---|---|---|
| LO1 | **Letter shuffle**: il testo cambia rimescolando le lettere | transizioni, testi | JS custom | tempo, hover (D) | V | 046 |
| LO2 | **Pixel lazy loader**: le immagini compaiono partendo da pixel grossi che si affinano | lista e dettaglio progetti | canvas/WebGL (D) | scroll (ingresso in vista) | V | — |
| LO3 | **Avatar 3D del team** scansionati con Polycam e animati con Mixamo; idle in loop, click o tap li cambia | pagina agenzia | Three.js, GLB rigged | tempo, click, touch | V | — |
| LO4 | Tipografia protagonista: font su misura **PP Locomotive New** con glifi "inside jokes", serif enorme, hero video a tutto schermo | globale | font custom | — | V | — |
| LO5 | Smooth scroll con inerzia | globale | locomotive-scroll (v5 = Lenis, D) | scroll | V | (motore) |
| LO6 | Miniatura del progetto che compare all'hover sulla voce di lista, con cursore personalizzato | Featured Work | JS | hover | D | 030 |

Versioni 2019–2022 (V, da case study e tag Awwwards):
- slideshow dei progetti in WebGL navigato con lo scroll;
- canvas infinito da trascinare con griglia tipografica ("Drag to explore typography") → 026;
- linea che rimbalza legata al testo;
- drag con inerzia (ThrowProps, oggi InertiaPlugin) → 000, 008;
- modelli 3D animati allo scroll;
- transizioni di pagina AJAX;
- sfondi che cambiano colore per progetto;
- menu overlay.

Funzioni di **locomotive-scroll v5** (V, da GitHub; equivalenti già presenti in Lenis e ScrollTrigger del motore):

| Funzione | Attributo o opzione |
|---|---|
| Parallasse | `data-scroll-speed`, con lerp `data-scroll-delay` |
| Classe in vista | `data-scroll-class`, `data-scroll-repeat`, `data-scroll-offset` |
| Eventi all'ingresso e all'uscita | `data-scroll-call` |
| Progresso come variabile CSS | `data-scroll-css-progress` → `--progress` 0..1 |
| Progresso come evento | `data-scroll-event-progress` |
| Velocità e direzione | `scrollCallback` |
| Scroll orizzontale | `orientation: horizontal` |

Su touch la libreria disattiva parallasse e smooth scroll e rispetta `prefers-reduced-motion`. Nella v4 c'erano anche sticky,
parallasse orizzontale e override per tablet e smartphone.

## 4. Resn, interazioni non convenzionali

Sito lanciato nel 2016, Awwwards SOTM giugno 2016 e Cannes Lions 2017; non risultano redesign recenti. Stack (V):
three.js/WebGL con **shader di rifrazione scritto a mano** (three.js allora non l'aveva), forme modellate in Blender. Una
misura del 2026 non trova firme di three.js (D: motore proprio o bundle offuscato). Nessuna prova di GSAP o Lenis.

| # | Effetto | Dove | Tecnica | Input | Cert. | Catalogo |
|---|---|---|---|---|---|---|
| RE1 | Loader interattivo: si tiene premuto e nasce il cristallo 3D che diventa la home | ingresso | WebGL | hold | V (fonte unica) | — |
| RE2 | **"Resn Drop"**: goccia nera sfaccettata che ruota e pulsa | hero | shader di rifrazione custom | tempo | V | — |
| RE3 | **Click & hold sulla goccia**: implode e porta in mini-esperienze casuali e "inquietanti" (mele che fluttuano, lune, pipistrello con la tavola Ouija) | hero | WebGL, scene diverse | hold | V | — |
| RE4 | Sezioni (6) la cui animazione si carica tenendo premuto | home one-page | — | hold | V | — |
| RE5 | **Navigazione dai quattro angoli**: un'icona trasparente per angolo, piccole animazioni che attirano l'occhio; l'angolo in alto a destra apre i lavori | globale | — | hover, click | V | — |
| RE6 | Easter egg nascosti, attivati anche dal **ridimensionamento della finestra** | globale | — | resize | V (dettaglio ignoto) | — |
| RE7 | Cursore tracciato in WebGL e transizioni glitch | globale | — | mouse | D | — |
| RE8 | Metodo "Tap and Hold": contenuto sotto contenuto, rivelato con un "velo" che deforma il video in tempo reale | metodo dello studio | shader su texture video | hold | V metodo / D sul sito | — |
| RE9 | UI e testo renderizzati in WebGL, con hit-test di hover e click scritto da zero | metodo dello studio | raycast custom | mouse | D | — |

Mobile (V): stessa esperienza del desktop, senza versione ridotta; il tenere premuto diventa tap-and-hold.

## 5. Unseen Studio, direzione artistica e storytelling

Versione del rebrand (da Green Chameleon a Unseen), Awwwards SOTM febbraio 2023. Stack (V): framework interno, WordPress
headless, Three.js, troika-three-text, KTX2, glTF Draco. GSAP e locomotive-scroll sono dedotti (D).
Concept (V): "un mondo digitale surreale" in cui ci si sposta **fisicamente tra stanze**.

| # | Effetto | Dove | Tecnica | Input | Cert. | Catalogo |
|---|---|---|---|---|---|---|
| UN1 | Ogni pagina è una **stanza**, cioè una `THREE.Scene` separata | architettura | più scene | click | V | — |
| UN2 | **Transizione tra pagine via shader**: due scene su due render target fuse da un transition pass, con camera sincronizzata tra le scene; distorsione e RGB shift (D) | routing | post-processing | click | V | — |
| UN3 | **Tuffo sott'acqua**: la camera scende sotto la superficie per arrivare ai progetti | home → Projects | camera animata | click | V | — |
| UN4 | Acqua con **riflesso planare deformato da una simulazione fluida** | home | reflector e fluid sim | mouse | V | — |
| UN5 | **Prato al vento**: erba istanziata con rumore sul colore | home | InstancedMesh e noise | tempo | V | — |
| UN6 | **Tunnel dei progetti nella nebbia**: le card avanzano sull'asse Z con lo scroll, in loop infinito | Projects | fog, posizione Z legata allo scroll | scroll, wheel | V | 042, 012 |
| UN7 | **Griglia infinita trascinabile** retro-brutalista ("Drag to explore our world") | /world | posizione virtuale X/Y che ricalcola righe e colonne | drag | V | 026 |
| UN8 | Cursori pixelati anni '90 ricreati in 3D e globo wireframe interattivo | /world | 3D | mouse | V | — |
| UN9 | Testi renderizzati dentro WebGL | globale | troika-three-text | — | V | — |
| UN10 | Loader "sospetto" con messaggi del brand, interruttore audio e avanzamento | ingresso | — | tempo | V elemento / D dettaglio | — |
| UN11 | Bottoni con testo che scorre verso l'alto all'hover; cursore custom con stati drag, click e video | UI | CSS/JS | hover | D | 041 |
| UN12 | "Click & Hold" nella pagina contatti | contatti | — | hold | D | — |
| UN13 | Paesaggio sonoro silenziabile | globale | Web Audio | click | D | — |

Microsito 2025 Wrapped (SOTD marzo 2026): one-page a scroll orizzontale con parallasse (→ 011), "Scrolling Timeline" e
**"ASCII Liquid Sim"** (simulazione fluida resa in caratteri ASCII, WebGL).

---

## Sintesi trasversale: famiglie di effetti

| Famiglia | Esempi | Applicabilità nella repo |
|---|---|---|
| **Mondo 3D e camera** | AT4, UN1, UN3, IG2 | stage Three.js del motore e motore `immersive/` (rig camera) |
| **Transizioni tra scene** | UN2 (render target e shader), AT V5, IG13 (crossfade) | da scrivere: transition pass su due render target |
| **Shader materici** | IG1 (flowmap e rilievo), UN4 (riflesso fluido), RE2 (rifrazione), AT5 (liquido) | shader procedurali di `immersive/`; la flowmap del mouse è la più riusabile |
| **Particelle e istanze** | AT6, UN5, IG6 | InstancedMesh e Points |
| **Effetti legati alla velocità di scroll** | AT2, IG6, IG7 | velocità di Lenis → uniform, vicino a 019 |
| **Interazione insolita** | RE1/RE3/RE4 (hold), RE5 (angoli), RE6 (resize), AT1 (multiplayer), AT3 (chat AI) | "hold" funziona anche su touch: alternativa naturale all'hover |
| **Tipografia** | LO1 (shuffle), LO4 (font custom), IG10 (split per carattere), UN9 (testo in WebGL) | 046, 005, 006 |
| **Rivelazione dei media** | LO2 (pixel), IG7/IG8, LO6 (hover) | pixel reveal da scrivere; 030 |
| **Navigazione spaziale** | UN6 (tunnel Z), UN7 e LO "play" (griglia drag), AT3 | 042, 012, 026 |
| **Loader come esperienza** | RE1, IG4, UN10 | loader del motore |
| **Cursore custom** | IG11, UN8, UN11, RE7 | da prevedere spento su touch |
| **Audio** | IG17, UN13 | sempre muto di default, con interruttore |
| **Easter egg e livelli nascosti** | IG14 (Backstage), RE6, RE3 | — |

Costanti di metodo, utili per ogni sito della repo:
- asset compressi (KTX2, Draco);
- variante leggera per mobile o per dispositivi deboli (IG15, Locomotive su touch);
- interfaccia DOM sobria sopra un WebGL ricco (AT7);
- motion tutto in JS con easing coerenti (IG);
- "meno gadget, più cura" (Locomotive 2023, Active Theory: 80% del tempo speso a rifinire).

## Da verificare con accesso diretto

Per ogni effetto segnato D: aprire i siti con `playwright-cli` dopo aver aggiunto i domini alla rete dell'ambiente
(activetheory.net, immersive-g.com, locomotive.ca, resn.com, unseen.co, awwwards.com). Così si controllano bundle,
shader, loader, transizioni e comportamento su mobile.
