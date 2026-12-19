# ECO — Il suono che torna

Sito n. 4 della **Flat Depth Collection Vol. 03**. Regole della collezione e deroghe: `docs/COLLECTION-VOL3.md`.

## Prompt del progetto

Testuale, dal committente (19/12/2026), come riportato in `docs/COLLECTION-VOL3.md`:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato a questo sito (pin, solo per studio, non è nella repo): pagina avorio con tre lettere nere enormi,
un disco di colore pieno dietro, una persona ritagliata che copre in parte le lettere ed esce dal bordo basso.

## Dati del progetto

- **Brand**: ECO (di fantasia). Prodotto: cuffia sopra-orecchio "Eco Uno", colori Cobalto, Gesso, Lavagna, prezzo di fantasia 249 €.
- **Settore** (`sector` in `sites.json`): `audio`
- **Sito ufficiale**: nessuno (brand di fantasia). Nessun link esterno.
- **Materiali forniti**: nessuno. Logo e lettere disegnati in SVG, immagini generate.
- **Informazioni verificate**: nessuna da verificare. La `concept-note` dichiara che prodotti, nomi e prezzi non esistono.

## Concept

- **Idea portante**: eco = il suono che torna. La pagina è un foglio piatto fatto di piani sovrapposti; la C e la O sono
  dischi, e ogni scena nasce da un cerchio che si allarga.
- **Meccanica pseudo-3D**: sandwich di sette piani nell'hero (righe di testo, lettere E e C, ombra piena della figura,
  figura, arco basso della C, disco O, dettaglio cuffia). La testa passa **davanti** all'arco alto della C e il collo
  **dietro** all'arco basso: la C è divisa su due livelli. La O è davanti alla figura. Con il puntatore i piani scorrono a
  velocità diverse; con lo scroll la figura viene avanti (scala 1 → 1,5), l'ombra si stacca e si allarga sulle lettere,
  la E esce a sinistra e il disco O cresce fino a riempire lo schermo: è il fondo della scena dopo.
- **Palette**: carta `#eae3d2`, inchiostro `#111112`, cobalto `#1e4fcc` (un solo accento; il riferimento era arancio).
- **Font**: Archivo variabile (Google Fonts), larghezza 125 % e peso 900 per i titoli. Le tre lettere ECO non sono font:
  sono forme SVG (E a barre, C anello tagliato, O disco).
- **Call to action**: sì, interne. "Guardala da ogni lato" porta a `#giro`, "Riparti dall'inizio" a `#hero`.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, sfondo trasparente)

7 immagini su 8 consentite, due invii. Crediti: non ho letto il saldo; stima circa 18-20 (una a 2k, sei a 1k).

| file | prompt (sintesi) | note |
|---|---|---|
| `figura.webp` (+ `figura-ombra.webp` ricavata) | persona di fantasia di tre quarti, capelli ricci corti, cuffie cobalto, bomber a blocchi cobalto/avorio/nero, mezzo busto, 3:4, 2k | maniche prolungate ai lati con PIL (i bordi tagliati dell'immagine si vedevano); l'ombra è la sagoma alfa in nero |
| `cuffia-trequarti.webp` | cuffia sopra-orecchio minimale, tre quarti frontale, cobalto opaco, cuscinetti neri | vista principale, usata come riferimento per le altre |
| `cuffia-profilo.webp` | la stessa cuffia, profilo puro | riferimento: vista principale |
| `cuffia-retro.webp` | la stessa cuffia, tre quarti dal lato opposto | riferimento: vista principale |
| `cuffia-fronte.webp` | la stessa cuffia, fronte simmetrico | riferimento: vista principale |
| `cuffia-gesso.webp` | stessa vista, avorio | riferimento: vista principale |
| `cuffia-lavagna.webp` | stessa vista, nero antracite | riferimento: vista principale |

Tutti i prompt chiudono con "no text, no letters, no logo, no brand marks, no watermark". Pesi: 46-181 KB.
`media/thumb.jpg`: ritaglio 4:5 dello screenshot desktop dell'hero.

## Storyboard

| # | id | Scena | Scroll | Profondità | Transizione |
|---|---|---|---|---|---|
| 1 | `hero` | ECO enorme, figura dentro la C, disco O davanti | sticky 330vh in scrub: figura avanti, ombra che si allarga, E via a sinistra | 7 piani sul puntatore; la cuffia nel tondo tratteggiato è il piano più vicino | il disco O cresce e diventa il fondo cobalto |
| 2 | `onda` | il suono come cono di cinque dischi piatti che esce dal padiglione | sticky 300vh: i dischi nascono dal centro, il cono si sporge e rientra | ogni disco ha il suo scarto sul puntatore; titolo con eco tipografica | disco nero che si allarga |
| 3 | `voce` | manifesto bianco su nero | le parole si accendono una a una | tre dischi d'angolo su piani diversi | taglio netto di colore |
| 4 | `giro` | la cuffia da sola ruota per quattro viste | sticky 340vh: le viste si scambiano come fotogrammi, tra una e l'altra l'oggetto si stringe | gradi giganti dietro, oggetto davanti; trascinamento, frecce, tastiera | scroll |
| 5 | `colori` | tre fogli pieni (carta, cobalto, nero) | nessun pin | la cuffia sborda dal riquadro, disco dietro | il nuovo colore entra a cerchio dal campione toccato |
| 6 | `strati` | padiglione aperto in cinque dischi e un arco | sticky 330vh: i dischi si separano lungo l'asse | prospettiva CSS, il gruppo si inclina con il puntatore | taglio netto |
| 7 | `fine` | la parola torna, la cuffia Gesso le passa davanti con la sua ombra | la cuffia entra ruotando in scrub | lettere dietro, ombra, cuffia davanti; "Ancora." con eco | fine |

Effetti dal catalogo `docs/gsap/`: 002 mouse_move_parallax (piani sul puntatore, con deriva autonoma su touch),
006 paragraph_highlight (`voce`), 048 360_media_rotation (`giro`, qui con quattro viste e trascinamento).

## Checklist (adattata alle deroghe Vol. 03)

- [x] Nessun video, nessuna scena WebGL (`data-no-webgl`)
- [x] Almeno tre piani a velocità diverse in ogni scena con oggetti; un elemento che rompe la cornice
- [x] Sezioni ferme in scrub: `hero`, `onda`, `giro`, `strati` (con `position: sticky`, progresso da ScrollTrigger)
- [x] Reveal tipografici, eco tipografica, parole che si accendono
- [x] Microinterazioni: cursore, pulsanti magnetici, campioni colore, tondo tratteggiato
- [x] Variante touch: deriva autonoma dei piani, trascinamento e frecce in `giro`, tocco in `colori`
- [x] Solo `transform`, `opacity` e `clip-path: circle()`; nessun `backdrop-filter`
- [x] `prefers-reduced-motion`: niente entrata, niente smooth scroll, manifesto già acceso
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile guardati, tre giri

## Stato e note

- Stato: wip, non pubblicato.
- Autovalutazione: l'hero funziona e ha un'idea sua (la testa infilata nella C); `onda`, `giro` e `strati` reggono.
  Punti deboli: `voce` è la scena più semplice; in `colori` la cuffia Lavagna su fondo nero si stacca poco;
  su mobile tra titolo e lettere dell'hero resta un vuoto ampio; le quattro viste di `giro` sono fotogrammi, non una
  rotazione continua. Fluidità non misurata con `scripts/perf.mjs` né su un dispositivo reale.
