# VEGLIA, anello per il sonno

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 3).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

La pagina è una giornata: comincia alle 23:00 e finisce alle 23:00. In verticale scorre il tempo, in orizzontale c'è quanto è profondo il sonno.
Una sola riga la attraversa tutta, con l'ora in testa. Al mattino si gira e diventa il grafico della notte che hai appena seguito.
**Il gesto**: «Appoggia il dito». Tieni premuto: la luce verde pulsa sotto il dito, il battito corre sulla riga, il lenzuolo si gonfia col respiro (quattro secondi dentro, quattro fuori). Tutto il resto si spegne.

| Sezione | Ore | Cosa succede |
|---|---|---|
| Cima | 23:00 | la mano che dorme, l'anello grande, la luce verde che batte; con lo scroll la camera si allontana e la luna si sposta |
| L'anello | 23:50 | gira su sé stesso, poi la camera entra nella luce verde: tre sensori, uno alla volta |
| Tre anelli | 00:45 | metallo, circuito e resina escono uno dall'altro e si allontanano |
| Appoggia il dito | 01:20 | il gesto. Finché nessuno prova, la luce si accende da sola ogni tanto |
| La notte | 01:55 | la stessa camera, dalla luna all'alba: la luce entra dalla finestra e attraversa il muro. Intanto i testi raccontano le fasi del sonno |
| Al mattino | 07:00 | la riga si raddrizza, si gira e diventa il grafico: ci passi sopra il dito, tocchi una fase e la vedi |
| Il caffè, Il giorno | 07:20 | due momenti di vita vera con l'anello al dito |
| Domande, tramonto | 13:40 | cinque domande, poi la pagina si fa sera |
| La sera | 21:30 | l'anello nel piattino; scendendo la lampada si spegne |
| Finiture | 22:20 | oro, acciaio, nero: la tinta corre lungo l'anello |
| Avvisami | 22:50 | modulo con la finitura già scelta; se lasci la mail, sulla mano arriva il giorno |

## Scelte diverse dalla scheda

- **Fondo `#0A092A`**, non `#11163A` / `#0A0D24`: è la tinta esatta dei bordi del video `giro`, così la foto e la pagina non hanno stacco.
- **La giornata intera**, non solo 23:00-7:00: la notte occupa due terzi della pagina, il resto porta dal mattino alla sera dopo.
- **Il grafico è la riga**, non la schermata di un telefono: è la stessa linea che hai seguito scendendo.
- **Il tramonto sfuma** (deroga alle tinte nette): è l'unico punto dove la luce cambia piano. Solo toni caldi, niente viola.
- La luce arancio sotto l'anello, nella foto chiave, è ricolorata di verde: è la luce dei sensori.

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2). Niente Three.js. Cinque canvas WebGL, creati quando servono.
- Riga, ora, fase, grafico e totali vengono tutti dalla serie `NOTTE` in `main.js`: cambiando quella cambia tutto. È una notte d'esempio, e la pagina lo scrive.
- Media: Muse Image 2.0 e Muse Video 2.0, elenco e job in `media/MEDIA.md`. Nessuna generazione in più: i ritagli sono ricavati con Pillow.
- Carattere: Albert Sans variabile (SIL OFL), in `fonts/albert.woff2`.
- Senza WebGL restano foto, testi, riga e grafico. Con movimento ridotto niente gesti automatici né onde. Da tastiera: spazio per il battito, frecce per grafico e finiture.

## Checklist

- [x] Regola dei tre secondi: anello grande e frase concreta nella prima schermata
- [x] Desktop (1280, 1440, 1920), tablet, telefono; mouse e tastiera provati, il tocco solo simulato col mouse
- [x] Contrasto dei testi misurato sulle foto; nel passaggio dell'alba, per un istante, scende sotto soglia
- [x] Movimento ridotto e pagina senza WebGL
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Prova su telefoni veri e Safari; fluidità su un computer con scheda grafica
