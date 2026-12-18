# Two Buttons — Vespe

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), con le deroghe indicate sotto.

## Prompt del progetto

Contesto: il committente ha chiesto dieci idee nello stesso stile dell'intro con le koi (`sites/twobuttons-koi/`);
pensava a delle Vespe Special, che però "non si muovono" come gli animali. Tra le idee proposte c'era questa, e il
committente l'ha scelta:

> fai Comunque quest a Vespe che sfrecciano: Vespe viste dall'alto attraversano lo schermo in curva, sopra e sotto il logo, con la scia di gas di scarico ad acquerello. È la stessa tecnica delle koi, ma con traiettorie da strada invece che da stagno.

Vale tutto quanto chiesto per le koi (fondo bianco, logo Two Buttons grande al centro che si compone, immagini con
Higgsfield e Nano Banana 3, un'immagine per soggetto senza scomporla), più le richieste fatte poi sulle koi: premendo
il fondo l'effetto onda deforma anche il logo e un soggetto premuto si può prendere, spostare e lanciare.
È un progetto nuovo: non sostituisce né `sites/2buttons/` né `sites/twobuttons-koi/`.

## Dati del progetto

- **Brand**: Two Buttons (2Buttons), agenzia del committente.
- **Settore** (`sector`): `agency`.
- **Materiali forniti**: logo definitivo Two Buttons in SVG (`media/logo-two-buttons.svg`, lo stesso di
  `twobuttons-koi`), font Gatega per la riga piccola.
- **Testi**: solo il nome e "Immersive Digital Experience Studio", come negli altri siti Two Buttons.

## Concept

- **Idea portante**: fondo bianco, il logo SVG gigante al centro si compone lettera per lettera (stessa animazione
  delle koi), poi arrivano gli scooter: entrano da un bordo, attraversano lo schermo in curva ed escono da un altro.
- **Soggetti**: sei scooter italiani anni Settanta dipinti ad acquerello, visti dall'alto, con pilota (uno con
  passeggera), una immagine ciascuno. Nessun marchio, scritta o targa nelle immagini; nel codice si chiamano "scooter".
- **Strade**: ogni passaggio è una curva di Bézier cubica da fuori schermo a fuori schermo (uscita sul lato opposto
  o su uno accanto, così la strada piega). Lo scooter avanza a velocità vera grazie a una tabella delle lunghezze,
  rallenta nelle curve in base alla curvatura, si piega verso l'interno (l'immagine si stringe appena e l'ombra si
  sposta) e vibra col motore. Chi ha uno scooter dello stesso piano davanti frena. Dopo ogni passaggio una pausa di
  1–3,6 s, poi una strada nuova.
- **Sotto e sopra il logo**: a ogni passaggio lo scooter sceglie a caso se passare sotto le lettere o sopra.
  Ordine di disegno: ombre, fumo e scooter di sotto, poi il logo, poi ombre, fumo e scooter di sopra. I primi due
  arrivano quasi insieme, uno sotto e uno sopra. Gli scooter partono solo quando il logo è già nella scena.
- **Scarico ad acquerello**: un'unica immagine di sbuffo, usata come particelle (due piani, uno sotto e uno sopra il
  logo). Ogni sbuffo nasce alla marmitta, si gonfia, deriva, ruota e svanisce in circa 1,5 s; è appena tinto del
  colore del suo scooter. La scia segue la strada.
- **Puntatore**: chi ha il puntatore davanti sterza di lato e poi torna in corsia. Premendo sul fondo parte l'onda
  (lo shader delle koi, con un velo grigio d'asfalto invece che azzurro): il logo si deforma come in un miraggio.
- **Prendere e lanciare**: premendo su uno scooter (si controlla la sua sagoma) lo si afferra: passa sopra a tutto,
  si solleva e borbotta. Lasciandolo parte con la velocità del gesto, sbanda girando su se stesso in una nuvola di
  fumo, poi si riprende e riparte verso il bordo che ha davanti (o, se esce dallo schermo, rientra più tardi).
- **Palette e font**: carta `#fbfaf7`, colori del logo: inchiostro `#060607`, blu `#2438d9`, rosso `#ff304f`.
- **Call to action**: no, per ora è solo l'intro.

## Immagini (Higgsfield, Nano Banana 3)

Generate con `nano_banana_3`, 2k, **PNG con sfondo trasparente nativo**, vista dall'alto, muso a destra, 21:9, con
il riferimento di stile del committente e la kohaku delle koi come riferimenti. Ritagliate e salvate in WebP 1600 px
in `media/vespa/`. Costo: 0,75 crediti l'una, 7 immagini.

| file | soggetto |
|---|---|
| `scooter-red.webp` | rosso ciliegia, pilota con sciarpa |
| `scooter-mint.webp` | verde menta |
| `scooter-yellow.webp` | giallo |
| `scooter-sky.webp` | azzurro, con passeggera |
| `scooter-cobalt.webp` | blu cobalto |
| `scooter-cream.webp` | avorio, con portapacchi |
| `puff.webp` | sbuffo di fumo ad acquerello (384 px) |

## Deroghe

- Nessun video MAGI-2 e nessuno scroll: il committente ha chiesto solo l'intro, una schermata.
- Su telefono girano quattro scooter invece di sei.

## Stato e note

- URL: https://twobuttons-vespa.netlify.app (Netlify `twobuttons-vespa`, siteId `3735de4e-47f3-4956-bceb-4c8c240de8b6`).
- Stato: wip, intro fatta. Verificata in Chromium (desktop 1440×900 e telefono 390×844): nessun errore in console;
  provati onda sul logo, presa, trascinamento, lancio e ripartenza.
- Movimento ridotto: il logo non si compone, gli scooter vanno piano e fanno meno fumo.
- Senza WebGL: tre scooter fermi in HTML attorno alla scritta.
- Debug: `?debug` espone `window.__vespa`.
