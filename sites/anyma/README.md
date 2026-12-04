# ANYMA — ÆDEN, il segnale che diventa mondo

## Prompt del progetto

> https://www.anyma.com/
>
> dobbiamo rifare questo alto livello, niente higgsfield, solo web/colori/gsap/threejs se serve

### Seconda richiesta (04/12/2026)

> Arricchiscilo, metti i brani che sono su Spotify e falli ascoltare direttamente dal sito. Crea una specie di mini modal sotto
> che ti permette di ascoltarli. Metti una musica di sottofondo e arricchisci un po'.

### Terza richiesta (04/12/2026)

> ovviamente deve essere in inglese e devi Eliminare tutto quello che è superfluo rispetto alle animazioni.
>
> Inoltre devi fare un'area in cui collegare tutti i social. Cerca lì e poi collegali.

- **Lingua**: tutto il testo visibile del sito è in inglese (`lang="en"`, nota concept compresa). Commenti nel codice e README restano in italiano (CLAUDE.md).
- **Tolto il superfluo**: i paragrafi descrittivi di Genesys, Sphere e ÆDEN, il kicker "Anyma presents", la riga dei past show sold out,
  i pulsanti Spotify / Apple Music / YouTube della scena Listen (ora c'è il player), la nota a piè del player, indice e nome della scena nel meter.
  Restano: titoli delle scene, date con biglietti, brani, area social, Shop e Sign up.
- **Area social** (scena finale, voce "Follow" nel menu): i canali collegati dal sito ufficiale (letto di nuovo il 04/12/2026, header e footer di
  home, `/tour`, `/sphere`): Instagram @anyma, TikTok @anyma, YouTube @anyma_ofc, X @anyma_eva, Spotify, Apple Music, Linktree.
  SoundCloud `soundcloud.com/anyma_music` aggiunto su conferma del committente (non è collegato da anyma.com). Facebook non aggiunto: nessun profilo verificato.

### Quarta richiesta (04/12/2026)

> fai 1, 2 e 3 — ma prima aggiorna i loghi

(1 = scena che reagisce alla musica, 2 = inclinazione del telefono, 3 = città cliccabili sul globo; con tre immagini allegate:
logo ANYMA in due versioni e logo ÆDEN.)

- **Loghi**: dal PNG trasparente 1500×282 (ANYMA) e dal PNG 447×447 (ÆDEN, ingrandito ×6 e ammorbidito prima della traccia) si ricava
  un SVG con una `path` per lettera (potrace). Copie in `media/logo-anyma.svg` e `media/logo-aeden.svg`; nella pagina sono inline:
  marchio nel menu, apertura (ANYMA presents ÆDEN), scena ÆDEN, finale. Le lettere salgono una per volta quando entra la scena.
- **1. Scena che reagisce alla colonna sonora**: l'analizzatore Web Audio dà tre bande (bassi 30–180 Hz, medi 250–2000 Hz, alti 4–12 kHz);
  conta lo scarto dalla media recente, così si vedono i colpi: bassi → nucleo e alone, medi → anelli e cupola LED, alti → luce e dimensione
  delle particelle. Il player Spotify non può essere analizzato (audio in un iframe di un altro dominio).
- **2. Inclinazione del telefono**: su touch la camera segue `deviceorientation` come segue il mouse su desktop; su iOS il permesso
  si chiede al primo tocco; la posizione di riposo si ricentra piano. Esclusa con `prefers-reduced-motion`.
- **3. Città cliccabili sul globo**: passaggio del mouse o tocco su un marcatore accende la riga della data e apre un'etichetta agganciata
  al marcatore (data, città, pulsante Tickets col link reale), che passa a sinistra vicino al bordo.

### Quinta richiesta (04/12/2026)

> Secondo me devi fare un loading figo, poi devi far premere l'ingresso e mettere dei suoni. Devi aggiungere tutti i suoni ai click e cose del genere.

- **Caricamento** (`js/gate.js`, al posto del loader del motore): il logo ANYMA in contorno si riempie di luce dal basso e un anello di 120 tacche
  LED si accende con l'avanzamento reale della costruzione della scena (durata minima 2,2 s). Una riga mono dà percentuale e fase
  ("Receiving the signal", "Building the Sphere", "Growing ÆDEN", "Mapping the world tour").
- **Ingresso**: a caricamento finito compare **Enter** (pulsante tondo con due onde che si allargano) e "Enter without sound".
  Enter è il gesto che i browser chiedono per l'audio: parte la colonna sonora con un effetto di salita e colpo, l'anello accelera,
  lampo bianco, il velo si apre e solo allora partono l'intro 3D e le lettere del logo. Fino a Enter lo scroll è bloccato.
  Nei test automatici (`navigator.webdriver`) si entra da soli e senza suono, così gli script di verifica restano validi.
- **Suoni dell'interfaccia** (`sfx` in `js/score.js`, tutti sintetizzati, bus separato con riverbero corto): passaggio su link e pulsanti,
  clic, apertura e chiusura del player, scelta di un brano, salto dal menu, città sul globo, goccia sul nucleo, cambio di scena,
  interruttore del suono, ingresso. Seguono l'interruttore Sound; con un brano Spotify in riproduzione suonano più piano.

### Sesta richiesta (04/12/2026)

> Possiamo fare altro. La parte della sfera la devi rendere più reale: falla vedere da lontano, la grande sfera, e poi praticamente facciamo che con lo scroll tu entri dentro e a quel punto si apre l'occhio.
>
> Dedica molto più tempo alla credibilità della sfera. L'idea è di farla vedere proprio da lontano: la grande sfera, Las Vegas, magari metti delle scritte; quando scrolli entri dentro la sfera e a quel punto si apre l'occhio. L'occhio lo vedi anche da lontano, oppure mi metti la scritta "anima" fuori alla sfera, poi entri e fai vedere l'occhio.

La scena Sphere è stata rifatta da capo e allungata (scroll da 140 a 260 vh). Tutto è procedurale, senza foto né video.

- **Uscita** (`main.js`): dal nucleo di Genesys la camera arretra e attraversa lo schermo dall'interno (lampo e suono `warp`).
  Si scopre di essere stati dentro la Sphere.
- **Da lontano** (`js/vegas.js`): un'inquadratura da drone a circa un chilometro. Si vedono:
  - la Sphere a scala reale (raggio 12 unità = 78 m, tagliata dal suolo al 71% dell'altezza come l'edificio vero);
  - la valle con la griglia di lampioni al sodio e il tappeto di luci minute;
  - la Strip alle spalle, fatta di resort a gruppi di torri con finestre, corone luminose e luci rosse sui tetti;
  - il traffico (fari bianchi e luci rosse a plotoni);
  - le montagne a ovest e un fascio di luce verticale nel cielo;
  - la foschia calda dell'inquinamento luminoso.

  La Sphere illumina il piazzale e le facciate che la guardano.
- **Il guscio LED**: si vedono i singoli punti LED con il loro spazio scuro, ma solo da vicino; da lontano si fondono nella loro luce media.
  I LED si scuriscono verso il bordo apparente, perché sono direzionali.
  Il contenuto è la scritta **ANYMA**, il logo ufficiale preso dal SVG della pagina, che scorre attorno alla sfera su un fondo di metallo liquido.
- **Scritte**: le coordinate della Sphere (36.1208° N · 115.1622° W, dato geografico pubblico), il titolo "Sphere, Las Vegas"
  e "12 nights · 27.12.2024 – 02.03.2025" (dal sito ufficiale, pagina `/spherelasvegas`).
- **Avvicinamento**: lo schermo cambia contenuto a blocchi, come uno schermo vero. Al posto della scritta compare un occhio
  socchiuso che si apre mentre la camera arriva. Da vicino si vedono i LED uno per uno, poi la camera passa attraverso il guscio
  (lampo e suono).
- **Dentro** (`js/crowd.js`, `js/dome.js`):
  - gradinate a 27° e una pista con circa 9.000 spettatori (circa 4.000 su telefono), disegnati come sagome in controluce;
    qualcuno filma con il telefono, qualcuno alza il braccio a tempo;
  - il palco con una linea LED;
  - lo schermo interno ad alta densità come il 16K vero, quindi senza pixel visibili dalle gradinate;
  - l'occhio realistico: sclera con capillari e angoli rosati, iride a fibre con collaretto e anello limbare, riflessi umidi,
    ombra della palpebra, sguardo che si muove;
  - poi, come prima, la pupilla che si dilata in un tunnel e lo schermo che si spegne cella per cella.

  La polvere di particelle si attenua per lasciare spazio a schermo e pubblico.

### Settima richiesta (04/12/2026)

> Altra cosa che puoi fare è che, quando crei il mondo, le date selezionate appaiono in un altro colore con uno sfondo. Si deve creare una freccia che arriva direttamente alla città. Il mappamondo deve dare l'idea di mondo, con gli stati e i continenti ben divisi, sempre in ottica di punti.
>
> [screenshot del pannello Spotify] Questa parte di apertura di Spotify non mi piace con lo scrolling. Trova una situazione un po' più figa, vedi tu; però non va bene così.
>
> [screenshot della hero con SCROLL] La scritta scroll la devi togliere. Fai una freccia sotto, diciamo, quasi sul bottom, che indica che devi scrollare al massimo.
>
> Poi mi devi dare la possibilità, secondo me, di avere qualche effetto sulle singole lettere: se ci passo col mouse magari diventa particellare, non lo so, vedi tu comunque qualcosa che sia figo.

- **Globo a punti con stati e continenti** (`js/world-dots.js`, `js/field.js`):
  - le particelle del globo si dispongono su una maschera delle terre emerse ricavata dai confini dei paesi di
    **Natural Earth 1:50m** (pubblico dominio, pacchetto `world-atlas`);
  - griglia a file di latitudine con passo 0,75° (17.370 punti di terra, 168 paesi, Antartide esclusa);
  - lungo i confini i punti si spengono, così ogni stato resta separato da un filo scuro;
  - i paesi confinanti hanno toni di blu diversi;
  - l'emisfero nascosto si spegne quasi del tutto;
  - durante il tour il frutto di cromo si riduce a un piccolo nucleo al centro, per lasciar leggere i continenti.

  La maschera è un file statico (bitset in base64, ~19 KB). Si rigenera con `scripts/anyma-world-dots.mjs`, la cui intestazione
  spiega come; le dipendenze servono solo lì, non al sito.
- **Data scelta**: la riga attiva si riempie di una pillola blu che si srotola da sinistra, con il testo scuro.
- **Freccia** (SVG sopra la scena, in `main.js`):
  - una curva parte dal bordo destro della riga e arriva sulla città del globo;
  - si disegna a ogni cambio di data, termina con una punta e con un anello che pulsa sulla città;
  - segue il globo mentre gira e compare solo a globo formato;
  - su telefono sale lungo il margine destro fino al globo, sopra all'elenco.

  Passando con il mouse (o il dito) su una riga, il globo gira verso quella città.
- **Player Spotify senza scorrimento verticale** (`js/player.js`):
  - il pannello è una scheda compatta che si apre dal pulsante del player con una maschera (`clip-path`);
  - il contenuto entra a scalare;
  - sotto al player ufficiale, brani e album sono un **binario orizzontale di schede** con aggancio, frecce
    avanti e indietro e un indicatore di posizione;
  - si scorre con il trackpad, con la rotella (verticale → orizzontale), trascinando col mouse o col dito;
  - la scheda del brano in ascolto è piena di blu, con l'equalizzatore, e si porta al centro quando si sceglie un brano.
- **Freccia di scroll**: al posto della scritta "Scroll", in basso al centro, una linea su cui scorre un tratto blu verso una
  punta che respira.
- **Lettere che si sgretolano** (`js/letters.js`), sui loghi ANYMA (hero e finale) e ÆDEN:
  - passando con il mouse, la lettera si scompone nei punti che la formano, campionati dal suo stesso tracciato SVG;
  - i punti fuggono dal puntatore (i più veloci si accendono di blu) e tornano al loro posto con una molla;
  - poi torna la lettera vettoriale;
  - **variante touch**: lo stesso effetto passando con il dito sulle lettere, senza bloccare lo scroll;
  - suono `dust` (fruscio di sabbia e un granello cristallino);
  - disattivato con riduzione del movimento.

### Ottava richiesta (04/12/2026)

> Tutto molto bello. L'unica cosa è: da mobile l'audio lo sento distorto. Non ho provato da desktop.
>
> Quando muovi le lettere, non mi piace il fatto che ricompaiano; devi fare in modo che la scritta da particellare si riformi normale al posto suo. Non può scomparire e riapparire all'improvviso.

- **Audio su telefono** (`js/score.js`). La misura in uscita non mostra saturazione digitale: picco massimo 0,73, mai a 1.
  Le cause probabili sono due:
  - i bassi profondi (cassa e basso sotto i 60 Hz), che l'altoparlante del telefono non riproduce e distorce;
  - la CPU contesa con la scena 3D.

  Su dispositivi touch c'è ora un profilo leggero:
  - buffer audio più ampi (`latencyHint: 'playback'`) e note programmate 0,3 s in anticipo invece di 0,12;
  - riverberi più corti (1,8 s e 0,9 s invece di 3,2 s);
  - passa-alto a 70 Hz e −9 dB sotto i 160 Hz;
  - volume generale 0,6.

  Per tutti, in coda alla catena, c'è un tetto morbido (lineare fino a 0,7, mai oltre 0,95) e un filtro anti-rombo a 35 Hz.
  Picchi misurati: desktop invariato (~0,72), telefono ~0,5.
- **Lettere**: niente più sparizioni e ricomparse.
  - Allo sgretolamento i punti coprono la lettera e il tracciato vettoriale sfuma sotto di loro.
  - Al ritorno i punti si raccolgono, crescono fino a toccarsi e formano la lettera piena al suo posto.
  - Poi il tracciato riaffiora in dissolvenza mentre i punti svaniscono sopra di lui.
  - Se il puntatore torna mentre la lettera si sta ricomponendo, i punti ripartono da dove sono.

### Nona richiesta (04/12/2026)

> L'audio ora è pulito, nessuna distorsione
>
> Ora devi mettere gli audio quando vai sui tasti. Sui social ci dovrebbe essere un'animazione anche nella seconda parte, quando viene creata quella specie di palla deformata. Se ci passo col mouse si dovrebbe deformare di più e dovrebbe fare un effetto audio.
>
> In più, su tutti i micro punti, quindi canzoni, dovresti farlo in quel modo.

- **Tasti**: il suono di passaggio era un tick a 3,2 kHz quasi impercettibile. Ora è un "blip" vetroso più presente,
  su tutti i link e pulsanti.
- **Palla di metallo liquido** (scene ÆDEN e Listen; `js/nucleus.js`, `main.js`):
  - sotto il mouse si forma un rigonfiamento largo e il metallo ribolle attorno al punto;
  - muovendosi sopra la palla, tutta la superficie si agita (`uStir`, che si calma da sola in un paio di secondi);
  - suono `blob`: un "bloop" liquido intonato sulla pentatonica, più acuto in alto sulla palla e più agitato se il mouse corre;
  - variante touch: il dito che scorre sopra la palla fa lo stesso, senza bloccare lo scroll; il tocco crea l'onda come prima.
- **Brani** (lista Listen e schede del player):
  - ogni brano ha una nota della pentatonica di La minore, la stessa scala della colonna sonora: passando in fila si suona
    una melodia;
  - nella scena Listen la nota fa partire un'onda sulla palla, ogni brano da un lato diverso;
  - micro-animazioni: numero e titolo scivolano, il tasto play fa un battito e un anello che si allarga;
  - su telefono la nota parte al tocco.
- **Social**:
  - ogni scheda ha la sua nota;
  - al passaggio (al tocco su telefono) la luce sale dal basso come un livello, una linea di scansione attraversa la scheda,
    nome e account si alzano, la freccia vola via e rientra dall'angolo opposto.

Con riduzione del movimento le animazioni si fermano; i suoni restano legati all'interruttore del suono.

### Decima richiesta (04/12/2026)

> Fai reagire anche il punto di luce sopra la scritta finale

Il punto di luce finale è uno sprite luminoso più tutte le particelle del sito raccolte in un nucleo di pochi decimi di unità
(`js/field.js`, fase 5).

- **Passaggio** (mouse, o dito che scorre):
  - il punto si gonfia e respira, il nucleo si apre a nebulosa (`uBurst`);
  - le particelle vicine al puntatore vengono spinte via (`uPush`);
  - suoni `spark` (luccichio che sale) all'ingresso e `twinkle` (note alte della pentatonica, più acute in alto)
    muovendosi sopra.
- **Clic o tocco**: un'esplosione di luce che si richiude da sola in qualche secondo, con il suono `bloom`
  (colpo grave, soffio e accordo di La minore).

A riposo il codice in più non viene eseguito: le uniform valgono zero.

### Undicesima richiesta (04/12/2026)

> No, deve reagire anche il primo tasto al sound, quindi enter.

> Poi la musica va abbassata. Deve essere solo di sottofondo, o magari mettiamo un regolatore di volume.
>
> Mettiamo anche la possibilità di sentire solo i suoni, che devono essere belli definiti. Quindi con musica più bassa e suoni più alti. Fai una specie di tasti così.

**Tasto Enter** (`js/gate.js`, `style.css`):
- al passaggio del mouse, o con il fuoco da tastiera, un'onda di luce gira sull'anello di LED e le pulsazioni del tasto accelerano;
- suona `arm`: un soffio che sale e un La che si apre;
- anche "Effects only" ed "Enter without sound" hanno il loro suono di passaggio.
- Limite dei browser: nessuna pagina può suonare prima del primo gesto dell'utente (clic, tocco o tasto), e il passaggio del mouse
  non conta come gesto. Il suono di Enter parte quindi solo se c'è già stato un gesto sulla pagina (`score.tryEarly`).
  La reazione visiva c'è sempre. Su telefono il tocco su Enter è già un gesto: suona l'effetto d'ingresso.

**Pannello del suono** (si apre dal tasto del suono accanto al player; `js/player.js`, `js/score.js`):
- tre tasti:
  - *Music + FX*;
  - *FX only*: solo gli effetti, la colonna sonora si ferma;
  - *Off*.
- due cursori, *Music* e *FX*:
  - sono percettivi: il guadagno è il valore al quadrato;
  - muovere un cursore riaccende quello che regola;
  - il cursore FX fa sentire un'anteprima.
- scelte e volumi restano salvati (`localStorage`); il tasto M passa da una modalità all'altra; Esc o un clic fuori chiude il pannello.
- All'ingresso c'è anche la scelta **"Effects only"**.

**Mix**, misurato all'uscita (picchi):

| Livello | Prima | Ora |
|---|---|---|
| Musica, battuta più piena | 0,35 | 0,10 (cursore a 35) |
| Effetti dell'interfaccia | 0,03–0,2 | 0,2–0,35, livellati effetto per effetto (tabella `LOUD`) |

Il volume di partenza della musica è 35 su 100.

Per rendere gli effetti più definiti:
- passano fuori dal compressore, che ne schiacciava l'attacco;
- il loro riverbero è più corto (mandata da 0,35 a 0,24);
- a ogni effetto la musica si abbassa per un istante (sidechain di circa 0,15 s).

### Dodicesima richiesta (04/12/2026)

> Allora, tutto molto bello, ma ti sei dimenticato tre cose fondamentali rispetto al sito: 1. Tutte le grafiche, cioè le presentazioni, non ci sono. All'interno devi creare un altro blocco con tutti i flyer. 2. C'è la parte del video: crea un altro blocco dove, sempre con la grafica particellare, generi una specie di tasto play che, una volta cliccato, apre il video che trovi sul sito ufficiale. 3. Vedo che c'è il video di Sphere che potremmo in qualche modo immaginare di riprendere all'interno della sfera, quello con l'umanoide.

> Tra l'altro, quello che potremmo fare è che, quando entri nella sfera, c'è l'occhio e poi c'è il palco. Potremmo mettere un tasto in cui, se tu premi, esce il video proprio all'interno della sfera. E se riusciamo, possiamo far girare tutto intorno in 3D, come se tu ti potessi muovere all'interno della sfera.

**1 · Posters** (nuova scena, 170 vh, `js/posters.js`):
- i **22 flyer ufficiali** della pagina `/tour`, nello stesso ordine: 9 date in vendita (con il link ai biglietti) e 13 passate (sold out).
  Città e date sono quelle scritte sotto ogni flyer; Madrid compare come "26.09.2025", esattamente come sul sito ufficiale.
- I flyer escono dal globo del tour e si dispongono in un anello che gli gira attorno. Lo scroll fa girare l'anello a scatti:
  ogni carta si ferma un istante davanti, con didascalia (numero, città, data, In vendita / Sold out) e una nota diversa.
- Tecnica: una sola `InstancedMesh` con un atlante 6 × 4 (`media/flyers/atlas.jpg`, 778 KB), quindi una sola draw call;
  l'atlante si scarica 6 s dopo l'ingresso, nel frattempo le carte sono lastre blu notte.
- Interazioni:
  - passando sopra una carta questa si stacca, si illumina di blu e fa un suono;
  - un clic o un tocco la apre a tutto schermo (frecce, tasti ←/→ e swipe per scorrere, link ai biglietti o "Sold out");
  - "View poster" apre la carta davanti;
  - una riga di 22 tacche fa da indice: la tacca accesa è la carta davanti, un clic porta quella carta davanti,
    con il Tab il fuoco fa girare l'anello.
- Senza WebGL le tacche aprono direttamente il flyer.

**2 · Watch** (nuova scena, 100 vh):
- le particelle che erano il globo diventano un **tasto play**: un doppio anello che gira piano e un triangolo pieno.
  Al passaggio del mouse l'anello si allarga e il triangolo vibra; al clic le particelle esplodono e si ricompongono.
- Sopra le particelle c'è un vero `<button>`, della stessa misura dell'anello, accessibile da tastiera.
- Il clic apre una finestra con il player YouTube (`youtube-nocookie.com`) e "First Time [Live from Quantum Genesys, Egypt]",
  il primo video della home ufficiale. Sotto ci sono gli altri 8 video della galleria ufficiale, nello stesso ordine.
  Le miniature sono in `media/videos/`.
- La colonna sonora del sito si abbassa mentre il video è aperto e torna alla chiusura.

**3 · Il film nella Sphere** (`js/media.js`, `js/dome.js`, `main.js`):
- nella scena Sphere, dopo l'occhio e il palco, compare il tasto **"Play the film on the dome"**.
- Il tasto carica il video ufficiale della pagina `/spherelasvegas`, quello con l'umanoide ("Consiousness 01", 28 s).
  Il video gira sulla cupola LED: ogni LED mostra un pixel del film, come sullo schermo vero.
  - Copre 200° davanti al palco, dall'orizzonte quasi allo zenit.
  - Ai lati e alle spalle del pubblico sfuma nei contenuti della cupola, così non ci sono cuciture.
- **Ci si muove dentro la sfera**:
  - trascinando con il mouse o con il dito si guarda tutto intorno, con inerzia;
  - la rotella o il pinch avvicinano e allontanano;
  - le frecce della tastiera girano lo sguardo;
  - sul telefono si guarda anche inclinando il dispositivo;
  - se non si tocca nulla per qualche secondo, lo sguardo vaga da solo.
- Il resto dell'interfaccia sparisce. Restano due tasti:
  - **Film sound**: acceso se si è scelto "Music + FX"; la colonna sonora intanto si abbassa;
  - **Exit** (anche con Esc): si torna esattamente al punto dello scroll da cui si era partiti.
- Se il video non arriva entro 25 s, un messaggio lo dice e si può uscire.

**Deroghe nuove** (si aggiungono alla tabella qui sotto):
- **Flyer e miniature**: sono i file ufficiali, copiati nel sito; i flyer sono ridimensionati a 760 px.
- **Video della home**: sono il player YouTube ufficiale, caricato solo al clic. Il dominio è `youtube-nocookie`: niente cookie
  di profilazione finché non si avvia il video.
- **Video della Sphere**: non è copiato né convertito. Il browser lo legge in streaming dal CDN del sito ufficiale
  (`video.squarespace-cdn.com`, HLS cifrato AES-128). Il CDN lo serve con CORS aperto, per questo può diventare una texture WebGL.
  - `vendor/hls.light.min.js` (296 KB) è hls.js 1.5.20 (versione light), licenza Apache 2.0. Si carica solo al clic sul tasto.
  - hls.js si usa ovunque ci sia Media Source, iPhone con iOS 17.1+ compresi. L'HLS nativo resta solo come ripiego:
    in Chrome impiegava fino a 16 s a partire, contro meno di 2 s con hls.js.
  - Sul telefono si usa la versione 640×360 del video.
- Se anyma.com cambia o toglie il video, il tasto mostra il messaggio d'errore e il resto del sito non ne risente.

**Correzioni trovate durante le verifiche**:
- Le carte in testa a una riga dell'atlante (la 7ª e la 13ª) mescolavano due flyer a pixel alterni.
  La causa: l'indice interpolato, che arrivava come 5,9999 invece di 6. Ora viene arrotondato.
- Uscendo dalla sfera mentre il film caricava, il video ripartiva in sottofondo. Ora resta fermo.

### Tredicesima richiesta (04/12/2026)

> Non mi piacciono due cose. Allora, è bellissimo all'interno della Sphere. Hai capito perfettamente quello che volevo fare, però la Sphere è fatta proprio che tu vedi tutto completamente. Quindi, se riusciamo a riempirlo, va bene; altrimenti deve essere bloccato il movimento, la rotazione, per vedere tutto fin dove lo schermo è pieno. Ora prova a immaginare di riempirlo totalmente, perché la sfera di Las Vegas si fa 360°.
>
> Seconda cosa: non mi piacciono le interazioni quando apri i flyer. Molto bello come hai fatto circolare. Ci va un qualcosa di molto più pulito: clicchi e si apre quasi full screen, ovviamente in verticale, l'immagine. Però non come foto, ma direttamente all'interno, che poi puoi scrollare.
>
> E poi l'altra cosa: idem per il video. Quando clicchi e apri il video, dovrebbe partire full screen, almeno da desktop, poi vediamo da mobile, con le thumbnail sotto più piccole che ti puoi cambiare il video.

**Cupola piena a 360°** (`js/dome.js`): il film non lascia più vuoti.
- Davanti al palco occupa 180°; dietro c'è lo stesso film a specchio, che si raccorda senza salti a ±90° e alle spalle.
  In verticale va dall'orizzonte allo zenit, con le proporzioni del 16:9 quasi intatte.
- Allo zenit i pixel del film convergerebbero a ventaglio: lì sfuma nel colore medio della parte alta del fotogramma
  (12 campioni). Lo sguardo può salire fino a 83°.

**Flyer aperti dentro la scena** (`js/posters.js`, `main.js`). La finestra-foto resta solo per i browser senza WebGL.
- Al clic la carta lascia il suo posto sull'anello e vola davanti alla camera, quasi a tutto schermo in verticale:
  - su computer occupa l'88% dell'altezza;
  - su telefono il 90% della larghezza.
- La scena dietro si scurisce con un velo, ma resta viva: l'anello continua a girare.
- La carta parte con la cella dell'atlante e sfuma nel flyer a piena risoluzione appena arriva. I flyer vicini si precaricano.
- **Si scrolla dentro**: rotella o trackpad (un flyer per gesto), swipe in alto/in basso o di lato, frecce, PagSu/PagGiù.
  La carta scorre verso l'alto ed entra la successiva da sotto, con la sua nota.
- Esc, la × o un clic fuori dalla carta la riportano al suo posto. Lo scroll si allinea al flyer aperto, quindi l'anello
  si ferma su quello.
- Didascalia: numero, città, data, biglietti o "Sold out".
- **Comandi:**
  - frecce su/giù a destra;
  - suggerimento "Scroll / Swipe for the next poster";
  - Tab che resta dentro la finestra.

**Video a tutto schermo** (`js/media.js`):
- su computer la finestra entra in tutto schermo (API Fullscreen); il player occupa la vista;
- sotto, una barra con titolo e autori e le 9 miniature piccole (112 px); il titolo di ogni video compare al passaggio;
- Esc esce dal tutto schermo e chiude la finestra;
- su telefono la finestra occupa tutta la vista: video 16:9, titolo e miniature sotto.

### Quattordicesima richiesta (04/12/2026)

> Il giroscopio da mobile non funziona bene: o funziona al 100%, quindi se giro tutto intorno mi deve girare anche il monitor della sfera.

**Giroscopio a 360° nella cupola** (`main.js`): dentro la sfera il telefono è una finestra sulla cupola.
- La vista segue l'orientamento del telefono 1:1, con il quaternione del dispositivo (alfa, beta, gamma e la rotazione
  dello schermo, come `DeviceOrientationControls` di three.js):
  - girando su sé stessi gira tutta la cupola;
  - alzando il telefono si vede lo zenit, abbassandolo il pubblico.
