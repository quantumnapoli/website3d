# CALIBRO — sei ore, sei orologi

Sito della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Brand di fantasia, settore orologeria meccanica.

## Prompt del committente (testuale)

> https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/previews/windrose.mp4
>
> rifacciamo anche questo, dimmi come sono fatte le biciclette
>
> e poi facciamo un nuovo progetto simile, secondo te con cosa potremmo sostituire le biciclette?

> Orologi

Riferimento: il video `windrose.mp4` (configuratore di biciclette). Se ne riprende la **meccanica** (hero a tinta piena per
modello, nome enorme in 3D dietro e in parte davanti al prodotto, prodotto 3D in tempo reale su un pavimento disegnato,
elementi animati che attraversano la scena, numero grande a sinistra, indicatore rotante + tabella + colori a destra,
righello con avanti/indietro in basso, cambio modello con un fronte che spazza il nuovo colore, sezione scura che sale
con i dettagli e un cursore che calcola qualcosa, carosello di schede e footer). Nomi, colori, testi, font e logo sono originali.
La versione "biciclette" la costruisce un altro sito (`sites/valico/`): CALIBRO è il progetto parallelo con gli orologi.

## Brand e deroghe

- **Brand**: CALIBRO, di fantasia. Sei orologi meccanici di fantasia, nessun marchio o design reale. Dati tecnici plausibili
  ma inventati, dichiarati nella `concept-note` del footer. Nessun prezzo, nessun carrello, nessun "acquista".
- **Settore** (`sites.json`): `watch`. Collezione `vol-03`.
- **Deroghe Vol. 03**: nessuna foto, nessun credito Higgsfield usato. Gli orologi della pagina sono interamente procedurali (Three.js). Unica eccezione al "nessun video", chiesta dal committente il 20/12/2026: la sezione **Meccanismo** (ancora `#esploso`), un render Blender Cycles di LAUDI costruito in codice (`tools/blender/laudi.py` + `laudi_meccanismo.py`), 30 s in piano sequenza guidati dallo scroll (`media/laudi-meccanismo.mp4`, versione mobile `-m.mp4`): la camera passa sul retro, il fondello si svita, il rotore oscilla e si scosta, poi una macro tra i ponti a côtes de Genève fino al bilanciere e all'ancora in rallentatore, e ritorno al quadrante. Su richiesta del committente sostituisce la prima versione "esplosa" (`laudi_esploso.py`, non più usata).
- **Font** (self-hosted, SIL OFL): Big Shoulders Display (nome 3D, numeri, titoli) e Schibsted Grotesk (testi).
  Le lettere 3D sono contorni estratti dal font in `fonts/glifi.json` (A–Z, 0–9) ed estrusi in Three.js.
- **Call to action**: nessuna verso l'esterno. Nel hero "Apri il fondello" porta alla sezione del movimento.

## Concept

**Ogni ora ha il suo orologio.** I sei modelli prendono il nome dalle ore canoniche e ciascuno vive nella sua ora del
giorno: il righello in basso è una giornata di 24 ore e la bandierina segna l'ora del modello. Il pavimento è un quadrante
a rosa dei venti, il raggio dell'ora attuale è acceso; gli elementi che attraversano la scena sono archi di lancetta che
girano attorno all'orologio (passano davanti e dietro). L'indicatore rotante a destra è la lancetta dei secondi vera.
Tutte le lancette, nel 3D e in SVG, segnano l'ora reale del visitatore.

| # | Nome | Ora | Tipo | Colore | Ø | Particolarità 3D |
|---|---|---|---|---|---|---|
| 1 | LAUDI | 5 | Subacqueo | `#0f6b6e` petrolio | 42 | lunetta girevole in ceramica con minuti incisi, corona a vite con spallette, indici luminescenti applicati, quadrante soleil (anisotropia radiale), cinturino in gomma rigata |
| 2 | PRIMA | 6 | Pilota | `#d6a01e` senape | 41 | corona a cipolla, numeri grandi, triangolo a ore 12, lancette azzurrate, cuoio con impunture |
| 3 | TERZA | 9 | Cronografo | `#c0381f` rosso | 40 | bicompax panda, scala tachimetrica sul rehaut, pulsanti, lancetta dei secondi crono |
| 4 | SESTA | 12 | Solo tempo | `#ebe2d0` avorio | 38 | cassa in oro rosa da 7,6 mm, guilloché clous de Paris (bump), smalto, cinturino in coccodrillo |
| 5 | NONA | 15 | GMT | `#2b47c4` cobalto | 40 | lunetta 24 h, data a ore 3, lancetta GMT arancione su ora UTC, bracciale a maglie (InstancedMesh) |
| 6 | VESPRO | 18 | Scheletrato | `#4a1c3d` prugna | 41 | quadrante a anello con movimento a vista, ruote dentate, ponti, bilanciere che oscilla |

