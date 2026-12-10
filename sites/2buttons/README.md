# 2Buttons — Due bottoni, due persone

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), con le deroghe indicate sotto.

## Prompt del progetto

Crea un sito per la nostra agenzia, che si chiamerà Two Buttons. L'idea è quella di avere due persone: una è quella di questa foto, l'altra per il momento la puoi fare uguale, poi ti mando la foto e la modifichi. Sarà tutto fatto in maniera particellare, con effetti molto fighi e uno stile molto pulito.

Si parte dal nero, scegliendo una palette colori che modificheremo in seguito. Il loading dovrà basarsi sull'idea di questi due bottoni. Questi due bottoni faranno partire il sito in una maniera o nell'altra: magari li possiamo fare blu e rosso, con effetti super fighi, che ti daranno la possibilità di aprire il sito con un gradiente blu o con un gradiente rosso.

L'idea è iniziare a realizzare così la intro. Poi ti darò io gli strumenti; trattandosi di un'agenzia, l'idea è poi mettere il "Chi siamo", il portfolio e un po' di effetti. Facciamo bene il loading e la Hero page, la intro con l'effetto particellare di queste due persone che entrano camminando, l'una o l'altra in base a dove è stato cliccato.

### Revisione del committente (10 dicembre 2026): il video da 15 secondi come intro, loading senza volti

> Prendi l'ultimo video fatto da Higgsfield, quello da 15 secondi, e mettilo come intro al sito. Elimina dal loading le due facce. Metti solo i due puntini che stanno nel video, e poi falli cadere direttamente nel video.

**Come è stata applicata**

- **Il video.** È l'ultima generazione video dell'account Higgsfield: "Two Buttons — Beyond the screen", 15 s, modello
  `happy_wan`, 854×480, 24 fps, con audio. Le due sfere blu e rossa cadono dal cielo, attraversano l'evoluzione del web
  (CRT anni '90, primi LCD, portatili, schermi di oggi), entrano nel monitor gigante e finiscono davanti ai due anelli del
  logo. `scripts/check-video.sh`: piano sequenza, nessun taglio, nessun salto. Nel sito è `media/video/intro.mp4`
  (H.264 + AAC, faststart, 3,5 MB) con il poster `media/video/intro-poster.jpg`. Nota: nel finale il video ha la scritta
  "Two Buttons" generata dal modello; la regola "nessun testo nei video" qui cede alla scelta esplicita del committente.
- **Loading senza volti.** Nel caricamento restano il logo, la riga "Immersive Digital Experience Studio", la barra e il
  conto. I due busti di particelle non compaiono più (prima si componevano ai lati mentre il conto andava da 50 a 100);
  il video si scarica insieme alle immagini (al massimo 8 s di attesa, poi si parte comunque).
- **I due puntini.** Finito il caricamento la barra si spezza nelle due sfere di particelle, blu e rossa: sono le due sfere
  del video, e restano i due bottoni che scelgono il colore del sito.
- **Cadono nel video.** Al click la sfera premuta si schiaccia, tutte e due fanno un piccolo salto e poi si tuffano,
  accelerando, esattamente sulle due sfere del primo fotogramma del video (centri misurati sul fotogramma, ricalcolati
  per lo schermo con `object-fit: cover`), rimpicciolendosi fino alla loro misura. Il video compare sotto di loro mentre
  arrivano e parte appena ci sono dentro: le sfere continuano a cadere nel cielo del video. Intanto l'onda del colore
  scelto passa sullo sfondo, che si ritrova dopo il video.
- **Durante il video.** Audio del video acceso se i suoni del sito sono accesi; in basso a destra "Salta il video". In
  verticale gli ultimi secondi scivolano a sinistra, così sul telefono si legge "Two Buttons" invece di "…ons".
- **Dopo il video** (alla fine o con "Salta il video") il video sfuma sul colore scelto, i due volti nascono adesso
  (i punti arrivano sparsi e si compongono) e parte la presentazione di prima, poi la hero.
- **Senza video** (movimento ridotto, video non caricato o non riproducibile) resta il flusso precedente, con i volti
  che si compongono dopo il click. Senza WebGL i due bottoni CSS fanno lo stesso tuffo.
- Verificato con Playwright su desktop (1440×900) e iPhone 13: tuffo al rallentatore, tutto il video, passaggio ai volti
  e alla presentazione, nessun errore in console. Il Chromium di prova non decodifica l'H.264, quindi nelle prove il
  video arriva come WebM (stesso video): sul sito pubblicato resta l'MP4.
- Il video di partenza è a 480p: a tutto schermo è un po' morbido, soprattutto sui telefoni ad alta densità. Si può
  ingrandire con l'upscale di Higgsfield se il committente lo vuole (costa crediti).

### Revisione del committente (10 dicembre 2026): il video di ileven.it

> devi aggiornare anche il video di ileven.it

**Come è stata applicata**

- Il video e la copertina di Ileven (`media/work/ileven.mp4`, `media/work/ileven.webp`) mostravano il sito vecchio, col
  banner dei cookie. Da questo ambiente ileven.it non è raggiungibile, quindi la ripresa è fatta dal sorgente del sito
  nuovo che è nella repo (`sites/ileven`, branch `vm/admiring-brown-o1jiqn`, la versione col dominio ileven.it),
  servito in locale.
- Ripresa dello scroll: 13,2 s a 25 fps, 960×600 come gli altri lavori. Una pausa sull'apertura ("We are ileven."),
  poi tutta la pagina fino ai contatti (Sistemi che non si fermano, chi siamo, le sei aree, l'ecosistema, il metodo, i
  partner, i contatti).
- Copertina nuova (1200×750): "Sistemi che non si fermano." con il segno di particelle.
- Stessa ripresa in `2buttons` e `2buttons-wow` (Portfolio e Showreel).

### Revisione del committente (10 dicembre 2026): il prologo di Ileven nel video

> il video di ileven non scrolla nella parte iniziale

**Come è stata applicata**

- Causa: nella prima ripresa il video del prologo di ileven.it (quello che lo scroll fa avanzare: crepa, server, corridoio,
  segno "11") restava fermo sul primo fotogramma. Il browser usato per registrare non decodifica l'H.264 e il server
  locale non rispondeva alle richieste a intervalli, quindi il video non si poteva riposizionare; in più l'apertura
  aveva una pausa ferma.
- Nuova ripresa: il prologo è caricato come WebM (stesso video, VP9) da un blob, che si può riposizionare; prima di ogni
  fotogramma si aspetta che il video abbia raggiunto il punto voluto dallo scroll. Niente pausa iniziale: lo scroll
  parte subito.
- I primi 5 secondi mostrano tutto il prologo che scorre (crepa che si accende, server con la nuvola, primi piani,
  corridoio, colonna di luce, segno "11" che si dissolve in particelle), poi il resto della pagina fino ai contatti.
  13,2 s a 25 fps, 960×600.
- Stesso file in `2buttons` e `2buttons-wow`.

### Revisione del committente (10 dicembre 2026): "Vivi il nostro studio in 3D" prima del Portfolio

> Devi aggiornare il portfolio: il primo sito deve essere il nostro loft. Come se fosse proprio il progetto del secolo:
> non è un portfolio. Prima del portfolio ci deve essere "Vivi il nostro studio in 3D", con il link che ti do dopo, o se
> non lo conosci.

**Come è stata applicata**

- Il loft è il sito `sites/2buttons-loft` (branch `vm/hopeful-mendel-chhhpy`), già pubblicato su
  https://2buttons-loft.netlify.app: il link è quello. Se ce n'è uno nuovo basta cambiarlo nei due `href` della
  sezione `.lo` in `index.html`.
- Nuova sezione **"Vivi il nostro studio in 3D."** subito prima del Portfolio (non dentro la lista dei lavori: "non è
  un portfolio"), costruita come il progetto più importante (`studio3d.js`), con due fermate di scroll:
  1. il titolo enorme in Bold e, sotto, il loft come un plastico inclinato in prospettiva, con un alone blu e rosso;
     col mouse si inclina appena;
  2. il plastico si raddrizza e si apre a tutto schermo, il titolo sale e se ne va, l'immagine avanza piano e si
     accendono le sette aree del loft (La mente, Cosa facciamo, Il bar, La strategia, Portfolio, Esperimenti, Il
     metodo: le stesse del sito del loft) con il pulsante grande **"Entra nel loft ↗"** (nuova scheda). Tutta
     l'immagine è cliccabile.
- L'immagine (`media/loft.webp`, 1600×1000) è il loft vero, catturato dal sito del loft in qualità alta, senza
  l'interfaccia sopra.
- Nel menu laterale: "Il loft in 3D", fra "Cosa possiamo creare" e "Lavori". Testi in italiano e inglese.
- Movimento ridotto o niente WebGL: blocco fermo con titolo, immagine, aree e pulsante.

### Revisione del committente (9 dicembre 2026, notte): titoli bold, manifesto in tre aree subito dopo i busti — branch `2buttons-minimal`

> Prima devono andare ovunque il font nuovo, soprattutto bold. Poi devi cambiare nei 3 blocchi: devono diventare 3 e non 7, praticamente 6.2, praticamente crea qualcosa di..
>
> Quel blocco lì va subito dopo le due foto dei principali. Ma devono diventare tre aree: lì sotto immagina un video dove, scorrendo, cambiano; praticamente lo potremmo anche fare.
>
> Allora, dobbiamo rifarlo. Quindi fai un'altra copia.
>
> All'inizio, come prima cosa, ci deve essere qualcosa come la terza foto: creiamo un video di 10 secondi con immagini. In mezzo non serve essere belli, lo mettiamo con il testo scrollando, quello che già c'è, quindi il loading del sito. Togliamo i due bottoni e le nostre foto. Facciamo apparire un video con effetti psichedelici, così scrollando si crea qualcosa di stratosferico. C'è un loading minimale, poi entri.
>
> Non dobbiamo essere belli, metti la freccia sotto e si scrolla. Si muove questa cosa incredibile, anzi, si muove prima di arrivare, in modo che i primi 2 secondi escano fighissimi. Dopodiché si scrolla e si continua. Magari si entra in una specie di griglia, di rete, cercando di fare la migliore cosa. Poi cambi il font e, dopo, inseriamo il "chi siamo" dove usciamo io e Guiglielmo

**Come è stata applicata** (la parte "rifarlo… fai un'altra copia" è un sito nuovo, `sites/2buttons-wow`; qui le prime
due richieste, che valgono anche per la copia)

1. **Neue Helvena Bold ovunque nei titoli**: tutte le regole dei titoli passano a peso 700 (testi correnti, etichette e
   menu restano Regular). Il contorno di "di cui parleranno." resta, in bold.
2. **Manifesto da sette fermate a tre aree**, e di nuovo **subito dopo le due foto** (prima dello Showreel):
   - "Crea qualcosa di cui parleranno." (blu);
   - "Siti ed esperienze digitali immersive che trasformano le emozioni in azioni." con sotto "Esperienze che danno alle
     persone un motivo per" e i quattro verbi che **si alternano da soli** ogni 1,7 s (fermarsi, esplorare, ricordare,
     condividere; uno alla volta, bianchi), senza fermate di scroll (rosso);
   - "Scopri cosa possiamo fare" con la freccia (i due colori), che ora porta allo Showreel, subito dopo.
   Nel menu: 02 Manifesto, 03 Showreel. Sul telefono la promessa è più grande.

### Revisione del committente (9 dicembre 2026, sera): Neue Helvena, titoli più grandi, lo Showreel 3D — branch `2buttons-minimal`

> [allegati: Neue_Helvena_Variable.woff, .woff2, .ttf] metti questo
>
> Per tutti i titoli, fallo un po' più grande.
>
> Poi, dopo la presentazione di noi due, in realtà, o prima? Dobbiamo creare l'effetto wow: il famoso effetto con delle immagini che si cambiano con lo scroll. Ora non cambierei niente. Se si riesce a fare qualcosa in 3D che scorre, fighissimo, di design. Proviamo un attimo a capire quello che si può fare senza generare video al momento.

**Come è stata applicata**

1. **Neue Helvena** (file del committente) è il font di tutto il sito al posto di Fustat (e di Galano Grotesque, chiesto
   prima ma mai arrivato): `fonts/NeueHelvena-Variable.woff2` con il `.woff` di riserva (il `.ttf` non serve sul web).
   È variabile su due assi, peso 200–900 e larghezza 75–125: un solo file per tutto. Anche i testi su canvas (i nomi
   delle categorie dietro il vetro) lo usano. Tolti i file di Fustat; Gatega resta solo nella versione senza WebGL.
2. **Titoli più grandi del 12%**: in tutte le regole dei titoli (minimo, valore fluido e massimo di ogni `clamp`, desktop
   e telefono). Restano uguali etichette, testi correnti e le scritte giganti a nastro. Controllato fermata per
   fermata su desktop e telefono: niente righe che escono o che si sovrappongono.
3. **Lo Showreel (`reel.js`), subito dopo Guglielmo e prima del manifesto**: "dopo" perché la presentazione di voi due
   resta l'apertura, e il lampo con cui finisce apre direttamente la nuova sezione. Nessun video generato: un volo in
   3D (Three.js, canvas suo) fra gli undici lavori veri, con le copertine e i dati del Portfolio (nome, tipo, link):
   - i lavori sono fogli sospesi lungo un corridoio in profondità, alternati a sinistra e a destra; **ogni scroll porta
     al lavoro successivo** (una fermata per lavoro, anche con un gesto veloce);
   - il lavoro a fuoco ha i colori pieni e fa girare **la registrazione dello scroll del sito vero**; gli altri restano
     spenti e quasi in bianco e nero nella nebbia;
   - in volo i fogli si piegano nel verso della corsa, i colori si separano in blu e rosso, la polvere si allunga in
     scie; il lavoro superato scivola di lato e dietro la camera; il mouse inclina appena la camera;
   - dall'altra parte il nome del lavoro cambia lettera per lettera e **in volo si allarga** (asse della larghezza di
     Neue Helvena, da 100 a 125), poi torna stretto quando si ferma; sotto il tipo e "Apri il sito" / "Apri il
     progetto"; in alto "Showreel 01 — 11";
   - sul telefono i lavori sono al centro e il testo sotto; senza WebGL o con movimento ridotto resta un elenco di
     card con le stesse immagini;
   - nel menu a destra c'è la voce "Showreel" (02), le altre scalano di uno.
   Altre strade possibili sempre senza video, se si vuole provare: la sequenza di immagini a tutto schermo che si
   sostituiscono con un'onda liquida (una per scroll), un anello di immagini che ruota attorno alla camera, o le
   immagini che si compongono in particelle come i volti.

### Revisione del committente (9 dicembre 2026): logo definitivo "Two Buttons", Galano Grotesque per i testi — branch `2buttons-minimal`

> [allegato: Two_Buttons_logo_definitivo.pdf] per i testi del sito Galano Grotesque

**Come è stata applicata**

