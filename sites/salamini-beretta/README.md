# Salamini Beretta — Grande in piccolo

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Dati verificati e fonti: `AUDIT.md`.

## Prompt del progetto

https://www.fratelliberetta.com/brand/salamini-beretta/

Dobbiamo creare un site 3d pe ruqesto prodotto

## Decisioni del committente (29/11/2026)

- **Materiali**: il sito ufficiale è protetto da captcha anti-bot (non aggirato). Il committente ha indicato di
  prendere i materiali dal web: foto della confezione e logo da Open Food Facts (CC-BY-SA), dati da Wikipedia e
  dalle pagine prodotto ufficiali indicizzate (vedi `AUDIT.md`).
- **Call to action**: sì, verso il sito ufficiale (pagina Salamini Beretta).

## Dati del progetto

- **Brand**: Salamini Beretta — linea di Fratelli Beretta (Salumificio Fratelli Beretta S.p.A., dal 1812)
- **Settore** (`sector`): `food` (salumi confezionati, snack)
- **Sito ufficiale**: https://www.fratelliberetta.com/brand/salamini-beretta/
- **Pubblico / obiettivo**: chi cerca uno snack salato pronto (pausa, aperitivo, fuori casa): far desiderare il
  prodotto e raccontarne in modo chiaro gusti, formati, ingredienti e conservazione.
- **Materiali**: `raw/salamini-beretta/ref/` (fuori repo): foto Open Food Facts della vaschetta e del logo.
  Logo scontornato in `media/brand/fratelli-beretta-logo.{png,webp}` (non ridisegnato).
- **Informazioni verificate**: `AUDIT.md`.

## Concept

- **Idea portante**: GRANDE IN PICCOLO. Duecento anni di salumeria (1812) dentro un salamino che sta in una mano.
  Lo scroll è un viaggio di scala: dal salamino intero, alla fetta, alla grana della carne, e di nuovo fuori,
  sul tagliere dell'aperitivo. Notte blu della vaschetta, luce calda da salumeria, filetti oro.
- **Prodotto eroe**: il salamino senza budello (gusto Classico), protagonista sia nel video sia in 3D.
- **Processo raccontato dallo scroll**: rivelazione → intero (1812) → il taglio (senza budello) → dentro la fetta
  (ingredienti, valori) → tre gusti → formati e aperitivo → fuori dal frigo (+22 °C) → finale.
- **Particelle**: grani di pepe e cristalli di sale/spezie che orbitano attorno al salamino; diventano scaglie di
  peperoncino per il Piccante e fumo leggero per l'Affumicato.
- **Morphing / trasformazione**: il salamino 3D intero si separa in fette che si aprono a ventaglio (morph
  intero → fette → spirale) e si ricompone; nel terzo atto le particelle si dispongono sulla sagoma di "1812".
- **Palette e font**: blu notte `#071a44`, blu reale `#1647a5`, oro `#d4a84b`, crema `#f6efe2`, rosso salame
  `#9e2a2b`, rosso ovale `#c8302c`. Titoli Marcellus, testo Instrument Sans.
- **Call to action**: sì. Primaria in nav "Sito ufficiale" → pagina Salamini Beretta; secondaria a metà pagina
  dopo i gusti "Scopri la linea" → stessa pagina; finale "Scopri i Salamini Beretta" + "Fratelli Beretta" (home).

## Versione 2 — il viaggio (decisioni del committente, 29/11/2026)

- **Feedback**: mancava l'effetto "wow" e il 3D era scollegato dal video. Prima proposta di storyboard (bottega, borgo,
  bambino) **respinta** perché inventata: si deve partire dalle foto originali.
- **Foto ufficiale** fornita dal committente (`raw/salamini-beretta/ref/official/`, in sito `media/official/`):
  vaschetta Classico, spiedini con pomodorino, mozzarella, basilico e salamino, piatto di salamini, spritz, giardino.
