# CERACHIARA, miele di quattro fiori

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 16).
Ricerca web del 24/12/2026 sul nome: nessun omonimo trovato nel settore. Non è una verifica nel registro dei marchi.

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

Prompt di partenza del sito (prima versione):

> APICOLTURA CERACHIARA (nome da verificare sul web prima di partire), mieli di fiori diversi, vendita e adozione di un'arnia. Scena forte: il miele che cola, denso e lucido, e attraversa la pagina diventando la transizione fra le sezioni; l'arnia che si apre telaio per telaio, i favi che si riempiono. Gesto: far colare il miele dal cucchiaio (tenendo premuto o inclinando), scegliendo il fiore: colore, densità e velocità cambiano. Evita il cliché giallo-nero, esagoni ovunque e api disegnate: palette e composizione tue. Niente promesse sulla salute.

## Concept

Luce, lentezza, trasparenza. Il miele scende davvero dentro la pagina: copre il titolo, lo piega, e dove è passato la pagina è cambiata.
Il racconto va all'indietro: dal cucchiaio al campo, al vasetto, alle mani, al favo, all'ape, all'arnia.
**Il gesto**: tieni premuto e muoviti su un campo, il suo miele cola dove passi. Piano si arriccia, veloce tira dritto.

| Sezione | Cosa succede |
|---|---|
| Cima | la colata (120 fotogrammi) avanza da sola e con lo scroll; il titolo sta dietro al filo e al cucchiaio |
| I quattro campi | una tenda di miele per ogni passaggio, del colore del campo che arriva; il titolo tramonta dietro colline e alberi; gesto «Tieni premuto e muoviti» |
| In vasetto | scegli il miele e quello nuovo sale nel vetro; dal bosco di sopra cola la melata |
| Mani | l'inquadratura passa sulla foto: il coltello, la centrifuga in fondo, poi tutta la scena |
| Favo | la luce dietro le celle segue il puntatore (sul telefono si muove da sola e segue il dito) |
| Ape | una foto ferma, che si allarga piano |
| L'arnia, Adotta | sale il telaino con le api (120 fotogrammi); le frasi sono dipinte sul legno, poi ci dipingi il tuo nome e scegli il colore |
| Un anno | trascini i mesi: la stessa foto passa dal gelo all'estate all'autunno |
| La tua cassetta | sei posti: aggiungi e togli vasetti, il riepilogo tiene conto dell'arnia adottata |
| Domande | sei risposte aperte accanto al filo che finisce nella pozza |

## Dove mi sono staccato dalla scheda

- «Fallo colare» non è una sezione a parte: si fa sui quattro campi, dove si capisce che ogni miele ha il suo colore.
- Il nome si dipinge sull'asse dell'arnia, non su una targhetta: la foto ha un legno perfetto per questo.
- Il coperchio che si alza non c'è: la ripresa buona comincia con l'arnia già aperta (vedi `media/MEDIA.md`). Il testo dice quello che si vede.
- Sul telefono l'apertura è una fotografia verticale animata nello shader: il video è orizzontale e tagliato avrebbe perso il cucchiaio.
- La quarta voce è un bosco e non un fiore: lo dice il testo del bosco, la frase d'apertura resta quella della scheda.

## Come è fatto

- `fluido.js`: il miele. Una pellicola viscosa simulata in GPU (la portata cresce col cubo dello spessore, la tensione superficiale fa labbro e
  gocce), poi l'aspetto: assorbimento per spessore e per miele, rifrazione della pagina dietro, riflessi. Il filo del gesto segue il modello
  geometrico di Brun, Audoly, Ribe, Eaves e Lister (2015): per questo fa i ricci. La maglia è fissa in pixel CSS, quindi corre uguale su ogni schermo.
- `main.js`: regia delle sezioni. I titoli sono testo vero nel DOM, misurati e dipinti in una texture perché il miele li possa piegare.
- Motore: `shared/engine/film/`. Cinque canvas WebGL2, creati solo quando servono. Niente Three.js. Se il computer è lento, la risoluzione del vetro cala.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 26,25.
- Ricavati dalle stesse foto, senza generare: `*-alta.webp` (tagli verticali, con il cielo allungato nei tre campi), `mensola-*.webp`, `mani-grande.webp`.
- Caratteri: Belleza e Ysabeau Office, entrambi SIL OFL, in `fonts/`.
- Senza WebGL restano foto e testi. Con movimento ridotto i passaggi sono dissolvenze e non parte niente da solo. Da tastiera: pulsante «Fai colare il
  miele», frecce per mesi, vasetti e colori.

## Dati

Sapori, usi e lavori del mese sono nozioni generali di apicoltura: vanno confermate dall'apicoltore. Prezzi, formati, indirizzo e termini
dell'adozione non ci sono e vanno forniti dal cliente. Nessuna promessa sulla salute. Il modulo non invia nulla.

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Desktop, tablet, telefono; mouse, tocco e tastiera (browser simulato)
- [x] Movimento ridotto, pagina senza WebGL, rete lenta
- [x] Metà ingresso delle sezioni accanto ai canvas: nessun rettangolo nero
- [x] Nessun errore in console, nessuno scorrimento orizzontale
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Fluidità su computer e telefoni veri, e Safari: qui il WebGL gira in software, la velocità non si può misurare

## File della prima versione

Non più usati, lasciati in cartella: `miele.js`, `dati.js` e i media elencati qui sotto. Le licenze Envato restano valide per quei file
(progetto «Apicoltura Cerachiara», 24/12/2026).

`media/`: `arnia/`, `arnia-*.webp`, `colata.mp4`, `colata.jpg`, `cucchiaio*.webp`, `fermo*.webp`, `telaio-*.webp`, `vaso-*.webp`, `trifoglio.webp`,
`lavanda.webp`, `favo.webp`, `fiordaliso.webp`, `foglia.webp`, `margherite.webp`, `ordine.webp`.

Della nuova serie restano inutilizzati `mani-alta.webp` (taglio di prova, scartato) e le misure per telefono `apiario-p`, `c-*-p`, `favo-macro-p`,
`mani-p`, `telaino-p`: al loro posto si usano i tagli verticali.

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Video | Golden Liquid Pouring in a Clean Abstract Pattern, vkasporsky | https://app.envato.com/stock-video/64a10015-ed43-41d7-93d7-30855c9b5b49 | efaad58f-fc95-462c-8c8a-8b62dc1e5c76 |
| Foto | Drizzling Honey over Wooden Spoon with Golden Liquid, natika | https://app.envato.com/photos/60a1f5a3-0c8a-455a-b702-b4cf8ab4f9f9 | 6476509d-e634-4808-be10-9a6f3c530d9f |
| Foto | Wildflower Arrangement Isolated on White Background, africaimages | https://app.envato.com/photos/28e1f7ad-6721-432e-9785-c6f699f3aa10 | 2474de05-554c-4b93-9fad-2952e692c399 |
| Foto | Honeycomb on Wooden Frame with Honey Filling Cells, magone | https://app.envato.com/photos/4fe97987-64a2-481a-b945-9f2ed10c2193 | 060825ed-1961-4e78-a6b3-5e848073d5cc |