- **Logo definitivo.** Dal PDF (Illustrator, lettere già in curve) è stato estratto il logo su due righe "Two / Buttons"
  con le due "o" sovrapposte blu (#2438d9) e rossa (#ff304f), come vettoriale puro. Nella pagina è un solo `<symbol
  id="tb-logo">` riusato con `<use>`: le lettere prendono il colore del testo, le due "o" restano blu e rossa. Sostituisce
  la scritta "2Buttons" in Gatega nell'intestazione (30 px di altezza), nel caricamento e nel grande logo del footer, che
  ora sale intero da sotto il suo bordo. La favicon sono le due "o" del logo. Il file è anche in
  `media/logo-two-buttons.svg`.
- **Nome.** Il nome scritto nei testi (titolo della pagina, descrizioni, frase finale della presentazione, etichette di
  accessibilità) diventa "Two Buttons", come nel logo, in italiano e in inglese.
- **Galano Grotesque: non ancora applicato.** È un carattere commerciale: nel progetto non c'è e la rete dell'ambiente non
  permette di scaricarlo (né sarebbe corretto prenderlo da fonti non autorizzate). Appena il committente carica i file
  della licenza (woff2/woff/otf/ttf dei pesi Light, Regular, Medium, Bold) si mettono in `fonts/` e si sostituisce
  Fustat in `--font`: è una sola variabile. Fino ad allora i testi restano in Fustat.

### Revisione del committente (13 dicembre 2026, sera): video per tutti i siti del Portfolio, Studio Croma Animation — branch `2buttons-minimal`

> Quello devi fare: devi mettere i video come hai messo sull'altro sito web, di tutti i siti che noi abbiamo fatto. Quindi, ecohomespecialist e così via. ora mancano
>
> Poi si chiama Studio Croma Animation.

**Come è stata applicata**

- **Video dei cinque siti online.** Le registrazioni dello scroll di Ecohome Specialist, Speaqi Guides, Futura Dischi,
  Studio Croma Animation e Ileven c'erano già nell'altra versione del sito (branch `vm/cool-turing-dsnuig`,
  `sites/2buttons/media/work/`): sono state riprese da lì insieme alle loro copertine, che coincidono con il primo
  fotogramma (960×600, H.264, 13,2 s in loop, senza audio, 0,7–1,2 MB l'uno). Verificate fotogramma per fotogramma:
  sono i siti veri, dalla hero al footer. In `index.html` ogni immagine ha il suo `data-video`, quindi ora tutti gli
  undici lavori (cinque del Portfolio e sei Experiment) hanno il video che gira nella card e nella scheda aperta.
- **Nome.** "Studio Crom Animation" diventa **Studio Croma Animation** (nome, testo alternativo ed etichetta della card);
  il link resta `studiocromanimation.com`.
- Verificato nel browser: gli undici mp4 si caricano quando la card si avvicina allo schermo e girano, nessun errore.

### Revisione del committente (13 dicembre 2026): busti senza bordo, appoggiati sul fondo — branch `2buttons-minimal`

> Devi togliere il bordo. I due busti devono partire dal basso, quindi si devono agganciare al basso, oppure gli metti una riga dove si appoggiano. Questo logo grande "2 buttons" non va bene; toglilo per un momento.

**Come è stata applicata**

- **Niente bordo.** Il campionamento dei busti (hero, schede e loader) non traccia più il contorno della sagoma e non
  ingrandisce i punti sul bordo: la figura finisce dove finisce la foto. La giacca nera resta leggibile grazie a una
  densità minima di punti (`floor`).
- **Agganciati al basso.** Fra le due strade proposte si è scelta la prima, senza riga: nella hero il taglio dei due busti
  coincide con il bordo inferiore dello schermo (desktop e telefono), e i busti sono un po' più grandi. Un velo scuro sale
  dal fondo per tenere leggibili nomi e pulsanti. Anche Massimo e Guglielmo nelle loro schede su desktop poggiano sul fondo.
- **Nomi.** Su desktop stanno sul petto, sopra il velo scuro; sul telefono, dove i busti lasciano libera la metà alta,
  nome, ruolo e "Chi è…" stanno sopra le teste.
- **Logo 2BUTTONS a matrice di punti** dietro i busti: tolto. Il codice resta, basta riattivare la chiamata
  `buildWordmark(scene)` in `main.js` per farlo tornare.

### Revisione del committente (12 dicembre 2026, sera): via il blocco della maschera — branch `2buttons-minimal`

> Inoltre, questo blocco qua lo possiamo togliere.

(Con uno screenshot della tappa dopo la hero: il riquadro "2Buttons · Due persone, un'agenzia" con i due volti dentro
e attorno le schede Massimo / Guglielmo, Wild Hop, Gravity, "Tieni premuto un volto per entrare nei ricordi" e
"Product · Brand · Cultural · Digital".)

Come è stata applicata:

1. Tolta la tappa della maschera (markup in `index.html`, tweens in `main.js`): dalla hero, al primo scroll, Massimo
   cresce a sinistra con la sua scheda mentre Guglielmo esce a destra; poi Guglielmo con la sua scheda; poi le
   particelle volano verso lo schermo e si entra nel manifesto. Le fermate dello scroll nella hero ora sono due
   (Massimo, Guglielmo) e la parte pinnata è più corta di conseguenza; il tasto della memoria resta nelle schede.
2. Corretto un difetto visto nella verifica: col mouse fermo, il cerchio "Tieni premuto" poteva restare acceso dopo
   che il busto sotto il puntatore se n'era andato. Ora ogni 150 ms si controlla che sotto il puntatore ci sia ancora
   un volto.
3. Verificato su desktop e telefono: hero → Massimo → Guglielmo → manifesto, senza errori.

### Revisione del committente (12 dicembre 2026): i busti delle due foto nel caricamento e nella hero — branch `2buttons-minimal`

> Utilizza le due foto per l'inizio, per il loading. Tagliale, ma in realtà nemmeno tanto. La foto numero due la devi riflettere dall'altro lato. Queste vanno a creare dopo il loading e poi entrano nella home page. Sono queste, non solo il volto.

(Con due foto scontornate a mezzo busto con le braccia conserte: Massimo in giacca nera e maglia bianca, Guglielmo in
gilet e camicia bianca.)

Come è stata applicata:

1. **Nuove immagini** (`media/face-a.png`, `face-b.png` e le versioni `.webp` per il caso senza WebGL): i due busti
   interi, in scala di grigi con lo sfondo trasparente. Taglio leggero: solo un poco in basso, sotto le braccia, e il
   margine vuoto ai lati. **La foto di Guglielmo è specchiata**, così i due stanno schiena contro schiena. Lo script
   che le prepara converte, specchia e taglia; le foto originali non sono nella repo.
2. **Caricamento**: le due metà ai bordi dello schermo (`media/loader-a.png`, `loader-b.png`) sono le metà dei busti,
   tagliate sulla linea del naso e alte quanto lo schermo: Massimo dal bordo sinistro, Guglielmo dal destro (in diagonale
   sul telefono). Ora hanno il canale alfa, quindi la giacca nera non sparisce più nel nero e la sagoma ha un contorno.
3. **Dopo il caricamento** le metà si ricompongono nei busti interi ai lati della presentazione, e poi **entrano nella
   hero**: i due busti affiancati al centro, la scritta 2BUTTONS a punti dietro, i nomi con il tasto "Chi è" sotto i
   busti (prima stavano sotto i volti e sarebbero finiti sulle braccia). Il punteggiato pesa di più sul volto, che
   ora occupa il terzo alto dell'immagine.
4. Le tappe successive usano gli stessi busti: la maschera con i due affiancati, Massimo grande a sinistra con la sua
   scheda, Guglielmo a destra. Verificato su desktop e telefono (caricamento, presentazione, hero, tappe), senza
   errori.

### Revisione del committente (11 dicembre 2026, sera): il logo resta in Gatega, titoli stretti — branch `2buttons-minimal`

> Molto meglio, ma togli i bottoni: il titolo rimane con il vecchio font, perché è un logo. Poi tutti i titoli devono avere letter spacing molto più stretto

Come è stata applicata:

1. **Il nome 2Buttons è il logo e torna in Gatega** (file del committente): nel loader, nel menu in alto, nella
   scritta a punti 2BUTTONS dietro i volti, nella scheda della maschera, nel grande 2Buttons in fondo alla pagina e
   nella versione senza WebGL. Il resto del sito resta in Fustat. "Togli i bottoni" è stato letto come "tranne
   2Buttons" (il nome del logo): nessun bottone dell'interfaccia è stato tolto.
2. **Titoli con spaziatura molto più stretta**: tutti i titoli in Fustat hanno `letter-spacing: -0.05em`
   (variabile `--track-title` in `style.css`): nomi e schede dei volti, manifesto (promessa, frase rossa, le quattro
   parole, "Scopri cosa possiamo fare"), categorie (anche il nome disegnato dentro il vetro, che segue la stessa
   spaziatura), Portfolio, titoli dei lavori, Attraversa / Un altro mondo, Due pulsanti, Strategy / Execution e la
   frase di sintesi, percorso, Belle esperienze, collaborazioni, chiusura. I testi correnti e le etichette restano
   con la spaziatura normale.

### Revisione del committente (11 dicembre 2026): Fustat come font di base — branch `2buttons-minimal`

> Allora, metti fustat come font di base per i testi e titoli

Come è stata applicata:

1. **Fustat** (Google Fonts, licenza SIL OFL, testo della licenza in `fonts/Fustat-OFL.txt`) è il font di tutto il
   sito: testi, titoli, etichette, menu, loader. È ospitato nel sito (`fonts/Fustat-latin.woff2` e
   `fonts/Fustat-latin-ext.woff2`, presi da Fontsource), variabile da 200 a 800, quindi un file solo per tutti i pesi:
   restano Light per il nome e i titoli, Regular per i testi, Bold per gli accenti.
2. Anche i testi disegnati su canvas usano Fustat Bold: la scritta 2BUTTONS a matrice di punti nella hero e il nome
   gigante delle categorie rifratto dal vetro (con il suo doppio in HTML che cambia lettera per lettera).
3. Via il trucco dell'apostrofo (in Gatega era un puntino quasi invisibile): in Fustat l'apostrofo si legge.
4. Fustat è più largo di Gatega, quindi due ritocchi di misura: la promessa del manifesto va a capo sempre prima
   della parte a contorno ("Crea qualcosa / di cui parleranno.", "Create something they'll / talk about."), e il
   nome delle categorie su desktop occupa l'86% della larghezza invece del 94%, così non tocca più la barra a destra.
5. I file Gatega restano in `fonts/` ma non sono più usati né precaricati.

### Revisione del committente (10 dicembre 2026, notte): fondo blu animato, "Scopri cosa possiamo fare", categorie lettera per lettera — branch `2buttons-minimal`

> ma fa cagare, Crea uno sfondo animato ma leggero: un blu con particelle in movimento, con cui si possa anche interagire, senza esagerare.
>
> Inoltre, nell'ultima slide la scritta "Scopri cosa possiamo fare" non va bene.
>
> No, la seconda nemmeno va bene. "Scopri cosa possiamo fare" deve portare alle categorie, quindi subito dopo. E le categorie si devono animare. Sono tutte animazioni GSAP che devono essere fatte molto fighe.
>
> Inoltre, quando passi da una categoria all'altra, quasi non si nota il passaggio, quindi non va bene. Devi fare un cambio di lettera per lettera e anche l'elemento in 3D che sta sopra si deve poter muovere. Crea qualcosa di straordinario.

(Con due screenshot: l'area blu granulosa di "Crea qualcosa di cui parleranno" e l'ultima area blu/rossa con il tasto a
pillola "Scopri cosa possiamo fare".)

Come è stata applicata:

1. **Fondo animato leggero** (`fieldDots` in `main.js`, usato dal manifesto e da Strategy/Execution). Via la grana
   fitta: ora è un gradiente morbido del colore dell'area (blu, rosso, blu notte per le parole) con un paio di
   centinaia di particelle luminose che vagano su una corrente lenta. Il puntatore le scosta con un piccolo vortice,
   le collega con fili sottili e porta un alone di luce; anche il centro del gradiente lo segue appena. Al cambio
   d'area il colore nuovo sale come una tenda e le particelle prendono una spinta. Sul telefono niente interazione col
   dito (scorre la pagina). Le due sfere-bottone sono disegnate sopra il fondo (sulla barra del manifesto e nella scena
   Strategy/Execution), fatte di punti che girano con un alone.
2. **Ultima slide.** Tolti il fondo diviso blu/rosso e il tasto a pillola: "Scopri cosa possiamo fare" è una scritta
   grande, su fondo blu, le cui lettere salgono girando una dopo l'altra, con sotto un cerchio con la freccia; al
   passaggio del mouse le lettere fanno un'onda e la freccia rimbalza. **Porta alle categorie** (`#categorie`), la
   sezione subito dopo (verificato: il clic arriva alla prima categoria).
3. **Categorie lettera per lettera** (`main.js`, `glass.js`). Il nome gigante ora è HTML, alla stessa misura e nella
   stessa posizione del testo che il vetro rifrange (il vetro continua a piegarlo e a scomporlo nei colori). Nel
   cambio ogni lettera del nome vecchio si ribalta via verso l'alto una dopo l'altra; quelle del nuovo arrivano
   ribaltandosi dal basso, passano per simboli a caso e per il blu e il rosso dei bottoni e si fissano bianche
   (risalendo, al contrario). La frase della categoria entra parola per parola, girando e mettendosi a fuoco.
4. **Il vetro si muove.** A ogni cambio fa un giro intero su sé stesso, si stringe e vola di lato per poi tornare al
   centro con una molla, mentre si scioglie nella forma nuova. Si può **trascinare**: col mouse (o col dito, di lato)
   gira in tutte le direzioni con l'inerzia e, lasciato, torna di fronte; tenendolo premuto fermo si gonfia e ribolle
   come prima. Segue anche un poco il puntatore. Il suggerimento in basso a destra ora dice "Trascina il vetro ·
   tienilo premuto per scioglierlo".
5. Corretto un difetto: il cerchio "Tieni premuto" della hero poteva comparire sopra il manifesto se il mouse passava
   dove stavano i volti; ora compare solo finché il manifesto non è sullo schermo, e si spegne anche scorrendo senza
   muovere il mouse.
6. Sul telefono le due sfere-bottone delle categorie stanno ferme in alto a destra accanto all'occhiello (prima
   restavano fuori schermo e lo attraversavano solo durante il cambio).

### Revisione del committente (10 dicembre 2026, sera): Strategy / Execution rifatti — branch `2buttons-minimal`

> questa roba fa cagare

(Con uno screenshot delle due card "Button 01 Strategy" e "Button 02 Execution" con i bottoni lucidi blu e rosso e la
scritta "Premi i due pulsanti, uno alla volta o insieme".)

Come è stata applicata:

