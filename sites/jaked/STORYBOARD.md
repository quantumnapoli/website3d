# Jaked — More Than Skin · Storyboard

25 frame, 5 per macroarea. Per ogni frame: cosa si vede, cosa lo produce (VIDEO = clip MAGI-2 scrubbata
dallo scroll, 3D = Three.js nel renderer condiviso, HTML = DOM, GSAP = timeline/ScrollTrigger), il punto della
sequenza pinnata (p = avanzamento 0..1 del pin) e la transizione verso il frame successivo.

Le cinque aree sono collegate da cinque transizioni diverse, nessuna è una dissolvenza:

| Da → a | Transizione | Tecnica |
|---|---|---|
| 01 → 02 | il tessuto del costume si sfila lungo la trama e lascia vedere le fibre 3D | maschera a trama (fbm + sin×sin) nell'alpha del quad video, scena J-LAB renderizzata sotto |
| 02 → 03 | il costume si dissolve in fibre con bordo arancio mentre il nome monumentale del prodotto compare dietro | dissolve a rumore (`patchDissolve`), fondale fisso con il nome |
| 03 → 04 | la camera scende nel pavimento riflettente e la superficie diventa il mare, già increspato e tinto del colore scelto; l'interfaccia dello showroom esce con la discesa | `setExit` dello showroom + quad endurance con `uFade` e `uRipple` |
| 04 → ICON | la ripresa rallenta, diventa bicromia e si chiude nel riquadro della card "Endurance" | `uDuo` + `uRect` interpolato sul rettangolo DOM della card |
| ICON → Shop | la tipografia monumentale si ricompone nel titolo commerciale "MORE THAN SKIN." | GSAP scrub su `xPercent` e `scale` delle tre parole |

---

## 00 — Loading e intro d'ingresso

| # | Momento | Frame | Livelli |
|---|---|---|---|
| 0.1 | caricamento | Fondo navy, logo Jaked che si riempie d'acqua dal basso (onda animata), cinque corsie con il nuotatore-indicatore che avanza, contatore grande 000 → 100 %. Il progresso è reale: font, poster, buffer del video hero, montaggio della scena WebGL, download della musica (byte). | HTML/CSS · `components/loader.js` |
| 0.2 | scelta | A 100 % compare "Pronto a rompere la superficie?" con due bottoni: Entra con il suono / Entra senza suono. La musica parte solo da qui o dal bottone in header, mai in autoplay. | HTML · Web Audio |
| 0.3 | uscita | Due tende (navy poi arancio) salgono con il bordo a onda che si appiattisce. Con il suono: tonfo d'acqua sintetico. | GSAP (morph del path SVG) |
| 0.4 | intro | Il video hero parte da un anello d'urto che si espande con increspature e aberrazione cromatica (`uIntro` 1 → 0), zoom 1.22 → 1; le righe MORE / THAN / SKIN. salgono dalla maschera, poi header, corsie, claim, CTA e indicatore di scroll. Lo scroll si sblocca alla fine. | 3D shader hero · GSAP · Lenis |

Con `navigator.webdriver` o `?nointro` il loader entra da solo, senza suono (test automatici).

## 01 — MORE THAN SKIN (pin 520 % desktop, 360 % mobile)

| # | p | Frame | Livelli |
|---|---|---|---|
| 1.1 | 0.00 | Piscina buia, atleta immobile sul blocco. A sinistra il titolo MORE / THAN / SKIN. (SKIN in arancio), sotto il claim e due CTA (Explore Jaked, Shop Performance). In basso la corsia-indicatore "Scorri per immergerti", a destra il contatore SEQ. | VIDEO hero-a · HTML titolo per lo screen reader e prima del WebGL · 3D: il titolo è ricomposto in WebGL da una texture canvas (righe nei canali R/G/B) · GSAP intro |
| 1.2 | 0.15–0.30 | La camera avanza lentamente (zoom 1 → 1.07). Le tre righe del titolo si separano su tre piani di profondità diversi e scivolano dietro il corpo: dove il video è chiaro (l'atleta), il titolo viene mascherato. | VIDEO · 3D shader (offset per canale, maschera di luminanza) · GSAP nasconde claim e CTA |
| 1.3 | 0.20–0.46 | Il titolo esce con una maschera fluida (fbm) mentre l'atleta si piega in partenza; le gocce in superficie si spengono. | VIDEO hero-a → hero-b · 3D particelle |
| 1.4 | 0.46–0.70 | Tuffo: una banda rifrangente attraversa lo schermo dal basso all'alto (superficie dell'acqua), aberrazione cromatica sulla banda, poi sott'acqua con microbolle e linee di flusso luminose intorno al corpo. Compare "DESIGNED FOR THE WATER. / ENGINEERED FOR PERFORMANCE." | VIDEO hero-b · 3D shader + punti · GSAP reveal a maschera |
| 1.5 | 0.70–1.00 | Push-in macro sul tessuto (hero-c). A p 0.93 il tessuto si "sfila" lungo la trama: dai fori compaiono i filati 3D di J-LAB. Match cut. | VIDEO hero-c · 3D J-LAB sotto (ordine 5) e hero sopra (ordine 10) |

