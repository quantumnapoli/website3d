# Compleanno — Missione Laos + Cambogia

> Pagina personale. Valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md`, con le deroghe indicate sotto.

## Prompt del progetto

DObbiamo realizzare una landing carina con un giochino per il mio compleanno dove devo fare richiesta del regalo per fare un viaggio laos + cambogia, inventati qualcosa, poi scrivi che se vuoi contribuire puoi fare quello e metti un iban inventato che dopo ti do

## Dati del progetto

- **Brand**: compleanno di Massimo · viaggio di famiglia con Alessia e Andrea
- **Settore**: `personal` · `"lab": false`
- **Flusso, in un'unica schermata**: 1) conferma presenza con numero di persone (Netlify Forms `presenza`),
  2) gioco "Carica il tuk-tuk" (torre di bagagli in equilibrio, record sul telefono) con suoni sintetizzati, 3) regalo con IBAN
- **IBAN**: fornito dal committente, in `main.js` (`REGALO`)
- **Festa** (confermati dal committente): 6 gennaio, 11.30–16, Quostro, Fondazione FOQUS, Quartieri Spagnoli; 49 anni; conferma entro il 4 gennaio
- **Indirizzo**: Via Portacarrese a Montecalvario 69 (fonte web: eroicafenice.com)

## Deroghe

- Una sola schermata, senza scroll storytelling; nessun video generato.

## Richieste successive

Classifica condivisa (`netlify/functions/classifica.mjs`, Netlify Blobs) e prima pagina in una sola schermata di cellulare.

Carica il tuk-tuk (scelto fra tre idee di gioco).

Menu RSVP | GIOCA | REGALO (la pagina si apre su RSVP).

Ma un gioco di viaggi, tipo scegli come far andare massimo in viaggio

fai tutto in un'unica pagina, il viaggio e di famiglia, con Alessia e Andrea , non so che senso abbiamo questa cosa che hai fatto ma non è nemmeno divertente, metti dei suoni, altra cosa, devi far confermare la presenza come prima cosa e con il numero di persone

fai la grafica cosi (allegato: poster collage stile giornale; si riprende solo lo stile, i dati del poster vanno confermati)

metti anche il vietnam

chiamalo compleanno e dammi il link nuovo, ma devi migliroar ela grafica, fa cagare questa

- La prima schermata è il poster originale del committente (`media/poster.webp`). Sito: https://compleanno-massimo.netlify.app

Applicale al compleanno (le 12 tecniche 3D del reel): schermata Regalo con tuk-tuk 3D (`tuktuk3d.js`).

Dal telefono si vedeva ancora il gioco piatto: ora anche «Carica il tuk-tuk» è in 3D (`gioco3d.js`).

## Rifacimento completo (versione attuale)

Richiesta testuale: «il design è proprio da quinta elementare, fai qualcosa di straordinario, togli quel giornale, fai il gioco full screen», con l'elenco delle 11 tecniche.

- Concept: tre ruote, tre paesi, tre persone. Un solo mezzo, una sola scena 3D a schermo intero; niente foto né giornale.
- Capitoli allo scorrimento: 49 (invito e RSVP), QUOSTRO (luogo), TE (zoom e controluce), TRE (esploso con etichette), VIA! (onde e IBAN).
- `modello.js` tuk-tuk e bagagli, `luci.js` studio, `scena.js` camera, capitoli e disegno del gioco, `gioco.js` regole, `main.js` interfaccia.
- Carattere: Anybody variabile (larghezza 50–150). Anteprima dei link: `media/invito.jpg`, locandina 1200×630.

- Risposte: `netlify/functions/presenze.mjs` (Netlify Blobs), copia nei moduli Netlify. Elenco dei sì e dei no: `/?partecipanti=1`, con password nella variabile `LISTA_PASSWORD` del progetto Netlify.

- Richiesta: "aggiungi il come arrivare e crea anche una specie di mappa". `mappa.js` disegna in 3D `mappa.json`: edifici e percorsi a piedi da OpenStreetMap (ODbL, attribuzione a schermo). Link diretto: `/?mappa=1`.

- Richiesta: "metti il GIOCA mentre scorri da qualche parte, togli porta solo te". Il terzo capitolo ora invita al gioco, con i bagagli che si impilano scorrendo.

- Richiesta: "metti già qui, ci sono e non riesco". I due pulsanti sono nella prima schermata e aprono il modulo con la risposta già scelta.

- Richiesta: "quando parte il gioco, ripeti che si devono impilare, magari i primi 3 dai anche un aiutino". Istruzioni a ogni passo, sagoma e fascio guida, movimento più lento e presa più generosa per i primi tre bagagli.

- Conto del regalo aggiornato dal committente: The Best Italy, causale "Contributo Viaggio" (dati in `main.js`, `REGALO`).

- Richiesta: luogo scritto come "Fondazione FOQUS, Quostro, Quartieri Spagnoli"; regalo con intestazione, IBAN e causale su righe separate, IBAN e causale copiabili.

- Richiesta: titolo iniziale e foto di condivisione nuovi, frase scelta "Si parte per i 49. Sali a bordo?". Locandina in `media/invito.jpg` (1200×630).

- Richiesta: "fai in modo che il punteggio carichi in classifica subito". Il nome si chiede una volta sola (o arriva dalla conferma), poi ogni punteggio si salva da solo a fine partita.

- Richiesta: classifica dei primi 20 (`POSTI` in `netlify/functions/classifica.mjs`).