- All'ingresso la direzione in cui punta il telefono diventa "verso il palco". Il dito aggiunge solo una rotazione orizzontale.
  Con il giroscopio attivo lo sguardo non vaga più da solo. Un filtro leggerissimo toglie il tremolio dei sensori.
- **Bug corretto**: i Chrome recenti hanno `DeviceOrientationEvent.requestPermission` come iOS e rispondono "prompt".
  Il codice ascoltava i sensori solo con la risposta "granted", quindi su quei telefoni il giroscopio non partiva.
  - Ora il listener si aggiunge sempre, e il permesso si chiede dentro il gesto: al primo tocco e di nuovo al tasto del film.
  - Verificato con sensori simulati: partenza, rotazione di 90°, giro completo, sguardo in alto e in basso, ritorno al palco.

### Quindicesima richiesta (04/12/2026)

> Allora, devi far seguire l'occhio al mouse: lega l'occhio che sta all'interno della sfera al mouse. Poi aggiungi altri cinque elementi. Uno è che nel secondo blocco, se clicchi sulla palla, deve succedere qualcosa. Altri inventali tu.

**L'occhio segue il puntatore** (`js/dome.js`, `main.js`).
- Il puntatore si proietta sulla cupola e l'iride va verso quel punto, con saccadi brevi come un occhio vero e un tremito minimo.
- Desktop: segue il mouse. Telefono: guarda dove si posa il dito (per un secondo e mezzo), poi segue l'inclinazione del telefono.
- Senza nessuno da guardare torna a vagare da solo.