## 02 — J-LAB (pin 620 % desktop, 420 % mobile)

Lettura delle fasi: in basso una barra a 5 segmenti (A–E) che si riempie con lo scroll e segna la fase attiva;
ogni segmento è un bottone che porta al centro della fase. A sinistra la lettera grande della fase (contorno
arancio), "0N / 05", nome inglese e traduzione italiana; a destra la nota.

| # | p | Frame | Livelli |
|---|---|---|---|
| 2.1 | 0.00–0.10 | La camera esce dal tessuto: zoom-out dalla trama al costume kneeskin intero. Titolo J-LAB / ENGINEERING THE SECOND SKIN. che poi si ritira lasciando solo l'occhiello. | 3D camera su percorso · HTML · GSAP |
| 2.2 | 0.10–0.30 | **A · Product Anatomy.** Il costume ruota su un corpo invisibile (fodera scura, cuciture in rilievo, spalline, logo decal). Hotspot proiettati: Vestibilità, Tecno tessuti, Ingegneria tessile (testi solo dalla presentazione). Trascinabile. | 3D · HTML hotspot (`projectTo`) · nota laterale |
| 2.3 | 0.30–0.44 | **B · Material Exploration.** La camera entra nel tessuto lungo la normale; il costume si dissolve in fibre con bordo azzurro, la trama 3D prende tutto lo schermo. | 3D dissolve + trama istanziata (ordito e trama, 7 fibre ritorte per filato) |
| 2.4 | 0.44–0.76 | **C · Textile Architecture → D · Water Interaction.** C: la camera si allontana e mostra la trama larga, i filati si separano nelle loro fibre e si aprono in profondità. D: la camera si inclina sulla superficie e cadono gocce a trasmissione (IOR 1.33) che il puntatore respinge; tocco/click crea nuove gocce. Avviso "Visualizzazione illustrativa, non un dato scientifico". | 3D (`uSplit`, MeshPhysicalMaterial, camera a keyframe) · interazione |
| 2.5 | 0.76–1.00 | **E · Elasticity.** Le gocce spariscono, la camera si porta frontale e lontana; la trama si allunga e torna in forma; la camera torna al costume. Finito il pin, il costume si sfila in fibre con bordo arancio mentre il prodotto dello showroom si ricompone dalle sue fibre (dissolvenza incrociata, nessuno schermo vuoto) e dietro compare il nome monumentale: aggancio allo showroom. Bottone ENTER THE LAB sempre disponibile (modalità libera Prodotto / Tessuto / Wireframe / Acqua, zoom, Esc per uscire). | 3D · fondale fisso · HTML lab-ui |

## 03 — RACING & SWIMMING (pin 90 %)

| # | Stato | Frame | Livelli |
|---|---|---|---|
| 3.1 | ingresso | Il prodotto si ricompone dalle fibre davanti al nome monumentale; tab Jaked Racing / Jaked Swimming, rail dei prodotti a sinistra, scheda a destra (colore, taglia, prezzo di listino reale, Aggiungi alla borsa, link alla scheda su jaked.com). | 3D · fondale (`--s-*`) · HTML |
| 3.2 | colore | Cambiando colore cambia tutto l'ambiente: fondale, luci, esposizione, nome monumentale, accento dei bottoni e tono dell'header. | 3D luci + CSS variables tweenate da GSAP |
| 3.3 | universo | Racing → Swimming: ambiente chiaro e luminoso, claim dell'universo, il prodotto ruota via e si dissolve mentre il nuovo entra e si ricompone. | 3D dissolve · GSAP |
| 3.4 | occhialini | Occhialini da gara: bottone "Vista esplosa" → lenti, guarnizioni e cinturino si separano lungo i loro assi con hotspot. Zoom dettagli. | 3D explode |
| 3.5 | uscita | Scorrendo oltre, la camera scende nel pavimento riflettente e l'interfaccia esce; mentre il pavimento riempie lo schermo il mare di Beyond the Pool compare in dissolvenza, increspato e tinto dell'accento scelto, poi si calma. Nessuno schermo vuoto. | 3D `setExit` · quad endurance `uRipple` |

## 04 — BEYOND THE POOL (pin 560 % desktop, 380 % mobile)

