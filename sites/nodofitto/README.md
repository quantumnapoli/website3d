# NODOFITTO TAPPETI — Il tappeto che si srotola, si pettina e si riannoda

## Prompt del progetto

Incarico ricevuto (testuale):

> Il tuo sito è il n. 26: slug `nodofitto`, i tappeti annodati a mano (nome completo, scena e gesto di partenza in docs/COLLECTION-VOL6.md; nome da verificare sul web prima di partire). Nessun render finale: la coda è piena. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: tappeto colorato moderno dall'alto ad alta definizione, mani al telaio, stanza vera col tappeto) e WebGL per il tappeto: pelo vero che si piega, tessuto che si srotola. Scena forte: il tappeto si srotola con lo scroll e riempie lo schermo, poi la vista entra nel pelo fino ai singoli nodi, e i nodi si riaprono nel disegno successivo. Gesto: pettini il pelo con mouse o dito (cambia verso e luce), e annodi tu un piccolo disegno scegliendo i fili (tastiera compresa). Sezioni concrete: tappeti annodati, tessuti piatti, su misura per case e hotel, lane e colori, quale misura per la stanza (con pianta), come si annoda, lavaggio e riparazione, prova a casa, negozio, contatti dimostrativi. Moderno e coloratissimo: niente look da tappeto persiano antico, bordeaux e oro. Il committente detesta tutto ciò che sembra 3D da Blender o illustrazione in rilievo: se un oggetto non sembra vero, usa la foto. I testi non devono mai sovrapporsi tra loro né finire illeggibili sopra le immagini durante i passaggi di scroll, menu compreso: controlla i momenti intermedi, non solo le pose. Caratteri da evitare perché già usati: Livvic, Quicksand, Rubik, Mona Sans, Poppins, Albert Sans, Blinker, M PLUS Rounded, Commissioner.

La riga di partenza della collezione è in `docs/COLLECTION-VOL6.md`, n. 26.

## Dati del progetto

- **Brand**: Nodofitto Tappeti, negozio di fantasia. Ricerca web del nome («Nodofitto», «Nodo Fitto» tappeti): nessun omonimo trovato nel settore.
- **Settore** (`sector`): `home`
- **Sito ufficiale**: nessuno
- **Pubblico / obiettivo**: chi arreda casa, architetti e alberghi; far venire voglia di toccare un tappeto e chiedere una prova.
- **Dati non inventati**: niente prezzi, premi, clienti, indirizzi, anni o certificazioni. Misure e servizi sono esempi e il piè di pagina lo dice.

## Concept

- **Idea portante**: tutto è fatto di nodi. Un solo tappeto fa da insegna, da scena e da cambio pagina.
- **Prodotto eroe**: tappeto in WebGL 2 scritto apposta (`pelo.js`, senza librerie): un nodo = un ciuffo di fibre attraversato raggio per raggio, luce che dipende dal verso del pelo, rovescio tessuto, rotolo a spirale, frange. Da lontano il chiaroscuro viene da una foto vera di pelo (`media/pelo.jpg`).
- **Scroll**: si srotola e spinge via il testo, riempie lo schermo, si scende fra i nodi, la lana cambia nodo per nodo in «Ritagli», si pettina, si riscende e diventa «Soli», si torna su con il pavimento rosa della sezione dopo.
- **Gesti**: pettinare (mouse, dito, frecce, due pulsanti); annodare su un telaio di 24 × 12 nodi (12 × 12 su telefono) con otto fili, poi stendere il tappeto finito; pianta della stanza che calcola la misura; prima e dopo della riparazione; lane da abbinare.
- **Passaggi**: strisce di lana che salgono, tappeto arrotolato che stende la foto e la pagina blu, gomitolo che srotola il filo, ordito che si chiude, frange, nodi che riempiono il colore dopo.
- **Palette e font**: giallo #ffc914, notte #17224a, rosa #ff8fb8, arancio #ff7a1a, blu #1f4fc4, menta #8fdcc0, latte #f3eee2. Figtree 400 e 600 (OFL, `fonts/OFL.txt`): forme tonde e semplici che restano leggibili anche ridotte a una griglia di nodi, infatti è lo stesso carattere annodato nel tappeto.
- **Call to action**: «Guarda i tappeti», «Annodane uno tu», «Chiedi una prova» (porta al modulo dimostrativo).

