# MONTAMONDO, monumenti in miniatura da montare in casa

Marchio di fantasia. Rifatto da zero nella collezione Vol. 09 (`docs/COLLECTION-VOL9.md`, scheda 17).

## Prompt del committente (testuali)

27/12/2026, per la collezione:

> controlla gli ultimi 20 siti su netlify, cerca di capire se a parte assoumanoidi e humaniide, tutti gli altri se li puoi migliorare drasticamente, sono dei siti basic che mi metto vergogna di fare vedere... dai per favore rifall8 meglio tutto e 20

23/12/2026, il primo prompt di questo sito e la correzione dopo la prima versione:

> Copiamo l'animazione di Valico, Almeno la presentazione dei prodotti Enni crea 5 schermate che sono la creazione di 5 luoghi iconici del mondo: Torre Eiffel, Colosseo e così via. Tutti su sfondo bianco, o lo fai puntellato o lo fai in costruzione.
>
> oguno avra un colore diverso

> No, allora, devi togliere questo 3D dietro che fa veramente cagare. Le immagini devono essere molto più fighe, non devono esserci pezzi così volanti con la torre già creata.
>
> Sistemalo, però. Una buona base, ma devi fare un qualcosa di veramente eccezionale.

## Concept

Bianco puro, un colore per monumento, precisione da scatola di montaggio. Chi guarda costruisce: la pagina non mostra il montaggio, lo fa fare.
**Il gesto**: tieni premuto e la Torre Eiffel sale dai quattro piedi all'antenna, un pezzo e un tac alla volta. In cima lo stesso tasto smonta.
**Puntellato e in costruzione insieme**: sul bianco c'è il contorno a puntini del monumento finito; ogni punto sparisce quando arriva il suo pezzo e torna quando si smonta. Nessun pezzo vola.

| Sezione | Cosa succede |
|---|---|
| Cima | i cinque plastici si montano da soli; col mouse su un nome resta solo quel monumento; scendendo si smontano tutti fino alle basette. «Adesso montali tu.» |
| Torre Eiffel | tieni premuto, trascina, scorri o usa la barra spaziatrice: tutto muove la stessa cosa. I nomi delle parti salgono con la torre |
| Colosseo | «Qui va il Colosseo» è stampato in prospettiva sulla basetta e le mura lo coprono crescendo |
| Trova | cinque foto da vicino: si cercano il cane, il ciclista, il bambino sulle spalle e gli altri |
| Tower Bridge | le due metà del titolo si uniscono quando arrivano le passerelle |
| Nella scatola | undici personaggi da prendere e spostare |
| Taj Mahal | un tocco, un pezzo. Se nessuno tocca, si monta da solo |
| Opera House | il posto dei gusci è stampato; poi si spegne la luce e le finestre si accendono dal basso, per tutti e cinque i monumenti |
| Dal vero | sulla mensola sono grandi uguali; scorrendo prendono le proporzioni vere, con i metri |
| Domande, Quale monti per primo | cinque risposte, poi scegli e il modello si monta accanto al modulo |

## Come è fatto

- Motore: `shared/engine/film/`. Tre quadri WebGL in tutta la pagina (apertura, Colosseo, Opera), il resto è canvas 2D. Niente Three.js.
- `main.js` regia, `cantiere.js` il cantiere a pezzi, `stampa.js` scritta sulla basetta e notte, `cima.js` apertura, `gioco.js` Trova, personaggi e proporzioni, `suono.js` i tac.
- Lo scorrimento è l'unica fonte: tenere premuto e trascinare spostano la pagina, così costruzione e scroll non litigano mai.
- L'avanzamento va a scatti (24 per la Torre, 18 Colosseo e ponte, 9 Taj, 16 Opera). Sono i passi dell'animazione, non il numero di pezzi di un prodotto: in pagina non sono scritti.
- Suoni: sintetizzati in WebAudio dopo il primo gesto, un timbro per materiale, si spengono dalla testata e accanto al tasto.
- Media: Muse Image 2.0 e Muse Video 2.0; elenco, job e file ricavati in locale in `media/MEDIA.md`. Crediti: 31,25.
- Carattere: Archivo variabile (SIL OFL), nel sito.
- Senza WebGL si monta e si smonta uguale su canvas 2D: mancano la scritta sulla basetta e la luce che sale. Con movimento ridotto i monumenti sono già finiti e i pulsanti montano per piani.

## Decisioni dove scheda e materiale non andavano d'accordo

- La scheda dice «tieni premuto» per smontare. Qui tenere premuto **monta**, e smonta quando si è in cima: è il gesto più bello e si capisce senza spiegarlo.
- `eiffel-notte` ha la cima spostata di circa 3 px: niente tendina. Il fondo cambia di netto e le luci salgono dal basso con un bordo largo e morbido.
- Le altezze da sole non facevano capire la scala: per Colosseo e Tower Bridge «Dal vero» mostra la lunghezza, che è la misura che si vede in foto.
- La frase della scheda («si montano scorrendo») è diventata «Monumenti in miniatura da montare in casa.», che dice cosa si vende.

## Dati verificati (dei monumenti veri, mai del prodotto)

| Monumento | Dati usati | Fonte |
|---|---|---|
| Torre Eiffel | 330 m, 1887-1889, 18.038 pezzi | toureiffel.paris |
| Colosseo | 188 × 156 m, 80 arcate per piano | worldhistory.org, didatticarte.it |
| Tower Bridge | 244 m, torri 65 m, aperto dal 1894 | Wikipedia, pbs.org |
| Taj Mahal | 73 m, 1632-1653 | Wikipedia |
| Opera House | 67 m | sydneyoperahouse.com, Wikipedia |

Le foto sono generate: in «Dal vero» le proporzioni fra i modelli sono calcolate sulle misure vere, ma i dettagli non sono un rilievo.
Le risposte (niente colla, pezzi già colorati, contenuto della scatola) descrivono un prodotto di fantasia.
Prima di un uso commerciale vanno verificati i diritti d'immagine: il Colosseo è un bene culturale tutelato, il profilo dell'Opera House è un marchio registrato.

## Checklist

- [x] Regola dei tre secondi: i cinque modelli e una frase concreta nella prima schermata
- [x] Computer (da 1024×768 a 2560×1300 e finestra bassa 1280×620), tablet, telefono: emulati
- [x] Mouse, dito e tastiera per il gesto; suono zittibile
- [x] Movimento ridotto, pagina senza WebGL, rete lenta
- [x] Nessun dato inventato spacciato per vero; `noindex`; modulo di prova
- [ ] Prova su telefoni veri e Safari
- [ ] Fluidità su una scheda grafica vera: qui il WebGL gira in software
