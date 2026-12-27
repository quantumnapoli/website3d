# NUVOLA — Bevi nuvole

Sito n. 5 della **Flat Depth Collection Vol. 03**. Valgono `docs/COLLECTION-VOL3.md` (prompt, deroghe, motore) e, dove non derogato, `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Testuale, da `docs/COLLECTION-VOL3.md` (committente, 19/12/2026):

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato (solo studio, non è nella repo): hero blu elettrico, due parole bianche in lettering che cola ai lati di una bottiglia inclinata, bollino scuro, pillola gialla, gocce, card arrotondate con il prodotto che sborda.

## Dati del progetto

- **Brand**: NUVOLA, brand di fantasia (dichiarato in `concept-note`).
- **Settore** (`sector`): `beverage` — bevande vegetali.
- **Sito ufficiale**: nessuno. Nessun link esterno.
- **Materiali forniti**: nessuno. Logo (nuvola SVG + Bagel Fat One), testi, immagini: originali.
- **Informazioni verificate**: nessuna, tutto di fantasia. Nessun premio, cliente, recensione o statistica.

## Concept

- **Idea portante**: la bottiglia sta nel titolo, nel varco tra "Bevi" e "nuvole", e dalla quarta passata è sempre in primo piano con la sua ombra sulle parole; gira su sé stessa e alla fine si rovescia: il latte che cade diventa il fondo della scena dopo.
- **Prodotto eroe**: dalla terza passata, bottiglia di vetro con latte vero dentro, tappo zigrinato colorato ed etichetta a manica (nuvola del marchio, nome del gusto). La prima versione (bottiglia color avena a tinte piene) resta solo nel ripiego senza WebGL del hero e del rovesciamento.
- **Meccanica pseudo-3D**: 4 viste generate (0, 60, 120, 180 gradi) + 2 specchiate (240, 300) = giro completo in 6 passi, scambiati in dissolvenza con una piccola compressione orizzontale a metà passo. Nel hero l'angolo segue il puntatore, il clic fa un giro, il trascinamento la ruota; su touch oscilla da sola e risponde a tocco e trascinamento. Nella sezione pinned l'angolo segue lo scroll.
- **Piani**: dietro (forme un tono sotto il fondo), foglio (testo e bottiglia), davanti (gocce grandi che passano sopra le lettere). Velocità diverse su puntatore e scroll.
- **Lettering che cola**: colature SVG agganciate alle lettere via misura del layout, `scaleY` dall'alto, goccia che si stacca.
- **Palette e font**: blu `#1b3bff`, notte `#0a1466`, latte `#fff7e6`, sole `#ffd21f`, cielo `#93a6ff`. Bagel Fat One (display) + Figtree (testi).
- **Call to action**: pillole interne ("Assaggia la gamma" → `#gamma`, "Rovesciala" → `#rovescio`). Nessuna destinazione esterna.

## Storyboard

| # | Scena (`id`) | Scroll | Pseudo-3D | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | `hero` | libero | bottiglia tra le due parole, ruota con puntatore/clic/trascinamento; gocce su 3 piani | "Bevi / nuvole" che cola, ingresso a lettere | stesso blu della scena 2 |
| 2 | `rovescio` | pinned 360%, scrub | giro completo per viste, tre frasi; salta il tappo, la bottiglia si rovescia, getto e pozza circolare | contagradi, "gira" enorme dietro | la pozza latte riempie lo schermo e diventa il fondo della gamma |
| 3 | `gamma` | libero | 4 card sfalsate, il prodotto sborda e si alza (inclinazione + ombra piena che si stringe); tocco su touch | titolo a parole | cambio colore pieno |
| 4 | `ingredienti` | scrub | chicchi, mandorle e gocce piovono su tre piani a velocità diverse | quattro parole enormi | cambio colore pieno |
| 5 | `uso` | sticky + scrub | la bottiglia si agita, versa nella tazza, la schiuma (la nuvola) cresce | Agita. Versa. Monta. | cambio colore pieno |
| 6 | `finale` | scrub | i quattro prodotti salgono dal bordo e coprono la parola che cola | "nuvola" gigante | chiusura |

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, fondo trasparente)

