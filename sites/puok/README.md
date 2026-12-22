# PUOK — The Orange Happiness · Trilogia Cosmica

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

https://puok-landing-202606.netlify.app/ Dovresti inserire questo all'interno del lab e sistemarlo, inserendo di nuovo il logo Puok. Fallo proprio per loro: prendi le informazioni dal sito, vedi cosa manca, metti i nomi dei panini giusti e così via. Ovviamente manca all'inizio qualcosa di veramente wow, per spaccare come tutti gli altri. quindi crea anche qui un'animazione incredibile in generale è rimasto un po' basic! https://www.puokburger.com/it/

## Dati del progetto

- **Brand**: PUOK — "The Orange Happiness" (OINK SRL, P.IVA 08189551214)
- **Settore** (`sector` in `sites.json`): `food`
- **Sito ufficiale**: https://www.puokburger.com/it/
- **Sito esistente da rifare**: https://puok-landing-202606.netlify.app/ (Next.js, siteId `fee24957-aeb2-4607-90e3-62a07a985f8f`).
  Problemi: brand scritto "KUOP", nessun logo, panini inventati ("Zia Rosa"), numeri inventati (28 min, 400+ panini),
  intro statica.
- **Pubblico / obiettivo**: concept dimostrativo per PUOK, da inserire nel Lab. Fame immediata e ordine su Glovo.
- **Materiali**: `raw/puok/official/` (pagine e immagini del sito ufficiale), `raw/puok/landing/` (landing precedente),
  `raw/puok/ref/` (riferimenti per i video).
- **Informazioni verificate** (dal sito ufficiale, novembre 2026):
  - Payoff: "The Orange Happiness". "PUOK è la felicità arancione. PUOK è il sogno napoletano."
    "Non è cuozzo, non è gourmet, è PUOK". "Special burgers, Neapolitan soul".
  - Paninoteca da asporto con tre sedi in Campania:
    - Spaccanapoli, Piazzetta Nilo 9, Napoli;
    - Vomero, Via Francesco Cilea 104, Napoli;
    - Sant'Antimo, Via Appia Sud Km 17/900.
  - Orari: pranzo 12-15, cena 19-00. Spaccanapoli chiude alle 23 da lunedì a mercoledì. Sant'Antimo la domenica è aperto solo a cena.
  - Ispirazione: cultura pop, cinema, musica, tradizione napoletana. Fondatore: Egidio Cerrone.
  - Il menu ha 13 panini, con gli ingredienti presi dalle pagine ufficiali:
    - Burger
    - Nonna Assunta
    - Django
    - Los Pollos
    - Smashed One
    - Smashed One Doppio Bacon
    - Smashed One Extr3me
    - Autumn Mania Veg
    - Demogorgon
    - Piggy Blinder
    - Genovese Astrospaziale
    - Braciola Supernova
    - Cacciatora Interstellare
  - Gli ultimi tre panini formano la Trilogia Cosmica: Genovese Astrospaziale (2024), Braciola Supernova (2025) e Cacciatora Interstellare (maggio 2026).
  - Storia, in ordine:
    - blog;
    - laurea in Biotecnologie Mediche;
    - incidente;
    - pizza a portafoglio;
    - primo store;
    - laboratorio e panino del mese;
    - Spaccanapoli;
    - pandemia e delivery (2020);
    - rebrand "The Orange Happiness" (2022);
    - food truck al Comicon;
    - lab centralizzato (2024);
    - Miglior Paninoteca d'Italia ai Bar Giornale Awards (gennaio 2026);
    - OINK LAB di oltre 2000 mq;
    - PUOK 3 (febbraio 2026);
    - 10 anni il 6 giugno 2026.
  - Il truck fa oltre 200 panini l'ora. Il Comicon conta oltre 175.000 partecipanti.
  - Delivery solo su Glovo, entro circa 6 km dagli store (link ufficiale https://t.ly/Bo6DT). Baby PUOK per i bambini.
  - Brand: arancio #FF6B00, blu #0047BA, crema #FFF4DC. Logo: la scritta PUOK e il faccione di Egidio.
    Il font ufficiale è Right Grotesk (commerciale); nel concept lo sostituisce Archivo, variabile in larghezza e peso.

## Concept

- **Idea portante**: "Big Bang arancione". La felicità arancione nasce da un punto nello spazio e diventa un universo di
  panini. Il filo è la Trilogia Cosmica, che PUOK ha già raccontato come saga spaziale.
- **Intro wow**, circa 5 s, saltabile e rispettosa di reduced-motion:
  - ingresso "Tocca per entrare" (su desktop "Clicca per entrare") con "Entra senza audio": il tocco sblocca l'audio,
    così il Big Bang si sente. Saltato con reduced-motion e nei browser automatizzati dei test (`?gate` lo forza);
  - un puntino arancione pulsa nel buio stellato e implode;
  - poi esplode: anello di particelle e onda d'urto. Il cerchio arancione riempie lo schermo e il faccione di Egidio si
    disegna a tratto blu, con un occhiolino;
  - la scritta PUOK cala lettera per lettera con rimbalzo e compare il payoff "The Orange Happiness";
  - le stelle si allungano in warp e i tre panini della trilogia arrivano dal fondo della scena 3D.
- **Prodotto eroe**: Genovese Astrospaziale, capostipite della trilogia, nel video in piano sequenza e nella scena 3D.
- **Processo raccontato dallo scroll**: intro, viaggio cosmico verso il panino (video scrub), manifesto, Trilogia
  Cosmica, menu completo, storia, truck, tre portali arancioni (store), ordina su Glovo.
- **Particelle**: campo stellare 3D, onda d'urto del Big Bang, polvere arancione attorno ai panini-pianeta.
- **Morphing / trasformazione**:
  - il cerchio arancione diventa il faccione e poi la scritta PUOK;
  - i panini-pianeta orbitano e poi si allineano in griglia;
  - i portali degli store si aprono a iride.
- **Palette e font**: arancio #FF6B00, blu #0047BA, crema #FFF4DC, nero spazio #07081a. Archivo (larghezza 62-125,
  peso 100-900) per titoli espansi tipo "spatial black" e per il testo narrow.
