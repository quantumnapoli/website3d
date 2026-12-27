# TIMPANO, auricolari con una membrana di rame

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 11). La versione precedente, tutta in Three.js, era il pilota della Vol. 08 ed è nella storia di git.

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Tutto corre su una linea sola. È l'asse su cui si montano i pezzi, il suono che esce dall'auricolare, la nota da trascinare, il filo della bobina, il rumore che si spegne, la riga dove scrivi l'email.
Verde pieno su verde, rame, caratteri sottili e larghi. I titoli si allargano come una pelle che si tende.

**Il gesto**: «Fai suonare il rame». Trascini la linea, il disco suona e la sabbia si sposta fino a disegnare la figura di quella nota. La figura che lasci resta incisa sul coperchio della custodia, in fondo alla pagina.

| Sezione | Cosa succede |
|---|---|
| Cima | l'auricolare intero si apre negli otto pezzi, poi con lo scroll si rimontano. I nomi sono appesi alla linea e seguono i pezzi; mouse e dito la pizzicano e l'onda passa da un pezzo all'altro |
| Il disco | il video della sabbia che si raccoglie; poi il disco diventa vero, nella stessa prospettiva, e la camera sale fin sopra |
| Suona | nota, frequenza e figura cambiano mentre trascini; la manopola è attirata dalle note che danno un disegno pulito |
| Bobina | la linea entra nella foto e diventa il filo di rame |
| Rumore | quattro posti (bar, fermata, treno, letto): il bordo della foto è l'onda del rumore. Tieni premuto e si spegne, anche nelle orecchie |
| Tinte | il colore nuovo esce dalla bocca dell'auricolare come un'onda e vale per custodia e avviso |
| Custodia | il coperchio gira sulla sua cerniera |
| Pezzi | la fila da vicino, da trascinare: il pezzo vecchio cade e quello nuovo scende al suo posto |
| Domande | pagina di rame, la parola è scritta con la sabbia: il mouse la sposta, lei torna |
| Avviso | la tua custodia, nella tua tinta, con la tua nota incisa; la riga vibra a ogni lettera |

## Come è fatto

- `chladni.js`: figure calcolate davvero. Lastra circolare sottile a bordo libero, autovalori con le funzioni di Bessel, risposta somma dei modi smorzati. Autovalori confrontati con scipy: coincidono. La scala in hertz è scelta perché le note stiano in un campo gradevole; non descrive un disco reale.
- `sabbia.js`: 21 000 granelli (11 000 sul telefono) che saltano dove la lastra vibra e si fermano dove sta ferma. Una figura si forma in circa un secondo. Il disco è la foto, con riflessi che seguono la vibrazione.
- `suono.js`: la nota e i quattro rumori sono sintetizzati con WebAudio. Niente parte senza un gesto; «Suono acceso» lo spegne ovunque.
- Motore: `shared/engine/film/` (sequenze di fotogrammi e quadri WebGL2). Niente Three.js. Cinque canvas WebGL, creati quando servono.
- Media: elenco e job in `media/MEDIA.md`. I ritagli dei pezzi, le maschere della custodia e il fondo ricostruito sono ricavati da quelle foto, senza nuove generazioni.
- Carattere: Mona Sans (SIL OFL), un solo file variabile con larghezza e peso.
- Senza WebGL: foto al posto delle scene, e il gesto del rame resta (stesso calcolo, disegno piatto). Con movimento ridotto niente ingressi, dimostrazioni e cicli automatici.
- Da tastiera la nota si muove con le frecce; PagSu e PagGiù saltano da un disegno pulito all'altro.

## Dove mi sono staccato dalla scheda

- La membrana da vicino viene prima del gesto, non dopo: il video finisce sulla stessa figura da cui parte il disco vivo, e il passaggio non si vede.
- Aggiunte la bobina e la sezione dei pezzi da cambiare: la scheda chiedeva la cura in generale, così ha qualcosa da mostrare.
- Sul telefono la fila sta in piedi usando lo stesso video girato di 90°, invece della foto verticale `kvp`: così i pezzi si montano anche lì.
- La linea del rumore non entra nell'orecchio (attraversava i volti): è il bordo della foto.

## Checklist

- [x] Regola dei tre secondi: la frase si legge già durante il caricamento, il prodotto è subito sotto
- [x] Desktop (1280×620, 1440×900, 1920×1080), tablet in piedi, telefono (360×640, 390×844); mouse, tocco e tastiera
- [x] Movimento ridotto e pagina senza WebGL
- [x] Nessun dato inventato spacciato per vero; `noindex`; il modulo è una prova
- [x] Suono solo dopo un gesto, con il pulsante per spegnerlo
- [ ] Prova su telefoni veri e Safari, a orecchio con cuffie vere
