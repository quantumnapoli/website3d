# Joseph Capriati — Metamorfosi

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

Prompt in vigore (terza richiesta del committente, riportata testuale):

> https://stupendous-bavarois-c12ea2.netlify.app/
>
> Noi dobbiamo prendere questo sito e stravolgerlo. Fallo mondiale.
>
> Lascia solo queste due animazioni iniziali, magari le inverti: parti da quella di sotto, dove c'è "Dance with me", e la metti sopra. Però poi aggiorna tutti i dischi con lo stile che stiamo facendo, con FTGISAP, vedi tu. Deve essere mondiale.

Come è stato letto:

- restano **solo le due sequenze di fotogrammi** (il live "Dance with me" e il volto che va in frantumi), **invertite**:
  si apre con "Dance with me", poi il volto;
- tutto il resto è rifatto da zero; la discografia ("tutti i dischi") è il cuore del nuovo sito;
- "FTGISAP" è la dettatura di **GSAP**: effetti presi dal catalogo `docs/gsap/README.md` e riscritti in `main.js`;
- "vedi tu": direzione creativa libera, dentro le regole della repo.

Questo README prevale su `docs/PROMPT-BASE.md` dove divergono: **nessun nuovo video Higgsfield** (le due sequenze
originali sono il contenuto scroll-driven, il committente ha chiesto di tenerle), testi del sito in inglese come
l'originale (commenti del codice in italiano).

### Richieste precedenti (storia del progetto)

> https://stupendous-bavarois-c12ea2.netlify.app/
>
> Puoi analizzarlo? Lo miglioro, perché va molto a scatti. Mi piace come funziona. non c'è lenis

> ricostruiscilo nella repo come nuovo sito con le correzioni

Da quelle richieste è nata la prima versione (ricostruzione fedele e fluida, ramo `vm/gifted-cannon-78yu0s`). Da lì
arrivano i materiali e la classe `FrameSequence`; struttura, regia, discografia, storia e booking sono nuovi.

## Dati del progetto

- **Brand**: Joseph Capriati (DJ e producer, Napoli)
- **Settore** (`sector` in `sites.json`): `music`
- **Sito di partenza**: https://stupendous-bavarois-c12ea2.netlify.app/ (Next.js, sul Netlify del committente: non si tocca)
- **Pubblico / obiettivo**: promoter e fan; obiettivo booking.
- **Materiali**: tutti dal sito di partenza, già convertiti nella prima versione: 121 + 97 fotogrammi WebP
  (`media/live`, `media/hero`, set desktop `d/` e mobile `m/`), sei copertine, `jc-logo.svg`, testi.
  Derivati creati per questa versione, dagli stessi file:
  - `media/records/covers.webp`: atlante 3×2 delle sei copertine (texture della busta);
  - `media/records/labels.webp`: sei etichette, ricavate da ciascuna copertina sfocata e portata sul suo colore;
  - `media/records/<id>.webp`: copertine singole per il fallback senza WebGL e il movimento ridotto;
  - `media/live/cut-d.webp`, `cut-m.webp`: scontorno dell'artista dal primo fotogramma (serve a far passare
    "Dance" dietro di lui e "With me" davanti).
- **Informazioni verificate**: solo ciò che c'era nel sito di partenza (titoli, formati e anni delle uscite, bio,
  citazione, `booking@josephcapriati.com`, `instagram.com/josephcapriati`) e ciò che si legge sulle copertine
  (guardate una per una): "feat. James Senese", "Taken from Metamorfosi LP", "The Remix Collection",
  "Masters At Work Remixes", "with Eric Kupper feat. Byron Stingily". **Nessuna tracklist, nessun numero di
  catalogo, nessuna data oltre l'anno**: non erano nei materiali e non sono stati inventati.
- **Limite di questa sessione**: l'host del sito di partenza non è raggiungibile dall'ambiente di lavoro
  (non è tra gli host consentiti). Il confronto è stato fatto sulla ricostruzione fedele già in repo.

## Concept

- **Idea portante**: *Metamorfosi* è il titolo dell'album e la regola del sito. C'è **un solo oggetto** che non
  esce mai di scena e cambia forma: il volto va in frantumi, i frammenti si ricompongono in un vinile, il vinile
  diventa doppio, CD, cassetta, triplo, poi invade lo schermo e diventa il fondo della storia; alla fine la sua
  etichetta cremisi riempie tutto e diventa la pagina del booking.
