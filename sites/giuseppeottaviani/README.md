# Giuseppe Ottaviani — Eight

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

- **Brand**: Giuseppe Ottaviani, DJ, producer e live act trance (Viterbo, 1978)
- **Settore** (`sector`): `music`
- **Sito ufficiale**: https://www.giuseppeottaviani.com (WordPress datato; in apertura scrive ancora "#89 in DJ Mag Top 100", posizione 2025)
- **Pubblico / obiettivo**: concept da proporre all'artista e al management per il nuovo sito
- **Materiali forniti**: nessuno. Logo ufficiale e foto stampa vanno chiesti al management: il nome è composto in tipografia.
- **Foto**: su Commons non c'è una sua foto utilizzabile (una sola, di un ledwall, a Transmission 2009). Niente volti generati con l'AI.
- **Informazioni verificate**: `FACTS.md` (fonti per riga, livello snippet: prima del pitch ogni riga va riaperta). Sul sito
  si usano solo fatti di `FACTS.md`, preferendo quelli con due fonti. Da NON usare: luogo/data di nascita in conflitto
  (si usa solo "Viterbo" e "piano at four"), anni dei Trance Awards (si dice "twice"), collaborazione con Anyma, eventi 2027.

## Concept

- **Idea portante**: *Eight.* Nel 2024 a Dreamstate SoCal suona dentro un anello di **otto tastiere** disposte a ottagono:
  OTTAGON. Il sito racconta come ci si arriva, un tasto alla volta: dal pianoforte a quattro anni a Viterbo, al live
  PA di NU NRG, ai cinque album solisti, alle versioni del suo live (1.0, 2.0 con un synth da 25 tasti, 3.0) fino
  all'anello. Le tastiere sono l'elemento che passa da un blocco all'altro e cambia forma.
- **Eroe 3D (Three.js, procedurale)**: una tastiera stilizzata (corpo nero satinato, tasti bianchi e neri veri, bordo
  luminoso) costruita in codice, istanziata fino a 8 volte. Nessun logo di marca (niente Novation/Roland).
  - Apertura: buio, **un solo tasto** che si accende (il primo, a quattro anni). La camera si allarga: un'ottava,
    poi una tastiera intera, poi le altre sette arrivano e si chiudono in **ottagono attorno alla camera** (siamo al
    centro, dove sta lui). La camera sale in verticale e mostra l'anello dall'alto mentre il nome compare. Tutto
    scrubbato dallo scroll (pin lungo).
  - I tasti suonano una melodia di luce (pattern da piano roll) che segue lo scroll.
  - Per blocco l'anello cambia: 2 tastiere (NU NRG, live PA a due), la galleria ottagonale degli album (tunnel di
    anelli ottagonali da attraversare, uno per album), 1 synth da 25 tasti (Live 2.0), anello completo (OTTAGON),
    numeri DJ Mag composti dai tasti accesi, finale con l'anello **suonabile**.
- **Interazione memorabile**: nel finale (e ovunque l'anello è visibile) i tasti si suonano col puntatore o col dito.
  Suono **spento di default**: un pulsante "Sound on" attiva un piccolo synth WebAudio (scala minore, attacco morbido,
  riverbero leggero). Senza suono i tasti si accendono comunque.
- **Colore per blocco** (i suoi album hanno nomi di colore): fondo a cerchio che si apre come su Guetta, nav che segue.
  - midnight `#07080F` (apertura), bone `#EEF0F7`, **Magenta** `#FF2D95` (album *Magenta*, 2013),
    **Azzurro** `#2E8BFF` (EP *Azzurro* annunciato nel 2026), acid `#C8FF2E` (EVOLVER/live), ember `#FF6A2B` (Horizons, tramonto),
    violet `#5B3CFF` (Eight / OTTAGON).
- **Tipografia**: **Unbounded** (OFL, 200–900, larga e geometrica) per titoli e numeri, con peso animato allo scroll;
  **Instrument Sans** (OFL) per testi ed etichette. Niente terzo font.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): letter shuffle sulle etichette, highlight per parola sul
  manifesto, testo gigante orizzontale per "OTTAGON", contatore per i numeri.
- **Call to action**: una sola nel finale, al sito ufficiale; più "Sound on" come invito a suonare l'anello.

## Video

- **Generatore**: Higgsfield **MAGI-2** (`magi_2`), una clip, 16:9, senza audio.
- **Scena**: arena vuota e buia piena di foschia; al centro sul pavimento un **anello ottagonale di luce**; la camera
  parte bassa dal bordo e **sale in gru** fino a vedere l'anello dall'alto, mentre fasci di luce ruotano lentamente.
  Nessuna persona, nessun testo, nessun logo, nessuno strumento riconoscibile.
