# ABISSEA: l'acquario dalla riva agli abissi

## Prompt del progetto (testuale, 23/12/2026)

> procedi con i prossimi siti ispirati a scrolltide
>
> Allora, fammi 10 siti con la stessa idea, cioè avere comunque una La categoria di riferimento è un marchio inventato in cui poi possiamo trovare dei competitor, cioè delle aziende che fanno questa cosa, e cercare di fare dei video di riferimento.

Indicazioni di regia: la pagina è la discesa, un profondimetro guida (riva, mare aperto, barriera, abisso) e la luce cambia; nell'abisso il puntatore è una torcia che rivela gli animali; finale in risalita. Regole in `docs/COLLECTION-VOL5.md`.

## Dati del progetto

- **Brand**: ABISSEA, marchio di fantasia. **Settore** (`sector`): `aquarium`. **Categoria**: acquario.
- **Frase**: «L'acquario dove scendi dalla riva agli abissi, vasca dopo vasca.»
- **Pubblico**: famiglie, scuole, curiosi.
- **CTA**: «Prenota la visita» (testata, hero, finale), porta a un modulo dimostrativo che non invia nulla.

## Confronto con il settore

I siti ufficiali dei concorrenti **non si sono aperti**: la rete della sessione li blocca. Il confronto viene solo dalle sintesi del motore di ricerca, che cita pagine terze e in parte ufficiali. Nessuna pagina è stata letta per intero. Da rifare con la rete aperta.