- **Prodotto eroe**: il disco (WebGL, `records.js`), dopo le due sequenze dell'artista.
- **Processo raccontato dallo scroll**: palco → volto → frantumi → dischi (sei uscite, sei formati) → storia → booking.
- **Particelle**: i frammenti del volto: triangoli di una griglia polare (9 anelli × 32 settori; 7 × 20 su mobile)
  che partono sparsi e arrivano a comporre **esattamente** la superficie del disco.
- **Morphing / trasformazione**: frammenti → 12" → 2×12" → CD → cassetta → 3×12" → 12" → disco a tutto schermo →
  disco gigante inclinato → etichetta a tutto schermo. La busta si gira (retro = copertina successiva) e i dischi
  rientrano prima di uscire nella nuova formazione.
- **Palette e font**: tre blocchi a colore pieno, niente sfumature decorative: nero `#0a0a0a` (palco e storia),
  pietra `#d9d7d2` (i dischi, come un tavolo da studio fotografico), cremisi `#d11f22` (booking). Ogni uscita ha
  un colore d'accento preso dalla sua copertina. Font: Archivo variabile, extra-largo (`font-stretch: 125%`,
  peso 900) per i titoli, come nel poster ufficiale; Archivo normale per il testo.
  Gli shader WebGL scrivono sRGB "grezzo": il cremisi del disco è identico al cremisi CSS, così il cambio di fondo
  sotto il disco non si vede.
- **Call to action**: sì. "Booking →" sempre in barra; finale "Request booking" (`mailto:` reale) e Instagram.

## Effetti GSAP dal catalogo (`docs/gsap/README.md`), riscritti in `main.js`

| # catalogo | Effetto | Dove | Variante touch |
|---|---|---|---|
| 002 mouse_move_parallax | tre piani che seguono il puntatore | apertura: "Dance" dietro, artista, "With me" davanti | i piani si separano con lo scroll |
| 046 letter_shuffle_reveal | lettere mascherate in ordine casuale | titolo dell'uscita, solo quando cambia davvero | uguale (è legato allo scroll) |
| 027 random_letter_drop | lettere che cadono ruotando | "Joseph Capriati" si frantuma insieme al volto | uguale |
| 006 paragraph_highlight | parole che si accendono in sequenza | i tre capitoli della storia | uguale |
| 005 staggered word reveal | parole in ingresso a cascata | citazione | uguale |
| 024 opposing_marquee | due righe opposte, velocità dallo scroll | testa del booking | uguale |

In più: trascinamento del disco (mouse: angolo attorno al centro; touch: scorrimento orizzontale, lo scroll
verticale resta libero), pulsanti magnetici (solo puntatore fine), indice delle uscite cliccabile.

## Video

Nessun nuovo video (deroga motivata sopra): le due sequenze di fotogrammi su canvas sono il contenuto scroll-driven.
`FrameSequence` scarica i blob 6 alla volta, li decodifica con `createImageBitmap` fuori dal thread principale in una
finestra mobile (−5/+10 fotogrammi) e ridisegna solo quando il fotogramma cambia, con dissolvenza tra adiacenti.

## Storyboard

Tutte le scene "pinnate" usano `position: sticky` dentro sezioni alte, sovrapposte con margini negativi: nessun pin
di ScrollTrigger, nessun salto al refresh. Le timeline sono in `scrub: true`.

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Live | 500vh | sequenza 121 fotogrammi; foto ferma all'inizio, ritratto veloce, palco lento, spinta finale | "DANCE" pieno **dietro** l'artista, "WITH ME" a contorno **davanti**; poi "Dance with me" in riga sul palco | i due titoli escono in direzioni opposte, lo scontorno svanisce |
| 2 | Volto | 460vh (−200vh di sovrapposizione) | sequenza 97 fotogrammi: il volto si incrina e va in frantumi | "Joseph / Capriati" sale per lettere, poi le lettere cadono | entra con un'iride circolare dal centro; esce in dissolvenza sui frammenti |
| 3 | Dischi | 620vh | frammenti → disco → busta → sei uscite con cambio di formato | "The Sound of Napoli.", poi scheda dell'uscita (numero, formato, titolo, crediti, anno, cosa c'è in copertina) e indice a sei voci | il fondo passa da nero a pietra sotto i frammenti; alla fine il disco invade lo schermo |
| 4 | Storia | 520vh | disco gigante inclinato che gira; la fascia del "brano in ascolto" avanza a ogni capitolo | "From Napoli to the world.", tre capitoli (numero a contorno, titolo, parole che si accendono), citazione | l'etichetta cremisi cresce fino a riempire lo schermo |
| 5 | Booking | — | il WebGL si spegne: il fondo è lo stesso cremisi | marquee a due righe, "Book Joseph." per lettere | pulsanti magnetici; piede nero |