**Cinque interazioni nuove.** Ognuna funziona col clic del mouse e col tocco; un tocco breve e fermo conta come clic,
uno swipe resta scroll.
1. **Palla, secondo blocco (Genesys)**: clic = tonfo di metallo liquido (`js/nucleus.js`, `js/field.js`).
   - Si schiaccia e rimbalza come una gelatina.
   - La superficie si irrigidisce in punte di ferrofluido, più alte dal lato colpito, e rientra piano.
   - Un'onda d'urto spinge via le particelle attorno e il bordo si accende di bianco. Suono `splash`.
   - Vale ovunque la palla sia in scena, anche in Listen.
2. **Occhio**: clic = la palpebra batte e la pupilla si stringe come davanti a una luce. Suono `blink`.
3. **Albero di ÆDEN**: clic = fioritura.
   - Un'onda di luce sale dalle radici alla chioma.
   - Le particelle della chioma si staccano come petali, scendono girando e dopo qualche secondo tornano sul ramo.
   - Suono `blossom`.
4. **Globo del tour**: si fa girare a mano, trascinando col mouse o con uno swipe orizzontale (quello verticale resta scroll).
   - Ha inerzia e uno scatto da ingranaggio a ogni tratto (`spin`).
   - Lasciato stare finisce il giro e torna sulla data del tour; tooltip e marcatori seguono la rotazione.