| Concorrente (non aperto) | Cosa comunicano loro, secondo la ricerca | Cosa facciamo noi | Pagine citate dalla ricerca |
|---|---|---|---|
| [Acquario di Genova](https://www.acquariodigenova.it/) | Ambienti con un nome, visita di 2-3 ore, sezione scuole con laboratori per età, notte con gli squali | Quattro ambienti in ordine di profondità, durata scelta su un profilo d'immersione, scuole per grado, «Notte in acquario» | [italia.it](https://www.italia.it/it/liguria/genova/acquario-di-genova), [scuole](https://www.acquariodigenova.it/en/schools) |
| [Acquario di Cattolica](https://www.acquariodicattolica.it/) | Quattro percorsi distinti per colore, consigli pratici su passeggini e scale | Un solo percorso, distinto dalla luce; blocco su passeggini e carrozzine | [italia.it](https://www.italia.it/it/emilia-romagna/acquario-di-cattolica) |
| [Oceanogràfic](https://www.oceanografic.org/) | Aree per ecosistema, visita dietro le quinte, recupero di animali, biglietti combinati | «Dietro le vasche», testo sobrio sul benessere, nessuna attività di recupero dichiarata | [visita](https://www.oceanografic.org/en/planifica-tu-visita/prices-and-opening-hours/), [visitvalencia](https://www.visitvalencia.com/en/what-to-see-valencia/city-of-arts-and-ciences/oceanografic-valencia) |

I nomi dei concorrenti non compaiono nella pagina.

## Storyboard

| # | Sezione | Cosa succede |
|---|---|---|
| 0 | Caricamento | La vasca si riempie con l'avanzamento reale, poi l'acqua sale oltre il bordo e scopre il video |
| 1 | `#riva` | Video che respira avanti e indietro finché non si scorre, poi scrub. Bolle su tre piani che si scostano dal puntatore |
| 2 | `#percorso`, `#mare` | Riva e Mare aperto raccontate dallo stesso video: tartaruga, sardine, meduse |
| 3 | `#barriera` | L'acqua WebGL sale dal basso e copre il video. Gorgonie blu: sotto la luce torna il rosso |
| 4 | `#animali` | Otto schede di specie |
| 5 | `#abisso` | La torcia (vedi sotto) |
| 6 | `#benessere`, `#visita`, `#scuole`, `#esperienze`, `#prenota` | Risalita: il fondo schiarisce e la quota diminuisce. Il profilo della visita cambia forma con il ritmo scelto |
| 7 | `#superficie` | Lo stesso video all'indietro, la camera va incontro alla luce, il piede è la schiuma |

## Il gesto: la torcia

- **Prima**: buio, la torcia si muove da sola e va a trovare gli animali.
- **Durante**: la medusa a corona si avvicina e fa girare l'anello blu; la rana accende l'esca e avanza, ma si ritira se la torcia si agita; sul sifonoforo la luce parte dal punto toccato; i calamari fuggono; i pesci lanterna si aprono.
- **Premere**: un impulso si allarga e accende tutti al suo passaggio, con le bolle in audio.
- **Touch**: trascinando si muove la torcia, un tocco fermo è l'impulso; lo scroll verticale resta libero. **Tastiera**: un pulsante per animale e «Accendi tutti».

## Scelte tecniche

- `mondo.js`: un solo canvas fisso. Spento quando le sezioni della risalita lo coprono. DPR massimo 1,5 (1,25 su telefono).
- Rana e calamaro: campi di distanza salvati in mappe di normali (`strumenti/bake.html`), illuminati dal vivo dall'esca e dalla torcia.
- Gorgonie e roccia: generate da `strumenti/gorgonie.py` (colonizzazione dello spazio).
- Meduse, sifonoforo, tentacoli: geometrie e nastri animati in GLSL.
- `strumenti/` serve solo allo sviluppo, la pagina non lo carica.
- `?prova` espone la scena per i test, `?nowebgl` prova la versione senza WebGL.

## Palette e font

Blu presi dal video: `#04608f`, `#003f74`, `#020f34`, `#01030e`; corallo `#ff8a66` per le azioni; luce `#7fd8ff`; schiuma `#eaf6f4`. Font unico: **Red Hat Display** 400 e 500.

## Video

| clip | contenuto | durata | file |
|---|---|---|---|
| hero | Discesa in piano sequenza: tartaruga e banco, poi il blu si chiude, tre meduse | 6,16 s, 24 fps, tutti fotogrammi chiave | `hero.mp4` (5,2 MB), `hero-mobile.mp4` (3,9 MB), poster, `hero-last.jpg` |

MAGI-2, girato dal regista. `check-video`: nessun taglio; la dissolvenza segnalata a 3 s è, secondo il regista, un falso positivo dovuto alla luce che cala. Le foto delle sezioni sono ritagli di questo video o catture della scena WebGL, indicate come «Ricostruzione digitale».

## Musica ed effetti (Envato Elements)

| file | titolo | autore | licenza |
|---|---|---|---|
| `music.mp3` | [Underwater](https://app.envato.com/music/0cb55559-c34d-4a39-a3ad-8266740363fa) | ShymonMusic | `d075b7a8-a56d-4e10-84aa-d6463a3fb9f4` |
| `sfx-bolle.mp3` | [Underwater Bubbles](https://app.envato.com/sound-effects/18fdde12-05b1-478a-a5d1-f528fed763e2) | applehillstudios | `99c66c3b-3346-47f2-9bd8-fa5843a7c659` |

## Checklist

- [x] Video in scrub, sezioni fissate, parallasse su più piani, particelle, luce che cambia, forma che cambia (profilo della visita)
- [x] `scripts/test-sites.mjs --only=abissea`: PASS
- [x] Screenshot desktop 1280×720 e 1440×900, telefono 390×844 (emulato)
- [x] Mouse, tocco, tastiera sulla torcia; scroll verticale col dito sopra la scena; menu mobile; schede; modulo
- [x] Movimento ridotto e assenza di WebGL
- [x] Nessuno scorrimento orizzontale, media circa 14 MB
- [ ] Fluidità su GPU e telefoni veri: `scripts/perf.mjs` non ha dato risultati entro il tempo
- [ ] Ascolto di musica ed effetto, punto di giunzione del loop
- [ ] Safari, iOS, Firefox
- [ ] Contrasto AA: valutato a occhio sul video, non misurato

## Dati biologici

Verificati con una ricerca: crescita della gorgonia, misure e profondità della rana pescatrice, profondità e «allarme» della medusa a corona, luce batterica dell'esca. Gli altri (tartaruga, sardina, medusa quadrifoglio, sifonoforo gigante, calamaro lucciola, altezza della gorgonia) sono conoscenze generali **non ricontrollate su una fonte**: da rivedere prima di una pubblicazione vera.

## Autovalutazione

Hero 9, discesa 9, barriera 8,5, abisso 9, schede 8,5, sezioni pratiche 8, finale 8,5, telefono 8,5.

Limiti: i pesci rosa della barriera sono la parte meno realistica; sul telefono nell'abisso gli animali sono ravvicinati e in parte si sovrappongono; il finale riusa il video iniziale.
