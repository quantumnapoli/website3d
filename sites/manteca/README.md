# MANTECA — gelateria artigianale, un gusto per mese

> Sito della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`): brand di fantasia, niente video,
> 3D vero solo dove serve (lettere e spatola). Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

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
- **Materiali**: video di riferimento; 12 ingredienti generati con Higgsfield e scontornati. Cono e gelato sono 3D in codice.
- **Informazioni**: la stagionalità della frutta in Italia; la temperatura indicata è quella tipica di una vetrina
  da gelato (da -12 a -14 °C), non un dato di un esercizio reale.

## Concept

Seconda versione, su richiesta del committente ("i gelati li dovevi fare a cono, fatti benissimo, magari anche 3D;
le animazioni non possono essere uguali a quelle della pizza"): niente coppette fotografiche, niente lettere 3D che
cadono, niente tendina di colore. Tutto è guidato dallo scroll e quindi reversibile.

| Sezione | Cosa succede |
|---|---|
| Loader | Il termometro della vetrina scende da +20° a -12° con il progresso reale del caricamento. |
| Il banco | Cono in 3D grande e inclinato, la pallina di fragola cade sul cono e si schiaccia; anello di ingredienti, brina, due fasce di testo gigante ("MANTECA", "Gelato di stagione") che scorrono in versi opposti. |
| I mesi | Il cono gira con lo scroll. Nella finestra tra due mesi la pallina vecchia viene sollevata e lanciata via, la nuova cade e si schiaccia, l'anello di ingredienti viene scagliato fuori e arriva il nuovo, il fondo sfuma in continuo. Restando su un gusto, le colature scendono lungo il cono. A destra il quadrante con la temperatura di vetrina. |

## Tecnica

- Cono: `LatheGeometry` con trama a rombi disegnata su canvas (colore + rilievo `bumpMap`) e bordo arrotolato.
- Pallina: sfera deformata con rumore 3D, creste del porzionatore e bordo che trabocca; colore per vertice per le
  venature; materiale con sheen. Pezzi di frutta, scaglie, semi e granella sono `InstancedMesh` sulla superficie.
- Colature: capsule che crescono lungo la parete del cono in base allo scroll.
- Ingredienti fotografici (Higgsfield) su piani rivolti alla camera, in orbita ad anello.
- Motore `_shared/engine/flat/` (Lenis, ScrollTrigger). Reduced motion: niente tempo, solo scroll.

## Checklist

- [x] Desktop e mobile verificati con screenshot.
- [x] Nessun prezzo, indirizzo o premio inventato.
- [x] Reduced motion e fallback senza WebGL.
