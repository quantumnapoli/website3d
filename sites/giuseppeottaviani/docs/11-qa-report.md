# 11 — Collaudo (06/12/2026)

Build di produzione (`next build && next start`), Chromium headless **senza GPU** (WebGL via SwiftShader). Schermate in `docs/screens/`.

## Esito
| Controllo | Risultato |
|---|---|
| 8 capitoli + hero, desktop 1440×900 | ✓ `desktop-0…8.jpg` |
| Mobile 390×844 (composizione dedicata: pianta dall'alto, testi sotto) | ✓ `mobile-*.jpg` |
| Scroll in avanti e indietro | ✓ tornando in cima `--hero = 1`, `--map = 0`: gli stati sono funzioni pure della posizione |
| Studio: componenti da URL (`?a=f0f0f0f0&s=42`) | ✓ accese 1,3,5,7 |
| Studio: toggle, intensità da tastiera (frecce), reset, nuovo seed | ✓ URL aggiornato a ogni modifica |
| Studio: poster PNG 1600×2263 | ✓ `poster.jpg` |
| Studio: architettura che cambia davvero | ✓ `studio-b.jpg` (lamelle, torri, spirale, micro-componenti) |
| Menu: apertura, focus dentro, Esc chiude e restituisce il focus | ✓ |
| Senza WebGL (`?nogl`) + `prefers-reduced-motion` | ✓ `nogl.jpg`, pianta SVG |
| Pagine interne (10) | ✓ tutte 200, un solo H1 |
| Errori in console | nessuno (solo avvisi del driver software) |
| LCP | **160 ms** in locale (elemento: foto ufficiale del palco) |
| CLS | **0.00001** |
| Pesi | home 237 kB JS al primo carico, three.js caricato a parte dopo il primo paint; studio 177 kB |

## Non verificato (da fare su dispositivi veri)
- **60 FPS**: in questa macchina non c'è GPU; con rendering software la home gira a ~27 FPS. Il QualityManager abbassa la qualità da solo se la media scende sotto 48 FPS. Va misurato su un portatile reale e su uno smartphone di fascia media.
- **INP**: non misurabile senza interazioni reali; le interazioni non fanno lavoro sincrono pesante (lo Studio ricostruisce l'architettura in < 10 ms con InstancedMesh).
- **LCP in rete reale**: 160 ms è locale. Atteso < 2,5 s, da misurare dopo il deploy.
- **Audio** su Safari iOS: il motore parte solo da un gesto (pulsante), ma non è stato ascoltato su un dispositivo.

## Limiti di contenuto (dichiarati, non riempiti con invenzioni)
- **Live 3.0**: nessuna fonte ufficiale → non compare.
- **Tour**: le uniche date leggibili sono quelle della locandina ufficiale (ottobre–novembre 2026), oggi passate e marcate «Played». Le date future sono su Bandsintown, che rifiuta la lettura automatica: il sito ci rimanda.
- **Foto**: le migliori disponibili sono miniature 1280×720 e un ritratto di 963 px. Servono foto stampa in alta risoluzione.
- **Audio dello Studio**: sintetizzato, originale e dichiarato; non sono produzioni dell'artista.
- **Strumento 3D**: ricostruzione artistica sulla pianta del palco reale, dichiarata nel footer e nella pagina OTTAGON.

## Versione 2 (6/12/2026)
Prove in Chromium senza GPU (SwiftShader), build statica servita in locale.

| Prova | Esito |
|---|---|
| Loader 0→100, soglia con e senza audio, apertura a diaframma | ✓ desktop 1440×900 e telefono 390×844 |
| Otto capitoli, avanti e indietro | ✓ nessun errore in console |
| Galleria: aggancio all'uscita più vicina, «Next», copertina laterale, copertina centrale (apre il link ufficiale), frecce | ✓ |
| Transizione fra pagine (diaframma) e animazioni delle pagine interne | ✓ `/ottagon` → `/live` |
| Studio con loader, interruttori con suono | ✓ |
| `prefers-reduced-motion` | ✓ nessun errore, contenuti tutti visibili |
| Senza WebGL | ✓ foto e pianta SVG nella hero, che lasciano il posto ai capitoli |
| Peso | home 257 kB JS al primo carico (GSAP + plugin, Lenis); three.js sempre a parte |

Non verificato: fluidità reale (qui ~5–10 fotogrammi al secondo in software, con bloom), resa dello zoom dentro la «O» su telefoni lenti, audio su Safari iOS. Il QualityManager spegne la post-produzione se la media scende sotto 48 fps.

## Correzioni del 6/12/2026 (dopo le schermate del cliente)
| Problema | Correzione |
|---|---|
| Loader: il «100» usciva dall'ottagono sugli schermi bassi e mancava mezzo lato in alto | il numero è dimensionato sull'ottagono (`--oct`); gli otto lati sono disegnati tutti |
| Capitolo 02: il ritratto copriva la citazione | ritratto e citazione affiancati nel flusso del testo, non più sovrapposti |
| Strumento sovraesposto (alone bianco) con l'audio acceso | luci, LED e bloom legati al suono ridotti; tasti meno chiari |
| Capitolo 08: la linea della frequenza passava sui contatti | la scena è inquadrata più in alto |
| Schermi bassi (fino a 1280×620): pulsanti sopra la barra in basso in Music, Creation, World | regole dedicate sotto i 700 px di altezza |
| Aberrazione cromatica visibile durante lo scroll | ridotta; resta piena solo nell'attraversamento del portale |

Provato a 1920×1080, 1440×900, 1440×716, 1280×620, 1024×768 e 390×844: nessun errore, nessuna sovrapposizione fra testi, immagini e barra.

## Versione 3 (7/12/2026): transizioni e pagine interne
| Prova | Esito |
|---|---|
| Transizione a tassellatura da link del menu, della testata e del logo | ✓ desktop 1440×800 e telefono 390×844 |
| Uscita dal loader con lo stesso piano | ✓ |
| Indietro del browser | ✓ la pagina torna completa |
| Titolo «Next dates» della pagina Tour (restava tagliato) | ✓ arriva a fine animazione in caricamento diretto, dopo una transizione e tornando indietro |
| Pagine interne: sigillo, righe, fotografie a ottagono, card, nastro, avanzamento | ✓ Tour, Live, OTTAGON, Discography |
| Home dopo una transizione (scena ricreata, scroll) | ✓ |
| `prefers-reduced-motion` | ✓ nessun errore, nessun velo rimasto a schermo |
