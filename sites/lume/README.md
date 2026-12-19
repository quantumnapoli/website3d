# Lume — La carta che sta in fila

> Sito n. 9 della **Flat Depth Collection Vol. 03**. Regole e deroghe della collezione: `docs/COLLECTION-VOL3.md`.

## Prompt del progetto

Testuale, dal committente (19/12/2026), come riportato in `docs/COLLECTION-VOL3.md`:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato a questo sito: fondo nero, serif grande, file di carte di pagamento in piedi in prospettiva; una schermata
chiara con telefono e solidi; una schermata nera con le carte viste da un altro angolo e un titolo centrato.

## Dati del progetto

- **Brand**: Lume (di fantasia). Nessun circuito, nessun logo esistente, nessun tasso, canone o promessa finanziaria.
- **Settore** (`sector` in `sites.json`): `finance`
- **Sito ufficiale**: non esiste. Nessun link esterno.
- **Pubblico / obiettivo**: dimostrare la meccanica "file di carte in piedi" (in origine CSS 3D, dalla passata wow WebGL).
- **Materiali forniti**: solo il riferimento visivo (non entra nella repo).
- **Informazioni verificate**: nessuna, tutto è dichiarato di fantasia nella `concept-note`. Sulla carta: numero `0000 0000 0000 0000`,
  `NOME COGNOME`, scadenza `00/00`, e sul retro "Carta dimostrativa, non valida per i pagamenti".

## Concept

- **Idea portante**: la carta come scheda d'archivio. Sta in fila, in piedi, con le altre; la riconosci dal colore e la sfili.
- **Protagonista**: il campo di 72 carte in piedi (34 su mobile), più la carta scelta a due facce.
- **Meccanica pseudo-3D**: **CSS 3D, niente WebGL** (`<body data-no-webgl>`). Un contenitore con `perspective`, un "mondo"
  `preserve-3d` mosso da una matrice di camera calcolata con `DOMMatrix` (distanza, inclinazione, imbardata, bersaglio); ogni carta
  è un `div` con `translate3d + rotateY`. Il buio in lontananza è un velo nero piatto per carta, proporzionale alla profondità
  nello spazio della camera. La carta scelta esce dalla fila interpolando la sua posa nello spazio della camera (posizione,
  inclinazione, scala) fino a mettersi di faccia; la matrice finale è `camera⁻¹ · posa`, così resta nello stesso contesto 3D
  delle altre e l'ordinamento in profondità lo fa il browser.
- **Processo raccontato dallo scroll**: file → camera che scorre lungo le file → una carta esce → fronte → retro → uso quotidiano →
  manifesto → colori → strati → anello finale.
- **Palette e font**: nero `#0a0a09`, bianco caldo `#f3efe6`, perla `#e6e2d9`; sei colori opachi (sabbia, bronzo, petrolio, mattone,
  salvia, antracite) più una tinta chiara per il bordo, che dice lo spessore. Instrument Serif per i titoli, Geist e Geist Mono per il resto.
- **Call to action**: sì, interna. "Scegli il colore" (nav e finale) porta a `#colori`; "Torna alle file" porta a `#hero`. Nessun form.
- **Effetti dal catalogo `docs/gsap`**: 003 `fan_scroll` (ventaglio dei colori, riscritto con perno basso e carta attiva che avanza),
  010 `horizontal_text_scroll` (le due righe del manifesto), 039 `3d_card_mouse_follow` (la carta scelta segue il puntatore),
  031 `3d_slide_scroll` (flip fronte/retro in scrub). Tutti riscritti in `main.js`.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, 1k, 1:1, sfondo trasparente)

Servono solo alla scena chiara. Le carte sono tutte HTML/CSS/SVG. Quattro immagini, un solo invio, nessuna rigenerazione.
Crediti: circa 10 in tutto (stima dal costo indicato nel brief, il saldo non è stato letto).