La barra di navigazione segue il blocco che ha sotto (`data-nav`): chiara sul nero, scura sulla pietra, bianca sul
cremisi; mentre il disco nero le passa sotto si fa da parte, perché né il testo scuro né quello chiaro sarebbero
leggibili a metà.

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Contenuto fotorealistico scroll-driven: due sequenze di fotogrammi su canvas (deroga: nessun nuovo video)
- [x] Scena Three.js narrativa: un oggetto che attraversa quattro sezioni, con zoom e spostamenti legati allo scroll
- [x] Parallax multilivello (tre piani in apertura; ombre, dischi e busta a profondità diverse; rig inclinato dal puntatore)
- [x] Morphing (frammenti → dischi nei sei formati → fondo → etichetta)
- [x] Transizioni non banali (iride, frantumi che diventano disco, disco che diventa fondo, etichetta che diventa pagina)
- [x] Reveal tipografici (lettere casuali, caduta, parole accese, righe mascherate, marquee)
- [x] Sezioni pinned (tutte e quattro le scene, in sticky)
- [x] Illuminazione dinamica e profondità (riflesso del vinile che segue puntatore e rientro dei dischi, ombre morbide, iridescenza del CD)
- [x] Effetti particellari (frammenti)
- [x] Microinterazioni (cursore, pulsanti magnetici, disco da trascinare, indice; varianti touch)
- [x] Fluidità misurata (sotto), fallback senza WebGL, `prefers-reduced-motion`
- [x] Caricamento: loader fino al primo fotogramma; la seconda sequenza parte 1,5 s dopo; cache lunga su `/media/*`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop (1440×900) e mobile (390×844) guardati uno per uno (`scripts/shots.mjs`)

## Verifiche fatte

- `scripts/test-sites.mjs --only=josephcapriati`: **PASS**.
- `scripts/shots.mjs`: oltre 60 punti di scroll desktop e 40 mobile, inclusi i passaggi tra le scene e il ritorno
  verso l'alto (lo stato si ricompone correttamente tornando indietro).
- `scripts/perf.mjs` (Chromium headless, GPU software: valori assoluti pessimisti):

  | | fps | frame > 33 ms | long task |
  |---|---|---|---|
  | mobile 390×844 | 58,3 | 0,7% | 5 |
  | desktop 1440×900 | 34,5 | 27% | 188 |

  Profilo per sezione su desktop: le due sequenze di fotogrammi stanno a 60 fps (17–19 ms medi); i frame lunghi
  cadono tutti nelle scene WebGL e sono costo di riempimento dello shader in GPU software a 1440×900.
  **Da verificare su una GPU vera.**
- Trascinamento del disco: provato con mouse e con tocco (lo scroll verticale non viene bloccato).
- Rilevatore di design (`impeccable detect`): 9 segnalazioni. Corrette 7: tolte le etichette in maiuscoletto sopra
  i titoli (quattro), interlinea dei capitoli a 1,35, citazione in maiuscole e minuscole, punto pulsante sostituito
  da una linea che invita a scorrere. Lasciate 2 (`cramped-padding`), falsi positivi: lo stage a tutto schermo ha
  i margini sui blocchi di testo interni; nell'indice delle uscite il filo superiore è la barra di avanzamento e
  il testo ha 13 px di respiro.
- Senza WebGL: al posto dell'oggetto compare la copertina dell'uscita attiva; fondo e barra cambiano in dissolvenza.
- Movimento ridotto: pagina statica (poster delle due sequenze, discografia in griglia, capitoli in colonna, barra a fondo pieno).
- Pesi: fotogrammi desktop 9,1 MB, mobile 5,1 MB (scaricati in streaming, solo il set del dispositivo);
  texture dei dischi 0,34 MB; HTML + CSS + JS del sito 95 KB non compressi.

## Stato e note

- Stato: riscritto in questa versione ("Metamorfosi"); pubblicazione su Netlify `josephcapriati-3d-concept`
  (mai sul progetto del sito di partenza).
- URL: https://josephcapriati-3d-concept.netlify.app
- Autovalutazione: l'apertura a tre piani e la metamorfosi dei formati sono i due momenti forti, e il filo unico
  (un oggetto che non esce mai di scena) tiene insieme la pagina. Punti deboli noti: nessuna prova su hardware
  reale (né GPU desktop né telefono); il test `--remote` non è eseguibile da questo ambiente; il segno bianco ad
  arco sulle etichette serve a far leggere la rotazione ed è una scelta grafica, non un dato del disco reale; le
  etichette sono un'astrazione delle copertine, non le etichette vere dei vinili (non erano nei materiali).
