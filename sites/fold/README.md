# FOLD — From flat to extraordinary

> Collezione **Immersive Collection Vol. 02** (`docs/COLLECTION-VOL2.md`). Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`,
> salvo dove il prompt del committente li sostituisce (nessun video, nessuna foto, brand di fantasia: vedi la tabella nel documento della collezione).

## Prompt del progetto

Prompt master generale: `docs/COLLECTION-VOL2.md` (testuale). Sezione di questo sito, testuale:

> 3. FOLD
>
> Categoria: packaging, cartotecnica e imballaggi
>
> Concept: FROM FLAT TO EXTRAORDINARY.
>
> Direzione artistica
>
> Origami contemporaneo, design editoriale svizzero, geometrie precise, carta premium e composizioni tipografiche sperimentali.
>
> Palette:
>
> - Bianco carta.
> - Nero inchiostro.
> - Arancione fluorescente.
> - Blu elettrico.
> - Kraft naturale.
>
> Meccanica principale
>
> La piegatura.
>
> Ogni elemento tridimensionale nasce da superfici bidimensionali che si piegano attraverso movimenti geometricamente coerenti.
>
> Non utilizzare morphing arbitrario.
>
> Costruisci pannelli collegati attraverso cerniere virtuali e punti di rotazione corretti.
>
> Sequenza immersiva
>
> 0–3 secondi — THE SHEET
>
> Un grande foglio di cartone occupa uno spazio tridimensionale minimale.
>
> Linee tecniche, tratteggi e punti di piegatura appaiono sulla superficie.
>
> La camera osserva il foglio dall'alto.
>
> Headline:
>
> IT ALL STARTS WITH A SHEET.
>
> 3–6 secondi — THE FIRST FOLD
>
> Le superfici iniziano a piegarsi ordinatamente.
>
> I pannelli ruotano attorno alle rispettive cerniere.
>
> La camera passa gradualmente dalla vista superiore a una prospettiva tridimensionale.
>
> Nasce una prima scatola.
>
> 6–9 secondi — THE BOX
>
> La scatola si completa.
>
> La grafica del packaging appare sulle superfici attraverso texture procedurali.
>
> Il cartone deve avere spessore, bordi e materiali credibili.
>
> 9–12 secondi — THE UNBOXING
>
> La scatola si apre.
>
> All'interno compare un prodotto geometrico premium, creato appositamente per la demo.
>
> La camera entra nell'imballaggio e mostra la struttura interna.
>
> Testo:
>
> DESIGNED TO REVEAL.
>
> 12–15 secondi — BEYOND THE BOX
>
> La camera attraversa una serie di packaging differenti:
>
> - Scatola magnetica.
> - Packaging esagonale.
> - Confezione a cassetto.
> - Scatola cilindrica.
>
> Ogni struttura si apre mostrando il proprio meccanismo.
>
> 15–18 secondi — PAPER ARCHITECTURE
>
> Le scatole diventano elementi modulari di una grande installazione architettonica.
>
> La camera attraversa corridoi costruiti con cartone e superfici piegate.
>
> 18–21 secondi — MATERIAL EXPERIENCE
>
> Mostra macro dettagli di differenti materiali:
>
> - Carta naturale.
> - Cartone kraft.
> - Superficie goffrata.
> - Carta metallizzata.
> - Finitura soft-touch simulata.
>
> Utilizza shader procedurali e illuminazione radente.
>
> 21–24 secondi — CUSTOM DESIGN
>
> Una confezione ruota lentamente.
>
> L'utente può modificare colori, pattern e grafica attraverso controlli minimali.
>
> La struttura tridimensionale rimane invariata.
>
> 24–27 secondi — THE COLLECTION
>
> Una successione di packaging si apre e si chiude con movimenti sincronizzati.
>
> Crea una coreografia geometrica elegante, precisa e reversibile.
>
> 27–30 secondi — FINAL COMPOSITION
>
> Tutte le confezioni formano una grande composizione scultorea.
>
> La camera arretra.
>
> Headline:
>
> FOLD. THINK OUTSIDE THE BOX.
>
> Interazioni specifiche
>
> - Apertura e chiusura dei packaging.
> - Controllo delle piegature.
> - Configurazione cromatica.
> - Cambio dei pattern.
> - Rotazione dei modelli.
> - Esplorazione delle strutture interne.
>
> Effetto WOW
>
> Trasformare un semplice foglio di carta in un intero universo tridimensionale attraverso piegature realistiche e coreografie geometriche.

## Dati del progetto

- **Brand**: FOLD (di fantasia), packaging e cartotecnica.
- **Settore** (`sector` in `sites.json`): `packaging`.
- **Sito ufficiale**: nessuno (brand dimostrativo). Nessun link esterno, nessun dato commerciale.
- **Materiali forniti**: solo il prompt. Logo, grafiche e texture sono disegnati in codice (SVG e canvas).
- **Informazioni verificate**: nessuna informazione commerciale. I testi in inglese sono quelli del prompt; le frasi italiane descrivono
  ciò che si vede, senza affermare fatti (niente prezzi, clienti, numeri, premi).

## Direzione artistica (fase A)

- **Linguaggio**: esperimento editoriale svizzero. Tavolo da progettazione color carta con griglia millimetrata blu al 7%, crocini di registro,
  didascalie "Fig. 01 — …" in mono, filetti sottili. Un solo accento fluo, il blu elettrico solo per i segni tecnici.
- **Palette**: carta `#f3f0e8`, inchiostro `#121212`, arancione fluo `#ff5b14`, blu elettrico `#1e3dff`, kraft `#be9566`.
- **Tipografia**: Schibsted Grotesk 800/600/400 (titoli stretti, interlinea 0.94, crenatura negativa) e IBM Plex Mono 500 (etichette tecniche).
- **Logo**: un foglio quadrato con l'angolo piegato (il lembo è fluo) + logotipo FOLD. Disegnato in SVG (HUD, favicon, loader) e su canvas (stampe).
- **Camera**: teleobiettivo (fov 24°), movimenti rettilinei e misurati. Parte zenitale, come chi guarda la fustella sul tavolo, poi scende in prospettiva.
  Nel corridoio di carta allarga a 30-32°. In "materia" diventa macro e radente.