5. **Onda sonora (Listen)**: l'anello di particelle è una corda.
   - Il puntatore o il dito vicino lo tira verso di sé.
   - Attraversarlo lo pizzica piano; un clic lo pizzica forte e due onde corrono lungo l'anello in versi opposti.
   - La nota (`pluck`) è sulla scala della colonna sonora e dipende dal punto toccato.

Verifiche:
- Script Playwright temporaneo su desktop e mobile: ogni interazione è scattata e ne ho guardato lo screenshot.
  - Sguardo a destra e a sinistra, palpebra e pupilla.
  - Punte della palla, fioritura in due momenti, pizzico e corda tirata.
  - Globo trascinato col mouse e con lo swipe: inerzia e ritorno al giro completo.
- `test-sites` e `check-immersive` passano.
- `perf` (rendering software) resta nel rumore: 23,6 fps contro 24,4.

### Sedicesima richiesta (04/12/2026)

> Aggiungi anche un menu per muoverti tra tutte le sezioni.

**Indice delle sezioni** (`index.html`, `style.css`, `main.js`): tasto **Index** nell'intestazione, accanto a Tickets.
- Apre a tutto schermo l'elenco delle dieci tappe, numerate, con la scena 3D che continua a muoversi sotto.
  "Inside the Sphere" ha una voce sua, anche se è una parte della battuta della Sphere.
