# Koi Italia — concept (proposta Two Buttons)

> Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe indicate sotto.

## Prompt del progetto

(Con l'immagine del logo Koi Italia: scritta "KOI" bianca con contorno nero, sole rosso, una kohaku, "ITALIA" sotto.)

per le carpe, crea un finto sito con questo logo di base, con 2/3 bnlocchi con colori pieni ad ogni sezione e

> Il messaggio del committente si interrompe dopo "e": il resto della richiesta è da chiarire.

## Dati del progetto

- **Brand**: Koi Italia (logo fornito dal committente, `media/logo-koi-italia.png`, 249×110 px; per la versione
  definitiva serve il vettoriale). `media/logo-koi-italia@3x.png` è lo stesso logo ingrandito 3× con un filo di nitidezza.
- **Settore** (`sector`): `pets`.
- **Natura del sito**: concept non ufficiale ("finto sito") da proporre. `noindex`, e in fondo alla pagina è scritto che
  è un concept di Two Buttons e che il logo è usato solo per la proposta.
- **Informazioni verificate**: nessun dato del brand (contatti, indirizzo, servizi, prezzi) è stato fornito: nella
  pagina ci sono segnaposto tra parentesi quadre. I testi sulle varietà sono descrizioni generali delle varietà di koi.

## Concept

- **Idea** (v3, sullo stile della prima immagine di riferimento inviata dal committente: fondo rosso pieno, parola
  gigante in serif, koi fotorealistiche che nuotano sopra la scritta, piccoli comandi agli angoli). Tre blocchi:
  1. **Apertura** (rosso): logo in alto a sinistra, "Carpe *koi*" gigante in Playfair Display grassetto (800, "koi"
     in corsivo; il committente ha scritto "coi", si usa la grafia del logo). Appena si apre la pagina le koi
     escono di scatto dal centro della parola, a raggiera, poi rallentano e nuotano. Contatore « − N koi + » in basso a
     sinistra per aggiungerne o toglierne (1–9 su desktop, 1–6 su telefono).
  2. **Negozio** (nero): "Nel nostro negozio trovi le varietà". Il blocco resta fermo e scorrendo il mazzo di cinque
     schede (Kohaku, Showa, Tancho, Ogon, Karasu) si apre a ventaglio; su telefono le schede volano via una alla volta.
     Inclinazione 3D sotto il mouse. Clic (o Invio) su una scheda: la carta stessa si allarga con continuità fino
     all'80% dello schermo (sopra le koi, che intanto si aprono a raggiera), poi si compongono il pesce che fluttua e
     si inclina col mouse, il nome lettera per lettera, una riga, le caratteristiche con linee che si tracciano e i
     colori della varietà. Le informazioni sono solo dati noti sulle varietà (fondo, disegno, gruppo Gosanke,
     significato del nome). Alla chiusura (Chiudi, Esc, clic fuori) il pannello torna esattamente nella carta.
  3. **Contatti** (rosso, crema, nero): tre pannelli affiancati che si allargano al passaggio del mouse o al tocco; la
     parola cresce col pannello (unità `cqi`). Indirizzo, email e telefono restano segnaposto finché non li fornisce il
     committente. Effetti finali con le koi: passando sopra un pannello le koi ci si raccolgono sotto; un clic o un
     tocco lascia cadere briciole di mangime, le koi vicine salgono a prenderle e ognuna sparisce con un anello.
- **Koi sempre sopra** a tutto (schede e testi); solo la scheda aperta sta sopra di loro.
- **Niente giri sul posto**: la velocità di rotazione è limitata da quella di avanzamento (raggio di virata minimo
  di circa due terzi del corpo), quindi una koi non ruota mai su se stessa; vicino a un punto di richiamo smette di
  puntarlo invece di girarci attorno.
- **Finale**: dopo i contatti un ensō (il cerchio giapponese a un solo colpo di pennello) si traccia scorrendo,
  il logo emerge al centro e un pulsante riporta "in superficie".
- **Koi**: le stesse dell'esperimento 12 del Lab (`sites/twobuttons-lab/12-koi-rosse/`), su un canvas fisso sopra la
  pagina. Clic o tocco: un anello e le koi vicine scappano; col mouse una koi tenuta premuta segue il puntatore.
  Lo shader riconverte l'uscita in sRGB (`#include <colorspace_fragment>`): senza, le koi erano grigie e spente (v1).
- **Font**: Playfair Display (parole grandi, corsivo per le righe brevi), Space Mono (etichette e comandi).
- **Call to action**: no (concept).
- **Storico**: v1 a blocchi multipli per sezione, v2 a tre blocchi minimali, v3 questa.

## Deroghe

- Niente video MAGI-2 né scena 3D narrativa: il committente ha chiesto blocchi di colore pieno con le koi sopra.
- Le immagini delle koi sono quelle già generate per il Lab (Nano Banana 3); nessun credito speso per questo sito.

## Verifiche

- Desktop 1440×900 e mobile 390×844, scorrimento graduale su tutta la pagina: nessun errore in console, nessuna
  pagina più larga dello schermo. Con movimento ridotto e senza WebGL: tre koi ferme sull'apertura.

## Pubblicazione

- URL: https://koi-italia-concept.netlify.app (Netlify `koi-italia-concept`, siteId `633f1bb2-0a8b-4d25-883c-8dc4f3ad16df`).

### Aggiornamento: il pesce della scheda nuota

Richiesta: "dobbiamo far muovere anche questo pesce, anche se poco. Però si deve muovere." Nella scheda aperta la foto
della carpa è ridisegnata su un canvas a 96 strisce verticali: un'onda corre dalla testa alla coda e si allarga verso la
coda, così corpo e pinna caudale ondeggiano piano mentre la carpa fluttua. Con movimento ridotto il pesce resta fermo.

