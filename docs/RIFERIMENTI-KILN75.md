# Riferimenti: la tastiera che si smonta (template «m03 keyboard»)

Analisi dell'8 dicembre 2026 del template di Draftly «m03-keyboard» (brand di fantasia Kilnwick Keyworks, tastiera Kiln 75).
Fatta leggendo l'HTML, i tre script della pagina e fotografandola a 1440×900. Si studia il metodo, non si copia il sito.

## Com'è fatta

| Parte | Tecnologia | Come funziona |
|---|---|---|
| Tastiera che si smonta (pin di circa 7 schermi) | **Sequenza di fotogrammi** su canvas 2D, GSAP + ScrollTrigger + Lenis per i testi | 240 WebP a 24 fps (10 s di animazione pre-renderizzata: rotazione lenta e 5 strati che si separano). Due serie: 1600×900 desktop e 810×1080 verticale per mobile, circa 11 MB ciascuna. Non è 3D in tempo reale. |
| Motore dei fotogrammi (`reel-engine.js`, circa 9 KB) | Canvas 2D, `createImageBitmap` | Lo scroll dà il numero del fotogramma; un solo `drawImage` 1:1 in un canvas grande quanto il fotogramma (ingrandito dalla GPU con `object-fit: cover`). Dissolvenza tra fotogrammi vicini per fluidità. Caricamento progressivo (1 ogni 8, poi ogni 4, ogni 2, tutti); decodifica fuori dal thread principale solo vicino al fotogramma corrente, le altre bitmap vengono chiuse. |
| «Respiro» a pagina ferma | JS | Dopo 1 s di quiete il fotogramma mostrato oscilla di ±4 fotogrammi; si ferma al primo input. |
| Testi dei capitoli, etichette, contatori (mm, strati, gradi), strappo crema finale | HTML + GSAP/ScrollTrigger | Livelli sopra il canvas, solo transform e opacity. |
| Configuratore (colore, switch, profilo) | **Tastiera in div HTML** + variabili CSS | Righe di tasti generate in JS; il colore cambia solo le variabili. Non è la tastiera del video. |
| Suono degli switch | **Web Audio API sintetizzata, nessun file** | Rumore breve filtrato passa-banda («clack») + sinusoide che scende («thock») + per lo switch clicky un'onda quadra a 3,9 kHz di 12 ms. Parametri diversi per i tre switch. |
| Test di battitura | Textarea + JS | Parole al minuto, precisione, tempo; ogni tasto suona e si accende su una mini-tastiera in div. |

## Come rifarla nella repo

- **A · come loro:** video del prodotto in piano sequenza (Higgsfield MAGI-2, `regista-video`), estratto in fotogrammi WebP
  desktop e mobile, motore a fotogrammi come sopra. Aspetto fotografico; rischio: l'AI deve tenere coerenti gli strati.
- **B · consigliata:** tastiera 3D procedurale in three.js (tasti, switch, piastra, circuito, scocca) con esploso guidato
  dallo scroll (base: `docs/gsap/113_exploded_view_scroll`). Pesa pochi KB e la stessa tastiera si ricolora dal vivo
  nel configuratore.
- Configuratore, suoni sintetizzati e test di battitura si riscrivono da zero in entrambi i casi.