| file | soggetto | prompt (sintesi) |
|---|---|---|
| `media/monete.webp` | pila di dischi sabbia | "A neat stack of nine thick plain blank discs like oversized coins, slightly offset, solid matte sand beige, unglazed ceramic finish, isolated, three-quarter view from slightly above, soft even studio light, no engraving, no text, no letters, no logo, no brand marks, no watermark" |
| `media/cubo.webp` | cubo petrolio | "A single solid cube with softly rounded edges, uniform matte deep petrol blue, balanced on one corner and tilted, isolated, three-quarter view, soft even studio light, no text…" |
| `media/anello.webp` | anello salvia | "A single thick torus ring standing upright and slightly turned, uniform matte sage green, isolated, three-quarter front view, soft even studio light, no text…" |
| `media/colonna.webp` | cilindro scanalato mattone | "A single short fluted cylinder with deep vertical ridges, lying tilted on its side, uniform matte brick red terracotta, isolated, three-quarter view, soft even studio light, no text…" |

Conversione: ritaglio del bordo trasparente, lato lungo 760 px, WebP con alfa `quality 82` (41–54 KB l'una).
`media/thumb.jpg`: screenshot della hero a 900×1125.

## Storyboard

| # | Scena (`id`) | Scroll | Profondità | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | `hero` | le file restano fisse mentre il nome scorre via | nome dietro, file davanti: le carte alzate passano davanti alle lettere; onda al passaggio del puntatore, sul dito su touch, da sola a riposo | "Lume" a tutta larghezza, reveal per lettera | le carte salgono dal buio dalla più lontana |
| 2 | `scelta` (pinned, 340%) | la camera scorre lungo le file e si alza; una carta esce, viene avanti, si gira | camera, file che si spengono dietro, carta in primo piano che segue il puntatore | tre didascalie che si danno il cambio | la scena chiara sale e copre il campo |
| 3 | `chiaro` | telefono che ruota, carta che esce da dietro, "Pagato" | riquadro dietro, telefono con ombra piatta, quattro solidi a velocità diverse che sbordano dal riquadro | titolo serif, reveal a parole | cambio di colore pieno |
| 4 | `manifesto` | la carta attraversa la sezione ruotando | riga 1 dietro la carta, riga 2 davanti; ombra piatta sul fondo | due righe giganti che scorrono in versi opposti | cambio di colore pieno |
| 5 | `colori` (pinned, 300%) | il mazzo si apre a ventaglio, poi un colore per volta | nome gigante dietro, ventaglio inclinato, carta attiva che avanza | nome del colore che cambia | la sezione chiara copre |
| 6 | `strati` (pinned, 260%) | corpo, bordo, incisione e chip si staccano e si ricompongono | pila isometrica, ombra piatta che si allontana | elenco che si accende strato per strato | scopre il campo sotto |
| 7 | `fine` | le stesse carte disposte a elica girano intorno al titolo | anello che gira con scroll, tempo e puntatore; le carte vicine sbordano | titolo centrato nel vuoto dell'anello | chiusura con due pulsanti interni |

## Checklist (adattata alle deroghe Vol. 03)

- [x] Flat: colori pieni, nessun gradiente, nessun vetro, ombre piatte solo dove dicono una distanza
- [x] Almeno un elemento per scena rompe la cornice e si muove più del resto
- [x] Almeno tre piani a velocità diverse (nome / testo / file; riquadro / telefono / solidi; riga / carta / riga)
- [x] Meccanica pseudo-3D in scrub (sezione pinned) e sul puntatore, con variante touch e movimento a riposo
- [x] Tre sezioni pinned (`scelta`, `colori`, `strati`)
- [x] Reveal tipografici, cursore, pulsanti magnetici
- [x] Solo `transform` e `opacity` animati; niente `backdrop-filter`; `filter` statico solo sulle ombre di due immagini
- [x] `prefers-reduced-motion`: niente Lenis, niente onda a riposo, niente ingresso; lo scrub resta perché segue il dito
- [x] Nessun video, nessun WebGL, nessuna CDN oltre a Google Fonts
- [x] `noindex`, `concept-note`, nessun link esterno, nessun form
- [x] `scripts/test-sites.mjs` PASS, screenshot desktop e mobile guardati (tre giri)

## Passata wow (19/12/2026)

Richiesta del committente: "carini ma senza effetto wow… progetti molto statici". UI, palette, font e testi sono rimasti;
è cambiato ciò che succede. Le voci qui sotto sostituiscono, dove in conflitto, concept e storyboard scritti sopra
(in particolare: il sito ora **usa WebGL**, `data-no-webgl` è stato tolto).

**File**: `main.js` (regia, apertura, scene DOM, trascinamento), `world.js` (scena Three.js, caricata con `import()` così il
contatore conta anche lei), `style.css`, `index.html`. Nessuna immagine nuova, nessun GLB.

**Piani**: fondi e scritte "dietro" (z 0) · canvas 3D fisso (z 1) · testi e oggetti "davanti" (z 2). Le sezioni non creano
contesti di impilamento e le scene bloccate usano `position: sticky` (due fogli sovrapposti, uno sotto e uno sopra il canvas)
invece di `pin: true`: così la stessa carta 3D passa davanti a una scritta e dietro a un'altra, al telefono, ai solidi.
Il campo di carte si disegna solo nella fascia di schermo dove la pagina è nera (scissor), la carta protagonista dappertutto.

**Apertura** (loader e ingresso sono una sequenza sola): una carta in piedi disegnata in CSS si riempie di colore dal basso
con il contatore vero (font, 4 immagini, modulo Three.js, scena costruita; minimo 1,7 s, massimo 6 s). Al 100% nello stesso
fotogramma diventa la carta 3D (stessa posa al pixel, numero inciso su texture): si tira indietro, cade in avanti, e dal punto
in cui cade parte l'onda che mette in piedi le file (ogni carta entra inclinata e oscilla su una molla) mentre la camera sale
dalla vista frontale a quella dell'hero e "Lume" sale lettera per lettera dietro le carte. Saltabile con clic, tasto, rotella
o tocco. Con `prefers-reduced-motion` o senza WebGL: carta che si ritira e ingresso semplice.

**Campo** (`InstancedMesh`, 420 carte con spessore su desktop, 220 su mobile, shader piatto con buio in lontananza):
- domino fisico: ogni carta ha angolo e velocità; quella toccata dal puntatore (o dal dito) cade nel verso del passaggio,
  il vincolo di contatto `tan a₂ ≥ tan a₁ − passo/altezza` spinge la successiva, la caduta si propaga lungo la fila e le carte
  si rialzano con una molla smorzata. A riposo parte un domino da solo ogni 2-4 s.
- camera vera: vista dell'hero → picchiata → volo lungo il corridoio tra due file (le carte cadono davanti alla camera) →
  campo lontano e scuro quando la carta è in mano.
- scena finale: le stesse carte in elica ad anello; l'anello si compone con lo scroll, gira da solo, si lancia trascinando
  (inerzia) e le carte vicine al puntatore si sfilano. Su mobile l'anello è una ruota verticale intorno al titolo.

**Carta protagonista** (strada a, procedurale in codice, ~36 KB di JS in tutto per `world.js`): corpo estruso, bordo chiaro
estruso ad anello, foglio delle incisioni (texture canvas), chip estruso con scanalature nello shader, retro (texture canvas),
ombra piatta. È sempre lo stesso oggetto: vive nello spazio della camera, ogni scena le dà una posa (centro e larghezza in
pixel, rotazione) e ai confini tra le sezioni le pose si fondono.
- `scelta`: esce dalla fila, gira con lo scroll e con il trascinamento (inerzia, poi torna di faccia); primi piani su chip,
  incisione e bordo (quasi di taglio); retro.
- `chiaro` (ora bloccata): arriva girando, passa dietro telefono e cubo, tocca; "Pagato", i solidi sobbalzano.
- `manifesto`: attraversa la sezione ruotando, dietro una riga e davanti all'altra, con ombra piatta sul fondo.
- `colori`: in piedi, un giro intero per colore; il colore cambia **sul materiale** con una passata diagonale quando la carta
  mostra il retro. Il ventaglio di sei pulsanti è diventato una fila di sei carte piccole (tutte a schermo anche su mobile).
- `strati`: esploso reale dei quattro strati lungo la normale, ruota su se stessa, si gira trascinando.
- `fine`: dalla posa degli strati vola al suo posto nell'anello, un po' sfilata.

**Altro**: titoli grandi che si piegano con la velocità dello scroll; cursore con etichetta ("Gira", "Lancia") sulle zone
trascinabili e stato premuto; pulsanti magnetici con feedback al clic; su mobile la nav si ritira scendendo.
Limiti segnalati nella prima versione e sistemati: titolo della scena chiara sotto il logo della nav (scena bloccata + nav
che si ritira), ultima carta del ventaglio fuori schermo (fila di sei).

**Senza WebGL** (`?nowebgl` per provarlo): niente campo; al posto della carta 3D resta una carta disegnata e ferma in ogni
scena, testi e scelta del colore completi.

**Effetti dal catalogo `docs/gsap`** riscritti: 039 `3d_card_mouse_follow`, 028 `draggable_carousel_rotate` (lancio con inerzia
di carta e anello, senza plugin), 010 `horizontal_text_scroll`, 007 `rotating_circle_scroll` (anello).

**Crediti Higgsfield spesi in questa passata: 0** (nessuna immagine nuova, nessun 3D generato).

**Verifiche**: `test-sites.mjs` PASS; screenshot desktop e mobile, pellicola dell'apertura e dell'interazione guardati.
**Non verificato**: fluidità reale (nel container WebGL gira su GPU software), Safari e Firefox, telefoni veri.

## Passata 3D reale e loader → UI (19/12/2026)

Richieste del committente (testuali): «fai 3d reali anche piega e lume» e «Poi per tutti devi migliorare l'integrazione tra
il loading e l'UI.» Le voci qui sotto sostituiscono, dove in conflitto, quelle della passata wow (in particolare: la carta
**non** è più a tinte piene). Pagine, palette, font, testi e coreografia delle scene restano quelli della passata wow.

