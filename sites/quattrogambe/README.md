# QUATTROGAMBE, una sedia

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 6).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

«Una sedia sola, per tutte le stanze.» La sedia sta ferma nello stesso punto dello schermo per tutta la prima parte della pagina: è il mondo che le cambia attorno. Dietro di lei e davanti al mondo passa una parola enorme. I testi stanno ai lati, piccoli.
**Il gesto**: trascini di lato. Nelle stanze cambia il mondo, nel giro gira la sedia.

| Sezione | Cosa succede |
|---|---|
| Cima | «Sedia» passa dietro la sedia; il fondale di carta si solleva un poco da solo e fa vedere che sotto c'è altro |
| Stanze | terrazza, scuola, cucina, teatro, lavanderia, museo, neve, spiaggia. Ogni passaggio è una cosa che succede davvero: il fondale si arrotola, un lenzuolo attraversa, si apre la tapparella e poi il frigo, cala il sipario, si accendono i neon, l'oblò gira e porta via la stanza, la neve copre, l'onda arriva dall'orizzonte e si ritira |
| Giro | 360° da trascinare (161 fotogrammi); «Davanti» e «Dietro» girano con la sedia e il testo cambia con il lato |
| Colori | cinque fasce sulla stessa sedia; ne tocchi una e si allarga |
| Pila | le sedie scendono una sull'altra e le parole contano da «Una» a «Cinque» |
| Mensa | due ante con gli oblò si aprono su una sala piena |
| Vicino | bordo, piedino e sotto si aprono dal punto della sedia in cui si trovano |
| Quante | «Siamo in 4»: più e meno, trascinando la fila o da tastiera, da 1 a 12, con il colore scelto |
| Domande, Avviso | cinque risposte brevi, poi il modulo con numero e colore già dentro |

## Scelte diverse dalla scheda

- La sedia non si muove mai dentro il palco. Nelle sezioni finali la pagina torna a scorrere: la mensa e i dettagli hanno bisogno di un altro punto di vista.
- Le parole delle stanze dicono che cosa ci si fa («Pranzo», «Lezione», «Fame»), non il nome della stanza: quello sta nell'elenco in basso.
- Il giro e la pila hanno maschere rifatte (`giro-m`, `pila-m`), così la parola passa dietro anche mentre la sedia gira.
- Nella neve e nella pila la sedia usa la maschera comune o quella del filmato: le maschere per singola stanza non servono, perché la sedia combacia in tutte le foto.

## Come è fatto

- `main.js`: la regia. Una scaletta in altezze di schermo dice a ogni quota quale scena si vede.
- `passaggi.js`: uno shader per ogni passaggio fra due stanze, più giro, colori e pila. Un solo canvas WebGL2.
- Motore: `shared/engine/film/` (quadri, sequenze, trascinamento). Niente Three.js.
- Media: elenco e job in `media/MEDIA.md`. Crediti: 24,25.
- Carattere: Bricolage Grotesque (SIL OFL), una versione stretta per le parole grandi e una normale per il resto.
- Senza WebGL la pagina resta completa: foto, parola e sedia ritagliata a strati, fasce di colore, giro e pila a fotogrammi, tutto cambiato di netto.
- Con movimento ridotto i passaggi diventano cambi netti. Da tastiera: frecce sulla sedia per cambiare stanza o girarla, frecce sui colori e sulla fila.

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Desktop, tablet, telefono in verticale e in orizzontale, schermo larghissimo
- [x] Mouse, tocco e tastiera
- [x] Movimento ridotto, pagina senza WebGL, rete lenta con salto a una sezione lontana
- [x] Contrasto dei testi misurato sugli scatti desktop
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Prova su telefoni veri e Safari
- [ ] Fluidità misurata su una scheda grafica vera (qui il WebGL gira in software)
