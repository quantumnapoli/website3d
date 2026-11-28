# Mando Burger — HANDS OFF · Storyboard

Concept (docs/CONCEPTS.md, riga 09): il burger è **geloso** e ti sfida. Lo scroll è la mano che prova ad avvicinarsi;
ogni scena è un claim reale del brand che "difende" il panino. Un solo attore 3D attraversa il sito: il burger
(texture-cutout generata dal panino ufficiale col bun marchiato MANDO) sulla **carta a scacchi 3D** arancio/marrone/bianca
(piano suddiviso deformato sulla CPU) che lo incarta quando ti avvicini e lo scarta solo alla fine.
La nav ha un "DANGER LEVEL" che sale con lo scroll e cambia stato per scena. Il cursore è un'etichetta che cambia
("HANDS OFF!", "NOPE.", "GO →"): sul burger 3D il panino lo **schiva** (spostamento + inclinazione + squash).

Fonti: materiali ufficiali forniti dal committente in `raw/mandofirenze/ref/` (logo, foto prodotto Leonardo su carta a
scacchi, 8 post Instagram), menu pubblico Deliveroo riportato in `raw/mandofirenze/audit.md` (nomi/ingredienti, nessun prezzo).
Il sito ufficiale è dietro challenge anti-bot: non aggirata.

Palette (dai post/logo): arancio `#f2611d`, rosa confetto `#f7b8cf`, crema `#f6eee0`, marrone `#5a2a1a`, cioccolato
`#2a130b` (scene video), arancio pastello `#fdb758` (fondo della foto Leonardo).
Font: **Archivo** variabile (wdth 62–125, wght 900) al posto del sans ultra-bold condensato dei post (squash & stretch
anche via asse `wdth`), **Permanent Marker** al posto del pennello maiuscolo ("ONE BITE.", "LEONARDO", "ALL"),
**Kaushan Script** al posto dello script "Seriously.".

| # | Scena | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 01 | **Keep your hands off** `#hero` | 320vh sticky (2 strati + canvas in mezzo) | Wow < 2 s: la carta a scacchi cade svolazzando, il burger piomba e atterra con squash & stretch, "HANDS / OFF" rosa sbatte in scena lettera per lettera dietro al panino; "KEEP YOUR … MY MANDO." davanti. Il burger schiva il cursore. Scroll: la camera si avvicina, il burger arretra e la **carta si alza e lo incarta** ruotando; "Seriously." si stampa; uscita con **wipe a scacchi** cioccolato. | 3D: carta (texture `paper` generata), burger cutout (`burger-cut`), ombra |
| 02 | **99 problems** `#stamp` | 340vh sticky | Gli scacchi si sciolgono sul video scrubbato: macro sul marchio MANDO impresso nel bun → dolly-out sul panino intero. Un contatore conta da 0 a 99 "PROBLEMS", poi "1 SOLUTION" sbatte in rosa. Uscita: **zoom-through** in un cerchio crema. | `stamp.mp4` (MAGI-2, k01→k02) |
| 03 | **Leonardo** `#leonardo` | 380vh sticky | Titolo a pennello "Leonardo" che si scrive (clip) con sottolineatura disegnata; video scrubbato: il Leonardo si scompone negli strati; etichette a mano con frecce SVG che si disegnano (PECORINO, CREAMY EGG, CRISPY GUANCIALE). Uscita: un **morso** arancio mangia lo schermo da destra. | `leonardo.mp4` (MAGI-2, k03→k04) |
| 04 | **I said one bite** `#onebite` | 260vh sticky | Arancio pieno. "I SAID / ONE BITE. / NOT HALF / MY BURGER." sbattono riga per riga (squash & stretch). Il panino morsicato entra ruotando e schiva il cursore. Uscita: un pannello arancio pastello cade dall'alto e rimbalza. | `onebite` (gpt_image_2_6_flare) |
| 05 | **The line-up** `#lineup` | GSAP pin orizzontale (3 pannelli) | Leonardo (foto ufficiale su carta a scacchi), Inferno, Tartufone: nomi giganti che si allargano/stringono con la velocità di scroll (asse wdth), foto in parallasse, ingredienti dal menu pubblico. Uscita: wipe a scacchi arancio. | foto ufficiale, `inferno`, `tartufone` |
| 06 | **All eyes on my fries** `#fries` | 340vh sticky (2 strati + canvas) | Gli scacchi si sciolgono sul video delle patatine (scrub). "ALL" a pennello + "EYES ON MY FRIES" rosa. Poi **piovono cartocci di patatine 3D** che rimbalzano e si ammucchiano davanti al video (il cursore li spinge via). Uscita: una fascia di carta a scacchi spazza lo schermo verso l'alto. | `fries.mp4` (MAGI-2 da k09), cartocci 3D + `fries-cut` |
| 07 | **Sorry, my hands are full** `#feed` | flusso | Crema. I post Instagram ufficiali come cartoline sparse (parallasse a velocità diverse, hover che le raddrizza) + foto ufficiale; link a @mandofirenze. | `official/post-*`, `official/leonardo-checkered` |
| 08 | **Fine. One bite.** `#finale` | 300vh sticky (2 strati + canvas) | Il burger torna incartato: questa volta lo scroll **lo scarta** (la carta si apre e torna piatta), il panino salta e si offre. "FINE." / "ONE BITE." poi "GET YOUR OWN." gigante rosa dietro. CTA al sito ufficiale + Instagram, indirizzo, logo. Concept-note. | 3D, logo ufficiale |

