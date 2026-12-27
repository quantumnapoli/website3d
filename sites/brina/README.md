# BRINA — tè frizzante da tenere sdraiato

Undicesimo sito della **Flat Depth Collection Vol. 03**. Regole e deroghe: `docs/COLLECTION-VOL3.md`.

## Prompt del progetto

Prompt del committente per la collezione (testuale, da `docs/COLLECTION-VOL3.md`):

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Sui due riferimenti aggiunti dopo (questo sito nasce dal primo):

> questi 2 riusicamo a rifarle?
>
> Costruisci i due siti

Riferimento (solo per studio, non entra nella repo): pagina scura con un solo accento caldo, bottiglia sdraiata fissa al centro,
titoli enormi pieni e a contorno che le passano dietro e davanti, sassi a profondità diverse, riquadri fotografici arrotondati,
etichette a pillola, texture di crepe.

## Dati del progetto

- **Brand**: BRINA, brand di fantasia (dichiarato in `concept-note`).
- **Settore** (`sector`): `beverage`. Tè nero frizzante con arancia amara e ginepro, analcolico, bottiglia di vetro da 33 cl.
- **Sito ufficiale**: nessuno. Nessun link esterno.
- **Materiali forniti**: nessuno. Logo tipografico, testi e immagini originali.
- **Informazioni verificate**: nessuna, è tutto di fantasia (nomi, formato, prezzo).

## Concept

- **Idea portante**: la bottiglia si tiene sdraiata in frigo, quindi sta sdraiata al centro dello schermo per tutta la pagina.
  Il contenuto le scorre intorno su due livelli: le parole a contorno dietro, quelle piene davanti.
- **Prodotto eroe**: la bottiglia, generata in quattro viste (ruotata di 90° alla volta sull'asse lungo). L'etichetta non ha
  scritte: un sole arancione e tre righe, così la rotazione si legge.
- **Meccanica pseudo-3D**:
  - bottiglia `position: fixed` su un piano intermedio (z 5) dentro `<main>`; gli elementi `.front` e `.l--front` (z 6) le passano
    davanti, il resto dietro. Regola: nessuna transform sugli antenati di un elemento `.front`.
  - rotazione guidata dallo scroll (150° per altezza di viewport): le quattro viste si scambiano con una dissolvenza breve e una
    compressione verticale del 10% attorno allo scambio;
  - ombra piena (sagoma nera al 50%) sul layout: va al contrario del puntatore e si allontana quando la bottiglia si alza;
  - puntatore: la bottiglia si inclina (rotazione, rotateX/rotateY); su touch movimento autonomo a riposo, tocco = un giro,
    trascinamento orizzontale = gira col dito;
  - ghiaccio su tre piani fissi (dietro al testo, tra testo e bottiglia, davanti a tutto) con velocità 0,3 / 0,8 / 1,5 volte lo
    scroll; nessuna sfocatura, solo scala e velocità;
  - nelle sezioni fissate le parole davanti stanno in un livello fisso a parte (`.over`), perché una sezione con pin diventa un
    contesto di impilamento.
- **Trasformazione**: nella scena `alzata` la bottiglia si rialza in verticale, viene avanti fino a sbordare sopra e sotto, e
  la carta dell'etichetta si allarga in un cerchio che riempie lo schermo e diventa il fondo della scena dopo.
- **Palette e font**: `#14110f` fondo, `#efe6d6` carta, `#f39a1e` zafferano (unico accento). Big Shoulders Display 900 per i titoli,
  Instrument Serif per i testi.
- **Call to action**: nessun acquisto. "Falla girare" porta alla sezione dell'etichetta, "Rigirala" fa fare un giro, "Torna in cima".
- **Effetti GSAP**: ScrollTrigger pin + scrub scritti a mano con `progress()` del motore; reveal a maschera per riga.

## Storyboard

| # | Scena (`id`) | Scroll | Profondità | Tipografia |
|---|---|---|---|---|
| 1 | `hero` | ingresso in 1,5 s: lettere dal basso, bottiglia da destra girando | BRIN dietro, la A davanti al collo; timbro e ghiaccio davanti | nome pieno a tutta larghezza |
| 2 | `bolle` | flusso normale, parallasse | "Sì, pizzica sul serio." a contorno dietro, "Bolle fitte" pieno davanti e più veloce; foto arrotondata inclinabile | due livelli |
| 3 | `terra` | flusso normale, parallasse | crepe di brina in SVG, titolo a contorno a destra, "Freddo vero" davanti, tre note con pillola | due livelli |
| 4 | `giro` | fissata, 300% | giro completo in più; riga a contorno dietro verso sinistra, riga piena davanti verso destra; quattro note che si accendono con la vista | due righe incrociate |
| 5 | `alzata` | fissata, 340% | la bottiglia si alza, quattro dati ai lati, "In piedi si beve." davanti; poi viene avanti e la carta riempie lo schermo; il ghiaccio schizza fuori | contorno che si apre |
| 6 | `servila` | flusso normale, su carta | bottiglia in piedi a destra che sborda sopra e sotto con ombra lunga; righe che si staccano dal foglio al passaggio | titolo scuro, numeri a contorno |
| 7 | `finale` | la bottiglia torna sdraiata entrando | "BRRR" pieno dietro, ultima R davanti, il ghiaccio si stringe intorno | chiusura con prezzo di fantasia e due pulsanti |

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, `quality: high`)

