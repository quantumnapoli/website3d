# Two Buttons — Race

> Gioco tecnico, non un sito completo: valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md` salvo le deroghe scritte qui sotto.
> Nasce dal test drive (`sites/2buttons-drive/`), da cui riprende modello, logo, suono e fiamme.

## Prompt del progetto

Richieste del committente in conversazione, testuali:

> nono, non apriamo, la mia idea è creare una specie di gioco tra 2 macchine , dimmi se questa pista potrebbe andare bene

(con uno screenshot di una pista ovale con misto interno in vendita su CGTrader, "Race Oval Track 3D Model")

> Online tra due persone famm icapire cosa serve

> Vai, procedi. Procedi con tutto e dopo ti carico anche l'altra macchina.
>
> Nel frattempo inizio a fare il sistema per giocare con tastiera condivisa, oppure magari contro il computer. Fai la pista.

Seconda auto, caricata come file `Mercedes_Benz_300_SL_1954.blend`:

> Give credit to Tobias-Pisarovic

> se è dettagliato ne prendo uno  più leggero

> ovviamente sempre con il logo two buttons

Con i file `cadillac_el_dorado.skp` e `cgtrader_optimized_2cv.FBX`:

> Allora, il sistema audio aggiunge queste due macchine. Metti il logo anche sul retro, quindi da dietro devi vedere più bottoni, cioè sul cofano.
>
> Gli effetti audio non sono partiti nella GR2, controlla anche questo. E poi aggiungi un po' di segnali in strada, come se fossero degli sponsor, sempre due bottoni che non si leggono bene. Aggiungi magari "prenota una consulenza", o inventati qualcosa di carino durante il percorso. Magari aggiungi dei box, che in realtà sono solo una lista di sponsor.

Con le texture della 2CV (18 immagini) e il file `bc3a6784-2cv.FBX`:

> E aggiungi anche il replay online, praticamente.

> Prima di partire devi fare un po' di effetti. Una volta scelta la macchina, puoi scegliere anche il colore. Devi fare una sorta di garage. Tutti i segnali e i cartelli non si vedono: non puoi mettere frasi. Devono essere dentro la pista, come il traguardo praticamente, con i loghi e con le frasi molto più grandi, che si devono vedere. Puoi aprire una rampa davanti che la fa saltare? Devi permettere delle ammaccature. Dimmi: oltre a questo, cinque cose che puoi fare per rendere questo gioco veramente figo.

> Inoltre tutti i segnali e le pubblicità, almeno quelle con il testo, devono essere in italiano. Secondo me da qualche parte puoi mettere i segnali in cui fai vedere i siti che scorrono, quelli del nostro portfolio, o anche gli stessi concept che abbiamo messo sul sito. Metti anche la possibilità di cambiare la telecamera durante il percorso e i box li devi fare proprio con rientranza, dove tu ti puoi fermare.E appena entri in un box la macchina si deve aggiustare, però in 5 o 10 secondi, non immediatamente.

> 1. 🚀 POWER-UP PAZZESCHI … Turbo … Missile … Scudo … Olio … Magnete … 2. 🌋 PISTA DINAMICA E IMPREVISTI … Un ponte si apre e bisogna saltare. Una sezione diventa ghiacciata. Una frana invade la carreggiata. Un tratto della pista scompare temporaneamente. Un tornado sposta le macchine. L'obiettivo è rendere ogni gara imprevedibile. 3. 💥 INCIDENTI E FISICA ESAGERATA … Rimbalzano in maniera spettacolare. Possono fare testacoda. Si ribaltano. Volano fuori pista. Possono perdere temporaneamente una ruota.

Con i file FBX di Maggiolino, Jaguar Mk 2, Fiat 500, Fiat 131 Abarth e Nissan Figaro:

> Non voglio aggiungere solo queste auto nel garage. Il garage deve diventare un posto figo, dove puoi navigare dentro. Dovresti cambiare i colori anche alle due cavalli. Dovresti fare in modo di avere una classifica globale. Quindi facciamo che si gioca online, in qualche modo anche da soli, anche non dal computer, così i tuoi punteggi possono andare alla classifica.
>
> Sull'audio non ho ben capito; le cose che prendi in mezzo alla strada non so a cosa servono. Dice: "Oil solo". Abbiamo detto: "Mettiamo un sacco di varie cose". Tutto quello che hai fatto va bene, ma devi migliorarlo drasticamente. Non ho visto la macchina rompersi; il salto va bene, ma deve succedere qualcosa, magari se prendi male si distrugge tutta la macchina.
>
> Oltre a fare tutti questi aggiustamenti, fai 10 cose direttamente per migliorare questa cosa. Considera sempre che noi siamo un'agenzia di siti web ed esperienze web, quindi fai in modo di far avere questa percezione a chi gioca, anche perché giocheranno potenzialmente solo clienti o lead.
>
> Inoltre i siti entrano nel pannello e non si vedono. Facciamo solo una schermata veloce. Ora ci sono un UI e gli screenshot dell'hero o i video, se vuoi, se si può girare.

> Inoltre non è ben chiaro come si fa a giocare insieme: cioè io ho creato una stanza e dopodiché l'ho condivisa. Dall'altro lato sono entrato, però mi dice "Waiting for the creator" e quindi non riesco a partire. Rendi facile anche il gioco tra due persone.
>
> A quel punto dobbiamo capire se con le macchine che abbiamo messo possiamo giocare a 3 persone contemporaneamente. Magari possiamo giocare a 4.

Rifacimento come vero gioco (27 dicembre 2026):

> usando blender, rust, ffmpeg e tuttto quello che riesci anche usando https://github.com/vercel-labs/skills/blob/main/skills%2Ffind-skills%2FSKILL.md (installa se non ce l'abbiamo,
> dovresti migliroare drasticamente https://twobuttons-race.netlify.app/
> facendola diventare un vero gioco, con effetti super realistici e tutto quello che serve per far perdere 2/3 minuti ad un potenziale cliente e vedere quello che sappiamo fare

## Dati del progetto

- **Brand**: Two Buttons (agenzia del committente, sito principale in `sites/2buttons/`)
- **Settore** (`sector` in `sites.json`): `agency`
- **Pubblico / obiettivo**: dimostrazione di 3D interattivo: un gioco di corsa fra due auto nel browser
- **Materiali**: da `sites/2buttons-drive/`: modello `media/mustang.glb` (1,35 MB), livelli del logo
  (`media/layer-*.svg`, `media/logo-two-buttons.svg`), font Gatega, `engine-sound.js` (con mix per auto
  e contesto audio condiviso) ed `effects.js`.
- **Seconda auto**: Mercedes-Benz 300 SL (1954), **modello 3D di Tobias-Pisarovic** (credito richiesto dal
  committente, visibile nel menu del sito). Dal `.blend` originale (16 MB, circa 1,7 milioni di poligoni) con
  Blender 4.0 in modalità batch: modificatori applicati, cruscotto, strumenti e rivestimenti interni tolti, ruote
  separate in quattro nodi `Wheel_FL/FR/BL/BR` con il perno al centro, muso girato verso +X, riduzione a circa
  186 mila triangoli (150 mila carrozzeria, 9 mila per ruota), texture tolte (i materiali li rifà `car.js` per
  nome), compressione Draco con gltf-transform: `media/mercedes-300sl.glb`, 848 KB. Il modello ridotto è stato
  controllato con un render prima di usarlo: la forma regge, non serve un modello più leggero.
- **Pista**: il modello CGTrader mostrato dal committente **non è stato comprato né usato**. La pista è generata
  dal codice (tracciato a spline), con una forma ispirata a quella dell'immagine: ovale con un misto interno.
  Motivi: i materiali di quel modello sono nodi di Blender (non si esportano in glTF), il peso sul web,
  la licenza (il file GLB sul sito sarebbe scaricabile da chiunque) e i dati di gioco (traiettoria, muri,
  traguardo) che comunque andavano costruiti.
- **Terza auto**: Citroën 2CV da `bc3a6784-2cv.FBX` con le texture caricate dal committente (esterno 2048 px, interni e
  gomme 1024 px, in WebP). Convertita con Blender (gruppi Body, Cabin e quattro ruote col perno al centro, muso verso +X),
  compressa con gltf-transform (prima WebP, poi Draco): `media/citroen-2cv.glb`, 732 KB. Tiene la sua livrea originale.
- **Portfolio sugli schermi**: 12 copertine da `sites/2buttons/media/work/`, ridotte a 800×500 in `media/portfolio/`.
- **Informazioni verificate**: colori del logo (blu `#2438d9`, rosso `#ff304f`). Nessun altro dato del brand.

