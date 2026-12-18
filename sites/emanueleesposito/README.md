# Emanuele Esposito — Lato A / Lato B

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Questo README prevale su entrambi dove li deroga (vedi "Deroghe").

## Prompt del progetto

> Facciamo il sito anche per Emanuele Esposito. Dobbiamo utilizzare animazioni strafighe con GSAP, però molto flat.  Quindi giocare con i testi, con linee, tutto quello che possiamo fare senza utilizzare il 3D becero e molto pacchiano.

Materiali allegati dal committente: press kit PDF, profilo Instagram `@emanueleespositodj`, link hub
`https://emanueleesposito.komi.io/`, due cartelle Dropbox (foto ufficiali; video: aftermovie, clip dai club,
videoclip ufficiali, podcast).

### Revisione del committente (testuale)

> Prima di tutto devi scontornare queste foto: la parte iniziale va bene, secondo me dobbiamo scegliere un font più figo. Le foto vanno scontornate, devi creare più interazione e mettere un po' di effetti Gsap, magari fatti in un certo modo. Se si riesce nelle sezioni successive a utilizzare un po' di particellare. Quando esce a girare il lato non va bene. Esce all'improvviso, non c'è un'animazione fluida. Secondo me, quando scendi, ci deve essere un cambio di blocchi con delle animazioni che tagliano lo schermo in due e si passa a un altro colore per le altre sezioni. In più, quando clicco sugli audio, devi aprirlo direttamente nella pagina in maniera figa. Aggiungi al README che tutta la parte dedicata agli artisti, quindi musicale, di Spotify va sempre integrata all'interno del sito e mai rimandata a quello esterno.

### Revisione 3 del committente (testuale)

> Mancano tutti i suoni. Manca un loading, che deve poi generare quello che già c'è. Devi aggiungere un po' di suoni.

### Revisione 4 del committente (testuale)

> Il groove è troppo forte, abbassalo un po'
>
> Inoltre devi migliorare le foto: quelle quattro o cinque che hai fatto migliorale con GPT-2.6flare a 1K. alcune fanno proprio schifo
>
> Altra cosa: c'è un refuso. Quando apro una canzone, mi esce il titolo e poi mi esce tutto il resto. E anche quando si chiude. Inoltre, se apro una canzone e chiudo subito, mi parte lo stesso la canzone e non riesco a chiuderla. Quindi sistema queste cose.
>
> All'inizio molto bella l'immagine che hai fatto puntinata. Quando scrolli, non si deve fare più piccolo, Emanuele, ma si deve fare più grande. E poi dopo viene coperto.

### Revisione 5 del committente (testuale)

> Allora, manca ancora alcune cose sul manuale esplicativo. La musica ha troppo la puntina, si sente troppo. Poi devi mettere un po' di suoni, quindi click, cose del genere, quando si vanno sulle varie aree.
>
> E in più devi dare la possibilità di lasciare solo i suoni, magari se non voglio la musica di sfondo, di mettere solo i suoni.

("manuale esplicativo" è la dettatura di "Emanuele Esposito".)

### Revisione 6 del committente (testuale, con screenshot del player su Raqs Sharqi)

> Quando cambi il disco, dovresti mettere come sfondo il colore di riferimento del disco. Quindi quello più vicino al colore predominante. Inoltre, ci puoi fare un'animazione un po' più carina rispetto al testo. Magari, se faccio successivo, togli il disco e ne rimetti un altro.

### Revisione 7 del committente (testuale)

> Allora, perfetto. Ora però mi serve un qualcosa di wow: questo sito è molto bello, però ci manca ancora qualche effetto che noi potremmo fare partendo dalla Hero e cercando di capire come dare quel tocco di originalità 2027 a un sito del genere.
>
> Dobbiamo innestare due o tre cose che, quando qualcuno lo apre, dice: "Wow!"

### Revisione 8 del committente (testuale, con due screenshot da telefono: tracklist e player)

> Abbiamo due problemi: quando si va sopra, il font si allarga e va a capo, quindi finisce su due righe. Non mi piace.
>
> Mentre invece, quando premi e si apre la canzone, non si possono scrollare le canzoni direttamente dalla modale.

### Revisione 9 del committente (testuale, con uno screenshot della sezione Mondo)

> Questi video che sono stati messi qua hanno un bitrate sbagliato, quindi alcuni si vedono più chiari e poi vanno a scatto.
> È il primo riedibile e bisogna cambiarlo e vedere di fare qualcosa, che non vanno bene così.

### Revisione 10 del committente (testuale, due messaggi)

> la musica di fondo è di emanuele?

> mettiamo qualcosa di suo+

### Revisione 11 del committente (testuale, due messaggi)

> Se dovessi aggiungere 5 elementi wow in 3D che seguono il mouse, magari dopo la hero page, che cosa faresti? Altri punti dove potresti metterli

Proposte: 1 vinile nella bio, 2 pavimento di luci nei numeri, 3 mixer nello studio, 4 copertine che escono dalla cassa
nella tracklist, 5 laser nel club; altri punti: globo nel mondo, ritratto a profondità nel booking, lastre 3D nei tagli,
cursore a puntina.

> fai la 4, la 1 e la 5

### Revisione 12 del committente (testuale, con due screenshot: busta nella tracklist e vinile nella bio)

> è un casino, si gira e c'è un'altra copertina, non va bene, il disco non semrba nemmeno iln 3d

> inoltre il mixer 3d non lo vedo

### Revisione 13 del committente (testuale)

> fai anche il globo 3D nella sezione mondo

### Revisione 14 del committente (testuale, con un audio allegato, "It's Not Right feat Helen Tesfazghi", e lo screenshot di una lattina 3D come riferimento)

> No, non devi farla così. Dovresti fare una palla che sta... è proprio una palla, con l'ombra che sta in 3D sopra. Ti faccio un esempio. stile lattinaCosì devono essere tutti i 3D che fai. Ho uno stile che segue il mouse, con un po' di movimento e il disco sotto la testa. O gli metti un'ombra sotto o non si capisce.

> Poi la musica di fondo dovrebbe essere: o provi a fare un loop con questa canzone, o la metti... non lo so, metti un minuto al loop, vedi tu.

