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

- `index.html` porta al primo esperimento, tenendo l'eventuale testo.
- `lab/lab.js`, `lab/lab.css`, `lab/experiments.js`: parte comune. In basso a sinistra il numero, il nome e le frecce
  (anche tasti ← →); sotto, il campo "Scrivi un nome…", il pulsante **Aa** che cambia carattere e **Crea**. Testo e
  carattere restano nell'indirizzo (`?t=…&f=…`): passano da un esperimento all'altro e si possono condividere.
  `textCanvas()` impagina il testo in un canvas (una, due o tre righe), `textPoints()` ne ricava i punti per le particelle.
- `_shared/` motore condiviso (generato con `node scripts/sync-shared.mjs twobuttons-lab`), `fonts/` i caratteri.

## Deroghe

- Nessun video MAGI-2, nessuno scroll e nessuna immagine generata (tranne le koi dell'esperimento 01): dopo
  l'esperimento delle Vespe bocciato, tutto è procedurale (Three.js, shader, canvas) per una resa credibile.
- Niente call to action: sono esperimenti da mostrare ai clienti.

## Stato e note

- URL: https://twobuttons-lab.netlify.app (Netlify `twobuttons-lab`, siteId `3735de4e-47f3-4956-bceb-4c8c240de8b6`;
  è il progetto che ospitava le Vespe, rinominato).
- Stato: online, 11 esperimenti completi. Verificati senza errori in console su desktop 1440×900 e mobile 390×844
  (browser con rendering software: valutato l'aspetto, non la fluidità).
- Limiti noti:
  - 04 Vinile: l'audio è sintetizzato nel codice e non è stato ascoltato; lo scratch all'indietro richiede AudioWorklet.
  - 06 Tessuto: la fisica del telo è su CPU (max 4 passi per frame): su dispositivi lenti rallenta invece di scattare.
  - 08 Farfalle: su telefono una parola lunga e singola si legge meno bene.
  - 10 Carta: niente accartocciamento; passando da piega a sollevamento il foglio fa un piccolo salto.
