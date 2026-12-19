# VANO — Un corridoio, otto opere

Sito 1 della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Valgono le deroghe della collezione:
nessun video, brand di fantasia, immagini generate dove servono.

## Prompt del progetto

Dal committente, sul riferimento del corridoio wireframe (19/12/2026):

> Sì, sono diversi effetti, in realtà. Dovrebbero essere due o tre siti diversi. Sicuramente fai l'effetto del corridoio nel nuovo sito. Te ne giro altri.

E, per tutta la collezione:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

## Dati del progetto

- **Brand**: VANO (di fantasia)
- **Settore** (`sector` in `sites.json`): `art`
- **Sito ufficiale**: nessuno
- **Riferimento**: pin "Immersive 3D Corridor Portfolio Website" (corridoio a griglia con i progetti appesi come in una mostra).
  Ripresi: corridoio a fil di ferro, opere su pareti, soffitto e pavimento, titolo dell'opera in basso a sinistra, tacche a destra,
  scheda accanto all'opera, sala chiara e sala scura. Nuovi: nome, testi, opere, lettere all'ingresso, parete di fondo, uscita.
- **Informazioni verificate**: nessuna, tutto è dichiaratamente di fantasia (vedi `concept-note`).

## Concept

- **Idea portante**: non si sfoglia, si cammina. Lo scroll è il passo lungo un corridoio (dalla terza passata pieno: intonaco, resina, lastre di luce).
- **Protagonista**: le otto opere, piani piatti appesi alle quattro facce del corridoio.
- **Cosa esce dallo schermo**: l'opera toccata si stacca dal muro, si piega come un foglio in volo e viene in primo piano
  accanto alla sua scheda. Al passaggio del cursore si solleva dalla parete.
- **Piani di profondità**: lettere V-A-N-O all'ingresso a quattro profondità (si aprono al passaggio), corridoio che si spegne in
  lontananza, opere, testi fissi in HTML.
- **Camera**: avanza con lo scroll lungo un corridoio che serpeggia appena; vicino a un'opera si gira verso di lei e si scosta
  verso la parete opposta; segue il puntatore, e su touch ondeggia da sola.
- **Luce**: sala scura per le prime quattro opere, sala chiara dalla quinta; il pulsante in alto inverte.
- **Palette e font**: nero `#0a0a0b`, avorio `#f2efe8`, un solo segnale `#ff4a1c`. Bricolage Grotesque 800 e DM Mono.
- **Call to action**: nessuna esterna. "Rifai il percorso" riporta all'ingresso.
- **WebGL**: sì (Three.js). È l'unico modo sensato di fare un corridoio in prospettiva che si percorre. Dalla terza passata
  il corridoio è pieno (vedi sotto): materiali fisici, luce d'ambiente, tone mapping.

## Storyboard

| # | Scena (`id`) | Scroll | Cosa succede | Tipografia |
|---|---|---|---|---|
| 1 | `ingresso` | 0-100vh | Apertura tracciata dal contatore, lettere che si accendono, scatto della camera; poi la camera le attraversa | Titolo in basso a sinistra, reveal per riga |
| 2 | `corridoio` | 900vh | Vuoto sotto i piedi, mezzo giro di avvitamento. Otto opere: destra, sinistra, soffitto, sinistra, destra, pavimento, destra, sinistra. A metà la sala diventa chiara | Titolo dell'opera che cambia, conteggio, tacche a destra |
| 3 | scheda | al tocco | L'opera vola in primo piano piegandosi; il resto si attenua; scheda con tecnica, formato, posizione | Titolo grande, righe di specifiche |
| 4 | `indice` | 260vh | Parete di fondo con le otto opere in miniatura, toccabili; poi la parete si frantuma e la camera passa oltre | "Tutte insieme, per una volta." |
| 5 | `uscita` | 100vh | Un foglio di colore pieno copre il corridoio | Titolo a parole, elenco delle opere |

Indice a tutto schermo dal pulsante in alto: porta alla campata dell'opera scelta.

## Immagini generate

Higgsfield `gpt_image_2_6_flare`, `quality: high`, `resolution: 1k`. Otto immagini, circa 18 crediti. Nessuna contiene testo.

| file | formato | soggetto (sintesi del prompt) |
|---|---|---|
| `media/marea.webp` | 4:5 | marina astratta a fasce di colore, disco di sole |
| `media/alveare.webp` | 1:1 | celle esagonali estruse, luce ambra |
| `media/semina.webp` | 16:9 | punti bianchi su verde che si raccolgono in un vortice |
| `media/controluce.webp` | 4:5 | lunga esposizione di un passo di danza, volto non riconoscibile, fondo rosso |
| `media/erbario.webp` | 4:5 | tre fiori sintetici blu e viola su nero |
| `media/moire.webp` | 1:1 | scacchiera deformata a vortice, bianco e nero |
| `media/corrente.webp` | 16:9 | linee verdi parallele ondulate su nero |
| `media/neon.webp` | 4:5 | tubi luminosi in una stanza di cemento |

