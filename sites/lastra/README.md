# LASTRA, telefono

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 10).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Lancio di un telefono, tutto in blu elettrico profondo. La luce è una lama inclinata come il telefono e fa da filo in tutta la pagina: apre la scocca, riga il cursore della luminosità, attraversa lo sfondo dello schermo in sessanta secondi, taglia i quattro colori.
**Il gesto**: muovi la luce sul vetro. Dove passa la scocca diventa trasparente e si vedono i pezzi veri, chiamati per nome.
Le parole sono poche e seguono la diagonale del telefono: titolo in alto a sinistra, dettaglio in basso a destra.

| Sezione | Cosa succede |
|---|---|
| Cima | la lama si accende nel buio, poi si accende lo studio; da lì la guida il visitatore |
| Dentro | con lo scroll il telefono si gira e si apre in sei strati; i nomi stanno a scala, ciascuno accanto al suo pezzo, che si illumina quando se ne parla |
| Fotocamera | senza stacchi la camera entra nell'obiettivo della scocca, passa tra le lenti e arriva al sensore; le celle si accendono e diventano la foto |
| Piazza | è la foto appena scattata: mezzanotte, poi il sole scende sulle facciate fino a mezzogiorno, con l'ora che corre |
| Bordo | il riflesso corre sul metallo e segue il puntatore |
| Schermo | pagina bianca, l'ora vera in grande con il telefono in mezzo; la torcia spegne la stanza, la fotocamera scatta |
| Sera | il cursore della luminosità illumina davvero il viso di chi legge |
| Riparazione | quattro pezzi sul banco: quello scelto resta in luce, con una frase su come si cambia |
| Colori | un telefono solo tagliato in quattro colori lungo la lama; ne scegli uno e riempie lo schermo |
| Avviso | il telefono mostra la notifica che riceverai, nel colore scelto |

## Scelte diverse dalla scheda

- Cima, Dentro, Fotocamera e Piazza sono **un unico piano sequenza** (un solo quadro WebGL), non quattro sezioni separate: il passaggio dall'obiettivo sulla scocca alla macro è lo stesso oggetto che si ingrandisce.
- Le persone che di notte non ci sono compaiono intere all'alba, non in dissolvenza: a metà sembravano fantasmi.
- In verticale la pila degli strati si raddrizza mentre si apre, così i sei pezzi stanno uno sopra l'altro e riempiono il telefono.
- Il tratto del video in cui la scocca si stacca (fotogrammi 38-52) passa più svelto: lì il bordo generato è impreciso.

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi e quadri WebGL2, quattro in tutto). Niente Three.js.
- La lama è disegnata nello shader: una trasformazione prospettica porta ogni punto della foto sul piano del vetro, quindi luce, tagli di colore e riconoscimento dei pezzi seguono l'inclinazione vera del telefono.
- Il telefono acceso è HTML vero dentro la foto scontornata; l'ora e la data sono quelle di chi guarda.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco, job e ritocchi in `media/MEDIA.md`. Crediti: 21.
- Carattere: Geist (SIL OFL).
- Movimento ridotto o pagina senza WebGL: le scene stanno una sotto l'altra con foto e testi completi. Da tastiera la luce si muove con un cursore che compare quando ci arrivi.

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Computer (1024, 1440, 1920), tablet, telefono in piedi e di traverso; mouse, tocco e tastiera
- [x] Movimento ridotto e pagina senza WebGL
- [x] Nessun prezzo, premio o numero tecnico; `noindex`; modulo di prova che non invia nulla
- [ ] Le frasi sul prodotto (vetro che non trattiene le impronte, batteria senza colla) sono di fantasia come il marchio
- [ ] Fluidità su telefoni veri e Safari: qui il WebGL gira in software e non la si può misurare
