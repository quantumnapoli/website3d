# MANTECA — gelateria artigianale, un gusto per mese

> Sito della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`): brand di fantasia, niente video,
> profondità simulata con foto scontornate. Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Prompt del committente, testuale:

```
https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/previews/coldfront.mp4 RIfacciamo anche questo per le gelaterie
```

e, nel messaggio successivo:

```
bastano le prime 3 sezioni, , poi capiamo se fare il sito intero
poi anche la gelateria
```

Indicazioni operative, in sintesi:
- alternativa **originale** al riferimento: niente nome, testi o grafica del sito di riferimento;
- al posto del cono americano e delle "previsioni del tempo", il gelato italiano in coppetta mantecato con la
  spatola e il **calendario della stagione**: sei gusti, sei mesi;
- solo le prime tre sezioni (loader, apertura, gusti); il resto si decide dopo;
- nessun prezzo inventato e nessun finto ordine.

## Dati del progetto

- **Brand**: MANTECA (di fantasia; il nome viene da "mantecare", lavorare la miscela mentre gela).
- **Settore**: `food` (gelateria).
- **Sito ufficiale**: nessuno (concept).
- **Materiali**: video di riferimento; 12 ingredienti e 6 coni generati con Higgsfield e scontornati.
- **Informazioni**: la stagionalità della frutta in Italia; la temperatura indicata è quella tipica di una vetrina
  da gelato (da -12 a -14 °C), non un dato di un esercizio reale.

## Concept

Terza versione, su richiesta del committente ("il gelato fa proprio schifo, serve un gelato reale e tutti diversi,
non deve cambiare solo la pallina; se deve essere una foto scontornata, che sia una foto scontornata, con l'ombra,
che non si gira ma realistico; fai dei coni spettacolari"), con riferimento visivo a una home di gelateria in cui il
fondo si divide in due tinte e la parola gigante del gusto vecchio viene tagliata da quella nuova. Niente WebGL.
Tutto è guidato dallo scroll e quindi reversibile.

| Sezione | Cosa succede |
|---|---|
| Loader | Il termometro della vetrina scende da +20° a -12° mentre arrivano le foto dei sei coni. |
| Il banco | I sei coni salgono dal basso e si aprono a ventaglio davanti alla parola gigante MANTECA, con gli ingredienti che galleggiano sopra la vetrina. Scorrendo, i coni lasciano il ventaglio uno dopo l'altro e si mettono in fila su un nastro fuori schermo a destra; il primo (fragola) arriva al centro. |
| I mesi | Ogni mese un cono diverso (cialda classica, cialda al cacao, bordo di fondente, cialda arrotolata, bordo con granella, cialda nera). Nel cambio il nuovo colore entra da destra con un taglio verticale e la nuova parola taglia la vecchia lungo la stessa linea; il cono vecchio esce a sinistra inclinandosi, il nuovo arriva da destra; gli ingredienti viaggiano in parallasse secondo la profondità (sfocati dietro e davanti). A riposo i coni galleggiano e il puntatore li inclina appena, con ombra portata e ombra a terra che seguono. |

## Tecnica

- Coni: sei immagini fotorealistiche generate con Higgsfield (nano_banana_3) su fondo bianco, scontornate con
  `remove_background`, ritagliate e salvate in WebP con trasparenza (`media/cono-*.webp`, 1400 px di altezza).
- Profondità simulata: `drop-shadow` che si sposta col puntatore, ombra a terra ellittica che respira col
  galleggiamento, leggera rotazione in prospettiva (`rotateX/Y`), ingredienti su più piani con sfocatura.
- Fondo: due pannelli fissi con la parola gigante; il secondo è rivelato da `clip-path: inset()` da destra.
- Motore `_shared/engine/flat/` (Lenis, ScrollTrigger); `data-no-webgl` su `<body>`. Reduced motion: niente
  galleggiamento né puntatore, solo scroll.

## Checklist

- [x] Desktop e mobile verificati con screenshot.
- [x] Nessun prezzo, indirizzo o premio inventato.
- [x] Reduced motion e fallback senza WebGL.
