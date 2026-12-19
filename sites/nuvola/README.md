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

- **Idea portante**: la bottiglia sta *dentro* il titolo, davanti a "Bevi" e dietro a "nuvole"; gira su sé stessa e alla fine si rovescia: il latte che cade diventa il fondo della scena dopo.
- **Prodotto eroe**: bottiglia color avena, tappo giallo, nuvola bianca sul davanti e tre gocce gialle sul retro (servono a far leggere la rotazione). Nessuna scritta.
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
- [x] Flat: colori pieni, nessun gradiente, ombre solo sotto i prodotti delle card e sotto le pillole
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