**Stile fisso per tutti gli oggetti 3D di questo sito (dalla revisione 14):** come la lattina di riferimento. Oggetti
pieni, illuminati da una luce in alto a sinistra (riflesso satinato), che stanno davanti alla pagina con un'**ombra portata
vera, morbida, in basso a destra** (shadow map VSM su un piano che mostra solo l'ombra); seguono il puntatore con un po'
di ritardo (si spostano e si inclinano, non solo ruotano). Senza ombra sotto l'oggetto non si legge come 3D.

### Revisione 15 del committente (testuale, con uno screenshot dell'hero: "ESPOSITO" con le lettere tagliate in alto)

> Inoltre devi aggiungere una sorta di menu: devi far funzionare la levetta a fianco, sulla destra, che posso scorrere. E poi, quando arrivi ai vari blocchi, soprattutto quelli con il testo, quando scorri si dovrebbero bloccare alla sezione intera. Quindi, quando finisci il testo, il blocco si deve fermare; altrimenti, mentre scorro, il testo rimane tagliato. Le lettere sono tagliate sopra quando scorrono.

### Revisione 16 del committente (testuale, citando la nota in fondo alla pagina)

> Concept dimostrativo indipendente, non affiliato né approvato da Emanuele Esposito. Marchi e nomi appartengono ai rispettivi titolari. · [Sito ufficiale](https://emanueleesposito.komi.io/)
>
> Allora, togli questo da sotto, metti "fatto da" two buttons, poi metti "privacy policy" aggiungi tramite getterms.io.

### Revisione 17 del committente (testuale, tre messaggi di seguito)

> Sei un designer con tante vittorie awwwarads.
>
> Trovami 3 cose che possiamo aggiungere a questo sito per renderlo davvero memorabile.
> non utilizzare cose già viste ma inventa qualcosa che facciam cambiare l'aspetto del sito e renderlo definitivamente "WOW"

> L'ho già vista. Il mixer non cambia l'aspetto; deve essere un qualcosa che, appena l'utente arriva nel sito, gli faccia dire "wow". Oggi è carino, ma non spacca fondamentalmente.
>
> L'idea di far partire tutto da un disco potrebbe essere la cosa figa, però dobbiamo fare attenzione. Tutto Deve giocare tra il loading e luscita il suo nome con la sua faccia. Cosa possimao fare???

> sì, fai il prototipo della 1

La "1" è l'apertura proposta come **"I solchi sono la sua faccia"**: un ritratto che gira velocissimo si impasta in anelli
concentrici che sembrano i solchi di un vinile; frenando il piatto gli anelli tornano il suo volto, poi sulla prima cassa
entra il nome.

### Revisione 18 del committente (testuale, con due foto: Emanuele con il dolcevita tirato sul viso, e la foto a braccia conserte)

> Allora, devi rendere il loading e caricare questa foto man mano, una volta finito metti il video che va con lo scroll (che ti giro dopo) e alla fine arrivi alla foto 2, per poi comporsi il sito come oggi
>
> quindi
> 1) cambia il loading
> 2) inserisci video con scroll (lo prendi dall'ultimo realizzato su higgsfield con ahppywan
> 3) foto finale (che è l'ultimo frame del video
>
> dopo si compone il sito con la foto 2

### Revisione 19 del committente (testuale, con uno screenshot da telefono della sezione "Autore": testo tagliato a destra, sotto vuoto)

> Ti piace molto? Per il momento non ingrandiamo, anche perché probabilmente il video si deve cambiare. Fatti un giro da mobile, perché tutta l'area autore-compositore non è responsive.
>
> Prova a vedere un attimo anche le altre aree e cerchiamo di creare una cosa stupenda.

### Revisione 20 del committente (testuale, con uno screenshot da telefono della scelta dell'audio a fine loading)

> Metti il bottone sotto e scrivi Emter the world

### Revisione 21 del committente (testuale)

> Devi fare un'altra modifica. Dopo il loading, esce la foto: devi iniziare a fare lo zoom e poi deve uscire "scroll to continue". Rendi il sito in doppia lingua: dall'Italia lo apri in italiano e dall'estero lo apri in inglese. Cambia poi tutte le etichette e le varie cose.

### Revisione 22 del committente (testuale, con uno screenshot dell'hero composto)

> Infine, la transizione che passa da qua a quella successiva con la striscia bianca non mi piace: dovresti migliorarla, farla più figa, magari facendo scomparire Emanuele in una maniera curata, poi rimane lui. Non lo so, si dissolve mentre c'è un taglio che viene da sotto.

### Revisione 23 del committente (testuale)

> Metti il banner dei cookie in basso

### Revisione 24 del committente (testuale)

> Scusami, la lingua deve essere in base alla lingua del browser, non al paese. Quindi, se il mio browser è in italiano, tutto in italiano; altrimenti, è tutto in inglese.

### Revisione 25 del committente (testuale, con uno screenshot dell'invito "Scorri per continuare")

> scorri devi mettere il mouse con il movimento dello scroll

### Revisione 26 del committente (testuale)

> Fai il mouse un po' più grande e centrale sopra la scrittra

### Revisione 27 del committente (testuale)

> Vuoi aggiungere un'area tour subito sotto la Hero, prima o dopo il Chi siamoel senso, l'artista.

### Revisione 28 del committente (testuale, con il press kit `Emanuele_Esposito_PRESS_KIT_1.pdf`)

> Ciao bro, ti dico qualche numero da aggiornare nella bio che sono un po vecchi... oggi sono a più di 200 milioni di global streams e complessivamente ad oggi 3 dischi di platino e 2 dischi d'oro...... ti metto qui una biografia più aggiornata 💪🏼

Biografia del press kit (pagina 2, testuale):

> 3 X Platinum and 2 X Gold Records Awards, hundreds released songs, dozens of collaborations with other Top Artists, more than 200 Million Global Streams and 1# Shazam place. the creative force behind global hits like "It's Not Right."
> Regularly featured in Top Music Magazines and supported by major Global Radio Stations.
>
> Emanuele Esposito is a Titan of the contemporary electronic scene, a Charismatic DJ, Visionary Producer, and Influential Tastemaker whose sound resonates across the globe.
>
> With a career spanning over two decades, He has transitioned from the Underground Clubs of his native Naples to perform in the most important Clubs and Festivals across Asia, Africa, North America, South America, Europe, and Oceania. Becoming a leading name in House, Afro, and Electronic Music Worldwide.
>
> Esposito doesn't just play music; he engineers emotions. His sets are a powerful synthesis of Past and Present, driven by an unstoppable energy that continues to redefine the boundaries of Global Electronic Music.
>
> His influence extends far beyond the Dancefloor, Partner and Co-Owner of some Record Labels including "Switch Records" He has built a solid reputation for his work as Writer, Composer, Producer and Sound Engineer, As the founder and CEO of "AUDIO-LAB", His state of the art recording studio, He serves as a sought after Mixing and Mastering Engineer, collaborating with international labels and top tier artists.

### Revisione 29 del committente (testuale)

> 1️⃣ Font in casa 
> Chiedi all'AI di scaricare i font e servirli dal tuo dominio, senza caricarli da Google. Vale lo stesso per mappe e video incorporati: falli partire solo dopo un clic o dopo il consenso.
>
> 2️⃣ Privacy policy tua, non copiata 
> Deve dire chi sei, quali dati raccogli, perché, per quanto tempo li tieni e come l'utente può chiederne la cancellazione. Se la copi da un altro sito, descrive i dati di qualcun altro.
>
> 3️⃣ Banner dei cookie fatto bene 
> Analytics, pixel e strumenti di tracciamento partono solo dopo il "sì". Il banner si deve poter chiudere con la X senza accettare, e in quel caso restano solo i cookie tecnici.
>
> 4️⃣ Partita IVA in homepage 
> Se il sito è di un'attività, deve esserci, anche se online non vendi niente. Il footer va benissimo.
>
> 5️⃣ Form leggeri 
> Nel modulo di contatto chiedi solo i dati che ti servono davvero. Meno dati raccogli, meno devi proteggerne.
>
> 6️⃣ Il controllo finale 
> Prima di pubblicare, chiedi all'AI di elencarti tutte le richieste che la pagina fa verso altri domini prima del consenso. Tutto ciò che compare va tolto o messo dietro al banner. Se vuoi verificarlo da solo, apri il sito in incognito, premi F12, vai su "Network" e ricarica la pagina.

### Revisione 30 del committente (testuale, con allegato `AUDIO-LAB_QRCode.pdf`)

> qui i dati

Dati dal PDF (QR code Partita IVA, Agenzia delle Entrate): AUDIO-LAB SRL, P.IVA e C.F. 10592271216,
Via del Parco Margherita 24, 80121 Napoli NA. Il codice destinatario (fatturazione) non va pubblicato.

### Revisione 31 del committente (testuale, con screenshot dell'hero)

> Quando da qui scrolli, Emanuele non deve diventare pallini, ma deve ingrandirsi. E quindi, come se fuoriuscisse dallo schermo. Le righe che tagliano diventano bianche, devono essere più sottili e devono andare dietro; lì poi si deve rompere in pallini, però dopo che è diventato grande. L'area successiva viene come prima, uguale.

### Revisione 32 del committente (testuale)

> sì, aggiorna la cookie policy con AUDIO-LAB
>
> aggiorna la foto di condivisione, faceendola orizoontale, come la hero

### Revisione 33 del committente (testuale)

> metti ga
> <script async src="https://www.googletagmanager.com/gtm.js?id=GTM-546CLR9S"></script>
> <script>
>   window.dataLayer = window.dataLayer || [];
>   function gtag(){dataLayer.push(arguments);}
>   gtag('js', new Date());
> </script>

### Revisione 34 del committente (testuale)

> ok, aggiungo io i cookie _ga su GetTerms
>
> Sistema un po' di seo e togli il noindex

### Revisione 35 del committente (testuale)

> google-site-verification=2DOm64qmsl0PK_KBfnsjloNTFVq9vzErwGzftON3TRM

### Revisione 36 del committente (testuale)

> Dopo che hai fatto lo scroll iniziale, mettimi il menu fisso sopra. L'altra cosa fondamentale è che quando scrolli, puoi impostare il salta intro che scorre da solo fino alla Hero page.

### Revisione 37 del committente (testuale)

> nella parte mondo dovresti prima caricarli, altrimenti quando arrivo c'è tutto nero e si caricano dopo

## Regola fissa: musica e Spotify sempre dentro il sito

**Tutta la parte musicale dell'artista (brani, discografia, Spotify) va sempre integrata nel sito e mai rimandata
al sito esterno.** In pratica:

- ogni brano della tracklist apre il **player integrato** nella pagina (Spotify iFrame API, `createController`),
  non `open.spotify.com`; l'`href` resta solo come ripiego senza JavaScript;
- "Tutta la discografia" e il link Spotify dei social aprono il player in modalità artista (top tracks), sempre nella pagina;
- se l'iFrame API non risponde entro pochi secondi si usa l'embed ufficiale semplice (`/embed/track/…`), sempre nella pagina;
- vale anche per i siti futuri di artisti e musicisti (riportata in `docs/BRIEF.md`).

## Deroghe (decise dal prompt del committente)

- **Sito flat, con oggetti 3D chiesti dal committente**: il prompt iniziale chiede un sito *flat*, "senza il 3D becero".
  Tutto è DOM + SVG + Canvas 2D + GSAP, con due eccezioni chieste nelle revisioni:
  - revisione 7, "effetto wow" nell'hero: un solo shader WebGL **piatto** (`hero-fx.js`, un quad, nessuna libreria)
    che disegna solchi e foto dell'hero. Senza WebGL o con "riduci movimento" restano i cerchi SVG e la foto normale;
  - revisioni 11-13, cinque oggetti 3D che seguono il puntatore (`fx3d.js`, Three.js da `_shared/vendor`): il vinile
    della bio, il mixer dello studio, la busta con il disco nella tracklist, i laser del club, il globo del Mondo. Un solo renderer: il suo canvas si sposta nella sezione
    a schermo e disegna solo lì (al massimo due contesti WebGL in pagina, hero compreso); si carica a pagina pronta,
    dopo i font, senza pesare sul loader. Senza WebGL o con "riduci movimento" restano il cerchio rosso, i fader piatti,
    la copertina 2D e il Mondo senza globo.
- **Particelle in Canvas 2D** (richieste nella revisione): solchi del vinile fatti di punti quadrati che si formano
  all'apertura del Lato B, e ritratto a mezzatinta nel booking composto da particelle che si "stampano" con lo scroll
  e si spostano al passaggio del puntatore o del dito.
- **Foto scontornate** (richieste nella revisione) con Higgsfield `remove_background` a partire dalle foto ufficiali:
  `media/cut/*.webp`. La foto del vinile non si scontorna in modo pulito (lo sfondo resta) e quindi non è usata.
- **Foto ritoccate con GPT Image 2.6 Flare a 1K** (revisione 4, richiesto dal committente): i sette scontorni di bio e studio
  (profilo, viso coperto, mani, giacca, felpa, cappello, t-shirt) rifatti dalle foto ufficiali con sfondo trasparente,
  inquadratura verticale, stessa persona, posa e vestiti; solo nitidezza, luce e bordi. Controllati uno per uno:
  volto e dettagli coerenti con gli originali; il ricamo del cappello ("CATENS / BORNINCANADA / 64") è stato rigenerato
  finché la scritta non è risultata identica all'originale. L'hero resta lo scontorno della foto ufficiale.
- **Niente video generati con Higgsfield**: il committente ha fornito footage ufficiale dai club. Lo scrub allo scroll
  usa una ripresa ufficiale (slow motion, un'unica ripresa continua 55,2–63,4 s di `001 - Emanuele Series Of Slow Motions.mov`).
  `check-video.sh` segnala "salti/dissolvenze" a 0,46 / 1,88 / 3,1 / 6,3 s: sono variazioni delle luci del club
  (strobo e fumo), verificate sul contact sheet, non tagli.
- Gli ingredienti del PROMPT-BASE si traducono in flat: profondità = piani tipografici e scontorni a velocità diverse;
  morphing = la pagina che si spezza in due e rivela il colore della sezione dopo; particelle = solchi e ritratto
  in Canvas 2D più lo spettro di barre; luce dinamica = cambio di blocco cromatico (carta → nero → rosso → nero).
- **Sottofondo = loop di "It's Not Right" (feat. Helen Tesfazghi)**, il suo brano più noto (revisione 14; nelle revisioni
  3-9 era un groove sintetizzato, nelle 10-13 un loop dell'audio del video "Typical Day"). Dal file passato dal committente
  (`It's Not Right feat Helen Tesfazghi`, AAC 48 kb/s, 6:22, 123 bpm) è ricavato `media/loop.mp3`: 128 battiti = 62,44 s,
  dalla battuta 448 (3:39) alla 576 (4:41): drop con la voce, groove e pausa che riporta al drop, quindi il punto in cui
  il loop riparte è lo stesso passaggio che c'è già nella canzone. La testa è raccordata alla coda con 120 ms presi dal
  brano subito dopo il taglio; loudness allineata al loop precedente (−11,8 LUFS), MP3 128 kb/s (1,0 MB, caricato solo
  quando si accende l'audio). Chromium lo decodifica a 62,440 s esatti (niente buco al giro). In `sound.js` entra nello
  stesso percorso di prima (filtro DJ Lato A ovattato / Lato B aperto, salite di tensione, abbassamento col player, mano
  sul disco) e le animazioni battono sulle sue casse (`LOOP_BEATS = 128`, `BPM = 123` anche per il groove di ripiego).
  **Da verificare con il committente:** il file viene da un download di YouTube a 48 kb/s; per il sito ufficiale meglio
  lo stesso taglio da un master (WAV), e la conferma dei diritti per l'uso sul web.
  I brani veri e propri suonano solo nel player Spotify integrato.
  Non si usano librerie di effetti con licenza "per video" (es. Epidemic Sound tramite Higgsfield): non coprono un sito web.

## Dati del progetto

- **Brand**: Emanuele Esposito (DJ, producer, sound engineer)
- **Settore** (`sector`): `music`
- **Sito ufficiale / hub**: https://emanueleesposito.komi.io/
- **Pubblico / obiettivo**: promoter, club, festival, agenzie di booking, fan. Obiettivo: booking.
- **Materiali**: `raw/emanueleesposito/` (press kit, `komi.json` = dati pubblici del profilo komi, `tracks.json`);
  foto ottimizzate in `media/photo/`, clip in `media/clips/`, scrub in `media/slowmo.mp4`.
- **Informazioni verificate**:
  - Press kit (testuale, in inglese): "Charismatic DJ, Music Influencer, Platinum and Gold Certified Records, hundreds
    released songs, dozens of collaborations with other Top Artists, over 100 Million Global Streams and 1# Shazam place
    with "It's Not Right" Song, is Ranked today among the worldwide top House, Afro and Electronic Music Artists, receives
    continuous support from many Radio Stations and interviews on Industry Magazines across the globe."
  - "Partner and Co-Owner of some Record Labels including "Switch Records" highly know for His skills as Writer, Composer,
    Producer and Sound Engineer, behind the name "audio-lab" His recording studio, It mainly deals with Mixing and Mastering
    and boasts the presence and continuous collaboration with Top Artists and International Record Labels."
  - "Started in Italy (Naples) at very early age, always devoted to House and Electronic Music, … perform as Dj in the most
    worldwide important clubs and festivals. Music Visionary always looking for new sound experiments and contaminations
    between different musical cultures. His way of interpreting the music is the perfect synthesis between the past and the
    present, a sound full of energy and emotional force give to His Dj sets a unique and recognizable style."
  - Top tracks (komi, 20 brani con anno, durata e link Spotify): `raw/emanueleesposito/tracks.json`.
  - Link ufficiali (komi): Instagram `instagram.com/emanueleespositodj`, Spotify artist `0dnLkdyWw9XCNQhGln0HZU`,
    YouTube `@emanueleesposito`, TikTok `@emanueleespositodj`, SoundCloud `emanueleesposito`, Beatport artist `59796`,
    Bandsintown `860911-emanuele-esposito` (date), form contatti sul komi.
  - Club e città: dai nomi dei file video ufficiali forniti (Shalvata Tel Aviv, Shore Club Casablanca, Mons Faraya Beirut,
    Society Doha, Tantra Ibiza, Therapy Ibiza, Solum Paris, Afrolokko Dakar, MonoHall Tbilisi, Warwick, The Abbey In The
    Jungle Treviso, Marriott Rabat, Hotel Casablanca, Eden Marrakech, Palermo, Almaza Bay Egitto).
  - Non verificato e quindi non scritto: prossime date (si rimanda a Bandsintown), numeri di follower, BPM, premi specifici.

## Concept

- **Idea portante**: **Lato A / Lato B**. Un vinile ha due facce: il Lato A è lo studio (carta grigio chiaro come i fondali
  delle foto ufficiali: producer, audio-lab, Switch Records, i brani), il Lato B è il club (nero: il DJ, il pubblico,
  le città). A metà pagina "si gira il disco": l'etichetta rossa del vinile cresce fino a riempire lo schermo.
- **Prodotto eroe**: Emanuele (foto ufficiali) e il suono (spettro di barre, tracklist, footage).
- **Processo raccontato dallo scroll**: cover del press kit → numeri → studio → tracce → giro del disco → club → mondo → booking.
- **Linee**: griglia di filetti che si disegna, crocino-cursore a tutta pagina, fader di avanzamento come un mixer,
  righello della tournée, righe della tracklist che si tracciano.
- **Palette**: carta `#e7e4e0`, inchiostro `#050203` (il nero della foto del press kit), grigio studio `#8e8a87`, rosso vinile `#e62b20`
  (4,65:1 con l'inchiostro) per superfici e titoli; per il testo piccolo `#c01a11` su carta e `#f0362b` su nero (contrasto AA).
  Blocchi di colore per sezione: Lato A su carta, club su nero, mondo su **rosso pieno**, booking su nero.
- **Font** (revisione: "un font più figo"): **Anybody** variabile (larghezza 50–150%) per i titoli: condensato a riposo,
  si allarga sotto il puntatore (tipografia elastica nell'hero e nel booking) e nelle entrate; **Onest** per i testi,
  **Martian Mono** per dati, tracklist ed etichette.
- **Tagli di sezione** (revisione: "animazioni che tagliano lo schermo in due"): tre pin in cui la faccia della sezione
  si spezza lungo una linea rossa e le due metà si aprono rivelando il colore della sezione dopo: orizzontale (Lato A → Lato B),
  verticale (club → mondo), diagonale (mondo → booking). Scrub morbido, nessun salto: sostituisce il vecchio "giro del disco".
- **Player integrato** (revisione: "aprirlo direttamente nella pagina in maniera figa"): clic su un brano → un pannello rosso
  si apre dalla riga cliccata fino a tutto schermo; vinile con la copertina come etichetta che gira, braccio che si posa,
  anello di avanzamento legato a `playback_update`, embed Spotify, precedente/successivo, Esc per chiudere.
  Revisione 8: dal player si cambia brano anche con la rotella (un gesto = un brano; sopra l'embed Spotify e quando il
  pannello ha contenuto da scorrere la rotella resta di chi la usa), con il gesto di lato al tocco e con le frecce
  della tastiera; sotto l'embed c'è il suggerimento "Scorri / Trascina di lato per cambiare brano".
  Revisione 6: il fondo del player è il colore predominante della copertina sul piatto (campi `bg`/`fg` in `tracks-data`,
  calcolati con `scripts/cover-colors.py`, testo nero o carta sempre ≥ 4.6:1). Con precedente/successivo il braccio si alza,
  il disco esce dal piatto girando, il colore della copertina nuova si allarga a cerchio dal centro del piatto, entra il
  disco nuovo e il titolo vecchio vola via lettera per lettera mentre il nuovo sale schiacciato dal basso; poi la puntina
  si riposa. Clic ripetuti chiudono subito il cambio in corso; chiudendo a metà non riparte nessun brano.
- **Loader che genera l'hero** (revisione 3): migliaia di punti girano come i solchi di un vinile; mentre la pagina carica
  si staccano dal basso verso l'alto e stampano il ritratto a mezzatinta nel punto esatto della foto dell'hero
  (minimo 2,6 s perché la stampa si veda). Al 100% si sceglie l'audio: "Metti la puntina" (musica + effetti), "Solo effetti" o "Senza audio".
  Entrando, il fondo del loader diventa trasparente, i punti si dissolvono nella foto vera e sale il titolo.
  Nei browser automatizzati dei test si entra da soli e in silenzio (`?gate` forza la scelta).
- **Suono** (revisione 3, `sound.js`, tutto sintetizzato):
  - fruscio del vinile appena percettibile sotto il groove (revisione 5: −15 dB e schiocchi più rari); groove house a 122 bpm (cassa, clap, charleston, basso, accordi La min / Fa / Sol / Mi min con eco);
  - filtro "da DJ": sul Lato A il groove arriva ovattato (il club sentito dallo studio), il taglio verso il Lato B lo apre;
    la velocità dello scroll apre il filtro; le animazioni (spettro, punti rossi) battono sulla cassa vera;
  - tagli: salita di tensione legata allo scroll, poi strappo (stereo nella direzione del taglio) e drop; scratch al cambio di lato;
  - tracklist: ogni riga suona una nota della pentatonica di La minore; studio e numeri: colpi sul disco e sul contatore;
    bio: soffio al cambio di paragrafo; ritratto a particelle: granelli che seguono la velocità del puntatore;
  - player: il disco del sito rallenta (backspin), si posa la puntina e il sottofondo tace finché suona Spotify;
  - interfaccia (revisione 5): click da tasto di mixer su tutto ciò che si preme (anche al tocco) e, con il mouse, un suono
    per ogni area al passaggio: tic sui link, nota per ogni clip del mondo, colpo sulle cifre, cursore che scorre sui canali
    dello studio, colpo e soffio sul video del club, scratch sui dischi, colpo morbido sulle foto, tic leggero sui testi;
  - tre modalità (revisione 5): **musica + effetti**, **solo effetti** (niente groove né fruscio, restano tutti gli effetti
    e le animazioni battono sul tempo simulato) e **silenzio**; si scelgono all'ingresso o dal menu del pulsante audio
    nella nav (scelta ricordata), audio sospeso quando la scheda è nascosta.
- **Hero "wow"** (revisione 7, `hero-fx.js`):
  1. *il disco si scratcha*: trascinando l'hero (mouse o dito; in verticale la pagina scorre come sempre) la mano va sul
     vinile: i solchi e il segno rosso seguono la mano, il groove si ferma come un piatto frenato e una voce di scratch
     segue la velocità del gesto, la foto si spezza in strisce sfasate con i canali RGB separati, il nome si inclina e si
     allarga; al rilascio il disco riparte (spin-up). All'ingresso il sito fa da solo uno scratch avanti-indietro e poi
     compare "← Trascina il disco →", che sparisce al primo scratch;
  2. *la luce sui solchi*: tra gli anelli ci sono microsolchi visibili solo nel riflesso della luce, con l'iridescenza
     dei vinili; la luce è il puntatore (senza puntatore gira piano da sola); lo scroll fa girare il disco più veloce;
  3. *il basso si vede*: a ogni cassa (vera con la musica, simulata senza) un'onda parte dal centro del disco e accende i
     solchi; sulla prima cassa di ogni battuta l'onda deforma anche la foto e fa sobbalzare le lettere del nome.
- **Call to action**: sì. Nav "Booking ↗" (komi, form contatti) sempre visibile; dopo la tracklist "Tutta la discografia ▶"
  (player integrato); finale con "Contatti e booking" + "Prossime date" (Bandsintown) + social.

## Storyboard

| # | Scena (id) | Scroll | Media | Tipografia / linee | Transizione |
|---|---|---|---|---|---|
| 0 | Loader | punti dai solchi al ritratto | ritratto a particelle → foto vera | contatore 000→100, "Metti la puntina" | dissolvenza dei punti nella foto |
| 1 | Hero `#hero` | lettere che salgono e si allargano, nome elastico sotto il puntatore | scontorno press kit su nero | EMANUELE / ESPOSITO in Anybody, spettro di barre | barre → carta |
| 2 | Bio `#bio` | pin, tre paragrafi parola per parola (gsap 006) | tre scontorni che si alternano a maschera, cerchio rosso | Anybody 68% | — |
| 3 | Numeri `#numbers` | contatori a rullo, larghezza 125% → 50% | — | 200M+, #1 Shazam, 3× Platino, 2× Oro (rev. 28) | filetti che si disegnano |
| 4 | Studio `#studio` | pin, ruoli con lettere mescolate (046) + fader | quattro scontorni (giacca, felpa, cappello, t-shirt), disco rosso | Autore/Compositore/Produttore/Sound engineer | maschere a inset |
| 5 | Tracce `#tracks` | righe che si tracciano, copertina che segue il puntatore | copertine Spotify | tracklist, nome che si allarga all'hover | clic → player integrato |
| 6 | Taglio `#flip` | pin, la carta si spezza in orizzontale | solchi di particelle | LATO A → LATO B | carta → nero |
| 7 | Club `#club` | pin, scrub del video | slow motion ufficiale | HOUSE / AFRO / ELECTRONIC in marquee opposti (024) | maschera che si apre da una linea |
| 8 | Taglio `#cut-world` | pin, taglio verticale | — | IL CLUB → IL MONDO | nero → rosso |
| 9 | Mondo `#world` | pin orizzontale (011) su rosso | 16 clip ufficiali | città giganti in outline, righello | — |
| 10 | Taglio `#cut-booking` | pin, taglio diagonale | — | NEXT → BOOKING | rosso → nero |
| 11 | Booking `#booking` | ritratto che si stampa con lo scroll | ritratto a particelle (scontorno hero) | nome elastico a tutta larghezza | — |
| — | Player | apertura dalla riga cliccata | copertina, embed Spotify | titolo che si allarga lettera per lettera | Esc / Chiudi |

## Checklist (da `docs/PROMPT-BASE.md`, con le deroghe sopra)

- [x] Video ufficiale scroll-driven (all-intra, `encode-scrub.sh`), un'unica ripresa
- [x] Niente 3D (deroga): profondità con piani tipografici
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing (pagina che si spezza e rivela la sezione dopo, riga → player a tutto schermo)
- [x] Transizioni non banali tra le scene (tre tagli: orizzontale, verticale, diagonale)
- [x] Reveal tipografici
- [x] Sezioni pinned
- [x] Cambi di luce/colore di scena (carta → nero → rosso → nero)
- [x] Particelle in Canvas 2D (solchi del vinile, ritratto a mezzatinta interattivo) + spettro di barre
- [x] Foto scontornate (Higgsfield `remove_background`)
- [x] Musica sempre integrata: player Spotify nella pagina, nessun rimando a open.spotify.com
- [x] Loader che genera l'hero (ritratto stampato dalle particelle, poi la foto vera)
- [x] Suono: groove sintetizzato filtrato per lato, effetti su tagli, tracklist, player e ritratto; picco −3,4 dB (registrato dal browser)
- [x] Microinterazioni (crocino, hover magnetici, fader, tipografia elastica, copertina che segue, varianti touch)
- [x] Fluidità: `perf.mjs` 60 fps, p95 16,7 ms, 0% frame > 33 ms, 0 long task, seek medio 8,7 ms
- [x] Zero errori in console e zero 404 (`test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop e mobile controllati (`shots.mjs`, tutte le sezioni a 10/50/90%)

## Stato e note

- Revisione 2 (dicembre 2026): scontorni, font Anybody, tagli di sezione, particelle, player integrato.
- Stato: pubblicato su Netlify (progetto `emanueleesposito-concept`); `test-sites.mjs --remote` PASS sul sito live.
- URL: https://emanueleesposito-concept.netlify.app
- Pesi: pagina ~11 MB (16 clip da 0,2–1 MB caricate solo quando entrano in vista, scrub 2,2 MB, foto e scontorni webp,
  copertine 21 webp piccole).
- Rete: il player usa `open.spotify.com/embed/iframe-api/v1` e gli embed Spotify; nessun dato utente inviato altrove.
- Autovalutazione (1-10): impatto visivo 9, originalità 9, fedeltà al brand 9 (solo dati del press kit e di komi),
  animazioni 9, qualità media 8 (footage da smartphone nei club, autentico ma non uniforme), fluidità 9, mobile 9,
  prestazioni 9, storytelling 9, complessiva 9.
- Revisione 3 (dicembre 2026): loader che genera l'hero, suono sintetizzato in tutto il sito.
- Revisione 4: groove più basso (−4,7 dB), foto ritoccate, player con entrata e uscita in un'unica sequenza e musica che
  non parte più dopo una chiusura immediata (ogni chiusura distrugge l'embed e scarta le risposte di Spotify in arrivo),
  Emanuele che nell'hero cresce con lo scroll (ancorato al viso) prima di essere coperto dalla persiana.
- Revisione 5: fruscio della puntina molto più basso (anche nell'effetto "puntina" del player), click e suoni d'area,
  modalità "solo effetti" nel loader e nel menu audio della nav.
- Revisione 6: player con il colore della copertina e cambio disco animato (vedi Concept → Player integrato).
- Revisione 8: nella tracklist il nome si allarga all'hover solo fin dove resta sullo stesso numero di righe
  (larghezza misurata riga per riga in `fitTrackNames`, ricalcolata al resize; sul tocco l'hover non allarga più nulla);
  dal player si cambia brano con rotella, gesto di lato e frecce.
- Revisione 9: i 16 clip della sezione Mondo sono stati rifatti dagli originali con `scripts/encode-clip.sh`
  (stessi punti di taglio di prima). Cause dei difetti: (1) alcuni originali sono HDR HLG (Beirut, Casablanca hotel)
  e senza tone mapping apparivano slavati e più chiari; altri sono "full range" (Paris) e uscivano schiacciati;
  (2) il vecchio encode era a 24 fps, che sul monitor a 60 Hz va a scatti (cadenza 3:2), e il bitrate variava da
  360 kb/s a 1,7 Mb/s. Ora: 540×960, 30 fps (29,97 per le sorgenti NTSC), BT.709 range video, CRF 21 con tetto 2,8 Mb/s,
  nessun audio, faststart. Il nome dei file non cambia. Gli originali 4K non sono nella repo: per rifarli si lancia
  `scripts/encode-clip.sh <originale> <uscita.mp4> <inizio frazione|Ns>`.
- Revisione 7: hero con scratch del disco, luce sui solchi e onda del basso (shader WebGL piatto in `hero-fx.js`).
- Revisione 37: Mondo senza riquadri neri. Ogni clip ha una copertina (il suo primo fotogramma, `media/clips/posters/`, 452 KB in tutto) che si carica quando il Club si avvicina, insieme ai video delle prime clip (4 su desktop, 2 sul telefono); le altre clip scaricano il video due schermi prima di comparire. Sul telefono l'intestazione "In consolle nel mondo · 01 / 16" sta su una riga.
- Revisione 36: menu fisso in alto che compare quando il film iniziale è finito e l'hero è composto (fascia del colore della sezione, voci Biografia → Mondo, voce attiva sottolineata in rosso; sotto i 1240 px pulsante Menu con elenco a tutto schermo, Esc per chiudere). Pulsante "Salta intro" visibile solo durante il film: non salta di colpo, fa scorrere la pagina da sola (circa 4 s) fino all'hero composto, così il film passa tutto.
- Revisione 35: meta `google-site-verification` nella home (metodo "Tag HTML"). Per la proprietà "Dominio" di Search
  Console serve il record TXT `google-site-verification=…` nel DNS di emanueleesposito.com: lo aggiunge il committente.
- Revisione 34 (SEO): tolto il noindex dalla home (`index, follow, max-image-preview:large`); la privacy resta
  `noindex, follow`. Titolo con le parole chiave ("DJ e producer House, Afro, Electronic · Napoli", in inglese
  "DJ & producer … · Naples"), og:description e og:locale tradotti. Canonical su emanueleesposito.com e hreflang
  it (`?lang=it`), en (`?lang=en`), x-default (`/`); con `?lang` il canonical punta a sé stesso. JSON-LD: WebSite,
  Person (profili ufficiali già linkati nella pagina) e Organization AUDIO-LAB S.r.l. Titoli h2 nascosti per bio e
  numeri. Nuovi `robots.txt` e `sitemap.xml` (con le alternative di lingua). I cookie `_ga` su GetTerms li aggiunge il committente.
- Revisione 33: Google Analytics tramite GTM-546CLR9S in `analytics.js` (home e privacy), **solo dopo il consenso**
  "Analytics" del banner GetTerms (evento `getterms:consent` o consenso già salvato), per la regola della rev. 29.
  Consent Mode v2: tutto negato di base, poi aggiornato con le scelte del banner (Marketing → ad_*). Lo snippet del
  committente caricava gtm.js subito: non va messo così. Informativa privacy aggiornata (statistiche solo con consenso,
  Google come terza parte, conservazione secondo l'account GA). Verifica: prima del consenso nessuna richiesta a Google.
- Revisione 32: cookie policy GetTerms, contatto = AUDIO-LAB S.r.l., booking@emanueleesposito.com. Immagine di
  condivisione orizzontale `media/share.jpg` (1200×630, screenshot dell'hero composto senza navigazione) con og:image
  assoluto su emanueleesposito.com, dimensioni, alt e `twitter:card` summary_large_image; `media/thumb.jpg` resta per il portfolio.
- Revisione 31: uscita dall'hero rifatta (`HERO_OUT` = 2,2 schermi). 1) Emanuele si ingrandisce verso chi guarda fino a
  2,6× (2,1× su telefono), zoom centrato sugli occhi; il nome si apre e la riga in outline si spegne; il magnete ha una
  fermata in più (`HERO_BIG`) con Emanuele a tutto schermo. 2) Solo dopo si rompe nei punti del loader (stessi punti di
  prima, misura costante sullo schermo grazie a `uZoom` nello shader) e il nome si spegne. 3) La pagina chiara sale dal
  basso come prima. Il canvas WebGL alza la risoluzione a gradini mentre cresce (fino a quella della foto). Crocino:
  nell'hero composto le linee sono bianche, a mezzo pixel e dietro Emanuele (`.hero__xh` nel pin, sotto la figura);
  fuori dall'hero restano rosse come prima.
- Revisione 30: dati societari nel footer della home (riga `.site-foot__co`, "P.IVA e C.F." / "VAT no.") e della pagina
  privacy; titolare del trattamento in `privacy.html` ora AUDIO-LAB S.r.l. con sede. Email per la privacy ancora
  booking@emanueleesposito.com (dal press kit, da confermare).
- Revisione 29 (privacy):
  1. **Font in casa**: Anybody, Martian Mono e Onest scaricati in `fonts/` (woff2, sottoinsiemi latin, latin-ext, math,
     symbols; licenza SIL OFL) con `fonts/fonts.css`; tolti i link a fonts.googleapis.com / fonts.gstatic.com. Spotify
     parte solo al clic su un brano (com'era già). Bandsintown (tour) parte solo dopo il consenso Marketing del banner
     (letto da `localStorage.getterms_cookie_consent` e dall'evento `getterms:consent`) o al clic su "Mostra le date".
  2. **Privacy policy**: il link del footer portava a una pagina GetTerms vuota (il piano attuale genera solo la Cookie
     Policy). Nuova `privacy.html` (IT/EN, stessa scelta lingua del sito) scritta su ciò che il sito fa davvero: niente
     moduli né statistiche, hosting Netlify, scelta cookie e preferenza audio salvate solo nel browser, Spotify e
     Bandsintown solo su richiesta, link esterni, base giuridica, tempi, diritti e reclamo al Garante. Titolare
     Emanuele Esposito, contatto booking@emanueleesposito.com (dal press kit): **da confermare**.
  3. **Banner**: già opt-in (GetTerms, impostazione globale); la scansione GetTerms non trova cookie. Aggiunta la **X**
     (iniettata nello shadow DOM del banner): chiude senza accettare, come "Rifiuta tutto", quindi restano solo i cookie
     tecnici. Sulla barra desktop sta centrata a destra con spazio riservato, al telefono in alto a destra.
  4. **Partita IVA**: non inserita, serve il numero vero (nessun dato inventato).
  5. **Form**: il sito non ha moduli (il contatto è il form ufficiale esterno su komi.io).
  6. **Controllo finale**: prima del consenso, in incognito, percorrendo tutta la pagina, l'unico dominio esterno
     contattato è gettermscmp.com (il banner stesso). Script di verifica nello scratchpad (`tnet.cjs`, `tcons.cjs`).
- Revisione 28: numeri e biografia aggiornati dal press kit. Bio (tre schermate, IT/EN): "DJ carismatico e producer
  visionario. 3 dischi di Platino e 2 d'Oro, centinaia di brani pubblicati, decine di collaborazioni con top artist." /
  "Oltre 200 milioni di stream nel mondo e il primo posto su Shazam con It's Not Right." / "Da oltre vent'anni, dai
  club underground di Napoli ai club e festival più importanti del mondo: un nome di riferimento di House, Afro ed
  Electronic." Numeri: 200 M+ stream globali, #1 su Shazam, poi due righe nuove con il contatore a rullo, 3× Dischi di
  Platino e 2× Dischi d'Oro (al posto della riga a parole "Oro & Platino"). Aggiornate anche le meta description.
  Al telefono un po' d'aria tra l'ultima riga della bio e il filetto. Studio e Switch Records erano già in linea col
  press kit. L'email booking del press kit non è stata aggiunta (il sito usa il form ufficiale): da decidere.
- Revisione 27: nuova sezione **Tour** (`#tour`) subito dopo la biografia, prima dei numeri. Dopo e non prima della
  bio perché l'uscita dall'hero (Emanuele che si dissolve, la carta che sale) è costruita per diventare la biografia:
  prima chi è, poi dove suona. Sezione chiara come le vicine: etichetta "● Live · date ufficiali", titolo "In tour
  nel mondo" (EN "On tour worldwide"), una riga di testo, l'elenco tra due filetti, il bottone "Tutte le date su
  Bandsintown" e il link a Booking. Nel fader c'è la nuova tacca "Tour" e la sezione entra nell'aggancio dello scroll.
  **Le date non sono scritte nel sito** (nessun dato inventato): le porta il widget ufficiale Bandsintown
  (`widgetv3.bandsintown.com`, artista `id_860911`, lo stesso profilo già linkato nel booking), caricato solo quando
  la sezione si avvicina, nella lingua della pagina, con colori e caratteri del sito (attributi `data-*` del widget e
  CSS sulle classi `bit-*`). Mentre carica si vede "Carico le date da Bandsintown…"; se il widget non arriva entro 12 s
  (rete, blocchi, consenso cookie) resta "Le date non si sono caricate qui: le trovi tutte su Bandsintown." con il
  bottone. Da verificare sul sito pubblicato: in questo ambiente Bandsintown è bloccato dalla rete, quindi l'elenco
  vero delle date non si è potuto vedere (e `scripts/test-sites.mjs` qui segnala la richiesta bloccata).
- Revisione 26: in "Scorri per continuare" il mouse è più grande (30×46 px invece di 20×31) e sta centrato sopra la
  scritta invece che di lato. Le misure del mouse sono in em, quindi la grandezza la decide il font-size (15px qui,
  10px nell'invito dell'hero, che resta accanto al testo). Al telefono il dito che sale è ingrandito nella stessa misura.
- Revisione 25: gli inviti a scorrere ("Scorri per continuare" dopo il loader e "Scorri, metti la puntina" nell'hero)
  hanno il mouse disegnato in CSS con la rotella rossa che scende e si spegne, come quando si scrolla, al posto della
  linetta. Sui touch (`hover: none` e `pointer: coarse`) diventa un dito che scorre verso l'alto lungo un filo. Con
  "riduci movimento" la rotella sta ferma. In più, finché il banner dei cookie è aperto in basso, la sua altezza
  (letta nello shadow DOM di GetTerms, `#gtCookieWidget`) va in `--cookie-h` e il bottone "Enter the world" e
  l'invito a scorrere salgono sopra la barra invece di finirci sotto; chiuso il banner tornano al loro posto.
- Revisione 24: la lingua la decide il browser, non più il paese. Prima lingua del browser in italiano (`it`, `it-IT`,
  `it-CH`…) → tutto in italiano; qualsiasi altra → tutto in inglese. Anche il banner dei cookie GetTerms segue la
  pagina (versione `/it` o `/en-us`, caricata dallo script in testa; il blocco automatico è identico nelle due lingue e
  resta sincrono). `?lang=it|en` (selettore IT / EN nel footer) forza la lingua solo per quella visita; la vecchia
  scelta salvata in `localStorage` viene cancellata. Tolta la funzione Netlify `netlify/edge-functions/lang.js`.
- Revisione 23: il banner dei cookie (GetTerms) ora è una barra a tutta larghezza in basso, al posto della
  scheda di prima. Cambio fatto nelle impostazioni del banner su GetTerms (aspetto "banner"), nessuna modifica al
  codice del sito. Al telefono la barra copre il bottone "Enter the world" finché non si accetta o rifiuta.
- Revisione 21:
  - **zoom d'attesa**: finito il loading la foto 1 si avvicina piano verso gli occhi (fino a 1,2×, 1,16× al telefono,
    in 9 s), dove poi entra la camera del video; dopo 2,6 s compare "Scorri per continuare" / "Scroll to continue".
    Appena si scorre lo zoom si scioglie nel movimento del video (entro il primo 3,5% del film);
  - **doppia lingua**: l'italiano resta nell'HTML, l'inglese sta in `i18n.js` (testi, etichette, aria-label, alt,
    titolo e descrizione, player, menu audio, vinile 3D "Side A/B", paesi delle clip, "with" nei crediti dei brani).
    Scelta della lingua: dalla revisione 24 decide la lingua del browser (vedi sotto); nel footer il selettore IT / EN.
    Le informative GetTerms puntano a `/it` in italiano e a `/en-us` in inglese; il banner dei cookie resta quello di
    GetTerms (lingua gestita da loro);
- Revisione 22: nuova uscita dall'hero al posto della persiana a strisce bianche. Emanuele avanza appena, diventa il
  ritratto a punti quadrati del loader (bianchi, qualcuno rosso: shader in `hero-fx.js`, uniform `uOut`), resta un
  attimo, poi i punti salgono colonna per colonna e si spengono, prima quelli in basso; intanto la pagina chiara sale
  dal basso con un bordo obliquo che si raddrizza, con un filo rosso sul bordo, e diventa la biografia. Senza WebGL la
  foto si spegne e basta.
- Revisione 20: il bottone principale a fine loading dice "Enter the world" (sotto resta "Entra con musica ed effetti");
  al telefono la scelta dell'audio sta in basso, al posto del contatore 100 che sparisce quando compare il bottone
  (prima stava in alto, sopra la faccia stampata a punti). Desktop: stessa posizione di prima, in basso a destra.
- Revisione 19: giro completo al telefono (360, 384, 393, 400 e 412 px, schermate ogni mezzo schermo).
  - Studio ("Autore / Compositore…"): nell'emulatore il testo non si taglia; sul telefono del committente il pin era più
    largo dello schermo (larghezza misurata da ScrollTrigger in un momento sbagliato), quindi testo tagliato e foto e
    mixer fuori schermo. Rete di sicurezza: nessun pin può superare la larghezza dello schermo. In più la sezione è
    ridisegnata per il telefono: testo in alto (anche la riga su Switch Records, prima nascosta), sotto un palco che
    riempie lo schermo con la foto grande, il disco rosso dietro, il numero a contorno e il mixer 3D in primo piano;
  - Mondo: il mappamondo copriva i nomi dei locali; ora le clip salgono e il mappamondo sta nella fascia bassa;
  - cambio lato: "Lato A / Lato B" al telefono era piccolo in mezzo allo schermo vuoto, ora riempie la larghezza;
  - desktop invariato (ricontrollati studio e mondo a 1440×900). Da riprovare sul telefono del committente.
- Revisione 18: nuova apertura (sostituisce il prototipo `?intro=2` della revisione 17, tolto dal codice; resta nel
  commit `647e8fd`).
  - **video**: l'ultimo generato su Higgsfield con Happy Wan (`happy_wan`, job `ffdc3595-1532-438b-a608-92b0e20c265f`,
    15 s, 854×480, generato dal committente): parte dalla foto 1 (dolcevita) su nero, entra nell'occhio, vola sopra un
    festival immaginario, gira attorno a Emanuele alla console, rientra nell'occhio ed esce sulla foto 2 (braccia
    conserte) su nero. `scripts/check-video.sh`: piano sequenza OK (nessun taglio, salto o dissolvenza).
    Ricodificato all-intra senza audio in `media/film.mp4` (24 fps, crf 26, 4,3 MB; nessun ingrandimento oltre i 480p);
  - **loader**: il video si scarica intero in memoria e l'avanzamento del loader è il suo download (tre quarti) più font e
    foto; i punti a mezzatinta stampano la foto 1 (`media/cut/intro.webp`, ritaglio della foto scontornata del
    committente) man mano, nel punto esatto del primo fotogramma. Rete lentissima: dopo 12 s si entra comunque e il
    video arriva dall'indirizzo diretto;
  - **scroll**: l'hero è un pin di 8 schermi di film (7 al telefono) + 1,1 di composizione + 1,3 di uscita come prima. Il
    video segue lo scroll fotogramma per fotogramma; sopra al video ci sono le due foto nitide nei punti misurati sul
    primo e sull'ultimo fotogramma (registrazione con scarto medio ~6 livelli di grigio), quindi inizio e fine non
    sembrano 480p. Durante il festival il filtro della musica si apre (scena B), prima e dopo torna lo studio;
  - **composizione**: sull'ultimo fotogramma la foto 2 (è `media/cut/hero.webp`, misurata dentro il fotogramma) si
    stringe fino al posto della foto dell'hero, entrano griglia, nome, solchi, testi e spettro, poi la foto passa al
    canvas WebGL dell'hero (stessa foto nello stesso punto) e da lì è l'hero di sempre (scratch, tipografia elastica,
    scratch dimostrativo la prima volta). Menu e aggancio: nel film si scorre libero, punti di arrivo a inizio film,
    ultimo fotogramma e hero composto;
  - "riduci movimento": niente film, l'hero di prima;
  - verificato su desktop 1440×900 e iPhone 13 emulato (sequenza di fotogrammi a varie quote, nessun errore), test-sites
    PASS. Da verificare su dispositivi veri: fluidità dello scrub e peso (4,3 MB scaricati prima di entrare).
  - Note: il video è a 480p (sfocato a tutto schermo nella parte centrale): si può ingrandire con l'upscale di
    Higgsfield (a pagamento). Sulla console del DJ si intravede un marchio del produttore delle consolle, piccolo e
    sfocato: la regola dei video senza loghi non è rispettata del tutto. Il video ha musica generata: non usata (muto).
- Revisione 17, **prototipo** dell'apertura "I solchi sono la sua faccia": si vede solo con `?intro=2` nell'indirizzo, il
  sito senza parametro apre come prima (loader a punti). File: `intro-fx.js` (un quad WebGL, uno shader), aggancio in
  `main.js` (`INTRO2`, `enterDisc`), `sound.js` (`preload`/`arm`/`drop`), `hero-fx.js` (`sync`).
  - caricamento: un disco di vinile rosso gira a piena velocità al centro; i suoi anelli sono la media della foto
    ufficiale lungo ogni circonferenza (calcolata una volta), quindi hanno i colori di pelle, barba e maglia; attorno al
    disco un arco rosso segna l'avanzamento. Con la mano (mouse o dito) il disco si frena e si intravede il volto;
  - ingresso ("Metti la puntina" o le altre due scelte): il piatto frena in 1,35 s con il backspin, la sfocatura
    angolare si accorcia (anelli → archi → volto nitido) e il disco si ferma dritto mentre la camera stringe sul volto,
    a tutto schermo su fondo rosso; 0,4 s di silenzio (solo fruscio);
  - drop: il brano parte dalla prima cassa con il filtro aperto (si richiude sul Lato A dopo 8 s), la camera arretra
    fino all'hero, il rosso implode nel centro, il nome entra largo e si stringe, compaiono nav e griglia; il canvas
    dell'apertura si scambia con quello dell'hero (stessa foto, stessi solchi, stesso punto, segno rosso allineato);
  - niente lampeggi ripetuti: un solo passaggio rosso → nero. Con "riduci movimento" e senza WebGL resta l'apertura di sempre.
    Qualità adattiva: se i primi fotogrammi sono lenti il canvas scende di risoluzione;
  - verificato su desktop e iPhone 13 emulato fotogramma per fotogramma (timeline esposta come `window.eeIntro`), con musica,
    senza errori in console. Non verificato: la fluidità su telefoni veri (il browser di prova non ha scheda grafica).
  - Da decidere con il committente: se diventa l'apertura definitiva (e si toglie il loader a punti), se il disco rosso
    resta anche nell'hero, se lo scratch dell'hero deve rimpastare il volto in anelli. Il banner dei cookie al primo
    accesso copre il centro dello schermo proprio durante l'apertura: conviene spostarlo in basso (GetTerms `configure_widget`).
- Revisione 16: tolta la `concept-note` (decisione del committente); il footer `.site-foot` ora firma "Fatto da
  Two Buttons" e ha i link Privacy Policy e Cookie Policy. Privacy e cookie tramite GetTerms (getterms.io): pacchetto
  "Emanuele Esposito" creato con il credito AppSumo del committente (token `kVOhv`, widget `0e62353c-…`), per
  `https://emanueleesposito-concept.netlify.app` (se il sito passa su un dominio definitivo va aggiornato in GetTerms).
  Script del banner (blocker + widget, en-us) primo nel `<head>`; il player Spotify funziona sia con "Accept" sia con
  "Reject All". Da fare nel pannello GetTerms: compilare la Privacy Policy (la pagina ospitata è vuota finché non si
  completa il questionario) e cambiare il contatto della Cookie Policy, ora impostato sull'email dell'account.
- Revisione 15:
  - **menu sul fader**: la levetta a destra (A/B) ora si usa. Si trascina (o si clicca sulla guida) e la pagina va in quel
    punto; passandoci sopra compaiono le voci Inizio, Biografia, Numeri, Studio, Tracce, Club, Mondo, Booking, ognuna sulla
    sua tacca (alla quota della sezione) e la voce della sezione a schermo resta accesa in rosso. Cliccando una voce si
    arriva al punto in cui la sezione è leggibile (per la bio il primo paragrafo intero, non l'inizio vuoto del pin).
    Tastiera: la levetta è uno slider (frecce = sezione precedente/successiva, Home/Fine). Telefono: la barra di
    avanzamento in fondo si trascina col dito (fascia di presa di 22 px) e sopra compare il nome della sezione;
  - **aggancio delle sezioni**: quando lo scroll si ferma (240 ms dopo l'ultimo gesto) la pagina si porta al punto di
    arrivo più vicino nella direzione del gesto (basta un quarto del tratto, al massimo il 14% dello schermo, per passare al
    blocco dopo): un paragrafo della bio per volta, un ruolo dello studio per volta, una didascalia del club per volta,
    inizio/fine delle sezioni e dei tagli. Nelle sezioni più alte dello schermo (numeri, tracce, booking) e nella striscia
    orizzontale del Mondo si scorre libero. Niente aggancio durante il trascinamento del fader, con il player aperto e con
    "riduci movimento". La mappa dei punti si rifà a ogni refresh di ScrollTrigger;
  - **lettere tagliate**: le parole del nome nell'hero hanno una maschera (`overflow: hidden`) per l'ingresso dal basso;
    quando le lettere saltano o si stirano uscivano dal bordo alto e venivano tagliate. La maschera ora ha 0,3 em di spazio
    in più sopra (compensato, il nome non si sposta). Nella bio le parole nascoste restano al 130% (prima 105%): sotto il
    paragrafo spuntavano le punte delle lettere degli altri paragrafi.
- Revisione 14: tutti gli oggetti 3D nello stile "lattina" (vedi sopra), con ombre vere (`shadowLight`/`shadowFloor` in
  `fx3d.js`, `VSMShadowMap`):
  - Mondo: il globo a punti diventa un **mappamondo pieno** davanti alle clip, in basso a destra (raggio ~0,19 dell'altezza;
    sul telefono ~1/4 della larghezza). Oceano carta e terre inchiostro (maschera `media/land.png` rifatta a 2048×1024,
    21 KB, sempre da Natural Earth), meridiani e paralleli leggeri, vernice satinata (clearcoat + riflessi da una stanza
    finta). Galleggia appena sopra la pagina: l'ombra morbida cade in basso a destra, anche sulle clip che gli passano
    sotto, e respira mentre la palla sale e scende. Segue il puntatore con inerzia (si sposta e ruota); con lo scroll gira
    sulla città della clip a schermo, le rotte rosse si disegnano (e fanno ombra), la città attiva pianta uno spillo rosso
    che pulsa sulle casse;
  - bio: il vinile ha un'ombra portata vera sulla pagina (prima era un alone quasi invisibile); va un po' verso il
    puntatore oltre a inclinarsi e si stacca dalla pagina sulle casse. Canvas più grande (`inset: -35%`) e ritaglio della
    foto allargato a destra perché l'ombra non venga tagliata;
  - tracklist: la busta e il disco proiettano un'ombra vera che li segue (prima una macchia sfocata); l'ombra si allontana
    quando la busta si stacca o parte verso il player;
  - studio: il banco fa ombra sulla pagina e manopole e cursori fanno ombra sul metallo; si sposta un poco verso il puntatore;
  - club: invariato (i laser sono luce, non hanno ombra).
  Sottofondo: loop di un minuto da "It's Not Right" (vedi sopra).
- Revisione 13: globo 3D nel Mondo, dietro le clip (`.world__globe`, tra la scritta delle città e il binario). Le terre
  emerse sono ~17.000 punti (11.000 sul telefono) su una spirale di Fibonacci, tenuti dove la maschera `media/land.png`
  è terra: 720×360 a 1 bit (5 KB), rasterizzata da Natural Earth 1:50m (pubblico dominio) tramite il pacchetto
  `world-atlas` (ISC). Le coordinate delle 16 città stanno nell'HTML (`data-geo` su ogni `.clip`). Con lo scroll il
  globo ruota sulla città della clip a schermo, che sta in alto sul globo (dove le clip lasciano spazio), e disegna la
  rotta verso la successiva (archi di cerchio massimo, con una scia di luce in testa); la città attiva alza un perno e
  un anello, che pulsano sulle casse. Entrando il globo arriva girando. Il mouse lo inclina; sul tocco giroscopio o
  oscillazione lenta. Desktop: a destra, raggio ~0,42 dell'altezza; telefono: mezzo globo che sale dal fondo, con i
  punti più leggeri per non disturbare le didascalie.
- Revisione 12: la busta non si gira più (con passaggi veloci finiva sulla copertina sbagliata): la copertina è sempre
  quella del brano sotto il puntatore e cambia con un piccolo scatto. Il vinile della bio è sempre di scorcio
  (almeno ~29 gradi, il puntatore non lo riporta mai di fronte), con spessore, camera più vicina e ombra sul fondo.
  Aggiunto anche il mixer (proposta 3), chiesto in questa revisione: nello Studio i quattro fader piatti diventano un
  banco in metallo spazzolato di scorcio (riflessi da una stanza finta con PMREM), per ogni canale tre manopole, il fader
  e un meter a LED, con l'etichetta di nastro del ruolo. Il puntatore è una lampada che scorre sul metallo, le manopole
  lo guardano, il fader sotto il puntatore sale (con il suono "slide"); i fader seguono lo scroll leggendo i fader 2D,
  che restano nel DOM nascosti (`has-mixer`), e i cursori dei ruoli attivi diventano rossi; i meter saltano sulle casse.
  Tocco: giroscopio o oscillazione lenta.
- Revisione 11: tre oggetti 3D che seguono il puntatore (`fx3d.js`):
  - bio: il cerchio rosso diventa un vinile rosso in 3D, spostato dietro la testa come un'aureola (con `has-vinyl`);
    si inclina verso il puntatore, il riflesso dei solchi segue la luce, gira a 33⅓ giri, pulsa sulle casse e a ogni
    paragrafo si gira (etichette Lato A / Lato B disegnate in canvas). Tocco: giroscopio dove il browser lo dà senza
    permesso, altrimenti ondeggia da solo e con lo scroll;
  - tracklist: la busta del brano sotto il mouse esce in 3D (copertina vera, ombra, luce), segue il puntatore con
    inerzia, si inclina con la velocità, si gira per cambiare brano e il vinile (etichetta = copertina) scivola fuori;
    al click il disco esce del tutto mentre si apre il player. Sostituisce la copertina 2D. Tocco: busta più piccola
    nell'angolo in basso a destra, mezza fuori dallo schermo, con il brano al centro dello schermo;
  - club: 7 laser (rossi e bianchi) da un'americana appena sopra lo schermo, cilindri con nebbia in shader, sommati
    alla slow motion con `mix-blend-mode: screen`; inseguono il puntatore o il dito con ritardi diversi, si accendono
    sulle casse (modulazione morbida, niente lampeggi pieni), senza puntatore spazzano da soli.
- Revisione 10: sottofondo = loop dell'audio del suo video "Typical Day" (vedi sopra). Da fare: confermare titolo e diritti
  della musica, o sostituirla con un master pulito;
  rimozione della `concept-note` se il sito diventa quello ufficiale.

## Aggiornamento dicembre 2026

- Tasto play in basso a sinistra (`autoplay.js`): la pagina scorre da sola a 0,38 schermi al secondo, per registrare i video.
- "Salta intro" rallentato: circa 10 s invece di 4, così il film iniziale si vede tutto.
