# Two Buttons — The Loft

Il sito di Two Buttons raccontato come uno spazio da visitare: un loft-studio di design in 3D, visto dall'alto come un
plastico. Ogni area della stanza è una sezione del sito: la si clicca, la telecamera ci vola dentro e partono le
interazioni di quell'area.

Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe scritte qui sotto.

## Prompt del progetto

Riportato testuale. Il messaggio era accompagnato da un'immagine di riferimento: uno studio isometrico "Two buttons"
in sezione (due persone, scrivania con monitor, scaffali, salotto con poltrone e tappeto rosso, set video con insegna
al neon, cabinato arcade e flipper, bordo della pedana con LED rosso).

> https://pmndrs.github.io/examples/threejs-journey-lv-1-fisheye/
>
> È bellissimo ricreare qualcosa di simile dove la stanza è un loft di uno studio di design, con pareti
>
> Chi inizia a farlo come se fosse un vero e proprio sito dove poi su ogni area si può cliccare e avviene una sorta di navigazione: può essere che la telecamera arriva a quell'area e partono poi le varie interazioni.

**Interpretazione** (il messaggio si interrompe a "con pareti"): pareti come nell'immagine di riferimento (doghe scure,
pannelli rossi, bordo bianco della sezione) più una grande finestra industriale da loft con lo skyline al tramonto.
"Chi inizia" letto come "quindi inizia".

## Dati del progetto

- **Brand**: Two Buttons (fino al giro 24 scritto "2Buttons"), agenzia del committente (stesso brand di `sites/2buttons/`, di cui questo è una seconda versione).
- **Settore** (`sector`): `agency`
- **Sito ufficiale**: non ancora
- **Materiali usati** (tutti già presenti in `sites/2buttons/`, copiati qui):
  - `fonts/Gatega-*.woff2` (copyright agnyhasyastudio): usato fino al giro 27, poi tolto.
  - `fonts/NeueHelvena-Variable.woff2`: Neue Helvena (Zippie Letras), fornito dal committente: un solo file variabile con spessori 200-900 e larghezze 75-125, per titoli e numeri (giro 29).
  - `fonts/Fustat-*.woff2` (Google Fonts, SIL Open Font License), richiesto dal committente per il testo.
  - `media/work/*.webp` e `*.mp4`: copertine e registrazioni dello scroll dei siti nel Portfolio e negli Experiment.
- **Informazioni verificate**: nome dello studio, i due soci (Massimo, Guglielmo), le quattro categorie
  (Product experiences, Brand experiences, Cultural experiences, Digital activations), i testi delle sezioni e i link dei lavori, tutti
  ripresi dal sito `sites/2buttons/`. Nessun servizio, cliente, indirizzo o contatto inventato.

## Seconda richiesta (testuale)

> Perfetto, ma siamo ancora a livelli molto basic: rispetto a quello che ti ho dato io non hai rispettato proprio il clay 3D. Fallo come ti ho mandato io, aumenta il numero di triangoli, utilizza tutte le tecnologie possibili, devi migliorare tantissimo. Devi migliorare i dettagli sul videogioco. Mi piace che hai messo gli esperimenti all'interno, ma se clicco nel videogioco deve entrare dentro e deve partire poi l'esperimento. Migliora ancora, migliora tantissimo.

Da qui la versione 2 (clay):

- **Resa clay come il riferimento**: fondo chiaro lilla, plastico ad alta chiave, bordi della sezione bianchi e spessi,
  pavimento scuro lucido che riflette, ombre morbide e occlusione ambientale, oggetti tutti arrotondati.
- **Tecnologie**: occlusione ambientale GTAO a risoluzione ridotta con denoise; ombre VSM 4096 morbide; riflesso del
  pavimento con camera specchiata, piano di taglio obliquo e mipmap per la sfocatura; bloom solo sull'HDR sopra soglia
  (neon, LED, lampadine); RectAreaLight della finestra, spot sul logo, luci puntiformi; ambiente PMREM; MSAA su render
  target half-float; tone mapping Neutral; lente finale (barilotto, aberrazione, vignetta, grana, curvatura CRT).
- **Geometria**: kit clay in codice (`clay.js`): box arrotondati, torniti, estrusioni con smusso, tubi; logo e insegna
  in `TextGeometry` estrusa e neon come tubi lungo i contorni dei glifi; foglie in `InstancedMesh`; le parti statiche
  vengono unite per materiale (`bake`) per tenere bassi i draw call con molti più triangoli.
- **Arcade molto più dettagliato** (`models/arcade.js`): fianchi sagomati con T-molding, marquee retroilluminato,
  griglia altoparlanti, pannello comandi inclinato con joystick e pulsanti concavi, CRT curvo con vetro, gettoniera
  illuminata; accanto un flipper completo (campo di gioco, bumper, alette, lanciapalla, alzata luminosa).
- **Entrare nel videogioco**: clic sullo schermo del cabinato (o "Press start", o Invio nell'area) → la camera vola
  davanti al CRT e ci entra, lo schermo si curva e lampeggia, e parte l'esperimento vero a tutto schermo (il sito del
  concept in un iframe, con la registrazione dello scroll mentre carica). Prev/Next cambiano gioco, "Open ↗" lo apre
  in una scheda, Esc o "Exit" riportano la camera fuori dallo schermo.
- **The method diventa il biliardo** del riferimento: quattro palle numerate = Attract, Engage, Remember, Act. Clic su
  una palla (o sul passo nel pannello): la stecca si allinea, colpisce la bianca e la palla va in buca. "Play all four"
  e "Rack them again".

## Terza richiesta (testuale)

> Rispetto al sito iniziale che ti ho mandato hai fatto proprio una cosa super basic. Potevi copiare veramente tutte le
> interazioni; praticamente non posso muoverlo, non ci posso navigare dentro all'interno dei loft

> cambia il font in fustat (per il body) lascia quello per i titoli

- **Navigazione libera come nel riferimento** (`CameraControls` di drei, riscritto in `controls.js`): trascinare ruota
  attorno al punto guardato, rotella e pinch avvicinano verso il cursore, tasto destro / Maiusc / due dita spostano,
  doppio clic (doppio tocco) porta la camera in quel punto, WASD sposta, Q/E ruotano, R/F avvicinano. Tutto smorzato.
  Le pareti fanno da collider: la camera non le attraversa, si avvicina lungo la stessa linea.
- **Walk**: pulsante nella barra. La camera scende ad altezza d'occhi dentro il loft, obiettivo grandangolare e fisheye
  più marcato; WASD o frecce per camminare, trascinare per guardarsi attorno, doppio clic per andare in un punto, Esc
  per uscire.
- **Clic ovunque**: ogni oggetto interattivo risponde anche nella navigazione libera; se sei lontano dalla sua area la
  camera ci vola, se ci sei vicino l'oggetto risponde subito. Al passaggio del mouse l'oggetto rimbalza (come il cubo
  del riferimento) e un'etichetta dice cosa fa il clic.
- **Animazioni idle del riferimento**: la testa dei due personaggi vaga con una molla smorzata (come la testa di Sudo),
  la camera oscilla appena attorno al suo asse, le foglie delle piante ondeggiano (come `MeshWobbleMaterial`).
- Pannelli: si aprono quando arrivi in un'area e si chiudono quando te ne allontani; allontanandoti del tutto torna la
  vista d'insieme. Lo scroll della pagina non c'è più (solo nel fallback senza WebGL).
- **Font**: Fustat (Google Fonts, OFL, self-hosted in `fonts/`) per il testo; dal giro 29 Neue Helvena (fornita dal committente, in `fonts/`) per titoli e numeri.

## Quarta richiesta (testuale)

> Ho visto la parte del biliardo. Mi piace molto, ma ovviamente deve essere molto più realistica, quindi non può tirare
> da solo. I movimenti devono essere più fluidi. Inoltre, all'interno dell'ufficio devi creare un'area bar fighissima,
> molto bella. E metti anche una console, dove facciamo tutta la parte che abbiamo fatto per l'altro sito e la mettiamo
> sulla console. tipo il mixer. Quando premi sul mixer, si crea direttamente l'area di tutte le cose che puoi muovere:
> gli alti, i bassi e tutte le altre regolazioni. Per quanto riguarda il bar, devi creare la possibilità di avere una
> serie di gin room su questo spazio e inventarci qualcosa con i cocktail. Quindi, magari quello può essere il
> "contattaci": prendiamoci un cocktail insieme e ne discutiamo. Altra cosa: quando clicco sullo schermo del computer
> (per massimo), se faccio o tengo premuto mi si avvicina allo schermo ed esce tutta l'animazione che avevamo fatto
> sull'altro quando faccio click and hold. per guglielmo idem, vedi tu dove metterlo

