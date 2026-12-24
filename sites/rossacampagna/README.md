# ROSSACAMPAGNA

- **Slug**: `rossacampagna` · **Settore**: `food` · **Collezione**: V6
- **Marchio di fantasia.** Due ricerche web su «Rossacampagna»: nessun produttore di conserve trovato con questo nome (non è una verifica di marchio registrato).

## Prompt del progetto (testuale)

> ROSSACAMPAGNA (nome da verificare sul web prima di partire), conserve di pomodoro: passata, pelati, datterini, concentrato. Scena forte: pomodori veri che cadono e si tuffano, si schiacciano, diventano passata che sale nella bottiglia o nel barattolo; il rosso riempie lo schermo e porta alla sezione dopo. Gesto: schiacciare i pomodori (clic, tocco o tastiera) finché il barattolo è pieno. Confezioni renderizzate con etichetta disegnata bene. Fresco e grafico, niente nonna, tovaglia a quadri o cassetta di legno.

## Concept

La bottiglia sta al centro e divide il nome in due: «Rossa» e «campagna». Intorno, pomodori veri su più piani. Scorrendo i pomodori cadono,
il rosso sale e copre lo schermo, un pomodoro si tuffa; poi l'inquadratura si allarga e tutto quel rosso era dentro la bottiglia, che si riempie
fino al collo, prende tappo ed etichetta. Seguono le conserve, un campo di colore dopo l'altro con il bordo tondo.

- **Ripresa vera per il liquido, render per gli oggetti.** Tuffo e pomodori sono riprese e foto; bottiglia, vaso, latta e tubetto sono modellati
  in Cycles con etichette disegnate da zero (`etichette.mjs`). Livello nel vetro: due render identici, vuoto e pieno, tagliati alla quota giusta.
- **Etichette**: il pomodoro ridotto a forma piena. Un disco per la passata, tre ovali per i pelati, tanti ovali piccoli per i datterini, cerchi
  che si stringono per il concentrato.
- **Tipografia**: Outfit (OFL), pesi 400 e 500 nella pagina. Scelto perché o, a, c, g, p sono cerchi, come i pomodori e come le etichette.
- **Colori**: fondo `#c6ebce`, testo `#0b3a26`, accento `#dc2c16`; campi `#ffc928`, `#a9d8f0`.
- **Pulsanti**: un pomodoro rosso con la freccia accanto al testo. Menu: voci distribuite su tutta la larghezza, senza contenitore.
- **Passaggi fra sezioni**: rosso che sale, zoom fuori dalla bottiglia, campi tondi, colature, arco, onda con pomodori a galla.

## File

| File | Cosa fa |
|---|---|
| `main.js` | regia: percorso, gesto, stagione, cucina, negozi, finale |
| `vetro.js` | livello del liquido nel vetro e lettore di sequenze |
| `dati.js` | conserve, piatti e abbinamenti |
| `media/g`, `media/p` | 62 fotogrammi del tuffo, schermo grande (1408×792) e telefono (720×1152) |
| `media/b` | bottiglia in 18 pose, mezzo giro (l'etichetta si ripete) |
| `media/pom` | pomodori, datterini, basilico e gocce scontornati |

Script di render e lavorazione: `scripts/v6-render/rossacampagna/`.

## Fonti

Lette solo nelle pagine dei risultati di ricerca (i siti non erano raggiungibili da questo ambiente), per lessico, formati e sezioni:
https://www.gamberorosso.it/prodotti/conserve-confetture/passata-di-pomodoro-artigianale-2/ ·
https://www.gamberorosso.it/prodotti/conserve-confetture/fior-di-passata/ ·
https://www.gamberorosso.it/prodotti/conserve-confetture/pomilia-pomodori-pelati-2026/ ·
https://www.linkiesta.it/2025/08/dentro-ai-campi-delle-conserve-di-pomodoro/ ·
https://www.greenme.it/tag/passata-di-pomodoro/

## Licenze Envato (progetto «Rossacampagna»)

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Video | Tomato Drops Into Tomato Juice With a Splash, slowmotiongli | https://app.envato.com/stock-video/f3e904f8-9792-43d3-ae2a-8b66c1149a05 | a1d8359c-822c-49ce-bbfc-ff8e2739b04c |
| Foto | Ripe Tomatoes, Sliced and Whole, On White Background, xamtiw | https://app.envato.com/photos/16d5809d-8385-4d60-a897-ac75f860485c | 967327ba-7275-46c8-9242-429a7acfd282 |
| Foto | Tomato Splash with Basil Leaves on White Background, Tania232323 | https://app.envato.com/photos/b0895dbe-9d96-4769-8400-762cff64e286 | f78edbf1-bb76-4245-bf82-3a33ed6c456b |
| Foto | Three Red Plum Tomatoes on a White Background, photolime | https://app.envato.com/photos/e94dfc58-f96d-4f43-bf0c-7efeda4f243d | cff54653-7c32-4324-8c66-f24dadec538b |

**Ritocchi**: ripresa ricolorata verso un rosso più acceso e rifilata; foto scontornate, sagome ripulite; il pomodoro verde e quello arancione della
sezione «Dal campo» sono lo stesso pomodoro rosso ricolorato. `scripts/check-video.sh` sulla ripresa: piano sequenza, nessun taglio. Nessuna persona ritratta.

## Dati

Conserve, ingredienti, formati, cartoni, lavorazione e abbinamenti sono esempi. Indirizzo, contatti e orari non ci sono: vanno forniti dal cliente.
Prima di vendere davvero servono le etichette di legge (origine, lotto, valori nutrizionali), che qui non compaiono. Il modulo non invia nulla. `noindex`.

## Checklist

- [x] Prima schermata: nome, cosa vende, bottiglia grande, pomodori su più piani
- [x] Sequenza di 62 fotogrammi sempre in avanti, poi bottiglia che si riempie
- [x] Gesto con mouse, tocco e tastiera
- [x] Movimento ridotto: pagina completa con immagini ferme
- [x] Nessuno scorrimento orizzontale a 1440, 1366, 1920, 820 e 390
- [ ] Prova su telefoni veri
