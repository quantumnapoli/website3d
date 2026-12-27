# VOLTASTELLA, planetario

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 19).
**Settore**: planetario. **Categoria per l'indice**: `culture`.

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

Prompt della prima versione (Vol. 06), ancora valido per il tema:

> Il tuo sito è il n. 36: slug `voltastella`, PLANETARIO VOLTASTELLA, planetario con spettacoli, visite per scuole e serate al telescopio.
> Scena forte: la cupola si apre e ci si trova seduti sotto un cielo vero: stelle in posizione, magnitudine e colore reali, Via Lattea credibile,
> pianeti da immagini vere di pubblico dominio NASA se raggiungibili o foto Envato. Con lo scroll la notte gira dal tramonto all'alba e si viaggia
> fino a un pianeta. Gesto: unire le stelle per disegnare la costellazione, che si rivela con il suo nome e la sua storia in due righe.
> Qui il cielo si disegna in canvas/WebGL dal codice: niente fotogrammi Cycles, salvo al massimo 4 immagini fisse. Con WebGL assente deve
> restare una pagina completa. Evita il cliché viola-neon da spazio.

Nome cercato sul web il 24/12/2026 (due ricerche): nessun planetario omonimo trovato. Non è una verifica nel registro dei marchi.

## Concept

Sei seduto in sala, le luci sono accese, la gente si sistema. Il titolo è proiettato sul soffitto e segue la curva della cupola.
**Il gesto**: spegni le luci con la rotella. Il soffitto diventa il cielo vero di stasera, lo giri con la mano, poi alzi la testa e unisci le stelle.

Tinte: intonaco illuminato, nero petrolio, ottone, il tramonto delle foto. Impaginazione simmetrica come una cupola: il nome sta al centro della testata,
la costellazione sull'asse, le parole ai lati. Carattere: Jost, quello delle carte del cielo.

| Sezione | Cosa succede |
|---|---|
| La sala | luci accese, «Planetario» sul soffitto in prospettiva; la rotella spegne le luci e le stelle escono dalla più luminosa alla più debole |
| La volta | si trascina il cielo; si scelgono città, giorno e ora. «Prova la notte in cui sei nato» |
| Unisci | lo sguardo sale, la sala sparisce; si uniscono le stelle col dito, col mouse o da tastiera; 23 figure, in elenco solo quelle sopra l'orizzonte adesso |
| La notte gira | otto ore in uno scroll: ogni stella lascia la sua scia intorno alla Polare, l'orologio avanza |
| Il proiettore | si accende dalla lente verso l'esterno |
| Luna e Giove | uno zoom solo, nella stessa scala vera: la Luna riempie lo schermo, poi diventa un puntino accanto a Giove (41 volte più largo) |
| Anelli di Saturno | volo comandato dallo scroll; rallenta quando gli anelli sono di taglio, perché lì si capisce quanto sono sottili |
| Scuole | si riaccendono le luci: tre programmi per età |
| Telescopio | si entra nell'oculare e si mette a fuoco con la ghiera; sfocato si vede quello che vide Galileo |
| Prima di venire | le cose da sapere, come titoli di coda: parola e frase si incontrano sull'asse |
| Prenota | per cosa vieni e una email (modulo di prova) |

## Come è fatto

- `volta.js`: il cielo, WebGL2 senza librerie. La camera della foto è stata ricostruita (posizione, inclinazione, focale), quindi stelle, scritta e Via Lattea
  stanno sulla curva vera del soffitto. `media/maschera-*.webp` dice dov'è il soffitto e ritaglia il proiettore.
- `astro.js`: tempo siderale, precessione, Sole, Luna con parallasse, pianeti. `dati/stelle.bin`: 37.979 stelle. `dati/costellazioni.js`: 23 figure e gli oggetti con un nome.
- `main.js` regia, `dati.js` testi, `style.css`. Motore condiviso: `shared/engine/film/` (fotogrammi di Saturno, quadro dell'oculare).
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 27,5.
- `?pieno` nell'indirizzo toglie la riduzione automatica della risoluzione (serve per gli scatti di prova).

### Scelte diverse dalla scheda

- Il video `media/cupola/` non è usato: il passaggio dalla sala al cielo si fa in WebGL, così il cielo che esce è quello vero e si può fermare e girare.
- `sala-buio` serve solo alla poltrona al buio e alla pagina senza WebGL: la Via Lattea della foto è inventata, quindi con WebGL non si vede.
- Notte petrolio invece dell'indaco `#070B16`: Veglia è già notturno e blu.

### Quanto è vero il cielo

- Confronto con astropy su quattro momenti (Roma 27/12/2026, Milano 15/7/2027, Catania 3/6/1984, Palermo 10/2/1950): stelle entro 0,01°, Sole 0,01°, pianeti 0,07°, Luna 0,10°.
- Costellazioni agganciate al catalogo entro 0,002°; 18 stelle principali ricontrollate su coordinate note.
- Il panorama ESO della Via Lattea è ruotato di 3,9° rispetto alle coordinate galattiche: misurato su nove oggetti (Pleiadi, Orione, Andromeda, Nubi di Magellano...) e corretto. Scarto medio 0,2°, massimo 0,4°.
- Semplificazioni: Luna ingrandita (ha la fase giusta), pianeti con luminosità media, nessuna rifrazione, scala di Luna e Giove vera ma distanza fra i due no.
- Se di giorno fuori c'è luce, si apre sul cielo delle 21:30. La posizione si chiede solo scegliendo «Dove sono io» e non lascia il browser.

## Fonti e licenze

| Cosa | Fonte | Licenza |
|---|---|---|
| Stelle e figure | HYG Database 4.1, D. Nash, github.com/astronexus/HYG-Database | CC BY-SA 4.0: vale anche per `dati/stelle.bin` e `dati/costellazioni.js` |
| Via Lattea | «ESO - Milky Way.jpg», ESO/S. Brunier, Wikimedia Commons; stelle filtrate, tinta rielaborata | CC BY 4.0 (attribuzione nel piede) |
| Luna, Giove, Saturno | immagini **generate** a partire da riferimenti NASA (Giove: NASA, ESA, A. Simon, CC BY 3.0) | non sono fotografie; attribuzione dei riferimenti nel piede |
| Carattere Jost | `fonts/OFL.txt` | SIL OFL 1.1 |

Spettacoli, durate, età, orari e regole sono inventati e dichiarati nel piede. Il modulo non invia nulla.

## Checklist

- [x] Regola dei tre secondi: «Planetario» e la sala nella prima schermata
- [x] Desktop, tablet, telefono dritto e coricato, 1920×950; mouse, tocco e tastiera
- [x] Movimento ridotto; pagina senza WebGL; rete lenta (si entra dopo 4 s con foto e titolo); dati del cielo che non arrivano
- [x] Contrasto misurato sui pixel sotto i testi (desktop): tutto sopra 4,5:1, salvo «Procione» sulla Via Lattea (4,4, ha un alone scuro)
- [x] Nessun errore, nessuna risorsa mancante, nessuno scorrimento orizzontale; `noindex`; modulo di prova
- [ ] Fluidità su dispositivi veri: qui la scheda video è simulata. Il lavoro del processore è sotto i 2 ms per fotogramma; se i fotogrammi rallentano la risoluzione scende da sola
- [ ] Safari e telefoni veri
- [ ] Geolocalizzazione e calendario nativo su telefono: provati solo i campi, non le finestre di sistema