7 immagini su un tetto di 8, in due invii (prima la vista frontale, poi le rotazioni con la frontale come riferimento). Crediti: non letti dal saldo; stima del brief circa 2,5 per immagine, quindi circa 18.

| File | Prompt (sintesi) | Risoluzione |
|---|---|---|
| `b0.webp` (+ `b0-body.webp`, `b0-cap.webp` ritagliati da questa) | bottiglia opaca color avena, tappo giallo, nuvola bianca piatta sul davanti, vista frontale | 2k, 2:3 |
| `b60.webp` | la stessa bottiglia ruotata di 60 gradi | 1k, 2:3 |
| `b120.webp` | la stessa ruotata di 120 gradi, tre gocce gialle che entrano da sinistra | 1k, 2:3 |
| `b180.webp` | retro, tre gocce gialle a triangolo | 1k, 2:3 |
| `carton.webp` | cartone a timpano blu cobalto con mandorla chiara, tre quarti | 1k, 3:4 |
| `yogurt.webp` | vasetto giallo aperto, yogurt bianco, tre mirtilli | 1k, 1:1 |
| `cone.webp` | cono con due palline chiare, una colatura | 1k, 2:3 |

Tutte chiuse con "no text, no letters, no logo, no brand marks, no watermark". Convertite in WebP con alfa, le quattro viste portate alla stessa tela 480×1238 (deformazione entro il 3%) perché la sagoma coincida nello scambio. Peso massimo 73 KB. `thumb.jpg`: ritaglio 4:5 dello screenshot desktop del hero.

## Checklist (adattata alle deroghe Vol. 03)

- [x] Nessun video; dalla passata wow la bottiglia è 3D vero (WebGL), con ripiego a viste senza WebGL
- [x] Flat: colori pieni, nessun gradiente nei piani; ombre solo dei prodotti (ombra proiettata della bottiglia 3D, ombre piene delle card) e sotto le pillole
- [x] In ogni scena un elemento rompe la cornice; almeno tre piani
- [x] Sezione pinned in scrub (`rovescio`), transizione a colore pieno
- [x] Reveal tipografici, cursore, pulsanti magnetici, inclinazione delle card
- [x] Variante touch: oscillazione a riposo, tocco e trascinamento sulla bottiglia, tocco sulle card
- [x] `prefers-reduced-motion`: niente pin né cicli, tutte le frasi visibili
- [x] `noindex`, nessun link esterno, `concept-note`
- [x] `scripts/test-sites.mjs --only=nuvola`: PASS
- [x] Screenshot desktop e mobile guardati (due giri) + script di interazione

## Stato e note

- Stato: wip, non pubblicato.
- Autovalutazione: hero e rovesciamento sono le scene più forti; la rotazione è credibile perché le viste generate sono coerenti. Limiti: lo scambio tra viste è una dissolvenza (a metà passo la stampa si sdoppia per un attimo); nella vista frontale del rovesciamento il tappo separato porta con sé l'anello del collo; il getto di "Versa" ha un contorno che si deforma con la scala; fluidità misurata solo in Chromium headless, non su dispositivi reali.

## Passata wow (seconda passata, 19/12/2026)

Richiesta del committente: apertura memorabile, oggetto che gira davvero in 3D, basta scene statiche. UI, palette e font invariati.

### Apertura (loader + ingresso, una sequenza sola)
- Il latte (fluido 2D su canvas, `milk.js`) sale dal basso seguendo il contatore di caricamento vero (font, modulo 3D, compilazione
  materiali; senza WebGL le sei viste). Il numero galleggia sulla superficie e ne segue l'inclinazione. Minimo 1,55 s, massimo 6 s.