- **Transizioni**: ogni passaggio è un gesto fisico: piega, stampa a mezzetinte, apertura, scorrimento, impilamento, soffietto che si distende.
  Il tavolo resta lo stesso dall'inizio alla fine: un'unica ripresa continua lungo l'asse x.
- **Tono della luce**: luce di studio calda con ombre morbide (PCF). In "materia" il laboratorio si spegne e resta una luce radente che scorre sui campioni.

## Storyboard (fasi B-C)

Distanza di scroll 800vh (battute in `index.html`, `data-len`). A ~27vh/s si percorre in 30 s, come il DEMO PLAY.

| # | Battuta | Scroll | Cosa succede in 3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | The sheet | 70vh | Fustella in kraft vista dall'alto. Le linee di taglio, piega (tratteggio fluo), mirini, angoli "90°" e aree di colla tratteggiate si **disegnano** (shader con tempo per pixel) | IT ALL STARTS WITH A SHEET. stampato sul tavolo (si inclina con la prospettiva) | Disegno a penna: la punta è blu, poi resta il colore definitivo |
| 2 | The first fold | 80vh | 12 pannelli su cerniere reali, in sequenza: fianchi, alette d'angolo, fronte e retro, alette del coperchio, coperchio, linguetta. Inserto e prodotto entrano prima della chiusura | Titolo cinetico lettera per lettera | Camera da zenitale a 3/4 |
| 3 | The box | 60vh | La stampa compare con un retino di mezzetinte che attraversa la scatola in diagonale. Bordi con sezione ondulata | Spessore, bordi, stampa. | Retino |
| 4 | The unboxing | 80vh | Il coperchio si apre oltre la verticale, la linguetta si distende; il prodotto (icosaedro nero laccato con anello fluo, creato per la demo) si solleva dall'inserto fustellato. La camera entra nella scatola | DESIGNED TO REVEAL. stampato **dentro il coperchio** | Dolly dentro l'imballaggio |
| 5 | Beyond the box | 110vh | Carrello laterale su quattro meccanismi: rigida magnetica (coperchio a libro), esagonale (coperchio che si posa sul tavolo, sei pareti che si distendono a stella), cassetto (il vassoio scorre nel fodero), tubo (il coperchio si sfila lungo il collare) | Lista sincronizzata con la confezione inquadrata | Ogni confezione si apre quando la camera la raggiunge e si richiude dopo |
| 6 | Paper architecture | 90vh | 16 scatole arrivano in fila e si impilano sulle colonne del portale; corridoio di soffietti alti 3,2 m; soffitto plissettato fluo con ombre a strisce; muro modulare di 49 scatole (InstancedMesh) che si apre come un'anta | FROM FLAT TO EXTRAORDINARY sulla parete destra: frammentato quando è piegata, leggibile quando si distende | Passaggio attraverso il muro che si apre |
| 7 | Material experience | 80vh | Cinque campioni: carta naturale, kraft, goffrata (bassorilievo del marchio), metallizzata, soft-touch (sheen). Luce radente che scorre e solleva il campione illuminato; polvere di carta | Lista sincronizzata con il campione in luce | Il laboratorio si spegne |
| 8 | Custom design | 90vh | La stessa scatola su un piatto girevole | Configuratore | Rotazione lenta, trascinamento |
| 9 | The collection | 70vh | 12 scatole (9 su mobile) si aprono e si chiudono in un'onda diagonale | Una coreografia reversibile. | Onda |
| 10 | Final composition | 70vh | Le scatole salgono su traiettorie ad arco e formano una scultura a gradoni; dietro, un manifesto a quattro ante si distende | FOLD. THINK OUTSIDE THE BOX. sul manifesto | La camera arretra |