| # | p | Frame | Livelli |
|---|---|---|---|
| 4.1 | 0.00–0.30 | Mare aperto: la camera risale e attraversa la superficie dietro il triatleta. "NO / LANES." sale a sinistra, lede "Triathlon e open water: estensione naturale del DNA Performance." | VIDEO end-water · GSAP reveal |
| 4.2 | 0.30–0.36 | Panoramica a frusta: il mare scorre via verso sinistra con scia di movimento e la ruota in carbonio entra da destra, come una camera girata di scatto. | 3D shader (`uMode` 1) |
| 4.3 | 0.36–0.64 | Strada costiera in luce dorata. "NO BOUNDARIES." scorre orizzontale come una corsia senza fine. | VIDEO end-bike · GSAP `xPercent` |
| 4.4 | 0.64–0.86 | Panoramica a frusta, la stessa del passaggio acqua → bici: dalla bici alla corsa sul sentiero. "NO / LIMITS." a destra. Indicatore capitoli Water · Bike · Run. | VIDEO end-run · 3D whip pan |
| 4.5 | 0.86–1.00 | La ripresa rallenta, vira in bicromia e si chiude nel riquadro della card Endurance. Compare "Choose your water." con le tre scelte Open Water / Triathlon / Endurance; il click apre il pannello con i collegamenti ai prodotti. | 3D `uRect` + `uDuo` · HTML · GSAP clip-path |

## 05 — ICON (pin 470 % desktop, 380 % mobile) e Jaked Experience

| # | p | Frame | Livelli |
|---|---|---|---|
| 5.1 | ingresso | Titolo ICON TEAM. / THE HUMAN SIDE OF PERFORMANCE. in alto a sinistra, sfondo a corsie in parallasse. Il palco è vuoto. | HTML · GSAP · 3 piani di parallasse |
| 5.2 | 0.00–0.21 | CAROLINA / MARCIALIS si compone lettera per lettera a sinistra (nome a contorno, cognome arancio), poi Carolina entra nel suo posto della foto di gruppo, a destra. Nome e persona non si coprono mai. | HTML · GSAP (lettere, clip-path) |
| 5.3 | 0.21–0.64 | DOMENICO ACERENZA, poi GIULIO MOLINARI: il nome precedente si scompone, il nuovo si compone, la persona entra e chi era già in scena resta in penombra. Ordine dal più avanti al più indietro: chi entra dopo ha le parti nascoste già coperte. | HTML · GSAP (`filter` sulle figure) |
| 5.4 | 0.64–1.00 | FABIO SCOZZOLI, poi il finale: i quattro insieme in piena luce, il gruppo si avvicina appena e compare l'elenco dei quattro nomi. Nota: "Foto ufficiale ICON Team, dalla presentazione Jaked. Ritratti individuali in arrivo." | HTML · GSAP |
| 5.5 | Experience → Shop | Jaked Experience × Nuotopiù: lista (Community, Formazione, Eventi, Giovani talenti, Cultura sportiva, Dentro e fuori dall'acqua) che accende le foto ufficiali. Poi MORE / THAN / SKIN. si ricompone nel titolo dello Shop, categorie, store locator, contatti, footer. | HTML · GSAP |
| 5.6 | Store locator | Sezione navy: STORE LOCATOR, ricerca e filtri a sinistra, lista dei 14 punti sotto; a destra l'Italia fatta di ~2.700 particelle (contorno Natural Earth 1:50m), ferma durante la lista. Entrando, le particelle arrivano a spirale e si posano da nord a sud dietro una linea di scansione arancio (scrub); poi compaiono i 14 punti vendita in ordine, con anelli che pulsano. Lista e pin si accendono a vicenda (mirino, coordinate, scheda con indicazioni); filtri e ricerca spengono i pin. Il mouse sposta le particelle, un clic o un tocco manda un'onda. Posizioni indicative per città. Mobile: mappa tra intestazione e lista, scheda sotto la mappa. | Canvas2D · GSAP ScrollTrigger |
| 5.7 | Contatti | Il pannello chiaro si apre fino a tutto schermo sopra al navy; le lettere di MORE THAN A WEBSITE. / MORE THAN A PRODUCT. cadono in ordine casuale e si posano (effetto 027 random_letter_drop); MORE THAN SKIN. sale a contorno e si riempie d'arancio lettera per lettera; poi i filetti si disegnano e testi e pulsante salgono. Con riduci movimento: titolo fermo. | HTML · GSAP |

---

## Mobile

- Hero: video a 960 px, fuoco spostato sull'atleta (`uFocus` 0.7), titolo a tutta larghezza, CTA affiancate.
- J-LAB: barra delle fasi in alto con le sole lettere, lettera e nome della fase sotto l'header, note in un pannello in basso; il titolo
  J-LAB esce prima che entri la barra delle fasi (stesso punto dello schermo); gocce e particelle dimezzate.
- Showroom: rail orizzontale scorrevole, prodotto centrato tra controlli e scheda, scheda a pannello inferiore.
- Hotspot (J-LAB e showroom): l'etichetta si apre dal lato con più spazio; quelli che cadrebbero sul pannello in basso si nascondono;
  se due etichette si coprono, la seconda resta solo punto (si apre al tocco).
- Tocco: bersagli di almeno 44 px (chip, pin della mappa, campioni colore, lingua, link del footer); senza hover vero le categorie dello
  shop non restano accese dopo il tocco.
- Beyond the Pool: titoli a 24 vw, lede sotto l'occhiello, scelte in tre colonne strette.
- ICON: nome in alto sotto il titolo, gruppo centrato in basso; stessa sequenza nome → persona → tutti insieme.
- Le corsie laterali spariscono; menu fullscreen senza immagini.
