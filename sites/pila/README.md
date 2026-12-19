# PILA — dieci siti, un foglio alla volta

Sito n. 2 della **Flat Depth Collection Vol. 03**. Valgono `docs/COLLECTION-VOL3.md` (prompt e deroghe della collezione),
`docs/PROMPT-BASE.md` e `docs/BRIEF.md` dove non derogati.

## Prompt del progetto

Testuale, da `docs/COLLECTION-VOL3.md` (committente, 19/12/2026):

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato a questo sito: pin "mazzo di schermate" (sito bianco e asciutto di uno studio di web design, pila di
schermate in prospettiva che si sfogliano, blocchi pastello, quadrato nero che ruota, pillole che seguono il cursore, disco
nero, chiusura a fasce di colore). Il riferimento è servito solo per studio: nome, testi, logo, schermate e composizioni sono originali.

## Dati del progetto

- **Brand**: PILA (di fantasia)
- **Settore** (`sector` in `sites.json`): `design`
- **Sito ufficiale**: nessuno (brand di fantasia, nessun link esterno)
- **Pubblico / obiettivo**: dimostrare la meccanica "pila di schermate" in prospettiva CSS, senza WebGL né video
- **Materiali forniti**: nessuno. Nessuna immagine generata: le dieci schermate sono mini-siti disegnati in HTML/CSS
- **Informazioni verificate**: nessuna, tutto è dichiaratamente inventato (studio, clienti, prezzi, indirizzo, email `ciao@pila.example`)

## Concept

- **Idea portante**: lo studio si presenta come la sua pila di lavori. Dieci schermate stanno in piedi inclinate, una dietro
  l'altra come schede di un classificatore; scorrendo, una alla volta si raddrizza verso chi guarda, poi cade in avanti fuori
  dallo schermo e lascia il posto alla successiva. Il motivo della pila torna in ogni scena (strati, moneta a fette, fasce).
- **Oggetto protagonista**: la pila di schermate (`.deck`), `perspective` + `rotateX` + `translateZ`, nessun canvas.
- **Processo raccontato dallo scroll**: lavori → chi siamo e cosa facciamo → formati e prezzi → metodo in quattro passi →
  promessa → orari → contatti.
- **Palette**: bianco `#ffffff`, nero `#0b0b0b`, grigio carta `#f1f1ee`, cinque pastelli pieni (lilla `#c9b8ff`, menta `#a8f0c6`,
  rosa `#ff9fd6`, azzurro `#8fd3ff`, arancio `#ff8a3d`).
- **Font** (Google Fonts): Archivo variabile, usato stretto (`font-stretch` 62–86%) per il sito; DM Mono per etichette.
  Dentro le schermate anche Instrument Serif, Unbounded e Archivo largo (125%), per dare a ogni cliente una voce diversa.
- **Call to action**: sì, ma interna. "Parliamone" in intestazione porta alla chiusura; il pulsante finale riporta in cima alla pila.
  Nessun form, nessun link esterno.

### Le dieci schermate (clienti di fantasia)

Forno Brusco (panificio), Ottica Lince (occhiali), Cantiere Nove (architettura), Radio Tegola (web radio), Vivaio Falda (piante),
Banca Minuta (conto digitale), Lana Storta (maglieria), Museo del Vento (museo), Officina Raggio (ciclofficina), Scuola Brina (sci).
Ogni schermata è un `<article class="sheet">` con contenuto in unità `cqw`, quindi scala con il foglio.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate

Nessuna: 0 immagini, 0 crediti. `media/thumb.jpg` è un ritaglio 4:5 di uno screenshot desktop della hero.

## Storyboard