## Interazioni (fase D)

- **Apertura e chiusura**: tocco/click su ognuna delle quattro confezioni di "Beyond the box" e su ogni scatola della collezione (hover con sollevamento); click sulla scatola eroe per aprirla o chiuderla.
- **Controllo delle piegature**: slider "Piega" (0-100%) nel configuratore. La scatola torna fustella e si richiude con la stessa gerarchia di cerniere.
- **Configurazione cromatica, pattern, grafica**: 5 colori, 4 pattern (pieno, righe, griglia, punti) continui attorno alle pareti, 3 grafiche (logotipo, marchio, neutra). Si ridisegna solo l'atlante di stampa: la struttura non cambia.
- **Rotazione dei modelli**: trascinamento orizzontale (mouse e touch: lo scroll verticale resta libero) più la rotazione legata allo scroll.
- **Esplorazione delle strutture interne**: camera dentro la scatola (battuta 4), slider della piega, confezioni aperte al tocco.
- **DEMO PLAY**: pulsante nell'HUD e "Rivedi in 30 secondi" nel finale. Si interrompe con rotella, touch o tastiera.

## Tecnica

- `js/packaging.js`: fustella con gerarchia di cerniere (`makeLayout`), fasi di piegatura, UV per ruolo (interno = fustella, esterno = atlante di stampa
  orientato dritto su ogni faccia, bordi = sezione ondulata), quattro strutture aggiuntive, soffietto.
- `js/prints.js`: texture dati della fustella (R = inchiostro, B = piega, G = tempo di disegno), atlante di stampa, onda del cartone, goffratura, tavolo, crocini.
- Materiali: `insideMaterial` (kraft procedurale in shader + linee che si disegnano), `outsideMaterial` (retino di stampa in shader), sheen per il soft-touch.
- Prestazioni: zone accese solo nel loro intervallo di timeline, muro in InstancedMesh, geometrie in cache, gruppi di materiali riordinati
  (3 draw call per pannello invece di 6), ombre 2048 su desktop e 1024 su mobile, DPR adattivo, 9 scatole su mobile e particelle ridotte.
- Mobile: regia dedicata (chiavi `m` nel rig). Fustella e titolo impilati in verticale, view offset che alza il soggetto sopra i testi,
  configuratore a tutta larghezza con il modello in alto.
- Accessibilità: h1/h2 semantici (quelli resi in 3D sono `sr-only`), controlli con `aria-pressed`, focus visibile, target ≥ 44 px, reduced-motion
  (niente smooth scroll, niente rotazioni ambientali, titoli senza animazione), fallback senza WebGL come impaginato editoriale.

## Checklist

- [x] Rendering 3D in tempo reale, nessun video, foto o immagine AI
- [x] 10 momenti visivi, 800vh, 30 s alla velocità di riferimento (DEMO PLAY: p = 0.09 dopo 2,5 s)
- [x] Piegature solo per rotazione su cerniere (nessun morphing)
- [x] Tipografia integrata nella scena (tavolo, coperchio, parete a soffietto, manifesto) e titoli cinetici HTML
- [x] Scroll reversibile e deterministico (stessa p, stessa camera: `scripts/check-immersive.mjs`)
- [x] Interazioni verificate: configuratore, slider della piega, tocco che apre le confezioni (`scripts/actions/fold.mjs`)
- [x] Desktop e mobile controllati screenshot per screenshot (`scripts/shots-p.mjs`)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs --only=fold`: PASS)
- [x] prefers-reduced-motion e fallback senza WebGL verificati

## Limiti dichiarati

- La sezione ondulata del cartone è una texture sui bordi, non una geometria a onda: a distanza normale si legge, in macro estrema no.
- La "carta metallizzata" usa un materiale metallico con rilievo; non c'è una simulazione di pellicola stampata a caldo.
- Le misure di fluidità in CI girano su GPU software (SwiftShader): i valori assoluti non rappresentano un laptop reale.

## Stato

- URL: https://fold-3d-concept.netlify.app (Netlify `fold-3d-concept`, pubblicato il 01/12/2026, anche nel portfolio).
- Stato: completato e verificato in locale (desktop 1440×900, mobile 390×844).
- Autovalutazione: impatto visivo 9, originalità 9, animazioni 9, storytelling 9, mobile 8,5, prestazioni 8 (molte draw call nella collezione), complessivo 9.