7 immagini su un tetto di 8. Crediti: non letti dal saldo; stima dal brief circa 2,5 a immagine, quindi circa 18.

| file | prompt (sintesi) | parametri |
|---|---|---|
| `media/b0.webp` | bottiglia di tè frizzante sdraiata, profilo laterale, tappo a destra, vetro chiaro, tè ambrato, etichetta carta con cerchio zafferano e tre righe nere, nessun testo | 16:9, 2k, trasparente |
| `media/b1.webp` | la stessa bottiglia ruotata di 90° sull'asse lungo (etichetta sul bordo alto), riferimento `b0` | 16:9, 2k, trasparente |
| `media/b2.webp` | la stessa ruotata di 180° (retro, etichetta vista attraverso il tè), riferimento `b0` | 16:9, 2k, trasparente |
| `media/b3.webp` | la stessa ruotata di 270° (etichetta sul bordo basso), riferimento `b0` | 16:9, 2k, trasparente |
| `media/g1..g4.webp` | quattro cubetti di ghiaccio diversi in griglia 2×2, poi ritagliati uno per uno | 1:1, 1k, trasparente |
| `media/bicchiere.webp` | bicchiere basso con tè frizzante, ghiaccio grosso, scorza d'arancia amara, su pietra scura | 3:4, 1k |
| `media/foglie.webp` | foglie di tè nero, mezza arancia amara, ginepro su ardesia con brina, dall'alto | 3:4, 1k |

Non generati: `media/ombra.webp` (sagoma ricavata dall'alfa di `b0`), `media/crepe.svg` (rami frattali da script, seme fisso),
`media/thumb.jpg` (ritaglio di uno screenshot desktop della scena `alzata`, rifatto con il modello 3D).

## Checklist (adattata alle deroghe Vol. 03)

- [x] Nessun video. Bottiglia 3D vera in Three.js (vedi "Passata wow"); senza WebGL restano le quattro viste (`data-no-webgl` messo a runtime)
- [x] Almeno tre piani a velocità diverse (ghiaccio dietro / in mezzo / davanti, titoli su due livelli)
- [x] Un elemento rompe la cornice in ogni scena (bottiglia tra le parole, ghiaccio davanti, bottiglia che sborda in `servila`)
- [x] Due sezioni fissate in scrub (`giro`, `alzata`)
- [x] Trasformazione (la bottiglia si rialza, la carta riempie lo schermo)
- [x] Reveal tipografici, microinterazioni (cursore, pillole, righe, foto inclinabili), variante touch
- [x] `prefers-reduced-motion`: niente pin, bottiglia ferma, pagina completa
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile guardati (`scripts/shots.mjs`, due giri)
- [x] `noindex`, nessun link esterno, `concept-note`

## Passata wow (richiesta dal committente dopo i primi dieci siti)

> "Molto carini, ma devono essere migliorati drasticamente per avere l'effetto wow. […] sono progetti molto statici."

**Apertura.** Niente barra: lo schermo è l'etichetta vista da vicinissimo (carta, sole, tre righe) con le stesse misure che ha
sul modello 3D a quella distanza. Il contatore è vero (font, quattro cubetti, crepe, modulo 3D e modello) e fa salire il sole
come un livello di tè. Al 100% la camera spinge ancora un filo, il disegno lascia il posto alla stessa etichetta sul modello
(stacco in asse, nessun nero), poi arretra di scatto: la bottiglia fa due giri, atterra con un rimbalzo, le lettere salgono
dietro, ghiaccio, ombra, timbro e testi si assestano. Durata minima 1,6 s, massimo 6 s, saltabile con clic o tasto
(Esc, Invio, Spazio), `is-ready` a fine ingresso e comunque entro 8 s. Con movimento ridotto: dissolvenza breve.

**3D.** Strada procedurale, solo codice: `js/bottiglia.js` (circa 9 KB, nessun GLB, nessun credito).
- Corpo, bocca e fascia del collo torniti con `LatheGeometry`; etichetta e retro su `CylinderGeometry` aperta con texture
  disegnate su canvas (sole, tre righe, nessuna scritta); tappo a corona con 21 denti e lo stesso sole sopra.
- Materiali `MeshToonMaterial` opachi con rampa a tre toni, nessun riflesso, nessun vetro, nessun postprocessing.
- Ombra piena: seconda copia del modello schiacciata sul piano, nera al 50%, disegnata una sola volta per pixel con lo stencil.
- Canvas trasparente nel piano z 5 di `<main>`: i titoli a contorno gli passano dietro, quelli pieni davanti.
- Cosa fa: rotazione continua sull'asse lungo con lo scroll; trascinamento con inerzia (verticale col mouse, orizzontale col
  dito o quando è in piedi); imbardata lenta con lo scroll e col puntatore; in `giro` la camera si avvicina all'etichetta,
  scivola sul tappo mentre la bottiglia lo porta verso chi guarda, poi mostra il retro; in `alzata` si rialza davvero, il tappo
  salta via girando e dalla bocca escono bollicine piatte; nel finale torna sdraiata e il tappo rientra.
