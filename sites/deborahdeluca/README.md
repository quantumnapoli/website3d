# Deborah De Luca — She Sleeps

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Concept non ufficiale, da proporre all'artista. Lingua del sito: **inglese**. Commenti e documenti: italiano.

## Prompt del progetto

> Deborah De Luca
> Giuseppe Ottaviani
> Indira Paganotto
>
> Studia bene questi 3 artisti e crea delle esperienze straordinarie.

Indicazioni del committente valide per tutti i siti di DJ (date sul sito di David Guetta, `sites/davidguetta/README.md`):

> Devi creare sempre qualcosa di memorabile: all'inizio ci deve essere l'homepage che deve essere un'animazione gestita dallo scroll. Inoltre, i blocchi non possono essere tutti uguali: cambia colore ad ogni scroll, e ognuno deve avere qualcosa di incredibile che si porta da un blocco all'altro.

Dalle revisioni di Guetta: niente di "pacchiano", molta cura tipografica, una foto vera in apertura che fa dire "wow".

## Dati del progetto

- **Brand**: Deborah De Luca, DJ e producer techno, nata a Scampia (Napoli) nel 1980; etichetta Sola_mente (2013)
- **Settore** (`sector`): `music`
- **Sito ufficiale**: non trovato (il dominio `deborahdeluca.com` è parcheggiato, senza prove che fosse suo)
- **Pubblico / obiettivo**: concept da proporre all'artista e al management
- **Materiali forniti**: nessuno. Logo da chiedere al management: il nome è composto in tipografia.
- **Foto**: [Sterne und Bass-Feb 2017-Deborah de Luca-Flyingpixel-8541.jpg](https://commons.wikimedia.org/wiki/File:Sterne_und_Bass-Feb_2017-Deborah_de_Luca-Flyingpixel-8541.jpg),
  di **Denis Apel**, Wikimedia Commons, **CC BY-SA 4.0** (Sterne und Bass, E-Werk Berlino, 5 febbraio 2017). Ha gli occhi
  chiusi: è il ritratto di *She Sleeps*. Ritagliata, scontornata, ritoccata in duotono: la versione modificata resta
  CC BY-SA 4.0, credito in apertura e nel footer. Il file è segnalato su Commons per i diritti della persona: per il
  pitch va sostituita con una foto stampa autorizzata. Originale in `raw/deborahdeluca/ref/` (ignorato da git).
- **Informazioni verificate**: `FACTS.md` (fonti per riga, livello snippet: prima del pitch ogni riga va riaperta).
  Da NON usare: il dato sanitario del 2024, la vita privata, la posizione DJ Mag 2025 (dedotta), il remix di *Children*
  senza anno, la F1, eventi 2027.

## Concept

- **Idea portante**: *She Sleeps.* Il secondo album (2020) è "a tribute to my past problems with sleep, night and
  darkness". Il sito è **una notte intera, dalle 22:00 all'alba**: ogni blocco è un'ora, ha il suo colore, e nella nav
  al posto dell'anno scorre un **orologio** (22:00 → 06:00) legato allo scroll.
- **Elemento che passa da un blocco all'altro: il carillon della nonna.** Tra le sue ispirazioni cita "the sound of a
  music box, a prayer or a nursery rhyme from her grandmother". Un cilindro da carillon con le punte è già una
  sequenza, come una drum machine: è il ponte tra l'infanzia a Napoli e la techno a 140 BPM.
  - **Apertura (pin, tutta guidata dallo scroll)**: la foto a occhi chiusi, in duotono notturno; il titolo SHE SLEEPS
    in Anybody che **respira** (larghezza da 150 a 50 e ritorno, lenta come un respiro). Scorrendo la foto diventa un
    **retino di punti** (halftone, la luminanza dà la dimensione dei punti), poi il retino **si avvolge su sé stesso**
    e diventa il cilindro del carillon, con le punte al posto dei punti; il cilindro gira con lo scroll e un pettine
    di lamelle si accende quando una punta lo tocca.
  - Poi i punti/punte cambiano forma a ogni blocco (vedi storyboard): le **Vele** di Scampia (volumi triangolari a
    gradoni), un **trattino basso** (Sola_mente: da sola), la **griglia a 16 passi** che pulsa a 140 BPM, l'**anello
    dello stadio** vuoto, il cilindro che si srotola nel **muro di LED** di Times Square, le cifre DJ Mag, e all'alba il
    carillon che rallenta e si ferma.
- **Particelle**: un unico sistema di punti (shader proprio, come su Guetta) con forme campionate o generate; i punti
  hanno dimensione variabile (retino) e un leggero battito a 140 BPM.
- **Colore per blocco = ora della notte**: fondo a cerchio che si apre dai punti, nav e testo che seguono.
  22:00 night `#0D1530` · 23:00 sodium `#FF7A1A` (lampioni di Napoli) · 00:00 ink `#08080A` · 01:00 club red `#E3122D`
  (la luce delle foto) · 02:00 concrete `#9A9DA3` (Vele) · 03:00 violet `#3B1F7A` · 04:00 azzurro `#3FA2E6` (stadio
  Maradona) · 05:00 LED white `#F4F6FA` · 06:00 dawn `#F3D2C1`.
- **Tipografia**: **Anybody** (OFL, larghezza 50–150, peso 100–900) per titoli, orari e numeri, con la larghezza
  animata (respiro, compressione a tempo); **Hanken Grotesk** (OFL) per testi ed etichette.
- **Effetti GSAP dal catalogo**: letter shuffle sull'orologio e sulle etichette, highlight per parola sulla citazione
  di *She Sleeps*, testo gigante orizzontale per "THE TECHNO QUEEN OF NAPLES".
- **Call to action**: nessun sito ufficiale da linkare: il finale chiude con i link verificati (Spotify, SoundCloud,
  Beatport) solo se confermati, altrimenti con la firma "Sola_mente" e i crediti.

## Video

- **Generatore**: Higgsfield **MAGI-2** (`magi_2`), una clip, 16:9, senza audio.
- **Scena**: un'unica ripresa da drone che scivola bassa sul **mare calmo del Golfo di Napoli nell'ora blu prima
  dell'alba**, verso la sagoma del **Vesuvio**; le luci della costa ancora accese, il cielo che schiarisce piano.
  Nessuna persona, nessuna barca con scritte, nessun testo.
- **Uso**: sfondo scrubbato allo scroll nell'ultimo blocco (05:00 → 06:00, l'alba), a tutto schermo, fuso col colore.
  File: `media/gulf.mp4` (+ poster `gulf-poster.jpg`).

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | Golfo di Napoli, ora blu | `gpt_image_2_6_flare` 16:9 2k, solo prompt: drone a ~3 m sul mare calmo, Vesuvio a due cime (Somma a sinistra, Gran Cono più alto a destra) al centro dell'orizzonte, luci arancio della costa accese, cielo blu notte → bagliore pesca dietro il vulcano, nessuna barca/persona/testo | — | 2,25 | — (immagine controllata a occhio) | `raw/deborahdeluca/gulf/gulf-key.png` |
| gulf | 06:00 Dawn, sfondo scrubbato | `magi_2` 16:9, `start_image` = keyframe, audio off: "single continuous shot", drone che scivola basso e costante verso il Vesuvio, increspature che passano sotto la camera, luci della costa accese, cielo che schiarisce piano (nessun sole), stessa luce e inquadratura | 8 s (194 fotogrammi a 24 fps dopo l'encode) | 20 | OK al 1° tentativo: nessun taglio, salto o dissolvenza; contact sheet controllato (ripresa unica, sagoma stabile, nessun testo) | `media/gulf.mp4` 1280×720 all-intra 2,4 MB · `media/gulf-poster.jpg` 1920×1080 · `media/gulf-mobile.mp4` 720×406 all-intra 0,9 MB (+ `gulf-mobile-poster.jpg`) |

Crediti spesi: **22,25** (keyframe 2,25 + video 20). Clip rigenerate: nessuna. Nota per la regia: l'avanzamento della camera
è lieve (il Vesuvio resta quasi della stessa grandezza, come da drone basso a molti km); il movimento si legge nel mare
che scorre sotto e nel cielo che passa dal blu al rosa: è questo che lo scroll fa avanzare. Originale MAGI-2 1080p in
`raw/deborahdeluca/gulf/gulf-raw.mp4`, versioni GOP pre-encode in `raw/deborahdeluca/media-gop/`.

## Storyboard

| # | Ora | Blocco | Colore | Punti / 3D | Testo (inglese) |
|---|---|---|---|---|---|
| 1 | 22:00 | Apertura (pin ~520svh) | night | foto → retino → cilindro del carillon | SHE SLEEPS · "a tribute to my past problems with sleep, night and darkness" |
| 2 | 23:00 | Scampia | sodium | le Vele, volumi a gradoni | Born 23 July 1980 in Scampia, Naples. Music saved her (parafrasi) |
| 3 | 00:00 | Riccione → Verona | ink | i punti scendono come una pista vista dall'alto | Waitress, then dancer in Riccione; first DJ gig in Verona; Giuseppe Cennamo taught her to mix |
| 4 | 01:00 | Sola_mente | club red | un solo trattino basso | 2013, her label Sola_mente; "I worked solo for 11 years" (titolo Mixmag); 50th release in 2019 (19 Calls); SOLAMENTE280 in 2026 |
| 5 | 02:00 | The rooftop | concrete | le Vele di nuovo, una sola luce sul tetto | 9 July 2020, a Mixmag stream from a rooftop of the Vele, alone, for *She Sleeps* |
| 6 | 03:00 | 140 BPM | violet | griglia a 16 passi che pulsa | Ten (2018) · She Sleeps (2020) · Hard Pop (2024) · Hard Pop Vol. 2 (2025) |
| 7 | 04:00 | The empty stadium | azzurro | anello delle gradinate vuoto | 5 July 2021, Stadio Diego Armando Maradona, streamed |
| 8 | 05:00 | Times Square | LED white | il cilindro si srotola in un muro di LED | 21 May 2024, Hard Pop pop-up in Times Square |
| 9 | 05:30 | The Techno Queen of Naples | ink | cifre DJ Mag | Pete Tong, BBC Radio 1 Essential Mix 2019 · DJ Mag: #93 2020, #50 2022, #46 2023, #81 2026 |
| 10 | 06:00 | Dawn | dawn + **video** | il carillon rallenta e si ferma | crediti, Sola_mente |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Apertura con la foto, guidata dallo scroll, memorabile
- [x] Video MAGI-2 scrubbato, piano sequenza, nessun testo nei frame
- [x] Scena Three.js narrativa, punti che cambiano forma, parallasse
- [x] Un colore per blocco (ore della notte) con passaggio a cerchio; orologio nella nav
- [x] Reveal tipografici (larghezza variabile), sezioni pinned, microinterazioni (puntatore e touch)
- [x] Desktop e mobile verificati, fallback senza WebGL, `prefers-reduced-motion`
- [x] Zero errori in console, screenshot guardati, `impeccable detect`

## Implementazione

**File**: `index.html` (10 sezioni con `data-theme`, `data-hour`, `data-label`), `style.css`, `main.js` (modulo ES, three da
`_shared/vendor`), `media/photo/dd.jpg` + `dd-lum.png` (desktop, 560×321) e `dd-m.jpg` + `dd-m-lum.png` (mobile, 440×554),
`media/gulf*.mp4` + poster, `media/fonts/` (Anybody, Hanken Grotesk, `OFL.txt` con i copyright).

**Foto**: `8541-1920.jpg` (Denis Apel, CC BY-SA 4.0) ritagliata senza il braccio a sinistra e la console col logo in basso,
sfondo abbassato con `prep-hero-photo.py` (PREFIX `dd` e `dd-m`), duotono notte (blu #0D1530 → viola → pesca → crema),
dissolvenza in basso; la mappa `-lum` è la luminanza del risultato e guida il diametro dei punti del retino.

**Apertura (pin lungo, tutto scrubbato)**: foto piena → SHE SLEEPS in Anybody che respira su `'wdth'` (ticker, periodo 5,4 s)
→ la citazione si accende parola per parola → il piano della foto si apre a retino cella per cella (shader) → scambio con
~17.800 punti (desktop, 176×101; mobile 78×98 ≈ 7.600) → il piano si avvolge in un cilindro nello shader
(x → angolo, `R = W/(2πw)`, interpolato da `uWrap`) → il cilindro si corica, gira (2,6 giri desktop, 2 mobile) e diventa il
rullo del carillon: i punti più chiari diventano spilli e un pettine di denti (InstancedMesh) si accende quando uno spillo passa
l'angolo di contatto.

**Storyboard a punti**: un solo `THREE.Points` con attributi `aFrom/aTo` e uno shader che passa da forma a forma con uno
scatto a metà morph; forme: le Vele (linee di spigolo, a gradoni, viste quasi di testa), la strada con i lampioni,
il trattino basso ancorato a `.sola__bar`, il tetto con una sola luce, la griglia a 16 passi che pulsa a 140 BPM,
l'anello dello stadio, il muro di LED (il cilindro si srotola, testo HARD POP da canvas), le cifre DJ Mag (93, 50, 46, 81),
polvere. All'alba il carillon rallenta e si ferma col viso di fronte sopra il video del golfo (`scrubVideo`, caricato
a `top 320%`, maschera sfumata nel colore del blocco).

**Nav**: orologio 22:00 → 06:00 ancorato all'`offsetTop` delle sezioni, minuti interpolati, shuffle di cifre al cambio
d'ora; etichetta della sezione con shuffle di lettere; colore e velo di fondo per tema; cambio colore dei blocchi a cerchio
dalla posizione proiettata del gruppo 3D. Puntatore e touch spostano i punti vicini.

**Fallback**: senza WebGL foto statica e colori di blocco in CSS; `prefers-reduced-motion` senza respiro, senza scatti, testi visibili.

**Prestazioni misurate** (`scripts/perf.mjs`, 15 s, Chromium headless + SwiftShader, DPR 1):

| viewport | fps | p95 | frame > 33 ms | frame > 50 ms | long task | seek video |
|---|---|---|---|---|---|---|
| desktop 1440×900 | 39,4 | 50 ms | 14,3 % | 3,6 % | 34 (2,1 s) | 102 × 12,8 ms |
| mobile 390×844 | 59,6 | 16,8 ms | 0,1 % | 0,1 % | 1 (87 ms) | 138 × 8 ms |

Il desktop su GPU software paga il fill rate di ~18k punti a schermo intero: su GPU vera non è un limite, ma resta il punto
da tenere d'occhio. DPR massimo 1,5; nessun `getImageData` nel ciclo di render (la luminanza si legge una volta all'avvio).

**Verifiche**: `test-sites.mjs --only=deborahdeluca` PASS (desktop e mobile, zero errori); 7 giri di screenshot con contact
sheet; `impeccable detect`: segnalazioni di contrasto sul colore di fondo statico (falsi positivi: il colore reale dei blocchi
sta nel livello `.bg` fisso), etichette orarie mantenute perché sono l'orologio del concept.

## Stato e note

- Stato: **online** su https://deborahdeluca-3d-concept.netlify.app (Netlify, site id `26c6552e-c08c-4679-a211-4fb2115c1362`; concept, `noindex`). Verificato dopo il deploy con `test-sites.mjs --remote` (desktop e mobile, zero errori) e screenshot.
- Da fare prima del pitch: foto stampa autorizzata al posto di quella Commons; logo; riaprire le fonti di `FACTS.md`.