- **Biliardo vero** (`billiards.js`): tira l'utente. Si preme sul panno e si trascina indietro come una fionda (più si
  tira, più forte è il colpo; su desktop la stecca segue il puntatore), oppure potenza + "Shoot" nel pannello. I passi
  01–04 mirano alla loro palla (solo aiuto: non tirano mai) e una traiettoria tratteggiata mostra bianca, palla colpita
  e punto d'impatto. Fisica a passo fisso 240 Hz: rotolamento con attrito, urti elastici fra palle con istante di
  contatto esatto (urto continuo, l'angolo della palla colpita è quello vero), sponde con le bocche delle buche e le
  punte delle sponde, palle che scivolano nella buca, bianca in buca che torna sul suo punto. 14 palle (le 4 del
  metodo più 10 numerate), rotazione di rotolamento reale, suoni sintetizzati di stecca, urti, sponde e buca.
- **Il bar** (nuova area 07): bancone a isola in marmo con fronte scanalato del colore del mood, parete retroilluminata
  in onice con mensole di vetro e una parete di bottiglie (gin, vodka, rum, tequila, whisky, vermouth, bitter, liquore
  al caffè, triple sec), insegna al neon "Let’s talk.", sgabelli, attrezzi (shaker, mixing glass, jigger, frutta).
  Sei classici (Negroni, Gin & Tonic, Daiquiri, Margarita, Old Fashioned, Espresso Martini) preparati sul bancone:
  le bottiglie volano e versano, shaker / mescolato / costruito nel bicchiere, il liquido sale nel bicchiere giusto,
  ghiaccio e guarnizione, poi il drink scivola verso di te. Clic su una bottiglia: il prossimo classico che la usa.
- **Contatto = un cocktail insieme**: sotto il drink scelto, un modulo Netlify Forms (`cocktail`: nome, email, tipo di
  progetto, idea, drink scelto) con honeypot. Nessun indirizzo email inventato: le richieste arrivano nel pannello
  Netlify del sito.
- **La console DJ** accanto al bar (piatti, mixer, LED, cassa): un clic porta la camera al banco e apre lo stesso mixer
  del sito 2Buttons (`mixer.js`, `music.js`, `sound.js` copiati), con in più **Highs** e **Lows** (shelving EQ sul
  master). La musica parte da sola; piatti, fader, manopole, LED e woofer 3D seguono il mixer. Il pulsante "Sound"
  nella barra apre lo stesso mixer da ovunque.
- **Click and hold**: sopra i monitor di Massimo e lo storyboard di Guglielmo (schermo su cavalletto accanto alla sua
  poltrona, che fa scorrere le sue schermate) compare il cerchio "Click and hold". Un clic avvicina la camera allo
  schermo; tenendo premuto la camera ci entra mentre l'anello si carica, e si aprono i ricordi a tutto schermo
  (`world.js` del sito 2Buttons, con le stesse immagini e la stessa musica); al rilascio si torna. Da tastiera e touch:
  i pulsanti "Hold for memories" nei pannelli.

## Quinta richiesta (testuale)

> Allora, una cosa che devi fare è mettere i suoni; devi metterli assolutamente ovunque: tasti, tastini e cose del
> genere. Dopodiché il run code deve aprirsi dentro il monitor, che deve essere all'80% in modo che si veda, senza
> diventare full screen, sia per Massimo che per Guiglielmo. Inoltre, devi eliminare completamente tutte queste finestre
> che si aprono, che sono modali e bruttissime. La stessa cosa per gli esperimenti: devi arrivare e rimanere all'80% nel
> videogioco. Quindi devi lasciare tutto intorno, riempirlo di suoni e fare tutta una serie di cose che vadano a creare
> l'effetto wow. Aggiungi il loading iniziale. Il flipper fa veramente cagare: o lo fai reale, mettendo proprio tutti i
> suoni e i tasti, rendendolo un flipper reale, oppure lo togli. Però potremmo farlo diventare veramente fatto bene. Il
> biliardo, idem: devi aggiungere i suoni e inventarti qualcosa, non può essere solo un biliardo messo lì. Riusciamo a
> mettere uno dei personaggi, o tutti e due, a utilizzare la stecca?E poi è molto difficile capire come si tira nel
> biliardo. Anche il bar è molto dozzinale. O lo facciamo bellissimo, mettendo meno bottiglie e selezionandone alcune
> per fare pochi cocktail? Metti veramente quelle che si vedono, ma in pochissime quantità. Devi mettere un barman e
> farlo quasi reale.

> Tutto attorno, poi, al posto invece del vuoto bianco metti un giardino. Poi tutta quest'area va bene così, ma a quel
> punto metti un logo 2Buttons, che poi ti passo in seguito, anche come se fosse un'insegna. Il giardino deve riempire
> tutto intorno. Mettici magari delle panchine, come se questo posto fosse in un parco. Non dobbiamo mai vedere il
> vuoto intorno. Bene.

- **Loading iniziale**: i due bottoni rosso e blu che si riempiono, percentuale vera del caricamento, poi la scelta
  "Enter with sound" / "Enter quietly" (l'audio del browser parte solo dopo un gesto).
- **Suoni ovunque** (`loftsfx.js`, tutto sintetizzato con Web Audio sul bus di `sound.js`, nessun file da scaricare):
  hover e clic di ogni bottone, menu, voli della camera e atterraggio, hover e clic sugli oggetti 3D, lampada,
  tastiera di Massimo durante "Run the code", accensione e spegnimento degli schermi, gettone, avvio, pulsanti e
  ambiente dell'arcade, flipper completo (alette, bumper, slingshot, bersagli, lanciapalla, rotolamento, drain,
  replay), biliardo (gesso, stecca, urti, sponde, buca, applauso), bar (bottiglie, versate, ghiaccio, shaker,
  cucchiaino, bicchiere sul marmo, scivolata, brindisi).
- **Niente più modali**: i ricordi di Massimo e di Guglielmo si aprono **dentro** il loro schermo (render target sul
  monitor e sullo storyboard), con la camera che si ferma quando lo schermo occupa circa l'80% della vista; resta solo
  una didascalia e "Step back". Anche "Run the code" porta la camera sul monitor all'80%.
- **Esperimenti all'80%**: la camera si mette dritta davanti al cabinato e il gioco gira nell'iframe allineato al CRT a
  ogni frame (78% della vista su desktop, 92% su telefono); il loft resta tutto intorno. Accensione con la riga del
  tubo catodico che si apre, spegnimento che si richiude, marquee che lampeggia, gettone e jingle.
- **Flipper vero** (`pinball.js`): fisica 2D sul piano di gioco con sottopassi, alette con velocità di superficie,
  lanciapalla da caricare, 3 bumper, 2 slingshot, 3 bersagli a caduta e 2 fissi, corsie in alto con moltiplicatore,
  ball save, 3 palle, record salvato, display a punti nell'alzata. Si gioca da tastiera (frecce, Z/M, Shift, Spazio) o
  toccando le due metà dello schermo; Esc o "Exit" per uscire.
- **Biliardo più chiaro**: si preme sul panno **dove deve andare la bianca**, si tiene premuto mentre l'anello si carica
  (percentuale) e si lascia per tirare. A tirare è **Guglielmo** (`cueplayer.js`): lascia la poltrona, si mette dietro
  la bianca, si china sul tavolo con la mano del ponte sul panno e l'altra sulla stecca (IK a due ossa, `ik.js`).
- **Bar curato**: quattro cocktail (Negroni, Gin & Tonic, Daiquiri, Old Fashioned) e si vedono **solo** le cinque
  bottiglie che servono (gin, vermouth rosso, bitter, rum bianco, whisky): una per spirito in vetrina sulla mensola
  centrale, una di servizio sul piano; sopra e sotto pochi bicchieri e un vaso di limoni. Il **barman** (`barman.js`:
  camicia bianca, gilet e grembiule scuri, papillon, capelli brizzolati e baffi) si gira, prende le bottiglie dalla
  parete e versa, tiene fermo il mixing glass e mescola, agita lo shaker a due mani, guarnisce e fa scivolare il
  bicchiere verso di te; a riposo passa il panno sul marmo e guarda chi arriva.
- **Parco intorno al loft** (`park.js`): piazza in pietra, prato fino all'orizzonte con colline, vialetti in ghiaia,
  alberi mossi dal vento, siepi, aiuole nei colori dei due bottoni, panchine rivolte verso il loft, lampioni, cielo con
  nuvole e nebbia di distanza: da nessuna inquadratura si vede il vuoto. Insegna 2Buttons su due montanti dietro la
  parete di fondo, con un logo segnaposto in attesa del file del committente (arrivato con la ventiduesima richiesta).

## Sesta richiesta (testuale)

> Molto meglio, ma ci sono ancora delle problematiche. C'è un glitch sulla persona di cui diremo: scompare, ricompare,
> non si capisce bene.
>
> Inoltre, le sedie sono sbagliate: hanno una seduta, ma non sono fatte bene. Infine, compaiono ancora quelle modali che
> non vanno; si ritrova un sistema diverso, molto più figo, rispetto a quello.Inoltre, nel 3D di Massimo le mani vanno a
> vuoto. Bisogna quindi migliorare anche il viso, che deve assomigliare a lui. L'obiettivo è cliccare proprio sulla
> persona e trovare un sistema per renderla reale, magari facendola diventare una persona vera. Anche solo cliccando
> dovrà apparire lui in una foto o in un video, con mani o due foto, sia di guglielmo  che per Massimo.
>
> Inoltre il barman lo farei molto meglio: i bicchieri sono trasparenti e non funzionano. Secondo me, quando si clicca
> sul barman deve scattare: "Benvenuti in 2buttons, Cosa posso servirle?". Si può scegliere tra un Negroni, uno Spritz e
> un Gin Tonic."
>
> il portfolio deve miglioorare, dobbiamo vmettere i video non capisco perchè non ci riusciamo.
>
> Dobbiamo assolutamente migliorare tutti i suoni. Soprattutto nel flipper, che ho visto è molto più carino ma non
> funziona.
>
> Quindi il flipper potrebbe essere un qualcosa per avere una consulenza gratuita: se arrivi a fare dei punti, ti si
> apre un pop-up in cui mettere l'email e il numero di telefono per essere richiamato. Nel computer dove c'è il podcast,
> mettici un logo o un video che gira all'interno del monitor.
>
> Metti tutto sul possibile, anche nel bar quando fai i cocktail, quando giri il cocktail.
>
> Quando giochi a biliardo e tiri, a un certo punto la stecca va a finire sul tavolo. Non la mettere lì.
>
> Oltre a tutto questo, farei una ricognizione di tutto quello che è stato fatto e fammi 10 migliorie sia in ambito UI,
> sia in ambito UX, sia in ambito grafico. Falla direttamente e non chiedere nulla.

Con tre schermate allegate: Massimo alla scrivania con le mani a vuoto lontane dalla tastiera, il barman con il
mixing glass quasi invisibile, la scrivania del podcast con il monitor.

Cosa è cambiato:

- **Guglielmo non scompare più**: prima c'erano due figure (una in poltrona, una al biliardo) che si scambiavano con
  un fondu. Ora è una sola (`guglielmo.js`): si alza dalla poltrona, va alla rastrelliera, prende la stecca, cammina
  fino al tavolo girandogli intorno, tira, poi rimette la stecca e torna a sedersi.
- **La stecca non resta mai sul tavolo**: sta nella rastrelliera accanto al salotto o in mano a Guglielmo.
- **Massimo**: tastiera e sedia avvicinate, mani sui tasti con cinematica inversa (`ik.js`), dita che battono.
- **Visi rifatti** (`models/people.js`, `buildHead`): cranio ovale, mento, naso, sopracciglia, capelli e barba per
  ciascuno (Massimo: capelli corti e barba di tre giorni; Guglielmo: capelli all'indietro, barba piena e baffi).
  Restano pupazzi stilizzati: la somiglianza vera la danno le foto.
- **Clic sulla persona → la persona vera** (`peoplecards.js`): sopra la testa escono due stampe, il ritratto a colori
  e quello in bianco e nero (`media/people/`, le stesse foto del sito 2Buttons), con nome e riga del sito. Vale per
  Massimo e per Guglielmo, anche dall'etichetta "Meet …".
- **Sedie da ufficio rifatte** (`models/furniture.js`): schienale curvo, seduta imbottita, base a cinque razze con ruote.
- **Niente più pannelli**: le schede laterali sono sparite. Ogni area ha una didascalia in basso a sinistra, i
  comandi stanno **sugli oggetti** come richiami con il filo (codice e ricordi sui monitor, categorie sugli oggetti
  delle mensole, Strategy ed Execution sui due bottoni veri, le quattro mosse sulle palle, il sito accanto allo
  schermo) e le azioni in una barra in basso. Sul telefono i richiami diventano una fila che scorre.
- **Bar**: il barman si clicca e all'arrivo saluta con la mano: "Welcome to 2Buttons. What can I get you?" in un
  fumetto con **Negroni, Spritz, Gin Tonic**. Bicchieri con bordo e fondo ben visibili, calice per lo Spritz,
  bottiglia di prosecco e soda; i cocktail costruiti nel bicchiere vengono girati con il cucchiaio. Il modulo di
  contatto è il conto: esce solo con "Talk about your project".
- **Flipper**: partiva male perché il fuoco finiva sul pulsante Exit (lo Spazio chiudeva il gioco) e la prima
  pressione serviva solo ad avviare. Ora Spazio (o tenere premuto sul telefono) lancia subito. A **3 000 punti** si
  vince la consulenza gratuita: esce il biglietto con email e telefono (Netlify Forms, modulo `consultation`); in
  basso una barra mostra quanto manca.
- **Portfolio con i video**: i cinque siti online sono stati registrati mentre scorrono (`media/work/*.mp4`, 12 s
  l'uno) e girano sul maxischermo del set; lontano dal set il video si ferma.
- **Monitor del podcast**: sulla scrivania di montaggio gira in loop la sigla 2Buttons (i due bottoni che cadono e si
  premono, il nome che si scrive, la forma d'onda della registrazione).
- **Suoni**: riscritti in sintesi più piena (`loftsfx.js`): bobine, campane e knocker del flipper, fanfara del premio,
  glu-glu della versata, ghiaccio, cucchiaio che gira nel bicchiere, campanello del bancone, stampantina del conto,
  passi di Guglielmo, scatto delle foto. Campioni registrati veri richiedono crediti a pagamento: non usati senza
  il via del committente.

Le dieci migliorie della ricognizione (oltre alle richieste):

| # | Ambito | Miglioria |
|---|---|---|
| 1 | UI | Richiami ancorati agli oggetti con filo e punto (due respiri all’arrivo, poi fermo), al posto delle schede |
| 2 | UI | Barra delle azioni in basso, una per area, con l'azione principale in evidenza |
| 3 | UI | Sul telefono: fila di richiami che scorre, con sfumatura finché c'è altro da vedere |
| 4 | UX | Tasti 1–7 per saltare a un'area, 0 per la vista d'insieme |
| 5 | UX | Flipper: traguardo del premio sempre in vista ("… to a free consultation") |
| 6 | UX | Esc chiude prima ciò che è aperto (foto, conto, biglietto), poi esce |
| 7 | UX | Il video del portfolio e il flipper si fermano quando non si guardano |
| 8 | Grafica | Vetro leggibile: bordo, fondo e tinta su bicchieri e mixing glass |
| 9 | Grafica | Dissolvenza del maxischermo senza tessere residue a fine passaggio |
| 10 | Grafica | Schermi vivi: sigla animata sul monitor di montaggio, foto stampate sopra le persone |

## Settima richiesta (testuale)

> devi sistemare questo
> poi le foto di massimo e guglielmo sono tropo semplici, inventiamoci qualcosa di più wow

Con una schermata allegata: la gamba di Guglielmo che passa dentro la poltrona.

> Inoltre, il sito deve essere in italiano. Poi facciamo una versione in inglese. L'altra cosa importante: dovresti
> provare ad allargare tutto lo studio. Dovresti fare una porta per entrare in bagno sul lato sinistro, dove sta
> Massimo, in fondo al muro, dove ci sono i prodotti. Lì facciamo una porta segreta, e nel bagno ci mettiamo altre cose
> fighe.

Cosa è cambiato:

- **Poltrona**: il guscio a U era girato al contrario, quindi la parete davanti (alta come i braccioli) tagliava le
  cosce di chi si siede. Girato di mezzo giro: ora la parte piena fa da schienale (`models/furniture.js`).
- **Massimo e Guglielmo come ologrammi** (`peoplecards.js`): al clic, accanto alla figura si accende una pedana di
  luce nel suo colore, sale un cono con particelle e la foto vera scontornata si materializza dal basso, a grandezza
  naturale, con una linea di scansione. Ogni 6 s il segnale ha un glitch (fette spostate, colori separati) e per un
  attimo passa al ritratto in bianco e nero; attorno gira una fascia con nome e ruolo; una luce colorata bagna la
  stanza. Suoni nuovi: accensione, spegnimento, glitch. Esc o un altro clic lo spengono.
- **Studio più largo**: da 16 a 21 m. Il muro sinistro è andato 3,5 m più in là, il destro 1,5 m; le aree si sono
  spostate con il loro muro, la finestra è stata ricentrata, il parco e le siepi allargati (`loft.js`, `XL`/`XR`,
  `ZONE_DX`).
- **Il bagno segreto** (`bath.js`), in fondo a sinistra, dietro la parete dei prodotti: una libreria nera con libri,
  cuffie, macchina fotografica e piante. Il libro rosso si inclina, la libreria ruota verso lo studio, il tetto si
  alza e la parete davanti scende nel pavimento. Dentro: piastrelle blu lucide, pavimento alla veneziana, vasca piena
  di palline rosse, blu, bianche e gialle (ci si tuffano le mani e saltano), paperella da strizzare, water d'oro con
  lo sciacquone che fa il vortice, specchio tondo con riflesso vero che si appanna e su cui compare "ciao", neon rosso
  e blu, portasciugamani d'oro. Esc o "Esci" per tornare.
- **Italiano di base, inglese con `?lang=en`** (`i18n.js`): l'HTML e le stringhe del codice sono in italiano; il
  dizionario inglese ha per chiave il testo italiano. Il pulsante IT/EN sta nella barra (desktop) e in fondo al menu
  delle aree (tutti gli schermi); la scelta resta salvata. Il claim del neon diventa "Crea qualcosa di cui
  parleranno." (il font 3D non ha lettere accentate). Traduzione nostra del testo del sito 2Buttons, che è in inglese.
- Barra in alto: l'etichetta dell'area ora sta nel flusso e si accorcia invece di finire sotto i pulsanti.

## Concept

- **Idea portante**: lo studio è il sito. Si entra dall'alto, si vede tutto il loft come un diorama; ogni area è una
  sezione e si visita volandoci dentro.
- **Lente**: come il riferimento pmndrs, il render passa per un effetto fisheye (distorsione a barile, aberrazione
  cromatica, vignetta, grana) che aumenta durante i voli. Pin e clic sugli oggetti usano la stessa distorsione
  invertita, quindi restano agganciati al punto giusto.
- **Navigazione**: libera (orbita, zoom, pan, Walk, vedi sopra) più i percorsi guidati: menu "Areas", pin numerati,
  clic sulle aree, frecce e PagSu/PagGiù della tastiera, "Prev/Next" nei pannelli. Ogni salto verso un'area è un volo
  diretto ad arco. Ogni area ha il suo indirizzo (`#mind`, `#make`, …).
- **Tour**: il pulsante "Tour" fa da guida automatica tra le aree; si ferma al primo gesto.
- **Due bottoni**: il rosso e il blu (sul logo 3D a parete, nella barra in alto, nei pulsanti dell'area Strategy)
  cambiano il mood di tutta la stanza: LED della pedana, luce d'ambiente, neon, ologramma.
- **Personaggi**: Massimo alla scrivania e Guglielmo (in poltrona o al biliardo) sono figure stilizzate in stile
  designer toy, in codice, con visi semplici. Cliccandoli escono le loro foto vere.
- **Palette e font**: fondo `#dcdbe4`, inchiostro `#131317`, carta `#f3f2ee`, rosso `#ff3b47`, blu `#3461ff`; Gatega per i
  titoli, Fustat per il testo.
- **Call to action**: il bar. "Let’s grab a cocktail": si sceglie un drink, lo si vede preparare, e si lasciano due righe
  sul progetto (Netlify Forms). Il finale rimanda al bar.

## Storyboard (9 tappe)

| # | Tappa | Area nel loft | Interazioni |
|---|---|---|---|
| 0 | Intro | tutto il loft dall'alto | pin numerati, marcatori a terra, hover sulle aree |
| 1 | The mind (Massimo) | scrivania con due monitor | "Run the code": il monitor scrive il codice vero della stanza (`loft.js`), l'altro anima un'anteprima; clic e click-and-hold sui monitor (ricordi); clic su Massimo: le sue foto |
| 2 | Cosa facciamo | scaffali con i 4 oggetti iridescenti, libreria-porta del bagno | tab o clic sugli oggetti: l'oggetto si alza e un ologramma di particelle si trasforma nella sua forma (bottiglia, anello, arco, cubo di pixel); il libro rosso apre il bagno segreto |
| 3 | The strategy (Guglielmo) | salotto, tappeto rosso, storyboard su cavalletto, rastrelliera della stecca | due pulsanti Strategy / Execution = i due mood; lampada; click-and-hold sullo storyboard (ricordi); clic su Guglielmo: le sue foto |
| 4 | The method | biliardo vero, 14 palle, Guglielmo con la stecca | si preme dove deve andare la bianca, si tiene premuto per caricare e si lascia (o potenza + Shoot); i passi mirano alla loro palla; ogni palla 1–4 in buca accende il suo passo (Attract, Engage, Remember, Act); "Rack again" |
| 5 | Portfolio | set video con cornice al neon blu, scrivania di montaggio | il maxischermo mostra i 5 siti online in video (registrazione dello scroll) con dissolvenza a rumore; frecce, link al sito; sigla 2Buttons sul monitor di montaggio |
| 6 | Experiments | cabinato arcade e flipper | il CRT riproduce la registrazione dei concept; bottoni rosso e blu e joystick sfogliano; clic sullo schermo: la camera si ferma davanti al cabinato e l'esperimento gira nel CRT all'80%; clic sul flipper: si gioca davvero |
| 7 | The bar | bancone a isola, vetrina con le bottiglie, barman, console DJ | il barman accoglie ("Benvenuto da 2Buttons. Cosa ti preparo?"): Negroni, Spritz o Gin Tonic preparati sul bancone; "Talk about your project" fa uscire il conto (modulo "Book the cocktail"); console → mixer con alti e bassi |
| 8 | Fine | il loft dall'alto, dall'altro lato | claim, "Let’s grab a cocktail" / "Back to the loft" |

## Deroghe alle regole generali

- **Niente video MAGI-2**: la scena è 3D in tempo reale, navigabile in ogni direzione; un video di sfondo scroll-driven
  la renderebbe un percorso unico e toglierebbe il senso della richiesta ("su ogni area si può cliccare"). Il
  materiale video del sito sono le registrazioni reali dello scroll dei concept, che girano nel CRT dell'arcade.
- **Niente scroll a sezioni**: su richiesta del committente la navigazione è libera nello spazio, come nel riferimento
  pmndrs; la rotella avvicina la camera invece di scorrere la pagina. Lo scroll resta solo nel fallback senza WebGL.

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] ~~Video di background MAGI-2~~ — deroga, vedi sopra; video reali nel CRT
- [x] Scena Three.js narrativa con camera movement (controlli liberi, Walk, voli tra le aree, intro dall'alto)
- [x] Parallax multilivello (stanza, polvere in sospensione, pannelli HTML, pin)
- [x] Morphing (ologramma tra 4 forme, dissolvenza a rumore tra le copertine)
- [x] Transizioni non banali (voli ad arco con lente che si accentua, apertura a sipario dei pannelli)
- [x] Reveal tipografici (pannelli con clip-path a scaglioni)
- [x] Sezione pinned (tutta l'esperienza è una scena fissa; al posto dello scroll, i controlli della camera)
- [x] Illuminazione dinamica (mood rosso/blu, lampade, neon, ombre)
- [x] Particelle (polvere nei fasci di luce, ologramma)
- [x] Microinterazioni (hover con rimbalzo ed etichetta sugli oggetti 3D, pin, tastiera, gesti touch: pinch, due dita, doppio tocco)
- [x] Fallback senza WebGL (pagina leggibile con tutti i testi e i link) e reduced motion (stacchi invece dei voli)
- [x] Zero errori in console (`scripts/check-immersive.mjs`, `scripts/shots-p.mjs`)
- [x] Screenshot desktop e mobile controllati

## Ottava richiesta (testuale)

> va bene sempre la prima immagine, la second ano
> poi devi fare il panciotto anche al 3d e devi farlo diventare più simile

Con quattro schermate: l'ologramma di Massimo a colori (va bene), il suo ritratto in bianco e nero (no), quello di
Guglielmo in bianco e nero e la figura 3D di Guglielmo.

> il video di guglilemo non parte bene, quello di massimo si , ma c'è la pianta nello schermo
> inoltre se metti la modalità cammina, l'attivazione del video non funziona più
> metti anche una porta del bagno, anche se il bagno l'avevo considerato esterno dietro con una porta segreta che si
> accede con un codice

> non si legge nulla

Con la schermata della didascalia "Esperienze di brand" che finiva sulla libreria scura.

Cosa è cambiato:

- **Ologramma sempre a colori** (`peoplecards.js`): tolto il passaggio al ritratto in bianco e nero. Il glitch resta
  (fette spostate, colori separati) ma la foto è sempre quella a colori.
- **Guglielmo in 3D** (`models/people.js`): panciotto vero (camicia con scollo a V, bordi, bottoni, orlo, colletto) e
  viso più simile: barba piena con basette, ciuffo, baffi, naso e sorriso ridisegnati.
- **Ricordi in modalità Cammina** (`main.js`, `canHold`): il tieni-premuto sui monitor di Massimo e Guglielmo ora
  funziona anche camminando; le immagini dei ricordi si precaricano quando il browser è inattivo, così il video di
  Guglielmo parte subito.
- **Pianta**: non attraversa più lo schermo di Massimo, ora sta a terra (`loft.js`).
- **Didascalie leggibili** (`style.css`): sul desktop `.hud .cap` ha un fondo smerigliato, il titolo non finisce più
  sul nero della libreria.
- **Libreria segreta con codice** (`bath.js`, `main.js`): accanto alla libreria c'è un tastierino a muro con un led
  rosso. Il clic sul libro rosso o sul tastierino apre il tastierino a schermo (4 cifre, anche da tastiera; Esc
  esce). Il codice è `2222`, con un indizio sullo schermo ("due bottoni, due fondatori"). Se è sbagliato il led
  lampeggia e il tastierino trema; se è giusto il led diventa verde, la libreria gira e dietro compare la **porta del
  bagno**, bianca con la targa "WC", che si apre verso l'interno. Una volta sbloccata, per tutta la visita il clic sul
  libro apre direttamente. Suoni nuovi: tasti, codice giusto, codice sbagliato.

## Nona richiesta (testuale)

> Un Gin Tonic, uno Spritz, un Negroni o quello che è.
> Devi migliorare l'interazione quando scegli. La nuvoletta che segue il barman dà fastidio come user experience: non va
> bene. Devi eliminare o comunque dare la possibilità di avere queste modal che non sovrastano tutto, come questa delle
> quattro mosse.

Con due schermate: il conto del bar con il suggerimento dei dati salvati del browser, e la scheda "Quattro mosse" del
biliardo (a sinistra, la scena resta visibile).

> La console mi piace molto, ma in realtà dovrebbe essere troppo nascosta; quindi sposterei il bar con la console al
> centro, spostando il biliardo più verso l'esterno.
>
> Il mixer non deve aprire una finestra, deve funzionare direttamente sul 3D. Quando clicchi, vai direttamente al disco
> che sta girando: i dischi girano, si possono cambiare e, secondo me, si possono anche miscelare. I tasti devono
> essere su un mixer vero, all'interno del loft.

Cosa è cambiato:

- **Bar senza fumetto** (`index.html`, `style.css`, `main.js`): il fumetto agganciato alla testa del barman non c'è più.
  La scelta del drink (Negroni, Spritz, Gin Tonic, con la ricetta e la battuta del barman) è un blocco dentro la scheda
  in basso a sinistra, come "Quattro mosse". Il conto è una scheda compatta a destra, con lo stesso fondo smerigliato,
  che non copre più la scena (niente foglio inclinato che attraversa lo schermo).
- **Bar al centro, biliardo all'esterno** (`loft.js`, `main.js`): il bar con la console sta al centro del loft (`ZONE_DX.bar`),
  il biliardo si è spostato a destra, vicino al flipper (`T0`); le inquadrature di "Il bar" e "Il metodo" seguono.
- **Console DJ nel 3D** (`models/bar.js`, `music.js`, `main.js`): niente più finestra del mixer (`mixer.js` è stato
  tolto; il bottone Suono accende e spegne e basta). Il clic sulla console porta la camera sui giradischi, dove il disco
  gira già. Due giradischi con disco di vinile (etichetta blu, rossa o oro secondo il carattere della base), braccio che
  si posa, display con titolo e BPM, e un mixer vero in mezzo. Tutto si usa sul 3D:
  - tocco su piatto o Play: ferma e riparte il disco; ◀ ▶ cambiano disco;
  - fader di canale (volume del deck) e crossfader (da A a B, a potenza costante), si trascinano;
  - quattro manopole del master (alti, bassi, filtro, eco), si trascinano su e giù, doppio clic per azzerarle;
  - misuratori a LED per deck. Il deck B è un secondo giradischi del motore musicale (`playB`, `stopB`, `setCross`,
    `setDeckVol`): per mescolare si avvia il B e si porta il crossfader a destra.
  In basso un pannellino ("Console DJ") con il suggerimento e l'uscita; Esc torna al bar.

## Decima richiesta (testuale)

> aggiungi Hugo Spritz ed altri 3/4 cocktails
> Inoltre, se quello è lo shaker, non deve essere trasparente. Infatti, quando viene messo un cocktail dentro, non si deve vedere.

(con due screenshot: la vista d'insieme del loft e il barman che versa nel vaso di mescola trasparente)

Cosa è cambiato:

- **Menu a otto cocktail** (`cocktail.js`, `index.html`): Negroni, Spritz, Gin Tonic e i nuovi **Hugo Spritz** (prosecco, sambuco,
  soda, menta), **Margarita** (shakerato, in coppa, rondella di lime), **Espresso Martini** (shakerato, con la schiuma e tre
  chicchi) , **Boulevardier** (whisky, vermouth, bitter, mescolato) e **Mojito** (rum, lime, soda, menta). Ricette classiche,
  nessun dato inventato sullo studio. Le scelte sono chip che vanno a capo nella scheda del bar.
- **Più bottiglie** (`models/bar.js`): le bottiglie di servizio del barman sono undici (gin, vermouth, bitter, whisky, rum, tequila,
  triple sec, vodka, liquore al caffè, prosecco, sambuco) e stanno sul mobile della parete, a portata del barman; sulla mensola
  centrale c'è la stessa vetrina. Cliccando una bottiglia parte il primo drink che la usa.
- **Shaker e vaso di mescola opachi**: il vaso di mescola era di vetro e si vedeva dentro; ora è un tin in acciaio con bordo in
  ottone, come lo shaker. Quello che ci si versa non si vede.
- Menta come nuova guarnizione; il Margarita e l'Espresso Martini usano lo shaker vero (si apre, si versa, si agita, si serve
  nella coppa).

## Undicesima richiesta (testuale)

> Troppo spazio vuoto e le tre cose sono troppo vicine. Quindi sposta il bar a sinistra e rendilo più ampio. La console mettila al centro, più ampia e con più cose da modificare. Il mixer deve essere molto più figo: metti un bel po' di cose da cambiare. I tasti sui giradischi sono un po' dozzinali, quindi farei anche un'animazione se si cambia il disco. Direi che quando si gioca a biliardo va Guglielmo, ma quando si cambiano i dischi va Massimo. In realtà anche quando si gioca al videogame, si preme il tasto per andare avanti, ci va Guglielmo. Quindi nell'area davanti ti trovi il biliardo a destra, leggermente un po' più grande. La console al centro, distanziata in modo che non si creino casini. E poi il bar sulla sinistra, distanziato dal massimo e che non va in contrasto con l'ologramma che si apre.

(con lo screenshot della vista d'insieme)

Cosa è cambiato:

- **Fascia davanti ridisegnata** (`loft.js`, `FRONT`): bar a sinistra (x -4,7), console al centro (x 0,5), biliardo a destra
  (x 6,0). Tra un pezzo e l'altro ci sono almeno 1,5 m di pavimento libero. Il bar parte a circa 3 m dalla scrivania di
  Massimo e resta fuori dall'ologramma che si apre accanto a lui.
- **Bar più ampio** (`models/bar.js`): bancone di 3,8 m con cinque sgabelli; la vetrina e le bottiglie si allargano con lui.
- **Biliardo più grande del 10%** (`models/pool.js`), con tappeto, sgabelli e zona cliccabile in proporzione.
- **Console nuova, larga 2,9 m più le casse** (`models/bar.js`, `djConsole`). Su ogni deck: piatto con i punti dello
  stroboscopio e un anello di luce che batte il tempo; display con titolo, genere, BPM, pitch e posizione nella battuta;
  fader del pitch (±16%); tasti PLAY, CUE e SYNC con la luce; quattro pad di suoni (deck A: horn, scratch, laser, clap;
  deck B: riser, sirena, rewind, crash); ◀ ▶ e una cassetta di copertine, una per disco. Il mixer: gain, alti, medi,
  bassi e filtro per ogni canale; master, eco e spazio; quattro effetti a tempo (ECHO e SPACE restano accesi, SWEEP e
  ROLL durano una o due battute); fader di canale, crossfader e misuratori a 12 LED.
- **Il suono dietro ai comandi** (`music.js`): ogni deck ha il suo equalizzatore a tre bande, il gain, il filtro e il
  pitch (cambia davvero il tempo); SYNC aggancia tempo e fase all'altro disco; CUE riporta il disco al primo battere;
  scratch con la mano sul piatto (il disco si zittisce e si sente lo scratch, più acuto quanto più veloce si gira);
  campioni sintetizzati per i pad (nessun file audio).
- **Cambio disco animato**: con ◀ ▶ o cliccando una copertina, il disco si ferma come togliendo la corrente, si alza dal
  piatto, vola nella sua copertina nella cassetta; il nuovo esce dalla sua, scende sul piatto e parte. Il display
  mostra LOADING. Dura circa due secondi, a tempo reale (non dipende dalla velocità del telefono).
- **Si usa tutto sul 3D**: piatto (tocca per play/pausa, gira per lo scratch), tasti e pad si cliccano, manopole, pitch
  e fader si trascinano (doppio clic su una manopola o sul pitch: torna al centro). Inquadrature: Console, Deck A,
  Mixer, Deck B (selettore in basso, tasti 1-4); su un telefono in verticale si parte dal mixer. Il clic sulla console
  la apre da qualunque punto del loft.
- **Massimo va alla console** (`massimo.js`): quando si apre la console o si cambia un disco si alza dalla scrivania,
  gira dietro il bar e si mette dietro i piatti. Le mani accompagnano il disco che vola, vanno sul comando che si sta
  toccando o restano sul mixer; la testa va a tempo. Uscendo dalla console finisce il pezzo e torna a sedersi.
- **Guglielmo va al cabinato** (`guglielmo.js`): arrivando agli Esperimenti si alza, cammina fino al cabinato e si mette
  ai comandi sul lato lontano dalla camera (lo schermo resta libero): sinistra sulla leva, destra sui tasti. Quando si
  cambia esperimento preme davvero ◀ o ▶. Se poi si va al biliardo torna indietro, prende la stecca e va al tavolo.


## Dodicesima richiesta (testuale)

> Vai con elevenlbs, Instagram Mobile è pessima. Quando arrivi, si vede tutto bianco, tipo la nebbia. Quando entri, non mi piace che si vedano le scritte sotto. Deve essere pieno, i movimenti non sono fluidi. Devi fare un mega aggiornamento sulla parte mobile, assolutamente.

(con lo screenshot dal browser di Instagram su Android: loft quasi invisibile, solo i numeri delle aree)

Cosa è cambiato:

- **Niente nebbia all'arrivo.** Causa: in verticale la vista d'insieme indietreggiava finché tutto il plastico entrava
  in larghezza (circa 70 m), ben oltre l'inizio della nebbia del parco (34 m). Ora sul telefono in verticale la camera
  guarda il plastico più dall'alto (circa 42°) con un obiettivo più ampio e lascia uscire di poco i muri laterali:
  il loft riempie lo schermo. In più la nebbia comincia sempre oltre il loft (si sposta con la distanza della camera),
  su qualsiasi schermo.
- **3D pieno, niente scritte sotto.** Sul telefono:
  - via il velo chiaro che copriva metà schermo;
  - il cartello di benvenuto è una fascia leggera che si ritira al primo gesto sulla scena (o dopo pochi secondi),
    insieme ai suggerimenti dei gesti;
  - la scheda di ogni area è un foglio compatto in basso: titolo, frase d'apertura e il tasto **Leggi** per il resto
    del testo; i richiami restano in una fila che scorre; al bar i drink sono una fila che scorre;
  - lo stesso in orizzontale, con la scheda a lato.
- **Movimenti più fluidi.** Profilo di render per telefoni e tablet a tocco (anche dentro i browser delle app):
  densità di pixel fino a 1.6× che scende appena un frame supera i ~22 ms, niente sovracampionamento, MSAA 2×,
  occlusione ambientale a metà risoluzione con meno campioni, niente riflesso del pavimento (ridisegnava la scena due
  volte), ombre ricalcolate più di rado; la qualità adattiva interviene sotto i ~38 fps invece che sotto i 20.
  Il trascinamento col dito ha l'inerzia: lasciando andare la vista continua a girare e rallenta.
- **Suoni ElevenLabs.** 24 effetti generati con ElevenLabs (Sound Effects v3, 4 varianti ciascuno), scelta la variante
  con l'attacco più pulito, tagliati, normalizzati e salvati in `media/sfx/` (meno di mezzo megabyte in tutto):
  pad della console (horn, scratch, laser, clap, riser, siren, rewind, crash), biliardo (stecca, buca), flipper
  (flipper, bumper, lancio), bar (versata, ghiaccio, shaker, cucchiaino, brindisi, campanello), gettone del cabinato,
  libreria segreta, sciacquone, paperella, accensione dell'ologramma. `samples.js` li carica dopo l'ingresso; finché un
  file non è pronto, o se manca, suona il sintetizzato di prima.

## Tredicesima richiesta (testuale)

> Allora, queste schermate e queste modal con i quattro metodi vanno rifatte. Sono troppo grandi e ingombranti; secondo me non vanno assolutamente bene, quindi sono da evitare. Anche le scritte sulle palline, non so a che servono. Fammi capire, poi dopo le aggiorniamo.
>
> Il fatto che, se vado con il mouse sopra al flipper, si alzi quella cosa che esce fuori dallo schermo non va bene: è proprio un glitch che non mi piace.
>
> Allora, il DJ va bene. Secondo me vanno sistemate ancora un po' di cose quando cambia il disco e quando muove le mani.
>
> Poi, quando ritorna al posto suo, attraversa la sedia e questa cosa non va bene. Cioè, prova a vedere tutti gli ostacoli che ci sono e cerca di evitarli.Inoltre lui ha una giacca nera con la maglietta bianca, come si vede dal fotogramma che carichi, quindi dovresti sistemarlo.

(con cinque screenshot: scheda «Anyma» e richiamo col pager negli esperimenti, flipper con «Gioca a flipper», scheda
«Quattro mosse.» con le quattro etichette sul biliardo, Massimo alla console)

Cosa è cambiato:

- **Schede e richiami più piccoli (desktop).** La scheda di ogni area mostra titolo, frase d'apertura e **Leggi**; il
  resto del testo si apre solo a richiesta. Larghezza al massimo 22rem (30% dello schermo), titoli, testi, richiami,
  pager, etichette e bottoni ridotti; velo chiaro più leggero.
- **Etichette sulle palline: non toccate.** Sono le quattro mosse del metodo legate alle palle 1–4: toccandone una la
  stecca mira a quella palla, imbucandola si sblocca il testo della mossa. In attesa della decisione del committente
  (vedi la risposta di questo giro).
- **Flipper senza "salto".** Al passaggio del mouse gli oggetti si gonfiano un poco; il flipper, che è grande, usciva
  dall'inquadratura. Ora resta fermo (il cursore e il richiamo bastano).
- **Massimo e la sedia.** Prima, alzandosi e risedendosi, passava dentro lo schienale. Ora la sedia scivola indietro
  quando si alza (e torna sotto la scrivania quando si siede), lui esce di lato e rientra dallo stesso lato. Il resto
  del percorso fino alla console è stato controllato dall'alto: nessun altro ostacolo attraversato.
- **Il cambio disco.** Il disco lo cambia lui: se non è ancora alla console, il disco aspetta che arrivi (al massimo 8
  secondi). La mano lo prende dal bordo, il polso segue il disco in verticale e in piano, il corpo si sposta verso la
  cassetta dei dischi (il braccio resta piegato), l'altra mano si appoggia accanto al corpo invece di incrociare o
  restare tesa verso il mixer; finito il cambio preme play. Le mani inseguono i bersagli con morbidezza, senza scatti.
- **Mani con le dita.** Palmo, quattro dita appena piegate e pollice, fusi in un'unica geometria (vale per tutte le
  figure).
- **Giacca nera e maglietta bianca.** Come nella foto di Massimo: maglietta bianca girocollo ben visibile tra i revers
  della giacca nera (prima era quasi tutta nascosta dentro il busto).

## Quattordicesima richiesta (testuale)

> Allora, mi devi dare il codice della porta

(risposta: **2222**)

> Allora, il concetto è sbagliato: la porta sicuramente deve essere a sinistra di dove sta il codice, o di faccia, quindi dal lato di Massimo. Quando si apre, si deve poter entrare dentro senza doversi abbassare. Magari uno dei due va in bagno e si deve poter fare qualcosa. Cosa ci possiamo inventare?

(proposta: porta sulla parete che guarda Massimo, ingresso camminando, i due vanno in bagno con l'insegna OCCUPATO e il
bussare; dentro una rivista col portfolio, una paperella che fa lo scratch e un rotolo di carta con i crediti)

> No, poi mi piace molto questa cosa, soprattutto il rotolo di carta con i crediti. I crediti saranno Massimo Morgante e Guglielmo Bottone.
>
> E poi sì, va bene tutto. Vanno entrambi: se premi magari da qualche parte sulla scrivania ci sarà un tasto, Massimo si alza e vai in bagno. Se è occupato, e nello stesso momento va Guglielmo, si trova occupato. Non mi piace il fumetto, crea un qualcosa con ElevenLabs con "occupato".

Cosa è cambiato:

- **La porta è la libreria sulla parete che guarda la scrivania di Massimo**, subito a sinistra del tastierino a codice
  (che ora sta sulla parete accanto, fuori). Si apre verso lo studio come una porta vera e **si entra camminando**:
  niente tetto che si alza, niente parete che scende, la stanza resta una stanza. Il tastierino, la libreria e
  l'insegna sopra la porta aprono lo stesso tastierino a schermo (codice `2222`).
- **Dentro si cammina e ci si guarda attorno.** La camera passa dalla finestra sul corridoio, si ferma davanti alla
  porta e entra all'altezza degli occhi; trascinando (o con le frecce) si guarda attorno; Esc ripone la rivista o esce.
- **Insegna OCCUPATO.** Sopra la porta: "WC" con i due bottoni quando è libero, rossa e accesa con "OCCUPATO" quando
  dentro c'è qualcuno (anche noi); lo stesso scrive il tastierino. Niente fumetto: chi è dentro risponde con la voce.
- **Massimo e Guglielmo vanno in bagno.** Un tasto rosso sulla scrivania di Massimo e uno blu sul tavolino di
  Guglielmo. Premuto, la persona si alza, esce dalla sua postazione senza attraversare nulla (percorsi controllati
  dall'alto), arriva alla porta, la apre, entra, resta circa dieci secondi, tira lo sciacquone, esce e la porta si
  richiude. **Se è occupato** (da uno dei due o da noi) chi arriva **bussa** (mano sulla libreria, tre colpi), chi è
  dentro risponde «Occupato!», e aspetta il suo turno in un punto fuori dal passaggio; quando si libera entra lui. Anche
  noi, cliccando porta o tastierino mentre è occupato, bussiamo e ci risponde chi è dentro. Se mentre va in bagno Massimo
  deve tornare alla console, ci va; Guglielmo non lascia il biliardo mentre sta mirando.
- **Voci di ElevenLabs.** «Occupato!» di Massimo e di Guglielmo (due varianti ciascuno) e il bussare sono campioni in
  `media/sfx/` (`occM1/2`, `occG1/2`, `knock`). Le voci sono voci generiche di ElevenLabs, non cloni delle persone vere:
  si possono rigenerare con altre voci.
- **Il rotolo dei crediti.** Un rotolo grande appeso accanto alla porta: al clic la carta scende lungo la parete, piega
  e corre sul pavimento, e la camera scende a leggerla: **CREDITI · Massimo Morgante & Guglielmo Bottone · 2Buttons**,
  con la riga dello strappo a ogni foglio. Un secondo clic la riavvolge.
- **La rivista sullo sciacquone.** Dentro c'è il portfolio vero (i cinque siti online e i sette concept, con le loro
  copertine): al clic vola davanti agli occhi, si apre, ogni clic gira pagina, dopo l'ultima torna al suo posto.
- **La paperella fa lo scratch.** Oltre allo squittio, un giro avanti e indietro come un disco, con il campione dello
  scratch già usato dalla console.
- Il tetto del bagno resta chiuso e il piano di calpestio libero: la pianta si è spostata in fondo, accanto al lavabo.

## Quindicesima richiesta (testuale)

> possiamo creare delle bottiglie realistiche nel bar? Aperol, Campari, Gin Mare, Martini Rosso etc. ? Tutte quelle che servono per fare i cocktail che abbiamo richiesto. Poi magari le duplichi e riempi tutta la sala, così se le vedo da vicino sono veramente fighe. Se vuoi ti mando le etichette, altrimenti le recuperi tu. Allora, una delle ultime cose da fare è una intro del sito che deve spaccare proprio. Il loading, come sta ora, fa veramente cagare: quello che bisogna fare è togliere sicuramente quei pallini tondeggianti. Tutto flat. Inventa un loading fighissimo. Dopodiché ci deve essere una presentazione proprio da film, in cui si prepara l'utente a questo mondo fantastico. Finita questa presentazione, c'è una specie di drone che va da lontano e arriva fino alla. Si deve comporre tutto: da lontano si compone il prato, poi la base e infine fuoriescono i vari elementi che formano l'ufficio. [immagine: shaker] ci sono dei glitch la mano che passanello shaker [immagine: etichetta Jack Daniel's] Allora, aggiungi un po' di bottiglie in aggiunta anche nel bar. Questa è l'etichetta; falla ovviamente quadrata come la bottiglia.

Cosa è cambiato:
- **Bottiglie di marca** (`models/bottles.js`): sagome per rivoluzione (anche a sezione quadrata o scanalata) ed etichette
  ridisegnate in canvas, senza immagini esterne: Gin Mare, Martini Rosso, Campari, Aperol, Jack Daniel's (bottiglia
  quadrata, etichetta nera quadrata come quella inviata, che però portava la filigrana di un archivio fotografico e quindi
  non è stata usata così com'è), Bacardí Carta Blanca, Patrón Silver, Cointreau, Absolut, Kahlúa, Mionetto Prosecco,
  St-Germain e Fever-Tree per il tonic. Coprono tutte le ricette del menu (lo Spritz ora usa Prosecco, Aperol e soda).
  I marchi appartengono ai rispettivi proprietari. Le mensole del bar sono piene: due file per mensola (una su
  telefono) e una fila sopra la cornice, istanziate per non pesare.
- **Shaker:** la mano del barman non entra più nel bicchiere; la presa si ferma sul bordo, con il raggio di ogni oggetto.
- **Loader piatto:** fondo inchiostro, la pianta del loft che si disegna a tratti col caricamento (bagno, bar, console,
  biliardo), il numero grande in Gatega, due barre rossa e blu in basso; bottoni d'ingresso rettangolari, niente
  pallini. All'ingresso la barra rossa e poi la blu salgono a coprire lo schermo e il sipario scorre via.
- **Presentazione da film** (circa 10 s, formato cinema con le bande nere): «2Buttons presenta», «un'esperienza di
  Massimo Morgante e Guglielmo Bottone», il titolo «Il Loft» scoperto da due barre piatte sul colpo di suono,
  «Qui ogni cosa si tocca», «Si parte.». «Salta l'intro» o Esc portano subito al loft.
- **Il drone e il mondo che si compone** (`build.js`): dal nero si apre il cielo vuoto; il drone parte a circa 70 m,
  basso e di lato, gira attorno e scende sulla vista d'insieme inclinandosi in curva. Intanto il prato si allarga da un
  punto (con i vialetti e le siepi), spuntano alberi e lampioni, sale la pedana, si stende il pavimento, si alzano le
  pareti, poi escono gli oggetti dell'ufficio dal centro verso i bordi. Il montaggio vive nel vertex shader di ogni
  materiale (un solo uniform; a montaggio finito il ramo non si esegue più). Ombre e occlusione entrano alla fine.
- Suoni nuovi generati con ElevenLabs: colpo del titolo, ronzio del drone, montaggio (`media/sfx/braam|drone|build.mp3`).
- Nei test automatici l'intro da film parte solo con `?intro`; con il movimento ridotto e con un link diretto a
  un'area si entra senza.

## Sedicesima richiesta (testuale)

> Bellissime, ma dobbiamo migliorare le bottiglie. Le bottiglie devono essere uguali a come sono nella realtà. Quindi dimmi cosa ti serve per farle uguali.

(risposta: foto dritte di fronte, lato e retro con le misure, etichette in piano o file ufficiali, formato di ogni
bottiglia; in attesa dei materiali)

> Il bagno va bene, ma praticamente quando qualcuno lo usa deve chiudere la porta. Dopodiché devi mettere da qualche parte un pulsante; fai andare anche Guglielmo, o comunque l'altro.

> Poi deve rimanere un po' di più, così c'è la possibilità di avere questo sketch divertente

Cosa è cambiato:
- Chi entra in bagno **si chiude la porta alle spalle**; prima di uscire la riapre, esce, e la porta si richiude.
- **Resta dentro di più** (circa 19 s, sciacquone verso la fine): c'è tempo perché l'altro arrivi, trovi OCCUPATO,
  bussi e senta «occupato».
- Chi aspetta, dopo qualche secondo **torna a bussare** (fino a due volte), e da dentro risponde l'altra voce registrata.
- **Pulsantiera «Chi va in bagno?»** sul muro fuori dal bagno, accanto al tastierino: tasto rosso per Massimo, blu per
  Guglielmo. I tasti sulla scrivania di Massimo e sul tavolino di Guglielmo restano; ogni tasto si abbassa quando si
  preme quello gemello.

> Quando premo su Guglielmo, il video non va come nell'altro sito. Si blocca.

Cosa è cambiato:
- **I ricordi di Guglielmo non si fermano più.** Lo storyboard sul cavalletto cambia schermata ogni 3 secondi: mentre
  si teneva premuto, la schermata successiva prendeva il posto dell'animazione dei ricordi e la congelava. Ora lo
  storyboard resta in pausa finché sullo schermo ci sono i ricordi (o lo si tiene premuto) e riparte dopo.
- **Niente davanti allo schermo.** La stecca, ferma nel suo supporto accanto al cavalletto, tagliava in verticale lo
  schermo inquadrato da vicino. Ora, finché si guarda uno schermo da vicino (tenendo premuto o dopo un clic breve),
  ciò che sta tra l'occhio e lo schermo sparisce e ricompare quando si torna indietro: le persone e la stecca intere,
  gli altri oggetti solo se sono pezzi piccoli. Il controllo usa la piramide che va dall'occhio ai quattro angoli dello
  schermo ed è ripetuto ogni 0,3 s, così vale anche per chi ci passa davanti. Vale anche per i monitor di Massimo.
- Verificato con screenshot su desktop (800×450) e telefono (390×844): ricordi in movimento per 9 s, stecca nascosta
  durante la vista e di nuovo al suo posto dopo il rilascio, cornice dello schermo intatta, nessun errore.

## Diciassettesima richiesta (testuale)

(con le foto di Aperol, Campari, Gin Mare, Martini Rosso e Jack Daniel's, e lo screenshot della pianta del caricamento)

> Ora nel frattempo ti metto questa. Poi tu segnami un attimo tutti i cocktail che dobbiamo fare e in più devi mettere anche Jack e Coca, che ci manca. Scrivimi tutti i cocktail, così prendo tutte le bottiglie che servono.
>
> Inoltre questa mappa, così com'è fatta, non rispecchia. Quindi o la fai su Strava, secondo me che si carica, oppure così fa schifo.

(poi sono arrivate anche le foto di Mionetto Prosecco e Jim Beam, solo come immagini in chat: nessun file da cui
ricavare la grafica, da rimandare come file)

Cosa è cambiato:
- **Bottiglie dalle foto.** Aperol, Campari, Gin Mare, Martini Rosso e Jack Daniel's non sono più disegnate: la sagoma è
  il profilo misurato riga per riga sulla foto (tappo compreso) e la grafica è la foto stessa srotolata sul cilindro
  (`media/bottles/*.webp`, il fronte a ±74°; retro e fianchi del colore della bottiglia). Dove la foto mostra vetro
  chiaro (collo di Aperol e Campari, tutto il Gin Mare) la pelle è trasparente. Jack Daniel's resta quadrata. Le
  altezze (Aperol 30 cm, Campari 29,5, Gin Mare 25, Martini 30,5, Jack 26) sono provvisorie: servono le misure vere.
  Il Gin Mare della foto è il formato da 1,75 l: la forma è la stessa del 70 cl.
- **Jack e Coca** nel menu (nono cocktail): Jack Daniel's e Coca-Cola nel bicchiere alto, ghiaccio, spicchio di lime.
  Sul bancone c'è la bottiglietta di vetro della Coca-Cola, che il barman prende e versa.
- Ricette rese complete: l'Espresso Martini ha l'espresso, il Mojito lo zucchero di canna.
- **Caricamento stile Strava.** La pianta non è più disegnata a mano: è la vista dall'alto della scena vera, tagliata a
  1,7 m come una pianta d'architetto (`media/plan.webp`, generata dalle mappe di altezza del loft). Sopra corre la
  traccia di una visita a piedi tra le nove tappe (Bar, La mente, Bagno, Cosa facciamo, La strategia, Portfolio,
  Esperimenti, Biliardo, Console), calcolata con A* tra gli arredi veri, con un leggero tremolio da GPS. La traccia si
  disegna con la percentuale, la pianta si accende dove si è passati, le tappe si spuntano; in alto Distanza (41 m,
  la lunghezza vera della traccia), Tempo dall'apertura e Tappe. Sul telefono in verticale la pianta gira di 90°.
- Se il loft cambia, pianta e traccia si rigenerano con `scripts/2buttons-loft/plan-render.mjs` e `plan-build.py`;
  le bottiglie con `scripts/2buttons-loft/bottle-skins.py` (foto in `SRC`).

### I cocktail e le bottiglie da comprare

| Cocktail | Bottiglie | Altro |
|---|---|---|
| Negroni | Gin Mare, Martini Rosso, Campari | arancia |
| Spritz | San Martino Prosecco, Aperol | soda, arancia |
| Gin Tonic | Gin Mare, Fever-Tree Mediterranean Tonic | lime |
| Hugo Spritz | San Martino Prosecco, St-Germain | soda, menta |
| Margarita | Patrón Silver, Cointreau | lime |
| Espresso Martini | Absolut Vodka, Kahlúa | espresso, chicchi di caffè |
| Boulevardier | Jack Daniel's (o un bourbon: Jim Beam), Martini Rosso, Campari | arancia |
| Jack e Coca | Jack Daniel's, Coca-Cola | lime |
| Mojito | Bacardí Carta Blanca | lime, zucchero di canna, soda, menta |

(Aggiornata alla ventesima richiesta: il prosecco è il San Martino della foto, non più Mionetto.)

## Diciottesima richiesta (testuale)

(con gli screenshot del pavimento, della rivista e dell'area «Cosa facciamo»)

> inotre ci sono dei glitch sul pavimento Queste due aree non funzionano bene. La rivista non dovrebbe aprirsi in quel modo volante, non ha molto senso. Facciamo una cosa più curata: la rivista resta attaccata al muro, quindi ti avvicini, si gira in stile calendario e vediamo.
>
> La tavoletta del water si apre, ma c'è un glitch e scompare; deve essere fatta meglio. Se strizzi la paperella, deve fare il rumore della paperella.
>
> Tutta la parte di prodotto deve essere migliorata. Cliccarci sopra non ha molto senso e non è bello; diamo un nuovo impatto a questa parte.
> Altra cosa fondamentale: mi piace molto l'intro, ma ci mancano i suoni per tutti i vari, per l'uscita, quindi il nome. Sul loft è molto bello, ma in realtà servirebbe anche per quelli precedenti e successivi.

Cosa è cambiato:
- **Pavimento.** Il glitch era il parco riflesso nel pavimento lucido (alberi e prato «dentro» le piastrelle). Nel
  riflesso ora entra solo l'interno del loft e il cielo; il riflesso è quasi nullo guardando dall'alto e resta solo
  di radente, come su un pavimento vero (`reflect.js`, fresnel più stretto).
- **Rivista a calendario.** Non vola più: è appesa al muro del bagno con un chiodo e una spirale dorata. Ci si
  avvicina con un clic (la camera le va davanti), ogni tocco gira la pagina verso l'alto come un calendario da muro,
  con la carta che si curva mentre passa. Copertina, poi i dodici progetti del portfolio (immagine, numero, nome,
  tipo e dominio), poi si torna alla copertina e ci si allontana. Un clic fuori dalla rivista o Esc riportano alla
  stanza.
- **Tavoletta del water.** Il coperchio aperto finiva dentro la cassetta e spariva: ora ha il perno più avanti, sta
  in piedi davanti alla cassetta mostrando il lato bianco, si chiude con un colpo prima dello sciacquone e si riapre.
- **Paperella.** Strizzata si schiaccia e torna su con un rimbalzo, con il verso vero di una paperella di gomma
  (`media/sfx/duck.mp3`, ElevenLabs).
- **Cosa facciamo.** Gli oggetti sugli scaffali non si cliccano più: il protagonista è l'ologramma, più grande, che
  ora poggia sul plinto e si prende in mano. Trascinato gira (e continua a girare per inerzia), lanciato con forza o
  trascinato a lungo passa alla forma accanto, un tocco cambia forma. Al cambio la luce esplode dal centro e si
  ricompone, un'onda parte dall'anello del plinto, con un suono proprio per ognuna delle quattro forme. Il puntatore
  dentro l'ologramma scosta i punti come una mano nella luce. Le quattro categorie stanno attorno all'ologramma
  (non più sugli oggetti degli scaffali); la camera lo inquadra all'altezza degli occhi, su desktop e telefono.
- **Suoni dell'intro.** Ogni scheda del film ha il suo ingresso e la sua uscita (non solo il nome del loft): un
  colpo all'apparire, un fruscio all'uscita, i due «pop» dei bottoni rosso e blu, e un suono di partenza quando il
  drone parte (`media/sfx/card.mp3`, `cardOut.mp3`, `pop.mp3`, `go.mp3`).

## Diciannovesima richiesta (testuale)

> Abbiamo svolto un ottimo lavoro fino a questo momento e sono molto soddisfatto delle funzionalità implementate e dell'evoluzione complessiva della piattaforma.
>
> Tuttavia, ritengo che sia necessario effettuare una revisione approfondita dell'intera esperienza mobile, con particolare attenzione alle performance, alla fluidità e alla reattività dell'interfaccia.
>
> Recent Scope funziona molto bene, ma durante la navigazione da smartphone ho riscontrato rallentamenti, scatti e una generale mancanza di fluidità in alcune sezioni del software.
>
> Obiettivo
>
> Rendere l'intera piattaforma estremamente fluida, veloce e reattiva su mobile, avvicinandola il più possibile all'esperienza di un'applicazione nativa, senza compromettere le funzionalità esistenti, il design o l'esperienza desktop.
>
> 1. Audit completo delle performance
>
> Analizza approfonditamente l'intero codice e individua tutti i potenziali colli di bottiglia, verificando in particolare:
>
> - Rendering e re-rendering non necessari dei componenti.
> - Gestione dello stato e aggiornamenti dell'interfaccia.
> - Caricamento iniziale e navigazione tra le sezioni.
> - Fluidità dello scrolling verticale e orizzontale.
> - Animazioni, transizioni ed effetti grafici.
> - Utilizzo di CPU, GPU e memoria.
> - Eventuali memory leak.
> - Dimensione dei bundle JavaScript.
> - Caricamento di immagini, video, font e risorse.
> - Chiamate API ridondanti o bloccanti.
> - Gestione della cache e dei dati.
> - Liste, tabelle e componenti particolarmente complessi.
> - Eventuali operazioni pesanti sul main thread.
> - Eventi touch e gestione delle interazioni.
>
> Non limitarti alle problematiche evidenti: analizza anche quelle che emergono dopo diversi minuti di utilizzo continuativo.
>
> 2. Analisi specifica dell'esperienza mobile
>
> Esegui una revisione sistematica di tutte le schermate, simulando il comportamento di un utente reale:
>
> - Apertura della piattaforma.
> - Navigazione tra le sezioni.
> - Apertura e chiusura di menu, modali e pannelli.
> - Scorrimento di contenuti complessi.
> - Interazione con filtri e componenti dinamici.
> - Consultazione di Recent Scope.
> - Passaggio ripetuto tra differenti funzionalità.
>
> Verifica il comportamento su Android e iOS, considerando anche smartphone di fascia media e dispositivi meno performanti, non esclusivamente quelli di ultima generazione.
>
> 3. Ottimizzazione tecnica
>
> Una volta individuate le cause, implementa direttamente tutte le ottimizzazioni necessarie, valutando:
>
> - Lazy loading e code splitting.
> - Virtualizzazione delle liste.
> - Riduzione dei re-rendering.
> - Ottimizzazione delle animazioni tramite GPU.
> - Riduzione delle operazioni sul main thread.
> - Prefetching intelligente.
> - Ottimizzazione delle immagini e degli asset.
> - Miglioramento della gestione asincrona dei dati.
> - Eliminazione di listener, observer e processi superflui.
> - Ottimizzazione di layout, repaint e compositing.
> - Eventuali strategie di rendering specifiche per mobile.
>
> Non applicare ottimizzazioni indiscriminatamente: ogni intervento deve rispondere a una problematica concreta e misurabile.
>
> 4. Standard qualitativi
>
> L'obiettivo è raggiungere, dove tecnicamente possibile:
>
> - Scrolling e animazioni stabili a 60 FPS.
> - LCP inferiore a 2,5 secondi.
> - INP inferiore a 200 millisecondi.
> - CLS inferiore a 0,1.
> - Assenza di scatti percepibili durante la navigazione.
> - Risposta immediata alle interazioni.
> - Consumo di memoria stabile durante sessioni prolungate.
> - Transizioni fluide tra tutte le schermate.
>
> Non considerare sufficienti i soli punteggi Lighthouse: verifica la fluidità effettiva attraverso profiling, frame analysis e test di interazione.
>
> 5. Vincoli inderogabili
>
> - Non compromettere nessuna funzionalità esistente.
> - Non stravolgere la UI o la UX.
> - Non introdurre regressioni desktop.
> - Non eliminare funzionalità per ottenere artificialmente migliori performance.
> - Non riscrivere componenti che funzionano correttamente senza una motivazione tecnica.
> - Preservare il corretto funzionamento di Recent Scope.
> - Non introdurre ulteriori complessità architetturali non necessarie.
>
> 6. Validazione e report finale
>
> Prima di intervenire, registra le performance iniziali per avere una baseline confrontabile.
>
> Procedi autonomamente, identificando le criticità, assegnando loro una priorità, implementando le soluzioni e verificando i risultati dopo ogni intervento.
>
> Al termine, produci un report che evidenzi:
>
> - Problematiche individuate.
> - Cause tecniche degli scatti.
> - Interventi effettuati.
> - File e componenti modificati.
> - Performance prima e dopo l'ottimizzazione.
> - Eventuali criticità residue.
> - Test effettuati e possibili regressioni.
>
> Distingui chiaramente i risultati misurati da quelli stimati e segnala eventuali test che non hai potuto eseguire su dispositivi fisici.
>
> Non fermarti alla produzione di un audit o di una lista di suggerimenti: voglio che le ottimizzazioni vengano concretamente implementate e validate.
>
> La priorità assoluta è la fluidità percepita dall'utente, non semplicemente il raggiungimento di un buon punteggio nei benchmark.

Nota: nella repo non esiste nulla che si chiami «Recent Scope» (cercato in tutti i file). La richiesta è stata
applicata a questo sito, l'unico progetto in lavorazione; resta da chiarire con il committente a cosa si riferisse.

Metodo. Nel container non c'è una GPU vera (Chromium con disegno software) e non ci sono telefoni: i tempi di disegno
misurati qui non sono quelli di un telefono. Si è quindi misurato ciò che non dipende dalla GPU o che le è
proporzionale: lavoro JavaScript per frame (profilo CPU), draw call e triangoli per frame, un indice del lavoro di
disegno (ms per frame in raster software, a qualità e densità bloccate), caricamento con rete 4G e CPU 4×, memoria e
risorse GPU dopo quattro giri completi, tempo dei gestori dei tocchi. Lo script è `scripts/2buttons-loft/perf-mobile.mjs`
(profilo 390×844, tocco, `?q=mid` come sui telefoni veri); la versione di partenza è stata misurata prima di ogni modifica.

Cause trovate e interventi (solo telefono, salvo dove indicato):
- **Geometrie non indicizzate (tutti i dispositivi).** `merge()` e le scatole arrotondate producevano tre vertici per
  triangolo: 99 MB di vertici e 3,76 milioni di vertici trasformati a frame. Ora restano indicizzate (`clay.js`): 33 MB
  e 1,35 milioni, stessa forma al pixel.
- **Triangoli inutili.** Bottiglie da foto sugli scaffali con una riga di profilo per ogni linea misurata (4.704
  triangoli l'una, ~277 mila in tutto): profilo semplificato a 0,4 mm per la versione vista da lontano (tutti i
  dispositivi). Su telefono: tubi delle scritte al neon, doghe a parete, palline della vasca, chiome e prato del parco
  con meno segmenti. Da 1,89 a 1,32 milioni di triangoli in scena.
- **Bagno disegnato anche a porta chiusa (tutti i dispositivi).** L'interno ora si disegna solo se la porta si muove o
  la camera è dentro (`bath.js`); le copertine della rivista si scaricano alla prima apertura, non all'avvio.
- **Bersagli dei clic disegnati (tutti i dispositivi).** Un centinaio di scatole invisibili entravano in ogni passata:
  `visible: false` sul materiale, il raycast le trova lo stesso.
- **Schermi 3D.** Canvas 1280×768 ricaricati sulla GPU 20 volte al secondo dal thread principale, anche nella vista
  d'insieme: ora 640×384, mai due nello stesso frame, 15 al secondo da vicino e 4 da lontano, nessuno fuori inquadratura.
- **Ombre.** Ricalcolo ogni 6 frame (uno scatto a cadenza fissa) su mappa 2048 con 16 campioni: ora mappa 1024 con 8
  campioni, ogni 24 frame a scena ferma e ogni 6 solo quando qualcosa che fa ombra si muove.
- **Qualità adattiva.** Due regolatori indipendenti (effetti e densità di pixel); la densità scendeva di 0,15 alla volta
  ricreando tutti i buffer e non risaliva mai. Ora una sola scala (occlusione, densità 1,3, bloom, densità 1, ombre
  ferme), soglia a 22 ms, e una **taratura all'avvio** dietro il caricamento che parte già dal livello giusto.
  Corretti due difetti che valevano anche su desktop: giocando al cabinato la scala vedeva un frame su quattro e
  toglieva gli effetti per sempre; lo stesso dopo ogni pausa del disegno (esperimento a tutto schermo).
- **Shader compilati due volte (tutti i dispositivi).** La precompilazione avveniva per il canvas, ma la scena si
  disegna nel buffer degli effetti (altro spazio colore e tone mapping): i programmi preparati non erano quelli usati
  e al primo frame si ricompilava tutto, bloccando la pagina. Ora si compila per il bersaglio giusto e in parallelo
  (`compileAsync`): programmi da 107 a 64.
- **Interfaccia.** Su touch niente `backdrop-filter` (superfici appena più coprenti); stile dei pin riscritto solo
  quando cambia; niente allocazioni per frame nei marcatori; anisotropia 4× invece di 16×.
- **Caricamento.** `modulepreload` dei 53 moduli (elenco da `scripts/2buttons-loft/preload-list.mjs`).
- **Perdita di memoria (tutti i dispositivi).** Ogni drink lasciava una decina di geometrie mai liberate (`cocktail.js`).

Misure, prima → dopo (profilo telefono, disegno software):

| | Prima | Dopo |
|---|---|---|
| JavaScript per frame, vista d'insieme | 23,4 ms | 14,5 ms |
| JavaScript per frame, La mente | 12,1 ms | 6,8 ms |
| JavaScript per frame, Portfolio | 16,1 ms | 11,2 ms |
| Triangoli per frame, vista d'insieme | 2,04 M | 1,36 M |
| Triangoli per frame, bar | 1,45 M | 0,96 M |
| Draw call per frame, vista d'insieme | 960 | 845 |
| Indice di disegno, vista d'insieme (qualità piena / ridotta) | 1362 / 622 | 878 / 455 |
| Indice di disegno, bar | 1395 / 665 | 1076 / 529 |
| Indice di disegno, La mente | 1134 / 488 | 834 / 384 |
| Memoria delle geometrie | 99 MB | 33 MB |
| Programmi shader | 107 | 64 |
| Caricamento 4G + CPU 4×: byte / richieste | 1415 kB / 79 | 1127 kB / 73 |
| Blocco più lungo del thread principale al caricamento | 16,6 s | 9,6 s |
| FCP / LCP / CLS | 1,08 s / 1,20 s / 0,064 | 0,64 s / 2,12 s / 0,050 |
| Geometrie dopo 4 giri completi | 877 → 917 | 877 → 884 |
| Gestori dei tocchi (CPU 4×) | 2–32 ms | 2–40 ms |

L'LCP sale perché il thread principale, non più bloccato, disegna prima un elemento più grande del caricamento; resta
sotto 2,5 s. Il tempo al cancello d'ingresso (12,9 → 12,4 s) qui è dominato dal collegamento degli shader, che nel
disegno software resta sincrono.

Non misurabile qui, quindi **stimato**: fps reali, effetto di `backdrop-filter`, dell'anisotropia e della compilazione
parallela degli shader su GPU di telefono; comportamento su iOS Safari. Nessuna prova su dispositivi fisici.

Limiti rimasti: nella vista d'insieme restano ~850 draw call (bar e console DJ sono fatti di molti pezzi separati perché
ognuno si clicca o si anima); 16 luci attive, due delle quali ad area, pesano su ogni pixel; il video del portfolio si
ricarica sulla GPU a ogni fotogramma.

## Ventesima richiesta (testuale)

(dieci foto di bottiglie, mandate come file: San Martino Prosecco, Kahlúa, Absolut Vodka, Bacardí Carta Blanca,
Cointreau, St-Germain, Sabatini 0.0, Moskovskaya, un'immagine con quattro gin italiani affiancati — Sabatini Gin,
Old Tom Gin Winestillery, Grand Tour, Ginepraio — e Roku Gin. Unica parola scritta, dopo la prima foto:)

> prosecco

Cosa è cambiato:
- **Sei bottiglie del menu ora vengono dalle foto**, come già Aperol, Campari, Gin Mare, Martini Rosso e Jack
  Daniel's: prosecco (il San Martino della foto al posto di Mionetto), Kahlúa, Absolut, Bacardí, Cointreau (quadrata)
  e St-Germain. Sagoma misurata sulla foto, grafica dalla foto srotolata sul cilindro. Le ricette non cambiano.
- **Sette bottiglie nuove solo in vetrina** (non entrano nelle ricette): Roku Gin (sezione esagonale), Sabatini Gin,
  Sabatini 0.0, Old Tom Gin Winestillery, Grand Tour, Ginepraio e Moskovskaya. Il gin dei cocktail resta Gin Mare.
- Restano disegnate in codice solo Patrón Silver, Fever-Tree e Coca-Cola: le loro foto non sono arrivate
  (arrivate con la ventunesima richiesta).
- **Vetro chiaro.** Dove la foto mostra vetro trasparente la pelle è trasparente e dentro c'è il liquido; le etichette
  di carta restano opache (zone `solid` nello script). Queste bottiglie si disegnano in due passaggi (prima le parti
  piene, che scrivono la profondità, poi il velo del vetro): senza, una bottiglia della fila dietro copriva
  l'etichetta di quella davanti. Vale anche per Aperol, Campari e Gin Mare, che avevano lo stesso difetto.
- **Peso.** Le pelli nuove sono "a fronte largo" (il fronte occupa l'80% della larghezza, il 70% per le quadrate),
  quindi bastano texture larghe la metà (512 o 256 px). Ogni pelle ha anche una versione a metà lato (`-s.webp`) che
  i telefoni caricano al posto di quella piena, comprese le cinque di prima. Tolti i disegni in canvas delle etichette
  non più usate.
- **Misure provvisorie**, tipiche del formato, in `PHOTO` (`models/bottles.js`): prosecco 30,5 cm, Kahlúa 25,
  Absolut 22,5, Bacardí 29,5, Cointreau 23,5, St-Germain 31, Roku 20,5, Sabatini 22, Sabatini 0.0 22, Old Tom 23,5,
  Grand Tour 22,5, Ginepraio 21, Moskovskaya 30. Si correggono quando arrivano le misure vere.
- **Limiti delle foto.** Kahlúa era 155×310 px col tappo tagliato dal bordo (sostituita con la ventunesima
  richiesta). Absolut, Moskovskaya, Sabatini 0.0 e St-Germain
  sono sotto i 600 px di altezza: bene sulle mensole, morbide da molto vicino. I quattro gin vengono da un collage su
  fondo arancio: il vetro lì è reso bianco, quindi nel 3D è trasparente come per le foto su fondo bianco.
- `scripts/2buttons-loft/bottle-skins.py` rifà pelli e profili: `SRC=cartella/ python3 scripts/2buttons-loft/bottle-skins.py [chiave]`.
  Le foto originali non stanno nella repo.

## Ventunesima richiesta (testuale)

(quattro foto di bottiglie, mandate come file e senza testo: Patrón Silver, Fever-Tree Mediterranean Tonic Water,
una Kahlúa più grande e intera, Coca-Cola in vetro. A lavoro in corso sono arrivate altre cinque foto, sempre senza
testo ma incollate nel messaggio e quindi non salvate come file: Aperol, Absolut Vodka, Sabatini Gino°, St-Germain e
Moskovskaya. Queste cinque non sono ancora usate: vanno rimandate come allegati.)

Cosa è cambiato:
- **Tutte le bottiglie ora vengono dalle foto.** Patrón Silver, Fever-Tree e Coca-Cola erano le ultime disegnate in
  codice. `models/bottles.js` contiene solo bottiglie da foto: tolti i profili a mano, le etichette su canvas e i
  materiali di vetro e tappo.
- **Patrón Silver**: sezione squadrata e schiacciata in profondità (`sz` in `PHOTO`, come la bottiglia vera, più larga
  che profonda). La sagoma è misurata sul lato destro perché a sinistra sporge il nastro verde.
- **Fever-Tree**: la bottiglia della foto è la Mediterranean Tonic Water, quindi il nome nel menu passa da Indian a
  Mediterranean Tonic. Il tappo, tagliato dal bordo della foto, è prolungato ripetendo le righe che si vedono.
- **Kahlúa**: foto 800×800 al posto di quella piccola. È l'etichetta "Licor Delicioso"; il riflesso sotto la bottiglia
  è tagliato via.
- **Coca-Cola**: bottiglia di vetro, collo trasparente sopra il livello della bibita.
- **Misure provvisorie** in `PHOTO`: Patrón 20,5 cm, Fever-Tree 16,5, Coca-Cola 22,4.

## Ventiduesima richiesta (testuale)

(con il PDF `Two_Buttons_logo_definitivo.pdf` allegato: il logo in tre versioni, bianco su nero, nero, icone per app)

> ecco il logo

Cosa è cambiato:
- **Il logo definitivo è in tutti i punti dove c'era il marchio.** `scripts/2buttons-loft/logo.py` legge il PDF
  (vettoriale) e scrive `media/logo/`: i tracciati per il 3D (`logo.json`), la scritta con lettere nere e con lettere
  bianche (`logo-nero.svg`, `logo-bianco.svg`), i due anelli (`anelli.svg`), la texture dell'insegna
  (`insegna.webp`, 2048 px, e `insegna-s.webp` per i telefoni). Per rifarli:
  `python3 scripts/2buttons-loft/logo.py percorso/del/logo.pdf`.
- **Parete del loft.** Il logo in rilievo è la versione bianco su nero: lastra nera, lettere bianche estruse dai
  tracciati del PDF. La "o" di "Two" è fatta dai due anelli, il rosso dietro e il blu davanti, nei colori esatti del
  logo: sono i due bottoni che cambiano l'atmosfera, come prima. Un clic dentro il cerchio blu (foro compreso) prende
  il blu, la mezzaluna rossa che sporge prende il rosso. La lastra serve anche al contrasto: i pannelli ai lati
  diventano rossi o blu con l'atmosfera e gli anelli ci sparirebbero sopra. I richiami "Strategia" ed "Esecuzione"
  stanno ai lati della lastra, con il filo verso il loro anello: accanto agli anelli coprivano la parola "Two".
- **Insegna del parco.** Il riquadro bianco su nero al posto del segnaposto, con le proporzioni del logo (più alta e
  meno larga di prima, il bordo basso è rimasto sopra il tetto). I montanti ora passano dietro il pannello: prima lo
  attraversavano e coprivano parte della scritta.
- **Barra in alto**: il logo intero su desktop, i due anelli sui telefoni (dove prima c'erano i due pallini).
  **Loader**: il logo con lettere bianche, sul fondo scuro. **Icona del browser**: i due anelli.
- Tolto `media/type/gatega-bold.json` (32 kB): serviva solo alla vecchia scritta in rilievo.
- Il logo dice "Two Buttons", i testi del sito "2Buttons" (titolo della pagina, barra, didascalie): non li ho cambiati.

## Ventitreesima richiesta (testuale)

(con tre screenshot: il loader con le barre sopra i pulsanti, il calendario del bagno, l'insegna del parco sopra la
parete del logo)

> Il loading va praticamente sui bottoni. Nel calendario non ci sono ancora le immagini dei siti e, inoltre, il
> pannello dei bottoni sta sotto l'altro pannello dei bottoni: sposta quello in alto e mettilo da un'altra parte.

Cosa è cambiato:
- **Loader.** Su finestre basse (per esempio 1000×512) la pianta e il numero spingevano i pulsanti "Entra con il
  suono" ed "Entra in silenzio" sotto le barre rosso e blu. Ora la pianta prende solo lo spazio che avanza (al massimo
  il 56% dell'altezza) e il numero si scala anche sull'altezza della finestra. Sul telefono in verticale la pianta
  girata non sconfina più sulle statistiche e sul numero. Provato a 1000×512, 1280×640, 1440×900, 1600×760, 390×844,
  844×390, 375×667 e 412×915: i pulsanti restano sempre sopra le barre.
- **Calendario del bagno (e portfolio).** Ecohome Specialist, Speaqi Guides, Futura Dischi, Studio Croma e Testudo
  avevano un cartello col nome: ora c'è la home vera di ogni sito, fotografata a 1440×900 e salvata a 1200×750 in
  `media/work/`. Di Futura Dischi è nascosto il banner dei cookie, senza accettarlo. Ileven viene dal primo
  fotogramma del suo video: ileven.it oggi mostra la pagina provvisoria dell'hosting. Nella pagina del calendario un
  nome troppo lungo per una riga (Studio Crom Animation) prende un corpo più piccolo e un'immagine più bassa: prima il
  dominio finiva sopra "tocca: pagina dopo".
- **Insegna del parco.** Stava dietro la parete di fondo e nella vista d'insieme finiva proprio sopra il logo in
  rilievo. Ora è un'insegna d'ingresso sul prato davanti al loft: più bassa, girata verso la camera, un po' a
  sinistra del centro (al centro in basso ci sono i pallini delle tappe). Dietro la parete del logo non spunta più
  niente, neanche gli alberi.

## Ventiquattresima richiesta (testuale)

(con lo screenshot della pagina 08 del calendario, Stadio Maradona, con la schermata tagliata ai lati)

> Sì, usa "Two Buttons" in tutti i testi del sito poi il calendario taglia tutto, allungalo

Cosa è cambiato:
- **"Two Buttons" in tutti i testi**, come nel logo: titolo della pagina e anteprima social, barra in alto, intro
  ("Benvenuti da Two Buttons"), bar e conto, sala giochi, testo senza JavaScript, versione inglese (`i18n.js`),
  calendario e crediti del bagno, display e campo del flipper, sigla del monitor di montaggio, etichetta del disco
  sulla console. Anche il nome del loft in `sites.json`. Restano "2buttons" solo dove non si legge: lo slug, l'indirizzo
  `2buttons-loft.netlify.app`, i nomi dei file e le chiavi salvate nel browser.
- **Calendario più grande, schermate intere.** Il calendario è passato da 30×42 a 40×56 cm e ogni schermata si vede
  intera, a tutta larghezza nelle sue proporzioni (16:10): prima veniva ritagliata per riempire un riquadro quasi
  quadrato e si perdevano i lati. La copertina ha il logo Two Buttons al posto della scritta. La camera che si
  avvicina al calendario calcola la distanza dalla sua misura e dallo schermo, così entra tutto anche sul telefono.
- `media/thumb.jpg` (l'anteprima per i social) rifatta con il loft di oggi: quella vecchia aveva il primo logo.
- Sul telefono il riquadro del bagno ("Il bagno segreto", Esci) prende tutta la larghezza: centrato con `left: 50%`
  aveva a disposizione mezzo schermo e andava a capo a ogni parola.

Aggiunta arrivata durante il lavoro (testuale):

> Allora, devi fare anche un'altra cosa: devi aggiungere un codino a Guglielmo, che c'ha un codino.

- **Il codino di Guglielmo** (`models/people.js`): i capelli pettinati all'indietro si raccolgono sulla nuca, un
  elastico scuro e una coda corta che si assottiglia e scende quasi aderente alla testa. Lo porta ovunque compaia la
  figura: in poltrona, al cabinato, al biliardo, in bagno.

## Venticinquesima richiesta (testuale)

(con quattro foto: Aperol, Absolut Vodka, Sabatini Gino°, St-Germain)

> L'esperienza da mobile attualmente è pessima. Da un lato c'è poca qualità, nel senso che non so come viene definita la qualità. Dall'altro Potremmo anche immaginare di ridurre il numero di interazioni che possiamo fare da mobile. Dimmi tu, fammi un elenco di cose che secondo te possono andare bene. Guardati questa esperienza che hanno fatto dei ragazzi con questo sito e dimmi che ne pensi. Non dobbiamo farla uguale, assolutamente, perché è proprio un'altra cosa. La nostra è molto più complessa e questa dovrebbe essere la differenza. Però spesso la semplicità paga. https://www.caffe.design/ Se mi fai la lista di tutte le bottiglie che ci sono, ti mando le misure.

Cosa è cambiato:
- **Bottiglie dalle foto nuove.** Aperol (etichetta di oggi), Absolut Vodka, St-Germain e Sabatini Gino° rifatte dalle
  foto del committente con `scripts/2buttons-loft/bottle-skins.py`: pelle e sagoma (`PHOTO_PROF` in `models/bottles.js`).
  In vetrina il Sabatini analcolico ora è il **Gino°** (prima la pelle era del Sabatini 0.0).
- **Telefono:** proposte in risposta al committente, da decidere prima di toccare il codice. caffe.design non si apre
  da questa sessione (rete bloccata), quindi non è stato guardato.
- Elenco delle 21 bottiglie con le misure usate oggi, consegnato al committente per avere quelle vere.

## Ventiseiesima richiesta (testuale)

> Fai la 1, 2, 3 e 7 sul telefono

Le quattro proposte scelte (dall'elenco consegnato al giro 25): 1 percorso guidato, 2 un solo gesto per tappa,
3 meno scena e più qualità, 7 qualità che si adatta partendo alta.

Cosa è cambiato (solo su telefono e tablet a tocco; il computer resta com'era):
- **1. Percorso guidato.** Scorrendo col dito (a sinistra o in su) si va alla tappa dopo, a destra o in giù a quella
  prima; uno swipe corto non cambia tappa e la camera torna al suo posto. Durante il trascinamento la scena segue appena
  il dito, così si sente che risponde. Niente orbita, zoom, due dita, doppio tocco né "Cammina" (il bottone sparisce).
  Restano frecce, puntini, menu Aree e tour automatico. Per le prove: `?free` rimette i controlli liberi sul telefono,
  `?guided` accende il percorso anche sul computer (la rotella cambia tappa).
- **2. Un solo gesto per tappa.** Un tocco sulla scena, dovunque cada, fa l'azione della tappa, scritta in un cartellino
  sotto la barra: la mente "conosci Massimo" (le foto; il codice sullo schermo parte da solo), cosa facciamo "cambia
  esperienza", la strategia "conosci Guglielmo", il metodo "Guglielmo tira", portfolio "progetto successivo", esperimenti
  "gioca a flipper", il bar "un cocktail" (la console, toccata, cambia il disco). Il biliardo si guarda: niente mira né
  potenza, un tocco sulla scena o su una mossa e Guglielmo tira alla palla di quella mossa (con tutte in buca le palle si
  rimettono). Il cabinato si guarda (niente "Premi start"), i tasti del bagno non rispondono; la porta del bagno sì.
- **3. Meno scena, più qualità.** Sul telefono le bottiglie del bancone usano il profilo alleggerito (tolleranza di un
  decimo di millimetro), fiori del parco a 20 triangoli invece di 80, foglie delle piante con metà dei segmenti: circa
  100-150 mila triangoli in meno per vista (es. il bar da 1,09 a 0,95 milioni, la vista d'insieme da 1,49 a 1,33). Il
  risparmio va nella densità di pixel (punto 7).
- **7. Qualità che parte alta.** Densità di pixel di partenza fino a 2× (prima 1,6×). La scala scende un gradino alla
  volta solo se il telefono perde frame: 2× → 1,6×, poi l'occlusione, 1,3×, il bagliore, 1×, le ombre ferme. Dopo una
  discesa, se per 8 secondi non si perde nemmeno un frame, riprova una volta il gradino sopra; se scatta ancora, resta
  giù. La taratura all'avvio (dietro il caricamento) parte anch'essa da 2×.

## Ventisettesima richiesta (testuale)

> Da desktop dobbiamo migliorare la user experience: devi associare a ogni punto un numero per accedervi velocemente:
>
> 1. Massimo: 1
> 2. Bagno: 2
> 3. Prodotto: 3
> 4. Guglielmo: 4 etc...
>
> E così via, includendo la console e finendo con il bar, in modo da arrivare velocemente alla singola area. Sistema anche il menu e ovviamente fai la stessa cosa da mobile.

Le aree numerate seguono il percorso già disegnato sulla mappa del caricamento:

| Tasto | Area |
|---|---|
| 1 | Massimo (la mente) |
| 2 | Il bagno |
| 3 | Cosa facciamo (l'ologramma del prodotto) |
| 4 | Guglielmo (la strategia) |
| 5 | Portfolio |
| 6 | Esperimenti (cabinato e flipper) |
| 7 | Il biliardo (il metodo) |
| 8 | La console |
| 9 | Il bar |
| 0 | La vista d'insieme del loft |

Cosa è cambiato:
- **Desktop:** i tasti 1-9 (anche dal tastierino numerico) portano dritti all'area, da qualsiasi punto: dal bagno e
  dalla console si esce e si vola all'area scelta (dalla console 9 riporta al bar, dal bagno 3 esce camminando).
  Dentro la console le inquadrature (Console, Deck A, Mixer, Deck B), che prima stavano sui tasti 1-4, ora si scorrono
  con le frecce sinistra e destra. Il suggerimento dei comandi in basso ha la riga "1 – 9 vai a un'area".
- **Il bagno:** dal numero o dal menu si entra direttamente. Il codice resta solo per chi lo scopre cliccando la
  libreria: altrimenti, con il tastierino aperto, i numeri premuti per cambiare area sarebbero finiti nel codice.
- **Ordine:** il biliardo (il metodo) ora viene dopo Esperimenti, come sulla mappa. Lo seguono anche le frecce dei
  pannelli, la freccia giù, lo swipe sul telefono e il tour. Bagno e console non sono tappe con un pannello:
  le frecce e lo swipe passano da Cosa facciamo e dal bar, e ci si arriva con il numero, il menu o il segnaposto.
- **Menu Aree:** 0 Il loft, 1 Massimo, 2 Il bagno, 3 Cosa facciamo, 4 Guglielmo, 5 Portfolio, 6 Esperimenti,
  7 Il biliardo, 8 La console, 9 Il bar, poi Parliamone senza numero (è la chiusura, non un'area).
  Su desktop il numero ha la forma di un tasto, con la riga "Sulla tastiera premi il numero dell'area, 0 per il loft".
  Con il menu aperto le barre del bagno, della console e del flipper si nascondono: sul telefono coprivano le voci.
- **Numeri ovunque:** i segnaposto della vista d'insieme vanno da 01 a 09, con due nuovi segnaposto per il bagno
  (sopra la libreria) e la console. I numeri dei pannelli diventano 01, 03, 04, 05, 06, 07 e 09; il bagno e la console
  hanno 02 e 08 nella loro barra. L'etichetta in alto dice "03 / 09 · Cosa facciamo". Anche le etichette per lettori di
  schermo delle frecce e la versione inglese seguono.
- **Telefono:** stesso menu numerato, stessi segnaposto ed etichette; dal menu si va anche nel bagno e alla console.

## Ventottesima richiesta (testuale)

> Allora, non mi piacciono i numeri che stanno così volanti. Scrivili sul pavimento, con scritto 1, 2, 3 fatti bold. Poi cambia il font per i titoli in heue elvena. (bold per i numeri, sisitema un po' di cose

(Con la richiesta il committente ha mandato una schermata della vista d'insieme con i segnaposto 01-09 sospesi sopra le aree.)

Cosa è cambiato:
- **Numeri sul pavimento.** I segnaposto sospesi sono stati tolti. Ora 1, 2, 3 … 9 sono dipinti sul pavimento in grassetto,
  alti circa un metro e mezzo, nel punto libero davanti a ogni area: 1 davanti alla scrivania di Massimo, 2 davanti alla
  libreria del bagno, 3 accanto all'ologramma, 4 davanti al tappeto di Guglielmo, 5 sotto il portfolio, 6 davanti al
  cabinato, 7 accanto al biliardo, 8 davanti alla console, 9 tra il bar e la console. Ogni punto è stato scelto perché
  dalla vista d'insieme non lo copre nessun mobile. Nella vista d'insieme sono pieni e si cliccano (portano all'area,
  anche al bagno e alla console). Al passaggio del mouse prendono il colore dell'atmosfera e si accende anche l'anello a
  terra dell'area. Dentro le aree restano appena accennati, come una segnaletica dipinta. Sul telefono sono gli stessi
  e si toccano.
- **Titoli in Helvetica Neue.** (Superato al giro 29: il font era Neue Helvena, vedi sotto.) Helvetica Neue è un font commerciale e non si può distribuire con il sito. Per questo i
  titoli usano Helvetica Neue dove è già installata (Mac, iPhone, iPad). Altrove usano TeX Gyre Heros, clone libero di
  Helvetica (licenza GUST, file e licenza in `fonts/`). Il cambio vale anche per i titoli disegnati nella scena (rotolo
  dei crediti, rivista, schermi, foto di Massimo e Guglielmo). Gatega è stata tolta. I titoli grandi sono in regular
  con la spaziatura stretta tipica di Helvetica; i numeri sono in grassetto (pavimento, menu, percentuale del caricamento).
- **Sistemato:**
  - Nella vista d'insieme del computer il titolo "Benvenuti da Two Buttons" non copre più il loft: l'inquadratura sposta
    il plastico a destra.
  - Gli spazi larghi in "Two  Buttons · Il  loft" (etichetta in alto e righe piccole sopra i titoli) venivano dalle cifre
    tabellari di Fustat, che allargano anche gli spazi: tolte da quelle righe.
  - Tolti gli spazi aggiunti apposta per Gatega, che con Helvetica non servono più.

## Ventinovesima richiesta (testuale)

> @"/root/.claude/uploads/85fb57ce-6657-58bf-83c7-a848eef487c7/cabd0547-sans-serif-fonts-grotesk-neue-helvena-2026-11-04-19-13-03-utc_1.zip" questo

(Il committente ha allegato l'archivio del font. «heue elvena» della richiesta precedente era quindi **Neue Helvena**.)

Cosa è cambiato:
- **Neue Helvena al posto di Helvetica Neue / TeX Gyre Heros.** Dall'archivio è stato preso il file variabile
  (`Neue Helvena Variable.woff2`, 74 kB, spessori 200-900 e larghezze 75-125, con accenti italiani, apostrofo tipografico,
  punto mediano e trattino lungo). Sta in `fonts/NeueHelvena-Variable.woff2` ed è precaricato in `index.html`.
  Un solo file copre regular e grassetto, quindi i file Heros e la licenza GUST sono stati tolti.
- **Dove si vede.** Titoli grandi (intro, pannelli, chiusura, mondo, biglietto), menu, numeri dipinti sul pavimento (700),
  numeri del menu e percentuale del caricamento, e tutti i testi disegnati nella scena: rotolo dei crediti, rivista,
  schermi, foto di Massimo e Guglielmo, etichette delle bottiglie del bar. Il testo corrente resta in Fustat.
- **Licenza.** Nell'archivio non c'è nessun file di licenza: il font è «Zippie Letras, copyright 2025, tutti i diritti
  riservati» (il file di embedding consente l'installazione). È usato come materiale fornito dal committente: se la
  licenza che ha acquistato non copre l'uso sul web (@font-face), va verificata o estesa.

## Trentesima richiesta (testuale)

> emanueleesposito è diventato un sito ufficiale, quindi puoi pubblicarlo, proprio come primo (prima di ecohome)

Cosa è cambiato:
- **Emanuele Esposito passa dagli Esperimenti al Portfolio, ed è il primo**, prima di Ecohome Specialist. Il tipo diventa
  «Sito online» (era «Concept»). Il Portfolio ora ha 6 lavori e gli Esperimenti 6: i contatori diventano 01 / 06
  (cartellino, cabinato e gioco), il cartellino iniziale dello schermo del set mostra già Emanuele, e la rivista del bagno
  (portfolio + esperimenti, 12 pagine) non cambia numero.
- **Indirizzo.** Il link resta `emanueleesposito-concept.netlify.app`, l'unico indirizzo pubblicato che conosciamo: se il
  sito ufficiale avrà un dominio suo, basta cambiare `url` e `domain` in `WORK` (`main.js`) e il link nel cartellino di
  `index.html`.
- **Copertina e registrazione** (`media/work/esposito.*`) non sono state rifatte: restano quelle di prima. Ora il sito ha
  il banner dei cookie, quindi una nuova registrazione lo mostrerebbe: da rifare solo se lo chiedi.
- (I paragrafi più sopra che dicono «cinque siti online» e «sette concept» descrivono lo stato di allora.)

## Verifiche

- **Trentesima richiesta:** `test-sites` passa; `check-immersive` con i contatori nuovi (02 / 06 nel Portfolio, nel cabinato e nel
  gioco). Schermata guardata: Portfolio con Emanuele Esposito sul maxischermo, 01 / 06 e link giusto, nessun errore in console.

- **Ventinovesima richiesta:** `test-sites` passa. Provati con il font nuovo, su computer (1440×900) e telefono (390×844): vista d'insieme
  con i nove numeri a pavimento (un clic su ciascuno porta alla sua area, nessun errore in console) e l'area di Guglielmo
  da dentro con titoli, etichetta in alto e numeri appena accennati.

- **Ventottesima richiesta:** `test-sites` passa; `check-immersive`: 83 verdi e 1 rosso (il noto "demo play avanza"),
  con due prove nuove: i nove numeri sono sul pavimento (e i segnaposto sospesi non ci sono più); un clic sul 4 dipinto
  porta da Guglielmo. Per ogni numero, nella vista d'insieme del computer (1440×900) e del telefono (390×844), si è
  controllato che un clic nel suo centro colpisca il numero stesso e non un mobile davanti. Schermate guardate: vista
  d'insieme su computer e telefono, bar e strategia da dentro (numeri appena accennati), rotolo dei crediti e foto di
  Massimo con il font nuovo. (Font poi sostituito al giro 29.)
- **Ventisettesima richiesta:** `test-sites` passa; `check-immersive`: 82 verdi e 1 rosso (il noto "demo play avanza"),
  con le prove nuove: tasto 7 al biliardo con etichetta "07 / 09", freccia giù da Portfolio a Esperimenti, tasto 8 apre
  la console, 9 ne esce al bar, 2 entra nel bagno, 3 ne esce a Cosa facciamo, menu con 0-9 e le voci bagno e console.
  Desktop 1440×900: tutti i tasti da 0 a 9 provati in sequenza, anche dal bagno e dalla console, senza errori.
  Telefono simulato (390×844, tocco): dal menu a Guglielmo, al bagno, alla console, al bar e al biliardo; menu e
  segnaposto numerati controllati sulle schermate.
- **Ventiseiesima richiesta:** `test-sites` passa; `check-immersive`: 75 verdi e 1 rosso (il noto "demo play avanza"). Telefono simulato (390×844, tocco):
  swipe tra le tappe (anche partendo sopra le etichette delle aree), swipe corto che torna al posto, tocco su Massimo
  (foto aperte e richiuse), biliardo (Guglielmo mira e tira), bar (Negroni in preparazione), flipper (si apre),
  cartellino del tocco per tappa, "Cammina" nascosto. Misure prima/dopo di triangoli e draw call per tappa.
  Non provato su un telefono vero: la fluidità reale e la taratura vanno confermate dal committente.
- **Venticinquesima richiesta:** `test-sites` passa. Bottiglie nuove guardate in 3D sulle mensole e da vicino
  (Aperol, Absolut, St-Germain, Gino°).
- **Ventiquattresima richiesta:** `test-sites` passa; `check-immersive`: 74 verdi e 2 rossi. Uno è il noto "demo play
  avanza"; l'altro era il test del barman, che aspettava ancora "Benvenuto da 2Buttons" mentre il sito diceva già
  "Benvenuto da Two Buttons": aggiornata la frase attesa in `scripts/actions/2buttons-loft.mjs`. Calendario sfogliato su desktop
  (1440×900) e telefono (390×844): schermate intere, testi che non si sovrappongono, calendario tutto nell'inquadratura.
  Codino guardato da dietro, di lato e di tre quarti.
- **Ventitreesima richiesta:** `test-sites` passa; `check-immersive`: 75 verdi e 1 rosso, il noto "demo play avanza". Loader misurato
  sugli otto formati elencati sopra. Vista d'insieme guardata su desktop (1440×900), telefono in verticale (390×844) e
  in orizzontale (844×390): l'insegna non si sovrappone al loft né ai controlli. Calendario sfogliato pagina per
  pagina: ogni progetto ha la sua schermata.
- **Ventiduesima richiesta:** `test-sites` passa; `check-immersive`: 75 verdi e 1 rosso, il noto "demo play avanza". Screenshot guardati su desktop (1440×900)
  e nel profilo telefono: parete di fondo di fronte e di tre quarti, insegna dal prato e da vicino, barra in alto,
  loader, area La strategia con i due richiami; nessun errore in console. Clic sugli anelli: centro e bordo del blu →
  atmosfera blu, mezzaluna rossa → atmosfera rossa.
- **Ventunesima richiesta:** `test-sites` passa; `check-immersive`: 75 verdi e 1 rosso, il noto "demo
  play avanza". Screenshot guardati uno per uno
  su desktop (1440×900) e nel profilo telefono (390×844): le quattro bottiglie da vicino (di fronte e di tre quarti),
  mensole, bottiglie di servizio, tonica e Coca-Cola sul banco; nessun errore in console. Gin Tonic, Jack e Coca,
  Margarita ed Espresso Martini preparati con le bottiglie nuove: nessun errore.
- **Ventesima richiesta:** `test-sites` passa; giro completo di `check-immersive`: 75 verdi e 1 rosso, il noto
  "demo play avanza". Screenshot guardati uno per uno su desktop (1440×900) e nel profilo telefono
  (390×844): mensole intere, tre tratti di mensola da vicino, fila sul cappello, bottiglie di servizio sul mobile;
  nessun errore in console. Spritz ed Espresso Martini preparati con le bottiglie nuove (prosecco, Aperol, vodka,
  Kahlúa): versata e drink finito, nessun errore. Stessa misura dei frame sul profilo telefono prima e dopo
  (`perf-mobile.mjs --only=frame`): JavaScript per frame invariato (vista d'insieme 15,8 → 16,1 ms, bar 9,8 → 7,7 ms,
  dentro lo scarto tra una prova e l'altra), chiamate di disegno invariate. I triangoli della vista bar erano saliti
  del 3–7% per il doppio passaggio dei vetri chiari: tolto il liquido interno dalle bottiglie in vetrina per
  compensare (misura non ripetuta dopo questa ultima modifica). Non provato su un telefono vero.

- Undicesimo giro: giro completo di `check-immersive`: 67 verdi e 1 rosso, il noto "demo play avanza". Nuovi controlli verdi: alti e pitch del deck A, pad ECHO agganciato, cambio disco animato, nuovo disco in play, Massimo che va alla console. `test-sites` passa. Guglielmo al cabinato e di ritorno al biliardo (si alza, va ai comandi, preme il tasto, poi riprende la stecca) verificato con screenshot.
- Ottavo giro: giro completo di `check-immersive` dopo il deploy: 58 verdi e 1 rosso, il noto "demo play avanza". Nuovi controlli verdi: il clic sul libro apre il tastierino, il codice sbagliato è respinto, 2222 apre libreria e porta WC, Esc richiude. `test-sites` passa.
- Settimo giro: 57 controlli (nuovi: bagno segreto, Esc dal bagno, sito in italiano, versione inglese; i test che
  leggevano testi inglesi ora leggono quelli italiani). Giro completo: 55 verdi e 2 rossi. Uno è il noto "demo play
  avanza". L'altro era vero: con Esc la libreria si richiudeva solo dopo che la camera era tornata indietro, quindi per
  più di un secondo il bagno risultava chiuso ma era ancora aperto. Ora si richiude mentre la camera arretra; il
  controllo rifatto da solo passa (porta a 0, nessun errore). Il giro completo non è stato rilanciato dopo la correzione.
- `scripts/check-immersive.mjs --site=2buttons-loft --actions=scripts/actions/2buttons-loft.mjs`: 53 controlli. Giro
  completo del sesto giro: 49 verdi e 4 rossi. Uno è il noto "demo play avanza" (nota sotto). Gli altri tre erano del
  test, non del sito: il cerchio "Click and hold" e i ricordi di Massimo (il test premeva al centro del monitor del
  codice, che da quella inquadratura sta dietro la testa di Massimo, ora cliccabile) e il clic sul barman (il test
  cliccava mentre la camera era ancora sul primo piano del bicchiere). Corretto il test, i tre controlli sono stati
  rifatti da soli e passano; il giro completo non è stato rilanciato dopo queste tre correzioni.
  Cosa copre: demo, camera reversibile, pin, bottone blu del logo; biliardo: il passo mira senza tirare, la stecca non
  va mai da sola sul tavolo (resta in mano a Guglielmo finché non è al tiro), tenere premuto carica, al rilascio la
  stecca colpisce, Shoot con mira assistita manda in buca (4 su 4 nell'ultimo giro), passi premuti, "Rack again";
  portfolio, bottone blu del cabinato; flipper: clic 3D, comandi a vista, Spazio lancia, le frecce alzano le alette,
  il fuoco non è su Exit, a 3 000 punti si apre il biglietto con email e telefono (form Netlify), Esc chiude il
  biglietto e poi il gioco; esperimento nel CRT, Next, Esc; menu, ologramma, clic su un'area dalla vista d'insieme,
  hash `#mind`; click and hold su Massimo e Guglielmo; clic su Massimo: le sue foto, Esc le rimette via; bar: drink
  preparato, Negroni / Spritz / Gin Tonic, drink servito, clic sul barman con il saluto, conto nascosto finché non lo
  si chiede, conto con il drink scelto, form Netlify; mixer; trascinamento, rotella, Walk; nessun errore desktop;
  reduced motion mobile; fallback.
- Biliardo, tiro in coda: se si mira o si tira prima che Guglielmo sia al tavolo, il colpo aspetta che lui abbia fatto
  il giro e si sia piegato sulla stecca (controllato a campioni ogni 1,5 s: la stecca non è mai da sola sulla bianca).
  Su telefono la tappa del metodo ha un'inquadratura sua che tiene dentro anche il giocatore.
- Nota sul test "demo play avanza": è il primo del giro e misura l'avanzamento dopo 2,5 s; col rendering software i
  primi frame compilano gli shader per secondi e GSAP rallenta (lag smoothing), quindi nel giro completo a volte legge
  p = 0. Da solo passa (p ≈ 0.11). Su GPU vera non succede.
- Biliardo, fisica vera e niente trucchi: in 6 partite simulate (primo tiro a caso, poi Shoot con mira assistita a
  rotazione sulle palle rimaste) 5 vanno in buca tutte e quattro, 1 con le palle contro le sponde ne manda in buca una
  sola in 8 tiri. Il controllo "almeno 2 su 8" può quindi fallire di rado per la disposizione delle palle.
- I clic 3D misurano la durata con il timestamp degli eventi, non con l'ora di elaborazione: un frame lento tra
  pressione e rilascio non trasforma più un clic in una pressione lunga.
- `scripts/test-sites.mjs --only=2buttons-loft`: PASS. `scripts/shots-p.mjs` desktop e mobile: nessun errore.
- Fotogrammi intermedi del tuffo nello schermo controllati uno per uno (avvicinamento, CRT a tutto schermo, pixel).
- Nei browser senza GPU (rendering software, come i test headless) il sito parte in qualità bassa; `?q=high` forza la
  qualità piena (usato per la miniatura). Su GPU vere la qualità adattiva spegne per gradi AO, riflesso, bloom, MSAA
  e aggiornamento delle ombre solo se i frame restano lenti.
- **Definizione prima della fluidità** (richiesta del committente: "non fa niente se è pesante, deve essere ben
  definito"): con una GPU vera si parte sempre in qualità piena; densità di pixel nativa fino a 2× sui Retina, che scende
  solo sotto i 30 fps e mai sotto 1.5×; antialiasing MSAA 4× sempre acceso (la qualità adattiva non lo spegne più);
  il render è il 15% più grande dello schermo per compensare l'ingrandimento della lente al centro; AO a piena
  risoluzione; filtro anisotropico al massimo su tutte le texture; monitor in canvas a doppia risoluzione; grana e
  frange di colore ridotte da fermi.
- **Pulizia dell'HDR** (`post.js`, prima del bloom): su GPU Apple un singolo pixel NaN/Inf (riflesso speculare oltre il
  limite dei float a 16 bit) veniva sfocato dal bloom in un grande rettangolo nero. Ora ogni pixel non valido prende
  la media dei vicini e i valori sono limitati a 24. Verificato iniettando valori non validi in un materiale: senza la
  pulizia lo schermo diventa nero, con la pulizia resta pulito.
- GTAOPass (copia locale in `vendor/addons/`) è modificato: esclude sfondo, bagliori e vetri dal G-buffer.

- **Dodicesima richiesta (mobile):** riprodotta la nebbia a 412×780 in modalità telefono (loft quasi invisibile), poi
  verificato dopo le modifiche: arrivo nitido con il loft a tutta larghezza, schede compatte con «Leggi» (mente, bar,
  metodo), telefono in orizzontale, desktop invariato. I 24 campioni si caricano e si decodificano tutti nel browser.
  `test-sites`: PASS. `check-immersive`: 67 OK, 1 FAIL (il noto "demo play avanza", vedi sopra).
  Sul telefono vale ora la fluidità prima della definizione (profilo descritto nella dodicesima richiesta); il desktop
  resta in qualità piena. La fluidità reale su Instagram per Android va confermata su un telefono vero: in headless il
  rendering è software.
- **Tredicesima richiesta:** schede viste a 1280×720 (mente, metodo, esperimenti): scheda 384×114 px con «Leggi»,
  richiami da 220–236 px. Massimo verificato a fotogrammi con un orologio virtuale (1/30 s per frame): cambio disco
  con presa sul bordo, corpo verso la cassetta, mano libera accanto al corpo, play finale; vista dall'alto di alzata e
  rientro con la sedia che scivola indietro, nessun attraversamento. `test-sites`: PASS. `check-immersive`: 67 OK,
  1 FAIL (il noto "demo play avanza").
- **Quattordicesima richiesta:** screenshot del bagno visti uno per uno: porta chiusa con il tastierino alla sua
  destra, porta aperta (si entra in piedi), interno, crediti srotolati a terra, rivista aperta con le pagine vere del
  portfolio; vista dall'alto dei due percorsi (nessun attraversamento di scrivanie, divano e muri). Nuovi controlli in
  `check-immersive`: codice errato e giusto, entrata, insegna OCCUPATO, sguardo col trascinamento, rotolo, rivista,
  Esc che chiude prima la rivista e poi esce, e la simulazione del giro: Massimo va in bagno, Guglielmo lo trova
  occupato, bussa e aspetta, poi entra lui e tornano entrambi a sedersi. `test-sites`: PASS. `check-immersive`:
  73 OK, 1 FAIL (il noto "demo play avanza").
- **Quindicesima richiesta:** bottiglie viste da lontano, a mensola e da vicino; shaker a fotogrammi (mani fuori dal
  bicchiere). Loader fermato a 8, 45, 80 e 100% e schede del film a desktop (1440×900) e telefono (390×844);
  volo del drone a 13 punti del percorso (prato da un punto, parco, pedana, pareti, oggetti, atterraggio identico alla
  vista d'insieme), poi «Salta l'intro». `test-sites`: PASS. `check-immersive`: 73 OK, 1 FAIL (il noto "demo play avanza").
- **Diciottesima richiesta:** pavimento visto con il riflesso forzato al massimo (vista d'insieme e dall'alto): niente
  parco nelle piastrelle. Rivista vista dall'ingresso del bagno, da vicino e a metà giro pagina (f = 0,2/0,4/0,6/0,8);
  coperchio del water aperto, chiuso e riaperto. «Cosa facciamo» a 1280×800 e 390×844: ologramma sul plinto, richiami
  attorno, scoppio al cambio di forma, puntatore che scosta i punti. Nuovi controlli in `check-immersive`: tocco
  sull'ologramma (forma e categoria successive), trascinamento lungo (forma ancora successiva, camera ferma), rivista
  che si avvicina e si sfoglia. `test-sites`: PASS. `check-immersive`: 75 OK, 1 FAIL (il noto "demo play avanza").
- **Diciannovesima richiesta:** misure prima/dopo con `scripts/2buttons-loft/perf-mobile.mjs` (tabella nella sezione).
  Confronto visivo prima/dopo delle 8 viste a 390×844 (`?q=mid`) e a 1440×900 (`?q=high`): stesso aspetto; su desktop le
  sole differenze sono animazioni e caricamento in istanti diversi. Taratura provata con `?q=mid&calib`. Clic sulle aree
  dai pin verificati con i bersagli non più disegnati. `test-sites`: PASS. `check-immersive`: 75 OK, 1 FAIL (il noto
  "demo play avanza").

## Stato e note

- Stato: wip, pubblicato in anteprima su https://2buttons-loft.netlify.app (progetto Netlify `2buttons-loft`).
- Peso: circa 25 MB, quasi tutto video (`media/work/*.mp4`: concept e siti del portfolio), caricati uno alla volta solo
  all'arrivo nelle aree Portfolio ed Experiments.
- Interfaccia di test: `window.__exp` (compatibile con gli script immersive) e `window.__loft` (intro: play/skip/seek, go, jump, rig, setWalk, goThere, selectCat,
  pool, rerack, bar, barman, pickDrink, greet, openSlip, pin, pinCam, exitPin, openTicket, tk, gu, pcards, meet, bath, enterBath, exitBath, openConsole, exitConsole, djM, changeRecord, ms, mixer, bgm, hold, holdPress, holdRelease, view, worlds, focusScreen, flyTo, openPlay, closePlay, pinballPlay, setMood, showWork, showLab, runCode, screenOf).
- Gli esperimenti si aprono in iframe: se un sito ne vietasse l'incorniciamento, resta "Open ↗" e la registrazione.
- Suoni: musica e mixer del sito 2Buttons; effetti in `loftsfx.js`, con i campioni ElevenLabs in `media/sfx/`
  (dodicesima richiesta) e il sintetizzato come ripiego.
- Moduli Netlify: `cocktail` (bar) e `consultation` (premio del flipper: email, telefono, punteggio).
- In attesa: le misure vere delle bottiglie; la foto di Moskovskaya; una prova del percorso guidato su un telefono vero.
- Idee successive: portfolio ampliabile senza toccare il 3D (gli array `WORK` e `LAB` in `main.js`).
