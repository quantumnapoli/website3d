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

- Stato: seconda passata ("wow") fatta in locale, in attesa di revisione del coordinatore; la versione online è ancora la prima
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

## Passata wow (seconda passata, 19/12/2026)

Richiesta del committente: "molto carini, ma devono essere migliorati drasticamente per avere l'effetto wow […] sono progetti
molto statici". UI, palette, font e testi sono rimasti; è cambiato ciò che succede.

**3D**: PILA non ha un prodotto fisico, quindi niente modello WebGL (`<body data-no-webgl>` resta). Il 3D è CSS spinto: ogni
foglio è un solido (`.sheet` in `preserve-3d` con faccia `.ms`, retro `.sheet__back` e tre bordi `.sheet__edge` di spessore
`--th`), costruito da `main.js`. Nessun file 3D, 0 KB di asset in più.

**Apertura** (il loader è la prima scena, niente barra): contatore gigante `00 → 10` ai lati della pila; cade un foglio per
ogni decimo davvero caricato (font Archivo, DM Mono, Instrument Serif, Unbounded, `fonts.ready`, `load`), con rimbalzo e la
pila che si schiaccia a ogni atterraggio. Al 100%: la pila si comprime e risucchia le cifre, scatta in prospettiva e diventa
la pila della hero, le lettere P-I-L-A escono da dietro di lei, poi scendono intestazione, titolo riga per riga e comandi.
Circa 2,2 s di caduta + 2 s di ingresso; tetto 6 s (poi i fogli cadono comunque), `is-ready` entro 8 s. Clic, tasto, rotella
o tocco accelerano tutto di cinque volte; uno scroll vero porta subito alla hero. Con `prefers-reduced-motion` nessuna apertura.

**Scena per scena**

| Scena | Evento guidato dallo scroll | Risposta a puntatore / tocco | Passaggio alla scena dopo |
|---|---|---|---|
| `pila` | il foglio si alza dalla pila e, da fermo, cresce fino a riempire lo schermo; lì il mini-sito si anima (titolo che si scrive, forme che si muovono, freccia finta che clicca). Lo scroll si assesta da solo sul progetto verso cui si andava | trascinamento verticale con lancio (mouse); trascinamento di lato = il foglio gira in 3D con inerzia e si ferma di faccia o di retro (su touch: striscio di lato); clic sul foglio in primo piano = si volta; clic su uno della pila = viene avanti | un undicesimo foglio bianco sale sul tavolo grigio e cresce oltre lo schermo: è la pagina di Studio |
| `studio` | i cinque blocchi salgono dal basso aperti a ventaglio come carte in mano, si posano in colonna, si staccano dal foglio | il blocco sotto il puntatore si inclina in 3D e si alza di più; premuto si schiaccia e torna con una molla | uscendo, i blocchi volano via ribaltandosi mentre le schede di Formati vengono distribuite da destra |
| `formati` | fila pinned; la scheda al centro si alza | la scheda sotto il puntatore si inclina; la fila si trascina e si lancia di lato (anche col dito) | l'ultima scheda cresce fino a coprire lo schermo: il suo grigio è il fondo di Metodo |
| `metodo` | moneta a quattro giri | la moneta si afferra e si fa girare, torna con una molla | quinto mezzo giro: la faccia è bianca, cresce e diventa la pagina di Parole |
| `parole` | la frase arriva ingrandita e si assesta; le pillole piovono dall'alto | pillole con molla che seguono puntatore o dito; clic o tocco = schizzano via e tornano | — |
| `ora` | pinned: il disco entra crescendo, lo scroll ricarica le lancette fino all'ora vera | la corona di tacche si afferra e si fa girare con inerzia | il disco nero cresce fino a coprire tutto: è il fondo nero della chiusura |
| `chiusura` | sul nero le fasce cadono dall'alto una alla volta (lilla, arancio, menta, bianca) con rimbalzo e scossa di quelle già posate; le lettere P-I-L-A arrivano come timbri, ognuna con il suo colpo; tornando indietro tutto risale | la parola segue il puntatore, i testi delle fasce scattano di lato al passaggio | — |

In più: cursore con etichetta di stato (Trascina / Gira / Premi / Clic), pulsanti che si schiacciano al clic, titoli che si
inclinano con la velocità di scroll. "Contatti" e "Parliamone" portano alla chiusura già costruita; i link "torna in cima" vanno
a zero (prima finivano a fine pila). Corretto anche uno sbordo orizzontale su mobile (`overflow-x: clip`).

**Crediti Higgsfield spesi in questa passata**: 0 (nessuna immagine, nessun modello).

**Limiti noti della passata**
- fluidità non misurabile nel container (GPU software); mai provato su telefono vero. Ogni foglio ora ha cinque piani 3D: su
  telefoni deboli la pila potrebbe pesare;
- lo scorrimento col dito non è simulabile qui (i gesti touch sintetici non scorrono nemmeno una pagina vuota): su mobile sono
  verificati scroll programmato, striscio laterale del foglio e pulsanti, non il gesto reale né l'assestamento dopo l'inerzia;
- su mobile il foglio "a tutto schermo" riempie la larghezza (96vw), non l'altezza: le schermate sono orizzontali;
- mentre un foglio sfuma (opacità sotto 1) il browser lo appiattisce e lo spessore sparisce per quel tratto;
- le animazioni dei mini-siti usano le proprietà CSS `translate` / `rotate` / `scale` (browser dal 2022);
- l'assestamento sul progetto parte 170 ms dopo l'ultimo scroll: chi scorre molto piano può sentirlo come una spinta.
