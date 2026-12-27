# RIMBOMBO, cassa portatile

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 9).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Una serata all'aperto, dal tramonto all'alba, con la foto sempre a tutto schermo e quattro tasti grandi in basso, come su uno strumento.
**Il gesto**: tocchi un tasto o un cono e la cassa suona. Il cono si muove, l'erba si piega in anelli e le parole della pagina si spostano quando l'onda le raggiunge.
Si passa da una scena all'altra con un cerchio che esce dal cono, e i testi vengono tagliati dallo stesso cerchio.

| Sezione | Cosa succede |
|---|---|
| Cima | la cassa nel prato al tramonto; finché nessuno la prova, ogni tanto batte da sola, senza suono |
| Sera | stessa inquadratura di notte; i colpi accendono le lucciole |
| Suono | la farina sul cono: ogni Bum fa partire uno schizzo del video |
| Cerchi | la cassa dall'alto, gli anelli del video si allargano con lo scroll |
| Dentro | il frontale se ne va partendo dalle quattro viti, poi coni, scheda, batteria e scocca uno alla volta |
| Comandi | le tre manopole della foto si girano: volume, bassi, eco. Cambiano il suono e la larghezza delle onde |
| Dove | in spiaggia, in cortile (le lampadine seguono il ritmo), in bici |
| Maniglia | la mano che la solleva |
| Domande | cinque risposte e un cono vero da suonare |
| Batteria, Avvisami | ancora notte, poi l'alba con il modulo |

In basso, sempre: quattro tasti (anche A S D F), Registra, Ritmo e Zitto. Registri i tuoi colpi, li lasci andare in giro e continui a scorrere.

## Scelte diverse dalla scheda

- L'avviso è all'alba e non di notte. La notte sta appena prima, così la pagina racconta una serata intera e il modulo si legge su un cielo chiaro.
- Sul telefono non uso `kvp`: ha un'altra inquadratura, e tramonto, notte e alba non combacerebbero. Uso `kv`, `notte` e `alba` con il cielo prolungato.
- In qualche scena un angolo della foto è scurito o schiarito per far leggere menu e testi.

## Come è fatto

- Motore: `shared/engine/film/`. Un solo canvas WebGL (`palco.js`) dipinge tutte le scene. Niente Three.js.
- Suono: `suono.js`, sintetizzato con WebAudio. Parte solo dopo un gesto e si zittisce con Zitto.
- Media: foto e video generati, elenco e job in `media/MEDIA.md`. Crediti: 16,00.
- Le foto si caricano poco prima di servire. Il video `prato` (10 MB su computer, 4,4 MB su telefono) parte solo dalla sezione Suono in poi. Con il risparmio dati o il movimento ridotto i video non si scaricano.
- Se la macchina è lenta la risoluzione scende da sola.
- Carattere: Familjen Grotesk (SIL OFL), `fonts/familjen.woff2`.
- Senza WebGL restano foto, testi e suono. Con movimento ridotto i cambi di scena sono secchi, le onde sono spente e il cono si muove appena.

## Checklist

- [x] Regola dei tre secondi: prodotto grande e frase concreta nella prima schermata
- [x] Computer, tablet, telefono in piedi e in orizzontale; mouse, tocco e tastiera, in un browser simulato
- [x] Movimento ridotto, pagina senza WebGL, rete lenta
- [x] Nessun errore di console, nessun file mancante, nessuno scroll orizzontale
- [x] Nessun prezzo, misura o recensione inventata; `noindex`; modulo di prova
- [x] Livelli del suono misurati: il picco resta sotto il massimo anche con le manopole in fondo
- [ ] Suono ascoltato davvero, da altoparlanti di telefono e portatile
- [ ] Prova su telefoni veri e Safari
- [ ] Fluidità su una scheda grafica vera (qui il WebGL gira in software)
