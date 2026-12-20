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
- **Prodotto eroe**: la microcar, una sola per modello: il modello 3D costruito in codice. Nello slider tutte le auto
  visibili sono il modello; altrove (manifesto, anni, misure, finale, ripiego senza WebGL) sono render dello stesso
  modello, con le ruote ritagliate dal render che girano (vedi «Quinta passata»).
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

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, qualità alta, PNG trasparente) — sostituite nella quinta passata

> Dalla quinta passata nessuna di queste immagini è più nel sito: profili, ruote e tre quarti sono render del modello 3D.
> La tabella resta come storia del progetto.

Prompt comune: «A fictional 1950s microcar, invented design not based on any real model: [forma]. Solid matte [colore].
Exact orthographic side profile view, car facing LEFT, whitewall tires, cream steel wheels with a small chrome hubcap and
five clearly visible oval ventilation slots, no text, no letters, no logo, no brand marks, no badges, no license plate,
no watermark». Le viste di tre quarti usano il profilo come immagine di riferimento.

| file sorgente | uso | derivati in `media/` |
|---|---|---|
| profilo Nocciola (3:2) | slider, linea del tempo, misure, finale, sagoma di riferimento del 3D | `nocciola-lato.webp`, `-ruota1/2.webp`, `-maschere.png` |
| profilo Pfiff (3:2) | come sopra | `pfiff-*` |
| profilo Knop (3:2) | come sopra | `knop-*` |
| profilo Bolha (3:2) | come sopra | `bolha-*` |
| tre quarti Nocciola, Pfiff, Knop, Bolha (4:3) | scheda e giro senza WebGL | `*-34.webp` |

8 immagini, circa 20 crediti in tutto (stima: il saldo non è stato riletto). Guardate una per una: nessuna scritta, stemma
o targa. Nessuna generazione 3D: il preventivo di `generate_3d` era 30 crediti, oltre il tetto del sito.

Derivati (script nello scratchpad del lavoro, solo numpy e PIL): rilevamento e ritaglio delle ruote per lo slider;
`*-maschere.png`, disegnate a mano sul profilo e non ricavate dai pixel della foto: finestrini, cromature, secondo colore,
fessure delle porte, guarnizioni (vedi «Quarta passata»). Le vecchie mappe di rilievo, scocche e tinte sono state tolte.

## Storyboard

| # | Scena | Scroll | 3D / immagini | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Apertura (dentro `#collezione`) | nessuno, bloccato | la Nocciola entra da destra quanto è avanti il caricamento: è il modello 3D appena è pronto, prima il suo render identico | contatore gigante al posto del nome | ogni pezzo del caricamento diventa un pezzo dell'interfaccia (vedi sotto) |
| 1 | `#collezione` | pinned, scrub: quattro auto, un passo a testa | tutte le auto sono il modello 3D in un solo canvas, con ruote che girano e beccheggio in frenata; quella al centro segue il puntatore | nome su due livelli, l'auto passa tra le lettere | cerchio di colore pieno che parte dall'auto in arrivo |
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
- **3D vero**: `js/auto3d.js`. Via procedurale, nessun GLB; dalla quarta passata le auto sono modellate davvero (vedi
  sotto). Un solo renderer e un solo canvas trasparente, spostato tra palco, giro
  e scheda; camera ortografica in pixel, così di lato il modello combacia con l'immagine. Render solo quando cambia
  qualcosa, DPR massimo 2 (1,5 su mobile), nessun post-processing.
- **Niente scene statiche**: giro pinned con trascinamento e inerzia, colline di colore tra le sezioni, titoli che si
  inclinano con la velocità dello scroll, pulsanti magnetici, cursore con stato «trascina», numero del modello che conta
  a ogni cambio. Su touch: trascinamento col dito ovunque ci sia quello col mouse, tocco al posto dell'hover.

## Passata 3D reale e legame tra caricamento e interfaccia

- **Come le auto sono rese reali**: vernice `MeshPhysicalMaterial` con trasparente lucido (clearcoat 1, roughness 0,36),
  vetri come lastre quasi trasparenti che riflettono, gomma opaca, cromature metalliche su anelli dei fari, assi e motore,
  interni con spigoli arrotondati (`RoundedBoxGeometry`); luce d'ambiente da `RoomEnvironment` prefiltrata con
  `PMREMGenerator` più una luce chiave; `NeutralToneMapping` al posto di ACES per non spostare le tinte pastello
  (le tinte restano vicine a quelle del profilo); ombra di contatto morbida, un piano a terra con sfumatura radiale
  che gira e si schiaccia con l'auto. La pagina resta piatta.
