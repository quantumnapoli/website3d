# Indira Paganotto — Arte Como Amante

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

Dalle revisioni di Guetta: niente di "pacchiano", molta cura tipografica, un'apertura che fa dire "wow".

## Dati del progetto

- **Brand**: Indira Paganotto, DJ e producer psy-techno, nata a Las Palmas de Gran Canaria nel 1992, base a Madrid;
  etichetta e format ARTCORE; "The World's No.1 Psy DJ" per DJ Mag nel 2026
- **Settore** (`sector`): `music`
- **Sito ufficiale**: una schermata sola con logo gotico rosso e nero, logo ARTCORE e un video (URL da confermare)
- **Pubblico / obiettivo**: concept da proporre all'artista e al management
- **Materiali forniti**: nessuno. Logo da chiedere al management: il nome è composto in un gotico (Grenze Gotisch)
  che richiama il suo lettering senza copiarlo.
- **Foto**: nessuna foto libera su Commons. Il sito **non usa il suo volto**: il protagonista è un oggetto (il vinile).
  Niente volti generati con l'AI.
- **Informazioni verificate**: `FACTS.md` (fonti per riga, livello snippet: prima del pitch ogni riga va riaperta).
  Da NON usare: posizione DJ Mag 2025 (dedotta), il decennio del padre a Goa (anni '80 o '90: si dice solo "Goa"),
  la frattura del 2025 (solo se approvata dall'artista: per ora fuori), il club Star Dust (fonte unica), eventi 2027.

## Concept

- **Idea portante**: *Arte Como Amante* (l'album del 2026) e **il disco del padre**. Il padre faceva il DJ a Goa e
  le metteva Goa trance ogni mattina; lei all'inizio **rifiutava** quei vinili. Il sito parte da un vinile che gira e
  finisce con il suo suono, la "psy-techno": il solco diventa un **mandala psichedelico** che attraversa tutto il sito
  e cambia simmetria e forma a ogni blocco, fino a un **rosone gotico** (ARTCORE: "dark, opulent and moody").
- **Eroe 3D**:
  - un **vinile rosso** procedurale (Three.js: disco con solchi in shader, riflesso anisotropo, etichetta senza testo
    di terzi, puntina con braccio) — rosso come la stampa ARTCOREWAX008;
  - un **mandala/caleidoscopio** a tutto schermo in fragment shader (simmetria a N spicchi, rumore, anelli del solco,
    palette del blocco), che nasce **dal solco del disco** e si porta da un blocco all'altro.
- **Apertura (pin, tutta guidata dallo scroll)**: buio; macro della puntina nel solco, il disco gira **con lo scroll**
  (avanti e indietro, come uno scratch). La camera si allontana e mostra il disco intero; il nome compare in gotico
  enorme, con il peso che cresce da 100 a 900. Poi il disco si inclina verso di noi, riempie lo schermo e **i solchi si
  piegano in un caleidoscopio**: nasce il mandala ("Psymama").
- **Il mandala che cambia per blocco**: 8 spicchi (Goa), un disco/sole sopra l'oceano vulcanico (Canarie), stretto e
  verticale come una strada di notte (Madrid, 200 euro), anelli che salgono (la scalata DJ Mag 97 → 49 → 26), il rosone
  gotico (ARTCORE + video della navata), 13 anelli come 13 tracce (*Arte Como Amante*), e nel finale torna disco.
- **Interazione memorabile**: il disco e il mandala si **"scratchano"** col puntatore o col dito: trascinando si gira
  il disco e si cambia la rotazione del caleidoscopio; la velocità dello scroll accelera il giro.
- **Colore per blocco** (scuro e opulento): black `#0A0606` · blood `#C3121E` · bone `#EFE6DA` · saffron `#E89B2E` (Goa) ·
  volcanic `#1C1B1F` (Canarie) · violet `#2A0F3D` · gold `#C9A24A`. Fondo a cerchio come su Guetta, nav che segue.
- **Tipografia**: **Grenze Gotisch** (OFL, gotico a peso variabile 100–900) per titoli e numeri; **Sora** (OFL) per testi
  ed etichette.
- **Effetti GSAP dal catalogo**: letter shuffle sulle etichette, highlight per parola sulla citazione dell'album,
  testo gigante orizzontale per "HEAVEN IS FOR WARRIORS", contatore per la scalata.
- **Call to action**: nessuna verso un sito non confermato; il finale chiude con il disco che si ferma e i crediti.

## Video

- **Generatore**: Higgsfield **MAGI-2** (`magi_2`), una clip, 16:9, senza audio.
- **Scena**: carrellata lenta in avanti lungo la **navata di una cattedrale gotica vuota e buia**, piena di foschia,
  con fasci di **luce rossa** che entrano da alte vetrate e un rosone in fondo. Nessuna persona, nessun testo.
- **Uso**: sfondo scrubbato allo scroll nel blocco ARTCORE, a tutto schermo, fuso col colore e con il rosone del
  mandala in sovrimpressione. File: `media/nave.mp4` (+ poster `nave-poster.jpg`).

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| nave | navata gotica vuota, foschia, fasci rossi dalle lancette, rosone rosso/viola in fondo | keyframe `gpt_image_2_6_flare` (prospettiva centrale, pavimento lucido, nessuna panca, statua, altare o croce) → `magi_2`: "single continuous shot… camera slowly dollies forward in a straight line down the center of the nave… same lighting… no people, no text" | 8,08 s (24 fps dopo encode) | 2,25 (keyframe) + 20 (video) = 22,25 | OK al 1° tentativo: nessun taglio, salto o dissolvenza; contact sheet pulito (nessun testo, nessuna figura, architettura stabile); luminanza media 35,6–38,2, senza flicker | `media/nave.mp4` (1280×720, all-intra, 2,9 MB) · `media/nave-poster.jpg` (1920×1080) · `media/nave-mobile.mp4` (720×406, all-intra, 1,1 MB) |

Note: MAGI-2 ha ricevuto il keyframe come riferimento (il server l'ha registrato come `reference_images`), quindi il primo
fotogramma non coincide pixel per pixel con il keyframe; la clip è singola, non serve catena. Originale e keyframe in
`raw/indirapaganotto/` (dl-v1, dl-key, media-gop). Nessuna clip rigenerata.

## Storyboard

| # | Blocco | Colore | Disco / mandala | Testo (inglese) |
|---|---|---|---|---|
| 1 | Apertura (pin ~520svh) | black | puntina nel solco → disco intero → i solchi diventano caleidoscopio | INDIRA PAGANOTTO · Psymama |
| 2 | Goa | saffron | mandala a 8 spicchi | Her father was a DJ in Goa, and a doctor. Goa trance every morning. She refused the records, at first |
| 3 | Gran Canaria | volcanic | disco-sole sull'oceano | Born in Las Palmas de Gran Canaria, 30 May 1992. Italian mother, Spanish father |
| 4 | Madrid | blood | mandala stretto, verticale | Moved to Madrid against her father's advice, with about 200 euros. Ian Pooley; first vinyl on Pooled Music at 17 |
| 5 | KNTXT | bone | anelli concentrici netti | Himalaya EP (2021) and Lions Of God EP (2022) on KNTXT |
| 6 | ARTCORE | violet + **video** | rosone gotico sopra la navata | 2022, her own label and night: ARTCORE. Guns & Horses (ARTCORE001), Heaven Is For Warriors (2023), Mantra with Joseph Capriati (2024) |
| 7 | Warriors | black | testo gigante orizzontale | HEAVEN IS FOR WARRIORS · she calls her fans warriors |
| 8 | The climb | gold | anelli che salgono | DJ Mag: #97 2023 (new entry) · #49 2024 (Highest Climber) · #26 2026 · The World's No.1 Psy DJ |
| 9 | Ibiza | blood | il mandala pulsa | 2023 Amnesia (Curated By) · 2025 Hï Ibiza, 14 Fridays · 2026 ARTCORE Sundays at Hï, 19 dates · [UNVRS] 9 Oct 2026 |
| 10 | Arte Como Amante | bone | 13 anelli = 13 tracce | Debut album, 30 Jan 2026, ARTCORE / [PIAS]; title track feat. Nile Rodgers; "It was never an album for me, it's always been a story." (da ricontrollare parola per parola) |
| 11 | Finale | black | il mandala si richiude in disco, la puntina si alza | crediti |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Apertura guidata dallo scroll, memorabile
- [ ] Video MAGI-2 scrubbato, piano sequenza, nessun testo nei frame
- [ ] Scena Three.js narrativa (vinile) + shader a tutto schermo (mandala) che cambia per blocco
- [ ] Un colore per blocco con passaggio a cerchio; nav che segue
- [ ] Reveal tipografici (peso variabile del gotico), sezioni pinned, particelle (polvere nel fascio di luce)
- [ ] Microinterazioni: scratch del disco e del mandala con puntatore e touch
- [ ] Desktop e mobile verificati, fallback senza WebGL, `prefers-reduced-motion`
- [ ] Zero errori in console, screenshot guardati, `impeccable detect`

## Stato e note

- Stato: in produzione (concept, `noindex`)
- Da fare prima del pitch: logo e materiali dal management; riaprire le fonti di `FACTS.md`; decidere con l'artista se
  raccontare il salto dal palco di Barcellona.
