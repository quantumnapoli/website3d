# Two Buttons Lab

> Valgono anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative), con le deroghe indicate sotto.

## Prompt del progetto

Ho il progetto e le carpe. Il movimento dell'acqua deve essere molto più leggero. Il fatto che si prendano non mi piace, ormai si prendono; deve essere molto più ristretto il movimento dell'acqua.
come se fosero piccole gocce, che scendono anche quando clicchi sullo scermo.

inoltre quello della vespa fa schifo, orribile,  serve qualcosa di credibile, quindi quello cancella, foto di merda

Allora, fai una cosa: crea quegli altri progetti, ma puoi metterli tutti all'interno della stessa cartella Netlify, magari con una sottocartella.

Ci metti in basso a sinistra un numero che poi magari non facciamo tutti sul logo. Two buttons, ma facciamo qualcosa di diverso: ci mettiamo delle frasi, oppure diamo la possibilità di scrivere proprio con un font. Quindi io scrivo il nome, poi clicco e si crea tutto il resto, così abbiamo un progetto interattivo.

L'idea deve essere quella di avere dei progetti che sono totalmente differenti, ma che possono essere a effetto wow per dei potenziali clienti.

("Quegli altri progetti" sono le dieci idee proposte dopo le koi: origami, inchiostro, petali e tessuto, farfalle, bolle,
gelatine, frutta, vinili, carta, gocce su vetro. Alcune sono state adattate per restare credibili senza immagini
generate: vedi l'elenco sotto.)

## Dati del progetto

- **Brand**: Two Buttons (2Buttons), agenzia del committente. **Settore**: `agency`.
- **Materiali**: logo definitivo Two Buttons (solo nell'esperimento 01), caratteri Gatega, PT Serif corsivo e
  Big Shoulders Display già presenti nella repo.
- **Testi**: ogni esperimento ha una parola di partenza che descrive l'effetto; il visitatore la sostituisce con la sua.

## Struttura

Un solo sito Netlify, una sottocartella per esperimento:

| n. | cartella | esperimento | testo iniziale |
|---|---|---|---|
| 01 | `01-koi/` | carpe koi su acqua a gocce (copia di `sites/twobuttons-koi/` con il testo scrivibile) | logo Two Buttons |
| 02 | `02-inchiostro/` | inchiostro sumi-e su carta di riso, simulazione di fluido | Inchiostro |
| 03 | `03-vetro/` | pioggia su un vetro appannato di notte, insegna dietro | Pioggia |
| 04 | `04-vinile/` | giradischi, etichetta col testo, scratch con suono sintetizzato | Two Buttons |
| 05 | `05-bolle/` | bolle di sapone iridescenti che fanno da lente sul testo | Bolle |
| 06 | `06-tessuto/` | telo di stoffa stampato mosso dal vento | Vento |
| 07 | `07-gelatina/` | lettere di gelatina che si tirano e tremano | Jelly |
| 08 | `08-farfalle/` | parola fatta di farfalle che volano via e tornano | Primavera |
| 09 | `09-sabbia/` | parola di sabbia che il vento porta via e ricompone | Sabbia |
| 10 | `10-carta/` | foglio di carta stampato che si solleva e si piega | Carta |
| 11 | `11-cromo/` | testo di metallo liquido cromato | Cromo |
| 12 | `12-koi-rosse/` | koi fotorealistiche a strati (corpo + pinne separate) in uno stagno rosso, sopra il testo | Two Buttons |

- `index.html` porta al primo esperimento, tenendo l'eventuale testo.
- `lab/lab.js`, `lab/lab.css`, `lab/experiments.js`: parte comune. In basso a sinistra il numero, il nome e le frecce
  (anche tasti ← →); sotto, il campo "Scrivi un nome…", il pulsante **Aa** che cambia carattere e **Crea**. Testo e
  carattere restano nell'indirizzo (`?t=…&f=…`): passano da un esperimento all'altro e si possono condividere.
  `textCanvas()` impagina il testo in un canvas (una, due o tre righe), `textPoints()` ne ricava i punti per le particelle.
- `_shared/` motore condiviso (generato con `node scripts/sync-shared.mjs twobuttons-lab`), `fonts/` i caratteri.

## Deroghe

- Nessun video MAGI-2, nessuno scroll e nessuna immagine generata (tranne le koi degli esperimenti 01 e 12): dopo
  l'esperimento delle Vespe bocciato, tutto è procedurale (Three.js, shader, canvas) per una resa credibile.
- Niente call to action: sono esperimenti da mostrare ai clienti.

## Stato e note

- URL: https://twobuttons-lab.netlify.app (Netlify `twobuttons-lab`, siteId `3735de4e-47f3-4956-bceb-4c8c240de8b6`;
  è il progetto che ospitava le Vespe, rinominato).
- Stato: online, 12 esperimenti completi. Verificati senza errori in console su desktop 1440×900 e mobile 390×844
  (browser con rendering software: valutato l'aspetto, non la fluidità).
- Limiti noti:
  - 04 Vinile: l'audio è sintetizzato nel codice e non è stato ascoltato; lo scratch all'indietro richiede AudioWorklet.
  - 06 Tessuto: la fisica del telo è su CPU (max 4 passi per frame): su dispositivi lenti rallenta invece di scattare.
  - 08 Farfalle: su telefono una parola lunga e singola si legge meno bene.
  - 10 Carta: niente accartocciamento; passando da piega a sollevamento il foglio fa un piccolo salto.

## 12 Koi rosse: koi a strati

Richiesta del committente dopo il Lab (con due riferimenti: hero rossa "CREATE DAILY" con una koi di tre quarti sopra il
testo, e una griglia di koi su rosso sangue): *"Ma io volevo roba che si muovesse sullo schermo… creare degli elementi,
non la solita background… elementi stile questo delle carpe… Sono state generate tutte le immagini per poi suddividere
le varie aree… prodotto top… molto più realistico."* Scelta del committente fra le proposte: **koi a strati su rosso**.

- **Immagini:** 5 koi fotorealistiche, Nano Banana 3, 2k, 21:9, PNG trasparente nativo, vista di tre quarti dall'alto,
  corpo dritto e testa a destra (kohaku, showa, yamabuki ogon, tancho, karasu). 0,75 crediti l'una, 3,75 in tutto.
  Una immagine per koi: le parti si ricavano in locale, senza generarle a parte.
- **Scomposizione** (`scripts/split-parts/`): si stima il profilo liscio del corpo (curva polinomiale che
  scarta ciò che sporge); quello che sporge sono le pinne, separate per lato e posizione in pettorale lontana,
  dorsale, anale, ventrale, pettorale vicina. Per ogni koi: `<varietà>-body.webp` (corpo con coda, senza pinne),
  `<varietà>-fins.webp` (atlante delle pinne), `<varietà>-still.webp` (immagine intera per chi non ha WebGL) e
  `koi.json` con il rettangolo, il perno d'attacco e la posizione nell'atlante di ogni pinna.
- **Animazione:** il corpo si piega a onda lungo la spina (coda più ampia) e a C in virata; ogni pinna ruota e si
  accorcia attorno al suo perno e segue l'onda del corpo nel punto d'attacco. Le pettorali remano piano quando la koi
  va adagio, si chiudono quando spinge, e in virata quella interna si apre. La pettorale lontana sta sotto il corpo.
- **Profondità:** ogni koi cambia quota piano piano; in basso è più piccola e velata dal rosso, in alto più grande con
  l'ombra più lontana e sfocata. Le koi si scansano solo alla stessa quota e si allineano in piccoli branchi.
- **Acqua:** caustiche procedurali sul fondo, sul testo e sul dorso delle koi; il tocco sull'acqua fa un'onda e mette in
  fuga le koi vicine, che scendono e poi tornano. Tenendo premuta una koi, sale e segue piano il dito.