- Al 100%: il latte prende fiato, copre tutto lo schermo (sopra compare la nuvola del marchio), poi si ritira. Sotto restano le
  parole "Bevi nuvole" (color latte: le lascia il latte) che scattano e cominciano a colare; la bottiglia 3D galleggia sulla
  superficie che scende, si ferma al suo posto e sgocciola. Poi bollino, gocce, testi e nav. Circa 3,3 s dopo il 100%.
- Clic, tocco, Invio, Spazio o Esc saltano. Con `prefers-reduced-motion`: contatore breve e ingresso diretto.
- `html.is-ready` a fine ingresso.

### Bottiglia 3D (procedurale, `bottle3d.js`, nessun file modello, 0 crediti)
- Corpo: `LatheGeometry` dal profilo misurato su `media/b0.webp` (curva per la spalla, spigoli per collare e collo). Tappo: secondo
  solido di rotazione con righe (texture a canvas). Etichetta: maschera a canvas (nuvola davanti, tre gocce dietro) colorata nello
  shader, così i quattro gusti cambiano colore senza altre texture. Materiale toon a tre toni, niente riflessi, niente postprocessing.
- Una sola tela fissa (`#gl`, z 2) nel contesto di impilamento della pagina: la bottiglia passa davanti a "Bevi" e dietro a "nuvole".
- Le pose si leggono dal layout (centro e altezza di un elemento segnaposto per ogni scena): la stessa bottiglia viaggia da hero a
  rovesciamento, poi card, "come si usa", finale. Trascinamento con inerzia ovunque, clic = un giro.
- Camera: nella scena pinned si avvicina al tappo (frase 1) e all'etichetta (frase 2). Trasformazioni: il tappo salta via, la
  bottiglia si rovescia in 3D (rollio + beccheggio) e versa; in "come si usa" si agita, si stappa, versa nella tazza.
- Prestazioni: pixel ratio max 2 (1,5 mobile), 4 mesh che condividono le geometrie, render solo se una bottiglia è a schermo.
- Senza WebGL2 (o con `?nowebgl`): viste generate della prima versione nel hero e nel rovesciamento, immagini ferme `media/v0-3.webp`
  (render del modello) in card e finale. Il latte funziona uguale.

### Scena per scena
- `rovescio`: 440% pinned. Giro di 360 gradi, due avvicinamenti di camera, tappo, rovesciamento, getto di latte che parte dalla
  bocca proiettata a schermo, pozza con onde che sale e copre: diventa il fondo della gamma. Il latte reagisce al puntatore.
- `gamma`: quattro gusti, stesso modello con colori diversi (Avena, Mandorla, Tostata, Barista: i prodotti cartone/yogurt/gelato
  sono stati sostituiti come chiesto). Entrano dall'alto girando; hover = si alzano e guardano il puntatore, clic = vengono avanti.
- Bordi tra le sezioni: il colore di sopra cola in quella di sotto, guidato dallo scroll.
- Lettere: le colature sono gambo + goccia; con lo scroll si allungano, la goccia si stacca e cade, poi ricresce.
- `ingredienti`: chicchi e mandorle scappano dal puntatore; i titoli si piegano con la velocità di scroll.
- `uso`: bottiglia 3D che si agita, si stappa, versa nella tazza con il fluido, schiuma.
- `finale`: la bottiglia vola dal cerchio alla fila, le altre tre salgono girando; tocco = saltano.
- Cursore con stati ("gira", "alza", "salta").

### Note
- Crediti Higgsfield spesi in questa passata: 0 (nessuna immagine nuova, nessun 3D generato).
- `media/carton.webp`, `yogurt.webp`, `cone.webp` non sono più usati.
- Limiti: su touch la tela fissa segue lo scroll nativo con un fotogramma di ritardo possibile (bottiglie nelle card); fluidità
  verificata solo in Chromium headless con GPU software.

## Terza passata: 3D reale e loader che diventa la hero (19/12/2026)

Il committente, testuale: «il latte e la bottiglia fanno cagare, li devi fare 3d reali» e «per tutti devi migliorare l'integrazione
tra il loading e l'UI». Le pagine restano piatte e grafiche: è l'oggetto che diventa vero.

