# Emanuele Esposito — Lato A / Lato B

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Questo README prevale su entrambi dove li deroga (vedi "Deroghe").

## Prompt del progetto

> Facciamo il sito anche per Emanuele Esposito. Dobbiamo utilizzare animazioni strafighe con GSAP, però molto flat.  Quindi giocare con i testi, con linee, tutto quello che possiamo fare senza utilizzare il 3D becero e molto pacchiano.

Materiali allegati dal committente: press kit PDF, profilo Instagram `@emanueleespositodj`, link hub
`https://emanueleesposito.komi.io/`, due cartelle Dropbox (foto ufficiali; video: aftermovie, clip dai club,
videoclip ufficiali, podcast).

## Deroghe (decise dal prompt del committente)

- **Niente Three.js / WebGL**: il committente chiede esplicitamente un sito *flat*, "senza il 3D becero".
  Il `body` dichiara `data-no-webgl`; tutto è DOM + SVG + GSAP (solo `transform` e `opacity`).
- **Niente video generati con Higgsfield**: il committente ha fornito footage ufficiale dai club. Lo scrub allo scroll
  usa una ripresa ufficiale (slow motion, un'unica ripresa continua 55,2–63,4 s di `001 - Emanuele Series Of Slow Motions.mov`).
  `check-video.sh` segnala "salti/dissolvenze" a 0,46 / 1,88 / 3,1 / 6,3 s: sono variazioni delle luci del club
  (strobo e fumo), verificate sul contact sheet, non tagli.
- Gli ingredienti del PROMPT-BASE si traducono in flat: profondità = piani tipografici a velocità diverse;
  morphing = disco/etichetta che diventa schermo pieno, barre che diventano pagina; particelle = spettro di barre
  che reagisce alla velocità dello scroll; luce dinamica = cambio di "lato" (carta studio → nero club → rosso vinile).
- **Musica di sottofondo**: non inserita. Nel materiale non c'è un master audio pulito da usare in loop
  (le clip hanno audio dal vivo con voci e pubblico). Si aggiunge se il committente fornisce un brano.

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
- **Palette**: carta `#e7e4e0`, inchiostro `#050203` (il nero della foto del press kit), grigio studio `#8e8a87`, rosso vinile `#e3241b` per superfici e titoli; per il testo piccolo `#c01a11` su carta e `#f0362b` su nero (contrasto AA).
- **Font**: Archivo (asse larghezza 62–125: condensato per i titoli, esteso e spaziato per le etichette come nel press kit),
  IBM Plex Mono per dati e tracklist.
- **Call to action**: sì. Nav "Booking ↗" (komi, form contatti) sempre visibile; a metà pagina dopo la tracklist
  "Ascolta su Spotify"; finale con "Booking & info" + "Prossime date" (Bandsintown) + social.

## Storyboard

| # | Scena (id) | Scroll | Media | Tipografia / linee | Transizione |
|---|---|---|---|---|---|
| 0 | Loader | — | — | contatore mono 000→100, filetto | persiana di barre orizzontali |
| 1 | Hero `#hero` | lettere che salgono, nome che si apre con lo scroll | foto press kit su nero | EMANUELE / ESPOSITO condensato, spettro di barre | barre → carta |
| 2 | Bio `#bio` | pin, paragrafo che si accende parola per parola (gsap 006) | — | Archivo grande | — |
| 3 | Numeri `#numbers` | pin, contatori a rullo | — | 100M+, #1 Shazam, Oro & Platino | filetti che si disegnano |
| 4 | Studio `#studio` | pin, ruoli con lettere mescolate (046) + fader | foto chiare | Writer/Composer/Producer/Sound Engineer | maschere a inset |
| 5 | Tracce `#tracks` | righe che si tracciano | etichetta vinile SVG che gira | tracklist mono | hover: riempimento rosso |
| 6 | Giro `#flip` | pin, etichetta rossa che scala a tutto schermo | — | LATO B | rosso pieno → nero |
| 7 | Club `#club` | pin, scrub del video | slow motion ufficiale | HOUSE / AFRO / ELECTRONIC in marquee opposti (024) | maschera che si apre da una linea |
| 8 | Mondo `#world` | pin orizzontale (011) | 16 clip ufficiali | città giganti in outline, righello | — |
| 9 | Booking `#booking` | — | foto vinile | nome a tutta larghezza | — |

## Checklist (da `docs/PROMPT-BASE.md`, con le deroghe sopra)

- [x] Video ufficiale scroll-driven (all-intra, `encode-scrub.sh`), un'unica ripresa
- [x] Niente 3D (deroga): profondità con piani tipografici
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing (etichetta → schermo, barre → pagina)
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Sezioni pinned
- [x] Cambi di luce/colore di scena (carta → nero → rosso)
- [x] Spettro di barre al posto delle particelle
- [x] Microinterazioni (crocino, hover magnetici, fader)
- [x] Fluidità: `perf.mjs` 60 fps, p95 16,7 ms, 0% frame > 33 ms, 0 long task, seek medio 8,7 ms
- [x] Zero errori in console e zero 404 (`test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop e mobile controllati (`shots.mjs`, tutte le sezioni a 10/50/90%)

## Stato e note

- Stato: pubblicato su Netlify (progetto `emanueleesposito-concept`); `test-sites.mjs --remote` PASS sul sito live.
- URL: https://emanueleesposito-concept.netlify.app
- Pesi: pagina ~11 MB (16 clip da 0,2–1 MB caricate solo quando entrano in vista, scrub 2,2 MB, foto webp ≤ 125 KB).
- Autovalutazione (1-10): impatto visivo 9, originalità 9, fedeltà al brand 9 (solo dati del press kit e di komi),
  animazioni 9, qualità media 8 (footage da smartphone nei club, autentico ma non uniforme), fluidità 9, mobile 9,
  prestazioni 9, storytelling 9, complessiva 9.
- Da fare se il committente lo vuole: musica di sottofondo con un suo brano (motore `_shared/engine/audio.js`),
  rimozione della `concept-note` se il sito diventa quello ufficiale.