- Prestazioni: `devicePixelRatio` massimo 2 (1,5 su mobile), si ridisegna solo quando la posa cambia.
- Ripiego: senza WebGL o con `?nowebgl` restano le quattro viste fotografiche con lo scambio a fotogrammi e l'ombra a sagoma;
  l'apertura in quel caso stringe il foglio fino a farlo diventare l'etichetta della foto.

**Scene.** `hero`: le lettere partono una dopo l'altra uscendo. `bolle`: sciame di cerchi pieni che sale più veloce dello scroll
(alcuni davanti alla bottiglia) e scappa dal puntatore; foto che si raddrizza entrando. `terra`: le crepe di brina si aprono
con lo scroll. `giro`: regia della camera su tre punti caldi. `alzata`: si stappa. Dappertutto: titoli che si piegano con la
velocità dello scroll, pulsanti magnetici con peso al clic, cursore che cambia sulla bottiglia.

**Crediti Higgsfield in questa passata:** zero (nessuna immagine nuova, nessun 3D generato).

**Limiti.** Il look toon è volutamente piatto: non c'è trasparenza del vetro, il tè è una tinta piena. Su schermi verticali
l'apertura mostra il sole così da vicino che riempie quasi tutto lo schermo. La fluidità reale non è misurata (qui WebGL gira
su GPU software). Con le sezioni a regia (`giro`, in piedi, finale) i giri dati a mano tornano al giro intero dopo il rilascio.

## Passata 3D reale (richiesta del committente: «il latte e la bottiglia fanno cagare, li devi fare 3d reali»)

La bottiglia toon della passata precedente è sostituita da un modello fisico in un solo canvas WebGL
(`js/bottiglia.js` 37 KB + `js/etichetta.js` 7 KB, procedurale, nessun GLB, zero crediti Higgsfield).
Le parti della passata wow che descrivono materiali toon, bollicine piatte e limiti del look piatto non valgono più.

**Come è reso reale.**
- Geometria: vetro tornito (`LatheGeometry`, profilo esterno e interno, spessore vero sul fondo e sul collo), anello della
  bocca, tappo a corona con 21 denti e bordo arrotolato, etichetta come fascia di carta con spessore e bordi, retro e collarino.
- Materiali: `MeshPhysicalMaterial` con `transmission`, `thickness` e `ior` 1,5; il tè è il vetro stesso sotto un piano di
  taglio al livello del liquido, con `attenuationColor` ambra e `attenuationDistance` scalata sulla dimensione a schermo; sopra
  il livello resta vetro sottile trasparente con riflesso di Fresnel. Livello calcolato sul volume interno (campionamento e
  tabella per inclinazione) con oscillazione a molla quando la bottiglia gira, si alza o viene toccata. Tappo metallico
  (metalness 1, rugosità media, clearcoat) con il sole stampato. Carta con mappa di rugosità (inchiostro più lucido della carta).
