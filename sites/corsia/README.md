# CORSIA — Il trolley da cabina che giri con un dito

## Prompt del committente (testuale, 24/12/2026)

> Secondo me hai fatto un buco nell'acqua. Questa roba deve essere effetto wow, non grafica anni '80. È quello del teatro, era figo il posto, ma graficamente nella UI va qualcosa del 2023.
>
> Noi ci dobbiamo distinguere per il design fighissimo: effetti minimal, fondi pieni, titoli super minimal. Se mi fai questa allegoria super impazzata non stiamo sposando il nostro progetto. Fanne tre completamente nuovi, avendo del design super minimal, figo, con oggetti magari in 3D con sfondi pieni.

## Dati

- **Brand**: Marchio di fantasia di trolley da cabina. Le misure 55 × 40 × 23 cm sono un esempio. Nessun prezzo, premio, cliente o indirizzo.
- **Settore** (`sector`): `travel`
- **Frase che dice cos'è**: «Il trolley da cabina che giri con un dito»

## Concept

- **Scena**: Scorrimento orizzontale: cinque stanze, cinque colori. Il trolley resta in scena, si inclina e rotola; il confine fra due colori scorre su pagina e oggetto con lo stesso taglio netto. Stanze: apertura con maniglia che si abbassa, misure con le quote, valigia aperta a libro, ruote da vicino, ordine.
- **Gesto**: Trascini e il trolley gira con inerzia (anche con le frecce). Nell’ultima stanza scegli il colore e il taglio attraversa lo schermo.
- **Design**: un fondo pieno, un oggetto dello stesso colore, titoli piccoli, menu di sole parole. Niente allegorie, cornici, schede o decorazioni.
- **Font**: Rethink Sans variabile (OFL): tondo e compatto come il guscio.

## Tecnica

- `scena.js`: Three.js in tempo reale, luci da studio, ombra morbida di contatto, un materiale unico con maschera della parte colorabile; il passaggio di colore usa la stessa forma nel CSS e nello shader.
- `media/modello.glb` alleggerito e compresso (meshopt), texture webp da 2048 (desktop) e 1024 (telefono).
- Senza WebGL compare un'immagine ferma; con «riduci movimento» i passaggi sono immediati.

## Licenze (Envato Elements, progetto «Corsia»)

- Modello «Modern Hardshell Spinner Suitcase» (item f762b911-9a2f-48a3-affa-9f45e7bd76de, licenza 382c65b2-ef30-4a1a-9e46-5945b329d1ee)

## Verifiche

- [x] `scripts/test-sites.mjs`
- [x] Schermate guardate a 1366×700, 1440×900 e 390×844; gesti, tastiera, movimento ridotto, senza WebGL
- [ ] Telefoni veri e Safari: non provati
