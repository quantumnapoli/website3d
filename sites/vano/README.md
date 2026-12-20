# VANO — portfolio di Two Buttons

Sito 1 della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`), trasformato nel portfolio dello studio
**Two Buttons**: il corridoio 3D resta, al posto delle opere di fantasia ci sono i nostri lavori online.
Slug e indirizzo restano `vano` / https://vano-flat-depth-concept.netlify.app/.

## Prompt del progetto

Ultima richiesta del committente (20/12/2026), testuale:

> dobbiamo modificarlo come se fosse un nostro portfolio, quindi mettere all'interno i nostri lavori

Il nome dello studio è quello usato dal committente ("progetti di Two Buttons"; vedi anche `sites/2buttons/README.md`).
Il segno grafico (due cerchi, blu `#3461ff` e rosso `#ff3b47`) è ripreso dal sito `sites/2buttons`.

Prompt originali del corridoio (19/12/2026), sul riferimento del corridoio wireframe:

> Sì, sono diversi effetti, in realtà. Dovrebbero essere due o tre siti diversi. Sicuramente fai l'effetto del corridoio nel nuovo sito. Te ne giro altri.

E, per tutta la collezione:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

## Dati del progetto

- **Brand**: Two Buttons (studio del committente). Nessun dato sullo studio è stato aggiunto: niente indirizzi, clienti,
  premi, anni, numeri o slogan. Copy breve e neutro ("Lavori selezionati", "Siti cinematici 3D").
- **Settore** (`sector` in `sites.json`): invariato (`art`); `sites.json` non è stato toccato.
- **Contatti / CTA**: nessuna. Il sito non aveva un contatto e non ne è stato inventato uno. Le uniche azioni verso l'esterno
  sono i link ai siti dei lavori ("Apri il sito", `target="_blank" rel="noopener"`).
- **Fonte dei lavori**: `sites.json` (campi `slug`, `name`, `sector`, `category`, `concept`, `url`, `collection`, `status`),
  solo `status: "live"`, esclusi `portfolio` e `vano`. 29 lavori. I dati sono in `lavori.js`, estratti da `sites.json`
  (il concept è riportato testuale). Collezione: campo `collection` vuoto → Vol. 01, `vol-02` → Vol. 02, `vol-03` → Vol. 03.
- **Anteprime**: copie di `sites/portfolio/thumbs/<slug>.jpg` in `img/lavori/<slug>.webp` (WebP qualità 78, lato lungo
  ≤ 1200 px: le sorgenti sono già 900×1125 e 1000×625, quindi non ingrandite). 25 su 29: **mancano le anteprime di
  Mando Burger, Smash Tag, All'Antico Vinaio e Artigian** (nessun file in `sites/portfolio/thumbs/`): non sono nel corridoio,
  compaiono nell'indice finale e, senza WebGL, con un riquadro col nome. Peso di `img/lavori/`: circa 1,6 MB.
- Le otto immagini generate della versione galleria (`media/marea.webp` … `media/neon.webp`) non servono più e sono state tolte.
  `media/thumb.jpg` è stata rifatta con uno screenshot del nuovo corridoio (900×1125).

## I lavori nel corridoio (16)

Il corridoio ne regge 16 senza perdere ritmo: un lavoro ogni 6,4 unità, alternati destra/sinistra, uno sul soffitto e uno sul
pavimento. **Criterio**: varietà di settori e di collezioni. Tutta la Vol. 02 (cinque settori diversi), sette Vol. 03 scelti
tra settori diversi (sedute, cuffie, bevande, motion design, pagamenti, bici, auto), quattro Vol. 01 scelti tra formati diversi
di food (burger, panini, chiosco/forno, paninoteca). L'ordine alterna le collezioni lungo il percorso.
Le Vol. 02 sono scatole luminose a spessore (cornice nera laccata), le altre tele con bordo avorio.