**Carta vera** (`world.js`, procedurale, nessun modello generato):
- geometria: lastra 86 × 54 × **0,76 mm** con bordo smussato (`ExtrudeGeometry` con bevel, normali del bordo lisciate con
  `toCreasedNormals`), tre gruppi di materiale: fronte, retro e **filo del bordo** (materiale a parte, il colore chiaro del bordo);
- materiale: `MeshPhysicalMaterial` PVC opaco soft-touch (roughness 0,56, sheen 0,22, clearcoat 0,14, specular ridotto), con un
  innesto di shader per colore, passata di colore diagonale, riempimento del caricamento e occlusione vicino al pavimento;
- incisioni **scavate**: nome, segno, "Lume", numero, scadenza e codice disegnati su canvas come altezza, sfocati e convertiti in
  normal map (i solchi sono anche più scuri e più ruvidi); banda magnetica meno ruvida; avvertenza del retro stampata;
- chip: pezzo a parte, metallo dorato (metalness 1, roughness 0,3, anisotropia 0,55) con i contatti incisi in normal map;
- esploso in quattro strati: corpo, anello del bordo, foglio delle incisioni (pellicola semitrasparente), chip; le ombre tra
  gli strati sono vere (direzionale con `PCFSoftShadowMap`, mappa 1024, 512 su mobile, aggiornata solo per la protagonista).

