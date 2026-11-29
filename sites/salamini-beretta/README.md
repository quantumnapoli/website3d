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

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero "Salamini" | 0–120 vh, pin | video `hero` in scrub; logo ovale; parallax a 3 piani | "Salamini" monumentale a lettere oro, split per lettera | iris (clip-path circle) che si chiude sul salamino |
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
- [ ] 60 FPS su hardware reale: **non misurabile in questo ambiente** (solo GPU software: 38,1 fps, 1,1% di frame > 50 ms, 9 long task). Layout e scene mobile verificati nelle schermate; la fluidità al tocco va provata su un telefono vero. Fallback senza WebGL presente.
- [x] Caricamento ottimizzato e pesi entro i limiti (video hero 3,6 MB ≤ 6, altri ≤ 4, immagini ≤ 400 KB)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs` + contact sheet)

## Stato e note

- Stato: pubblicato (vedi URL). Branch `ccr-73d2b0e1-abn8mm`.
- URL: https://salamini-beretta-3d-concept.netlify.app
- Limiti dichiarati: il sito ufficiale è dietro captcha, quindi logo e foto vengono da Open Food Facts (logo ritagliato
  da una confezione Fratelli Beretta fotografata in piano, non ridisegnato); i formati sono presi dalle pagine
  prodotto ufficiali indicizzate dai motori di ricerca. Il primo fotogramma di `aperitivo` non coincide con l'ultimo
  di `taglio` (testa tagliata di 1,76 s): le due clip non sono consecutive nel sito. Il perf è misurato su GPU software.
- Autovalutazione (1-10): impatto visivo 9 · originalità 9 · fedeltà al brand 8 (logo da foto, nessun asset
  ufficiale diretto) · animazioni 9 · qualità media 9 · fluidità scroll 9 · mobile 9 · prestazioni 9 ·
  storytelling 9 · qualità complessiva 9.
