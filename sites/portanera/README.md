# Caffè Portanera, torrefazione

Collection Vol. 05, sito 3. Marchio di fantasia. Valgono `docs/COLLECTION-VOL5.md`, `docs/PROMPT-BASE.md`, `docs/BRIEF.md`.

## Prompt del progetto (testuale, 23/12/2026)

> procedi con i prossimi siti ispirati a scrolltide
>
> Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.

## Dati

- **Categoria** (`sector`): torrefazione (`coffee`). Caffè in grani per casa, bar e uffici.
- **Frase della hero**: «Caffè in grani tostato piano, per la moka, l’espresso e il filtro.»
- **Sito ufficiale**: nessuno, il marchio non esiste. Nomi dei caffè, provenienze, note di gusto e intensità sono esempi, e la pagina lo dice.

## Concorrenti

Le pagine **non si sono potute aprire**: dalla sessione i domini `lavazza.it`, `illy.com` e `caffeborbone.com` non sono raggiungibili (rete bloccata).
Quello che segue viene dagli estratti di una ricerca web limitata ai loro domini, non dalla lettura delle pagine. Menu e impaginazione non sono stati visti.

| Marchio | Cosa comunicano (dagli estratti) | Cosa facciamo noi |
|---|---|---|
| Lavazza ([grani](https://www.lavazza.it/it/caffe-in-grani), [Espresso Maestro](https://www.lavazza.it/it/caffe-in-grani/espresso-maestro)) | Scheda con note, tostatura, composizione Arabica/Robusta, intensità su 10, metodo adatto; spiegano che l’intensità misura il corpo, non la qualità | Le stesse cinque informazioni per ogni caffè, sempre nello stesso ordine, dal più chiaro al più scuro |
| illy ([tostato classico](https://www.illy.com/it-it/caffe/caffe-in-grani/caffe-in-grani-tostato-classico-250gr/7580ME.html), [Arabica Selection](https://www.illy.com/it-it/company/arabica-selection)) | Tre gradi di tostatura, monorigine per Paese, note floreali o di cioccolato | Due monorigine e tre miscele; il grado di tostatura lo sceglie il visitatore con le mani |
| Caffè Borbone ([distributori automatici](https://caffeborbone.it/miscela-blu-linea-distributori-automatici), [miscele](https://www.caffeborbone.com/en-us)) | Miscele per carattere e intensità, linee per bar, negozi e macchine automatiche | Sezione bar e uffici con i servizi concreti: taratura, prova di estrazione, consegne |

Nessun loro testo, immagine o nome nella pagina.

## Concept

- **Idea**: la porta nera si apre. Il solco a S del chicco è anche la fessura tra le due ante del logo, del caricamento e del passaggio dal video nero alla carta.
- **Palette**: nero `#0d0906`, carta `#f3f0e7`, verde del chicco crudo `#dde1d0`, inchiostro `#1b1511`. Il bruno lo portano solo i chicchi. Brace `#a5461a` solo mentre si tosta.
- **Font**: Albert Sans, pesi 300 e 500.
- **Call to action**: «Ordina un assaggio», ordine dimostrativo che non invia nulla.

## Storyboard

| # | Scena | Cosa succede |
|---|---|---|
| 0 | Caricamento | La linea a S si riempie, le due ante si aprono sul video |
| 1 | Inizio | Video avanti e indietro piano; con lo scroll va avanti. Sette chicchi ritagliati dal fotogramma di partenza del video fluttuano su più piani, alcuni sfocati. Poi il nero si apre a S |
| 2 | Tosta il tuo caffè | L’oblò della tostatrice: si tiene premuto e i chicchi vanno dal verde al nero |
| 3 | I nostri cinque caffè | Cinque strisce di chicchi a tutta larghezza, dal chiaro allo scuro, con filtro per metodo |
| 4 | Come tostiamo | Scena ferma: la curva di tostatura si disegna con lo scroll, sei chicchi segnano le tappe |
| 5 | Come prepararlo | Moka, espresso, filtro: si sceglie il numero di tazze e cadono i chicchi che servono |
| 6 | Bar e uffici | Ultimo fotogramma del video come sfondo, servizi veri del settore |
| 7 | Assaggio | Fino a tre caffè, macinatura, destinazione, riassunto a parole |

## Il gesto

`tamburo.js`: 138 chicchi (108 su mobile) in tre piani di profondità, fisica propria (urti, attrito con il tamburo che gira), InstancedMesh con ombre.
`chicchi.js`: forma curata (dorso, pancia piatta, solco a S), rilievo, pellicola argentea nel solco, colore, lucidità e volume che cambiano con la tostatura.
Al primo crack ogni chicco salta e si gonfia nel suo momento. Rilascio: grado, gusto, metodo e caffè consigliato. Oltre 240 °C circa è bruciato.
Mouse e tocco sull’oblò o sul pulsante; barra spaziatrice o Invio sul pulsante; cursore del grado. Lo scroll verticale parte anche dall’oblò.

**Immagini dei caffè, della curva e delle dosi**: rese dallo stesso chicco 3D (`chicchi.js`), nessuna generazione o acquisto in più.

## Dati di tostatura e dosi

Valori generali e indicativi: primo crack attorno a 196 °C, secondo attorno a 224 °C, durata 11-15 minuti
([Seattle Coffee Gear](https://www.seattlecoffeegear.com/blogs/learning-center/how-coffee-is-roasted), [ACS](https://search.acs.org/content/dam/acsorg/pressroom/reactions/infographics/why-does-your-coffee-taste-and-smell-delicious.pdf), [Breville](https://www.breville.com/en-us/blog/coffee-and-espresso/types-of-coffee-roasts), letti come estratti di ricerca). Le fonti non danno numeri identici.
Moka 6 g a tazza, espresso 7 g per 25 ml, filtro 60 g per litro: riscontrati negli estratti. Dai saperi comuni del settore, senza una fonte letta: 9 bar e 25 secondi,
92-96 °C per il filtro, circa 7 chicchi per grammo, la forma della curva tra un crack e l’altro.

## Video

| file | prompt (sintesi) | durata | modello | controllo |
|---|---|---|---|---|
| `hero.mp4`, `hero-mobile.mp4` | Chicchi tostati che cadono al rallentatore nella vasca d’acciaio, fumo, luce calda | 6,16 s | MAGI-2 | Piano sequenza, nessun testo (verifica di chi l’ha girato) |

## Audio (Envato Elements)

- Musica: «Coffee Shop» di MDFactory, https://app.envato.com/music/81f9de0d-ebfe-4443-ad06-65209432a309, licenza `ddc417cc-22d5-40fc-b45e-8ce39d91c4ef`.
- Effetto: «Pouring Coffee Beans» di applehillstudios, https://app.envato.com/sound-effects/efd06830-6754-4fe6-a1f2-720086917e33, licenza `a1dc8ca2-a28e-4744-b86c-835f4911f218`. Un solo file per tre suoni: manciata versata, rotolio, schiocchi.

## Checklist

- [x] Video scroll-driven, piano sequenza, senza testo
- [x] Scena Three.js che fa parte del racconto (camera ferma davanti all’oblò: il movimento di camera è nel video)
- [x] Almeno tre piani di profondità, trasformazione (i chicchi), sezioni ferme, reveal, particelle (fumo)
- [x] Passaggio a porta tra video e carta
- [x] Movimento ridotto e assenza di WebGL provati
- [x] Desktop 1280x720, tablet 900x1100, mobile 390x844 guardati
- [x] Console pulita, nessun 404
- [ ] 60 fps su hardware reale: da misurare, qui la GPU è software

## Autovalutazione

Impatto 9, originalità 9, gesto 9,5, qualità immagini 9, chiarezza 9,5, mobile 9, prestazioni non valutabili qui.

## Non verificato

Fluidità e scrub su telefoni e GPU veri; audio ascoltato (provato solo che parta); Safari e Firefox; pagine complete dei concorrenti; nome nel registro dei marchi.
