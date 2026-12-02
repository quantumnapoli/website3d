# Napoli Basket — Il basket è Napoli

## Prompt del progetto

> Creiamo le live intro, diciamo due o tre sezioni per Napoli Basket. L'idea è fare una cosa del genere, ma gli effetti devono essere straordinari.
>
> Non generare video; utilizza XSplit eventualmente solo per le immagini se serve. Le immagini dei giocatori non so dove le puoi trovare, perché il sito attualmente non si vede. Se ti serve qualcosa, mi fai delle domande. I crediti da spendere su InVideo Studio in totale sono meno di 50.

(Riferimento visivo: mockup fornito dal committente — hero "Il basket è Napoli", barra prossima partita, quick link, carosello "La rosa", barra stagione.)

Risposte del committente: immagini con Higgsfield (solo immagini, < 50 crediti); logo e dati partita a segnaposto; foto giocatori da cercare online
(sito ufficiale: https://www.napolibasketball.com/en/roster-maschile, al momento non raggiungibile dal container).

## Dati del progetto

- **Brand**: Napoli Basket (Napoli Basketball)
- **Settore**: `sport`
- **Sito ufficiale**: https://www.napolibasketball.com/
- **Materiali ufficiali** (scaricati da napolibasketball.com il 2/12/2026): logo SVG in `media/brand/logo.svg`, 13 foto scontornate dei giocatori in due pose in `media/players/` (originali in `raw/napolibasket/official/`).
- **Informazioni verificate**: rosa 2026/27, numeri, ruoli e nazionalità dalla pagina ufficiale "Men's Roster"; capitano da Wikipedia; Alcott Arena (capienza 3.890, campo 28 × 15 m, inaugurata nel 2003, ex PalaBarbuto) e 3 foto dalla pagina ufficiale "Arena"; classifiche LBA ed EuroCup dalla pagina ufficiale "Classifica" (`standings.js`, lette il 2/12/2026); scheda, statistiche e storia di Marco Spissu dalla sua pagina ufficiale (la storia è tradotta in italiano; le medie il sito le indica come "dati dimostrativi").
- **Segnaposto dichiarati**: avversario, data e ora della prossima partita.

## Concept (v2, fedele al mockup del committente)

- **Loader** (`loader.js`): le linee del campo si disegnano col caricamento, lo stemma sta dentro un cronometro dei 24 secondi
  le cui tacche si accendono, dietro una percentuale gigante si riempie di ciano; alla fine lampo, lo stemma si ritira e le
  lame diagonali si aprono sulla home mentre parte l'intro dell'hero.
- **Hero**: titolo "Il basket è Napoli" a sinistra, tre giocatori a destra davanti al Golfo, tagli di luce diagonali.
  Ogni giocatore si accende prima come contorno neon della sagoma (canvas 2D dal canale alfa), poi esce dal contorno
  con una maschera che sale. Parallasse al puntatore su desktop; da mobile i giocatori occupano la metà bassa con i due
  pulsanti in fondo.
- **Prossima partita**: barra del mockup (LBA, stemmi, data e luogo, countdown, CTA). I 4 accessi rapidi stanno in fondo alla pagina.
  La partita è inventata su richiesta del committente.
- **Intermezzo**: il pallone olografico (sfera di puntini 3D + nucleo con lo stemma, immagine Higgsfield
  `media/hero/ball-core.webp`, fulmini 3D e lampi) si costruisce già grande sotto la barra della partita, come nel mockup.
  Allo scroll sale al centro, poi i puntini lo lasciano e disegnano il Vesuvio sulla foto del Golfo mentre il pallone, intero,
  scende in basso a destra e lì scoppia in scintille; dall'esplosione esce "Una squadra.", che si ingrandisce dalla Q
  e fa da porta verso la rosa: la rosa sale sopra la coda della sezione, così arriva senza tempi morti
  (e la prima card si costruisce più svelta).
- **La rosa**: card grande al centro, laterali appena visibili (in neon, oscurate). La card attiva si costruisce
  (bordo che si disegna), il neon traccia la sagoma, poi esce il giocatore dietro una linea di scansione.
  Foto 1 ↔ foto 2 ogni ~3 s (o al tocco) con la stessa linea di scansione, mai un taglio secco.
  Frecce, swipe, trascinamento e tastiera.
- **Card in 3D**: ogni card è un palco a piani (fondo, numero, giocatore, velatura, nome a quote diverse, `translateZ`);
  il giocatore esce dalla cornice in alto e ai lati e viene avanti; la card si inclina col mouse (da touch oscilla piano).
  Il giocatore è intero e nitido, senza maschere né sfumature: il nome sta sulla maglia, leggibile grazie all'ombra del testo
  e al ruolo su targhetta scura.
- **Modal "Vedi tutta la rosa"**: tutte le 13 card, ognuna si costruisce quando entra in vista; hover/tocco = cambio foto.
- **La rosa in numeri**: contatori e campo disegnato allo scroll con i giocatori per ruolo, filtrabili (dati da `players.js`).
- **Classifica**: blocco con le prime 5 di LBA e il Napoli in rilievo (riga che si solleva in 3D, contatori, forma ultime 5);
  "Classifica completa" apre un modal a schermo intero con le schede LBA Serie A ed EuroCup Gruppo C, zone playoff/retrocessione.
- **Alcott Arena**: racconto orizzontale guidato dallo scroll, con le foto ufficiali che si aprono e scorrono in parallasse e i numeri dell'arena.
- **Transizione tra pagine** (`transition.js`): quattro lame diagonali chiudono lo schermo, al centro lo stemma dentro un anello
  neon che si disegna e il nome della destinazione; all'arrivo lampo, lo stemma si ritira e le lame si aprono verso l'alto.
- **Scheda giocatore (`spissu.html`)**: dalla card di Spissu ("Scheda →", anche nel modal della rosa) si passa con la transizione a stemma.
  Sagoma al neon davanti al numero 0 gigante, campo di particelle Three.js, presentazione audio da speaker con barre di frequenza
  e sottotitoli parola per parola (sul nome il titolo salta e le particelle esplodono a tempo), medie ad anello, grafico partita per
  partita (punti + valutazione), tabella, la storia che si accende parola per parola.
- **Palette e font**: navy #040b1c, ciano #2bbcf0, bianco; Barlow Condensed 900 italic + Barlow.
- **Call to action**: sì — "Biglietti" in nav, "Acquista i biglietti" in hero e partita, tutte verso il sito ufficiale.

## Audio

`media/audio/spissu-intro.mp3`: presentazione da speaker, ElevenLabs (voce "Alberto Arte", eleven_v4), 2 prove, usata la prima.
I tempi delle parole per i sottotitoli sono in `spissu.js` (`SCRIPT`). Parte da sola quando si arriva dalla card; aprendo la pagina
direttamente i browser bloccano l'audio finché non si tocca la pagina (il pulsante mostra "Tocca per ascoltare").

`media/audio/crowd.mp3`: tifo di palazzetto in loop, ElevenLabs Sound Effects (~50 crediti), reso continuo con ffmpeg
(crossfade 2 s, loudnorm). Suona a volume molto basso su tutto il sito e si abbassa mentre parla lo speaker.

Effetti sonori (`sound.js`, sintetizzati con Web Audio, nessun file): soffio stereo quando si sposta la card, scansione al cambio
foto, colpo all'apertura dei modal, "tic" su link e pulsanti. Il pulsante equalizzatore in nav accende/spegne tutto
(scelta salvata tra le pagine).

## Media (Higgsfield, gpt_image_2_6_flare, 5 immagini, ~11 crediti, nessun video su richiesta)

gulf (16:9), gulf-v (9:16), crowd (arena e sagoma anonima generate e poi scartate).

Hero in alta risoluzione (`media/hero/`): Spissu, Tote, Caruso rifatti con gpt_image_2_6_flare a 1k (688×1024) partendo
dalle foto ufficiali, poi riilluminati in stile poster (controluce ciano, toni blu, come il mockup) e scontornati con il
background remover di Higgsfield. Il contorno neon resta solo come effetto d'ingresso, poi si spegne (nessun bordo).
Foto 2 di Spissu (`media/players/spissu-2.webp`) rifatta con entrambe le braccia intere. Pallone olografico con lo
stemma: stesso modello, 1024×1024, 2 varianti, usata la prima. In tutto 5 immagini (~3,75 crediti) + 3 scontorni.

## Checklist

- [x] Nessun video (richiesta del committente: vince sul PROMPT-BASE)
- [x] Scena Three.js narrativa con camera movement (dolly, crane)
- [x] Parallax multilivello (fondali, particelle, testo, puntatore)
- [x] Morphing (pallone → Vesuvio)
- [x] Transizioni non banali (neon → giocatore, scanner tra le foto, dissolvenza a bordo luminoso, iris)
- [x] Reveal tipografici (char reveal)
- [x] Sezioni pinned (intermezzo del pallone)
- [x] Illuminazione dinamica (luce chiave che ruota con lo scroll)
- [x] Effetti particellari
- [x] Microinterazioni (cursore, magnetic, tilt, swipe/drag/tastiera sulla rosa)
- [x] Zero errori in console (`scripts/test-sites.mjs` PASS desktop e mobile)
- [x] Foto ufficiali dei giocatori (card DOM: il giocatore esce dalla cornice; foto 1 ↔ foto 2 con scanner) e logo ufficiale