**Luce**: `RoomEnvironment` + `PMREMGenerator` (intensità 0,4), `ACESFilmicToneMapping` (esposizione 0,95), `SRGBColorSpace`.
Campo: chiave alta in spazio mondo, così una carta che cade si accende mentre si sdraia; controluce freddo; una **luce che segue il
puntatore** (o il dito) sul pavimento delle file. Protagonista: luci di studio solidali alla camera (chiave con ombra, controluce sul
bordo) più un **riflesso che segue il puntatore** (la luce è messa in modo che il punto lucido cada sotto il cursore); quando la
carta sta in fila prende invece la stessa luce delle vicine (le due serie di luci si scambiano in dissolvenza di intensità).
L'ombra piatta nera è sostituita da un'**ombra di contatto morbida** (sagoma sfocata su canvas, doppia sfocatura) sulle pagine chiare.

**Campo a domino**: `InstancedMesh` con la stessa geometria smussata e lo stesso innesto di shader (colore e filo per istanza,
chip dipinto in metallo, incisioni in normal map, occlusione finta alla base, buio in lontananza). Per il costo per pixel il campo
usa `MeshStandardMaterial` (stessa ruvidezza e luce, senza sheen né clearcoat) e le istanze sono scritte dalla più vicina alla più
lontana (meno frammenti coperti). Nessuna ombra per istanza. 420 carte su desktop, 220 su mobile.

