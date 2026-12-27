# TINTAUNITA — Sneaker di tela di un colore solo

## Prompt del committente (testuale, 24/12/2026)

> Secondo me hai fatto un buco nell'acqua. Questa roba deve essere effetto wow, non grafica anni '80. È quello del teatro, era figo il posto, ma graficamente nella UI va qualcosa del 2023.
>
> Noi ci dobbiamo distinguere per il design fighissimo: effetti minimal, fondi pieni, titoli super minimal. Se mi fai questa allegoria super impazzata non stiamo sposando il nostro progetto. Fanne tre completamente nuovi, avendo del design super minimal, figo, con oggetti magari in 3D con sfondi pieni.

## Dati

- **Brand**: Marchio di fantasia di sneaker di tela tinte in un colore solo, suola e lacci compresi. Nessun prezzo, premio, cliente o indirizzo.
- **Settore** (`sector`): `shoes`
- **Frase che dice cos'è**: «Sneaker di tela di un colore solo»

## Concept

- **Scena**: Una scarpa grande al centro, titolo piccolo sopra, una linea sotto. Finché nessuno tocca la linea ogni sezione porta la sua tinta. Scorrendo: apertura, tela da vicino, scarpa smontata in cinque strati, il paio con il numero.
- **Gesto**: Trascini sulla linea (o frecce): dieci tinte sfumate in OKLab, senza grigi in mezzo; la scarpa ruota con la spinta.
- **Design**: un fondo pieno, un oggetto dello stesso colore, titoli piccoli, menu di sole parole. Niente allegorie, cornici, schede o decorazioni.
- **Font**: Wix Madefor Display variabile (OFL): morbido, largo, tutto minuscolo nel marchio.

## Tecnica

- `scena.js`: Three.js in tempo reale, luci da studio, ombra morbida di contatto, un materiale unico con maschera della parte colorabile; il passaggio di colore usa la stessa forma nel CSS e nello shader.
- `media/modello.glb` alleggerito e compresso (meshopt), texture webp da 2048 (desktop) e 1024 (telefono).
- Senza WebGL compare un'immagine ferma; con «riduci movimento» i passaggi sono immediati.

## Licenze (Envato Elements, progetto «Tintaunita»)

- Modello «Low-Top White Canvas Sneakers» (item bfb20c5c-0fe9-468f-b837-1db3495ab2a0, licenza 80214afa-f035-42c8-98d8-94b93e6a5170)

## Verifiche

- [x] `scripts/test-sites.mjs`
- [x] Schermate guardate a 1366×700, 1440×900 e 390×844; gesti, tastiera, movimento ridotto, senza WebGL
- [ ] Telefoni veri e Safari: non provati
