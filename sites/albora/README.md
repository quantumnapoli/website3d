# ALBORA, lampade per la casa

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 5).

## Prompt del committente (testuale, 27/12/2026)

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

## Concept

Una stanza di notte. La luce è l'interfaccia: di sera le parole si leggono perché una lampada le illumina, di giorno sono inchiostro su un colore pieno.
**Il gesto**: tiri un cordino. Il filo ha un peso, si tende, scatta, torna su. Ogni lampada aggiunge soltanto la sua luce; se tieni tirato, cambia quanta.

| Sezione | Cosa succede |
|---|---|
| Cima | la stanza sotto la luna, poi Airone si accende da sola. Tre cordini da tirare, intensità e calore per ogni lampada, «Accendi tutto». Il titolo è dipinto sul muro e prende la luce accesa; l'arco della lampada gli passa in mezzo |
| Il filo | la mano entra e tira (video con lo scroll); quando la lampada scatta si accendono anche le parole |
| Le stanze | camera, cucina, scrivania: si apre quella che guardi e solo lì si accende la lampada |
| Il calore | tutta la pagina diventa luce: il pomello va da calda a fredda e da poca a tanta. Il colore scelto resta sulle domande |
| Dentro | la lampada si apre in sei pezzi, nome a sinistra e cosa fa a destra |
| I colori | rosa, verde bosco, crema, blu: un tiro di cordino e la tinta si allarga dalla lampadina. Il colore passa al modulo |
| Da vicino | smalto e cordino al buio, li illumini tu |
| Domande, Avviso | domande vere, poi una frase da completare |
| Buonanotte | la stanza torna, le lampade si spengono una alla volta. L'ultimo cordino, grande, lo tiri tu |

## Scelte diverse dalla scheda

- **Cordini tolti dalle foto e rifatti**: in foto alcuni c'erano e altri no, e non si muovevano. Ora sono tutti fili con fisica vera e il pomello ritagliato dalla foto `cordino`.
- **Nomi**: Palla (parete), Airone (terra), Fungo (tavolo). Non «Arco», che è il nome di una lampada esistente.
- **La prima schermata non è buia**: la luna fa vedere la stanza e il titolo, e dopo un secondo Airone si accende da sola.
- **Il ritorno della stanza nel finale** e la sezione del calore a tutta pagina non erano nella scheda.
- **La ditata sullo smalto** era nella foto: è rimasta, e il testo dice come si toglie.

## Come è fatto

- Motore: `shared/engine/film/` (sequenze di fotogrammi, quadri WebGL2). Niente Three.js. Cinque quadri WebGL, quelli lontani nascono quando servono; la stanza in cima e quella in fondo sono lo stesso.
- `cordino.js`: filo (verlet, 11 nodi, pomello pesante) e clic sintetizzato con WebAudio, solo dopo un gesto e con pulsante per zittirlo. Nessun file audio.
- Somma delle luci in lineare, formula in `media/MEDIA.md`. Il titolo ha un contrasto minimo calcolato pixel per pixel sul muro che ha sotto.
- Media: elenco e job in `media/MEDIA.md`. Ricavati da quelle foto, senza nuove generazioni: `stanza-*` e `alta-*` (senza cordini), `stanza-muro` e `alta-muro` (cosa sta davanti alle parole), `tinta-*` (ritratti senza cordino), `smalto-pulito`, `pomello`, `corda`.
- Carattere: Instrument Sans (SIL OFL), un solo file da 30 KB.
- Da tastiera ogni cordino è un interruttore e ogni regolazione ha il suo cursore. Con movimento ridotto Airone è già accesa e niente si muove da solo. Senza WebGL la stanza funziona lo stesso, con foto sovrapposte.

## Checklist

- [x] Regola dei tre secondi: «Lampade per la casa. Accendile.» e una lampada che si accende
- [x] Desktop, tablet, telefono in piedi e di lato; mouse, tocco e tastiera
- [x] Contrasto dei testi misurato sugli scatti di desktop e telefono
- [x] Movimento ridotto e pagina senza WebGL
- [x] Nessun prezzo, premio o dato tecnico; `noindex`; modulo di prova
- [ ] Prova su telefoni veri e Safari
- [ ] Clic del cordino ascoltato da una persona: è stato scritto e provato solo in automatico