1. **Tolte le card e i bottoni lucidi** (e la frase "Premi i due pulsanti…"). Al loro posto una scena pinnata nello
   stile del manifesto, sul campo di particelle (`fieldDots`, ora configurabile), a tre passi, uno per scroll:
   - **Button 01 · Strategy.** La metà sinistra si accende di particelle blu, la sfera blu del sito diventa grande in
     alto a sinistra, la rossa resta piccola e spenta; sotto "Strategy." grande, "Insieme a te." e la frase del brief.
   - **Button 02 · Execution.** Lo stesso a destra, in rosso.
   - **Insieme.** Il campo è blu e rosso, le due sfere si toccano al centro e arriva la frase di sintesi del brief
     ("La strategia decide cosa deve accadere. / L'esecuzione lo rende possibile.", in blu chiaro e rosso chiaro).
   Il blocco vecchio esce prima che entri il nuovo; il contatore in basso va da 01/03 a 03/03.
2. **Telefono:** ogni passo riempie tutto lo schermo (blu, poi rosso, poi metà e metà) e il testo sta in basso.
3. I due paragrafi su direzione creativa e intelligenza artificiale restano subito dopo, come testo semplice.

### Revisione del committente (10 dicembre 2026): Mondi nascosti, parole senza sovrapporsi, barra con i bottoni, aree a particelle — branch `2buttons-minimal`

> Inoltre c'è tutta questa parte che è ormai duplicata, perché ce l'abbiamo anche sopra. Quindi, toglila o nascondila: vediamo se ci serve per altro.
> In quest'area, non mi piace che le scritte si sovrappongano: fermarsi, condividere e così via. Sotto potremmo mettere lo scrolling con i bottoni che abbiamo tolto nell'area precedente.
> Inoltre, non mi piace che lo sfondo sia pieno. Va bene rosso, va bene blu, ma deve mantenere lo stile particellare.

(Con due screenshot: la sezione "04 Mondi · Quattro mondi possibili" con la bottiglia a particelle e la barra con i
due bottoni in basso; l'area di "fermarsi." nel manifesto.)

Come è stata applicata:

1. **Mondi nascosti, non cancellati.** La sezione `#territori` resta nell'HTML con `hidden` (commento "04 MONDI:
   nascosta"): niente scena, fermate, link "Mondi" nella barra in alto e nella barra del menu. Per riaccenderla basta
   togliere `hidden` (e rimettere il link nella nav). Con i Mondi fuori, la numerazione torna in fila senza doppioni:
   02 Manifesto, 03 Cosa possiamo creare, **04 Lavori** (prima era un secondo 03), 05 Metodo, 06 Percorso,
   07 Collaborazioni.
2. **Le parole non si sovrappongono più.** Nel cambio la parola vecchia esce del tutto (0,3 s) e solo dopo sale la
   nuova: verificato a metà animazione, in nessun istante si vedono due parole.
3. **La barra con i due bottoni** dei Mondi è ora in fondo al manifesto, al posto della linea di avanzamento: il
   bottone blu resta all'inizio, il rosso segue la punta e avanza di un tratto a ogni blocco (sette tratti).
4. **Aree a particelle, niente fondo pieno.** Le quattro aree non sono più riempite di colore: sono un campo di
   migliaia di punti (blu, rosso, quasi spenti nell'area delle parole, metà blu e metà rosso nell'area del tasto) con
   sotto solo una velatura leggera del colore. Al cambio d'area ogni punto cambia colore per conto suo con un piccolo
   salto, in un'onda che sale dal basso (scende, risalendo); i punti respirano e si scostano dal puntatore. Dietro si
   vedono la polvere e le sfere del sito. Il campo si disegna solo mentre il manifesto è sullo schermo.

### Revisione del committente (9 dicembre 2026, notte): via Testudo Guscio, perché i siti online non hanno il video — branch `2buttons-minimal`

> Devi togliere Testudo guscio tra gli esperimenti e mi devi dire perché non si vede nessuno dei video dei siti fatti.

Come è stata applicata:

1. **Testudo Guscio tolto** dagli Experiment (card, copertina `media/work/testudo.webp`); gli esperimenti ora sono
   sei e i contatori vanno da 01/06 a 06/06.
2. **Perché i siti fatti non hanno il video.** I sei esperimenti hanno la registrazione dello scroll perché i loro
   sorgenti sono sui branch di questa repo: li si è serviti in locale e registrati (verificato di nuovo: i sei video si
   caricano e girano). I cinque siti del Portfolio (Ecohome Specialist, Speaqi Guides, Futura Dischi, Studio Crom
   Animation, Ileven) sono online ma qui non c'è né il sorgente né l'accesso di rete ai loro domini: la rete
   dell'ambiente cloud li blocca, quindi non si possono aprire per registrarli e restano con la copertina ferma. Si
   risolve in due modi: consentire i domini `www.ecohomespecialist.it`, `ecohomespecialist.it`, `guides.speaqi.com`,
   `futuradischi.it`, `www.studiocromanimation.com`, `studiocromanimation.com`, `ileven.it`, `www.ileven.it` nelle
   impostazioni di rete dell'ambiente, oppure ricevere un mp4 per sito (registrazione dello scroll, orizzontale,
   10–20 s); il codice è già pronto (`data-video` sull'immagine della card).

### Revisione del committente (9 dicembre 2026, sera): un blocco per scroll, quattro aree di colore, barra del menu — branch `2buttons-minimal`

> Allora, diciamo che va bene. Ora quello che dobbiamo aggiustare è dopo Guglielmo da solo: tutti i vari scroll devono essere unici, perché se scrollo troppo veloce l'esperienza utente è molto brutta. Quindi si devono ridurre i testi e creare solo quattro aree che cambiano colore in cui ci sono.
> Creiamo qualcosa di cui parleranno. Poi un altro blocco, che però è troppo lungo quello che hai fatto. E poi ancora di più, creiamo esperienze con le quattro parole che devono scorrere in maniera visibile.
> Non ci può essere uno scroll che, se vado troppo veloce, mi fa vedere più parole contemporaneamente. Ogni scroll, pure se è velocissimo, deve farne vedere solo una.
> Aggiungi anche una specie di barra del menu, in modo da poterci andare anche con un tasto.

Come è stata applicata:

1. **Manifesto in quattro aree di colore** (`index.html`, `main.js`, `style.css`). Dopo Guglielmo il manifesto ha solo
   sette fermate in quattro aree; ogni area entra con un sipario di colore dal basso (dall'alto se si risale):
   - area 1, **blu**: "Crea qualcosa di cui parleranno.";
   - area 2, **rosso**: un blocco solo e corto, "Siti ed esperienze digitali immersive che trasformano le emozioni in
     azioni." (accorciato dal testo del brief, nessuna frase nuova);
   - area 3, **nero**: "Esperienze che danno alle persone un motivo per" e sotto, enormi, le quattro parole
     **fermarsi. / esplorare. / ricordare. / condividere.**, una per scroll: la nuova sale dal basso dentro una
     maschera mentre la vecchia esce in alto (al contrario se si risale), con il contatore 01/04;
   - area 4, **blu e rosso**: il tasto "Scopri cosa possiamo fare", che porta ai lavori.
   Tolti i blocchi lunghi di prima (le righe del manifesto e i mondi). Per gli screen reader la frase con i quattro
   verbi è anche scritta per intero.
2. **Un gesto, un blocco, a qualsiasi velocità** (`main.js`, scroll a blocchi). Mentre la pagina va al blocco successivo
   ogni altro scroll è ignorato (niente coda); arrivati, la rotella o l'inerzia del trackpad che continuano non contano:
   serve un gesto nuovo (una pausa di 300 ms o una spinta molto più forte). Lo stesso per dito, frecce e tasti.
   Verificato con raffiche di rotella di 2,2 secondi: ogni raffica avanza di un solo blocco. La galleria dei lavori
   resta, come deciso prima, una zona a scorrimento libero.
3. **Barra del menu** (`setupDock` in `main.js`). Su desktop una barra verticale a destra: frecce per il blocco
   precedente e successivo e un tasto per sezione (Inizio, Manifesto, Cosa possiamo creare, Lavori, Mondi, Metodo,
   Percorso, Contatti), con il nome al passaggio e la sezione attuale evidenziata. Sul telefono la barra entra
   nell'intestazione al posto dei link: un tasto con numero e nome della sezione apre l'elenco a tendina (in basso
   avrebbe coperto il "Tocca e tieni premuto" e i titoli dei lavori). I salti lunghi (menu, ancore, Inizio/Fine)
   passano dietro un velo nero: lo schermo si copre, si arriva e si scopre, così non si vedono di passaggio i blocchi
   in mezzo. Etichette in italiano e inglese come il resto del sito.

### Revisione del committente (9 dicembre 2026): italiano e inglese — branch `2buttons-minimal`

> fallo in italiano ed aggiungi l'inglese  (dai browser non italiani)

Come è stata applicata:

1. **Due lingue, scelte dal browser.** `i18n.js` guarda la prima lingua del browser: italiano se è `it`, inglese per
   tutti gli altri. Si può forzare con `?lang=it` / `?lang=en` o con i link **IT · EN** in fondo alla pagina (la scelta
   resta salvata nel browser). `<html lang>` segue la lingua.
2. **Testi italiani dal brief.** Le frasi italiane sono quelle di `BRIEF-HOMEPAGE.md` (hero, manifesto, mondi, metodo,
   percorso, collaborazioni, chiusura); come nel brief restano in inglese label e payoff: Immersive Digital Experience
   Studio, Product/Brand/Cultural experiences, Digital activations, Button 01 Strategy / Button 02 Execution,
   Attract… Act, For brands / For agencies, Every experience starts somewhere, Built to be talked about, Portfolio ed
   Experiment. Il resto (barra, presentazione, schede, "Tieni premuto", portfolio, ricordi, mixer, etichette per gli
   screen reader) è tradotto. Nomi propri, domini, nomi dei brani e lo slogan del concept Wild Hop restano com'erano.
3. **Come funziona.** L'HTML resta in inglese; con l'italiano `i18n.js` (script classico in fondo al body, quindi
   prima dei moduli che dividono i testi in lettere e parole) sostituisce testi e attributi cercando la frase inglese
   nel suo dizionario; le frasi scritte dai moduli (presentazione, interruttore blu/rosso, mixer, ricordi, suono)
   passano da `window.I18N.t()`. Il carattere Gatega ha tutte le lettere accentate.

### Revisione del committente (9 dicembre 2026): glitch orizzontali, testo "About", hold senza rotazione — branch `2buttons-minimal`

> la tranitione dalla prima a llla secodnda non deve più avvenire con il particellare colorato ma solo con dei glithc di linee orizzontali, che cancellano dal rpimo e si formano nella secondo aposizione, poi anche i glitch di dopo devono essere solo orizzontali, mai quandratoni
>
> la scheda che si apre cosi da schifo, se premi deve aprirsi solo un testo in sovrimpressione figo, molto grande che spiega chi siamo
>
> 3 l'effetto sulla faccia è troppo, devi diminuirlo
> 4) quando si click and hold non devi ruotare, non va bene fai altro effetto che non deforma la faccai

Come è stata applicata:

1. **Transizione a linee orizzontali.** Dalla posizione dell'intro (volti ai lati delle frasi) alla hero i volti non
   volano più in un nastro di particelle colorate: ogni volto si cancella a linee orizzontali sottili, che scattano di
   lato e sfarfallano in ordine sparso, e si ricompone linea per linea nella seconda posizione. Tutto in bianco.
2. **Glitch a riposo solo orizzontali.** Tolti i blocchi quadrati: le tre forme del glitch ogni 5-7 s sono fasce
   larghe, linee sottili con scatti lunghi, fasce alterne a destra e a sinistra; spostamenti più contenuti e quasi
   senza colore.
3. **"About Massimo / Guglielmo": testo in sovrimpressione.** Al posto della scheda, un velo scuro su tutto lo schermo
   e il testo grande (stesse frasi della scheda, ancora provvisorie): la frase guida in corpo enorme, la descrizione
   sotto, il nome nel colore della persona. Le parole salgono una dopo l'altra da sotto una riga invisibile; si chiude
   con "Close", Esc o un tocco ovunque, e le parole escono verso l'alto.
4. **Effetto del mouse sulla faccia ridotto.** Il morph sotto il puntatore (gorgo, onde, trascinamento, lente) è circa
   un terzo di prima e più piccolo; anche la rotazione del busto verso il mouse è più contenuta.
5. **Click and hold senza rotazione.** Tenendo premuto il volto resta fermo: niente gorgo, niente tremito, il busto
   smette di seguire il mouse e il morph si spegne. La carica è una luce del colore della persona che sale dal mento
   alla fronte, con una linea bianca orizzontale sul fronte. A carica piena il volto si cancella a linee orizzontali che
   scattano di lato (stesso linguaggio della transizione) e si aprono i ricordi.

### Revisione del committente (8 dicembre 2026, notte): particelle e maschera grande — branch `2buttons-minimal`

> Quello che hai fatto va bene fino a un certo punto. Dal caricamento in poi, quando si avvicinano, non so perché hai cambiato e li hai fatti pixellati. Non dovevano essere pixellati, dovevano rimanere particellari come erano. Inoltre, quando scrolli, l'immagine è troppo piccola.Assolutamente no, le due immagini dovevano andare in un rettangolo, più o meno al 70% della pagina. E le due immagini dovevano andare a filo.

Come è stata applicata:

1. **Volti di nuovo a particelle.** Tolti i voxel quadrati: dalla hero in poi i volti restano fatti di punti tondi come
   nell'intro. La rotazione verso il mouse resta (ha un suo peso, `TURN`, separato dai voxel che restano spenti).
2. **Maschera al 70% della pagina.** Allo scroll la pagina si stringe in un rettangolo di circa il 70% della larghezza
   e dell'altezza (su telefono l'88% della larghezza). I due volti stanno **affiancati a filo**, uno contro l'altro, e
   riempiono il rettangolo: la testa parte poco sotto il bordo in alto e il busto è **tagliato dal bordo** del
   rettangolo (ritaglio vero nello shader, con gli angoli arrotondati della maschera). Uscendo dalla tappa il ritaglio si
   allarga piano, così Massimo arriva a sinistra senza tagli.
3. Le schede attorno (nomi, Wild Hop, Gravity, "Click and hold", categorie) stanno a cavallo dei bordi del rettangolo.

### Revisione del committente (8 dicembre 2026, sera): versione minimal — branch `2buttons-minimal`

> https://point-bust-template-v1.21st.app/
>
> Analizza questo sito e prendi alcune delle cose che ci sono all'interno come nostro riferimento.
> Qui addirittura il 3D è stato fatto e segue il mouse. Dovremmo fare una cosa simile: copiare questa prima parte.
>
> Dopodiché, quando si scrolla, prima va a sinistra con delle informazioni a destra. Questo sempre lasciando il tasto della memoria.
>
> Prima di tutto, le foto da sinistra vanno a crearsi praticamente al centro, con button al dietro, non welcome davanti né brutto. Una volta che scrollo, copiano lo stesso sistema: diventa prima una maschera piccola.
>
> Dopo continuo con il sito.
>
> Secondo me dobbiamo essere molto minimal, quindi provo a mantenere il colore nero di sfondo; rosso o blu sono solo gli inserti. Cerco di capire come fare. Per questa cosa crea un nuovo branch, perché voglio vedere anche questo: magari creiamo un progetto nuovo di Netlify per vedere com'è venuto. Oppure me lo fai in locale, senza che lo metti online.
>
> Inoltre devi cambiare tutti i suoni, perché quei suoni sono veramente orribili.