## Concept

- **Idea portante**: due auto, una pista notturna con le luci dello stadio. Contro il computer o in due sulla
  stessa tastiera, a schermo diviso.
- **Partenza**: cinque semafori sul portale del traguardo (e nell'HUD), uno al secondo; si spengono tutti
  insieme dopo una pausa casuale.
- **Pista** (`track-data.js`, `track.js`): 1.814 m, larghezza 13 m, curva più stretta con raggio di 18,7 m,
  almeno 67 m fra tratti vicini (verificato con uno script). Asfalto, cordoli rossi e bianchi nelle curve,
  scacchi del traguardo e caselle della griglia disegnati in uno shader; pozze di luce di 14 torri e fasci dei
  fari delle auto calcolati negli shader di asfalto e prato. Muri con pannelli LED del logo, tribuna con il
  pubblico, alberi, cielo con stelle.
- **Garage** (prima versione, poi sostituita dallo showroom descritto più sotto): prima della gara la camera è in una sala buia fuori dal circuito, con due pedane girevoli,
  fari dall'alto con il cono di luce, pavimento lucido e il logo sulla parete ("Scegli. Accendi. Parti."). Ogni pilota
  sceglie l'auto (Mustang, 300 SL, 2CV) e il colore (sei vernici; la 2CV tiene la sua livrea). Al cambio la pedana fa
  un lampo, esce un po' di fumo e il motore sgasa. Alla partenza la camera vola dal garage alla griglia.
  Il suono del motore segue l'auto: V8 per la Mustang, sei cilindri per la 300 SL, bicilindrico per la 2CV.
- **Audio**: dopo una pausa seguita da "Restart" o "Menu" il contesto audio restava sospeso e la gara successiva
  partiva muta; ora riparte a ogni gara. Nel browser di prova entrambi i motori sono attivi; resta da ascoltare
  su un dispositivo vero.
- **Logo dietro**: su ogni auto il logo intero si vede da dietro (300 SL sul cofano posteriore; Mustang sul pannello
  posteriore, perché lo spoiler copre il cofano).
- **Portali sopra la pista** (`track-ads.js`): otto portali come quello del traguardo, con il logo e frasi grandi in
  italiano: "Prenota una consulenza" (due volte), le frasi del sito principale tradotte ("Crea qualcosa di cui
  parleranno", "Pronto a premere il primo bottone?", "Non guardare. Entra.", "Ogni storia merita il suo mondo") e due
  inventate su richiesta ("Frena tardi. Riparti prima.", "Il tuo sito, a tutto gas"). Dietro, il pannello del logo.
- **Schermi del portfolio**: quattro maxischermi 16:10 a bordo pista che fanno scorrere le copertine di 12 lavori e
  concept del sito principale, con la didascalia "Dal nostro portfolio" o "Concept Two Buttons".
- **Box veri**: sul rettilineo del traguardo il muro destro si apre in una corsia box separata da un muretto. Le insegne
  dei box sono la lista degli sponsor (servizi del sito principale e "Prenota una consulenza"). Nella piazzola gialla
  "BOX / FERMATI QUI" l'auto si ferma e si ripara in 6 s (8 se manca una ruota), con la barra nell'HUD; dare gas
  dopo mezzo secondo interrompe la riparazione.
- **Rampa** sul secondo rettilineo: l'auto salta circa 30 m.
- **Incidenti esagerati**: negli urti forti l'auto rimbalza, va in testacoda, si ribalta e può perdere una ruota per
  6-9 s (che rotola via e poi torna). La carrozzeria si ammacca dove colpisce (deformazione dei vertici) e oltre
  metà danno il cofano fuma. Cadere nel vuoto rimette l'auto in pista 45 m più avanti.
- **Power-up** (`powerups.js`): file di casse lungo la pista; dentro turbo, missile (insegue l'auto davanti),
  scudo (bolla per 8 s), olio (macchia per 22 s) e magnete (attira le casse). Chi è primo trova meno missili e più
  olio. Tasto E (P2: `/`), pulsante sul telefono, X o B sul gamepad. Il computer li usa da solo.
- **Imprevisti** (`hazards.js`): uno alla volta, ogni 20-30 s, annunciato con un banner e segnato in ambra sulla
  minimappa: il ponte dopo la rampa si apre (si passa solo saltando), un tratto ghiacciato, una frana con massi
  che cadono su metà carreggiata, un tratto curvo che sparisce a intermittenza, un tornado che attraversa la pista e
  spinge, fa girare e solleva le auto. Online li decide chi ha creato la stanza.
- **Gioco online** (`net.js`): stanze con un codice di 4 lettere e link d'invito; collegamento diretto WebRTC fra i due
  browser (canale veloce per le posizioni, canale sicuro per gli eventi), con un canale Supabase Realtime per
  presentarsi e come ripiego. Ogni browser comanda la propria auto; l'altra è interpolata 110 ms indietro.
  Il pulsante "Online" compare solo quando `net-config.js` ha URL e chiave (vedi "Non fatto").
- **Auto** (`car.js`): P1 parte con la Mustang (blu), P2 o il computer con la Mercedes 300 SL (rossa). Ogni GLB è caricato
  una volta e clonato; logo su portiere e cofano, ruote che girano e sterzano, fari e fanali (più forti in
  frenata), fiamme agli scarichi, ombra morbida. Ogni voce di `MODELS` dichiara misure, nodi delle ruote,
  materiali da sostituire, fari e scarichi.
- **Fisica** (`car-sim.js`): cambio automatico a cinque marce, freno, retromarcia, boost; sterzo limitato
  dall'aderenza (sottosterzo, stridio e fumo oltre il limite); erba che rallenta; muri e urti fra le auto
  risolti a 120 Hz.
- **Computer**: segue una traiettoria verso l'interno delle curve, frena in base alla curvatura che vede
  arrivare, schiva l'auto davanti, usa il boost sui rettilinei. Tre livelli. In Node, da solo: circa 56 s al
  giro (facile), 53 s (normale), 52 s (difficile), senza toccare i muri.
- **Comandi**: un giocatore WASD o frecce, Shift boost, E oggetto, R reset, C camera, Esc pausa. Due giocatori: P1 WASD
  + Shift sinistro + R; P2 frecce + Shift destro + Invio. Gamepad: uno per pilota. Telefono: pulsanti a
  sfioramento (solo contro il computer).
- **Camere**: garage nel menu, poi volo fino alla griglia; in gara inseguimento, lontana e cofano (tasto C o
  pulsante in alto).
- **Call to action**: no.

### Showroom, classifica mondiale, oggetti, distruzione (dicembre 2026)

- **Showroom** (`garage.js`): sala circolare in cui si cammina. Otto pedane in cerchio (Mustang, 300 SL, 2CV,
  Maggiolino, Fiat 500, Fiat 131 Abarth, Figaro, Jaguar Mk 2), anelli di luce, un faro che segue la pedana scelta,
  pavimento con il logo, emblema sospeso e sette schermi del portfolio fra le pedane. Si gira con le frecce, con i
  pulsanti della scheda, trascinando o toccando un'auto; "Pick" la assegna al pilota attivo (slot P1/P2).
- **Nuove auto** (`car.js`): convertite da FBX con Blender (ruote separate, materiali unificati, Draco).
  Ogni auto ha logo su portiere, cofano e retro, fari, fanali e suono del motore in base ai cilindri.
- **2CV colorabile**: la livrea originale resta disponibile ("Original"); con un'altra vernice uno shader sostituisce
  solo le zone rosse della texture e tiene parafanghi neri, cromature e dettagli.
- **Oggetti** (`powerups.js`): undici, con icona, nome e una riga che spiega cosa fanno, mostrati in grande quando li
  prendi e nell'HUD con il tasto da premere; legenda completa nel menu.

  | oggetto | effetto |
  |---|---|
  | Turbo | grande spinta di velocità |
  | Nitro x3 | tre spinte brevi |
  | Missile | insegue l'auto davanti |
  | Firewall | scudo, blocca ogni colpo per 8 s |
  | Oil slick | macchia d'olio dietro di te |
  | Bug bomb | mina che lampeggia ed esplode |
  | Magnet | ti tira verso l'auto davanti |
  | Jump | salto sul posto |
  | Hotfix | riparazione istantanea |
  | Ghost mode | 6 s senza urti |
  | Lag spike | rallenta l'avversario per 3 s |

- **Distruzione**: atterraggio storto e violento, impatto verticale molto forte o danni al 100 % fanno esplodere
  l'auto: quattro ruote volano via, pezzi di carrozzeria, scocca bruciata che resta sul tetto. Dopo 3 s l'auto
  riparte poco più avanti, riparata. In volo si può inclinare l'auto con lo sterzo: chi esagera si distrugge.
  Barra dei danni nell'HUD, fuoco e fumo oltre il 78 %.
- **Classifica mondiale** (`leaderboard.js`): a fine gara il miglior giro si invia con un nome (contro il computer,
  anche da telefono). Supabase, progetto `twobuttons-race`: tabella `scores` (vincoli su nome, tempi, auto),
  RLS con sola lettura e inserimento per `anon`, trigger che limita a 5 invii al minuto per nome, vista
  `leaderboard` (miglior giro per nome). Pulsante "World leaderboard" nel menu.
- **Schermi del portfolio** (`track-ads.js`): ogni schermo è una finestra del browser (pallini, barra dell'indirizzo)
  con lo screenshot dell'hero del sito, cambio secco ogni 3,6 s e didascalia ("Dal nostro portfolio" o "Concept
  Two Buttons"). Gli screenshot dei concept (`media/portfolio/hero-*.webp`) sono presi dai siti di questa repo.

**Dieci migliorie in più** (`extras.js` e `main.js`):

1. Showroom navigabile con schermi del portfolio (sopra).
2. Screenshot degli hero dei siti in cornice da browser, leggibili.
3. Classifica mondiale e pulsante "Share" (condivisione nativa o copia del link).
4. Auto fantasma del giro migliore (salvata nel browser), con distacco al traguardo di ogni giro.
5. Photo mode (tasto F o pulsante): HUD nascosto, camera libera, salvataggio JPEG con il logo.
6. Dodici traguardi (primo posto, salto, auto distrutta, giro pulito, giro in classifica…) con notifica.
7. Linee di velocità ai bordi dello schermo oltre i 150 km/h e durante il turbo.
8. Sterzo con l'inclinazione del telefono (pulsante "Tilt").
9. Qualità adattiva: la risoluzione segue il tempo di frame.
10. Banner di sorpasso e distacco sul giro; scheda "A Two Buttons web experience" nel loader, nel menu e nei risultati.

### Gioco online da 2 a 4 e griglia da quattro auto (dicembre 2026)

- **Perché si restava a "Waiting for the creator"**: la stanza aveva un creatore fisso. Sul telefono, cambiando app per
  mandare il link, la pagina del creatore usciva dalla stanza (evento `pagehide`) o veniva ricaricata e rientrava come
  ospite: due ospiti e nessun creatore, quindi nessuno poteva partire.
- **Stanza simmetrica** (`net.js`): non c'è più un creatore da aspettare. Chi è entrato per primo fa da host (compone la
  griglia), se esce il ruolo passa al successivo; **chiunque** può premere "Start race". L'identità nella stanza resta
  la stessa se la pagina si ricarica; cambiare app non fa più uscire dalla stanza; al ritorno in primo piano il
  collegamento si riapre subito.
- **Invito in un tocco**: "Invite friends" apre la condivisione del telefono (WhatsApp, Messaggi…) o copia il link sul
  computer. Chi apre il link entra **subito** nella stanza, senza codici da scrivere.
- **Lobby**: codice grande, quattro posti con nome, colore e auto di ciascuno (i posti liberi restano tratteggiati),
  campo per il proprio nome, stato del collegamento. Nello showroom le auto scelte dagli altri hanno il loro nome.
- **Fino a 4 giocatori**: rete a maglia WebRTC (ogni coppia collegata direttamente, al massimo 6 collegamenti), con il
  canale Supabase come ripiego. Ogni browser comanda la propria auto; le altre sono interpolate 110 ms indietro.
- **Griglia da quattro** su due file sfalsate; fari e fanali di tutte e quattro le auto illuminano l'asfalto.
- **Contro il computer da 1 a 3 avversari** (scelta "Rivals" nel menu): gli avversari in più prendono auto e colori
  diversi da quelli già in griglia. L'IA schiva l'auto più vicina davanti.
- **Due giocatori sulla stessa tastiera** resta a due (schermo diviso).

### Due bottoni, cinque mondi (27 dicembre 2026)

**L'idea.** Il nome dell'agenzia diventa la regola del gioco. Due volte a giro, sotto un portale, l'asfalto ha due bottoni:
rosso a sinistra, blu a destra. Chi ci passa sopra cambia il mondo per tutti: un'onda parte dal bottone e ridisegna cielo,
luce, meteo, aderenza e riflessi. Il rosso dà un turbo di 1,3 s, il blu riempie il boost e ripara un terzo dei danni.

| mondo | cartello | cosa cambia |
|---|---|---|
| Night | NOTTE | fari di pista, asfalto umido |
| Sunset | TRAMONTO | sole basso, foschia, asfalto asciutto |
| Storm | TEMPESTA | pioggia, lampi e tuoni, pista allagata |
| Winter | AURORA | neve, aurora boreale, meno aderenza |
| Blueprint | CODICE | la pista in filo di ferro, con draw call, triangoli e particelle veri a schermo |

**Il percorso di chi arriva** (2-3 minuti): dietro al menu corre una gara vera con camere televisive e mondi che cambiano;
bottone rosso *Race now* = subito in griglia (3 rivali, 3 giri, circa due minuti e mezzo), bottone blu *Garage* = tutte le
scelte di prima. All'arrivo rallentatore, voto di stile da D a S e *What just ran in your browser*: numeri misurati in
quella gara, non scritti a mano.

**Guida.** Derapata su `Spazio` (telefono: *Drift*, gamepad: dorsali): più dura più carica, scintille blu e poi rosse, al
rilascio parte il turbo. Scia dietro le altre auto. Punti stile con combo fino a x5 per derapate, sorpassi, salti, bottoni e
giri puliti. I rivali hanno un elastico (da -10% a +16%). Sul telefono l'auto accelera da sola (si toglie da Settings).

**Come è fatto.** Tutto in tempo reale, nessun video.

| strumento | cosa produce |
|---|---|
| Blender (bpy, `tools/2buttons-race/blender/`) | tribune, box, portali, torri, alberi, skyline con luce precalcolata; copertina in Cycles (`keyart.py`) |
| Rust → WebAssembly (`tools/2buttons-race/rust/`) | simulazione di 6000 particelle in 31 KB: fumo, scintille, detriti, spruzzi, fiamme |
| Three.js (`fx/pipeline.js`, `fx/surface.js`) | HDR con antialias, riflessi planari sul bagnato, mosso per pixel, bloom, raggi di luce, gocce sull'obiettivo |
| ffmpeg | trailer `media/trailer.mp4`, montato da fotogrammi del gioco |

**Prestazioni.** In automatico la risoluzione segue la fluidità; se non basta si tolgono gli effetti a gradini (`setDetail`
in `main.js`). Sul telefono niente riflessi planari né mosso. Gli shader dei mondi sono uno solo: cambiare mondo non
ricompila niente. Fotogramma tipico in gara: 500-850 draw call, 1,2-2,5 milioni di triangoli contando tutti i passaggi.

Per ricreare il motore delle particelle: `tools/2buttons-race/rust/build.sh`.
Trailer: `tools/2buttons-race/trailer-riprese.js` (una ripresa per volta, fotogrammi in cartelle s1…s5), poi `trailer.sh`.
Copertina: `python tools/2buttons-race/blender/keyart.py mustang-senza-draco.glb uscita.png` (bpy da pip non legge Draco: il GLB
va prima decompresso, per esempio con gltf-transform).

## Colonna sonora e font dell'interfaccia

Richiesta del committente: «In primis, devi cambiare questa musica di sfondo che è bruttissima. Poi metti Full Start come font
di base per il menu, non per i titoli; va bene nella piattaforma.»

- La "musica" del garage era il minimo dei motori delle auto in esposizione: ora nel garage i motori tacciono (si sentono
  solo nella sgasata dopo un cambio d'auto o di colore) e suona un brano strumentale synthwave generato con ElevenLabs Music,
  chiuso ad anello con una dissolvenza incrociata di 2 s. In gara scende sotto i motori con un filtro passa-basso.
- "Full Start" è stato letto come **Press Start 2P** (font pixel da sala giochi, licenza OFL in `fonts/`): è il font di base
  di menu, pulsanti e HUD; i titoli restano in Gatega.

## Dieci migliorie di UI/UX

Richiesta del committente: «Vedi tu altre 10 migliorie al meglio possibile.» e poi «Do all 10».

1. **Partenza da regista**: tendina con il logo tra menu e gara, poi una ripresa bassa davanti alla griglia che vola
   ad arco fino alla camera di inseguimento (3,4 s).
2. **Testi del menu** riscritti: titolo «Pick a car. Own the track.» e una riga che spiega i tre modi di gioco.
3. **Pulsante Start sempre visibile**: barra fissa in fondo al pannello, anche su mobile.
4. **Menu più corto**: tasti e oggetti dentro «How to play», chiuso di default; scelte più compatte.
5. **Showroom più leggibile**: etichetta YOU/CPU più bassa e pannello col nome più alto, non si sovrappongono più.
6. **HUD da gara**: posizione «1st/4», distacco dall'auto davanti o di vantaggio, giro migliore, arco dei giri motore
   con zona rossa, scritta «Boost» sulla barra, avviso rosso dell'ultimo giro.
7. **Suoni dell'interfaccia e vibrazione**: clic, scelta, passaggio d'auto, avvisi e arrivo sintetizzati sullo stesso
   contesto audio; vibrazione su telefono e sul gamepad negli urti, nel turbo, negli oggetti e all'arrivo.
8. **Gamepad anche nei menu**: croce o levetta per muoversi, A per scegliere, B per tornare, LB/RB per il colore,
   Start per partire e per la pausa.
9. **Fine gara**: podio dei primi tre, coriandoli se vinci, «Rematch» e «Watch replay»: gli ultimi 9 s rivisti con
   camere TV a bordo pista.
10. **Impostazioni**: volume di musica ed effetti, qualità grafica (bassa, automatica, alta), vibrazione; auto, colore,
    giri, avversari e livello restano salvati tra una visita e l'altra («Forget my choices» li cancella).

## Menu a passi

Richiesta del committente: «Devi migliorare nettamente le impostazioni iniziali. Nella scelta dell'auto devi gestire una
cosa alla volta: dopodiché si va avanti. La finestra a sinistra non va bene, devi fare qualcosa di più simile a un gioco:
tre finestre grandi dove scegliere l'auto e il tipo di gara, con una UX perfetta.»

Il pannello a sinistra è diventato un percorso in tre passi a tutto schermo, con l'indicatore 1 · 2 · 3 in alto
(si torna a un passo già fatto con un clic):

1. **Modalità**: tre schede grandi (Vs computer, Two players, Online); un clic sceglie e porta avanti.
2. **Auto**: lo showroom 3D resta libero al centro, sotto c'è la scheda con nome, dati e colore. L'auto in primo piano è
   l'anteprima, con il colore scelto. In due giocatori sceglie prima P1, poi P2. Le auto del computer si sorteggiano al
   via, tutte diverse dalla tua.
3. **Gara**: tre pannelli grandi (giri, avversari, livello del computer); in due giocatori al posto di avversari e livello
   ci sono i comandi, online la stanza. Sopra, il riepilogo delle scelte; sotto, Back e Start race.

Comandi: frecce per spostarsi tra le scelte (nel passo dell'auto per cambiare auto), Invio per confermare, Esc per tornare
indietro; gamepad con croce o levetta, A, B, LB/RB per il colore e Start. Dopo una gara il menu riapre il passo 3.

## Deroghe alle regole generali (gioco tecnico)

- **Niente video Higgsfield, nessuno scroll**: è un gioco a schermo intero.
- **Non in Lab**: `"lab": false` in `sites.json`.
- **`scripts/test-sites.mjs`** segna FAIL solo perché chiede almeno un ScrollTrigger (`triggers ≥ 1`): qui non c'è
  scroll. Gli altri controlli passano su desktop e mobile: stato 200, canvas WebGL, GSAP, zero errori in console.

## Non fatto

- **Cadillac Eldorado** (`cadillac_el_dorado.skp`): è un file SketchUp 2018, che qui (Linux) non si può aprire.
  Serve esportato da SketchUp in FBX, OBJ, DAE o glTF.

- **Gioco online in produzione**: provato in locale (due schede con `?net=local`: collegamento diretto WebRTC, gara
  sincronizzata). Il canale Supabase usa il progetto `twobuttons-race` (Francoforte, piano gratuito; tabella `scores` e vista `leaderboard` per la classifica),
  configurato in `net-config.js`. Da questo ambiente l'host Supabase è bloccato: la connessione reale va provata dal vivo
  con due dispositivi.

- **Classifica dal vivo**: provata con il server Supabase simulato nel browser di prova e con inserimenti SQL
  (annullati) sul progetto; da qui l'host non è raggiungibile, l'invio reale va provato dal sito pubblicato.
- **Call to action con contatto**: la scheda dell'agenzia non ha un link, perché nella repo non c'è un indirizzo di
  contatto di Two Buttons: va fornito dal committente.

## Struttura

| file | contenuto |
|---|---|
| `track-data.js` | tracciato (punti di controllo, spline, campioni a 2 m, curvatura), ricerca della posizione sulla pista |
| `track.js` | pista 3D: asfalto, prato, muri, portale con i semafori, tribuna, torri, alberi, cielo, ambiente per i riflessi |
| `gameplay.js` | bottoni in pista e portali, scia, punti stile, segni ed effetti a terra |
| `worlds.js` | i cinque mondi: cielo, luci, meteo, riflessi, transizione a onda |
| `scenery.js` | scenografia dal kit Blender: tribune, pubblico, alberi, reti, cartelli |
| `fx/` | `globals.js` stato condiviso degli shader, `surface.js` asfalto e prato, `pipeline.js` resa e post, `particles.js` particelle (WASM) e meteo |
| `track-ads.js` | portali con le frasi, schermi del portfolio, box e piazzola della corsia box |
| `garage.js` | showroom del menu: otto pedane, faro, schermi del portfolio, camera e navigazione |
| `powerups.js` | casse e undici oggetti (missili, mine, scudo, fantasma, …) |
| `leaderboard.js` | classifica mondiale su Supabase (lettura e invio) |
| `extras.js` | auto fantasma, traguardi, inclinazione, qualità adattiva, foto |
| `hazards.js` | imprevisti della pista |
| `net.js`, `net-config.js` | gioco online da 2 a 4: stanza simmetrica, segnalazione, rete WebRTC a maglia |
| `car.js` | auto 3D da GLB (cloni con materiali propri), logo, ruote, luci, fiamme, ammaccature, ruota persa |
| `car-sim.js` | fisica (anche verticale: rampa, salti, ribaltamenti), urti, pilota automatico |
| `main.js` | menu, partenza, giri e classifica, comandi, camere, schermo diviso, HUD, minimappa, suono |
| `engine-sound.js`, `effects.js` | da `2buttons-drive`, con mix per auto |
| `ux.js` | suoni dell'interfaccia, vibrazione, registrazione del replay, coriandoli, scelte e impostazioni salvate |
| `music.js`, `media/audio/soundtrack.mp3` | colonna sonora in loop (ElevenLabs Music, strumentale, 86 s): piena nel garage, bassa e filtrata in gara |

## Checklist

- [x] Scena Three.js con camera movement (ripresa aerea, transizione, tre camere di gara)
- [x] Illuminazione dinamica (torri, fari delle auto sull'asfalto, fanali in frenata)
- [x] Effetti particellari (fumo delle gomme, fiamme)
- [x] Microinterazioni (semafori, banner, boost, vibrazione su telefono negli urti)
- [x] Zero errori in console (prove automatiche: menu, contro il computer, due giocatori, telefono, arrivo, muri)
- [x] Screenshot desktop, due giocatori e mobile controllati
- [ ] 60 FPS da verificare su dispositivi veri (le prove automatiche girano senza GPU)
- [ ] Suono di due motori insieme da ascoltare su un dispositivo vero

## Stato e note

- **Rifacimento «Due bottoni, cinque mondi»**: in produzione dal 27 dicembre 2026, deploy `6b30dd6eab467c415b0bb978` (codice sul branch `vm/gifted-franklin-qtdg10`). Per tornare indietro: ripristinare su Netlify il deploy precedente `6b22f1ce192bb4229b82bf38`.
- Prove automatiche del rifacimento: gara intera su desktop e telefono verticale, telefono orizzontale e due giocatori a tratti, cinque mondi; nessun errore in console. Fluidità, audio e gara online tra due dispositivi **non** provati (qui niente scheda video né altoparlanti).
- Stato: pubblicato su Netlify (progetto `twobuttons-race`, `noindex`), deploy `6b21be92` ready (showroom, otto auto, classifica mondiale).
- URL: https://twobuttons-race.netlify.app
- Partenza fluida: le fiammate dagli scarichi non hanno più una luce puntiforme per auto. Al via le auto della griglia
  cambiavano il numero di luci e three.js ricompilava gli shader di tutta la scena (39 programmi nello stesso momento).
  In più shader e texture si preparano in anticipo nel garage e, dietro la tendina, al via.
