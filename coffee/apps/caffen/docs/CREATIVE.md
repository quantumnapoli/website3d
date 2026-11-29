# Caffen — The Architecture of Aroma · creative brief

![moodboard](moodboard.jpg)

## Idea
Il pacchetto oro **Linea Espresso Bar** di Caffen è trattato come un oggetto di design in una galleria di architettura
contemporanea: cemento a cassero, una feritoia di luce, un piedistallo. Lo scroll è il cantiere: la griglia a 12
colonne si costruisce linea per linea, le pareti si aprono a maschera rettangolare, la pianta delle linee si solleva in
assonometria. Dentro questo rigore svizzero, la materia cambia stato — pacchetto → chicchi → liquido → espresso — e
l'azienda napoletana del 1955 viene raccontata con le sue misure reali: anni, miscele, percentuali di arabica, formati,
paesi.

**Tono**: modernismo svizzero + calore napoletano. Poche parole, grandi numeri, quote tecniche. L'oro Caffen compare
solo come accento (linee, numerali, superficie del pacchetto); tutto il resto è minerale.

## Pubblico
- B2C: chi compra caffè per casa (macinato, Small Line, cialde, capsule, monorigine) → shop online.
- B2B: bar, horeca, vending, importatori, marchi in private label, baristi in formazione → percorsi dedicati e contatti.

## Struttura narrativa (10 sezioni)
| # | Sezione | Ruolo | Momento cinematico |
|---|---|---|---|
| 00 | Trasformazione (hero) | il concept, i 6 beat del committente | **sequenza CGI pinnata** (600% di scroll) + compositing finale del packshot ufficiale |
| 01 | Caffè Napoletano | manifesto, acronimo, citazione | **parete che si apre** (clip-path inset 34/40% → 0) con quote L/H dinamiche; acronimo CAFFÈ NAPOLETANO → CAFFEN |
| 02 | Fondamenta | storia 1955–2019 | **prospetto cronologico** orizzontale pinnato: 19 pilastri che crescono come una scala |
| 03 | La materia | origine, selezione, tostatura, controllo | **pareti scorrevoli** tratteggiate (sezione architettonica) che scoprono le foto dello stabilimento |
| 04 | Pianta delle linee | collezione | **assonometria esplosa**: la pianta ruota 0→45°, si schiaccia, i 15 packshot ufficiali salgono sui piedistalli con linee di richiamo; parallax a 3 livelli |
| 05 | Catalogo | 15 linee, 30+ miscele reali | schede-piedistallo con parallax interno (piedistallo lento / packshot veloce), filtri |
| 06 | Qualità premiata | certificazioni, premi | tavola tecnica scura |
| 07 | Nel mondo | 36 paesi, fiere | tabellone da atrio |
| 08 | Lavora con Caffen | 6 ingressi commerciali + contatti | linee che si tracciano |
| 09 | Espresso | chiusura e CTA | le pareti si richiudono: il fotogramma finale diventa un quadro appeso (clip-path) |

## Riferimenti (ispirazione, non copia)
Fotografia d'architettura in cemento (luce radente, feritoie), tavole tecniche e assonometrie da manuale di
progettazione, grafica svizzera (griglia visibile, numerazione, quote). Nessun layout Awwwards replicato.

## Regole di autenticità
- Logo e packshot: solo file ufficiali (scontornati, mai ridisegnati).
- Video e keyframe: CGI generati, etichettati "CGI · rappresentazione generata con IA".
- Testi: sintesi fedeli del sito ufficiale; la citazione sul rito sociale è riportata parola per parola.
- Ogni fatto ha fonte in `RESEARCH.md`.

## Loading e ingresso