| # | Lavoro | Collezione | Settore / categoria | Parete |
|---|---|---|---|---|
| 01 | TONDO | Vol. 03 | sedute imbottite · brand di fantasia | destra |
| 02 | Rock Burger | Vol. 01 | Burger · Torino, Milano, Biella | sinistra |
| 03 | FOLD | Vol. 02 | Packaging e cartotecnica · brand di fantasia | destra |
| 04 | ECO | Vol. 03 | cuffie · brand di fantasia | sinistra |
| 05 | Con Mollica o Senza | Vol. 01 | Panini · Napoli, Milano, Roma e altre città | soffitto |
| 06 | CHROMA | Vol. 02 | Vernici e finiture · brand di fantasia | destra |
| 07 | MAZZO | Vol. 03 | portfolio di un motion designer · brand di fantasia | sinistra |
| 08 | LUME | Vol. 03 | carta di pagamento · brand di fantasia | destra |
| 09 | KINETIC | Vol. 02 | Attrezzature fitness · brand di fantasia | pavimento |
| 10 | Ciciolio | Vol. 01 | Chiosco · Bologna | sinistra |
| 11 | NUVOLA | Vol. 03 | bevande vegetali · brand di fantasia | destra |
| 12 | PLAYFORM | Vol. 02 | Playground e strutture ludiche · brand di fantasia | sinistra |
| 13 | MINIMA | Vol. 03 | microcar d’epoca · brand di fantasia | destra |
| 14 | PUOK | Vol. 01 | Paninoteca da asporto · Napoli | sinistra |
| 15 | MODULAR | Vol. 02 | Cucine componibili · brand di fantasia | destra |
| 16 | PIEGA | Vol. 03 | bici pieghevoli · brand di fantasia | sinistra |