## Foto e riprese (Envato, progetto «Nodofitto Tappeti»)

| file | titolo e autore | link | licenza |
|---|---|---|---|
| `nodi.mp4`, `nodi.jpg` | Woman Weaving Traditional Carpet on Loom Close Up, towfiqu_barbhuyia | https://app.envato.com/stock-video/37e72917-8872-42bc-8933-d13c0c041f6d | c2f8ab5b-dd5e-40e9-8b32-f5158c0ed5f0 |
| `telaio.mp4`, `telaio.jpg` | Adult Weaving Colorful Rug on Loom, CineMorph | https://app.envato.com/stock-video/c1f3530f-2700-4d3e-8b14-4424535a7c57 | b78ff229-b413-4fbe-8fab-5b34625389e2 |
| `stanza.webp`, `stanza-m.webp` | Bright Living Room with Colorful Rug and Couch, Visual__Production | https://app.envato.com/photos/19255705-1d87-4493-ab0c-e3692dc56595 | 5dec88c7-1df3-4264-99f9-7d07bf06d88e |
| `lane.webp`, `gomitolo-*.webp` | Colorful Yarn Balls on White Background for Crafts, StudioPeace | https://app.envato.com/photos/2c181d96-b144-43c0-a884-df1c3f6fbddf | 64740afc-afef-4a9a-8b56-27a03cf923ab |
| `angolo.webp`, `pelo.jpg` | Colorful Striped Rug Displayed on Wood Floor, africaimages | https://app.envato.com/photos/ce6ffd01-35bc-44fd-a2af-f22f70186e24 | 75dc8802-d5b4-4b8d-9a83-d6494731c64b |

I video sono tagliati, inquadrati più stretti e compressi, senza audio; `scripts/check-video.sh`: piano sequenza OK per entrambi. Nessuna generazione con l'AI, nessuna musica.
I disegni dei tappeti, i campioni, i rotoli e il «prima e dopo» sono prodotti dal motore del sito (`scripts/v6-render/nodofitto/`).

## Fonti consultate

Lette come riassunti dei risultati di ricerca, non pagina per pagina; i nomi non compaiono nel sito.

- Misure: idealista.it (news 453953), immobiliare.it (tappeto sotto il tavolo), diotti.com (come posizionare il tappeto), cosedicasa.com. Regole usate: 60–80 cm oltre il tavolo, circa 20 cm oltre il divano, letto matrimoniale da 160 × 230 in su.
- Tecnica: rubelli.com, «I tappeti e le varie tecniche di produzione» (ordito, trama, nodo, file battute).
- Settore: diotti.com, catalogo Moret.
- Su lavaggio, riparazione e prova a casa non c'è una fonte: testi generici, da confermare se il sito servisse a un'azienda vera.

## Checklist

- [x] Scena WebGL narrativa con movimento di camera (motore proprio al posto di Three.js)
- [x] Parallasse su più piani: tappeto, gomitoli, testo, tappeti piatti, foto
- [x] Metamorfosi: i nodi passano da un disegno all'altro
- [x] Sezione fissata, passaggi nati dal prodotto, gesti con mouse, tocco e tastiera
- [x] Movimento ridotto e assenza di WebGL 2: pagina intera con immagini ferme
- [x] Peso circa 6 MB, immagini entro 400 KB, nessun errore in console, nessun 404
- [x] Schermate a 1440, 1366, 1920, 820, 390 e 360 controllate, momenti intermedi compresi
- [ ] Fluidità su scheda grafica vera e telefono vero: non misurata (qui c'è solo un disegnatore software). Il motore abbassa da solo la nitidezza se il computer fatica.
- Video scroll-driven: non previsto, il protagonista è il tappeto in tempo reale.

## Stato e note

- Stato: pronto per la revisione; non è in `sites.json` (lo aggiunge chi coordina).
- Autovalutazione: l'apertura e la discesa fra i nodi sono i punti forti; la ripresa delle mani usa lana bianca su ordito bianco ed è la parte meno colorata.
- `?q=1` fissa la nitidezza, `?subito` salta l'animazione d'ingresso, `?fermo` mostra la versione ferma.