- Per ogni voce:
  - una riga presa dai testi del sito (nessun dato nuovo);
  - in blu l'interazione che si trova lì (tocca la palla, l'occhio ti guarda, trascina il globo, pizzica l'anello…).
    Così le interazioni della quindicesima richiesta si scoprono anche senza cercarle.
- La sezione in cui ci si trova è segnata col punto blu e col contatore in alto (es. 04 / 10).
- Passando su una voce suona una nota della scala, come i brani; la scelta fa il salto animato alla sezione.
- Si chiude con la X, con Esc o con un clic sul fondo.
- Da tastiera: il fuoco parte dalla voce corrente, le frecce scorrono le voci e Tab resta dentro il pannello.
- Mentre è aperto, lo scroll è fermo e i gesti sul pannello non arrivano alla scena sotto.
- Mobile: restano Tickets e Index (Follow è nell'indice); voci su due righe, tutte visibili su 390 × 844.

Bug trovati dal test e corretti prima del rilascio:
- Il pannello nascosto (`hidden`) restava steso sopra la pagina perché `display: flex` scavalcava l'attributo,
  quindi bloccava i clic sull'intestazione. Ora `.menu[hidden]` è `display: none`.
- Chiudendo il pannello si riavviava Lenis, e questo annullava il salto appena partito.
  Ora il pannello si chiude prima del salto, che arriva esatto.

## Come questo prompt si concilia con le regole della repo

Precedenza (CLAUDE.md): README del progetto > PROMPT-BASE > BRIEF.

| Regola generale | Decisione per questo sito | Motivo |
|---|---|---|
| Video Higgsfield MAGI-2 obbligatorio | **Nessun video, nessuna immagine generata, nessun Higgsfield** | Prompt: "niente higgsfield, solo web/colori/gsap/threejs" |
| Foto e logo ufficiali (BRIEF §2) | Nessuna foto; **loghi ufficiali ANYMA e ÆDEN** forniti dal committente (quarta richiesta), vettorializzati in SVG | Prima versione: wordmark tipografico, gli asset non erano stati forniti |
| Scroll-driven video | Sostituito da una **timeline 3D in tempo reale** legata allo scroll (motore `shared/engine/immersive/`) | Stessa logica di Vol. 02: tutto renderizzato nel browser |
| Nessuna risorsa esterna oltre a Google Fonts (BRIEF) | **Eccezione: player ufficiale Spotify** (`open.spotify.com/embed/iframe-api/v1`), caricato solo quando l'utente apre il mini player o tocca un brano | Seconda richiesta: "falli ascoltare direttamente dal sito". Non si possono ospitare i brani: si usa l'embed ufficiale |
| Musica di sottofondo (motore `audio.js` con mp3) | **Colonna sonora generativa in Web Audio** (`js/score.js`), nessun file audio | "Solo web/codice", nessun brano di terzi, nessun diritto da gestire |
| Testi in italiano (CLAUDE.md) | **Sito in inglese** | Terza richiesta del committente |
| Nessuna foto, nessun video (prima versione) | **Flyer ufficiali del tour, video YouTube della home e film della Sphere in streaming dal CDN ufficiale** | Dodicesima richiesta: "Tutte le grafiche … non ci sono", "apre il video che trovi sul sito ufficiale", "il video di Sphere … all'interno della sfera" |
| Nessuna risorsa esterna oltre a Google Fonts (BRIEF) | **Altre due eccezioni: `youtube-nocookie.com` (player, solo al clic) e `video.squarespace-cdn.com` (stream HLS della Sphere, solo al clic)** | I video non si possono ospitare: si leggono dalla fonte ufficiale |
| CTA verso il sito ufficiale | Sì: biglietti (link reali delle date), ascolto (Spotify, Apple Music, YouTube), shop, iscrizione | Sono le azioni presenti sul sito ufficiale |

## Dati del progetto

- **Brand**: Anyma
- **Settore** (`sector`): `music` (artista, live show audiovisivi)
- **Sito ufficiale**: https://www.anyma.com/ (Squarespace; letto il 03/12/2026: home, `/tour`, `/spherelasvegas`)
- **Pubblico / obiettivo**: fan e pubblico dei live; portare a biglietti, ascolto, shop.
- **Materiali forniti**: nessuno. Copia del sito ufficiale per l'audit in `raw/anyma/` (non versionata).
- **Informazioni verificate** (dal sito ufficiale, riportate fedelmente):
  - Navigazione ufficiale: HOME, WORLD TOUR, SPHERE, SHOWS, LISTEN, SHOP.
  - Link: Spotify `https://open.spotify.com/artist/4iBwchw0U0GZv5RfVYSMxN`, Apple Music `https://music.apple.com/us/artist/anyma/1505813449`,
    YouTube `https://www.youtube.com/@anyma_ofc`, Instagram `https://instagram.com/anyma`, TikTok `https://tiktok.com/@anyma`,
    X `https://twitter.com/anyma_eva`, Linktree `https://linktr.ee/anyma`, Shop `https://www.anyma.shop/`,
    iscrizione "SIGN UP" `https://forms.umusic-online.com/forms/-ORMh_Yn0TIlW6atkhZg`.
  - Tour: le date dei biglietti usano il titolo "Anyma presents ÆDEN" (URL dei rivenditori: `anyma-presents-aeden-…`).
  - Upcoming shows (pagina `/tour`) con link ai biglietti:
    DEC 04 Abu Dhabi · DEC 05 Bangkok · DEC 12 Paris · DEC 23 São Paulo · DEC 31 Santiago de Chile ·
    JAN 4 Tulum · JAN 30 Bogotá · MAR 19 + 26 Giza · JUN 19 + 20 Munich.
  - Past shows 2026 (tutti SOLD OUT): Shanghai, Brussels, [UNVRS] Ibiza (giugno–settembre), London, Gdańsk, Mexico City,
    Vancouver, Milan, Madrid, Sydney, Athens, Mumbai.
  - Sphere Las Vegas: 12 serate dal 27.12.2024 al 02.03.2025 (pagina `/spherelasvegas`).
  - Video in home (titoli testuali): "First Time [Live from Quantum Genesys, Egypt]", "Neo-Consciousness [Live at Sphere Las Vegas]",
    "Quantum [Live from [UNVRS] Ibiza]", "The End Of Genesys (New Year's Eve Intro) [Live at Sphere Las Vegas]",
    "Human Now (feat. Luke Steele)", "Hypnotized (feat. Ellie Goulding)", "Eusexua (Anyma Remix) [Live at Sphere Las Vegas]",
    "Voices In My Head [Live at Sphere Las Vegas]", "Hypnotized (John Summit Remix)".
  - Brani su Spotify (ID verificati su open.spotify.com il 04/12/2026, titoli e crediti come su Spotify): Hypnotized (feat. Ellie Goulding),
    Bad Angel (with LISA), Voices In My Head (with Argy, Son of Son), Out Of My Body (feat. EJAE), Beautiful (with Joji), Pictures Of You,
    Atmosphere (with Chris Avantgarde), Other Dimension (with Volkoder), Angel In The Dark (with Massano, Nathan Nicholson),
    Hypnotized (John Summit Remix); album Genesys e The End Of Genesys. Elenco in `js/player.js`.
  - Colori del sito: blu `#2BB2FC`, grigio acciaio `#C0CCDA`, fondo "Blue BG". Font del sito: Poppins.

## Concept

- **Idea portante**: *dal segnale al mondo*. Un punto di luce nel buio diventa un nucleo di cromo liquido; la camera lo attraversa,
  si ritrova dentro una cupola LED (la Sphere), ne esce in un giardino di particelle (ÆDEN), il giardino si avvolge in un globo
  con le città del tour, poi tutto collassa di nuovo nel nucleo. Un unico piano sequenza in tempo reale.
- **Prodotto eroe**: il **nucleo** di cromo liquido (icosfera con spostamento di rumore, PBR metallico, ambiente procedurale a strisce LED).
- **Processo raccontato dallo scroll**: genesi → live in una cupola → giardino → mondo → ritorno al segnale.
- **Particelle**: un unico sistema GPU di punti che cambia figura (morph nel vertex shader): polvere orbitale → griglia della cupola →
  albero di ÆDEN → globo con meridiani e paralleli → onda sonora → collasso.
- **Morphing**: le particelle (5 figure); il nucleo che passa da sfera liquida a frutto (mela di Æden) e torna sfera.
- **Palette e font**: nero spazio `#03050A`, notte blu `#071326`, blu Anyma `#2BB2FC`, acciaio `#C0CCDA`, bianco freddo `#EEF3F8`.
  Display: Unbounded 200 (estesa e sottile, vicina al carattere del wordmark); testo: Geist; etichette: Geist Mono.
  Poppins del sito ufficiale non usato per il display: troppo morbido per il tono "macchina".
- **Call to action**: sì. Nav: "Tickets" (→ scena tour), "Listen" (Spotify), "Shop". Scena tour: un pulsante "Tickets" per data con link reale.
  Finale: Listen, Shop, Sign up e social.

## Suono e mini player

- **Mini player** (`js/player.js`), in basso a destra: pillola "Sound" (colonna sonora del sito) e pillola del brano (disco che gira,
  titolo, tempo, barra di avanzamento). Si apre in un pannello con l'embed Spotify, 10 brani e 2 album; su mobile è un foglio a tutta larghezza.
  I brani della scena Listen e il link "Listen" del menu aprono il player. Esc chiude; il focus torna al pulsante.
  Senza accesso a Spotify l'embed suona anteprime di 30 secondi (detto nel pannello). Se lo script di Spotify non si carica,
  il pannello mostra il link al brano su open.spotify.com.
- **Colonna sonora generativa** (`js/score.js`): 120 BPM in La minore (Am9, Fmaj7, Cmaj7, G6), pad disaccordato con riverbero sintetico,
  arpeggio con delay, cassa, charleston, basso. Lo scroll dosa gli strati: solo pad nel Signal, la cassa entra nella Sphere, pieno nel Listen,
  torna al pad nel Return. Parte al primo clic, tocco o tasto (mai da solo, come vogliono i browser); "Sound" o il tasto M la spengono,
  la preferenza resta in `localStorage`. Si abbassa a zero mentre suona un brano Spotify e riprende alla pausa; si ferma con la scheda nascosta.
- **Scena a tempo**: con la musica accesa alone, bordo del nucleo e luminosità delle particelle battono sul suo orologio audio.
- **Verifica**: il container non raggiunge open.spotify.com (proxy), quindi il player è stato provato con l'API di Spotify simulata
  (caricamento, play, pausa, cambio brano, abbassamento e ripresa della colonna sonora) e con lo script bloccato (messaggio e link).
  Il comportamento dell'embed vero è da controllare sul sito pubblicato.

## Storyboard

| # | Scena | Scroll (vh) | 3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Signal | 90 | punto di luce che si apre nel nucleo, polvere orbitale, anelli | wordmark ANYMA lettera per lettera, "presents ÆDEN" | dal nero alla luce |
| 2 | Genesys | 110 | dolly e orbita sul nucleo liquido, luci che ruotano | "The End of Genesys", 12 serate Sphere | — |
| 3 | Sphere | 260 | uscita attraverso lo schermo, Las Vegas da lontano, avvicinamento, la scritta ANYMA diventa un occhio, ingresso tra il pubblico, l'occhio si apre e diventa un tunnel | coordinate, "Sphere, Las Vegas", 12 nights, "Inside the Sphere" | attraversamento del guscio LED (lampo e suono), due volte |
| 4 | ÆDEN | 110 | fuori: le particelle crescono in un albero, il nucleo diventa frutto | "ÆDEN" in grande, frase evocativa | cambio di colore pieno (blu → nero verde-acqua) |
| 5 | World tour | 150 | globo di punti, archi tra le città in ordine di data | elenco date con pulsanti Tickets | le radici dell'albero si avvolgono nel globo |
| 6 | Posters | 170 | i 22 flyer ufficiali escono dal globo e girano in anello attorno a lui, una carta alla volta davanti | città, data, In vendita / Sold out, indice a tacche | il globo si spegne, l'anello si richiude nel tasto play |
| 7 | Watch | 100 | le particelle formano un tasto play (anello doppio e triangolo) | "Live from Quantum Genesys" | esplosione al clic, poi l'onda sonora |
| 8 | Listen | 100 | particelle in onda sonora attorno al nucleo, pulsazione | titoli dei live in lista cinetica | il globo si srotola in un anello |
| 9 | Return | 90 | tutto collassa nel nucleo, poi nel punto | ANYMA, link | ritorno al segnale |

## Checklist (da `docs/PROMPT-BASE.md`, adattata al prompt)

- [x] Video sostituito da timeline 3D in tempo reale (deroga del prompt: niente Higgsfield)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned (timeline fissa a battute)
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore, tocco)
- [x] Fallback senza WebGL e `prefers-reduced-motion` (`scripts/check-immersive.mjs`: tutti i controlli superati)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=anyma`: PASS)
- [x] Screenshot desktop 1440×900 e mobile 390×844 controllati: ogni battuta e i passaggi a p = 0, .15, .27, .3, .4, .45, .5, .56, .6, .7, .76, .82, .9, .97, 1
- [ ] 60 FPS su hardware reale: da verificare su un laptop e un telefono veri (in container solo GPU software, vedi sotto)

## Stato e note

- Stato: **pubblicato** il 04/12/2026 su https://anyma-3d-concept.netlify.app (progetto Netlify `anyma-3d-concept`).
  Test remoto `scripts/test-sites.mjs --remote`: PASS; screenshot remoti desktop e mobile di ogni battuta controllati.
- Pesi: codice del sito circa 230 KB, più `_shared/`. I flyer pesano 3,6 MB, ma si scaricano solo l'atlante (778 KB, dopo l'ingresso) e i singoli flyer che si aprono. Miniature dei video 232 KB, scaricate quando si apre il player. hls.js 296 KB, scaricato solo al clic sul film della cupola.
- Prestazioni (`scripts/perf.mjs`, GPU software swiftshader, valori pessimistici): **29,7 fps** medi contro 8,6 di CHROMA e 6,5 di MODULAR
  misurati allo stesso modo. Particelle: 20 000 desktop, 12 000 fascia media, 6 600 mobile; DPR adattivo del motore.
- Interazioni: il nucleo si gonfia sotto il mouse e fa un'onda al clic/tocco; passando su una data del tour si accende la città sul globo;
  pulsanti magnetici; cursore; "Play" percorre tutto lo show in 30 secondi (DEMO PLAY del motore).
- Limiti dichiarati: nessuna foto; il logo ÆDEN viene da un'immagine piccola, i bordi vettoriali hanno angoli appena smussati. La lista "Listen" ora contiene brani Spotify
  (prima elencava i titoli dei video live del sito ufficiale, che non hanno un URL per brano).

### Autovalutazione

| Criterio | Voto | Nota |
|---|---|---|
| Impatto visivo | 9 | cromo liquido, cupola LED con l'occhio, albero di particelle |
| Originalità | 9 | un unico sistema di particelle che diventa cupola, albero, globo, onda |
| Fedeltà al brand | 9 | loghi ufficiali, palette e tono del sito, date e link reali |
| Animazioni | 9 | morph GPU, attraversamento del cromo, archi del tour che si disegnano |
| Qualità media | 8 | tutto procedurale; il cromo dipende dall'ambiente HDR procedurale |
| Fluidità scroll | 9 | timeline deterministica e reversibile, render leggero |
| Mobile | 9 | regia verticale dedicata per albero, globo e onda; velatura per i testi |
| Prestazioni | 9 | 3-4 volte più leggero dei siti Vol. 02 nella stessa misura |
| Storytelling | 9 | segnale → Sphere → ÆDEN → tour → ascolto → segnale |
| Complessiva | 9 | |