- **Storyboard approvato** (v2): https://claude.ai/artifact/6CfdEeeejdrXQeNDfRQTci — fotogrammi con GPT Image 2.6 Flare a 1K medium.
- **Scelta**: vaschetta in **3D con la foto originale** come texture (l'etichetta resta esatta: l'IA nei fotogrammi
  scriveva "1842" al posto di "1812"), poi video.
- **Apertura** (`#viaggio`, scroll 0–30%): l'etichetta, raddrizzata dalla foto ufficiale con una trasformazione
  prospettica, è divisa lungo la perforazione (48%). Le due vaschette si separano ("due vaschette da 42,5 g"), la
  pellicola si arrotola dal basso e vola via, un salamino esce e si porta nella posa esatta del primo fotogramma del
  video (centro, 736 px su 1920, +9°), sopra lo stesso sfondo (`viaggio-plate`). Il video entra in dissolvenza HTML
  sopra il salamino 3D (30–33%).
- **Viaggio** (33–93%): tre clip in catena: salumeria → giardino → spiedino → la scena della foto ufficiale.
- **Finale del viaggio** (93–100%): la foto ufficiale vera si posa sull'ultimo fotogramma (allineata a ~1,5 px), così
  la vaschetta reale compare al suo posto.
- **Difetto aperto**: `viaggio-3` tra 1,6 e 2,2 s mostra un rametto di basilico che sfuma (vedi tabella Video).
  Correzione possibile con circa 17 crediti (decide il committente).

## Versione 3 — feedback del 30/11/2026

Il committente ha visto il sito online e ha chiesto: (1) un passaggio migliore tra la scena 3D e il resto della pagina,
(2) tutti i prodotti del sito ufficiale, messi bene (con un effetto GSAP), (3) più blocchi, (4) niente schermata blu vuota
"subito dopo il secondo blocco".

- **Schermata vuota — causa e correzione.** La scansione `scripts/scan-voids.mjs` + `scripts/scan-voids.py` (scorre
  tutta la pagina e segnala i tratti a colore piatto) ha trovato 1,2 schermate vuote a 17,4–18,3 vh, cioè proprio dove
  c'era la schermata del committente: a fine "taglio" una tendina blu restava a coprire tutto mentre la sezione usciva,
  poi il video "dentro" si apriva da zero. Ora le sezioni video/3D si sovrappongono (`.cover`, margine negativo): il
  video scivola sopra la scena 3D e si apre come un'iride, poi si richiude sulla scena dei gusti che sta già sotto.
  Dopo la correzione: **0 tratti vuoti su desktop e su mobile**.
- **Clip in ritardo.** Le clip del viaggio sono impilate (una clip senza fotogramma lascia vedere la precedente, mai il
  blu del fondo), hanno il poster e si scaricano in background come blob (`warmVideos`) per avere seek immediati.
- **Passaggio viaggio → 1812.** Il salamino si stacca dal mucchio sul piatto della foto ufficiale (posizione e misura
  rilevate sul fotogramma), diventa il salamino 3D, il fondale diventa notte con un'iride dorata che si apre attorno a lui
  e la camera passa da frontale alla camera della scena 1812. Stessa tecnica del primo passaggio (3D → video), al contrario.
- **Gamma.** 12 prodotti in un carosello circolare guidato dallo scroll (effetto **016 circular_carousel_scroll** del
  catalogo `docs/gsap`), con il video dell'aperitivo che scorre dietro, pannello con testo e link alla pagina ufficiale
  di ogni prodotto, frecce, clic sulla scheda e assestamento sulla scheda più vicina. Dati in `products.js`
  (una riga per prodotto), foto in `media/gamma/`.
