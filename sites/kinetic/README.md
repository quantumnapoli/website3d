# KINETIC — Quattro attrezzi, niente scuse

> Versione 5 (04/12/2026). La v1 era un mondo 3D, la v2 un kettlebell WebGL, la v3 un tunnel di parole su nero,
> la v4 una landing tipografica alla two26.studio. Il committente ha poi indicato come riferimento
> **wildhop-3d-concept.netlify.app** ("stile flat"): campi di colore pieni, parola gigante dietro un prodotto 3D pulito,
> tagli diagonali tra un colore e l'altro. Questa versione usa il motore condiviso `shared/engine/showcase/`.
> Prompt originale di KINETIC: `docs/COLLECTION-VOL2.md` (sezione 4).

## Concept
- Brand di fantasia: club di forza e condizionamento. Nessun dato reale: niente prezzi, indirizzi o orari;
  il modulo dichiara di essere dimostrativo.
- Quattro attrezzi come quattro "prodotti": 01 FORZA kettlebell (arancio `#ff5a1f`), 02 SLAM slam ball (acido `#d4ff3a`),
  03 RITMO manubrio esagonale (blu `#3b6bff`), 04 RESET rullo (rosa `#ff9ec4`).
- Tono ironico e diretto ("Forti sul serio. Simpatici pure.", "Vieni a sudare.").
- Font: Big Shoulders Display 900 (titoli e parole giganti), Archivo (testo). Fondo gesso `#f3efe7`, nero `#111`.

## Sequenza
1. **Capitoli bloccati** (`#attrezzi`): i quattro attrezzi visti dall'alto su fondo gesso con banda arancio diagonale;
   la camera scende di fronte mentre un cerchio di colore si apre dal kettlebell. Ogni attrezzo ha il suo campo di colore,
   la parola gigante dietro, numero "01 / 04", nome e note a destra. Tra un attrezzo e l'altro il nuovo colore entra con un
   taglio diagonale e il prodotto esce di lato ruotando. Alla fine le quattro colonne salgono e gli attrezzi si mettono in fila.
2. Banda nera "Allenati sul serio." con bottone.
3. Il metodo: frase che si accende parola per parola con lo scroll, tre colonne, numeri che contano.
4. La squadra: fisarmonica orizzontale (verticale su mobile) con le istantanee 3D degli attrezzi e le schede.
5. Due strisce inclinate in marquee che accelerano con lo scroll.
6. Giradischi: i quattro attrezzi su un piatto, trascinabili (mouse e touch), frecce e tastiera; fondo e parola cambiano con quello davanti.
7. La sessione: quattro barre colorate che entrano con il taglio diagonale.
8. Prova: modulo dimostrativo su fondo acido. Footer nero con la scritta KINETIC gigante.

## Tecnica
- Attrezzi in Three.js procedurale (`products.js`): lathe per il kettlebell, sfera per la slam ball, esagoni per il manubrio,
  cilindro per il rullo; etichette e segni disegnati su canvas con il font del sito (atteso prima di costruire).
- Motore `shared/engine/showcase/` (copiato in `_shared/`): pin con ScrollTrigger, clip-path per cerchio e tagli diagonali,
  ombre VSM su pavimento trasparente, luce di studio (`studioEnvironment`), istantanee PNG dal renderer per le card.
- Senza WebGL: i capitoli diventano schermate impilate (solo colori e parole). Reduced-motion: niente smoothing né animazioni di ingresso.

## Stato
- URL: https://kinetic-3d-concept.netlify.app
- Verificato con `scripts/test-sites.mjs --only=kinetic` e screenshot desktop/mobile di ogni sezione.
