# PADEL QUATTROPARETI (`quattropareti`)

Collection Vol. 06, n. 5. Settore: sport, club di padel. Marchio di fantasia.

## Prompt del committente (testuale, 23/12/2026)

> Prendi i migliori 50 siti di questi template e riproducili prendendo grande ispirazione. l'obiettivo è ingrandire la nostra selezione di siti prefatti.

> ma quelli devono essere d'ispirazione, non uguali, assolutamente

> No, già ce l'abbiamo. Fai tutti i nomi, fai tutti quelli nuovi: piscine, gioielli, birrificio, serramenti, padel. Vai, falli tutti e 36.

Riga della tabella (`docs/COLLECTION-VOL6.md`): «Club di padel. Il campo si monta: tappeto, vetri, rete, luci. Colpisce la palla, che rimbalza sulle pareti».

## Nome

«Quattropareti» cercato sul web il 23/12/2026: nessun club di padel con questo nome. Esistono club con nomi vicini ma diversi
(«Padel Quattro» in Texas, «Quattro Club» in Arabia Saudita, «Quattro Pádel & Pickleball» in Guatemala). Non è una verifica nel registro dei marchi.

## Concept

- **Apertura**: racchetta in carbonio enorme e palla di feltro, sospese su più piani. Frase: «Campi da padel da prenotare a ore, lezioni con il maestro e tornei a coppie per ogni livello.»
- **Scena forte**: il campo cresce da terra come un modello da vetrina (fondo, tappeto, sabbia, acciaio, vetri, rete, fari) con le quote in metri; poi si fa sera, si accendono i fari e si scende dentro, all'altezza della palla. Sempre in avanti.
- **Gesto**: si sceglie il punto e si colpisce. La palla rimbalza davvero su tappeto, vetro, griglia e rete; il sito dice se il colpo è buono e perché («prima il tappeto, poi il vetro»). Se è buono, la palla torna indietro, riempie lo schermo di giallo e apre la prenotazione. Chi scorre senza giocare ottiene lo stesso passaggio.
- **Sezioni**: partite a quattro (vedi sotto; dalle 18 i mini campi sono di sera), lezioni, tornei (il tabellone è disegnato con le righe di un campo, la finale è sulla rete), il club (le due metà della foto si incontrano e si danno la mano), contatti.
- **Carattere**: Urbanist (OFL), perché le sue «o» sono cerchi quasi perfetti, come la palla.
- **Colori**: cielo `#a9dafa`, inchiostro `#0a1b3d`, palla `#dfec2f`, tappeto `#0a5bd0`, sera `#0c2a70`.

## Partite a quattro (28/12/2026)

Richiesta del committente (testuale):

> Allora, prendi il sito del padel e dobbiamo fare le modifiche alla parte di prenotazione. L'idea è farlo funzionare proprio nella maniera di cui hanno bisogno i giocatori: io vado all'interno di quella schermata, clicco, e vedo se c'è disponibilità di un posto, 2 posti, 3 posti o 4 posti. Non prenoto e basta.
> Quindi mi devi creare anche questa funzionalità. Mi devi dare la possibilità di fare un account, o comunque di far arrivare una notifica e così via. Però sistemami bene la parte delle prenotazioni, perché mi dice che per i campi che hanno L'intenzione di avere un proprio sito di prenotazione potrebbe essere quella di creare un bel sistema per il matching di comunità: quando si apre esce la foto con un nome, la posizione e se si è destri o mancini.

Cosa fa:

- Per ogni giorno (7), orario (10, da 90 minuti) e campo (3): quanti dei 4 posti sono liberi, con filtro «1, 2, 3 o 4 posti» e «solo il mio livello».
- Toccando una partita: il campo dall'alto con le 4 posizioni (destra e sinistra per parte), foto, nome, lato, destro o mancino, livello.
- Account con email e password; profilo con foto, lato preferito, mano e livello; modifica e cancellazione.
- Si entra in un posto, ci si sposta, si porta un amico, si esce. Non si può stare in due campi alla stessa ora (massimo 6 partite a settimana).
- Notifiche nella pagina (chi entra, chi esce, partita al completo, partite seguite) e push sul dispositivo (su iPhone solo se il sito è aggiunto alla Home).

Come è fatto:

