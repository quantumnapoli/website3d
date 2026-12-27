# SORDINA — Cuffie che spengono il rumore

## Prompt del committente (testuale, 24/12/2026)

> Secondo me hai fatto un buco nell'acqua. Questa roba deve essere effetto wow, non grafica anni '80. È quello del teatro, era figo il posto, ma graficamente nella UI va qualcosa del 2023.
>
> Noi ci dobbiamo distinguere per il design fighissimo: effetti minimal, fondi pieni, titoli super minimal. Se mi fai questa allegoria super impazzata non stiamo sposando il nostro progetto. Fanne tre completamente nuovi, avendo del design super minimal, figo, con oggetti magari in 3D con sfondi pieni.

## Dati

- **Brand**: Marchio di fantasia di cuffie con cancellazione del rumore. Nessun prezzo, premio, cliente o indirizzo.
- **Settore** (`sector`): `audio`
- **Frase che dice cos'è**: «Cuffie che spengono il rumore»

## Concept

- **Scena**: Ogni schermata ha un colore pieno (corallo, glicine, lime, poi quello scelto) e le cuffie prendono la stessa tinta: il cambio è un cerchio che si allarga e attraversa insieme pagina e oggetto. Scorrendo: apertura, primo piano, esploso con i nomi dei pezzi, colori, prova.
- **Gesto**: «Tieni premuto» (dito, mouse, barra spaziatrice): il suono vero di una strada si spegne, la linea si appiattisce, le cuffie si stringono. Il suono parte solo dopo il gesto e solo nella prima schermata.
- **Design**: un fondo pieno, un oggetto dello stesso colore, titoli piccoli, menu di sole parole. Niente allegorie, cornici, schede o decorazioni.
- **Font**: Host Grotesk variabile (OFL): grottesco asciutto, dal tono tecnico, che regge titoli leggeri.

## Tecnica

- `scena.js`: Three.js in tempo reale, luci da studio, ombra morbida di contatto, un materiale unico con maschera della parte colorabile; il passaggio di colore usa la stessa forma nel CSS e nello shader.
- `media/modello.glb` alleggerito e compresso (meshopt), texture webp da 2048 (desktop) e 1024 (telefono).
- Senza WebGL compare un'immagine ferma; con «riduci movimento» i passaggi sono immediati.

## Licenze (Envato Elements, progetto «Sordina»)

- Modello «Over-Ear Wireless Headphones, Black» (item 5cfd003a-e277-44fa-8e8d-8134111a8688, licenza 04eec0af-8b1c-48e3-87dc-cf3c52df3cf1)
- Suono «Busy City Street Traffic Loop» di FxProSound (item 6c8a2f73-9022-4a58-8111-688d00242a49, licenza 23f49ab6-27e9-47f6-82dc-711dc5d42f6c)

## Verifiche

- [x] `scripts/test-sites.mjs`
- [x] Schermate guardate a 1366×700, 1440×900 e 390×844; gesti, tastiera, movimento ridotto, senza WebGL
- [ ] Telefoni veri e Safari: non provati