Peso totale di `media/`: meno di 1 MB.

## Checklist (adattata alle deroghe Vol. 03)

- [x] Meccanica pseudo-3D legata allo scroll (camera lungo il corridoio, scrub) e al puntatore
- [x] Elemento che esce dallo schermo (opera che si stacca e viene in primo piano)
- [x] Almeno tre piani di profondità
- [x] Transizione non banale (cambio di luce a metà, foglio di colore pieno all'uscita)
- [x] Reveal tipografici
- [x] Microinterazioni: etichetta "Apri" che segue il cursore, sollevamento al passaggio, pulsanti
- [x] Variante touch: tocco per aprire, pulsante "Apri l'opera", ondeggiamento autonomo
- [x] Fallback senza WebGL (griglia di opere con testi) e `prefers-reduced-motion`
- [x] Zero errori in console, zero 404 (`scripts/test-sites.mjs --only=vano`: PASS)
- [x] Screenshot desktop e mobile guardati (ingresso, cinque opere, apertura, indice, cambio luce, parete di fondo)
- [ ] Video: non previsto (deroga)

## Passata wow (19/12/2026)

Il committente ha giudicato la prima versione "carina ma statica". UI, palette, font e testi sono rimasti; è cambiato ciò che succede.

- **Apertura** (loader e ingresso sono la stessa scena WebGL, senza tagli): schermo nero, un contatore vero (font + otto immagini,
  durata minima 1,6 s, massimo 6 s) traccia il corridoio dal punto di fuga verso chi guarda; al 100 le lettere V-A-N-O si
  accendono una alla volta in fondo, la camera arretra, poi scatta dentro il corridoio (campo che si allarga, scie), supera di
  poco il punto d'arrivo e si assesta. Il contatore esce verso l'alto e al suo posto sale il titolo. Si salta con clic, tasto o
  rotella (la sequenza corre a 4×). Con `prefers-reduced-motion`: circa mezzo secondo, niente scatto.
- **Corridoio con eventi**: curve più decise; tra la seconda e la quarta opera il pavimento sparisce (resta una passerella sopra
  un pozzo, linee in colore di segnale); tra la quarta e la sesta il corridoio si avvita di mezzo giro e la camera con lui;
  la velocità di scroll allarga il campo visivo, stira scie lungo le pareti, piega le opere e inclina il titolo.
- **Opere**: sono scatole, tre a spessore (Alveare, Erbario, Vetro acceso) con fianchi e retro pieni. Al passaggio si staccano
  dal muro, si girano verso chi passa e lasciano sul muro un'ombra piena in colore di segnale. All'apertura l'opera vola al
  centro piegandosi, la camera le fa un giro completo attorno, poi l'opera si accosta alla scheda.
- **Finale**: i 40 pannelli della parete di fondo si riempiono, si staccano insieme alle otto miniature e la camera li attraversa;
  lo spazio oltre la parete è del colore dell'uscita, che così arriva senza stacco.
- **Puntatore**: sguardo con più escursione, trascinamento per girare la testa (su touch trascinamento orizzontale), etichetta
  del cursore con stati ("Apri", "Gira"), pulsanti magnetici, anello di conferma al clic, titolo dell'opera che entra per lettera.
- **3D**: nessun modello generato né nuovo file: non c'è un prodotto, l'oggetto è lo spazio. Tutto procedurale in `main.js`
  (linee con shader proprio per tracciamento, nebbia e scie; scatole con shader di piega). Nessun postprocessing.
- **Crediti Higgsfield spesi in questa passata**: 0. Nessuna immagine nuova.
- **Struttura**: `corridoio` 900vh, `indice` 260vh (arrivo alla parete, sosta, frantumazione). `window.__vano` conservato
  (in più: `panels`, `intro`, `head`, `goTo`, `scrollForZ`).

## Terza passata: corridoio pieno, movimento fluido, schede wow (19/12/2026)

Il committente, sulla versione online (testuale): «fa schifo vano, non farlo con la rete, fallo pieno e il movimento deve essre
fluido, l'apertura delle schededeve esser epiù wow». Poi, per tutti i siti: «devi migliorare l'integrazione tra il loading e l'UI».

- **Corridoio pieno, niente rete**: pareti d'intonaco (texture disegnata su canvas: grana, giunto tra le lastre ogni 6 unità,
  scuretto d'ombra sotto il soffitto, usata anche come bump), pavimento in resina lucida che riflette l'ambiente, soffitto
  opaco con 42 lastre di luce incassate, battiscopa in colore di segnale, due portali pieni (ingresso e cambio di sala).
  Luce: `RoomEnvironment` + `PMREMGenerator`, una luce dall'alto, una lampada che accompagna la camera, nebbia che fa calare
  la luce in fondo, `NeutralToneMapping` (tiene fedeli il segnale arancio e le immagini), uscita sRGB. Ogni opera ha un'ombra
  di contatto morbida sul muro (che si allarga e scende quando l'opera si stacca) e un alone di faretto sopra (solo sala scura).
- **Opere come oggetti**: tele con spessore vero (`RoundedBoxGeometry`, bordo avorio) e scatole luminose (Alveare, Erbario,
  Vetro acceso: cornice nera laccata); retro arancio con il cartellino dell'opera. Al passaggio si staccano dal muro e si girano;
  al passaggio del cursore si inclinano dove le si "preme".
- **Lettere V-A-N-O**: volumi estrusi (`ExtrudeGeometry` da forme disegnate a mano), fronte avorio e fianchi arancio, in piedi
  sul pavimento con ombra; seguono il puntatore e si aprono come battenti quando la camera le raggiunge. Il passo tra le
  lettere è più largo della lettera stessa: con il passo stretto la N copriva metà della O e la parola si leggeva «VAND».
- **Movimento fluido**: lo scroll dà solo il bersaglio, la camera lo raggiunge con uno smorzamento esponenziale per frame (dt);
  tolti avvitamento di mezzo giro e pozzo; curve più morbide. Un solo ciclo (ticker GSAP, lo stesso di Lenis), renderer proprio
  (non `createStage`) che disegna solo se la camera o qualcosa si muove. DPR massimo 2 (1,5 su telefono). Su touch la camera non
  segue i tocchi (prima un tocco poteva girarla).
- **Scheda**: tutto discende da un solo valore `focus.t` (0 = al muro, 1 = davanti alla camera), animato in modo lineare;
  le curve stanno nelle fasi. L'opera si stacca lungo la normale, vola su una curva facendo un giro completo (si vedono fianco e
  retro arancio), arriva di tre quarti; la camera le vola davanti con un piccolo arco e ruota per lasciare spazio alla scheda;
  il corridoio si spegne (ambiente, luci e nebbia che si stringe) e un faro si accende sull'opera. La scheda è legata all'opera:
  segue il bordo proiettato dell'opera, unita da un filo arancio che si srotola; il titolo entra per lettera. A scheda aperta
  l'opera si trascina e gira con inerzia (calamita verso il fronte), si inclina col puntatore; un tocco sull'opera la fa girare,
  un tocco fuori, Esc, la rotella o la X la rimettono al muro. Chiusura = percorso inverso, interrompibile e riapribile in ogni
  istante senza scatti (prima chiudere a metà giro faceva saltare la camera). "Opera successiva" chiude, cammina e apre la prossima.
- **Loader e UI sono la stessa cosa**: il fondo del loader è già il corridoio (stesso canvas, stesse lastre che si accendono dal
  fondo verso chi guarda seguendo il caricamento vero). Percentuale → vola e si ridimensiona sulla prima riga del titolo, poi esce
  dallo stesso taglio da cui sale il titolo; barra di caricamento → lineetta di "Scorri per entrare"; contatore delle opere
  caricate ("08") → "08" del pulsante Indice, che poi si srotola; riga di stato → scivola al posto del suggerimento e cambia
  parola; testo d'ingresso → si srotola dal suggerimento; punto di fuga → logo (che è il corridoio visto di fronte).
- **Crediti Higgsfield spesi in questa passata**: 0.

## Stato e note

- Stato: completo in locale, non pubblicato.
- Limiti: gli screenshot sono fatti con GPU software, la fluidità su hardware reale non è stata misurata. Su telefono in verticale
  le miniature della parete di fondo sono piccole (restano toccabili e si aprono grandi). Le linee sono a 1 px: su schermi molto
  densi risultano sottili.
- Limiti della terza passata: con la GPU software dei test un frame a 1440×900 costa circa mezzo secondo, quindi la fluidità
  reale non è misurabile qui (le pellicole sono girate con tempo finto). Senza WebGL la griglia di ripiego compare dopo il foglio d'uscita (comportamento precedente, non toccato).
- Autovalutazione: impatto visivo 9, originalità 7 (la struttura segue da vicino il riferimento, come richiesto), animazioni 9,
  qualità media 8, fluidità scroll non misurata su hardware reale, mobile 8, storytelling 8, complessivo 8,5.