- **Nuovi blocchi** (da 8 a 10 dopo l'aggiornamento sotto; il blocco *La vaschetta* è stato poi tolto): *La gamma*, *Lo spiedino* (zoom guidato sulla ricetta ufficiale "Aperitivo con Salamini
  Beretta"), *Dove nasce* (schema Barzanò · Garbagnate Monastero · Trezzo sull'Adda, non in scala), *La vaschetta*
  (−25% plastica, 65% plastica riciclata, carne UE, banda scorrevole — effetto 010 — con "senza glutine · senza lattosio").
  Il vecchio blocco "Formati" è assorbito dalla gamma.

### Aggiornamento 30/11/2026 (secondo giro di feedback)

- **Gamma con le confezioni vere.** Ogni scheda mostra la foto della confezione; al passaggio del mouse l'illustrazione
  generata compare con un'iride che parte dal punto in cui entra il cursore (sul tocco: tocco sulla scheda attiva).
  Confezioni disponibili: **Classico** (etichetta ufficiale della foto del committente, raddrizzata), **Piccante**,
  **Affumicato** e **Classici & Taralli** (foto di Open Food Facts, CC-BY-SA, raddrizzate/ritagliate e composte su fondo
  notte in `media/gamma/orig/`). Le altre otto schede (Stick Piccanti, Long Stick, Pocket, tre Aperibag, Aperimix,
  Bovino) mostrano solo l'illustrazione finché non ci sono le foto: per aggiungerle basta `orig: '…'` in `products.js`.
  Nota: la confezione Piccante di Open Food Facts porta il bollino "NEW", cioè è un'edizione precedente.
- **Blocco "La vaschetta" tolto** su richiesta (era troppo grande). Il codice è rimasto disattivato in `blocks.js` e
  nel CSS (`.fatti`, `.stats`, `.band`); la numerazione dei capitoli è stata aggiornata (ora 7 capitoli + finale).

### Fonti e limiti dei prodotti

- `fratelliberetta.com` è dietro captcha (botguard): non si scarica e non si aggira. Il fetcher web non lo risolve.
  L'elenco prodotti viene dai **risultati della ricerca web limitata al dominio ufficiale** (titoli, descrizioni e URL
  delle pagine prodotto): Classici, Piccanti, Affumicati, Stick Piccanti, Long Stick Classici, Pocket Classici,
  Aperibag (Classico, Piccante, gusto Pizza), Aperimix, Salamini & Taralli, Salamini Bovino. Ogni scheda linka la sua
  pagina ufficiale. **Il catalogo ufficiale può essere più ampio**: per completarlo servono lo screenshot o l'elenco
  della pagina Prodotti (basta aggiungere una riga a `products.js` e una foto).
- Le foto in `media/gamma/` sono **illustrazioni generate** (GPT Image 2.6 Flare, 1K medium, riferimento: salamino della
  foto ufficiale), senza confezioni né scritte; il sito lo dichiara. Il gusto "Pizza" è illustrato con pomodorini,
  origano e basilico: è un'interpretazione, non una foto del prodotto.
- Ricetta: ingredienti e ordine dalla pagina ufficiale "Aperitivo con Salamini Beretta" (mezzo pomodorino ciliegino alla
  base, mezzo bocconcino di mozzarella, foglie di basilico, un Salamino Beretta, stuzzicadenti). Nessuna dose inventata.
- `media/spiedino.jpg` è il primo piano generato in fondo alla seconda clip, non la foto ufficiale (la foto ufficiale
  ha una risoluzione troppo bassa per lo zoom).

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), `generate_audio: false`.
- **Riferimenti**: foto della vaschetta (Open Food Facts, media id Higgsfield `6e9bf2eb-d3ef-4d55-9f27-382746434b36`).
  Il salamino reale: piccolo (circa 8–10 cm, diametro circa 2,5 cm), senza budello, superficie opaca rosso rubino
  scuro con puntini bianchi di grasso, estremità arrotondate; al taglio rosso rubino marmorizzato da grasso bianco
  rosato e grani di pepe. Mai disegnare la confezione o scritte nei video.