### Perché procedurale e non un modello generato
Nessun credito Higgsfield speso (non ho chiesto nemmeno il costo): un modello image→3D è una maglia unica, opaca e con la
texture cotta. Qui servono parti separate e vuote: vetro con spessore e trasparenza vera, latte *dentro* che resta orizzontale e
cala quando si versa, tappo che si svita e vola, etichetta che cambia per gusto. Tutto questo si ottiene solo costruendo la
bottiglia in codice (`bottle3d.js`, nessun file modello).

### Come è reso reale
- **Geometria**: profilo misurato sulla prima bottiglia, rifatto come vetro *chiuso con spessore* (parete 1,2%, spalla, collo,
  cordolo sotto il tappo, labbro arrotondato, fondo spesso con concavità) e filettatura a elica sul collo. Tappo con 60 creste di
  zigrinatura vere in geometria, anello di garanzia che resta sul collo, etichetta a manica con spessore e bordo arrotondato
  (retro in carta chiara, visibile da dentro quando il latte cala).
- **Materiali**: vetro `MeshPhysicalMaterial` (transmission 1, thickness, ior 1.5, roughness 0.035, clearcoat, leggera
  attenuazione verde, condensa come normal map a goccioline). La tela è trasparente sopra la pagina: lo shader del vetro è
  ritoccato perché dove dietro non c'è nulla la luce trasmessa diventi trasparenza vera (si vede la pagina) e restino solo
  riflessi, Fresnel e la rifrazione del latte. Latte: ior 1.33, roughness 0.26, sheen e un bordo che emette luce (sottosuperficie
  simulata). Tappo e tazza in plastica/ceramica con clearcoat. Su mobile il vetro è una versione leggera (trasparenza con Fresnel,
  senza il secondo passaggio della transmission).
- **Luce**: `RoomEnvironment` + PMREM, una luce chiave calda e un controluce freddo, `NeutralToneMapping` (ACES virava il blu del
  marchio al viola), sRGB, ombra di contatto morbida (piano con gradiente radiale che sparisce quando la bottiglia si inclina).
- **Latte dentro**: volume chiuso tagliato da un piano. Il livello è calcolato sul volume vero: 1400 punti campionati
  dentro la bottiglia, a ogni fotogramma si prende l'altezza che lascia sotto di sé la frazione «fill» nella direzione verticale,
  qualunque sia l'inclinazione. Il piano ondeggia con una molla smorzata spinta da accelerazione e rotazione della bottiglia;
  le facce interne del volume fanno da pelo (con la normale del piano). Il livello scende quando si versa.
