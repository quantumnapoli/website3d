# MINIMA — Piccola collezione di microcar

> Dodicesimo sito della Flat Depth Collection Vol. 03. Valgono `docs/PROMPT-BASE.md`, `docs/BRIEF.md` e le deroghe di
> `docs/COLLECTION-VOL3.md` (niente video, brand di fantasia, immagini generate quando servono).

## Prompt del progetto

Prompt della collezione (committente, testuale, da `docs/COLLECTION-VOL3.md`):

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Incarico del sito (coordinatore, testuale):

> **Sito**: MINIMA, slug `minima`, porta locale 4312. Brand di fantasia: una piccola collezione/museo di microcar d'epoca DI FANTASIA (tre o quattro modelli inventati, con nomi, paesi e anni inventati). Vietato usare marchi, nomi o loghi di auto reali (niente BMW, Isetta, Fiat, Cinquecento, Messerschmitt) e le auto generate non devono portare stemmi né scritte; forme ispirate al genere "microcar anni '50" ma non copie riconoscibili di un modello reale.
>
> **Riferimento**: slider a tutto schermo, un'auto di profilo al centro DAVANTI al nome gigante in maiuscolo stretto (il tetto copre parte delle lettere), le auto vicine tagliate dai bordi sinistro e destro; a ogni cambio il fondo passa a un altro colore pastello opaco (sabbia, lilla grigio, verde salvia) e il nome scorre con l'auto; sotto una linea con tre tacche, due righe di testo e un pulsante. Cliccando si apre una scheda bianca con cornice colorata: a sinistra un riquadro con immagini che si alternano (tre quarti dell'auto, foto d'epoca), a destra nome e dati tecnici.
>
> **Meccanica pseudo-3D da realizzare (il cuore)**, e deve distinguersi da un altro sito della collezione (PIEGA, carosello di bici con pannello che diventa configuratore):
> - Sandwich col nome: il nome gigante è diviso su due livelli, l'auto passa davanti ad alcune lettere e dietro ad altre; nome, auto, ombra piena a terra e auto vicine scorrono a velocità diverse (parallasse) sia con lo scroll/trascinamento sia col puntatore.
> - Cambio di colore del fondo come protagonista: il nuovo colore entra con una forma piena (tendina, cerchio o diagonale) che parte dall'auto, non con una dissolvenza.
> - Le ruote girano davvero mentre l'auto si sposta: genera le auto di profilo e, se serve, ritaglia le ruote come elementi separati da ruotare (oppure disegna le ruote in SVG sopra l'immagine); l'auto ha un piccolo beccheggio in frenata quando si ferma al centro.
> - Slider guidato da scroll (sezione pinned in scrub), trascinamento con inerzia e aggancio, frecce e tastiera; su touch trascinamento col dito.
> - Scheda: si apre dall'auto (l'auto viene avanti verso chi guarda, passa da profilo a tre quarti e sborda dal riquadro), con dati di fantasia; si chiude con Esc o pulsante.
> - Altre scene diverse tra loro (es. le auto in fila viste dall'alto disegnate in SVG, una linea del tempo che l'auto percorre, un confronto di misure con sagome piene) e una scena finale vera.
> - Auto generate: profilo laterale esatto, fondo trasparente, colori pastello pieni, stessa scala e stessa linea di terra per tutte; una o due viste a tre quarti per la scheda. Niente persone necessarie.

Aggiunte successive del committente, riportate dal coordinatore (testuali):

> Devi migliorare drasticamente tutti i loading, proprio per avere un effetto strategico, e incredibile l'apertura del sito. […] sono progetti molto statici. Carini come UI, ma a livello di UX non spaccano.
>
> il latte e la bottiglia fanno cagare, li devi fare 3d reali
>
> Poi per tutti devi migliorare l'integrazione tra il loading e l'UI.

## Dati del progetto

- **Brand**: MINIMA, piccola collezione di microcar. Brand di fantasia, dichiarato nel `concept-note` a fondo pagina.
- **Settore** (`sector` in `sites.json`): `automotive`
- **Sito ufficiale**: nessuno (nessun link esterno nella pagina).
- **Pubblico / obiettivo**: dimostrare uno slider cinematico con oggetto 3D vero dentro una pagina piatta.
- **Materiali forniti**: solo il riferimento (gif). Tutte le immagini sono generate, vedi tabella.
- **Informazioni verificate**: nessuna, perché non c'è un brand reale. Modelli, paesi, anni, misure e dati tecnici sono
  inventati: Nocciola 250 (Italia, 1955–1961), Pfiff 300 (Austria, 1957–1963), Knop 200 (Paesi Bassi, 1959–1964),
  Bolha 350 (Portogallo, 1962–1966). Nessun marchio, nome o stemma di auto reali.

## Concept

- **Idea portante**: quattro automobili che stanno tutte in una stanza. Ognuna sfila davanti al proprio nome gigante, e
  dove arriva cambia il colore della sala.
- **Prodotto eroe**: la microcar. Di profilo è l'immagine generata con le ruote ritagliate che girano; al centro dello
  slider, nel giro a 360° e nella scheda è un modello 3D vero costruito in codice.
