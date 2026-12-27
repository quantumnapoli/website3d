# BORBOTTA, macchina espresso da casa con la leva

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 7).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Mattina, cucina, giallo burro. Blocchi netti di colore che si toccano, senza cornici. Una regola sola per tutta la pagina: **quello che premi si gonfia e spinge via il resto**.
**Il gesto**: tieni premuto e la pagina intera fa il caffè sotto il dito. Se molli presto è un ristretto, poi espresso, lungo, bruciato. La pagina te lo dice.

| Sezione | Cosa succede |
|---|---|
| Cima | quattro blocchi: macchina, frase, macro del beccuccio, «Tieni premuto». Premendo, la macro si gonfia a tutto schermo, l'ago del manometro sale, il caffè riempie la misura a sinistra (Ristretto, Espresso, Lungo, Bruciato) e la barra in basso dice a che punto sei. Quando molli: sbuffo di vapore, la tazza vista dall'alto e il verdetto. Finché nessuno prova, il pulsante accenna il gesto da solo, due volte |
| Quattro caffè | una tazza sola divisa in quattro spicchi: scegli e lo spicchio prende tutta la tazza |
| Gesti | Macina, Pressa, Aggancia. Il secondo scende e schiaccia il primo, il terzo gira sul perno e si blocca |
| Latte | lo scroll versa il latte e disegna la foglia; il bianco sale anche nel blocco del testo |
| Manometro | l'ago vero misura quanto corri con la pagina |
| Leva | lo scroll tira giù la leva, il blocco di testo sale dall'altra parte |
| Colori | quattro ante sulla stessa macchina: quella che apri spinge le altre e si porta la macchina al centro |
| Cucina | la finestra si gonfia fino a riempire lo schermo, la tazza fuma |
| Pulizia | c'è una goccia sulla griglia: ci passi sopra e sparisce. Poi quattro cose da fare, in parole semplici |
| Avviso | il colore scelto e il caffè che hai fatto sono già lì |

## Come è fatto

- Motore: `shared/engine/film/` (quadri WebGL2, sequenze di fotogrammi). Niente Three.js. Quattro canvas WebGL e uno 2D.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Crediti: 22.
- Carattere: Parkinsans (SIL OFL), variabile 300–800.
- `suono.js`: pompa, filo, borbottio e sbuffo sono sintetizzati con WebAudio, nessun file audio. Parte solo dopo un gesto e si spegne con «Suono».
- Mouse, dito, barra spaziatrice e invio fanno la stessa cosa. Il dito aspetta 130 millesimi, così chi scorre non fa caffè per sbaglio; mentre si preme la pagina non scorre e il menu contestuale non compare. Chi usa un lettore di schermo attiva il pulsante e l'espresso si fa da solo.
- Senza WebGL restano gli stessi blocchi fatti di foto, e il gesto funziona. Con movimento ridotto niente accenni automatici, vibrazioni o vapore.

## Scelte diverse dalla scheda

- Il gesto usa un vero video a 24 fotogrammi al secondo (`estrazione.mp4`, 1,2 MB, tutto in memoria) e non i 120 fotogrammi: più fluido e più leggero. I fotogrammi restano come riserva se il telefono non fa partire il video.
- L'ago dei manometri è staccato dalla foto, così si muove davvero.
- Il menu sta in basso, come un piano di lavoro: durante la pressione diventa la voce della macchina.
- La vaschetta non era tra le foto: è un ritaglio di `kvm`.

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Desktop (1920, 1440, 1180), tablet, telefono (390, 360); mouse, tocco e tastiera
- [x] Movimento ridotto, pagina senza WebGL, rete lenta
- [x] Nessun errore di console, nessun 404, nessuno scroll orizzontale
- [x] Nessun prezzo, premio o dato tecnico inventato; `noindex`; modulo di prova
- [x] Suono misurato con una registrazione fuori linea (volumi e frequenze), non ascoltato
- [ ] Prova su telefoni veri e Safari. Su iPhone l'audio si sblocca quando il dito si alza: il primo caffè può essere muto
