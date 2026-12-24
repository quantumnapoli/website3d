# Coltelleria Filotagliente (cartella e slug: `filotagliente`)

Sito n. 15 della Vol. 06. Settore: coltelli da cucina (vendita, affilatura, riparazione, serie su misura). Brand di fantasia, sito dimostrativo, `noindex`.

## Prompt ricevuto (testuale)

> Leggi per intero /tmp/claude-0/s/628897985262/scratchpad/v6/brief.md (compresi gli aggiornamenti in fondo) e seguilo. Il tuo sito è il n. 15: slug `filotagliente`, i coltelli da cucina (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: coltello da cucina di profilo ad alta definizione, verdure tagliate, affilatura su pietra o forgia). Scena forte: la lama vera attraversa lo schermo e taglia davvero la pagina e le verdure, le due metà si aprono e scoprono la sezione dopo. Gesto: tiri tu il taglio con mouse o dito (tastiera: tasto o frecce) e la verdura si divide esattamente dove hai passato la lama, con fette che cadono. Sezioni concrete: quale coltello per cosa (cuoco, spelucchino, pane, filetto, santoku), come si fa una lama, acciai e manici, affilatura e riparazione, cura (niente lavastoviglie, tagliere giusto), coltelli su misura per ristoranti, bottega, contatti dimostrativi. Tono di cucina, mai armi, mai violenza: niente sangue, niente lama puntata verso persone. Colori vivi di verdura, moderno: niente nero e fuoco da fabbro cupo. Il committente detesta tutto ciò che sembra 3D da Blender o illustrazione in rilievo: se un oggetto non sembra vero, usa la foto. Caratteri da evitare perché già usati: Livvic, Quicksand, Rubik, Mona Sans, Poppins, Albert Sans. Rispondi in italiano con il rapporto finale richiesto.

## Nome

Una ricerca web su «Filotagliente» e coltelleria non ha trovato omonimi nel settore. Non è una verifica sui marchi registrati.

## Concept

La pagina si taglia come una verdura. Coltelli, ortaggi e fette sono fotografie scontornate; nessun modello 3D.

1. **Apertura**: il coltello attraversa lo schermo, divide il nome e il peperone, poi resta sospeso in alto. Con lo scroll ripassa e la pagina si apre in due.
2. **Adesso taglia tu**: cetriolo, carota, peperone, cipolla. Mouse: si trascina attraverso la verdura. Dito: da un lato all'altro (lo scorrimento verticale resta libero). Tastiera: frecce per spostare il coltello, spazio per tagliare. C'è anche il pulsante «Taglia una fetta».
3. **Quale coltello per cosa**: cinque coltelli su una barra, tutti fotografati (il santoku è stato tolto perché nella foto non c’è).
4. **Dalla barra d'acciaio alla lama**: una carota larga come lo schermo si taglia e scopre sei passaggi.
5. **Acciai e manici**, **affilatura e riparazione** (ripresa legata allo scroll, bordo a denti con coltello da pane che lo percorre), **cura**, **ristoranti** (lunghezza e numero dei coltelli), **bottega** e modulo di prova.

Con `prefers-reduced-motion` la pagina è completa, senza blocchi né scrub, e le verdure si tagliano lo stesso. Per provarla: `?fermo`. Con `?pronto` si salta l'animazione d'ingresso.

## Stile

Fondo giallo peperone `#ffc61a`, testo verde buccia `#10381f`, accento lattuga `#d5ee8c`; ravanello `#ffb9c6`, carota `#ff7a1a`, cipolla `#6d1440`. Un solo carattere, **Commissioner** (OFL, `fonts/`) con l'asse FLAR al massimo: le aste si allargano e finiscono di taglio, come una lama. Pulsanti, menu ed etichette hanno il profilo di una lama.

## Licenze Envato (progetto «Coltelleria Filotagliente»)

| Titolo | Autore | Pagina | Licenza |
|---|---|---|---|
| Assortment of Kitchen Knives with Wooden Handles (foto) | jirkaejc | https://app.envato.com/photos/291bd37d-eda8-48cb-8620-d69afdc381b9 | 9c652bff-a6db-4d2c-9c6e-107144ef8693 |
| Fresh Colorful Vegetables Isolated on White Background (foto) | ndanko | https://app.envato.com/photos/217060ff-0d83-4623-a906-356893e0673a | 9351178b-e18e-4d9d-b663-beeadfc99837 |
| Fresh Vegetable Cross Sections on White Background (foto) | baibaz | https://app.envato.com/photos/c3694199-cd1a-480b-9135-9c28d1adaa33 | 5a42afc5-73bd-4b41-a4b8-aa599415de4c |
| Slicing Fresh Cucumber on Cutting Board Close Up (video) | TheStockStudio | https://app.envato.com/stock-video/3030a95b-28ed-4bae-98fb-e39ab936338e | 54f9265e-c856-46e1-99b4-593f0031987e |
| Man Sharpening a Knife in a Modern Kitchen (video) | provokatorx3 | https://app.envato.com/stock-video/fbe48d24-74df-4d28-8ae8-9fecd86c7e08 | ac0ea403-7f82-4237-9270-8ebd0bff2f40 |

## Ritocchi

- Coltelli e verdure scontornati dalle foto; punte e talloni dei coltelli rifiniti a mano, toni dell'acciaio corretti dove la foto era sovraesposta.
- La barra e la lama in lavorazione usano la superficie dell'acciaio della stessa foto, con un velo di colore per il calore.
- L'interno delle verdure tagliate viene dalla foto delle sezioni: non è l'interno di quel preciso ortaggio.
- Riprese accorciate (13 s dal secondo 8; primi 4,6 s), senza audio; entrambe in piano sequenza secondo `scripts/check-video.sh`. Nessun ritocco alla persona.

## Fonti per il lessico

Consultati solo i riassunti dei risultati di ricerca, senza riprendere testi o nomi: victorinox.com, zwilling.com, yeppon.it, qualescegliere.it, linkiesta.it.

## File

- `index.html`, `style.css`, `dati.js` (coltelli, acciai, profilo della lama), `tagliere.js` (taglio delle verdure), `fucina.js` (dalla barra alla lama), `main.js` (scroll, passaggi, moduli).
- `media/`, `fonts/`, `_shared/` (copia generata). Script delle immagini: `scripts/v6-render/filotagliente/`.

## Da completare per un cliente vero

- Indirizzo, telefono, orari e modulo sono dimostrativi: il modulo non invia nulla.
- Foto dei coltelli reali. Il «da filetto» in foto è un coltello stretto da affettare.
- Specie dei legni, tipi di acciaio, misure e servizi vanno confermati dalla coltelleria.