- **Processo raccontato dallo scroll**: sfilata (slider) → giro completo e primi piani → manifesto → garage visto dall'alto
  → dodici anni su una riga → confronto di misure → le quattro in fila davanti al nome.
- **Particelle**: nessuna (deroga Vol. 03).
- **Morphing / trasformazione**: il foglio chiaro del caricamento diventa il colore della sala (cerchio pieno che parte
  dall'auto); la scocca 3D si apre in due gusci e mostra pianale, sedili, volante e motore.
- **Palette e font**: carta `#efe5d2`, crema `#f3ead8`, inchiostro `#221e19`, sabbia `#b99c7b`, lilla `#9a97ad`,
  salvia `#95ad8e`, petrolio `#88a5af`, corallo `#d98a76`, asfalto `#37342f`. Antonio (titoli), Schibsted Grotesk (testi).
- **Call to action**: sì, interna. «Apri la scheda» nello slider e «Torna alla Nocciola» nel finale.

## Video

Nessun video (deroga Vol. 03: «Non so se generare video, ma non credo»).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, qualità alta, PNG trasparente)

Prompt comune: «A fictional 1950s microcar, invented design not based on any real model: [forma]. Solid matte [colore].
Exact orthographic side profile view, car facing LEFT, whitewall tires, cream steel wheels with a small chrome hubcap and
five clearly visible oval ventilation slots, no text, no letters, no logo, no brand marks, no badges, no license plate,
no watermark». Le viste di tre quarti usano il profilo come immagine di riferimento.

| file sorgente | uso | derivati in `media/` |
|---|---|---|
| profilo Nocciola (3:2) | slider, linea del tempo, misure, finale, texture 3D | `nocciola-lato.webp`, `-ruota1/2.webp`, `-scocca.webp`, `-tinta.webp`, `-rilievo.png`, `-vetri.png` |
| profilo Pfiff (3:2) | come sopra | `pfiff-*` |
| profilo Knop (3:2) | come sopra | `knop-*` |
| profilo Bolha (3:2) | come sopra | `bolha-*` |
| tre quarti Nocciola, Pfiff, Knop, Bolha (4:3) | scheda e giro senza WebGL | `*-34.webp` |

8 immagini, circa 20 crediti in tutto (stima: il saldo non è stato riletto). Guardate una per una: nessuna scritta, stemma
o targa. Nessuna generazione 3D: il preventivo di `generate_3d` era 30 crediti, oltre il tetto del sito.

Derivati (script nello scratchpad del lavoro, solo numpy e PIL): rilevamento e ritaglio delle ruote; scocca senza ruote
con i passaruota riempiti; mappa di rilievo dal profilo (distanza dal bordo, finestrini chiusi, abitacolo più stretto,
passaruota incassati); tinta a campiture; maschera dei vetri. Peso massimo di un file: 101 KB.

## Storyboard

| # | Scena | Scroll | 3D / immagini | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Apertura (dentro `#collezione`) | nessuno, bloccato | la Nocciola entra da destra quanto è avanti il caricamento; allo scatto diventa il modello 3D | contatore gigante al posto del nome | ogni pezzo del caricamento diventa un pezzo dell'interfaccia (vedi sotto) |
| 1 | `#collezione` | pinned, scrub: quattro auto, un passo a testa | auto di profilo con ruote che girano e beccheggio in frenata; al centro il modello 3D che segue il puntatore | nome su due livelli, l'auto passa tra le lettere | cerchio di colore pieno che parte dall'auto in arrivo |
| S | Scheda (dialog) | scorre da sola su mobile | l'auto si stacca dal palco, vola nel foglio e gira da profilo a tre quarti; trascinamento a 360°, viste Giro, Ruota, Fari, Smonta, Disegno | nome e dati di fantasia | foglio che si apre a cerchio dall'auto; primi piani dentro il riquadro come da un oblò |
| 2 | `#giro` | pinned, scrub | Bolha 3D: giro completo, primo piano su ruota e fari, scocca che si apre | contatore dei gradi su due livelli, l'auto ci passa in mezzo | collina di colore verso il manifesto |
| 3 | `#manifesto` | parole che si accendono | la Bolha attraversa il confine con il garage | testo grande che si inclina con la velocità | collina asfalto |
| 4 | `#garage` | le auto entrano nei posti | viste dall'alto in SVG; al passaggio o al tocco si accendono i fari | numeri dei posti | collina chiara |
| 5 | `#anni` | pinned, scrub orizzontale | l'auto percorre la riga 1955–1966 e cambia modello alle bandiere | anno gigante | collina sabbia |
| 6 | `#misure` | sagome che salgono | sagome piene alla stessa scala, berlina di oggi e figura umana; scelta del modello | misura che conta | collina corallo |
| 7 | `#finale` | le due metà del nome si chiudono | le quattro auto in fila davanti a MINIMA | nome spezzato in due | fine, con «Torna alla Nocciola» |

## Passata wow

