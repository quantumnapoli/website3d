# Napoli Basket — Il basket è Napoli

## Prompt del progetto

> Creiamo le live intro, diciamo due o tre sezioni per Napoli Basket. L'idea è fare una cosa del genere, ma gli effetti devono essere straordinari.
>
> Non generare video; utilizza XSplit eventualmente solo per le immagini se serve. Le immagini dei giocatori non so dove le puoi trovare, perché il sito attualmente non si vede. Se ti serve qualcosa, mi fai delle domande. I crediti da spendere su InVideo Studio in totale sono meno di 50.

(Riferimento visivo: mockup fornito dal committente — hero "Il basket è Napoli", barra prossima partita, quick link, carosello "La rosa", barra stagione.)

Risposte del committente: immagini con Higgsfield (solo immagini, < 50 crediti); logo e dati partita a segnaposto; foto giocatori da cercare online
(sito ufficiale: https://www.napolibasketball.com/en/roster-maschile, al momento non raggiungibile dal container).

**Aggiornamento: video richiesti dal committente il 2/12/2026.** Il vincolo "Non generare video" del prompt originale
(riportato sopra testualmente) non vale più: il committente ha chiesto esplicitamente la sequenza video "Dal Golfo al parquet"
(budget ~100 crediti Higgsfield). Vedi la sezione Video.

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

## Media (Higgsfield, gpt_image_2_6_flare, 5 immagini, ~11 crediti; video aggiunti il 2/12/2026, vedi sezione Video)

gulf (16:9), gulf-v (9:16), crowd (arena e sagoma anonima generate e poi scartate).

Hero in alta risoluzione (`media/hero/`): Spissu, Tote, Caruso rifatti con gpt_image_2_6_flare a 1k (688×1024) partendo
dalle foto ufficiali, poi riilluminati in stile poster (controluce ciano, toni blu, come il mockup) e scontornati con il
background remover di Higgsfield. Il contorno neon resta solo come effetto d'ingresso, poi si spegne (nessun bordo).
Foto 2 di Spissu (`media/players/spissu-2.webp`) rifatta con entrambe le braccia intere. Pallone olografico con lo
stemma: stesso modello, 1024×1024, 2 varianti, usata la prima. In tutto 5 immagini (~3,75 crediti) + 3 scontorni.

## Video — "Dal Golfo al parquet" (MAGI-2, richiesti dal committente il 2/12/2026)

Sezione pinned "superwow" con video scrubbato allo scroll: un'unica ripresa da drone notturna e continua, in due clip
concatenate (B parte dall'ultimo fotogramma reale di A) e unite in `golfo.mp4`.

Scene previste:
1. **Clip A**: notte blu sul Golfo, Vesuvio sullo sfondo, luci della città riflesse sull'acqua; il drone avanza basso
   sull'acqua, sale sul lungomare, sorvola i tetti, punta il palazzetto con la facciata vetrata ciano e scende verso l'ingresso.
2. **Clip B**: dall'ultimo fotogramma di A il drone attraversa le porte a vetri, percorre un corridoio buio (il buio è fisico,
   il tunnel), sbuca sopra l'arena piena di tifosi in blu e azzurro con fasci di luce e haze, poi scende in crane fino
   alla vista dall'alto del cerchio di centrocampo vuoto (niente logo: lo stemma va sopra in HTML/WebGL).

| clip | scena | prompt (sintesi) | durata | crediti | esito check-video | file |
|---|---|---|---|---|---|---|
| A | Golfo → tetti → ingresso palazzetto | "single continuous drone shot… flies low over the water, rises over the rooftops, cyan glass arena, descends to the entrance" (testo → video, senza start_image) | 10 s | 25 | OK: nessun taglio, salto o dissolvenza; contact sheet pulito | `media/golfo-a.mp4`, `golfo-a-mobile.mp4`, `golfo-a-poster.jpg/.webp`, `golfo-a-last.jpg/.webp` (spostati in `raw/`) |
| B (prova 1, scartata) | ingresso → arena → centrocampo | start = ultimo frame di A, end = keyframe dall'alto; "flies through the glass entrance…" | 10 s | 25 | SCARTATA: salti a 0,6-0,9 s e vera dissolvenza (vetro verde sovrapposto all'arena) | — |
| B | ingresso → corridoio → arena → centrocampo | start = ultimo frame reale di A, end = keyframe dall'alto del cerchio vuoto; "glass doors slide open… dark concourse corridor… out over the court, cranes down" | 10 s | 25 | OK a occhio: lo script segnala "dissolvenza" a 1,7 s, verificata fotogramma per fotogramma: è il corridoio che si scurisce mentre la camera avanza (geometria continua, nessuna immagine sovrapposta) | `media/golfo-b.mp4`, `golfo-b-mobile.mp4`, `golfo-b-poster.jpg/.webp`, `golfo-b-last.jpg/.webp` |
| A+B | ripresa unica | concatenazione senza transizioni (tolti il frame duplicato in coda ad A e il primo di B) | 19,9 s | — | OK: nessun taglio/salto, giunzione liscia (YDIF costante ~10); stessa segnalazione del corridoio a ~11,7 s | `media/golfo.mp4`, `golfo-mobile.mp4`, `golfo-poster.jpg/.webp`, `golfo-last.jpg/.webp` |

