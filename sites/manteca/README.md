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
- **Materiali**: video di riferimento; 6 coppette e 12 ingredienti generati con Higgsfield e scontornati.
- **Informazioni**: la stagionalità della frutta in Italia; la temperatura indicata è quella tipica di una vetrina
  da gelato (da -12 a -14 °C), non un dato di un esercizio reale.

## Concept

| Sezione | Cosa succede |
|---|---|
| Loader | Il termometro della vetrina scende da +20° a -12° con il progresso reale del caricamento. |
| Il banco | "MANTECA" in lettere 3D morbide che cadono una a una e si schiacciano; la coppetta, la spatola d'acciaio in 3D che le gira intorno, ingredienti sospesi e brina. |
| I mesi | Scroll in 6 tappe (o miniature, frecce). Il nuovo colore **cola dall'alto** come gelato sciolto, il mese vecchio **si scioglie** verso il basso, il nuovo cade a cucchiaiate, la coppetta sale dal bancone, la spatola fa un giro di mantecatura e gli ingredienti esplodono fuori dalla coppetta. A destra il quadrante con la temperatura di vetrina. |

## Tecnica

- Una tela Three.js trasparente. Lettere da `fonts/glifi.json` (contorni di Fraunces, wght 860, SOFT 100, opsz 144)
  estruse con bisello largo e materiale con sheen; spatola procedurale (lama estrusa in acciaio, manico capsula).
- La coppetta scrive la profondità (`alphaTest`), quindi la spatola passa davvero dietro di lei.
- Colata: path SVG a schermo intero con gocce di lunghezza casuale, ricalcolato a ogni frame del tween.
- Motore `_shared/engine/flat/` (Lenis, ScrollTrigger). Fallback senza WebGL (`?nowebgl`) e reduced motion.

## Checklist

- [x] Desktop e mobile verificati con screenshot.
- [x] Nessun prezzo, indirizzo o premio inventato.
- [x] Reduced motion e fallback senza WebGL.