- **Versata**: `MarchingCubes` (metaball, risoluzione 46, 34 su mobile): gocce emesse dalla bocca vera lungo l'asse, con gravità;
  il getto si assottiglia accelerando, si spezza in gocce che si staccano e si fondono. Pozza: superficie con onde in shader
  (onde ambiente, anelli dai punti d'impatto, cratere dove entra il getto) e fianco del colore esatto della pagina, così quando
  copre lo schermo passa al fondo latte senza salti. In «Come si usa» tazza 3D che si riempie e schiuma a metaball che cresce.
- **Quattro gusti**: stesso modello, latte (avena crema, mandorla nocciola, tostata ambrata, barista bianco latte), tappo ed
  etichetta diversi. Immagini ferme `media/v0-3.webp` rifatte dal nuovo modello (matting per differenza nero/bianco).

### Loader → UI (un pezzo per volta)
| Elemento del loader | Diventa |
|---|---|
| bottiglia 3D che galleggia sul latte e si riempie col contatore | la stessa istanza vola al suo posto tra «Bevi» e «nuvole» e sgocciola |
| latte che sale (riempimento) | copre tutto, ritirandosi lascia il titolo «Bevi nuvole» fatto di latte (colature) |
| contatore «100» | vola, si rimpicciolisce e diventa il «100%» del bollino «100% vegetale» |
| nuvola dipinta sul latte | è il logo della nav: parte lì, grande, e va al suo posto; nome e voci della nav si srotolano dal logo |
| «Stiamo versando» | scende al posto del testo della hero e si srotola in esso |
| «Salta» | va al posto del suggerimento «Trascina la bottiglia» e si srotola in esso |
| superficie del latte | da essa esce il bottone «Assaggia la gamma» (salta su a molla) |

Con `prefers-reduced-motion`: niente latte, contatore breve, stessi legami in versione rapida (contatore → bollino, testi →
testi della hero). `?lento=N` rallenta l'apertura N volte: serve solo per fotografarla su macchine lente.

### Note e limiti
- Crediti Higgsfield in questa passata: 0.
- r170 non ha `transmissionResolutionScale`: il passaggio della transmission è a piena risoluzione della tela (pixel ratio max 2,
  1,5 su mobile, dove comunque il vetro è nella versione leggera). Una sola tela, rendering solo con oggetti a schermo.
- Fluidità misurata solo nel container (GPU software SwiftShader su 4 CPU, nessuna GPU): con la bottiglia a schermo 2–5 fps su
  desktop 1440×900 e 1,5–2 fps su mobile 390×844; nelle sezioni senza oggetti 3D 60 fps (la tela non disegna); con `?nowebgl`
  48–60 fps. Il profilo JS mostra che il tempo è quasi tutto nel rasterizzatore software: la logica (latte, getto, metaball, GSAP)
  costa circa 6 ms al secondo. Su GPU vera non è stata misurata: è il primo controllo da fare sul dispositivo.
- Il ripiego senza WebGL usa 6 viste (`media/b0…b300.webp`, più corpo e tappo separati) renderizzate dallo stesso modello 3D,
  così la bottiglia è la stessa anche senza WebGL; il latte del ripiego resta quello 2D.

## Quarta passata: bottiglia in primo piano con ombra (20/12/2026)

Il committente, testuale: «nuvola invece deve essere sopra con un ombra, si deve sempre veder el'effetto 3d». Nello screenshot
allegato la bottiglia stava tra le lettere di «nuvole» (che le passavano davanti) e senza ombra si leggeva come un ritaglio piatto.

### Sempre sopra
- La tela `#gl` passa da z 2 (in mezzo al titolo) a z 30: sopra a titoli, testi, frasi della scena pinned, card e bollino, sotto
  solo a nav (40) e cursore (90). Nell'apertura resta a z 102, sopra al latte, fino alla fine: prima tornava dietro a «nuvole»
  mentre il latte si ritirava (ed era il latte a passarle sopra).
- Hero desktop: titolo un po' più piccolo (`min(12.2vw, 28svh)`) e varco più largo (1,72 em); `main.js` misura il varco vero
  tra le due parole (larghe diverse) e ci centra la bottiglia (`--gx`). Altezza `min(64svh, 46vw)`: sui tablet in verticale non
  diventa più alta del varco. Nessuna lettera coperta.
- Hero mobile: «Bevi / nuvole» in alto una sotto l'altra, la bottiglia sotto di loro e sopra il testo.
- Bollino «100% vegetale» spostato in alto a sinistra, accanto al collo (la bottiglia pende a destra), non più sopra il vetro.
- Cursore «GIRA / ALZA / SALTA»: sul vetro il puntatore resta un punto e l'etichetta gialla si mette di lato, oltre il bordo
  della bottiglia (calcolato dalla posa 3D a ogni fotogramma; senza WebGL dal riquadro dell'immagine).
- Scena pinned: nei primi piani (tappo, etichetta) il contagradi si fa da parte invece di finire sotto la bottiglia;
  «Adesso rovesciala.» va su due righe per non toccarla. Su mobile le frasi stanno in alto (card scura), la bottiglia sotto,
  contagradi in basso a destra; i primi piani della camera sono ricomposti per non coprire le frasi.

### Come è fatta l'ombra
Calcolata dalla sagoma renderizzata, nella stessa tela, quindi giusta qualunque cosa faccia la bottiglia (gira, si inclina, si
trascina, si rovescia, versa):
1. sagoma: gli oggetti che fanno ombra (vetro, latte, etichetta, tappo; tazza e getto di latte in «Come si usa» e nella versata)
   resi in bianco a **un terzo della risoluzione CSS**; il latte è tagliato al pelo come quello vero, il vetro vuoto fa un'ombra
   velata (30%). La pozza non fa ombra;
2. sfocatura separabile a 13 campioni (orizzontale, verticale) a quella stessa risoluzione;
3. sulla tela vuota si disegna l'ombra (un quadrilatero a tutto schermo), poi la scena sopra:
   - **ombra proiettata**: sagoma sfocata spostata in basso a destra (luce dall'alto a sinistra, la stessa della luce chiave),
     44 px a 900 px di altezza, blu notte al 58%: cade sul fondo e sulle parole;
   - **ombra di contatto**: sagoma appena ammorbidita (5 campioni), spostata di pochi px, più scura (62%), a ridosso del bordo.
   Resta anche l'ombra a terra sotto il fondo quando la bottiglia è dritta.
Senza WebGL le viste e le immagini ferme hanno la stessa ombra in CSS (`drop-shadow` doppio, proiettata più contatto).
Il vetro ora è trasparente premoltiplicato (prima scriveva senza fusione): così attraverso il vetro si vede l'ombra disegnata
dietro di lui. Costo per fotogramma: un render della sola sagoma in piccolo, due passaggi di sfocatura e un quadrilatero; niente
quando nessun oggetto è a schermo. DPR invariato (max 2, 1,5 su mobile).

### 3D che si legge sempre
- Ambiente con tre softbox da studio (striscia alta davanti a sinistra, striscia di controluce dietro a destra, una laterale)
  aggiunte a `RoomEnvironment`: riflessi verticali netti su vetro, etichetta (clearcoat 0,8) e tappo. Luce chiave più forte e
  dall'alto a sinistra, controluce più forte, emisferica più bassa: il lato in ombra si vede.
- Vetro: Fresnel che accende il profilo (rim) e velo verde acqua più coprente dove il vetro è spesso (fondo, cordolo, labbro
  del collo); attenuazione più corta, riflessi d'ambiente quasi raddoppiati.
- Latte: tolta gran parte della luce propria uniforme (lo appiattiva); il bordo scurisce seguendo la curvatura, il pelo è un
  filo meno bianco. Etichetta e tappo scuriscono verso il bordo allo stesso modo.
- A riposo la bottiglia non è mai ferma: oscilla e gira di ±30° circa, rolla di ±2,4° e galleggia di poco (hero, rovescio prima
  del capovolgimento, card, «Come si usa», finale). Spento con `prefers-reduced-motion`.
- Su mobile tolto lo sgocciolio 3D di fine apertura: con la griglia delle metaball rada di mobile le gocce sparse uscivano a cubetti.

### Verifiche
- `scripts/test-sites.mjs --only=nuvola`: PASS.
- Screenshot guardati (desktop 1440×900, mobile 390×844): hero ferma e trascinata in tre pose, tutte le scene, apertura
  rallentata (`?lento=6`) desktop e mobile. `media/thumb.jpg` rifatta a 900×1125 dalla hero vera («nuvole» intera).
- Crediti Higgsfield: 0.

### Limiti
- Misurato solo con GPU software (SwiftShader): l'ombra aggiunge un render piccolo e tre passaggi a tutto schermo leggeri; su
  GPU vera non è stata misurata.
- L'ombra è una proiezione 2D della sagoma: non si piega sui rilievi (le parole sono piatte, quindi è corretto qui) e non
  cambia con la distanza dal piano; il «contatto» è la sagoma stretta, non un'occlusione vera.
- Durante l'apertura il contatore «100%» che vola nel bollino passa sotto la bottiglia per un attimo.
- Nella gamma e nel finale le bottiglie (sopra a tutto, come chiesto) coprono in parte la parola «nuvola» e proiettano
  l'ombra sui nomi delle card: è voluto, ma va guardato sul dispositivo.