- **Uso**: sfondo scrubbato allo scroll nel blocco del live (Live 3.0 → OTTAGON), a tutto schermo, fuso con il colore
  del blocco (niente riquadri). File: `media/arena.mp4` (+ poster `arena-poster.jpg`).
- Piano sequenza, verificata con `scripts/check-video.sh`.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| arena | arena vuota e buia con foschia, anello ottagonale di luce violet sul pavimento lucido; gru dal bordo a raso terra fino a vista alta dall'alto, riflessi dei fasci che scorrono | keyframe `gpt_image_2_6_flare` (camera a raso terra sul bordo dell'ottagono, fasci dall'alto, nessuna persona/strumento/testo) → `magi_2` start_image, "single continuous shot… camera cranes straight up and tilts down… octagon stays the same shape… beams sweep slowly… no text/logos" | 8 s (194 fotogrammi a 24 fps) | 22,25 (2,25 keyframe + 20 video) | OK al 1° tentativo: nessun taglio, salto o dissolvenza; contact sheet controllato (8 lati in ogni fotogramma, nessun morph, nessun testo, luce costante) | `media/arena.mp4` (1280×720 all-intra, 2,2 MB), `media/arena-mobile.mp4` (720×406 all-intra, 0,9 MB), `media/arena-poster.jpg` |

Note: nessuna clip rigenerata. Nel fotogramma finale la camera è alta ma non perfettamente zenitale (vista dall'alto
obliqua, l'ottagono resta a 8 lati ben leggibili). I fasci veri si vedono nella prima metà; nella seconda restano
i loro riflessi che scorrono sul pavimento. Il poster è il primo fotogramma (vista a raso terra). Originale e keyframe
in `raw/giuseppeottaviani/arena/`.

## Storyboard

| # | Blocco | Colore | Scroll | Tastiere / 3D | Testo (inglese) |
|---|---|---|---|---|---|
| 1 | Apertura | midnight | pin ~500svh | 1 tasto → un'ottava → 1 tastiera → 8 a ottagono attorno alla camera → vista dall'alto | GIUSEPPE OTTAVIANI, "Eight keyboards. One ring." |
| 2 | Viterbo | bone | 1,5 schermi | una tastiera che suona una melodia di luce | Piano at four, in Viterbo. Il metodo: prima la melodia al piano |
| 3 | NU NRG | midnight | 1 schermo | 2 tastiere affiancate | 1999, NU NRG con Andrea Ribeca e Giacomo Miccichè; Vandit (Paul van Dyk); live PA invece dei DJ set; Best Live Act ai Trance Awards, twice |
| 4 | Albums | un colore per album | pin, tunnel | galleria di anelli ottagonali da attraversare, uno per album | GO! 2009 · Magenta 2013 · ALMA 2016 · EVOLVER 2019 · Horizons 2022 · Eight 2025 |
| 5 | Live | acid → violet | pin + **video** | 2 tastiere (1.0) → 1 synth da 25 tasti (2.0, EDC Mexico 28.02.2016) → 3.0 (ASOT 950 Utrecht 2020, closing mainstage, 35,000) → anello OTTAGON (Dreamstate SoCal 2024) | "A grand piano doesn't fit in a DJ booth. So he shrank it to 25 keys." (parafrasi, non citazione) |
| 6 | Top 100 | Azzurro | 1 schermo | i tasti accesi compongono 98 → 89 → 78 | 2024 #98 new entry · 2025 #89 · 2026 #78 |
| 7 | Now | violet | 1 schermo | anello che ruota piano | Eight (2.05.2025, 12 tracks, Armada) · Metanoia with KhoMha (27.02.2026) · EP Azzurro announced · "Inside the OTTAGON" talk, ASOT Rotterdam 2026 |
| 8 | Finale | midnight | 120svh | anello suonabile | "Play the ring." + Sound on + giuseppeottaviani.com |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Apertura guidata dallo scroll, pin, memorabile
- [ ] Video MAGI-2 scrubbato, piano sequenza, nessun testo nei frame
- [ ] Scena Three.js narrativa con camera movement e parallasse
- [ ] Morphing dell'eroe tra i blocchi; un colore per blocco con passaggio a cerchio
- [ ] Reveal tipografici, almeno una sezione pinned, particelle (polvere luminosa nell'arena)
- [ ] Microinterazioni: tasti suonabili (puntatore e touch), suono opzionale
- [ ] Desktop e mobile verificati, fallback senza WebGL, `prefers-reduced-motion`
- [ ] Zero errori in console (`scripts/test-sites.mjs`), screenshot guardati, `impeccable detect`

## Stato e note

- Stato: in produzione (concept, `noindex`)
- Da fare prima del pitch: logo e foto stampa dal management; riaprire le fonti di `FACTS.md`.