- **Apertura**: nessuna schermata di caricamento separata. Il contatore conta cose vere (font, profili, ruote, Three.js,
  primo modello 3D con shader già compilati); durata minima 1,6 s, massima 6 s, si salta con clic, tasto o pulsante.
- **3D vero**: `js/auto3d.js`. Via procedurale, nessun GLB. La scocca è il profilo fotografato «gonfiato»: due gusci
  speculari, ciascuno una griglia (196 colonne su desktop, 156 su mobile) spostata in profondità dalla mappa di rilievo,
  con la foto proiettata di lato; sulle superfici di taglio (tetto, muso, coda) la foto si stirerebbe, quindi lì lo shader
  passa alla tinta a campiture. Ruote tornite con la ruota fotografata sul disco, fari, lastre dei vetri, pianale, assi,
  sedili, volante e motore sono geometrie vere. Un solo renderer e un solo canvas trasparente, spostato tra palco, giro
  e scheda; camera ortografica in pixel, così di lato il modello combacia con l'immagine. Render solo quando cambia
  qualcosa, DPR massimo 2 (1,5 su mobile), nessun post-processing.
- **Niente scene statiche**: giro pinned con trascinamento e inerzia, colline di colore tra le sezioni, titoli che si
  inclinano con la velocità dello scroll, pulsanti magnetici, cursore con stato «trascina», numero del modello che conta
  a ogni cambio. Su touch: trascinamento col dito ovunque ci sia quello col mouse, tocco al posto dell'hover.

## Passata 3D reale e legame tra caricamento e interfaccia

- **Come le auto sono rese reali**: vernice `MeshPhysicalMaterial` con trasparente lucido (clearcoat 1, roughness 0,42),
  vetri come lastre quasi trasparenti che riflettono, gomma opaca, cromature metalliche su anelli dei fari, assi e motore,
  interni con spigoli arrotondati (`RoundedBoxGeometry`); luce d'ambiente da `RoomEnvironment` prefiltrata con
  `PMREMGenerator` più una luce chiave; `NeutralToneMapping` al posto di ACES per non spostare le tinte pastello
  (di lato il modello deve restare vicino all'immagine: lì il trasparente è quasi spento e cresce con l'angolo); ombra di contatto morbida, un piano a terra con sfumatura radiale
  che gira e si schiaccia con l'auto. La pagina resta piatta.
- **Elemento del caricamento → elemento dell'interfaccia**:
  - auto che entra con l'avanzamento → auto al centro dello slider (stessa posizione; allo scatto diventa il modello 3D che resta);
  - foglio chiaro → colore della sala, cerchio pieno che esplode dall'auto;
  - contatore gigante 000–100 → numero del modello «250»: vola al suo posto rimpicciolendo e continua a contare da 100 a 250;
  - linea e anello di avanzamento → barra dei modelli: la linea resta, l'anello torna sul primo modello e i punti spuntano al suo passaggio;
  - «Caricamento» e «Minima · 1955 – 1966» → paese e anni del modello, scambio a rullo nello stesso punto;
  - cifre che lasciano la riga → lettere del nome che salgono dalla stessa riga;
  - pulsante «Salta» → pulsante «Apri la scheda» (stesso pulsante, l'etichetta ruota), da cui si staccano le due frecce;
  - marchio in alto, presente dall'inizio → resto della nav, che si srotola da sinistra;
  - barra dei modelli → descrizione, che si srotola da sotto la barra.
- **Movimento riduttivo**: caricamento breve, stessi elementi negli stessi posti, senza volo.
- **Senza WebGL** (`?nowebgl` o contesto assente): immagini di profilo e di tre quarti ovunque, pagina completa.

## Checklist (adattata alle deroghe Vol. 03)

- [x] Nessun video (deroga)
- [x] Scena Three.js con movimento di camera (giro, primi piani, scocca che si apre) e ripiego a immagini
- [x] Parallasse su più piani (nome dietro, ombra, auto, nome davanti, auto vicine)
- [x] Trasformazione (caricamento che diventa interfaccia, scocca in due gusci)
- [x] Transizioni tra le scene (cerchio dall'auto, colline di colore)
- [x] Reveal tipografici
- [x] Tre sezioni pinned in scrub (`#collezione`, `#giro`, `#anni`)
- [x] Microinterazioni con variante touch
- [x] `prefers-reduced-motion` con pagina completa
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=minima`: PASS)
- [x] Screenshot desktop e mobile guardati
- [ ] 60 FPS: non misurabile qui (GL software); da provare su un dispositivo vero

## Stato e note

- Stato: in lavorazione, non pubblicato.
- URL: nessuno.
- Autovalutazione: lo slider, l'apertura e la scheda sono la parte più riuscita. Il modello 3D è un profilo gonfiato,
  non un'auto modellata: di tre quarti regge, ma muso e coda sono generici (campiture al posto di cofano, parabrezza e
  lunotto veri) e in mezzeria si vede una giunzione; di lato la vernice resta quasi opaca per combaciare con
  l'immagine e prende lucido e riflessi solo girando, ma il passaggio da immagine a modello resta percepibile da vicino. Fluidità reale non verificata su GPU.
