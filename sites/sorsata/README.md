# SORSATA, borraccia termica che si smonta

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 8).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

La pagina è una vasca. Ogni sezione entra come acqua vera, con le sue onde, e bagna quella di prima; una borraccia sola cade davanti ai testi e cambia tinta esattamente sul pelo dell'acqua. Fondi piatti enormi, parole che galleggiano lettera per lettera.
**Il gesto**: tieni premuto e dal punto che tocchi scende un getto che riempie lo schermo. Sotto il livello le lettere si rifrangono, la borraccia sale a galla. Quando è piena, ogni tocco è una sorsata.

| Sezione | Cosa succede |
|---|---|
| Cima | la borraccia si tuffa, le lettere di «Borraccia» saltano e ricadono sull'onda. Lo schizzo della foto passa davanti alla parola |
| Un giro, Gelata, Larga | blu, ghiaccio, rosa: la borraccia gira e cade, sulla linea diventa rossa, verde, prugna; il testo sta ora a sinistra ora a destra |
| Riempila | il gesto: getto, livello che sale, rifrazione, poi le sorsate contate a tutta pagina. Il telefono inclinato sposta l'acqua |
| Il tuffo | la pagina piena diventa mare: filmato sott'acqua legato allo scroll |
| Dentro | una linea scopre la sezione della stessa borraccia; da vicino il caldo rosso arriva alla parete e si ferma sul vuoto, dentro resta freddo e blu |
| Smontala | cinque pezzi che galleggiano: tocchi un nome, il pezzo salta e si legge come si lava |
| Il tuo nome | quello che scrivi si incide nella vernice; quattro tinte, l'acqua porta quella nuova dal basso |
| Ogni giorno | cinque foto a tutto schermo; l'acqua sale, copre e scende sul posto dopo |
| Domande | ogni domanda fa cadere il suo pezzo; sul telefono galleggia sull'acqua rossa che arriva |
| Avvisami | la borraccia nella tinta scelta, il nome del marchio a galla, modulo di prova che ricorda tinta e nome |

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2, scroll). Niente Three.js.
- `acqua.js`: l'acqua. Un'equazione delle onde calcolata a ogni fotogramma su 128 colonne (la sentono anche menu, testi e pezzi) e una mappa di increspature nello shader sotto dito e puntatore. La muovono scroll, mouse, dito, cadute dei pezzi e inclinazione del telefono.
- `vasca.js` da Cima al tuffo, `studio.js` da Dentro al nome, `giornata.js`, `finale.js`: quattro canvas in tutto, i tre dopo il primo nascono quando servono e restano fermi finché le foto non sono arrivate.
- `main.js`: menu che prende l'inchiostro giusto per il colore che ha sotto, testi che dondolano, punti d'arrivo del menu, tinta e nome, domande, modulo.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 19,50.
- Carattere: Figtree (SIL OFL).
- Senza WebGL restano foto, tinte e testi in colonna. Con movimento ridotto l'acqua è piatta e niente si muove da solo; il gesto e i cambi di tinta funzionano. Da tastiera: spazio o invio per riempire, frecce per tinte e pezzi.

## Decisioni prese dove scheda e materiale non andavano d'accordo

- **Riempila viene prima del tuffo**, non dopo: la pagina che hai riempito diventa il mare, il passaggio non ha tagli.
- **La borraccia blu della foto d'apertura resta blu** e diventa rossa sotto la linea: i riflessi rossi dello schizzo sono veri solo così.
- **Il giro è raddrizzato** (`media/cade/`): nel filmato la borraccia oscilla da sola, e l'inclinazione qui la decide l'acqua. A schermo non supera mai i 900 px d'altezza.
- **«Cura» non è una sezione a parte**: come si lava ogni pezzo sta nella sezione dei pezzi, il resto nelle domande.
- **Le foto di ogni giorno tengono la borraccia blu**: tingerle avrebbe sporcato mani e riflessi.
- **La foto della sezione** ha un filo blu di pochi pixel sul bordo: da vicino la sfumatura del fondo è lisciata nello shader.

## Checklist

- [x] Regola dei tre secondi: borraccia grande e frase concreta nella prima schermata
- [x] Desktop (1366, 1440 e 1920), tablet, telefono; mouse, tocco e tastiera
- [x] Movimento ridotto, pagina senza WebGL, rete lenta con salto dal menu
- [x] Nessun rettangolo nero quando una sezione copre un canvas (fondi a .996)
- [x] Video in piano sequenza (`scripts/check-video.sh`)
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Fluidità su una scheda grafica vera: qui le prove girano con WebGL via software
- [ ] Prova su telefoni veri e Safari, compresa l'inclinazione con permesso