- **Elemento del caricamento → elemento dell'interfaccia**:
  - auto che entra con l'avanzamento → auto al centro dello slider (stessa posizione, stesso modello 3D: nessun cambio d'auto);
  - foglio chiaro → colore della sala, cerchio pieno che esplode dall'auto;
  - contatore gigante 000–100 → numero del modello «250»: vola al suo posto rimpicciolendo e continua a contare da 100 a 250;
  - linea e anello di avanzamento → barra dei modelli: la linea resta, l'anello torna sul primo modello e i punti spuntano al suo passaggio;
  - «Caricamento» e «Minima · 1955 – 1966» → paese e anni del modello, scambio a rullo nello stesso punto;
  - cifre che lasciano la riga → lettere del nome che salgono dalla stessa riga;
  - pulsante «Salta» → pulsante «Apri la scheda» (stesso pulsante, l'etichetta ruota), da cui si staccano le due frecce;
  - marchio in alto, presente dall'inizio → resto della nav, che si srotola da sinistra;
  - barra dei modelli → descrizione, che si srotola da sotto la barra.
- **Movimento riduttivo**: caricamento breve, stessi elementi negli stessi posti, senza volo.
- **Senza WebGL** (`?nowebgl` o contesto assente): render di profilo e di tre quarti del modello ovunque, pagina completa.

## Quarta passata: auto modellate

Richiesta del committente: «ha un po' di problemi» (scocca strappata ai bordi, buchi nei vetri, colore sbavato, muso
gonfio; cerchio scuro del cursore sopra il finestrino; cerchio lilla dietro l'auto gialla in arrivo).

- **Scocca**: niente più profilo gonfiato né foto proiettata. Ogni auto è un *loft* di sezioni superellittiche lungo la
  lunghezza (150 stazioni su desktop, 96 su mobile, più fitte a muso, coda e bordi dei passaruota). Per ogni auto
  (`SHAPES` in `js/auto3d.js`): sagoma di lato presa dal profilo (curva del tetto e del fondo, in percentuale
  dell'immagine), pianta a superellisse con esponenti propri per muso e coda, rientro della fiancata sopra la cintura,
  tetto bombato, passaruota ritagliati nella geometria con il loro bordo. Il confronto con `media/*-lato.webp`
  sovrapposto di lato combacia su tutte e quattro.
- **Forme riconoscibili**: Nocciola tonda a due volumi con tetto in tela e portapacchi con valigia; Pfiff squadrata e
  alta con cerniere e feritoie; Knop bassa e aperta, parafanghi anteriori a parte, parabrezza con cornice cromata e
  capote ripiegata; Bolha a goccia con cupola chiara e striscia cromata.
- **Dettagli in geometria**: finestrini come vetro scuro riflettente rientrato nella scocca, cornici e guarnizioni,
  paraurti a tubo cromato (`TubeGeometry` appoggiata alla scocca), fari tondi torniti con lente e carenatura in tinta,
  fanali, maniglie, linee delle porte incise, sedili, volante, cruscotto, pianale, assi, motore, alloggi ruota scuri.
  Le maschere `*-maschere.png` dicono allo shader dove stanno vetri, cromature, secondo colore e fessure.
- **Vernice**: tinte piene (salvia, giallo, azzurro, corallo con tetto chiaro), `MeshPhysicalMaterial` con clearcoat,
  luce d'ambiente `RoomEnvironment` + PMREM, ombra di contatto morbida. Nessuna foto sulla carrozzeria, nessun logo,
  targa o scritta.
- **Scocca aperta**: i due gusci sono le due metà del loft tagliate in mezzeria; dentro, rivestimento chiaro in alto e
  lamiera scura in basso.
- **Cursore**: era un disco pieno; ora è un anello sottile senza riempimento (`mix-blend-mode: difference`), più largo
  solo sui comandi, con le frecce «trascina» spostate di fianco all'anello: non copre più auto né titoli.
- **Cerchio lilla**: il disco di colore dell'auto successiva partiva già a inizio passaggio; ora cresce solo
  nell'ultima parte del passo verso quell'auto, quindi a riposo non si vede.
- **Tablet**: tra 761 e 1099 px il titolo centrale della nav finiva sopra i link; lì ora è nascosto.
- `media/thumb.jpg` rifatta con il nuovo modello. Nessun credito Higgsfield usato in questa passata.

## Quinta passata: auto identiche ovunque

Richiesta del committente: «non mi è chiaro per vengono cambiate le auto quando si arriva al centro dello scrolling, sono
diverse». Le auto ai lati e in arrivo erano le foto generate (`*-lato.webp`), quella al centro diventava il modello 3D:
forma, tinte, lucido e finestrini diversi, e a volte la stessa auto si vedeva nelle due versioni.

- **Strada scelta**: nello slider tutte le auto visibili (centrale, in arrivo, in uscita, tagliate dai bordi) sono il
  modello 3D, in un solo canvas trasparente grande quanto il palco (`renderMany` in `js/auto3d.js`: una pulizia, poi
  ogni modello nella sua posa). Il rig di ogni auto resta il motore del movimento: ruote che girano, beccheggio con lo
  stesso perno dell'immagine. Il canvas sta tra i due livelli del nome, quindi il sandwich con le lettere non cambia.
- **Tutte le altre immagini dell'auto sono render del modello** (`media/*-lato.webp` a 2x, `*-ruota1/2.webp` ritagliate dal
  render, `*-34.webp` nella posa della scheda con l'ombra di contatto). Stessa inquadratura delle foto di prima (x 0–100 %
  = lunghezza, fondo = terra del modello), così il codice non cambia e l'immagine combacia col 3D: confronto
  `?nowebgl` / WebGL sull'auto al centro, differenza media 2,5/255, solo sui bordi (antialias). Render fatti con lo stesso
  visore del sito in Chromium headless, script nello scratchpad del lavoro. Nessuna immagine Higgsfield resta visibile.
- **Dove servono le immagini**: prima che il modello sia pronto (inizio dell'apertura), quando il canvas è del giro o della
  scheda, nelle auto vicine il cui modello si sta ancora costruendo, e in manifesto, anni, misure, finale e senza WebGL.
  Di lato sono identiche al 3D; il peso del puntatore sull'auto al centro entra piano dopo l'apertura e torna a zero mentre
  la sala esce dallo schermo, quindi ogni passaggio avviene a posa laterale e non si vede.
- **Apertura**: nessuna dissolvenza tra due versioni. La Nocciola che entra è il render finché il 3D non è pronto, poi il
  modello stesso nella stessa posa.
- **Scheda**: l'auto che vola verso la scheda è un ritaglio del fotogramma 3D appena disegnato (stessa posa, stesse ruote);
  il modello della scheda riparte dalla stessa rotazione e dallo stesso punto d'appoggio. Tolta l'ombra CSS della scheda
  senza WebGL: l'ombra è nel render.
- **Garage (SVG)**: la pianta è la stessa superellisse della scocca 3D (esponenti di muso e coda, coda affusolata della
  Bolha), fari alla stessa distanza dalla mezzeria, abitacolo dove stanno parabrezza e lunotto del modello, vetri scuri
  come nel 3D; tolte le righe sul retro di Pfiff e Bolha che il modello non ha. Tinte (`body` in `CARS`, usate anche da
  sagome e pulsanti delle misure) prese dalla fiancata del render.
- **Cursore**: nello stato «trascina» l'anello diventa una piccola capsula con la freccia ↔ dentro, centrata sul puntatore:
  un solo segno, non più anello e freccia staccati.
- Nessun file da togliere: `media/` contiene solo file usati (render, maschere del 3D, `thumb.jpg` rifatta).
  Nessun credito Higgsfield usato.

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
- Autovalutazione: lo slider, l'apertura e la scheda sono la parte più riuscita. Dalla quarta passata le auto sono modellate:
  reggono a 360°, nei primi piani di ruota e fari e da aperte, senza strappi né buchi. Restano auto stilizzate, un po'
  da modellino: niente pannelli separati, cofano del Knop a «V» più morbido che nel disegno, vetri senza spessore.
  Dalla quinta passata ogni auto è la stessa ovunque (modello 3D o suo render). Fluidità reale non verificata su GPU:
  lo slider ora disegna fino a tre modelli in un canvas a tutto palco.
