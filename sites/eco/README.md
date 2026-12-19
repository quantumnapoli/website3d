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

- [x] Nessun video; dalla passata wow un canvas WebGL (`#gl`) con la cuffia 3D, immagini come ripiego
- [x] Almeno tre piani a velocità diverse in ogni scena con oggetti; un elemento che rompe la cornice
- [x] Sezioni ferme in scrub: `hero`, `onda`, `giro`, `strati` (con `position: sticky`, progresso da ScrollTrigger)
- [x] Reveal tipografici, eco tipografica, parole che si accendono
- [x] Microinterazioni: cursore, pulsanti magnetici, campioni colore, tondo tratteggiato
- [x] Variante touch: deriva autonoma dei piani, trascinamento e frecce in `giro`, tocco in `colori`
- [x] Solo `transform`, `opacity` e `clip-path: circle()`; nessun `backdrop-filter`
- [x] `prefers-reduced-motion`: niente entrata, niente smooth scroll, manifesto già acceso
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile guardati, tre giri

## Passata wow (19/12/2026)

Il committente ha giudicato la collezione "carina ma senza effetto wow": loader generici, scene statiche, oggetti che non
girano davvero. Questa passata lascia palette, font, testi e struttura e cambia ciò che succede.

**Apertura.** Niente barra. In pagina c'è solo il disco cobalto (è già la O dell'hero) al centro, con il contatore dentro e
quattro anelli attorno. Il contatore è vero (font, due immagini dell'hero, modulo 3D e modello) con durata minima 1,6 s e
massima 6 s; a ogni 20 % gli anelli pulsano in fuori e tornano (l'eco). Al 100 %: gli anelli rientrano nel disco che si
stringe, il disco scatta al suo posto e diventa la O mentre un'onda attraversa il foglio, la E e la C arrivano come timbri
e il foglio trema, la figura sale da sotto, poi titolo, testi, tondo con la cuffia 3D e nav. Circa 3 s dopo il 100 %.
Si salta con clic, tasto, rotella o scroll. Con `prefers-reduced-motion`: contatore breve e ingresso diretto.

**Cuffia 3D.** Procedurale, in `eco3d.js` (Three.js r170 dal motore condiviso, nessun GLB, nessun file in più): archetto a
mezzo anello con imbottitura, collari, quattro astine, due padiglioni fatti di cinque strati (piatto con scanalatura e
punto, scocca tornita, driver con anelli, griglia a puntini, cuscinetto). Materiali `MeshToonMaterial` a tre toni netti,
niente riflessi, niente postprocessing. Un solo canvas fisso e trasparente (`#gl`, z-index 3): le scene sticky stanno sotto,
i blocchi `.front` (titoli, liste, comandi) sopra, quindi la cuffia passa davanti ai fondi e dietro ai titoli. Ogni scena
fornisce una posa in pixel; al cambio di scena la cuffia vola dalla posa vecchia alla nuova (0,85 s) ed è sempre lo stesso
oggetto dall'hero al finale. Disegna solo quando la posa cambia; DPR massimo 2 (1,5 su mobile).
Senza WebGL (o con `?nowebgl`) restano le immagini di prima (classe `.fb`) e la pagina è completa.

**Scene.**
- `hero`: onde sonore ad anelli dal padiglione della figura (ogni ~3 s e a ogni clic/tocco) che spostano E, C, O, tondo e le
  lettere del titolo; le lettere del titolo si scostano dal puntatore; la O batte a ogni onda. La cuffia 3D sta nel tondo
  tratteggiato e con lo scroll lo lascia, diventa Gesso e va al centro del cono della scena dopo. Mobile: layout rifatto
  (niente vuoto tra titolo e lettere), il banco nero scende via mentre la figura cresce fino al bordo.
- `onda`: cuffia 3D al centro dei dischi, sobbalza a ogni disco che nasce; il tocco lancia un'onda.
- `voce`: ora è una scena ferma; la cuffia gira dentro i tre dischi d'angolo, il disco di carta si allarga e diventa il
  fondo di `giro`.
- `giro`: rotazione continua a 360° con scroll, trascinamento a inerzia, frecce e tastiera; due punti caldi in cui la
  camera si avvicina (piatto-tasto di profilo, cuscinetti); i gradi giganti stanno dietro, il titolo davanti.
- `colori`: scena ferma; lo scroll (o il campione) cambia colore: la cuffia fa un giro e a metà il materiale prende la
  tinta nuova, il fondo entra a cerchio dal campione. Finisce sul nero, che è il fondo di `strati`.
- `strati`: esploso vero del padiglione destro lungo il suo asse (l'archetto si alza, i cinque strati si separano uno alla
  volta), ruota col puntatore, si ricompone; un disco cobalto si allarga e diventa il fondo di `fine`.
- `fine`: la cuffia arriva Gesso, gira davanti alle lettere e dietro ad "Ancora.".
- Ovunque: titoli che si inclinano con la velocità di scroll, cursore con stato "trascina", cerchio al clic/tocco.

**Crediti Higgsfield spesi in questa passata: 0** (nessuna immagine nuova, nessun 3D generato).

## Stato e note

- Stato: passata wow fatta in locale, non ripubblicata.
- Limiti della passata wow: fluidità non misurata su dispositivi reali (qui WebGL gira su GPU software); il cambio di
  scena fa volare la cuffia anche sopra il testo della scena che esce; `hero__side` non reagisce alle onde.
- Autovalutazione: l'hero funziona e ha un'idea sua (la testa infilata nella C); `onda`, `giro` e `strati` reggono.
  Punti deboli: `voce` è la scena più semplice; in `colori` la cuffia Lavagna su fondo nero si stacca poco;
  su mobile tra titolo e lettere dell'hero resta un vuoto ampio; le quattro viste di `giro` sono fotogrammi, non una
  rotazione continua. Fluidità non misurata con `scripts/perf.mjs` né su un dispositivo reale.