**Idea.** Il caricamento è la *tavola d'architetto* della galleria in cui vive il pacchetto: la pianta con le tre sale
(A, B, C), assi strutturali con bolle numerate, muri a doppia linea con tratteggio a 45° (la stessa «sezione muraria»
delle pareti scorrevoli del sito), porte con l'arco d'apertura, un piedistallo per sala (croce, pacchetto, tazzina),
catena di quote, freccia del nord e un'**asta dei livelli 00→100** con un indice dorato che sale. Le linee si disegnano
(`stroke-dashoffset`) pilotate da `--pre`; il numerale a contorno (Geist 200, come i capitoli) legge il livello
000→100 in tempo reale; il cartiglio della tavola riporta solo dati del brand («Aroma di Napoli dal 1955», «Linea
Espresso Bar»). Dietro la tavola, sei **solai** di cemento a cassero (giunti verticali e fori dei tiranti), alternati
di tono: ognuno ha la propria etichetta di livello (Liv. 00–05) e un filo dorato che si «getta» da sinistra a destra, dal
solaio più basso al più alto, un sesto di progresso alla volta, come un cantiere che sale. L'oro compare solo nel pacchetto
in pianta, nell'asta dei livelli, nei fili dei solai e nella barra del cartiglio (≤ 3 %).

**Uscita: famiglia «solai».** A 100 % la tavola resta ferma un attimo (il pacchetto si riempie d'oro, il numerale
diventa oro), poi la tavola viene «stampata» su ciascuno dei sei solai (clonati dal DOM, quindi il disegno viaggia con le
lastre). Le lastre si sbloccano a coppie con un piccolo sfalsamento di ±2,2 vw in direzioni opposte e scorrono in
orizzontale, **alternate** (pari verso sinistra, dispari verso destra) e **a cascata** dall'alto (stagger 65 ms,
`power4.inOut`). A metà scorrimento parte `pre.reveal()` e la hero compare tra le lastre. Uscita ≈ 1,9 s.

**Ingresso nella hero (≈ 2 s, parte con il reveal).** Stesso linguaggio costruttivo del sito:
- *camera*: assestamento sulla galleria, `.hero__media` scala 1,09 → 1 (2 s, `power3.out`);
- *griglia*: le 13 linee della griglia a 12 colonne vengono calate come fili a piombo (yPercent −100 → 0, stagger dal centro);
- *assi del telaio*: le tre linee del telaio si tracciano (scaleY/scaleX);
- *titolo*: «The Architecture» e «of Aroma» si alzano dalla base come corsi di muratura (clip-path inset 100 % → 0, stagger 0,16 s), animando il wrapper `.ln` e non lo span che lo scrub muove con `yPercent`;
- kicker e dicitura CGI si tracciano da sinistra/destra, lede e primo beat salgono con maschera, il **righello dei beat** si traccia da sinistra a destra;
- *indice laterale* (rail, desktop): si disegna dall'alto con un clip-path, le voci scivolano a stagger e le tracce di avanzamento si tracciano; su mobile la barra inferiore si disegna da sinistra e «← Lab» compare con lo stesso gesto.
Nessuna proprietà pilotata da ScrollTrigger è toccata (scrub, pin e sequenza restano identici) e a fine ingresso i
clip-path/transform vengono rimossi.

**Tempi.** `min` 1500 ms dall'inizio della navigazione; con rete veloce `data-intro="done"` a ≈ 3,4 s (reveal ≈ 2,7 s). Con
rete lenta il progresso è reale (font, poster, primi fotogrammi); prima dell'idratazione React la tavola sale piano da
sola (animazione CSS di `--boot`, fino al 30 %) così il loading non sembra fermo.

**Perché è del brand.** Il sito è «The Architecture of Aroma»: griglia visibile, quote, tratteggio, pareti che
scorrono. Il loading è la stessa grammatica (tavola tecnica + cemento + oro) e l'uscita è un'azione di cantiere, non
un effetto generico. Le quote (3000 / 9000 / 3600, in mm) e i livelli sono **scelte di regia** (dichiarate nel
cartiglio: «Quote di regia, mm»), non misure reali dell'azienda; i numeri verificati sono solo «dal 1955» e il nome della linea.

**Robustezza.** Overlay nel markup del server; `<noscript>` come primo figlio del `<body>` lo nasconde; senza JS/idratazione
una animazione CSS (`pre-failsafe`, 14 s) lo dissolve; deep link `#ancora` e `prefers-reduced-motion`: solo
dissolvenza di 0,2/0,4 s (`reveal()` immediato) e l'ingresso non nasconde nulla.