Ogni modello ha tre quadranti e tre cinturini (o finiture del bracciale / della platina) che ricolorano il modello dal vivo:
il quadrante cambia con una spazzata angolare nello shader (due texture e un angolo), il cinturino con una transizione di colore.

## Tecniche

- `watch3d.js`: tutta la geometria è codice.
  - Cassa, lunetta, rehaut, fondello e vetro per rivoluzione (`revolve`, profilo con spigoli vivi e modulazione radiale per
    zigrinature della corona e tacche della lunetta); anse estruse dal profilo laterale.
  - Vetro zaffiro `MeshPhysicalMaterial` con `transmission`, `ior` 1,77, bombatura; fondello a vista con incisione circolare.
  - Quadranti dipinti su canvas (indici, numeri, minuteria, testi, data), soleil con mappa di anisotropia, guilloché, perlage e
    Côtes de Genève con bump map procedurali.
  - Lancette estruse; secondi a 8 battiti/s (o 6) secondo la frequenza, contatore crono, GMT su UTC.
  - Movimento: platina, ponti, ruote dentate, bilanciere alla frequenza del calibro, massa oscillante; esploso a strati sullo scroll.
  - Cinturino: sezione superellittica spazzata lungo una curva attorno a un polso ellittico, punte arrotondate, fori, fibbia
    ad ardiglione e passante, impunture istanziate; bracciale a maglie istanziate. La circonferenza del polso è un parametro (`setWrist`).
  - Luce: ambiente da studio (RoomEnvironment scurita + pannelli emissivi, PMREM), ACES, ombra morbida e ombra di contatto.
- `main.js`: un solo canvas, render solo quando serve (si ferma quando la collezione copre la scena o la scheda è nascosta), DPR max 2 (1,5 su mobile).
  - Parola 3D: lettere estruse con smusso, disposte su un arco, ritagliate da un piano a `y = 0` così salgono dal pavimento.
  - Cambio modello (frecce, righello, tasti ←/→, swipe, schede): fronte conico che spazza il nuovo colore dietro una lancetta,
    l'orologio esce ruotando e il nuovo entra dall'altra parte, le lettere cadono e le nuove risalgono dal centro.
  - Trascinamento per girare l'orologio (mouse e dito, `touch-action: pan-y`), leggero parallasse col puntatore.
  - Scroll (hero pinned, +230 vh): l'orologio si gira sul fondello, il cinturino cade, sale la sezione scura con il calibro,
    il movimento si apre a strati con etichette proiettate dal 3D; poi "La tua misura": il cursore del polso (140–220 mm)
    stringe o allarga davvero l'anello del cinturino e calcola diametro consigliato e lunghezza dei due pezzi (regole indicative dichiarate).
  - Loader che diventa interfaccia: l'anello di tacche vola al quadrante dei secondi, la percentuale diventa il numero grande, la linea diventa il righello.
- **Riserve**: senza WebGL (`?nowebgl` o contesto mancante) restano interfaccia, testi e un'immagine statica dell'orologio;
  `prefers-reduced-motion` toglie derive, archi e transizioni lunghe (render solo al cambio e a ogni secondo).
- `media/w-<modello>.webp`: rese trasparenti degli stessi orologi 3D (generate dal codice), usate nelle schede e come riserva.

## Checklist

- [x] Prodotto 3D reale in tempo reale, sei modelli diversi
- [x] Nome gigante in 3D con spessore, leggibile, dietro e in parte davanti al prodotto
- [x] Colori dal vivo (quadrante e cinturino)
- [x] Cambio modello con fronte di colore, uscita/entrata ruotando, lettere che salgono
- [x] Sezione pinned, sezione scura con dettagli, cursore che calcola
- [x] Carosello di schede e footer con concept-note
- [x] Desktop e mobile verificati, console pulita, `scripts/test-sites.mjs --only=calibro`
- [x] Nessun credito Higgsfield usato