Non nel corridoio (solo nell'indice finale): Skassapanza, Porcobrado, Tortora Chiaia, Ciccia e Briciole, Smashamo, Mando Burger,
Smash Tag, All'Antico Vinaio, Artigian (Vol. 01); Pila, Fucina, Orbita, Brina (Vol. 03). Il motivo è solo il criterio sopra
(e, per quattro, l'assenza dell'anteprima), non un giudizio sui lavori. Per cambiare la selezione basta modificare `CORRIDOIO` in `lavori.js`
(slug, parete, rapporto d'aspetto): il corridoio, la parete di fondo, l'indice e i contatori si adattano al numero di lavori.

## Indice di tutti i lavori online (29)

Lo stesso elenco chiude il sito (sezione `uscita`, "Indice completo", ogni nome è un link).

| # | Lavoro | Collezione | Categoria | Sito |
|---|---|---|---|---|
| 01 | Rock Burger | Vol. 01 | Burger · Torino, Milano, Biella | https://rockburger-3d-concept.netlify.app |
| 02 | Skassapanza | Vol. 01 | Burger · Torino | https://skassapanza-3d-concept.netlify.app |
| 03 | Ciciolio | Vol. 01 | Chiosco · Bologna | https://ciciolio-3d-concept.netlify.app |
| 04 | Con Mollica o Senza | Vol. 01 | Panini · Napoli, Milano, Roma e altre città | https://conmollicaosenza-3d-concept.netlify.app |
| 05 | Porcobrado | Vol. 01 | Street food · Cortona, Toscana | https://porcobrado-3d-concept.netlify.app |
| 06 | Tortora Chiaia | Vol. 01 | Burger & Co. · Napoli, Chiaia / Nazionale | https://tortorachiaia-3d-concept.netlify.app |
| 07 | Ciccia e Briciole | Vol. 01 | Burger · Firenze | https://cicciaebriciole-3d-concept.netlify.app |
| 08 | Smashamo | Vol. 01 | Smash burger · Roma | https://smashamoroma-3d-concept.netlify.app |
| 09 | Mando Burger | Vol. 01 | Smash burger · Firenze | https://mandofirenze-3d-concept.netlify.app |
| 10 | Smash Tag | Vol. 01 | Smash burger · Roma, Napoli, Cagliari e altre sedi | https://smashtag-3d-concept.netlify.app |
| 11 | All'Antico Vinaio | Vol. 01 | Schiacciateria · Firenze | https://allanticovinaio-3d-concept.netlify.app |
| 12 | Artigian | Vol. 01 | Gastronomia artigianale surgelata · Trentola Ducenta (CE) | https://artigian-art-of-taste.netlify.app |
| 13 | PUOK | Vol. 01 | Paninoteca da asporto · Napoli | https://puok-landing-202606.netlify.app |
| 14 | FOLD | Vol. 02 | Packaging e cartotecnica · brand di fantasia | https://fold-3d-concept.netlify.app |
| 15 | CHROMA | Vol. 02 | Vernici e finiture · brand di fantasia | https://chroma-3d-concept.netlify.app |
| 16 | PLAYFORM | Vol. 02 | Playground e strutture ludiche · brand di fantasia | https://playform-3d-concept.netlify.app |
| 17 | MODULAR | Vol. 02 | Cucine componibili · brand di fantasia | https://modular-3d-concept.netlify.app |
| 18 | KINETIC | Vol. 02 | Attrezzature fitness · brand di fantasia | https://kinetic-3d-concept.netlify.app |
| 19 | PILA | Vol. 03 | studio di web design · brand di fantasia | https://pila-flat-depth-concept.netlify.app |
| 20 | TONDO | Vol. 03 | sedute imbottite · brand di fantasia | https://tondo-flat-depth-concept.netlify.app |
| 21 | ECO | Vol. 03 | cuffie · brand di fantasia | https://eco-flat-depth-concept.netlify.app |
| 22 | NUVOLA | Vol. 03 | bevande vegetali · brand di fantasia | https://nuvola-flat-depth-concept.netlify.app |
| 23 | MAZZO | Vol. 03 | portfolio di un motion designer · brand di fantasia | https://mazzo-flat-depth-concept.netlify.app |
| 24 | FUCINA | Vol. 03 | piattaforma per creativi · brand di fantasia | https://fucina-flat-depth-concept.netlify.app |
| 25 | ORBITA | Vol. 03 | collezione di oggetti · brand di fantasia | https://orbita-flat-depth-concept.netlify.app |
| 26 | LUME | Vol. 03 | carta di pagamento · brand di fantasia | https://lume-flat-depth-concept.netlify.app |
| 27 | PIEGA | Vol. 03 | bici pieghevoli · brand di fantasia | https://piega-flat-depth-concept.netlify.app |
| 28 | BRINA | Vol. 03 | tè frizzante · brand di fantasia | https://brina-flat-depth-concept.netlify.app |
| 29 | MINIMA | Vol. 03 | microcar d’epoca · brand di fantasia | https://minima-flat-depth-concept.netlify.app |

## Concept

- **Idea portante**: il portfolio non si sfoglia, si cammina. Lo scroll è il passo lungo un corridoio pieno (intonaco, resina,
  lastre di luce) con i siti di Two Buttons appesi come quadri.
- **Protagonista**: le anteprime dei lavori, piani con spessore appesi alle quattro facce del corridoio, rapporto d'aspetto
  rispettato (4:5 e 16:10, nessuno stiramento), texture sRGB con filtro anisotropo.
- **Cosa esce dallo schermo**: il lavoro toccato si stacca dal muro, fa un giro su sé stesso (si vedono fianco e retro rosso con
  il cartellino TWO BUTTONS · numero · collezione · nome) e vola in primo piano accanto alla sua scheda.
- **Ingresso**: al posto delle lettere V-A-N-O ci sono **due bottoni 3D** (dischi a due fori, blu e rosso: il segno di
  Two Buttons) in piedi sul pavimento; si accendono uno alla volta durante il caricamento, seguono il puntatore e si aprono come
  battenti quando la camera li raggiunge.
- **Scheda**: numero e collezione, nome del progetto, concept (testuale da `sites.json`), Settore, Collezione (es. "Vol. 03 ·
  Flat Depth Collection"), indirizzo, pulsante **Apri il sito** (link all'url live, nuova scheda) e **Lavoro successivo**.
  Animazione di apertura invariata (volo con giro completo, camera che arriva con un arco, corridoio che si spegne, filo che lega
  la scheda all'anteprima, titolo per lettera); in più anche la sala chiara si spegne mentre la scheda è aperta, così il testo
  chiaro resta leggibile in entrambe le sale.
- **Luce**: sala scura per i primi otto lavori, sala chiara dal nono (portale a metà corridoio); il pulsante in alto inverte.
- **Palette e font**: nero `#0a0a0b`, avorio `#efece4`, segnale rosso `#ff3b47` (il secondo bottone), blu `#3461ff` solo nel logo
  e nel primo bottone. Bricolage Grotesque 800 e DM Mono.
- **Parete di fondo**: le 16 miniature su tre file (6 + 6 + 4), toccabili; poi si frantuma e la camera passa oltre.
- **Uscita**: foglio rosso pieno con "Il corridoio finisce qui. I siti restano online." e l'indice completo dei 29 lavori con link.
  Entrando nell'uscita la barra in alto e le tacche si ritirano per non sovrapporsi all'elenco.

## Storyboard

| # | Scena (`id`) | Scroll | Cosa succede | Tipografia |
|---|---|---|---|---|
| 1 | `ingresso` | 0-100vh | Caricamento: contatore, lastre che si accendono, due bottoni che si illuminano; scatto della camera; poi la camera passa tra i bottoni | "Lavori selezionati.", testo d'ingresso, "Scorri per entrare" |
| 2 | `corridoio` | 1200vh | 16 lavori (circa 60vh di scroll ciascuno), curva morbida, cambio di sala a metà | Nome del lavoro per lettera, `01 / 16`, collezione · categoria, "Apri la scheda", tacche a destra |
| 3 | scheda | al tocco | Il lavoro vola in primo piano; corridoio spento; scheda legata da un filo | Nome grande, concept, Settore / Collezione / Online, "Apri il sito", "Lavoro successivo" |
| 4 | `indice` | 260vh | Parete di fondo con le 16 miniature; poi la parete si frantuma | "Tutti i lavori, insieme." (in basso a sinistra, sul pavimento) |
| 5 | `uscita` | auto | Foglio rosso pieno | Titolo a parole, indice completo dei 29 lavori con link |

Indice a tutto schermo dal pulsante in alto (i 16 del corridoio, con collezione e categoria): porta alla campata del lavoro scelto.

## Loader → UI

| Elemento del caricamento | Diventa |
|---|---|
| Percentuale `000`→`100` | Vola sulla prima riga del titolo ("Lavori") e ne lascia salire il testo |
| Barra di caricamento | Lineetta di "Scorri per entrare" |
| Riga di stato "Accendo il corridoio · lavori 00/16" | Scivola al posto del suggerimento e cambia parola |
| Contatore dei lavori caricati (16) | Numero del pulsante Indice, che poi si srotola |
| Lastre del soffitto accese dal fondo | Luce del corridoio |
| Due bottoni accesi uno alla volta | Ingresso del corridoio (si aprono come battenti) |
| Punto di fuga | Logo (i due cerchi) |

## Accessibilità, touch, ripieghi

- Variante touch invariata: tocco per aprire, pulsante "Apri la scheda", trascinamento orizzontale per guardarsi intorno;
  su telefono la scheda sta sotto l'anteprima (riga "Online" nascosta: l'indirizzo è nel pulsante) e il filo si nasconde se
  taglierebbe il testo.
- `prefers-reduced-motion`: stessa sequenza, più corta, senza scatti né giri (verificato: nessun errore, scheda leggibile).
- **Senza WebGL** (`?nowebgl` o WebGL assente): `data-no-webgl` su `<body>`, griglia accessibile di **tutti i 29 lavori**
  (immagine, collezione · categoria, nome, concept, "Apri il sito"), messa prima dell'uscita; l'indice testuale dell'uscita
  in quel caso non si ripete.
- Pannello Indice con `data-lenis-prevent`: con 16 voci scorre anche su schermi bassi.

## Verifiche (20/12/2026)

- `NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=vano`: **PASS** (desktop e mobile, zero errori in console, zero 404).
- Screenshot Playwright guardati uno per uno (desktop 1440×900, iPhone 13, `?nowebgl`, movimento ridotto): ingresso con i due
  bottoni, corridoio scuro e chiaro, scheda aperta, parete di fondo, uscita con l'indice, indice a tutto schermo.
- `impeccable detect` sulla pagina servita: 0 problemi (una nota sui testi a capo, risolta con `text-wrap: pretty`).
  Sui file statici segnala un contrasto 1:1 sul pulsante Indice in hover: è un falso positivo (il detector risolve `--fg` e `--bg`
  allo stesso valore; in pagina l'hover è avorio su nero o nero su avorio).
- Corretto un difetto emerso con il titolo iniziale vuoto: alla prima opera il titolo del HUD restava spostato sopra il conteggio.

## Storia del progetto (versione galleria di fantasia, superata)

Le passate precedenti descrivono VANO quando era una galleria di arte digitale di fantasia con otto opere generate.
Meccaniche, luce e movimento descritti qui valgono ancora; nomi, testi e immagini delle opere no.

### Passata wow (19/12/2026)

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

### Terza passata: corridoio pieno, movimento fluido, schede wow (19/12/2026)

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

- Stato: completo in locale, non pubblicato (commit e deploy a cura del committente).
- Limiti: gli screenshot sono fatti con GPU software (un frame a 1440×900 costa circa mezzo secondo), quindi la fluidità reale
  non è misurabile qui. 16 texture invece di 8: caricamento iniziale più pesante (circa 1 MB di anteprime nel corridoio).
  Su telefono in verticale le miniature della parete di fondo sono piccole (restano toccabili e si aprono grandi).
  Quattro lavori live non hanno anteprima in `sites/portfolio/thumbs/` (vedi sopra).
- I lavori della Vol. 01 sono siti per marchi reali: il sito non dice che siano commissionati né ne usa i loghi; la nota in
  fondo precisa che nomi e marchi appartengono ai rispettivi titolari.