## Testi del brand (fonte)

- "KEEP YOUR HANDS OFF MY MANDO." · "Seriously." — post Instagram ufficiale (ig-keep-hands-off)
- "99 PROBLEMS" · "1 SOLUTION" — post Instagram ufficiale (ig-99-problems)
- "Leonardo" · "PECORINO" · "CREAMY EGG" · "CRISPY GUANCIALE" — poster Instagram ufficiale (ig-leonardo-poster; "…AMY EGG"
  e "CRISPY GUA…" sono tagliati nel ritaglio, completati con le parole evidenti)
- "I SAID ONE BITE. NOT HALF MY BURGER." — post Instagram ufficiale (ig-one-bite)
- "ALL EYES ON MY FRIES" — post Instagram ufficiale (ig-all-eyes-fries)
- "SORRY, MY HANDS ARE FULL" — post Instagram ufficiale (ig-hands-full)
- Inferno (cheddar, cipolla caramellata, salsa piccante all'nduja, sottaceti), Tartufone (tartufo bianco),
  Leonardo (guanciale e tuorlo morbido) — menu pubblico Deliveroo (audit.md), senza prezzi
- "Via dei Tosinghi 5R, Firenze" — audit.md (Deliveroo, Tripadvisor, Apple Maps)
- Testi miei (evocativi, non fattuali): "Scroll — if you dare", "DANGER LEVEL" e stati, "Fine.", "Get your own.",
  "Il bun con il nome sopra. Giusto per chiarire di chi è.", "Guardare, non toccare."

## Asset Higgsfield

Riferimenti caricati (`media_upload`): img-leonardo-checkered, ig-mando-bun, ig-leonardo-poster, ig-99-problems,
ig-keep-hands-off, ig-all-eyes-fries; più k09 appiattito su arancio come start frame.
Immagini `gpt_image_2_6_flare` (high, 2k): k00 burger cutout trasparente · k01 macro marchio MANDO · k02 burger intero
su cioccolato · k03 Leonardo composto · k04 Leonardo esploso · k05 burger con un morso · k06 Inferno · k07 Tartufone ·
k08 patatine cutout · k09 patatine in volo · k10 thumb incartato · k11 carta a scacchi piatta (texture 3D).
Video `magi_2` (1080p, audio off): stamp 6 s (k01→k02) · leonardo 6 s (k03→k04) · fries 5 s (k09).

## Fallback

- `prefers-reduced-motion`: niente smooth scroll, video fermi sul poster, intro e "slam" ridotti a dissolvenze brevi.
- Senza WebGL (`.no-webgl`): canvas nascosto, foto incartata in hero e burger morsicato nel finale; la scena patatine resta col solo video.
- Mobile: camera arretrata in base all'aspect, video Leonardo ritagliato al centro senza etichette (ingredienti nella didascalia), nomi della line-up ridotti, meno cartocci.
