# DENTECHIARO — studio dentistico (concept, Vol. 06 n. 30)

## Prompt del progetto (dalla tabella e dall'incarico, testuale)

> `dentechiaro` | STUDIO DENTECHIARO | Dentista | Il sorriso si allinea | Trascina il prima e il dopo

> Deve far capire subito che è uno studio dentistico, ma senza cliché (niente azzurro ospedale, niente sorriso finto a tutto schermo,
> niente trapani): fresco, simpatico, moderno, rassicurante. Gesto: spazzolare con mouse, dito o tastiera e scoprire la schermata, con
> schiuma credibile, non sagome di cartone. Sezioni concrete: prima visita passo per passo, igiene, bambini, allineatori, chi ha paura del
> dentista, preventivo chiaro, orari segnaposto dichiarati. Nessuna promessa sanitaria, nessun prima/dopo, nessuna recensione inventata.

Il «prima e dopo» della tabella è stato tolto per quest'ultima indicazione: la scena degli allineatori è un disegno di oggetti, dichiarato.

## Concept

- **Settore**: `health`. **Nome**: cercato il 24/12/2026 («Dentechiaro», «Dente Chiaro» con dentista, studio, clinica): nessun omonimo
  trovato. Non è una verifica nel registro dei marchi.
- **Apertura**: il nome è scritto su undici denti di porcellana, cinque sopra e sei sotto; lo schermo è pieno di schiuma e uno spazzolino
  la toglie. Poi tocca a chi visita.
- **Percorso**: la bocca si apre e lascia passare la prima visita, raccontata da una striscia di dentifricio che esce dal tubetto; la
  schiuma riempie lo schermo e lo spazzolino apre tre corsie (igiene); i denti si allineano mascherina dopo mascherina; la mela fa il
  giro sulla poltrona; «alza la mano» ferma tutto; il preventivo si riordina; il nome si richiude in fondo.
- **Colori**: verde menta `#14a870`, notte `#07301f`, bianco, rosa `#ff9cc2`, burro `#ffd94a`. **Carattere**: Lexend (OFL), disegnato per
  ridurre la fatica di lettura: due pesi, 400 e 600.
- **CTA**: sì, «Prenota la prima visita», modulo dimostrativo.

## Gesti

| Dove | Mouse | Tocco | Tastiera |
|---|---|---|---|
| Schiuma in apertura | si muove sopra | dito in orizzontale (in verticale la pagina scorre) | Tab fino alla schermata, frecce |
| Poltrona | clic o tenere premuto | uguale | Invio o Spazio |
| Alza la mano | tenere premuto | uguale | Spazio o Invio tenuto |
| Preventivo | clic sulla voce | uguale | Invio |

## Tecnica

- `schiuma.js`: WebGL2 scritto per il sito. Le bolle della massa vengono da una foto vera resa ripetibile, quelle sul bordo sono sfere
  disegnate una per una; lo spessore è una piccola simulazione (lo spazzolino toglie e ammucchia, il resto scivola appena).
- `pasta.js`: striscia di dentifricio in Three.js, geometria continua lungo il percorso.
- Denti, spazzolino, tubetto e mascherina: immagini singole da Blender Cycles, script in `scripts/v6-render/dentechiaro/`. Nessuna sequenza e nessun fotogramma
  finale: sono le prove a 700 px, ripulite e ingrandite da `media.py` (le superfici sono lisce, il bordo è ricostruito).
- `?fermo` mostra la versione ferma, `?senza` quella senza WebGL.

## Foto Envato (licenze intestate a «Studio Dentechiaro»)

| Uso | Titolo, autore | Link | Licenza |
|---|---|---|---|
| Schiuma | Abstract Close-Up of White Soap Bubbles and Liquid Foam, ekaterinak11 | https://app.envato.com/photos/c116d9e2-a44b-481f-b7ab-c78597a09ba3 | 6e206b8e-0510-402a-a864-61921d996f52 |
| Mela | Bitten Green Apple Against White Background, africaimages | https://app.envato.com/photos/fdfcb47b-6c7c-4c1b-9214-f02fd411e6a3 | 141ebef2-2e9f-4ef9-9462-e58c51fd06c0 |
| Poltrona | Green and White Dental Chair on White, photobalance | https://app.envato.com/photos/372a5ab3-1fdd-45fc-9d3f-627961de4256 | 41580d2d-1a77-402f-bd64-7c413861a632 |

Ritocchi: scontorni; la poltrona è divisa in tre pezzi per farla salire. Nessuna persona ritratta.

## Fonti per sezioni e lessico

Letti solo i riassunti dei risultati di ricerca (le pagine non erano raggiungibili dalla sessione), nessun testo copiato:
prima visita dei bambini https://www.varesenews.it/2025/04/prevenzione-odontoiatrica-pediatrica/2201904/ ; paura del dentista
https://quifinanza.it/salute/odontofobia-sintomi-cure/806763/ ; due minuti, due volte al giorno
https://www.dica33.it/notizie/3229/carie-ecco-nuove-linee-guida-per-unigiene.asp

## Dati

Orari segnaposto (dichiarati in pagina). Mancano e vanno forniti: indirizzo, telefono, direttore sanitario, iscrizione all'Ordine, importi.
Prima di pubblicarlo per uno studio vero i testi vanno riletti dal direttore sanitario (la pubblicità sanitaria ha regole proprie).

## Checklist

- [x] Prima schermata: nome, attività, frase concreta, oggetti grandi
- [x] Gesto con mouse, tocco e tastiera; non blocca lo scroll
- [x] Movimento ridotto e assenza di WebGL: pagina completa e ferma
- [x] Nessuna promessa, recensione, prezzo o confronto prima/dopo
- [ ] Prova su telefoni veri