Come è stata applicata (solo sul branch `2buttons-minimal`, pubblicato su un progetto Netlify separato; il sito
`duebuttons` resta com'era):

1. **Sfondo nero ovunque.** Il gradiente colorato dello sfondo WebGL è ridotto a un alone appena percepibile, così
   anche la presentazione e il manifesto stanno sul nero; l'alone del manifesto e la polvere sono più deboli. Blu e
   rosso restano solo negli inserti: i bottoni, i pallini, le sfere, la luce vicino al puntatore.
2. **Hero come il riferimento.** Alla fine dell'intro i volti di Massimo e Guglielmo si compongono al centro e i
   punti si posano su una **griglia 3D di voxel quadrati** (ombre appena tinte: blu Massimo, rosso Guglielmo). Ogni
   busto **ruota verso il mouse** (sul telefono segue il dito, altrimenti ondeggia piano). Dietro i volti c'è la
   scritta **2BUTTONS a matrice di punti** (Gatega Bold campionata su griglia, pannello a LED; vicino al puntatore i
   punti si accendono del colore scelto). **"Welcome to 2Buttons / Design strategy agency" non c'è più**. Sul
   telefono i volti sono affiancati e la scritta sta sopra le teste.
3. **Allo scroll, a tappe** (con le fermate dello scroll a blocchi):
   - la pagina **si stringe in una maschera piccola** al centro, con i due volti dentro, e attorno galleggiano schede
     con contenuti veri: i due nomi, due lavori del portfolio (Wild Hop, Gravity), "Click/Touch and hold a face to
     enter the memories", le quattro categorie;
   - **Massimo grande a sinistra, la sua scheda a destra** (testi della scheda "About": provvisori come lì);
   - **Guglielmo grande a destra, la scheda a sinistra**;
   - poi il resto del sito come prima (le facce si disintegrano, nascono i due bottoni, manifesto).
   **Il tasto della memoria resta**: nella hero (volti e nomi) e nelle due tappe (volto e bottone "Click and hold
   to enter his memories" nella scheda). Verificato: tenendo premuto il bottone nella scheda i ricordi si aprono e
   si richiudono.
4. **Nav** con i link in una pillola che galleggia (come nel riferimento).
5. **Tutti i suoni rifatti** (`sound.js`, stessa interfaccia): due soli ingredienti morbidi, una voce tipo campana
   di vetro lontana (sinusoide con un armonico leggero, attacco tondo, nella scala pentatonica di Re: blu dal Re,
   rosso dal La) e un respiro d'aria filtrato sotto i 2–3 kHz, su un riverbero scuro. Spariti onde quadre e a dente
   di sega, colpi gravi, fruscii e tic acuti; i caratteri del mixer (Soft, Hard, Rock) restano ma sono varianti
   morbide (ariosa, asciutta, calda da nastro). Le basi musicali del mixer (`music.js`) non sono cambiate.
6. Senza WebGL la scritta è un testo grande e tenue dietro le foto; con movimento ridotto niente scena pinnata.

### Revisione del committente (8 dicembre 2026): i progetti veri nella galleria

> continuo a non vedere i progetti, vedo solo Wild Hop

Come è stata applicata:

1. I sorgenti di cinque concept sono sui branch di questa repo; estratti e serviti in locale, ne è stato **registrato
   lo scroll vero** come per Wild Hop: **Gravity** (`gravity3d`, Zero-G Showroom), **Immersive Concepts**
   (`immersive10`), **Anyma**, **Emanuele Esposito** e **Stadio Maradona** (`stadio-maradona`; scena molto pesante
   per il browser di prova: il video copre l'ingresso nello stadio e la sezione 1959, circa 7 s in loop).
2. Per questi sei lavori la **copertina generata è stata sostituita** con un fotogramma vero del sito (la hero,
   `media/work/<nome>.webp`) e il video gira nella card (`data-video`). Verificato nel browser: tutti e sei i video
   si caricano e girano, nessun errore.
3. **Restano con la copertina generata** i sei lavori di cui qui non c'è né il sorgente né l'accesso di rete:
   Testudo Guscio (è su Netlify, ma il sorgente non è nella repo) e i cinque siti online del Portfolio (Ecohome
   Specialist, Speaqi Guides, Futura Dischi, Studio Crom Animation, Ileven: la cartella `ileven` sui branch è un
   rifacimento, non il sito online). Si registrano appena i loro domini sono consentiti nelle impostazioni
   dell'ambiente, oppure con un mp4 per sito fornito dal committente.

### Revisione del committente (7 dicembre 2026, sera): categorie come vetro liquido

> Le card delle categorie vanno cambiate, deve esserci qualcoda di compattmente fuori di testa, non card stupide

Come è stata applicata:

1. **Via le card** (sezione `.cx`, "03 What we make", nuovo modulo `glass.js`). La scena è pinnata a tutto schermo, una
   categoria per blocco di scroll come prima. Al centro c'è un **oggetto di vetro liquido in 3D** (un unico shader in
   raymarching); dietro, il **nome della categoria in caratteri giganti**, che attraverso il vetro si vede piegato e
   scomposto nei tre colori, mentre i bordi del vetro riflettono il blu e il rosso dei due bottoni.
2. **Una forma per categoria**: Product è una bottiglia, Brand un anello che ondeggia con una gemma che gira dentro,
   Cultural un arco da museo su un gradino, Digital un cubo di 27 pixel che pulsano. Passando da una categoria
   all'altra **la forma si scioglie nella successiva** con uno schizzo liquido e il nome **si dissolve a rumore** nel
   nuovo; il testo cola e ondeggia con lo schizzo e con lo scroll veloce.
3. **Interazione**: il vetro ruota verso il puntatore; **tenendo premuto** (mouse o dito fermo: "Press and hold the
   glass" / "Touch and hold the glass") si gonfia, ribolle e gira più veloce, con il suono di pressione del sito.
4. In HTML restano numero (rimescolato, 046) e frase della categoria (si accende parola per parola, 006); il nome resta
   nella pagina per lo screen reader. **Su telefono** i nomi corrono in verticale sotto la barra in alto e il vetro è
   più piccolo. **Senza WebGL o con movimento ridotto** le categorie sono un elenco di nomi grandi con la loro frase.

### Revisione del committente (7 dicembre 2026): video dei siti nel portfolio

> Dovresti inserire dei video per il portfolio, per tutti i siti. Non li hai messi.

Come è stata applicata:

1. **Video nella galleria** (`work.js`): ogni lavoro può avere un video, indicato con `data-video` sull'immagine della
   card (`<img src="media/work/<nome>.webp" data-video="media/work/<nome>.mp4" …>`). Il video diventa la texture del
   piano WebGL, quindi tiene tutti gli effetti: sipario ad arco, morph al passaggio del mouse, piega con lo scroll
   veloce, apertura a tutto schermo nella scheda. Si scarica solo quando la card si avvicina allo schermo e gira solo
   finché è in vista o aperta; fino al primo fotogramma si vede la copertina. Con movimento ridotto resta la copertina.
2. **Il video è la registrazione dello scroll del sito vero**, dalla hero al footer (1280×800 ridotto a 960×600, H.264,
   circa 13 s in loop, senza audio, circa 1,5 MB). Nessun video generato: nel portfolio deve vedersi il lavoro reale.
3. **Wild Hop ha il suo video** (`media/work/wildhop.mp4`). Gli altri undici siti (Ecohome Specialist, Speaqi Guides,
   Futura Dischi, Studio Crom Animation, Ileven, Gravity, Stadio Maradona, Anyma, Emanuele Esposito, Testudo Guscio,
   Immersive Concepts) **non si possono registrare da questo ambiente**: la rete li blocca e il servizio ha rifiutato
   di nuovo la richiesta di sbloccarli. Appena i domini sono consentiti nelle impostazioni dell'ambiente si registrano
   con lo stesso procedimento; in alternativa basta mettere un mp4 per sito in `media/work/` (stesso nome della
   copertina) e aggiungere `data-video` alla sua immagine in `index.html`.

### Revisione del committente (6 dicembre 2026, notte): categorie singole a mazzo, Portfolio ed Experiment, morph della galleria, tunnel di particelle verso un altro mondo nero (categorie a mazzo di card superate dalla revisione del 7 dicembre, sera)

> questa fa ancora cagare, devi farla molt motlo meglio

(Con uno screenshot del blocco delle categorie: tema rosso, "Product" con "Museum" di contorno sotto e il disegno dietro.)

> Qui invece devi utilizzare un morph che, quando passi col mouse, muove tutta la foto. Il bordo non si deve deformare. Poi, se scrolli veloce, si devo piegarare
> Allora, ora più o meno siamo a buon punto. Prendi la cartella Docs GISAP e metti un po' di roba figa che può fare la differenza qui, sia qui che più sotto.
> Appena finisci il portfolio, devi cambiare: come se entrassi in un altro mondo. Quindi cambia, fallo diventare Nero di sfondo, fai qualsiasi cosa per non far sembrare che è sempre solo uno scroll. Quindi entri, inventa qualcosa che, come se fosse un 3D, entri in un altro mondo: una specie di tunnel in 3D fatto, non lo so, con le particelle, vedi tu

(Con uno screenshot della card FOLD della galleria.)

> Allora, le categorie devono essere singole e devono essere così: falle fighe, metti font grandi, e dove metti poi il testo è quello che devono fare. Trova uno degli effetti GSAP che fa la differenza all'interno di questo contesto.
>
> Dopodiché fai il portfolio. Quindi fai due aree:
> 1. Portfolio
> 2. Experiment
>
> Dividiamo quelli che già sono online e quelli che sono esperimenti, concept e così via.

(Con uno screenshot di riferimento: quattro card scure "Product experiences", "Brand experiences", "Cultural experiences",
"Digital activations", ognuna con un disegno al tratto e una frase in italiano.)

> Portflio
> https://www.ecohomespecialist.it/
> https://guides.speaqi.com/
> https://futuradischi.it/
> https://www.studiocromanimation.com/
> https://ileven.it
>
> concept
> https://gravity-zero-g-showroom.netlify.app/
> https://wildhop-3d-concept.netlify.app/
> https://stadio-maradona-3d-concept.netlify.app/
> https://anyma-3d-concept.netlify.app/
> https://emanueleesposito-concept.netlify.app/

> https://testudo-guscio.netlify.app/
> aggiungi anche questo
>
>
> https://immersive-10-concepts.netlify.app/
> metti anche questo come immersive concept

Come è stata applicata:

1. **Categorie singole** (sezione `.cx`, "03 What we make"): via il tamburo e l'anello di schermate. Ora sono quattro
   **card scure singole**, come nel riferimento: Product experiences, Brand experiences, Cultural experiences, Digital
   activations, ognuna con titolo enorme, il disegno al tratto e sotto la frase di cosa fanno (le frasi del riferimento,
   tradotte in inglese come il resto del sito). Pinnata, una card per blocco di scroll. Effetto del catalogo:
   **018 stacked_cards_parallax** rifatto a scatti: la card nuova sale dal fondo, a metà corsa ruota appena (verso a caso)
   e si posa dritta sopra le altre, che arretrano in pila (salgono di poco, vanno indietro in profondità, si scuriscono).
   Sulla card che arriva il titolo **cade lettera per lettera in ordine casuale** (027), il disegno si **traccia linea per
   linea** e la frase **si accende parola per parola** (006). Col mouse la card davanti s'inclina verso il puntatore con
   un riflesso che lo segue (039); su touch resta dritta. Con movimento ridotto le quattro card sono una griglia ferma.
2. **Portfolio ed Experiment**: la galleria ha due aree. **Portfolio** (siti online): Ecohome Specialist, Speaqi Guides,
   Futura Dischi, Studio Crom Animation, Ileven. **Experiment** (concept ed esperimenti): Gravity (Zero-G showroom), Wild
   Hop, Stadio Maradona, Anyma, Emanuele Esposito, Testudo Guscio e Immersive Concepts ("immersive concept"). I lavori precedenti (FOLD, CHROMA, KINETIC, MODULAR e i sei food)
   sono stati tolti perché non erano nei due elenchi. Ogni area si apre con il titolo gigante che cade lettera per lettera
   (027) e dietro un **marquee su due righe che scorrono in versi opposti** con lo scroll (024). In fondo "Start a
   project" porta ai contatti.
   **Immagini**: da questo ambiente era raggiungibile solo wildhop-3d-concept.netlify.app (gli altri undici siti sono
   bloccati dalla rete, e la richiesta di sbloccarli è stata rifiutata dal servizio); Wild Hop ha la sua schermata vera,
   gli altri undici una **copertina generata** (nome, dominio, "Live site" o "Concept" su un campo di linee blu e rosse)
   in `media/work/<nome>.webp`: basta sostituire il file con la schermata vera, stesso nome, 1200×750. Testi: solo nome,
   dominio e tipo (nessuna descrizione inventata); per Wild Hop il sottotitolo del sito ("Four beers. No filler.",
   birrificio di fantasia).
3. **Morph della galleria** (`work.js`): tolta la goccia. Al passaggio del mouse **si muove tutta la foto dentro il
   riquadro**, il bordo resta dritto (la geometria non cambia, si sposta solo l'immagine): segue il puntatore, il
   movimento la trascina come un liquido (di più vicino al puntatore) e un campo di rumore lento la fa respirare; è
   ingrandita quanto basta perché non si veda mai il fondo. Su touch la card al centro fa lo stesso da sola, piano,
   mentre si scorre. **Con lo scroll veloce il piano si piega** come un foglio: la curva cresce più che in proporzione
   alla velocità (lenti appena inclinati, veloci curvi), da fermo torna dritto.
4. **Un altro mondo dopo il portfolio** (nuova sezione `.tn` e `tunnel.js`): finita la galleria si apre un **portale
   rotondo** nero che cresce fino a riempire lo schermo; dentro, un **tunnel 3D di particelle** (Three.js, 46.000 punti,
   16.000 su telefono): anelli di punti che si avvitano nel blu e nel rosso dei due bottoni, bianchi da vicino, polvere
   in mezzo. Lo scroll fa volare la camera in avanti (più si corre più i punti si allungano e si schiariscono, la camera
   segue il mouse). Due frasi: "Step through." si rimescola (046) e si dissolve verso lo schermo, "Another world." piove
   lettera per lettera (049); in fondo le pareti esplodono verso fuori, un lampo bianco e si esce sul nero. **Da lì in
   giù lo sfondo della pagina è nero** (lo sfondo WebGL si spegne mentre si entra nel tunnel e resta spento; risalendo
   torna il colore). Due fermate a scatti: imbocco e "Another world.", poi la sezione dopo.
5. **Più sotto**: le due card delle collaborazioni si aprono **a ventaglio** entrando in vista (043, a scrub) e col
   mouse s'inclinano in 3D con un riflesso (039).

6. **Correzione su telefono**: le card delle collaborazioni, aperte a ventaglio, sporgevano a destra e allargavano la
   pagina (477 px invece di 390): il telefono rimpiccioliva tutto e le fermate dello scroll finivano fuori posto (alla fine
   del manifesto si vedeva una card tagliata al posto di "See what we can do"). Ora la sezione taglia ciò che sporge e
   tutte le fermate su mobile sono state ricontrollate una per una.

Nota: la sezione "04 Worlds" ha già le stesse quattro categorie (con le forme di particelle): ora che le categorie sono
un blocco a sé, le due sezioni si ripetono. Da decidere con il committente se tenerle entrambe.

### Revisione del committente (6 dicembre 2026, sera): traslazione a nastro di luce, volti nitidi e glitch, "Click and hold" più discreto, testi del manifesto, blocco delle categorie, galleria come Locomotive / Immersive Garden (categorie, goccia della galleria e lavori superati dalla revisione sopra)

> 1= fa ancora cagare la transizione colorata... falla mondiale 2) Quando si ferma, le foto perdono definizione: devono essere ben definite. Dopodiché, ogni cinque o sette secondi, deve passare un effetto glitch casuale che le scompone. 3Il tasto deve uscire più piccolo e deve fare un effetto di deformazione, magari con una specie di morph sulle facce. Quando esce al click and hold, deve essere molto meno visibile, quasi trasparente; con il nero lo farei quasi trasparente ed è tutto più piccolo. 4) Quando scrolli dalla Hero in giù, a quel punto devono partire tutta una serie di effetti GSAP fatti bene per i testi. Sempre a blocchi, ma non ci deve essere mai uno spazio vuoto: nel senso che ci può essere, ma se rilascio uno spazio vuoto si deve poi andare a posizionare nel blocco precedente. non devono mai rimanere le scritte a metà 5) Devi creare un blocco solo delle categorie. L'ho fatto in maniera mondiale, con degli effetti che non si sono mai visti. Poi si va sulla galleria del portfolio, ma questi effetti non vanno bene, quindi le immagini devono scorrere con uno degli effetti presi da Locomotive o da https://immersive-g.com/ Vedi quali di queste sono state fatte, perché non avevo lanciato il comando.

(Con due screenshot: la hero con i volti sfocati e il cerchio "Click and hold" grande; il manifesto "Create something
they'll talk about." con una banda scura in alto.)

Come è stata applicata (nessuno dei cinque punti era stato fatto: il comando precedente non era partito):

1. **Traslazione dei volti** (fine presentazione): niente più fasce arcobaleno. Il volto si versa in un **nastro di
   luce**: parte prima il lato rivolto alla meta (con macchie morbide, non una riga), in volo ogni punto stringe verso
   il centro del volto e il volto **gira su se stesso come una moneta** (un giro intero) mentre fa un piccolo arco verso
   lo schermo; i punti sono luce bianca con il colore del bottone scelto ai bordi e scintille dell'altro colore (rosse
   sul blu, blu sul rosso); arrivando lampeggiano di bianco e tornano come prima. Prima Massimo, poi Guglielmo.
2. **Volti nitidi a riposo**: il tremolio continuo dei punti (che li sfocava) è quasi azzerato, i punti hanno il bordo
   netto e sui desktop alti sono di più (da 72.000 fino a 150.000 per volto, in proporzione all'altezza dello schermo) e
   un poco più piccoli. **Glitch ogni 5–7 secondi** (a caso), solo con la hero ferma: per mezzo secondo uno o tutti e
   due i volti si scompongono a scatti in una di tre forme (fasce che saltano di lato, blocchi che saltano, fasce che si
   staccano verso lo schermo), con i punti spostati nei due colori dei bottoni, e un suono di schegge digitali appena
   udibile. Non parte durante "Click and hold", nei ricordi, nel mixer o fuori dalla hero.
3. **"Click and hold"**: il cerchio è più piccolo (84 px invece di 128), quasi trasparente (nero al 14%, niente sfocatura
   dietro), con un bordo sottile e una scritta più piccola; il disco **cambia forma di continuo** (morph del contorno),
   più veloce mentre si tiene premuto. Sul volto, tenendo premuto, il morph diventa un **gorgo**: attorno al dito i punti
   si avvitano e vengono risucchiati verso il centro, sempre di più mentre l'anello si carica, finché il volto si
   scompone ed entra nei ricordi.
4. **Dopo la hero**:
   - **Effetti GSAP sui testi del manifesto**: la promessa cade lettera per lettera in 3D e "talk about." si
     **rimescola** prima di comporsi (046); il paragrafo emerge parola per parola ruotando e uscendo dal blur; le tre
     frasi salgono **lettera per lettera** dalla loro riga; "a few seconds" scorre come un contatore; i verbi ruotano in
     3D più morbidi; l'occhiello si rimescola quando cambia. Il paragrafo era celeste su blu (poco leggibile): ora tutti
     i testi del manifesto sono bianchi o quasi.
   - **Banda scura**: era il bagliore di fondo del manifesto tagliato netto al bordo superiore della sezione, visibile
     mentre la sezione sale dalla hero. Ora il bagliore sfuma verso l'alto e non fa più la riga.
   - **Rilascio su uno spazio vuoto**: se lo scroll si ferma tra due blocchi (barra laterale, ancore, inerzia), la pagina
     torna al **blocco precedente** (se si stava risalendo, al blocco da cui si è partiti).
   - **Mai scritte a metà**: ho fotografato tutte le fermate, desktop e telefono, e corretto quelle che tagliavano un
     testo sul bordo: il blocco "Strategy decides…" (il suggerimento dei bottoni restava in cima), la promessa "Whatever
     your goal…" con la fascia di azioni (ora centrate insieme, il blocco sotto resta fuori), le due card dei bottoni su
     telefono (ora una fermata per card), l'inizio del percorso su telefono, la fine della galleria (l'ultima immagine
     tagliata in alto: ora ultimo lavoro e CTA stanno insieme al centro).
5. **Blocco delle categorie** (nuova sezione `.cx`, tra il manifesto e la galleria): pinnato, a scatti come il
   manifesto, una fermata per categoria. I quattro nomi (Product, Museum, Automotive, Food / beverage) stanno su un
   **tamburo 3D** che ruota di uno scatto: il nome che arriva davanti si compone lettera per lettera (le lettere si
   stirano nel verso della corsa e si posano), gli altri restano sopra e sotto solo di contorno; dietro, a tutto
   schermo, **il disegno della categoria si traccia linea per linea** mentre il precedente si cancella, e ruota piano
   seguendo il mouse; contatore e stato ("04 projects", "Demo placeholder") si rimescolano, le due sfere cambiano posto,
   suona il cambio. "See the projects" porta al primo lavoro della categoria. Le categorie non sono più nella testata
   della galleria. Con movimento ridotto è un elenco fermo.
   **Galleria in stile Locomotive / Immersive Garden** (`work.js`): tolta l'apertura dai due angoli colorati e la lente
   liquida. Ora ogni immagine **si scopre dall'alto come un sipario con il bordo ad arco** mentre sale nello schermo
   (dentro parte ingrandita e si posa), con lo scroll **s'inclina, s'inarca e si allunga** nel verso della corsa (e si
   raddrizza da ferma), ha un parallasse interno e sotto il puntatore una **goccia** che increspa l'immagine e la
   avvicina un poco. Apertura a tutto schermo, scheda del progetto e passaggio al successivo restano come prima.
   I due siti di riferimento (immersive-g.com e locomotive.ca) non erano raggiungibili da questo ambiente (bloccati
   dalla rete): gli effetti sono quelli tipici delle loro gallerie, rifatti a memoria, non copiati.

Nota: le righe sottili che si vedono a volte sopra tutta la pagina sono il mood "hard" del mixer (effetto scanline
voluto); con gli altri mood non ci sono.

### Revisione del committente (6 dicembre 2026): lavori a scroll continuo con transizioni WebGL, scheda "About" sotto i nomi (effetti della galleria e categorie superati dalla revisione sopra)

> Puoi iniziare a fare transizioni WebGL fatte veramente benissimo per i singoli progetti. I singoli progetti non si devono aprire più come prima, uno alla volta, ma ci deve essere uno scroll continuo.
>
> Un'altra cosa che si può aggiungere è che sotto ognuno di noi puoi mettere un piccolo tastino. Un piccolo tastino che permette di aprire la scheda dove ci sono le tre, quattro righe, le due righe di cui parlavi, sia per Massimo che per Guglielmo. Dopodiché inizia a fare questo, poi vediamo.

Come è stata applicata:

- **Lavori a scroll continuo** (sezione 03, `.pf`): tolta la scena pinnata che apriva un lavoro alla volta. Ora è una
  galleria che si scorre libera: dieci riquadri grandi alternati a sinistra e a destra (uno sotto l'altro su mobile),
  accanto a ciascuno numero, nome (lettere che salgono), settore, una riga sul concept (presa dai titoli dei concept in
  `sites.json`), indirizzo ed etichetta "Concept 3D" o "Brand di fantasia". Le due sfere seguono il lavoro più vicino
  al centro e la categoria del wireframe si accende da sola. Nello scroll a blocchi la galleria è una **zona libera**:
  si entra a blocchi (sul titolo "Don't watch. Step in."), dentro si scorre di continuo, all'uscita si torna a blocchi
  in tutte e due le direzioni. Da tastiera le frecce portano da un lavoro al successivo.
- **Immagini in WebGL** (`work.js`, un secondo canvas `.wk__gl`): ogni immagine è un piano incollato al suo riquadro.
  - Si apre **dai due angoli**, il blu in alto a sinistra e il rosso in basso a destra (i due bottoni), con un bordo di
    rumore che si tinge dei due colori; scorrendo indietro si richiude.
  - Si **piega con la velocità dello scroll** (il centro resta indietro), con un filo di separazione dei colori e un
    leggero parallasse dentro il riquadro.
  - Sotto il puntatore una **lente liquida** e il colore pieno; il cerchio "Open" segue il mouse.
- **Transizione al progetto**: al click il piano si apre a tutto schermo **partendo dal punto toccato**: ogni vertice
  parte un poco dopo in base alla distanza, con un'onda che si allarga e la separazione dei colori, mentre gli altri
  lavori si spengono. Diventa la scheda del progetto (`.pv`): nome grande lettera per lettera, settore, concept,
  etichetta, "Visit the site" (apre il sito in una nuova scheda), Close. A tutto schermo l'immagine scorre piano da un
  lato all'altro, così su telefono (dove occupa la parte alta) se ne vede tutta la larghezza.
  - Dalla scheda si passa al lavoro **precedente o successivo** (frecce, rotella o swipe: un gesto, un lavoro) con una
    dissolvenza a rumore che attraversa lo schermo con un bordo blu e rosso; sotto, la pagina si sposta sul lavoro nuovo.
  - Si chiude con Close, Esc o il tasto Indietro del browser o del telefono: il piano torna nel suo riquadro.
  - Con Ctrl o Cmd il click resta il link vero al sito. Con `prefers-reduced-motion` o senza WebGL la galleria è fatta di
    immagini normali e il click apre il sito.
- **Tastino "About" sotto ognuno di voi** (hero): un piccolo bottone del suo colore (blu per Massimo, rosso per
  Guglielmo) con un "+" che compare dopo il nome. Apre la scheda (sopra il tastino su desktop, a tutta larghezza su
  telefono) con numero e ruolo, nome e due righe, più "Hold the face to enter the memories". Si chiude con la X, Esc,
  un tocco fuori o scorrendo; un'onda di luce passa sul volto.
  - **Testi provvisori, da confermare o sostituire**: "The mind. The code. Everything else." e "The strategy." vengono dal
    sito; le seconde righe ("Creative direction, code and effects: ideas become something you can touch, scroll and
    play." e "Projects, concepts and storyboards: every experience starts with a reason to exist and a plan.") sono
    scritte da me a partire dai ruoli già in pagina. Basta sostituirle in `index.html` (`#bio-0`, `#bio-1`).
- **Apostrofo** (difetto trovato nella verifica): in Gatega l'apostrofo è un puntino quasi invisibile ("Don t watch").
  Solo gli apostrofi ora li disegna un font di sistema (`@font-face` con `unicode-range` in `style.css`), il resto resta
  Gatega. Vale per tutto il sito.

### Revisione del committente (6 dicembre 2026): scroll a blocchi, morph sui volti, suoni più bassi su mobile, Guglielmo

> Allora, sul mobile i suoni si sentono troppo forti. Ma la cosa fondamentale è che dopo la Hero dobbiamo fare alcune cose. Allora, andiamo in ordine. Nella Hero le immagini? Se ci passi con il mouse o con il dito da mobile, si devono, devono avere un, un piccolo morphing. Se clicco e tengo premuto, va benissimo come appena. Dopodiché, se scrollo, devi creare proprio dei blocchi. Quindi, appena scrolli, il blocco successivo ti deve dare il primo testo. Non si può fermare lo scroll a, a uno spazio vuoto. Mai, mai. Quindi tutti i blocchi con i testi, se scrollo, se si ferma al, se supera un minimo il 3% di quel, di quel blocco, deve andare al, al blocco successivo. Se riscrollo, va al blocco precedente. Vai lì da solo, eh. Dopodiché devi sistemare il taglio della foto di Guglielmo da mobile.

Come è stata applicata:

- **Suoni più bassi su mobile**: sui dispositivi a tocco (`hover: none` e `pointer: coarse`) il volume generale scende
  da 0,9 a 0,4 (`LEVEL` in `sound.js`). Vale per tutti i suoni e per la musica del mixer, che passa dallo stesso bus.
- **Morph sui volti al passaggio** (shader dei volti, al posto della sola lente): attorno al mouse, o al dito, il volto
  si deforma come un liquido. I punti girano in un piccolo vortice, si increspano in onde che si allargano e sono
  trascinati nel verso del movimento (uniform `uMVel`, il ritardo tra puntatore e lente); quando il puntatore se ne va
  tornano al loro posto. Col dito il morph segue il tocco anche mentre l'anello del "Touch and hold" si carica e si
  spegne solo quando il ricordo si apre. Il click and hold non è cambiato.
- **Scroll a blocchi in tutto il sito** (`SNAP` in `main.js`): ogni sezione dichiara le sue fermate, cioè i punti in cui
  un testo è fermo e leggibile (le frasi del manifesto, ogni scheda del portfolio, ogni territorio, la parola composta
  di "Two buttons", le schede del metodo, ogni tappa del percorso, le collaborazioni, il contatto, il fondo).
  - Rotella e trackpad: **un gesto, un blocco**; l'inerzia del trackpad non fa saltare altri blocchi, uno scatto nuovo
    sì (anche mentre la pagina sta ancora andando: si accoda). Dito: basta trascinare il **3% dello schermo** e la
    pagina va da sola al blocco successivo; nel verso opposto torna al precedente. Tastiera: frecce, Pagina su/giù,
    spazio, Inizio e Fine.
  - Dalla hero il primo gesto porta al **primo testo** (il salto nell'iperspazio si vede durante il viaggio).
  - **Mai su uno spazio vuoto**: se lo scroll si ferma tra due blocchi (barra laterale, ripristino della pagina), dopo
    un attimo va da solo al blocco più vicino nel verso del movimento appena superato il 3% del tratto. Le voci del
    menu arrivano sul primo blocco con il testo della sezione.
  - Spento durante la presentazione, nel mixer aperto e nei ricordi. Con `prefers-reduced-motion` lo scroll resta
    quello normale del browser (nessuna animazione automatica).
- **Guglielmo su mobile**: capelli e barba scuri lasciavano la testa tagliata su una linea dritta e piatta in alto. Il
  campionamento ora tiene un minimo di punti sui capelli (`hairFloor`) e fa sfumare il colletto bianco verso il basso
  (`bodyFade`), così la sagoma è intera; su mobile il volto scende un poco e non tocca più "Design strategy agency".
- **Nitidezza con la musica** (difetto trovato nella verifica): con la base accesa i volti restavano sempre sfocati,
  perché l'energia dei bassi è quasi costante. Ora spinge le particelle solo sul colpo (l'energia sopra la sua media
  lenta) e con un massimo basso: i volti restano nitidi.

### Revisione del committente (6 dicembre 2026): traslazione più lenta e colorata, "Welcome to 2Buttons"

> Allora, la traslazione deve essere più lenta e molto più figa: o fai un cambio colore dei pallini che poi ritornano a essere bianchi.
>
> Dopodiché, welcome to the button. Design strategy agency.

Come è stata applicata:

- **Traslazione più lenta**: ogni volto impiega circa 2 s a spostarsi (prima 0,95 s) e Guglielmo parte 1,25 s dopo
  Massimo, così i due voli si accavallano appena. Ogni punto vola più a lungo.
- **Più spettacolare**: poco prima di partire i punti **si colorano** a fasce continue che scorrono sul volto (ciano,
  viola, magenta, oro: si leggono sia sul blu sia sul rosso), volano **avvitandosi in un tubo a spirale** che si
  stacca verso lo schermo, si posano e poi **tornano bianchi** (uniform `uMove` da 0 a 1,6: fino a 1 il volo, poi lo
  spegnimento del colore). Il suono della traslazione dura quanto il volo.
- **"Welcome to 2Buttons" / "Design strategy agency"**: nasce al centro subito dopo la traslazione e poi si posa
  nella hero. "the button" del messaggio dettato è stato letto come il nome del brand, 2Buttons. La scritta è un po'
  più piccola (in riga tra i due nomi) e su mobile parte meno ingrandita, per stare nello schermo.

### Revisione del committente (6 dicembre 2026): la musica diventa un mixer, tre mood, rock e house nei ricordi

> Allora, dobbiamo gestire anche tutta la musica in maniera spettacolare: inizia a pensare a un'area audio che si apre e diventa un vero mixer. Puoi decidere e definire una serie di audio da scegliere come sottofondo o come base; ne mettiamo magari 6 o 7, e scegliamo anche dei suoni con tre tipologie: soft, hard o rock.
>
> Secondo me in seguito possiamo cambiare addirittura il mood del sito, cosa che possiamo immaginare da subito. Quindi, quando clicchi il bottone su Massimo, le immagini che escono sono con una musica rock, mentre quelle di Guglielmo sono con una musica house.

Come è stata applicata:

- **Il bottone del suono si apre nel mixer** (`mixer.js`): il bottone in alto a destra si allarga fino a diventare un
  banco (clip-path dal bottone al pannello), con lo spettro e la forma d'onda dal vivo, i 16 passi del sequencer
  (la cassa segnata, il passo corrente acceso), le basi a sinistra e i canali a destra. Su mobile è a tutto schermo.
  Si chiude con la X, con Esc o toccando fuori. Le quattro barre del bottone, quando suona, seguono i canali veri.
- **Sette basi originali, sintetizzate** (`music.js`, nessun file audio): ognuna è descritta da tempo, accordi,
  pattern a 16 passi e arrangiamento a blocchi di 4 battute, e la suona un sequencer con pianificazione in anticipo.
  - Soft: **Drift** (ambient, 72 BPM), **Paper Rooms** (lo-fi, 80), **Neon Line** (synthwave, 100);
  - Hard: **Night Shift** (deep house, 122), **Pulse** (techno, 128);
  - Rock: **Static** (garage rock, 140), **Slow Burn** (stoner rock, 92).
  - La melodia è generata da un motivo che si ripete ogni 4 battute (sui tempi forti usa le note dell'accordo).
  - La base parte piano **dopo l'intro** (la presentazione resta senza musica, come chiesto nelle revisioni
    precedenti); la scelta, il volume e l'accensione sono ricordati nel browser.
- **Un mixer vero**: cinque canali (Drums, Bass, Keys, Lead, Texture) con **fader motorizzati** (a ogni cambio di
  base i cappucci corrono alla loro posizione), misuratori con picco, Mute e Solo; il Master con volume e le
  manopole **Filter** (a sinistra chiude gli acuti, a destra i bassi, come un filtro DJ), **Echo** (eco a tempo) e
  **Space** (riverbero). Fader e manopole sono slider accessibili da tastiera (frecce, Pagina su/giù, Home/Fine) e
  il doppio click li riporta al valore di partenza.
- **Tre mood: Soft, Hard, Rock** ("Sound mood" nel mixer). Cambiano **il carattere di tutti i suoni del sito**
  (`sound.js`): soft lascia le onde tonde e molto riverbero; hard le fa quadre, quantizzate e secche; rock a dente di
  sega, saturate e con una cassa da chitarra. Come primo passo verso il **mood del sito** cambiano anche un poco
  l'aspetto (`html[data-mood]`): hard aggiunge linee di scansione e un velo freddo, rock una vignetta calda e la grana.
- **I ricordi hanno la loro musica**: tenendo premuto Massimo parte **Static** (rock), tenendo premuto Guglielmo
  **Night Shift** (house), già nel pieno del pezzo e con un crash d'ingresso. Le immagini **cambiano a tempo**: un
  taglio per battito, con un piccolo colpo di zoom, e lo scratch sul primo battito di ogni battuta. Intanto la base
  si abbassa; lasciando, il pezzo dei ricordi si ferma come un nastro e la base risale.
- **I volti respirano con la musica**: nella hero i bassi della base spingono appena le particelle dei volti.

### Revisione del committente (5 dicembre 2026, notte fonda): ricordi tenendo premuto, "unforgettable" che esplode, manifesto a scatti

> I 2 mondi fanno schifo. Devono essere immagini a parte, con uno scratch di suoni come se fossero dei ricordi, e devono durare fin quando si tiene premuto. Quando vai su uno dei 2 personaggi ti esce un cerchio con la scritta "Click and hold" e un loading quando si clicca. Tutte queste immagini che scorrono, di codici ma anche di design, le puoi prendere dagli screenshot mettendole un po' rovinate, come se fosse un pensiero. Le prendi dal portfolio: il portfolio è questo. https://website3d-indice.netlify.app/ Prendi appunto degli screenshot da questi siti o varie cose. https://website3d-libreria-effetti.netlify.app/#055_liquid_chroma_shader https://website3d-libreria-effetti.netlify.app/ Prendi anche un po' di elementi da qui: posso utilizzare il morph per le immagini. Nel secondo blocco, quando crei i vari testi, fai cambiare leggermente: saranno dei blocchi che scorrono. Quindi, quando scorro e supero il 2% o il 3% di scroll, deve andare alla frase successiva. Puoi cambiare anche un poco il colore in modo da far vedere che è cambiato; ci deve essere un suono di cambiamento. Per quanto riguarda la parte iniziale, alle foto ci deve essere un effetto in cui l'immagine si distrugge con un suono. E poi le foto non si spostano, ma si traslano.
>
> Da qui la scritta "unforgettable" deve fare qualche effetto incredibile e le facce si spostano non tutte insieme, ma magari punto per punto. Quindi io direi una specie di traslazione molto veloce, anche con dei suoni. Quindi si sposta "unforgettable" e fa qualcosa di incredibile. Poi prima si sposta Massimo e dopo si sposta Guglielmo. A quel punto, al centro, quando si fa welcome, design strategy agency. E poi metti la possibilità, quando vado su una delle foto, di far uscire un cerchio con click and hold, e fai poi l'effetto: le facce si scompongono ed escono queste immagini incredibili.

Come è stata applicata (supera il filo di luce e i mondi a click della revisione "transizione finissima"):

- **"unforgettable." fa qualcosa di incredibile, poi si distrugge** (`glitchWord()` e `shatterWord()` in `main.js`):
  "You have to be" sale e si sfoca; "unforgettable." impazzisce per mezzo secondo (glifi rimescolati, scatti laterali,
  canali rosso e blu sfasati, classe `.pres__l.is-glitch`), poi la parola viene campionata su un canvas e **si frantuma
  in migliaia di particelle** (fino a 6000 su desktop, 2600 su mobile) che volano a turbine e si posano dentro i due
  volti. Suoni: scatti digitali secchi (`glitch`), un colpo d'aria che si chiude con sessanta granelli nello stereo
  (`shatter`), due flussi di granelli verso i volti (`stream`).
- **Le foto non si spostano, si traslano punto per punto** (uniform `uMove` nello shader dei volti): ogni punto parte
  con un ritardo che dipende da quanto è lontano dal centro e da un caso suo, vola in avanti in profondità e si posa nel
  nuovo posto, così il volto attraversa lo schermo come una scia. **Prima Massimo, poi Guglielmo** (0,95 s ciascuno,
  il secondo parte 0,75 s dopo). Suono: una cascata velocissima di granelli che corre dal lato al centro e una nota che
  sale (`move`).
- **"Welcome / Design strategy agency"** al centro: nasce grande in mezzo allo schermo con una decodifica e tre note
  pure (`welcome`), poi scende al suo posto tra i due volti, sopra "Scroll", dove resta nella hero.
- **"Click and hold"**: passando sopra un volto il cursore diventa un cerchio con la scritta "Click and hold" ("Touch
  and hold" sui touch). Tenendo premuto l'anello si carica in 1,1 s con una nota che sale e tic sempre più fitti
  (`holdStart`), e intanto il volto comincia a tremare e a sfaldarsi. A carica piena **il volto si scompone**
  (`uDecomp`: i punti esplodono verso lo schermo) e **dal volto escono i ricordi**. Se si lascia prima, l'anello torna
  indietro e il volto si ricompone. Da tastiera: tenere premuto Spazio o Invio sul nome.
- **I ricordi** (`world.js`, riscritto): durano **finché si tiene premuto**; lasciando, il volto si ricompone e lo scroll
  riparte. Sono immagini a parte, **screenshot rovinati come un pensiero** (desaturati, sfocati, neri sollevati,
  compressione pesante, graffi, polvere, bande sfalsate, grana, vignetta) in `media/mem/`:
  - **Massimo (`m01–m16`)**: il codice vero del sito (`main.js`, `sound.js`, il motore, `style.css`) alternato ai
    poster e alle schermate della libreria di effetti (055 liquid chroma shader, 051, 085, 056, 084, 080, 087, 089);
  - **Guglielmo (`g01–g16`)**: il portfolio (pagina indice e anteprime di Rockburger, FOLD, PLAYFORM, CHROMA, KINETIC,
    Smash a Moroma, Mando Firenze) e i documenti di strategia e concept della repo (`CONCEPTS.md`, storyboard,
    collezione Vol. 02, prompt base, concept di 2Buttons).
  - Sul fondo un'immagine si trasforma nell'altra con un **morph liquido** (rumore che scorre, come l'effetto 055);
    davanti passano verso l'alto 5 schede (3 su mobile) che escono dal punto premuto. Ogni 0,6–0,9 s un taglio con
    strappo e aberrazione cromatica. Suono (`memOpen`): fruscio di vinile, tre note ovattate che ondeggiano come un
    nastro, **uno scratch a ogni immagine** e a volte un frammento di melodia; lasciando, il nastro rallenta e si ferma.
  - Senza WebGL: le stesse immagini in sequenza (`.world__img`).
- **Manifesto a scatti** (il secondo blocco): non più in scrub. Le frasi sono blocchi; ogni **70 vh di scroll su
  desktop e 55 vh su mobile** (circa il 2% della pagina, lunga circa 36 schermi) si passa alla frase successiva, o si
  torna alla precedente. A ogni cambio il blocco esce e il nuovo entra, il **colore del testo cambia appena**
  (`--mf-ink`, tra bianco e tinte chiare del tema), un **alone di colore** di fondo cambia tinta e posto (`.mf__wash`),
  le due sfere si spostano e c'è un **suono di cambio** (fruscio nel verso dello scroll e due note pure, `change`).
- **Da dove vengono le immagini**: `website3d-indice.netlify.app` e `website3d-libreria-effetti.netlify.app` non sono
  raggiungibili dal container (proxy), quindi gli screenshot sono stati fatti dai sorgenti di quei due siti nella repo
  (rami `vm/beautiful-volta-t7q9ht`, cartella `sites/indice`, e `vm/modest-knuth-itf85r`, cartelle `docs/gsap` e
  poster del catalogo), serviti in locale; le pagine di codice sono rese con Pygments. Rovinatura: Pillow, 1200×750 WebP.

### Revisione del committente (5 dicembre 2026, sera): tornano i bottoni, facce al centro, testi in inglese

> lavoriamo solo su https://duebuttons.netlify.app
>
> l'altro cancellalo
>
> Allora, le due facce che sono qui devono essere riportate nella homepage. Hai tolto i due bottoni? Beh, non va bene: dovevi togliere solo le scritte, non i bottoni. Dovevi lasciare i bottoni.
>
> Quando andavi in hover sul bottone rosso, faceva un effetto rosso. Idem con il blu. Una volta cliccato, con questa qualità me li sposti leggermente al centro. Togli l'effetto 3D di trascinamento, perché non va bene e lasci le 2 facce on questo taglio (quindi non mezzo busto) e le mettial centro
>
> poi devi aggiungere qualche effetto
>
> Il tutto deve essere molto minimal, quindi anche il nome lo fai con gatega Lite. Poi all'interno vediamo di mettere i testi scritti sempre molto minimal, con gatega Regular. usa bold se serve
>
> L'animazione iniziale dei testi fa schifo. Quindi, una volta che premo i tasti, ci devono essere degli effetti che generano le parole. Possiamo utilizzare GSAP che si sincronizza con il suono: le parole escono in quel modo. Ma a quel punto trasformerei tutto in inglese.

Come è stata applicata:

- `sites/2buttonsnew/` è stato tolto dalla repo e da `sites.json`. Il sito Netlify `2buttonsnew` va cancellato dalla
  dashboard di Netlify: il connettore non può eliminare siti.
- Tornano i **due bottoni** all'ingresso, senza nessuna scritta ("Entra col blu", "oppure", … via).
- Passando sul bottone **rosso** le due facce si tingono di rosso con un'onda che parte dal bottone; sul **blu**, di blu.
- Al click le facce **scivolano un poco verso il centro** e parte la presentazione; alla fine stanno accostate al centro
  dello schermo.
- Busti e trascinamento 3D tolti. In hero ci sono i due **volti interi** con l'inquadratura del caricamento (testa e
  spalle, non mezzo busto), su richiesta successiva del committente: "Le immagini devono essere ricostruite per intero;
  i volti devono essere ricostruiti." (Con la revisione successiva il riempimento avviene già al click.)
- Font **Neue Helvena** (Zippie Letras, file variabili forniti dal committente il 9 dicembre 2026; prima Fustat e Gatega): assi wght 200–900 e wdth 75–125, un file solo (`fonts/NeueHelvena-Variable.woff2`, con `.woff` di riserva); titoli a -0.05em. Il logo è il vettoriale definitivo "Two Buttons" (SVG).
- Presentazione riscritta (poi rifatta senza musica, vedi sotto): le parole nascono **a tempo con la musica** (timeline GSAP sugli stessi tempi della partitura
  in `sound.js`).
- Tutto il sito è in **inglese** (`lang="en"`).

### Revisione del committente (5 dicembre 2026): niente bottoni all'ingresso (superata dalla revisione sopra)

> Allora. Riprendiamo la prima versione, quindi togli i bottoni. Qui già parte la musica di sottofondo. Devi togliere i
> bottoni, scegli tu dove far entrare l'utente. Quando vai sui tasti deve avvenire un effetto anche sulle immagini.
> Inoltre devi aggiornare la foto di massimo con questo.

Ne restano la musica che parte con la presentazione e l'effetto sulle facce quando si passa sui tasti. I bottoni sono
tornati con la revisione successiva. La nuova foto di Massimo (`media/persona-a.png`) è la fonte del suo volto intero
nella hero (`media/face-a.*`).

### Revisione del committente (5 dicembre 2026, notte): tutto più piccolo, volti interi già nell'intro

> Allora, non va bene. I testi hanno un letter spacing troppo alto: devono essere più piccoli e con letter spacing 0. Il logo al centro deve essere più piccolo, tutto molto più piccolo.
>
> Quando invece fai l'intro, non va bene che vengano ridotti a metà. Le facce si devono riempire già da quella.

Come è stata applicata:

- `letter-spacing: 0` ovunque (anche maiuscoletti ed etichette); nella presentazione la riga grande parte da .12em e
  si chiude a 0.
- Testi ridotti: titoli e display al 55% (clamp con massimo ≥ 40px), testi medi al 72%, testi correnti al 92% (minimo
  14px). Pesi solo Light (300), Regular (400) e Bold (700): i vecchi 500/600 sono diventati Regular.
- Logo del caricamento da 128 a 70px al massimo, sottotitolo 12–14px, barra più corta e sottile.
- Al click sul bottone le mezze facce si riempiono subito nei volti interi (2,4 s), ai lati delle scritte; con
  l'esplosione vanno accostate al centro per la hero.

### Revisione del committente (5 dicembre 2026, notte): transizione finissima, effetti più deboli, mondi paralleli (transizione e mondi superati dalla revisione sopra)

> Non mi piace la transizione dopo "Unforgettable". Prima era estrema, ora non c'è proprio: crea una transizione finissima. Sui due volti puoi fare l'effetto, ma deve essere molto inferiore. Quando clicchi sulla faccia deve accadere qualcosa: si deve aprire una specie di mondo parallelo in cui si vedono immagini velocissime di tutto il codice. Massimo è la mente, il codice, tutto il resto, mentre Guglielmo è la strategia. Quando ci passi sopra col mouse, l'effetto del raggio deve essere più stretto; quando ci clicchi sopra, deve apparire un mondo parallelo stile https://resn.co.nz/

Come è stata applicata:

- **Transizione dopo "unforgettable."**: dal cursore nasce un filo di luce di 1 px che attraversa lo schermo; le lettere
  salgono appena e si sfocano dal centro di ogni riga verso i lati; il filo si sdoppia in due linee che corrono verso
  l'alto e verso il basso e si spengono, mentre i volti tornano alla luce e scivolano al centro. Suono: una sola
  sinusoide pura che sale appena e attraversa lo stereo (evento `line` in `sound.js`).
- **Effetti sui volti molto più deboli**: lente del puntatore con raggio più che dimezzato (`uLensR` da h × 0,1 a
  h × 0,045) e spostamento, ingrandimento e luce dei punti ridotti a circa un terzo; fascia di luce larga meno della metà
  (0,085 → 0,035) e con meno rilievo; fasce sui tasti, fascia ogni 7 s e fasce dei nomi a circa metà intensità.
- **Mondi paralleli** (`world.js`): nella hero il cursore sul volto diventa una mano; al click (o tocco) il mondo si apre
  come un portale dal punto toccato, con bordo vivo e un anello del colore del tema. Anche i nomi sono bottoni
  ("01 Massimo · The mind", "02 Guglielmo · The strategy") e aprono lo stesso mondo. Si chiude con "Back" o Esc.
  - **Massimo, la mente e il codice**: il codice vero di questo sito (`main.js`, `world.js`, `sound.js`, `style.css`,
    motore condiviso) scorre in colonne a profondità diverse; ogni 60–140 ms lampeggia un "fotogramma" di codice con nome
    del file e numero di riga; al centro il suo volto scritto con i caratteri del codice, ridisegnato a scatti.
  - **Guglielmo, la strategia**: griglia da progetto che scorre; fotogrammi velocissimi di schemi (grafi di nodi,
    il percorso Attract → Engage → Remember → Act, bersagli, matrici 2×2, barre, parole prese dai testi del sito);
    al centro il suo volto scritto con segni da schema.
  - Suoni: apertura (soffio che sale e nota che si apre), un tic appena udibile per alcuni fotogrammi, chiusura.
  - Mentre il mondo è aperto lo scroll e il render della scena Three.js sono fermi.

### Revisione del committente (5 dicembre 2026, notte): niente musica, suoni minimal che leggono

> Poi non va bene quella musica, come viene fatta. Ci deve essere qualcosa che viene letto: suoni singoli, suoni in levare che si compongono. È come se fosse qualcosa di digitale, niente musica a tempo che poi si schiaccia ed esplode. È molto pacchiano, non va bene. Ci serve qualcosa di super minimal.

Come è stata applicata:

- Tolti cassa, hi-hat, clap, basso, accordi, salita, carica, esplosione e detriti sonori.
- Le frasi vengono **lette**: lettera per lettera con un cursore sottile, ogni lettera passa per due simboli e si fissa
  con un tic digitale; ogni parola completa ha una nota pura (scala minore senza sesta, sale frase dopo frase).
  Le parole si cancellano e si riscrivono ("online." → "beautiful.").
- Sotto, **tre voci in levare** che entrano una alla volta (ogni 1, 1,5 e 2 s: si incastrano senza ripetersi uguali)
  e poi escono in ordine inverso. In chiusura due note pure.
- Tolti anche gli effetti visivi legati alla musica: battiti in Bold, schiacciamento, tremolio, lampo, esplosione delle
  lettere e delle facce, onde d'urto, colpi di camera. Alla fine le lettere si spengono in ordine sparso e i volti
  scivolano al centro.
- Anche il click sul bottone ora è un tic e una nota breve (niente colpo sordo, niente soffio).

### Brief homepage (v1.0, 4 dicembre 2026)

Il brief della homepage è salvato testuale in `BRIEF-HOMEPAGE.md` e **prevale** sui testi precedenti: struttura in
8 sezioni con titoli, copy e CTA obbligatori; layout, motion e visual liberi.

> **Nota (revisione del 5 dicembre, sera):** la tabella sotto descrive com'era stata realizzata la v1.0. Da allora i
> busti girevoli sono diventati i due volti interi fermi (niente "Trascina per ruotare"), e tutti i testi, titoli e CTA
> sono in inglese (per esempio "Ready to press the first button?", "Let’s start with your idea."). Struttura ed effetti
> delle sezioni restano quelli descritti, tranne la 03: dal 6 dicembre è una galleria a scroll continuo in WebGL (vedi la
> revisione in cima).

| # | Sezione | Come è realizzata |
|---|---|---|
| 01 | Hero (`h1` "Crea qualcosa di cui parleranno.") | **solo i due busti**, senza testi sopra (richiesta del committente): `h1` per gli screen reader, nomi, suggerimento "Trascina per ruotare" e "Scorri". Ogni busto si ruota trascinandolo (mouse o dito, `setupRotate()` in `main.js`); l'interruttore blu/rosso è nella barra in alto |
| 02 | Racconto + manifesto (`.mf`) | blocco pinnato **subito dopo i busti, prima del portfolio**, un quadro alla volta a tutto schermo: la promessa "Crea qualcosa di cui parleranno." (lettere che cadono, 027) → il testo di posizionamento che si accende parola per parola (006) → le tre frasi del manifesto, solo se la presentazione è stata saltata (009) → "In un mondo in cui tutti competono per pochi secondi di attenzione," → i quattro verbi *fermarsi, esplorare, ricordare e condividere* uno alla volta (031), con le due sfere che cambiano posizione → CTA "Scopri cosa possiamo fare" → `#esperienze` |
| 03 | Non guardare. Entra. | portfolio dei due bottoni che aprono i rettangoli; **categorie del wireframe** nell'intestazione (Product, Museum, Automotive, Food / beverage): Product (4) e Food / beverage (6) portano alla prima card della categoria, Museum e Automotive sono segnaposto "Demo placeholder" come nel wireframe; schede marcate "Concept 3D" o "Brand di fantasia"; CTA "Esplora le esperienze" → raccolta dei siti |
| 04 | Ogni storia merita il suo mondo. | intro + marquee (024) + scena pinnata con 4 territori (titoli 031) e nuvola di punti con le forme del wireframe: bottiglia, rombo, corridoio di museo, raggiera; stesse icone nell'indice |
| 05 | Due pulsanti. Una direzione. | titolo a lettere mescolate (046) con i bottoni in orbita; carte come nel wireframe (BUTTON 01 "+" Strategy. / Insieme a te. — BUTTON 02 "▶" Execution. / Lascia fare a noi.) con **due pulsanti fisici da premere, da soli o insieme**: sotto compare la metà di frase corrispondente, insieme la frase di sintesi intera |
| 06 | L'effetto wow è solo l'inizio. | percorso pinnato Attract → Engage → Remember → Act: il blu corre sulla linea fino al rosso di Act (verticale su mobile); marquee delle azioni; promessa; "Belle esperienze. Solide fondamenta." con le 7 voci su due colonne |
| 07 | Le grandi idee meritano grandi collaborazioni. | due carte For brands (◉) / For agencies (◎), collegate ai contatti |
| 08 | Chiusura | eyebrow, "Pronto a premere il primo pulsante?", bottone 3D col glifo ↗ (si abbassa e suona), CTA "Iniziamo dalla tua idea." |

Il wireframe del committente ("Two Buttons — Homepage wireframe · 01", 04.12.2026) è stato seguito per categorie, icone dei
territori, carte del metodo, colonne e glifi; non è copiato nella cartella del sito perché verrebbe pubblicato.

**Presentazione** (storico della v1.0, sostituita: vedi "Concept"; circa 25 s, musica sintetizzata a 120 BPM):
le mezze facce si sciolgono e scrivono "Non basta essere online." **da sinistra a destra** → cambia solo la parola: "Non basta
essere belli." → "Bisogna essere indimenticabili." pulsa su quattro battiti (onda d'urto sullo sfondo e colpo di camera a ogni
battito), si schiaccia in una linea che trema mentre la camera si avvicina e la musica sale, un attimo di silenzio, poi esplode
→ la polvere resta sospesa **al rallentatore** → il busto di Massimo entra ruotando e a destra "Massimo" si scrive lettera per
lettera con i punti di Guglielmo → il nome si scioglie nel busto di Guglielmo (che entra ruotando) mentre il busto di Massimo
diventa "Guglielmo" → si ricompongono tutti e due ed entra la hero. Pulsante "Salta la presentazione" sempre disponibile;
testo annunciato agli screen reader. Scrollando dalla hero i busti si disintegrano, la polvere vola contro lo schermo, lampo,
e rinascono i due bottoni.

**Micro suoni** (tutti sintetizzati in `sound.js`, spenti dal bottone "Suono"): nella presentazione scintille che seguono la
scrittura nello stereo, un tic intonato per ogni parola, soffi sui cambi di frase, crepitio e ronzio della carica, detriti di
vetro dopo l'esplosione, tonfo del rallentatore, soffio dei busti che ruotano, un pizzicato per ogni lettera dei nomi. Nel
sito: passaggio e click su link e bottoni, granelli mentre si ruota un busto, soffio e lampo del salto, quadri del racconto e
verbi, apertura di ogni card del portfolio, cambio di territorio, lettere del titolo del metodo, pulsanti del metodo (da soli
e insieme), tappe del percorso, voci delle fondamenta, lettere del footer.

Footer: payoff "Built to be talked about.". Un solo `h1` (il titolo dell'intro è un paragrafo).

Accessibilità e percorso alternativo: link "Salta l'introduzione animata"; con `prefers-reduced-motion` niente scene
pinnate (racconto e portfolio in colonna, territori e percorso in pagina, frasi del manifesto visibili); senza WebGL la
hero è la foto dei due e il racconto resta pinnato ma solo tipografico. Nessun contenuto richiede un'animazione o un gesto
per essere letto: ruotare i busti e premere i pulsanti del metodo sono extra, i testi sono sempre in pagina.

**Da definire col committente**: il canale di contatto delle CTA finali (oggi puntano a `#contatti`, cercare
`js-contact` in `index.html`); nome del brand nel logo ("2Buttons") rispetto a "Two Buttons" del brief.
Le categorie **Museum concept** e **Automotive concept** del portfolio sono segnaposto (nessun lavoro reale): da sostituire
con demo vere o da togliere (`.pfcat--ph` in `index.html`).

## Dati del progetto

- **Brand**: 2Buttons (agenzia del committente: è il suo sito, non un concept di un brand terzo)
- **Settore** (`sector`): `agency`
- **Sito ufficiale**: non ancora
- **Materiali forniti**:
  - `media/loader-a.png` / `loader-b.png` (552×1104): le due mezze facce, Massimo a sinistra e Guglielmo a destra,
    tagliate sul naso. Il viso occupa circa il primo terzo dell'immagine dal taglio (`FACE_W` in `main.js`).
    Servono al caricamento e all'inizio della presentazione.
  - `media/face-a.png` / `face-b.png` (576×800, scala di grigi con alfa): **volti interi** per la hero, ricavati dalle foto
    scontornate `persona-a.png` (Massimo, foto nuova del 5 dicembre) e `persona-b.png` (Guglielmo). Stessa inquadratura
    del caricamento: cima dei capelli al 4%, mento al 66%. Le spalle si spengono in basso e ai lati con una vignetta
    (nella luce, non nell'alfa, così i punti si diradano piano). Le versioni `.webp` su nero servono al fallback senza WebGL.
    Come rigenerarli: vedi "Stato e note".
  - `fonts/Gatega-Light.woff2`, `Gatega-Regular.woff2`, `Gatega-Bold.woff2`: convertiti in woff2 dai file del committente
    (copyright agnyhasyastudio). Il font non ha le frecce (→ ↗ ↑), che escono col font di sistema.
  - `media/persona-a.*` / `persona-b.*`: foto a mezzo busto scontornate, fonte dei volti interi. Il sito non le carica.
  - Persone del team indicate dal committente: **Massimo** (01, a sinistra) e **Guglielmo** (02, a destra).
- **Informazioni verificate**: solo il nome e i due nomi. Niente servizi, clienti o indirizzi finché non li fornisce il committente.

## Concept

- **Idea portante**: due bottoni che aprono **la stessa pagina in due modi diversi**. Le due mezze facce del caricamento
  diventano, al click, i due volti interi; cambia il colore.
- **Loader a mezze facce** (idea e riferimento grafico del committente): ai lati dello schermo le due mezze facce
  si compongono di particelle man mano che sale la percentuale. Al centro ci sono "2Buttons" in Gatega Light,
  "Immersive digital experience studio", una barra luminosa e "Loading xx%".
  - Il contatore va al 50% con il caricamento reale dei file (le quattro immagini e i font) e poi sale fino a 100% in almeno 2,2 s,
    mentre le facce si completano.
  - A 100% resta fermo per circa 0,9 s.
- **Scelta**: i testi del caricamento escono, la barra si spezza e dalle due metà nascono **le due sfere-bottone**, senza
  scritte (`aria-label` "Enter with the blue/red button").
  - Passandoci sopra la sfera si gonfia e ronza, la polvere corre verso di lei e un'onda del suo colore attraversa le due
    facce, che restano tinte finché il puntatore è sul bottone (`tintFaces()` / `untintFaces()`).
- **Click**: il suono si sblocca, la sfera esplode, l'onda di gradiente riempie lo schermo dal bottone, le mezze facce
  **si riempiono nei volti interi** (`S.full` da 0 a 1: ogni punto ha il suo posto nel volto intero, attributo `aTo`,
  abbinato per altezza) e scivolano un poco verso il centro (`S.center` a 0,3). Posizioni in `layout.from` (bordi),
  `layout.side` (ai lati delle scritte) e `layout.to` (hero).
- **Presentazione: le frasi vengono lette** (circa 19 s; `presentation()` in `main.js`, ritmo in `READ`; i tempi di ogni
  lettera e parola passano a `sound.js` come elenco di eventi, così testo e suono restano allineati):
  1. "It’s not enough / to be online." scritto lettera per lettera con un cursore sottile (ogni lettera passa per due
     simboli e si fissa);
  2. "online." si cancella da destra e diventa "beautiful.";
  3. tutto si cancella veloce, poi "You have to be / unforgettable.";
  4. "unforgettable." impazzisce e si frantuma in particelle che volano dentro i volti; poi i volti si **traslano punto
     per punto** accostati al centro, colorandosi e avvitandosi, prima Massimo e poi Guglielmo, e tornano bianchi; al
     centro nasce "Welcome to 2Buttons / Design strategy agency";
  5. "Massimo" e "Guglielmo" lettera per lettera, ciascuno con una fascia di luce sulla propria faccia.
  - "Skip intro" salta al punto finale.
  - Dove il browser blocca l'audio, il bottone del suono dice "Turn sound on" e il suono parte al primo gesto, dal
    punto giusto (`fit()` in `sound.js`).
- **Hero**: i due volti interi affiancati al centro (su mobile in diagonale), i nomi "01 Massimo" e "02 Guglielmo" sotto
  (su mobile accanto, nel vuoto), "Scroll" in basso. Nessun trascinamento.
  - Effetti (leggeri): un **morph liquido** sotto il puntatore o il dito (piccolo vortice e onde, poi i punti tornano
    al loro posto) con al centro una lente stretta che scosta e accende appena le particelle; una fascia
    di luce sottile che scende sulle facce ogni 7 secondi; passando su un tasto, una fascia dell'altro colore (`hoverFx()`).
  - **Click and hold sul volto** (o sul nome): un cerchio segue il puntatore, l'anello si carica, il volto si scompone e
    ne escono i ricordi di quella persona, che restano finché si tiene premuto (`world.js`, vedi la revisione).
- **Scroll dalla hero** (pinnata): le facce si disintegrano, la polvere vola contro lo schermo (salto nell'iperspazio),
  lampo bianco, e dal lampo rinascono i due bottoni.
- **Scroll a blocchi**: dopo la hero la pagina va da sola di blocco in blocco (un gesto o il 3% di trascinamento),
  avanti e indietro, e non si ferma mai tra due testi (vedi la revisione). Fa eccezione la galleria dei lavori, che si
  scorre di continuo.
- **Lavori**: galleria a scroll continuo con le immagini in WebGL (`work.js`); al click il lavoro si apre a tutto schermo
  nella sua scheda, da cui si passa al precedente o al successivo (vedi la revisione).
- **Chi siamo**: sotto ogni nome un tastino "About" apre una scheda con due righe (testi provvisori).
- **I due bottoni ci seguono in tutto il sito**: le sfere blu e rossa raggiungono i punti di ancoraggio (`.oa` blu, `.ob`
  rosso) della zona `[data-orbs]` più vicina al centro dello schermo.
- **Sezioni** (testi in inglese, scritti minimal): manifesto (a scatti: una frase ogni 70 vh, 55 su mobile, con colore e suono di cambio), "Don’t watch. Step in.", servizi, "Two buttons. One
  direction.", metodo, portfolio con i dieci siti della repo, contatto ("Let’s start with your idea."). Gli effetti
  GSAP delle sezioni sono quelli della versione precedente (vedi checklist).
- **Musica e mixer** (`music.js`, `mixer.js`): sette basi sintetizzate (soft, hard, rock) che partono dopo l'intro;
  il bottone del suono si apre in un mixer con fader motorizzati, mute, solo, filtro, eco, spazio e i tre mood dei
  suoni. Nei ricordi: rock per Massimo, house per Guglielmo, con le immagini che cambiano a tempo.
- **Suoni** (`sound.js`, Web Audio sintetizzato, minimal e digitali): ronzio all'hover dei bottoni, tic e nota breve al
  click; nella presentazione un tic per lettera, una nota pura per parola e tre voci in levare che si compongono, poi
  due note pure in chiusura; tick sulla nav; interruttore on/off ricordato in `localStorage`.
- **Palette provvisoria**: nero `#060607`, carta `#f3f2ee`, blu `#3461ff` / `#0a1f6e`, rosso `#ff3b47` / `#5c0a12`
  (variabili in `style.css` e oggetto `THEMES` in `main.js`).
- **Font**: Fustat variabile (200–800, usati 300, 400, 700) per testi e titoli, Gatega (300, 400, 700) solo per il logo 2Buttons; entrambi self-hosted in `fonts/`.
- **Call to action**: no, per ora.

## Deroghe alle regole generali

- **Video**: non è previsto, per ora. Il prompt chiede un'esperienza tutta particellare e il committente fornirà
  in seguito gli strumenti per le altre sezioni. Se servirà un video, lo farà `regista-video`.
- **Footer `concept-note`**: non c'è, perché è il sito vero dell'agenzia e non un concept di un brand terzo.
- `noindex` resta finché il sito è in lavorazione (`status: wip`, `lab: false` in `sites.json`).

## Test

- `?pick=blue` o `?pick=red`: preme da solo quel bottone appena compare; `?debug` espone volti e stato
  (`window.__people`, `__S`, `__P`).
- Audio bloccato fino al gesto: il Chromium headless del container lo fa sempre suonare, quindi la prova usa uno shim
  (AudioContext sospeso e `getAutoplayPolicy` "disallowed" finché non arriva un `pointerdown` vero).
- `node scripts/test-sites.mjs --only=2buttons` segna FAIL solo per `triggers: 0`: gli ScrollTrigger nascono a fine
  presentazione (lo scroll è bloccato finché dura) e il test conta dopo 2,5 s. Canvas, WebGL, GSAP e zero errori passano.
- Verificati il 5 dicembre, desktop 1440×900 e mobile 390×844, blu e rosso: hover dei bottoni (facce tinte), click,
  presentazione completa, volti interi in hero, lente, fascia sui link, scroll e ritorno in cima (i nomi ricompaiono),
  zero errori in console.
- `prefers-reduced-motion`: niente presentazione, i volti interi sono già al centro; nessuna scena pinnata.
- `?nogl`: forza il fallback senza WebGL (i due volti interi in scala di grigi su gradiente CSS); i mondi si aprono dai nomi.
- Mixer verificato il 6 dicembre su desktop 1440×900 e mobile 390×844: apertura dal bottone e chiusura (X, Esc,
  tocco fuori, focus che torna al bottone), cambio di base con fader motorizzati, mute, solo, filtro trascinato, fader
  da tastiera, mood soft/hard/rock (suoni e aspetto), accensione e spegnimento, ricordi di Guglielmo con la house a
  tempo; zero errori in console. Livelli misurati su tutte e sette le basi: ogni canale suona, picco del master sotto 0,9.
  Con `?debug` ci sono `__bgm` (motore) e `__mixer()`.
- Scroll a blocchi verificato il 6 dicembre: desktop 1440×900 con la rotella, 40 fermate su 40 esatte, ognuna con un
  testo (contact sheet); mobile 390×844 con swipe di 60 px, 42 su 42; swipe all'indietro, frecce, Pagina su, Inizio,
  menu "Contact", fermata a metà e al 2% di un tratto, inerzia del trackpad (un blocco), tre scatti distinti (tre
  blocchi); "Touch and hold" sul volto ancora valido; reduced motion e senza WebGL senza errori. Con `?debug` ci sono
  `__SNAP` (fermate in `__SNAP.list`) e `__snapGo(1)`.
- Lavori e scheda "About" verificati il 6 dicembre su desktop 1440×900 e mobile 390×844: arrivo a blocchi sul titolo,
  scroll continuo (rotella e swipe), uscita a blocchi in basso e in alto, frecce da tastiera, hover con lente, apertura
  dal punto cliccato, successivo con dissolvenza, chiusura con Esc e Close (la pagina resta sul lavoro aperto anche
  dopo il "Indietro" della cronologia); schede "About" con click, tocco fuori, Esc e focus; reduced motion e senza
  WebGL (immagini normali, scheda "About" valida) senza errori. Con `?debug` c'è `__work()` (`open(k)`, `close()`,
  `active()`) e la zona libera è in `__SNAP.zlist`.
- `?world=0` o `?world=1` (con `?pick=…`): tiene premuto il volto di Massimo o di Guglielmo per 4,5 s appena la hero è
  pronta. Con `?debug` ci sono anche `__faceRect(i)`, `__worlds()`, `__DEC`, `__HOLD`, `__MOVE`.
- Verificati il 5 dicembre su desktop 1440×900 e mobile 390×844: glitch e frantumazione di "unforgettable.", particelle
  nei volti, traslazione punto per punto (Massimo e poi Guglielmo), Welcome al centro e poi al suo posto; cerchio "Click
  and hold" / "Touch and hold", carica, scomposizione, ricordi aperti finché si tiene premuto (mouse e tocco lungo),
  chiusura al rilascio con volto ricomposto; manifesto a scatti con colore e alone; `?nogl`, reduced motion e "Skip
  intro"; zero errori in console. Nel container il rendering è software e i tempi della presentazione rallentano.

## Checklist

- [ ] Video scroll-driven: rimandato (vedi deroghe)
- [x] Scena Three.js narrativa (le due persone di particelle), presentazione letta lettera per lettera con suoni minimal
- [x] Parallax multilivello: polvere su 3 piani di profondità + ritratto + testo
- [x] Morphing: dalle mezze facce ai volti interi (nell'esplosione) e dai volti alla polvere
- [x] Transizioni non banali: onda di gradiente dal bottone, esplosione al cambio persona
- [x] Reveal tipografici: parole della presentazione generate a tempo (decodifica, giro, rimbalzo, esplosione), "Two buttons. One direction." a lettere rimescolate, manifesto parola per parola
- [x] Sezioni pinnate con timeline in scrub (manifesto particellare, esperienze, territori, metodo, percorso)
- [x] Effetti GSAP dal catalogo `docs/gsap/` (046, 006, 024, 031, 011, 001), riscritti in `main.js`
- [x] Illuminazione dinamica: gradiente che segue il tema, contorni accesi
- [x] Effetti particellari
- [x] Microinterazioni: suoni su hover, pressione e click, sfere che si gonfiano, polvere attratta dal bottone
- [x] Desktop e mobile verificati (screenshot di tutta la sequenza, zero errori in console, zero 404)
- [ ] 60 FPS da misurare su GPU reale (nel container il rendering è software)

## Stato e note

- URL: https://duebuttons.netlify.app (Netlify `duebuttons`). `2buttons.netlify.app` è già preso da un altro account:
  serve un altro nome o un dominio proprio. `2buttonsnew` non esiste più nella repo; il sito Netlify omonimo va
  cancellato dalla dashboard.
- Stato: loader, scelta coi due bottoni, presentazione letta con suoni minimal, "unforgettable." che si frantuma nei
  volti, traslazione punto per punto, "Welcome", morph al passaggio, click and hold con i ricordi (rock e house), mixer
  con sette basi e tre mood, scroll a blocchi in tutto il sito e homepage completa (in inglese).
- Ricordi, come rigenerarli: `media/mem/` contiene 32 WebP 1200×750 (circa 1,1 MB). Sorgenti: screenshot dei siti
  indice e libreria effetti serviti in locale dai rami indicati nella revisione, pagine di codice rese con Pygments,
  documenti Markdown resi a pagina; poi rovinatura con Pillow (desaturazione, sfocatura, neri sollevati, JPEG a qualità
  22, graffi, polvere, bande sfalsate, grana, vignetta).
- Volti interi, come rigenerarli: ritaglio della foto scontornata attorno alla testa (centro x della testa, cima dei
  capelli, mento: Massimo 216/4/252, Guglielmo 201/11/246 nelle PNG `persona-*`), altezza = (mento − cima) / 0,62,
  larghezza = altezza × 0,72, cima a −4%; ridimensionato a 576×800 (Lanczos), scala di grigi con autocontrasto e
  maschera di nitidezza, vignetta ellittica nella luce (centro 0,5/0,36, raggi 0,52/0,62) e sfumatura del 32% in basso.
- Da confermare: il canale di contatto, la palette definitiva, i lavori veri da mettere in portfolio, "2Buttons" o
  "Two Buttons" come nome, i testi delle schede "About" di Massimo e Guglielmo.
