# Collezione Vol. 03: le idee di recordmee, a modo nostro

Richiesta del committente: *"https://recordmee.com/ riesci a rifarli tutti? prendi le idee e le rifai a modo nostro"*.

## Che cosa c'è su recordmee.com

Il catalogo elenca 535 voci. Ogni voce ha un'anteprima ferma e un video: **il design vero è il video**. Verifica fatta sui file:
515 video esistono e sono tutti diversi tra loro, 20 rispondono 404. Le anteprime ferme invece non sono affidabili, perché lo stesso
file segnaposto è servito sotto nomi diversi (sotto "Koi Pond", per esempio, c'era l'immagine di "Nomi Ai Agent").

> **Correzione.** Una versione precedente di questo documento parlava di "circa 296 design distinti" e di "una ventina di idee": era un
> conteggio fatto sulle anteprime ferme, ed è sbagliato. Le meccaniche e il piano qui sotto nascono da quella lettura parziale.

## Da quale riferimento nasce ogni sito

| Sito | Riferimento su recordmee | Che cosa ha il riferimento | Che cosa manca al nostro |
|---|---|---|---|
| **Riga** | "Nomi Ai Agent" (AI Product) | un cucciolo di pelo reso a righe, con volume, ombre e occhi vivi; titolo a pixel | pelo, chiaroscuro, sguardo: è rimasto un bassotto di fil di ferro |
| **Molle** | "Jelly Garden" (Food & Drink) | frutta di gelatina lucida, quasi fotografica, su bianco; coltello, scossa, etichette | la resa del materiale e la pulizia del fondo |
| **Lucciole** | "Capsule Hotel" (Hotel & Travel) | spaccato fotorealistico che fa da interfaccia: scegli la capsula, entri, cambi luce, prenoti | materiali, luce credibile, interfaccia di prenotazione |

**Esito: bocciati dal committente.** I riferimenti si reggono su immagini e video fotorealistici molto curati; i nostri tre usano solo
geometria procedurale. Il prossimo giro parte dai video, dal riferimento scelto dal committente e da asset fotorealistici.

## Le meccaniche annotate all'inizio

| Meccanica ricorrente | Dove la usiamo |
|---|---|
| Resa a righe / ASCII | Riga |
| Creatura che segue il cursore | Riga |
| Forme che si trasformano | Riga |
| Fisica gelatina, blob di vetro o sapone | Molle |
| Sfilata di prodotti, costruttore a strati | Molle |
| Edificio come interfaccia di prenotazione | Lucciole |
| Particelle che compongono parole e oggetti | Lucciole, Health |
| Soglia che cambia l'ora del giorno | Lucciole, Real Estate |
| Parola gigante davanti/dietro l'oggetto | Riga, Molle, Product |
| Cubo d'acqua, isola sospesa | 3D |
| Ciondoli su catene, maschera che segue il cursore | Agency |
| Carta che passa in uno scanner o in una lama di luce | Finance |
| Strada o binario visto dall'alto | Industry |
| Sfera o anello di fotografie, globo con rotte | Portfolio |
| Scaffale di dorsi | Product |
| Versare con lo scroll, esploso | Product |
| Pianeti specchiati, eclissi, illustrazione a incisione | di riserva |
| Terreno di spilli o punti | SaaS |

## Il metodo

- **Dodici siti, uno per categoria del catalogo**: ogni sito ricombina più meccaniche in un'idea sola, invece di ricalcare una pagina.
- Si prendono le idee di interazione. Non si copiano immagini, testi, prompt o codice, e nella repo non c'è materiale di recordmee.
- Brand di fantasia, dichiarati nel piede; nessun prezzo, indirizzo o numero inventato.
- Tutto 3D in tempo reale. I video Higgsfield si aggiungono solo con l'approvazione del committente (consumano crediti).

## Piano (sospeso: si riparte dai riferimenti scelti dal committente)

| # | Categoria | Sito | Idea | Stato |
|---|---|---|---|---|
| 1 | AI Product | **Riga** | un assistente fatto di righe di quaderno | fatto, bocciato |
| 2 | Food & Drink | **Molle** | gelatine con fisica soffice | fatto, bocciato |
| 3 | Hotel & Travel | **Lucciole** | la stanza si sceglie dalla luce della finestra | fatto, bocciato |
| 4 | 3D | da nominare | un cubo d'acqua che contiene un mare intero | da fare |
| 5 | Agency | da nominare | i lavori come ciondoli su una catena da scuotere | da fare |
| 6 | Finance | da nominare | scontrini e fogli attraversano una lama di luce e diventano ordine | da fare |
| 7 | Health & Wellness | da nominare | un cuore di particelle che prende il ritmo del visitatore | da fare |
| 8 | Industry | da nominare | un treno merci dall'alto, lo scroll è il binario | da fare |
| 9 | Portfolio | da nominare | un anello di fotografie in cui si entra | da fare |
| 10 | Product | da nominare | uno scaffale di dorsi che si sfilano | da fare |
| 11 | Real Estate | da nominare | un arco sull'acqua: attraversarlo cambia l'ora | da fare |
| 12 | SaaS | da nominare | un terreno di spilli che risponde ai dati | da fare |

## Note tecniche

- Motore: `shared/engine/immersive/` (lo stesso della Vol. 02), senza modifiche.
- Verifiche: `scripts/check-immersive.mjs --site=<slug> --actions=scripts/actions/<slug>.mjs` e `scripts/test-sites.mjs --only=<slug>`.
- In `sites.json` i siti hanno `collection: "vol-03"`. La homepage `sites/portfolio/` separa solo la Vol. 02: finché non prevede una griglia
  per la Vol. 03, un `sync-shared` completo metterebbe questi siti nella griglia principale come "in lavorazione".