- Condensa: normal map e rugosità procedurali (gocce e velo) che crescono con la scena `terra`; nel finale brina a chiazze che
  si pulisce col puntatore (col dito trascinando sulla bottiglia) e si riforma piano.
- Luce: `RoomEnvironment` + PMREM, `ACESFilmic`, ambiente che ruota col puntatore; ombra di contatto morbida (sagoma sfocata)
  più un bagliore ambra dove la luce attraversa il tè.
- Bollicine 3D che salgono nel tè in verticale reale; allo stappo schiuma e gocce escono dalla bocca e il livello scende.
- Ghiaccio: cubetti 3D smussati e deformati (guscio trasparente + nucleo opaco) nello stesso canvas, si scostano dal puntatore;
  la foto del cubetto resta solo nel ripiego senza WebGL.
- Perché non image→3D di Higgsfield: darebbe una mesh unica opaca con la texture cotta; tappo, liquido e vetro trasparente
  devono essere separati e animabili, quindi procedurale. Crediti usati: 0.

**Apertura: loading e UI sono la stessa cosa.**

| Elemento del loader | Diventa |
|---|---|
| Fondo scuro del loader | Fondo della hero (è lo stesso, nessuna dissolvenza) |
| Etichetta disegnata a tutto schermo | La stessa etichetta sul modello 3D, stessa inquadratura (scambio senza stacco), poi il vetro si costruisce intorno e la camera arretra fino alla bottiglia della hero |
| Sole che sale con il caricamento | Il sole stampato sull'etichetta |
| Contatore 000→100 | Le cifre rotolano nel timbro «0,0% alcol» della hero, che si rimpicciolisce al suo posto |
| Linea di caricamento | La riga arancio della nav; le voci della nav salgono da quella riga; allo scroll la nav prende il fondo pieno |
| Pulsante «Salta» | Rotola e diventa la CTA «Falla girare» (si riempie d'arancio) |
| Fine del caricamento | Due giri della bottiglia, atterraggio con oscillazione del tè, lettere della hero che salgono dietro, ghiaccio che entra, suggerimento che appare all'atterraggio |

Con movimento ridotto il collegamento è lo stesso ma corto (niente giri). Senza WebGL l'etichetta disegnata si stringe
sull'etichetta della foto.

**Altre correzioni.** Nav con fondo pieno da metà schermo di scroll in poi (crema sulle scene di carta), riga arancio sotto.
Scene `servila` e finale schiarite. Il sole dell'apertura su mobile non riempie più lo schermo (non sembra più una livella):
l'etichetta è inquadrata intera.

**Prestazioni.** Un solo canvas; si ridisegna solo se la posa cambia (le bollicine a 30 fps). DPR base 2 desktop / 1,35 mobile
con regolazione adattiva tra 0,5× e 1× sul tempo di fotogramma (`?hq` la spegne). FPS misurati qui, con GPU software
(SwiftShader, quindi molto sotto un dispositivo reale): desktop 1440×900 4,0 fps (DPR scesa a 0,75×), desktop `?hq` 3,5 fps,
mobile 390×844 32 fps (DPR 0,5). Sui dispositivi reali non è misurato.

**Limiti.** La trasmissione rifrange solo un fondale interno che imita la scena, non i titoli del DOM dietro; il ghiaccio
sopra il DOM non lo rifrange. Su GPU lente la regolazione adattiva abbassa la risoluzione. La brina del finale resta un
velo chiaro uniforme a distanza.

## Stato e note

- Stato: wip, non pubblicato.
- URL: nessuno.
- Autovalutazione: dopo la passata 3D reale la bottiglia è vetro con tè dentro, tappo di metallo e carta, e l'apertura nasce
  dal caricamento senza stacchi; `alzata` (stappo) resta la scena più forte. Limiti nella sezione sopra; il testo piccolo nella
  fascia centrale resta coperto dalla bottiglia per un tratto (succede anche nel riferimento); con movimento ridotto la
  bottiglia resta ferma e sdraiata. Fluidità non misurata su dispositivi reali, solo in Chromium headless con GPU software.