| # | Scena (`id`) | Scroll | Profondità simulata | Tipografia | Puntatore / touch |
|---|---|---|---|---|---|
| 1 | `pila` | pinned in scrub, 10 fermate "a gradini" | pila in prospettiva: dietro la parola gigante PILA, in mezzo i fogli inclinati a 58°, davanti il foglio attivo che si raddrizza (z +90), proietta un'ombra piena sulla pila e sulla pagina, poi cade in avanti allargandosi oltre la colonna | parola a tutta pagina, nome progetto e conteggio ai lati | il puntatore inclina tutta la pila e sposta l'ombra; clic su un foglio o sulle frecce per saltare; trascinamento col mouse; su touch scorrimento col dito e deriva autonoma |
| 2 | `studio` | scrub per blocco | cinque blocchi pastello si staccano dal foglio: ombra nera piena ferma, blocco che si alza, linguetta bianca che si alza di più | paragrafo grande con reveal per parole | la direzione del distacco segue il puntatore (la "luce" si sposta) |
| 3 | `formati` | pinned, fila orizzontale | la scheda al centro si alza con ombra piena, la miniatura esce dal bordo superiore ruotando | titoli stretti grandi | su touch stesso scroll verticale |
| 4 | `metodo` | pinned, 4 passi | quadrato nero che gira sull'asse verticale come una moneta: spessore fatto di cinque fette pastello, angoli colorati su piani diversi (z ±54), ombra a terra che si stringe; passa davanti al titolo gigante | titolo a 14,5vw che cambia a ogni giro | il puntatore inclina la moneta; su touch deriva autonoma |
| 5 | `parole` | libero | sei pillole a scala che seguono il puntatore con ritardo crescente, le prime con ombra piena, davanti al testo | frase centrale grande | su touch seguono il dito, a riposo girano da sole |
| 6 | `ora` | la corona di tacche ruota con lo scroll | disco a cinque piani in parallasse (ombra, disco, anello, lancette, perno) | ora vera di Roma in cifre grandi | parallasse sul puntatore / deriva |
| 7 | `chiusura` | pinned | quattro fasce piene arrivano dal basso inclinate come fogli e si posano una sull'altra con ombra sul foglio sotto; le lettere PILA salgono e sbordano sulla fascia lilla | nome gigante | lettere in parallasse, pulsante magnetico |

## Checklist (adattata alle deroghe Vol. 03)

- [x] Nessun video, nessun WebGL (`<body data-no-webgl>`), profondità con piani CSS
- [x] Flat: colori pieni, nessun gradiente decorativo, ombre solo piene e solo dove c'è distacco
- [x] In ogni scena un elemento rompe la cornice e almeno tre piani a velocità diverse
- [x] Sezione pinned in scrub (pila, formati, metodo, chiusura)
- [x] Reveal tipografici (`data-split`, `data-reveal`)
- [x] Microinterazioni con variante touch (inclinazione, pillole, pulsanti magnetici, cursore)
- [x] `prefers-reduced-motion`: niente pin, la pila diventa una griglia di schermate, formati a capo, metodo in elenco, fasce statiche
- [x] Solo `transform` e `opacity` animati; nessun `backdrop-filter`, nessun `filter`; scene fuori vista non calcolate
- [x] Accessibilità: `lang="it"`, etichette sulle schermate, focus visibile, target ≥ 44 px, link "Salta la pila"
- [x] `noindex`, nessun link esterno, nessun form, `concept-note` in fondo
- [x] `scripts/test-sites.mjs --only=pila`: PASS (desktop e mobile, zero errori e zero 404)
- [x] Screenshot desktop e mobile guardati (tre giri), interazioni provate con Playwright

## Stato e note

- Stato: wip (in attesa di revisione del coordinatore), non pubblicato
- URL: nessuno
- Autovalutazione: la hero è la parte più riuscita, legge subito come pila fisica e il ribaltamento in avanti dà davvero
  l'idea del foglio che esce. Moneta e chiusura reggono. Più deboli: la scena `ora` (corretta ma meno sorprendente delle
  altre) e `parole` su touch, dove senza dito le pillole si muovono solo per deriva.
- Limiti noti:
  - la fluidità non è stata misurata con `scripts/perf.mjs` (lo script non ha prodotto output per un sito fuori da `sites.json`) né su hardware reale;
  - i mini-siti usano le unità `cqw` (container query): servono browser dal 2023 in poi;
  - nel passaggio tra due fogli l'ombra del foglio attivo sfuma a zero e ricompare, non segue il foglio che cade;
  - il fermo "a gradini" non è uno snap: se ci si ferma a metà tratto il foglio resta a metà ribaltamento;
  - l'ora mostrata è quella vera del fuso di Roma; orari e stato "aperto/chiuso" sono di fantasia.