**Apertura: loader e UI sono la stessa cosa** (`main.js`):
- la carta che si riempie è già la carta 3D della hero: appena la scena è compilata (dentro il contatore) la carta 3D prende il
  posto di quella disegnata in CSS, nella stessa posa al pixel (la camera arretra di metà spessore: il fronte misura esattamente il
  34% dello schermo) e con lo stesso riempimento dal basso; al 100% si tira indietro, cade e mette in piedi le file;
- il **contatore** lascia la carta, vola al posto del titolo crescendo fino alla sua misura (è disegnato già a quella misura e
  rimpicciolito, così resta nitido) e lì le cifre salgono via mentre entrano le lettere di «Lume»;
- la **linea di caricamento** è la linea della nav: cresce col contatore e da lì salgono logo, voci e pulsante;
- la **frase del loader** vola al posto dell'indicazione della hero e lì si srotola nella nuova frase; il testo della hero sale
  dalla sua maschera; il fondo del loader è già il fondo della hero (trasparente sopra la pagina nera).
- `prefers-reduced-motion`: stesso legame in versione breve (circa un terzo dei tempi, niente caduta né onda).

**Prestazioni**: un solo canvas, render solo quando qualcosa cambia, DPR max 1,75 desktop / 1,5 mobile, shader compilati durante
il caricamento. Misura nel container (Chromium headless, GPU software SwiftShader, DPR 1): desktop 1440×900 circa **3,3 fps a riposo
sulla hero e 2,3 fps scorrendo** (CPU 9–10 ms per fotogramma); mobile 390×844 circa **10 fps e 9 fps**. La versione piatta precedente,
misurata allo stesso modo: 8,2 / 4,4 fps desktop, 22 / 13 mobile. Su GPU software la resa fisica costa circa il doppio; su una GPU
vera non è misurabile qui.

**Crediti Higgsfield spesi in questa passata: 0.**

## Stato e note

- Stato: wip (non pubblicato).
- URL: nessuno.
- Autovalutazione: la hero e la scelta della carta sono le scene più riuscite e più vicine al riferimento; l'anello finale funziona
  bene su desktop. Punti deboli: su mobile l'anello finale è piccolo e sta sopra il titolo invece che intorno; nel ventaglio su
  mobile la carta attiva all'estremità destra esce in parte dallo schermo; la fluidità è stata verificata solo in Chromium headless
  (72 livelli compositi in `preserve-3d`: su telefoni lenti va provata dal vivo); Safari e Firefox non provati.