- `netlify/functions/api.mjs` e `accesso.mjs` (quest'ultima con limite di tentativi per IP), logica in `netlify/lib/`.
- Archivio **Netlify Blobs** (il piano gratuito in uso non include Netlify Database): un documento per giorno, scritto solo se nel frattempo nessuno l'ha cambiato (etag), così un posto non si prende due volte.
- Password con scrypt, sessione in cookie HttpOnly, modifiche accettate solo dalle pagine del sito, foto ridotte a 256 px nel browser.
- Chi non ha l'accesso vede lato, mano e livello degli iscritti, non nomi e foto.
- `netlify/lib/circolo.mjs` è il file da cambiare per un altro circolo: campi, orari, durata, `esempi: false` quando apre davvero.
- Giocatori di esempio: 12 persone inventate, foto generate con Higgsfield (Muse), sempre marcate «esempio».
- Prove in locale: `npm install` nella cartella, poi `node scripts/server-funzioni.mjs quattropareti` (archivio emulato; `test-sites.mjs` da solo non avvia le funzioni).

Verificato online il 28/12/2026: 10 richieste insieme sullo stesso posto, 1 accettata e 9 rifiutate; 4 posti diversi insieme, tutti salvati. Il limite di tentativi di Netlify scatta ma è approssimato (429 dopo circa 30 richieste invece di 15).

Da fare prima di usarlo con un circolo vero: blocco dei tentativi per singolo account, recupero password (serve l'invio di email), pannello per il gestore (bloccare campi, togliere iscritti o foto inadatte), informativa privacy completa con i dati del titolare, eventuale pagamento.

## Misure

Campo 10 × 20 m; vetro 3 m, recinzione 4 m sui fondi e 3 m al centro dei lati; linea di servizio a 6,95 m; rete 0,88 m al centro e 0,92 m ai pali;
vetro da 12 mm (in uso 10 o 12). Valori ricavati dai riassunti di ricerca web, non dalla lettura diretta del regolamento FIP: le pagine non erano raggiungibili dalla sessione.
Prima di usarle per un cliente vero vanno confrontate con il regolamento. L'ordine di montaggio è un racconto, non una scheda tecnica: in cantiere tappeto e struttura possono invertirsi.

Fonti comparse nella ricerca (consultate solo come estratti):
- https://www.tiendapadelpoint.com/it/dimensioni-ufficiali-campo-padel-it
- https://www.padelfip.com/wp-content/uploads/2025/12/FIP_Rules-of-Padel.pdf (non letta)
- https://ediltecnico.it/realizzare-campo-da-padel-guida/
- https://playtomic.com/it/clubs/gpadel-leini e https://playtomic.com/it/clubs/padeland-caselle-lurani (per capire sezioni e lessico: campi, lezioni singole e in coppia, corsi per ragazzi, tornei per livello, noleggio racchette)

| Cosa comunicano i club | Cosa facciamo qui |
|---|---|
| Prenotazione dei campi, quasi sempre su un'app esterna | Prenotazione dentro la pagina, dimostrativa |
| Lezioni singole, di coppia, corsi per adulti e ragazzi | Quattro voci, senza prezzi |
| Tornei per livello | Tabellone da seguire con lo scroll |
| Servizi: racchette, spogliatoi, bar | Quattro righe accanto alla foto |

## Tecnica

- Render Cycles (`scripts/v6-render/quattropareti/`): 48 fotogrammi per schermo grande (`media/g`, 1200 px) e 48 per telefono (`media/p`, 480 × 896), con sfondo trasparente. Il colore del cielo lo mette la pagina.
- `camere.js`: matrice della camera a ogni fotogramma. Serve a disegnare le quote sul modello e a far muovere la palla nella stessa prospettiva del render.
- Il fotogramma 44 è una copia del 45: nell’originale la camera attraversa la rete metallica e, fermandosi lì, sembrava un difetto.
- `palla.js`: fisica (gravità, aria, rimbalzi). `main.js`: regia del palco. `sezioni.js`: il resto. `dati.js`: testi.
- Racchetta: 13 viste renderizzate, scelte dal puntatore. Nessun WebGL.
- `?subito` salta l'entrata, `?fermo` mostra la versione senza movimento.

## Fotografie (Envato Elements, licenza di progetto «Padel Quattropareti»)

| File | Titolo | Autore | Link | Licenza |
|---|---|---|---|---|
| `media/maestro.webp` | Paddle Tennis Coach Instructs Woman Outdoors on Blue Court | microgen | https://app.envato.com/photos/f37d805a-03d9-4a4c-94b8-4852de4b6dbe | `6aca9526-af2b-44b6-a223-8ed847234618` |
| `media/famiglia.webp` | Man and Girl on Blue Padel Court | troyanpx | https://app.envato.com/photos/72191725-98ae-42c5-8c76-01930f7fd984 | `99a51b13-128e-4052-9952-8249249e9995` |

## Limiti e cose da fare con un cliente vero

- Orari, giocatori di esempio, corsi, servizi e tornei sono esempi: vanno sostituiti con quelli del club.
- Il modulo di contatto non invia nulla e lo dice. Profili e partite invece vengono salvati davvero.
- Le notifiche push sono provate solo fino al server: la consegna su un telefono vero resta da provare.
- Le due foto sono di repertorio: persone e campi non sono del club.
- La palla in volo è ingrandita quando è lontana, altrimenti in fondo al campo sarebbe un puntino; traiettoria e rimbalzi non cambiano.
- Col dito la mira sul tappeto lontano è aiutata, perché sul telefono quella striscia è molto sottile.
- Fluidità misurata solo in Chromium senza scheda grafica; resta da provare su un telefono vero.
