# CHROMA — Color changes everything

> Collezione **Immersive Collection Vol. 02** (`docs/COLLECTION-VOL2.md`). Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`,
> salvo dove il prompt del committente li sostituisce (nessun video, nessuna foto, brand di fantasia).

## Prompt del progetto

Prompt master generale: `docs/COLLECTION-VOL2.md` (testuale). Sezione di questo sito, testuale:

> 2. CHROMA
>
> Categoria: vernici, colori e finiture per interni
>
> Concept: COLOR CHANGES EVERYTHING.
>
> Direzione artistica
>
> Architettura surrealista, installazioni artistiche contemporanee, color blocking, minimalismo geometrico e design editoriale.
>
> Riferimenti concettuali: installazioni immersive, architettura mediterranea contemporanea, musei di design e scenografie monocromatiche.
>
> Palette:
>
> - Terracotta.
> - Blu cobalto.
> - Giallo senape.
> - Verde salvia.
> - Rosa corallo.
> - Bianco caldo.
>
> Meccanica principale
>
> L'utente attraversa un universo architettonico tridimensionale nel quale il colore modifica progressivamente la percezione dello spazio.
>
> Non presentare semplicemente barattoli di vernice.
>
> Mostra ciò che il colore può fare.
>
> Sequenza immersiva
>
> 0–3 secondi — THE WHITE WORLD
>
> L'esperienza si apre in un ambiente architettonico completamente bianco.
>
> Grandi archi, scale, colonne, superfici curve e aperture geometriche.
>
> Una luce naturale attraversa lo spazio.
>
> La camera avanza lentamente.
>
> Headline:
>
> EVERYTHING STARTS WITH COLOR.
>
> 3–6 secondi — THE FIRST TOUCH
>
> Una superficie comincia a colorarsi di terracotta.
>
> Il colore si propaga lungo pareti, pavimenti e volumi architettonici attraverso una maschera shader tridimensionale.
>
> La propagazione segue la geometria dello spazio.
>
> Non utilizzare una semplice dissolvenza.
>
> 6–9 secondi — BLUE DIMENSION
>
> La camera attraversa un grande arco.
>
> L'ambiente successivo è interamente blu cobalto.
>
> Superfici lucide e opache reagiscono diversamente alla luce.
>
> La tipografia diventa parte dell'architettura.
>
> Testo:
>
> COLOR IS SPACE.
>
> 9–12 secondi — MATERIAL LAB
>
> La camera raggiunge una parete composta da grandi pannelli tridimensionali.
>
> I pannelli ruotano ordinatamente mostrando differenti finiture:
>
> - Opaca.
> - Satinata.
> - Lucida.
> - Materica.
> - Effetto cemento.
>
> Mostra le differenze attraverso illuminazione radente e macro dettagli.
>
> 12–15 secondi — THE WARM ROOM
>
> La camera attraversa uno dei pannelli e raggiunge un soggiorno minimalista.
>
> Pareti, arredi e superfici si coordinano progressivamente in una palette calda.
>
> La luce cambia temperatura.
>
> 15–18 secondi — COLOR IN MOTION
>
> Una successione di grandi portali tridimensionali modifica il colore dell'ambiente durante il passaggio della camera.
>
> Ogni portale rappresenta una palette differente.
>
> La transizione deve coinvolgere l'intera scena.
>
> 18–21 secondi — THE PALETTE
>
> Campioni di colore tridimensionali emergono ordinatamente dal pavimento.
>
> L'utente può selezionarli con il mouse.
>
> La selezione modifica realmente i materiali dell'ambiente.
>
> 21–24 secondi — ARCHITECTURAL PLAY
>
> Pareti e pannelli scorrevoli modificano la composizione architettonica.
>
> Lo stesso spazio assume configurazioni differenti senza interrompere il movimento della camera.
>
> 24–27 secondi — YOUR COLOR
>
> La camera raggiunge uno spazio aperto.
>
> L'utente può scegliere una delle palette disponibili e vedere l'intero ambiente trasformarsi.
>
> 27–30 secondi — FINAL WORLD
>
> La camera arretra e rivela un'installazione architettonica monumentale composta da tutti gli universi cromatici.
>
> Headline finale:
>
> CHROMA. COLOR WITHOUT LIMITS.
>
> Interazioni specifiche
>
> - Selezione interattiva delle palette.
> - Cambio delle finiture.
> - Propagazione del colore attraverso shader.
> - Parallasse architettonico.
> - Controllo dell'illuminazione.
> - Transizioni spaziali continue.
>
> Effetto WOW
>
> L'utente deve avere la sensazione di dipingere e trasformare un mondo tridimensionale attraverso lo scroll.

## Dati del progetto

- **Brand**: CHROMA (di fantasia), vernici, colori e finiture per interni. **Settore**: `paint`.
- **Sito ufficiale**: nessuno. Nessun link esterno, nessun prodotto, prezzo o codice colore commerciale inventato
  (i nomi delle tinte sono quelli della palette del prompt).
- **Materiali**: solo il prompt. Logo, quadro del soggiorno e texture sono disegnati in codice.

## Direzione artistica

- **Linguaggio**: installazione d'arte contemporanea. Sale senza soffitto, a cielo aperto, come una maquette che si attraversa
  a grandezza naturale. Didascalie museali ("Sala 03 — Finiture"), serif editoriale grande, corsivi colorati con la tinta della sala.
- **Palette**: bianco caldo `#f4eee4`, terracotta `#c8553d`, blu cobalto `#1f3fa8`, giallo senape `#d9a21b`, verde salvia `#9caf88`, rosa corallo `#f08a7e`.
- **Tipografia**: Instrument Serif (titoli, corsivo d'accento) e Manrope 400/600/700 (testo, maiuscoletto spaziato).
- **Logo**: ruota cromatica di sei archi (le sei tinte) + CHROMA spaziato.
- **Camera**: passeggiata in galleria, fov 50°, altezza degli occhi, passo costante con leggere curve. Non c'è mai un oggetto al centro che ruota:
  è lo spazio che cambia attorno a chi cammina. Nel finale la camera si alza e si allontana.
- **Transizioni**: solo pittura. Un fronte in shader (`js/paint.js`) avanza sul pavimento e risale le pareti, con un bordo irregolare
  (rumore 3D) e una fascia bagnata più scura e lucida. Nessuna dissolvenza: si vede il colore *arrivare*.
- **HUD**: spettro verticale a destra che si riempie dei colori attraversati, cartellino della sala in basso a destra.

## Storyboard

Distanza di scroll 820vh (circa 27vh/s per 30 s, come il DEMO PLAY).

| # | Battuta | Scroll | 3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | The white world | 70vh | Sala bianca: archi laterali che proiettano la luce sul pavimento, scala monumentale, colonne tornite, parete curva, oculo | "Everything starts with color." inciso sulla parete di fondo | La camera avanza |
| 2 | The first touch | 80vh | La terracotta parte dal centro del pavimento e risale pareti, scala e volumi; le colonne restano bianche | Titolo cinetico a parole | Fronte di pittura |
| 3 | Blue dimension | 90vh | Si attraversa il grande arco: sala tutta cobalto, pavimento laccato (clearcoat) contro pareti opache | COLOR IS SPACE. traforato nella parete: il sole passa dalle lettere e le proietta sul pavimento | Arco |
| 4 | Material lab | 90vh | Parete di 10 pannelli: ruotano in ordine e mostrano opaca, satinata, lucida, materica, cemento nello stesso verde; luce radente che scorre | Lista delle finiture che si accende | I pannelli si aprono come lamelle e la camera passa |
| 5 | The warm room | 80vh | Soggiorno: pareti, pavimento in rovere, tappeto, divano, poltrona, tavolino e lampada si dipingono uno dopo l'altro; il sole passa da 6000 a 3300 K e la lampada si accende | La stanza si scalda. | Sette fronti in sequenza |
| 6 | Color in motion | 100vh | Corridoio con quattro portali: ogni soglia ridipinge tutta la sala (pavimento, pareti, oggetti) a partire dal portale | Nome della palette | La transizione è legata alla posizione della camera |
| 7 | The palette | 80vh | Sei campioni emergono in ordine dalle fessure del pavimento; senza scelte la sala prova il corallo | Scegli un campione. | Fronte dal campione toccato |
| 8 | Architectural play | 70vh | Sei pareti colorate scorrono sui binari (prima in x, poi in z) in tre configurazioni | Lo stesso spazio, tre stanze. | Composizione che cambia mentre si avanza |
| 9 | Your color | 80vh | Terrazza aperta con arco, scala, vasca | Configuratore | Fronte dall'arco su tutta la terrazza |
| 10 | Final world | 80vh | La camera si alza: tutte le sale, ognuna col suo colore, diventano un'unica installazione | CHROMA. Color without limits. | Crane indietro |

## Interazioni

- **Selezione delle palette**: campioni 3D cliccabili/toccabili (picking) nella sala 6, con pulsanti HTML equivalenti (tastiera e screen reader);
  cinque palette sulla terrazza.
- **Cambio delle finiture**: pannelli del laboratorio che si girano al tocco; opaca/satinata/lucida per le pareti della terrazza (rugosità reale).
- **Propagazione del colore in shader**: ogni scelta riparte dal punto toccato e attraversa l'ambiente.
- **Controllo dell'illuminazione**: slider "Luce" (alba → sera) che cambia altezza, temperatura e intensità del sole sulla terrazza.
- **Parallasse architettonico**: la camera segue il puntatore (posizione e bersaglio con pesi diversi).
- **DEMO PLAY** dall'HUD e "Rivedi in 30 secondi" nel finale.

## Tecnica

- `js/paint.js`: `paintMaterial` (MeshStandard/Physical con iniezione GLSL: distanza sul pavimento + risalita sulle pareti, rumore del bordo,
  fascia bagnata che abbassa la rugosità), `repaint` per le scelte dell'utente.
- `js/architecture.js`: pareti estruse con archi/oculi/finestre, scale, colonne in LatheGeometry, pareti curve, testo traforato (alphaMap + `customDepthMaterial`
  perché anche l'ombra abbia la forma delle lettere).
- Prestazioni: rumore calcolato solo vicino al fronte, sale accese solo nel loro intervallo, materiali condivisi per sala, ombra che segue la camera,
  DPR adattivo, particelle ridotte su mobile.
- Mobile: chiavi `m` dedicate (più arretrate, testo traforato visto in diagonale), view offset che alza il soggetto sopra i testi, finale verticale.

## Checklist

- [x] 3D in tempo reale, nessun video, foto o immagine AI
- [x] 10 momenti, 820vh, 30 s
- [x] Propagazione del colore che segue la geometria (nessuna dissolvenza)
- [x] Tipografia integrata: parete incisa, parete traforata con ombre a forma di lettera, corsivi sincronizzati con il colore della sala
- [x] Scroll reversibile (camera e pittura sono funzione di p; le scelte dell'utente restano finché non le cambia)
- [x] Interazioni verificate: clic 3D su un campione, palette/finitura/luce della terrazza (`scripts/actions/chroma.mjs`)
- [x] Desktop e mobile controllati, zero errori, reduced-motion, fallback senza WebGL (sale come campiture di colore)

## Limiti dichiarati

- Il pavimento laccato riflette l'ambiente HDR procedurale, non la sala (niente riflessi in tempo reale della geometria).
- Le scelte fatte dall'utente (campioni, terrazza) sono stato interattivo: tornando indietro con lo scroll non si annullano.

## Stato

- URL: https://chroma-3d-concept.netlify.app (Netlify `chroma-3d-concept`, pubblicato il 01/12/2026, anche nel portfolio).
- Completato e verificato in locale (desktop 1440×900, mobile 390×844).
- Autovalutazione: impatto visivo 9, originalità 9,5, animazioni 9, storytelling 9, mobile 8,5, prestazioni 8,5, complessivo 9.