Keyframe (gpt_image_2_6_flare, 2,25 crediti l'uno, riferimenti: `media/gulf.webp` e le 3 foto ufficiali dell'arena):
golfo di notte (generato ma non usato: per errore la clip A è partita senza start_image e il risultato era già valido),
arena a 45° (scartato: non abbastanza dall'alto), cerchio di centrocampo dall'alto (end_image della clip B).
Sorgenti e prove in `raw/napolibasket/golfo/`.

**Crediti spesi**: 3 video MAGI-2 × 25 = 75 + 3 immagini × 2,25 = 6,75 → **81,75 crediti**. Clip rigenerate: 1 (B, per la dissolvenza).

File finali: all-intra (`scripts/encode-scrub.sh`), 24 fps, nessun audio. Desktop 1280×720, mobile 720×406.
`golfo.mp4` ricodificato a crf 32 per restare sotto ~5 MB. Il corridoio buio di B (~1,6-2,8 s di B, ~11,6-12,8 s di `golfo.mp4`)
è un buon punto per un cambio di testo in HTML.

**In pagina** (`flight.js`, sezione `#golfo` tra la classifica e "La casa", 560vh desktop / 460vh mobile):
- il sito usa solo `golfo.mp4` / `golfo-mobile.mp4` + `golfo-poster.webp`; le clip singole, i last frame e i jpg sono in
  `raw/napolibasket/golfo-extra/` (non pubblicati). Il video si carica a tre schermate di distanza (`preload="none"`).
- bande cinema che si chiudono, mirino con REC e timecode reale della ripresa, barra di avanzamento;
- tre scritte HTML allineate alla ripresa: "Parte dal mare" (golfo), "Attraversa la città" (tetti, esce nel corridoio buio),
  "E si accende qui" (spalti);
- finale: lo stemma cade sul cerchio di centrocampo (centrato a x 50%, y 47,7% come l'ultimo fotogramma, rotateX 28°),
  lampo, scossa, tre onde d'urto ciano, whoosh + suono di apertura; le bande si riaprono su "La casa".
- Nota test in locale: serve un server con richieste Range (es. `npx http-server`), `python3 -m http.server` non permette il seek.

## Checklist

- [x] Video scroll-driven in piano sequenza "Dal Golfo al parquet" (richiesti dal committente il 2/12/2026; il vincolo "nessun video" è superato)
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

## Effetti extra (solo codice, senza Higgsfield — 2/12/2026)

Ogni effetto ha il suo modulo `fx-*.js` + `fx-*.css`, con un proprio canvas che disegna solo quando la sezione è a schermo.

| Effetto | Dove | File |
|---|---|---|
| **Formazione 3D**: i 13 giocatori come sagome olografiche in cerchio su parquet riflettente; trascina per ruotare, click/tap → la camera vola sul giocatore e apre la scheda (dati da `players.js`), lista di bottoni da tastiera | `#formazione`, dopo la rosa | `fx-formazione.*` |
| **Tiro da tre**: pallone a puntini su parabola guidata dallo scroll, scia, canestro olografico con retina che si deforma, lampo, scintille, "Ciuff." e swish sintetizzato | `#tiro`, dopo i numeri | `fx-tiro.*` |
| **Parquet LED**: campo FIBA 28 × 15 m dietro "La casa"; il cursore accende linee e griglia di LED con una scia, tap = onda; senza puntatore una luce guida percorre il campo | `#casa` | `fx-parquet.*` |
| **Stemma a particelle**: `logo.svg` campionato in 38k particelle (15k mobile) che arrivano dallo sciame, seguono il cursore in un vortice e si ricompongono; esplosione in uscita | `#stemma`, prima della barra stagione | `fx-stemma.*` |
