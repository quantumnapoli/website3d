# Spline Lab — Il carosello

Test tecnico interno, non un sito per un committente: verifica la catena **Spline → GLB → motore Three.js**.
Non compare nel portfolio (`"lab": false` in `sites.json`).

## Prompt del progetto

> Prova a fare tu qualcosa direttamente in Spline. Vedi se trovi qualche modello online e fai, per esempio,
> un carosello in 3D di quello che trovi: possono essere auto, bottiglie, lattine. Vedi tu.

> carica il GLB nel motore Three.js ma gli puoi mettere delle textyure fighe?

## Dati del progetto

- **Brand**: nessuno. Prodotti generici, nessun nome, marchio o scritta.
- **Settore** (`sector`): `lab`
- **File Spline**: `Carosello bevande 3D`, https://app.spline.design/file/ad911203-9c12-4826-b965-efd7ea4715b3
  (account sul piano Free, costruito via Spline MCP).

## Come funziona

1. In Spline: 4 lattine e 4 bottiglie da 33 cl (profili di rivoluzione) su una piattaforma girevole, gruppo `Carosello`
   con rotazione sulla timeline. Nomi delle mesh: `Prodotto N Lattina | Coperchio | Bottiglia | Etichetta | Tappo`,
   `Prodotto Piattaforma`, `Base Fissa`, `Fondale`.
2. **Export**: in Spline, Export → 3D Formats → **GLB**, materiale **Color & Texture** (piano Pro).
   Il file va salvato in `sites/spline-lab/assets/` e il suo nome scritto in `assets/model.json`
   (`"glb": "carosello.glb"`). Finché il valore è `null` la pagina non lo cerca: nessun 404.
3. `main.js` carica il GLB con `shared/engine/gltf.js` (`loadGLB`). Se il manifest non lo indica o il file non si legge, ricostruisce la stessa geometria
   dagli stessi profili, con gli stessi nomi: la pagina funziona anche prima dell'export.
   L'etichetta in alto a destra dice quale sorgente è in uso.
4. I materiali si assegnano **per nome della mesh**, quindi valgono identici per il GLB e per la ricostruzione.
   Luci, camere e `Fondale` del GLB vengono scartati: luce e sfondo li decide il motore.

## Materiali (tutti procedurali, `textures.js`)

| Parte | Materiale |
|---|---|
| Lattine | 4 grafiche su canvas (onde e retino, sole a cerchi, ventagli déco, curve di livello), alluminio nudo su collo e fondo, mappa ruvidità/metallo spazzolata, clearcoat |
| Coperchi | alluminio a spazzolatura radiale |
| Bottiglie | vetro con trasmissione e assorbimento ambra/verde, liquido interno; su mobile vetro semitrasparente senza pass di trasmissione |
| Etichette | carta con fibre, incisione a righe, rosone guilloché, codice a barre astratto, rilievo |
| Tappi | oro a corona con 21 pieghe in rilievo |
| Piattaforma | terrazzo con scaglie, clearcoat |

Ambiente di riflessione: `RoomEnvironment` prefiltrato (nessun HDR esterno). Ombre morbide su un piano che riceve solo ombre.

## Regia dello scroll

Camera in coordinate sferiche guidata da GSAP ScrollTrigger: 3/4 d'apertura, primo piano basso, vista dall'alto,
ritorno. Il carosello fa un giro completo sui quattro capitoli più una rotazione lenta continua (ferma con
`prefers-reduced-motion`). Su desktop il quadro si sposta dal lato opposto al testo; su schermi stretti la camera
arretra in base al rapporto dello schermo.

## Deroghe rispetto a PROMPT-BASE

È un test del flusso Spline, non un sito: niente video Higgsfield, niente particelle, niente CTA.

## Verifiche

- Screenshot desktop 1440×900 e mobile 390×844 a 0/20/40/60/80/100% dello scroll: modello in quadro, testo leggibile.
- `scripts/test-sites.mjs --only=spline-lab`: PASS desktop e mobile, console pulita.
- **Da fare quando arriva il GLB**: rifare gli screenshot e controllare scala, nomi delle mesh e UV.