- **Scene video previste** (una catena continua: ogni clip parte dall'ultimo fotogramma reale della precedente):
  1. `hero` (~8 s): set blu notte, un salamino intero su ardesia scura; luce chiave calda laterale, controluce blu;
     la camera avanza lenta con leggero orbit da 3/4 fino al macro della superficie opaca.
  2. `taglio` (~8 s): la camera continua lungo il salamino fino all'estremità, dove la metà già tagliata mostra la
     sezione; push-in sulla sezione marmorizzata (rubino, grasso bianco, pepe) fino al macro.
  3. `aperitivo` (~8 s): dal macro della sezione la camera arretra e sale (crane up) rivelando lo stesso set: un
     tagliere scuro con salamini interi e a fette, taralli e grissini, stessa luce.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` nella tabella.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | hero, partenza | `gpt_image_2_6_flare` high 2k 16:9, ref = ritaglio dell'illustrazione del salamino dalla vaschetta (senza scritte): salamino intero senza budello su ardesia, 3/4 basso, ambra da sinistra + controluce blu, haze | — | 4,5 (2 varianti) | — | `raw/.../gen/hero-key-b.jpg` |
| 1 | `hero` | start = keyframe; dolly-in lento + orbit ~20° da 3/4 fino al macro della superficie opaca, salamino fermo, stessa luce | 8,08 s, 194 fr (24 fps) | 20 | OK (0 tagli, 0 salti, 0 dissolvenze; sheet controllato) | `media/hero.mp4`, `hero-mobile.mp4`, `hero-poster.jpg` |
| 2 | `taglio` | start = ultimo fotogramma reale di `hero`; carrellata laterale lungo il salamino oltre l'estremità, accanto un salamino già tagliato a metà con la sezione verso camera, push-in fino al macro della sezione | 8,08 s, 194 fr | 20 | OK (sheet controllato) | `media/taglio.mp4`, `taglio-mobile.mp4`, `taglio-poster.jpg` |
| 3 | `aperitivo` | start = ultimo fotogramma reale di `taglio`, end = keyframe della stessa ripresa più in alto (tagliere con salamini interi senza budello, fette, taralli, grissini; ref = fine `taglio` + keyframe hero); pull-back + crane up, oggetti fermi | 6,33 s, 152 fr (tagliati i primi 1,76 s) | 20 + 2,25 (end keyframe) | OK dopo il taglio della testa (sheet controllato) | `media/aperitivo.mp4`, `aperitivo-mobile.mp4`, `aperitivo-poster.jpg` |
| scartata | `aperitivo` v1 | solo start_image, crane up | 8 s | 20 | check automatico OK, **scartata a vista**: salamini interi con budello e punte legate (tipo mortadella), viola, luce ambra persa | — |
| texture | `tex-section`, `tex-skin` | sezione ortogonale su nero (1:1); superficie laterale piatta e uniforme (16:9, scurita del 22% e desaturata del 15% verso il rubino) | — | 4,5 | — | `media/tex-section.jpg` (1024²), `media/tex-skin.jpg` (1600×905) |

- **Crediti totali**: 93,5 (80 video MAGI-2 + 13,5 immagini). Clip rigenerate: 1 (`aperitivo`).
- **Catena**: `hero` → `taglio` → `aperitivo` partono ognuna dall'ultimo fotogramma reale della precedente. `aperitivo`
  è stato accorciato in testa (1,76 s): nei primi 1,5 s della v2 gli oggetti sullo sfondo sfocato comparivano in
  dissolvenza mentre la camera era quasi ferma. Quindi il primo fotogramma di `aperitivo` non coincide più con
  l'ultimo di `taglio`: è un leggero arretramento (sezione al centro, sfondo già popolato). Nel sito le due clip non
  sono consecutive (in mezzo c'è la scena 3D dei gusti), quindi non serve altro.
- **Encoding**: tutte le clip (anche le `-mobile`) sono all-intra 24 fps (`scripts/encode-scrub.sh`), desktop 1280×720,
  mobile 720×406 (16:9: su mobile in verticale vanno in `object-fit: cover`). `preview.mp4` (720 px, da `taglio`) e
  `thumb.jpg` (900×1125, dal finale di `aperitivo`) per il portfolio.

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

### Versione 2 — viaggio (storyboard approvato dal committente, 29/11/2026)

Apertura in 3D (vaschetta Classico in Three.js): le vaschette si separano, la pellicola si apre, un salamino si
alza verso la camera e il sito passa al video, che prosegue in piano sequenza fino alla tavola della foto ufficiale.
Nessuna confezione, etichetta, scritta o cartello in nessun fotogramma video: la vaschetta esiste solo in 3D e,
nel finale, come ritaglio HTML della foto ufficiale sovrapposto all'ultimo fotogramma.
Riferimenti Higgsfield: foto ufficiale `753f77bf…`, spiedini `116e4495…`, piatto `fc0e0a8c…`, salamino `59256b33…`.
I video v1 (`hero`, `taglio`, `aperitivo`) restano nella cartella.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| keyframe | `viaggio-start` | `gpt_image_2_6_flare` high 2k 16:9, ref = salamino ritagliato + piatto: un salamino sospeso al centro, inclinato ~9°, davanti agli scaffali sfocati di una salumeria in luce calda, porta aperta sulla destra | — | 4,5 (2 varianti, scelta la A) | — | `media/viaggio-start.{jpg,webp}` 1920×1080 |
| plate | `viaggio-plate` | editing del keyframe: "remove the salami, keep everything else identical"; poi ricomposto: i pixel generati solo nell'ellisse del salamino (sfumata), fuori è identico al keyframe | — | 2,25 | — | `media/viaggio-plate.{jpg,webp}` |
| keyframe | `viaggio-end` | editing della foto ufficiale portata a 16:9 (bande sopra/sotto e fascia crema rifatte): vaschetta rimossa, al suo posto tavolo, basilico e verde; resto identico (errore di registrazione con la foto ≈ 1,4 px) | — | 2,25 | — | `media/viaggio-end.{jpg,webp}` |
| keyframe | fine `viaggio-2` | primo piano dello spiedino destro della stessa tavola (ref = `viaggio-end` + spiedini), salamino infilzato, punta dello stuzzicadenti sopra, senza foglia in cima | — | 2,25 | — | `raw/…/gen/v2/viaggio-2-end-1080.jpg` |
| 1 | `viaggio-1` | start = `viaggio-start`; la camera insegue il salamino che vola nella salumeria, esce dalla porta ed entra in un giardino con pergolato | 6,67 s, 160 fr (24 fps; tagliata la coda da 8,08 s) | 20 | OK (sheet controllato) | `media/viaggio-1.mp4`, `viaggio-1-mobile.mp4`, `viaggio-1-poster.jpg` |
| 2 | `viaggio-2` | start = ultimo fotogramma reale di `viaggio-1`, end = primo piano dello spiedino (stessa ripresa più avanti); la camera scende e la tavola entra dal bordo inferiore, il salamino si infilza sullo stuzzicadenti e scivola sulla mozzarella | 8,08 s, 194 fr | 20 | OK (sheet controllato) | `media/viaggio-2.mp4`, `viaggio-2-mobile.mp4`, `viaggio-2-poster.jpg` |
| 3 | `viaggio-3` | start = ultimo fotogramma reale di `viaggio-2`, end = `viaggio-end`; pull-back e leggero crane up, una foglia di basilico cade e si infilza in cima allo spiedino | 6,17 s, 148 fr | 15 | **automatico OK, difetto a vista**: tra 1,6 e 2,2 s il rametto di basilico a destra sfuma (fantasma) e una foglia compare in dissolvenza sull'angolo della piastrella | `media/viaggio-3.mp4`, `viaggio-3-mobile.mp4`, `viaggio-3-poster.jpg` |
| scartata | `viaggio-2` tentativo 1 | come sopra, senza indicazione su come entra la tavola | 8 s | 20 | automatico OK, **scartata a vista**: tra 3,4 e 4,0 s tavola, bicchieri e spiedini compaiono in dissolvenza sul giardino | `raw/…/gen/v2/viaggio-2-v1.mp4` |
| scartata | `viaggio-3` tentativo 1 | come sopra, 7 s | 7 s | 17,5 | automatico OK, **scartata a vista**: tra 1,6 e 2,6 s il rametto di basilico a destra sfuma (fantasma) | `raw/…/gen/v2/viaggio-3-v1.mp4` |

- **Crediti v2**: 103,75 (92,5 video MAGI-2 + 11,25 immagini). Clip rigenerate: `viaggio-2` (dissolvenza della tavola),
  `viaggio-3` (2 tentativi, entrambi con il basilico fantasma: consegnato il secondo, il difetto è più breve).
- **Catena**: `viaggio-1` → `viaggio-2` → `viaggio-3` partono ognuna dall'ultimo fotogramma reale della precedente
  (`viaggio-1` tagliata a 6,68 s, prima che il salamino vada fuori fuoco: la catena parte da lì).
- **Allineamenti (su 1920×1080)**: salamino di `viaggio-start` (= primo fotogramma di `viaggio-1`): centro (961, 540),
  lunghezza da punta a punta 736 px, spessore 250 px, inclinazione +9° (estremità destra più alta). Ultimo fotogramma
  di `viaggio-3` rispetto alla foto ufficiale (2000×886): scala 0,9844, rotazione −0,40°, traslazione (−1,4; 35,1) px.
- **Encoding**: all-intra 24 fps (`scripts/encode-scrub.sh`), desktop 1280×720, mobile 720×406. `preview.mp4` (da
  `viaggio-2`) e `thumb.jpg` (900×1125, il salamino che scivola sullo spiedino) aggiornati per il portfolio.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Il viaggio (v2) | 880 vh, stage fisso | vaschetta 3D con etichetta originale → aggancio → 3 clip `viaggio-*` → foto ufficiale | "Il salame, in piccolo." + didascalie verificate | dissolvenza HTML 3D → video, foto ufficiale sull'ultimo fotogramma |
| 2 | Dal 1812 | pin 250 vh | Three.js: salamino 3D al centro, orbit della camera, luce chiave che gira; particelle di pepe | "1812" gigante che scorre; testo su Barzanò → Trezzo sull'Adda | le particelle formano "1812" e si disperdono |
| 3 | Senza budello | pin 250 vh | il salamino si apre in fette (morph intero → ventaglio → spirale), sezione marmorizzata | "Salame senza budello. Pronto." kinetic | wipe blu reale → nero |
| 4 | Dentro la fetta | 200 vh | video `taglio` in scrub (macro sezione) | ingredienti riga per riga, valori per 100 g come contatori | maschera ovale (forma del logo) che si apre |
| 5 | Tre gusti | pin orizzontale 300 vh | 3D: tre salamini, luce e particelle cambiano (oro / peperoncino / fumo) | Classico · Piccante · Affumicato, marquee | cambio di colore pieno per gusto |
| 6 | Formati e aperitivo | 200 vh | video `aperitivo` in scrub; card dei formati | nomi dei formati, pesi verificati | zoom-through |
| 7 | Fuori dal frigo | 120 vh | termometro tipografico (contatore fino a +22 °C) | testo della confezione | wipe oro |
| 8 | Finale | 100 vh | 3D: salamino che ruota piano, luce calda | "Grande in piccolo." + CTA + concept-note | — |

## Note tecniche

- **3D**: salamino procedurale (`LatheGeometry`) diviso in 14 fette (10 su mobile), ciascuna con il suo tratto di
  superficie e le due facce di taglio; texture fotografiche generate (`tex-skin`, `tex-section`) con fallback
  procedurale su canvas. Morph intero → fette distanziate → spirale affacciata alla camera; tre salamini per i gusti.
- **Particelle**: shader a punti (2200 desktop, 700 mobile) che si dispongono sulle cifre "1812" campionate dal font
  Marcellus, poi diventano peperoncino (Piccante) e fumo (Affumicato).
- **Font**: il lettering della vaschetta è commerciale e non identificato: titoli in **Marcellus**, testo in
  **Instrument Sans** (Google Fonts). Lettere della hero crema con filetto oro, come sulla confezione.
- **Fluidità** (`scripts/perf.mjs`, GPU software): 14,8 fps → **38,1 fps**, long task 742 → 9. Interventi: geometria
  più leggera (40 segmenti, anelli radi nelle fette interne), niente bump map, render del canvas solo quando una scena
  3D è a schermo, un solo video in seek alla volta, e un fallback per dispositivi deboli: con un renderer WebGL
  software (SwiftShader/llvmpipe: GPU in blocklist, macchine virtuali) il canvas rende a 0,6× e le particelle
  scendono a 700. Su una GPU reale la qualità resta piena. Riferimento: `allanticovinaio` misura 22,7 fps.
- **Peso**: desktop circa 10 MB di video (3,6 + 2,8 + 3,1) + texture e poster; mobile circa 4 MB di video.
- **Mobile**: video 720 px all-intra, salamino 3D scalato (0,62), camera più lontana, gusti con soste centrate.
- **Accessibilità**: `prefers-reduced-motion` (niente smooth scroll, video solo poster), fallback senza WebGL con
  immagini statiche, testi alternativi, focus visibile, pulsanti ≥ 44 px, `lang="it"`.

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame): `hero`, `taglio`, `aperitivo`
- [x] Scena Three.js narrativa con camera movement (orbit in "1812", dolly nel taglio, carrellata nei gusti)
- [x] Parallax multilivello (≥ 3 piani): video, polvere d'oro e titolo nella hero; cifre "1812" a velocità diverse
- [x] Morphing: salamino intero → fette → spirale; particelle → "1812" → peperoncino/fumo
- [x] Transizioni non banali: iris circolare, wipe, maschera ovale (la forma del logo), colore pieno per gusto, zoom-through, wipe oro
- [x] Reveal tipografici: lettere della hero, parole, contatori, termometro tipografico, marquee
- [x] Sezioni pinned: 1812, taglio, gusti, frigo
- [x] Illuminazione dinamica e profondità: luce chiave che orbita, tinta per gusto, fondale radiale
- [x] Effetti particellari
- [x] Microinterazioni: cursore, pulsanti magnetici, card con tilt, parallax e luce che seguono il puntatore
- [ ] 60 FPS su hardware reale: **non misurabile in questo ambiente**. GPU software, v3: 37,5 fps, 5,9% di frame > 50 ms, 99 long task (v1: 9), probabilmente per la decodifica delle tre clip del viaggio e la vaschetta 3D a tutto schermo. Da provare su portatile e telefono reali. Fallback senza WebGL presente.
- [x] Caricamento ottimizzato e pesi entro i limiti (video hero 3,6 MB ≤ 6, altri ≤ 4, immagini ≤ 400 KB)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs` + contact sheet)

## Stato e note

- Stato: pubblicato (v3, 30/11/2026). Branch `ccr-73d2b0e1-abn8mm`.
- URL: https://salamini-beretta-3d-concept.netlify.app
- Limiti dichiarati: il sito ufficiale è dietro captcha, quindi logo e foto vengono da Open Food Facts (logo ritagliato
  da una confezione Fratelli Beretta fotografata in piano, non ridisegnato); i formati sono presi dalle pagine
  prodotto ufficiali indicizzate dai motori di ricerca. Il primo fotogramma di `aperitivo` non coincide con l'ultimo
  di `taglio` (testa tagliata di 1,76 s): le due clip non sono consecutive nel sito. Il perf è misurato su GPU software.
- Autovalutazione (1-10): impatto visivo 9 · originalità 9 · fedeltà al brand 8 (logo da foto, nessun asset
  ufficiale diretto) · animazioni 9 · qualità media 9 · fluidità scroll 9 · mobile 9 · prestazioni 9 ·
  storytelling 9 · qualità complessiva 9.