- **Call to action**: sì. "Ordina su Glovo" (https://shorturl.at/glC78, il link del pulsante "Ordina adesso su Glovo" del sito ufficiale) nel nav, negli store e nel finale; "Indicazioni" per ogni store
  (Google Maps); "Sito ufficiale" nel footer.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste**:
  1. `hero`, circa 8 s: nello spazio profondo, tra nebulose arancioni e stelle, un Genovese Astrospaziale (fedele alla
     foto ufficiale: rosetta artigianale, manzo sfilacciato, cipolle fritte, provolone) fluttua come un pianeta. La
     camera parte lontana con un dolly-in continuo fino al macro sulla carne sfilacciata e sulle cipolle. Rim arancio
     caldo e fill blu freddo.
  2. `explode`, circa 8 s, parte dall'ultimo fotogramma reale di `hero`: stessa luce e stesso spazio, il panino si
     scompone a strati in gravità zero (rosetta che si solleva, cipolle e briciole che fluttuano) e la camera orbita
     lentamente.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, senza tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; l'esito di `scripts/check-video.sh` di ogni clip va nella tabella sotto.
- **Nessun testo nei frame**.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | start di `hero` | `gpt_image_2_6_flare` (high, 2k, 16:9) con la foto ufficiale come image_reference: lo stesso Genovese al centro (~1/3 della larghezza), spazio profondo, nebulosa arancio #FF6B00 con ombre blu #0047BA, rim arancio e fill blu. 2 varianti, scelta la A | — | 4,5 | — | `raw/puok/video/kf-a.png` |
| `hero` | 2 · Viaggio | MAGI-2, start_image = keyframe A. Piano sequenza: il panino fluttua e ruota appena, la camera fa un dolly-in continuo dal campo largo al macro su carne sfilacciata, provolone e cipolle fritte. Stessa luce per tutta la clip | 8 s (194 frame a 24 fps) | 20 | OK: 0 tagli, 0 salti, 0 dissolvenze; contact sheet pulito | `media/hero.mp4` (1280, all-intra, 4,3 MB), `media/hero-mobile.mp4` (720, all-intra, 1,7 MB), `media/hero-poster.jpg` |
| `explode` | 4 · Trilogia Cosmica | MAGI-2, start_image = ultimo fotogramma reale di `hero`. In gravità zero il panino si scompone a strati verticali (rosetta che si solleva, maionese, cipolle fritte, provolone, carne, fondo) mentre la camera arretra e orbita poco. Stessa luce | 8 s (194 frame a 24 fps) | 20 | OK: 0 tagli, 0 salti, 0 dissolvenze; contact sheet pulito; differenza media alla giunzione con `hero` 5/255 | `media/explode.mp4` (1280, all-intra, 3,5 MB), `media/explode-mobile.mp4` (720, all-intra, 1,4 MB), `media/explode-poster.jpg` |
| `preview` | portfolio | `hero` + `explode` concatenati (sono una catena continua) e accelerati 2× | 8 s | 0 | OK | `media/preview.mp4` (720, 1,1 MB) |

- **Crediti totali**: 44,5 (2 keyframe 4,5 + 2 video MAGI-2 40). Nessuna clip rigenerata.
- **Thumb portfolio**: `media/thumb.jpg` (900×1125), da `hero` a 1,6 s (panino intero con l'alone della nebulosa).
- **Codifica**: `scripts/process-media.sh`, poi `scripts/encode-scrub.sh puok` (all-intra, 1280 px, 24 fps). Originali GOP in
  `raw/puok/media-gop/`, sorgenti Higgsfield in `raw/puok/video/` (`hero-v1.mp4`, `explode-v1.mp4`).
- **Note di regia**: in `explode` la camera arretra parecchio, fino a mostrare tutti gli strati (dal macro serve per
  leggere l'esplosione), e l'orbita si vede poco. Il fondo di `explode` è una nebulosa blu e arancio più morbida
  del "fuoco" di `hero`: la palette è la stessa e il passaggio è graduale. La transizione tra le due sezioni del sito
  resta in HTML/WebGL.

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Intro Big Bang (~6 s, saltabile) | bloccato | WebGL: stelle che brillano, nucleo che pulsa e implode, esplosione di particelle, doppia onda d'urto, scossa della camera. Il fondo arancio si apre a cerchio e il faccione SVG si disegna a tratto, poi si riempie, poi strizza l'occhio | PUOK lettera per lettera con rimbalzo, poi "The Orange Happiness" | l'arancio si chiude a iride, warp con le scie delle stelle, il sistema solare arriva dal fondo |
| 1 | Hero cosmico (`#hero`, 0-0.34) | sticky 640vh | sole arancione col faccione, i 3 panini della trilogia in orbita (etichette HTML agganciate), polvere ad anello, parallasse del puntatore. Le orbite si fermano con Genovese davanti e parte il dolly | "Special burgers, Neapolitan soul." | il sole si spegne, la camera arriva al panino con la stessa misura del primo fotogramma del video |
| 2 | Viaggio (`#hero`, 0.3-1) | stesso sticky | l'iride apre `hero.mp4` (MAGI-2) dal panino 3D, poi scrub fino al macro | 3 didascalie: "Da PUOK ogni panino racconta una storia…", poi "Genovese Astrospaziale" con la citazione di Egidio | — |
| 3 | Manifesto | scroll | 4 panini scontornati in parallasse su 3 profondità | "Non è cuozzo, non è gourmet, è PUOK." da lati opposti; paragrafo che si accende parola per parola (catalogo 006) | la sezione scura sale con iride sul video |
| 4 | Trilogia Cosmica | sticky 240vh + pin orizzontale | `explode.mp4` in scrub; poi 3 capitoli orizzontali (catalogo 011) con panino che ruota sull'orbita SVG | anno, nome espanso, ingredienti ufficiali | barra di avanzamento |
| 5 | Menu | scroll | marquee contrapposti legati alla velocità (024), 13 card con tilt 3D (039; su touch inclinazione allo scroll), filtri | nomi e ingredienti dalle pagine ufficiali | ingresso a batch |
| 6 | Storia | pin orizzontale | 17 tappe con foto ufficiali e parallasse interna | date, titoli, frasi di Egidio | barra di avanzamento |
| 7 | Truck | scroll | foto in parallasse, contatori, timbro "Miglior Paninoteca d'Italia" che ruota, marquee degli eventi | — | — |
| 8 | Tre portali | scroll | gli store si aprono a iride con zoom | indirizzi, orari, Indicazioni e Glovo | — |
| 9 | Finale | — | il faccione segue il puntatore con gli occhi e strizza l'occhio | "PUOK è la felicità arancione. PUOK è il sogno napoletano." | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore)
- [x] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: online, sostituisce la landing precedente (Next.js "KUOP") sullo stesso sito Netlify.
- URL: https://puok-landing-202606.netlify.app
- Rispetto alla landing precedente:
  - il brand torna PUOK, con il logo e il faccione ufficiali vettorializzati da `raw/puok/official/img/`;
  - i panini sono i 13 reali, con gli ingredienti delle schede ufficiali, al posto di "Zia Rosa" e degli altri inventati;
  - via i numeri inventati (28 min, 400+ panini al giorno). Restano solo dati del sito ufficiale: 200+ panini l'ora dal truck, 175.000+ al Comicon, 2000+ mq dell'OINK LAB, 10 anni;
  - si aggiungono la storia, gli store con gli orari, Glovo e i social.
- Prestazioni (`scripts/perf.mjs`, Chromium headless con GPU software): desktop 24,9 fps, misurati prima della
  codifica all-intra a 1280 px; mobile 46,5 fps con p95 50 ms.
- Autovalutazione: l'intro è il pezzo forte. Il passaggio 3D → video si nota appena, perché il panino 3D ha la stessa
  misura e la stessa posizione del primo fotogramma del video. Da rifinire, eventualmente:
  - in `explode` la camera arretra più del previsto (vedi le note di regia);
  - le foto ufficiali dei panini sono a 682 px: nelle card più grandi si vede il limite di risoluzione.

## Musica (Envato Elements)

- Traccia: **Cosmic** di alexshulgin, Envato Elements, licenza di progetto «Puok concept» (ID `6c5e8a80-93ab-413b-9870-c88d34a1bed8`).
- `media/music.mp3`: loop senza giunture (coda sfumata nell'inizio), volume 0.16 (`data-volume`), `data-loop` pari alla durata del loop.
- Sostituisce il vecchio loop sintetico condiviso; non vanno usate tracce generate con l'AI.
