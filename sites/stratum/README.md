# STRATUM — Earth Is Not Silent

Sito 02 di **Five Impossible Websites** (collezione Vol. 03 della repo). Brand immaginario di tecnologie per il
sottosuolo: un paesaggio procedurale che si spacca in due e una discesa continua, guidata dallo scroll, dalla
superficie alla camera magmatica. Tutto è codice: niente video, foto, immagini generate o CDN.

Regole comuni, nucleo condiviso e regia della collezione: [`docs/COLLECTION-VOL3.md`](../../docs/COLLECTION-VOL3.md)
(§4.2 per STRATUM). Precedenza: questo README > `docs/COLLECTION-VOL3.md` > regole generali della repo.

## Prompt del progetto

Sezione «WEBSITE 02 — STRATUM» del prompt originale, testuale (il prompt completo, con le regole comuni ai cinque
siti, è in `docs/COLLECTION-VOL3.md`, capitolo «Prompt originale»):

```text
WEBSITE 02 — STRATUM

Earth Is Not Silent

Settore

Geologia avanzata, esplorazione terrestre, ricerca ambientale e tecnologie per il sottosuolo.

Concept

Un viaggio interattivo dalla superficie terrestre fino alle profondità del pianeta.

Il browser diventa una macchina di esplorazione geologica.

Identità visiva

* Nero basaltico.
* Grigio minerale.
* Arancione magmatico.
* Beige sedimentario.
* Rame ossidato.
* Tipografia monumentale e brutalista.

L’estetica deve ricordare un documentario scientifico ad altissimo budget, combinato con un’esperienza museale contemporanea.

Hero experience

La scena iniziale mostra un enorme paesaggio montuoso tridimensionale.

Il terreno deve essere generato proceduralmente, con dettagli rocciosi, stratificazioni, nebbia volumetrica simulata e illuminazione cinematografica.

Il cursore modifica leggermente il punto di osservazione.

Dopo pochi istanti, una frattura attraversa il terreno.

La montagna si divide lentamente in due grandi blocchi.

L’utente può osservare una sezione geologica completa del sottosuolo.

Il titolo appare sopra il paesaggio:

THERE IS ANOTHER WORLD BENEATH YOUR FEET.

Esperienza durante lo scroll

Lo scroll controlla la discesa della telecamera attraverso differenti ambienti sotterranei.

La superficie scompare progressivamente.

Il visitatore attraversa:

* Strati sedimentari.
* Formazioni rocciose.
* Cavità cristalline.
* Faglie geologiche.
* Zone magmatiche.

Ogni ambiente deve avere materiali, illuminazione, densità atmosferica e comportamento visivo differenti.

Un indicatore laterale mostra la profondità raggiunta.

La narrazione deve essere continua, senza utilizzare cambi di pagina o tagli cinematografici artificiali.

Interazione distintiva

Il visitatore può esplorare una sezione tridimensionale del terreno attraverso un sistema interattivo di clipping.

Trascinando un controllo, può rimuovere progressivamente gli strati superficiali e osservare quelli sottostanti.

Può inoltre attivare una visualizzazione delle onde sismiche che attraversano le formazioni rocciose.

Le onde devono propagarsi attraverso shader animati.

Finale

La telecamera raggiunge una gigantesca camera magmatica.

La roccia incandescente si raffredda progressivamente, formando una struttura geometrica monolitica.

Da questa struttura emerge il logo STRATUM.

Tecnologie dominanti

Procedural terrain, displacement shaders, clipping planes, volumetric effects, noise functions, dynamic lighting, camera paths e GPU instancing.
```

## Brand e dati

- **Brand**: STRATUM, immaginario. Settore: geologia ed esplorazione del sottosuolo.
- **Nessun dato reale**: niente clienti, premi, certificazioni, risultati scientifici, prezzi, indirizzi o contatti.
  I testi descrivono strumenti del brand (le linee Carota, Colonna, Lente, Sismo, Termo: nomi di fantasia) senza
  affermare fatti. Le quote sono narrative: l'interfaccia le chiama sempre «profondità simulata», e la nota di
  concept in fondo alla pagina lo ripete.
- **Call to action**: nessuna vendita. Il finale offre «Ricomincia dalla superficie» e «Condividi».

## Direzione artistica e sistema visivo

Documentario scientifico e sala di museo: fondo scuro, didascalie beige da targhetta, un solo colore caldo.

| Elemento | Scelta |
|---|---|
| Palette | nero basaltico `#0c0b0a` (fondo), grigio minerale `#8a8780`, beige sedimentario `#d9c7a3` (testi, targhette, comandi), rame ossidato `#3f8f83` (onde P, cristalli), arancione magmatico `#ff4d12` **riservato** a onde S, magma e stato attivo dei comandi |
| Tipografia | **Archivo** variabile, maiuscolo monumentale: la larghezza del carattere cambia con la roccia (larga per i sedimenti, stretta e pesante per le colonne di basalto, leggera per i cristalli) ed è fissa per sezione; il moto passa solo da `transform`. **Chivo Mono** per dati, etichette e comandi. Entrambi in locale (`fonts/`, sottoinsieme latino) |
| Marchio | un quadrato tagliato in strati e sfalsato da una faglia; il logotipo ha gli stessi tagli (`media/logo.svg`, `media/favicon.svg`); il monolite del finale è lo stesso disegno in tre dimensioni |
| Interfaccia | testata minima, didascalie su targhetta scura, numerazione da tavola («Tav. 01», «N° 03») |
| Navigazione | una **carota di perforazione** laterale: otto segmenti (uno per battuta, cliccabili e raggiungibili da tastiera), una punta che scende con lo scroll e legge la profondità simulata |
| Loader | una stratificazione che si deposita dal basso: ogni strato è una tappa reale del caricamento |
| Post | bloom per soglia (lava, cristalli, orizzonte), foschia di calore nelle zone magmatiche, grana leggera, vignetta; nessuna fascia cinematografica |

## Storyboard

Lunghezza totale: 1530 vh. I valori di p sono misurati sulla timeline (`window.__exp.timeline.beats`).

| # | Battuta | Scroll (p) | Scena 3D | Camera | Testo | Transizione verso la successiva |
|---|---|---|---|---|---|---|
| 0 | Superficie | 0.000 – 0.105 | massiccio procedurale in due blocchi, nebbia analitica e banchi, luce radente, polvere; la frattura si apre da sola dopo pochi secondi e lo scroll la porta comunque a compimento (massimo dei due) | campo largo a est della frattura, lento avvicinamento, parallasse del puntatore | THERE IS ANOTHER WORLD BENEATH YOUR FEET. | il blocco est si allontana ancora, la macchina sale sopra di lui |
| 1 | Sezione | 0.105 – 0.255 | parete di frattura con gli strati; taglio con tappo pieno; onde P e S; ipocentro | ferma sulla parete, ruotabile dal visitatore | LA SEZIONE + comandi | la macchina si porta sopra la frattura e lo sguardo ruota verso il basso |
| 2 | Strati sedimentari | 0.255 – 0.366 | tuffo nel canyon; il pozzo continua gli stessi strati della parete, con cenge dove la roccia è tenera; pulviscolo nel fascio del faro | discesa lungo l'asse, punto di fuga a destra del testo | STRATI SEDIMENTARI | gli strati finiscono contro il basalto |
| 3 | Formazioni rocciose | 0.366 – 0.477 | anfiteatro di colonne esagonali istanziate | rallenta sopra l'imbuto, poi si infila nella gola | FORMAZIONI ROCCIOSE | la gola si apre nella cavità |
| 4 | Cavità cristalline | 0.477 – 0.601 | geode d'agata scura, cristalli istanziati con rifrazione finta e dispersione, scintille | si accosta alla parete, lo sguardo sale sui cristalli | CAVITÀ CRISTALLINE | la cavità si richiude nel pozzo |
| 5 | Faglie geologiche | 0.601 – 0.712 | strati sfalsati da tre piani di faglia, roccia macinata lungo i piani, onde in viaggio, micro-scossa | discesa con rollio | FAGLIE GEOLOGICHE | la roccia si scurisce, compaiono le prime vene |
| 6 | Zone magmatiche | 0.712 – 0.824 | basalto nero, rete di vene incandescenti che si infittisce, foschia di calore, braci che salgono | discesa verso il bagliore | ZONE MAGMATICHE | il pozzo sbuca nella volta |
| 7 | Camera magmatica | 0.824 – 1.000 | volta, lago di lava a placche, massa incandescente che si raffredda e diventa il monolite con i tagli del marchio | gru verso il basso, carrello indietro fino alla vista frontale | CAMERA MAGMATICA, poi logotipo, «Earth Is Not Silent», Ricomincia, Condividi | — |

Non ci sono tagli: la camera percorre un solo tracciato a chiavi e ogni parametro di scena è funzione di p, quindi lo
scroll è reversibile (verificato: scarto 0.0000 tra andata e ritorno).

## Tecnologie scelte e perché

- **Three.js r170, WebGL 2, moduli ES nativi, import map**: nessuna compilazione, ogni cartella è pubblicabile così com'è.
- **Geometria procedurale rasterizzata con piani di taglio** (tecnica dominante): il prompt chiede una sezione
  geologica *solida* che si possa tagliare. Con la rasterizzazione il taglio è uno scarto di frammenti più una
  seconda passata («tappo») che chiude il solido alla quota del piano: la sezione è piena, mai cava.
- **Roccia senza texture**: il colore è una funzione della posizione (coordinata stratigrafica = quota + pieghe;
  una tabella di 16 unità dà colore, durezza e velocità delle onde). La stessa funzione esiste in JS (`js/world.js`):
  serve alla geometria (le cenge del pozzo), alla lettura del taglio («affiora: …») e alla scelta dell'ipocentro.
- **Shader scritti a mano** (`ShaderMaterial`): strati, rilievo dalle derivate, nebbia d'altezza con soluzione
  analitica, onde come funzione di distanza e tempo, rampa del calore, morphing del monolite nel vertex shader.
- **GPU instancing**: colonne di basalto e cristalli sono `InstancedMesh` (misurato, livello «mid»: 460 colonne e
  661 cristalli; livello «low»: 284 e 476).
- **GSAP ScrollTrigger + Lenis** (dal nucleo condiviso) per la timeline 0…1 e lo scroll morbido.
- **Nucleo condiviso** `shared/engine/vol3/`: stage, risoluzione dinamica, post (bloom HDR), rig della camera,
  rumori GLSL, livelli di qualità, ciclo di caricamento.

## Architettura

```
index.html            otto sezioni (battute), testi, comandi, marchio in SVG
style.css             sistema visivo, telefono verticale e orizzontale, fallback, reduced-motion
main.js               avvio, tappe del loader, fotogramma (stato → uniform), moduli tardivi, API di prova
js/world.js           costanti del mondo, curva di frattura, strati (gemelli JS degli shader), zone, asse del pozzo,
                      profondità simulata
js/direction.js       chiavi della camera per battuta (con varianti verticali), parametri d'atmosfera per zona
js/terrain.js         campo di quota, due blocchi (superficie, parete, tappo), cielo, nebbia, polvere, raycast analitico
js/shaft.js           pozzo (un solo tubo, cinque rocce), colonne e cristalli istanziati, pulviscolo, scintille, braci
js/chamber.js         volta, lago di lava, monolite (geometria con due stati per vertice), braci
js/ui.js              loader, carota di profondità, comandi della sezione, finale, fallback
js/shaders/common.js  STRATA, WAVES, BUMP, nebbie, HEAT, LAMP: blocchi GLSL condivisi
js/shaders/*.js       shader di paesaggio, sottosuolo, camera magmatica, passata finale
_shared/              copia generata del nucleo (node scripts/sync-shared.mjs stratum): non modificare a mano
```

- **Caricamento a tappe reali**: dentro il loader si costruisce solo la superficie (campo di quota, due blocchi,
  cielo e nebbia, polvere, compilazione dei programmi). Pozzo e camera magmatica sono moduli importati dopo
  l'ingresso, mentre la montagna si spacca, e i loro programmi si compilano prima che servano.
- **Scene**: una sola scena Three. Ogni gruppo si accende solo nell'intervallo di p in cui può essere visto
  (misurato a metà battuta, livello «mid»: da 223 192 triangoli e 17 chiamate in superficie a 10 726 e 12 nel finale).
- **Shader principali**: blocchi del paesaggio (TOP / WALL / CAP da un solo sorgente), cielo, nebbia, polvere; tubo
  del pozzo (peso di ogni roccia in funzione della quota), colonne, cristalli, particelle; volta, lago, monolite;
  passata finale (esposizione, foschia di calore, grana, vignetta).
- **API di prova**: `window.__exp.debug` (stato, piano di taglio, onde, uniform, regia); `?open=1` forza la
  frattura aperta, `?scale=` fissa la risoluzione.

## Interazione distintiva: la sezione

Nella battuta «Sezione» il visitatore ha tre strumenti, tutti collegati alla scena e verificati da
`scripts/actions/stratum.mjs`:

1. **Taglio**: un cursore (`input type="range"`, quindi tastiera e lettori di schermo compresi) abbassa il piano
   di taglio. I frammenti sopra il piano sono scartati e un tappo chiude il solido; la lettura dice quanti metri
   simulati sono stati rimossi e quale unità affiora.
2. **Onde sismiche**: un tasto le accende. Due famiglie partono dall'ipocentro a intervalli regolari: P (rame,
   veloci, fronte sottile) e S (arancione, lente, fronte largo). Il raggio del fronte è tempo × velocità × velocità
   relativa dello strato in cui cade il frammento: l'anello si spezza ai giunti. È una funzione, non una simulazione.
3. **Ipocentro e vista**: un clic o un tocco sulla sezione sposta l'ipocentro nel punto colpito (raycast analitico
   sul solido tagliato); il tasto «Sposta l'ipocentro» fa lo stesso da tastiera tra quattro punti. Trascinare ruota
   la vista; le due frecce fanno lo stesso da tastiera.

Fuori dalla battuta i comandi si spengono e la scena torna a seguire lo scroll.

## Mobile

- Regia verticale dedicata: ogni chiave della camera ha una variante per il telefono; i testi stanno in basso, la
  carota resta a destra con bersagli da 44 px.
- Telefono in orizzontale: layout a sé (`max-height: 480px`) e regia da scrivania; la scelta della regia si rifà a
  ogni fotogramma, quindi ruotare il telefono non richiede ricarica.
- Comandi della sezione a tutta larghezza in basso; trascinare di lato ruota, un tocco sceglie l'ipocentro.
- Livello «low»: meno triangoli e istanze, niente MSAA, risoluzione dinamica.
- Corpi dei titoli calibrati sulla riga più lunga (misurata): nessun titolo tagliato a 320 e 390 px, nessuno
  scroll orizzontale in verticale e in orizzontale (verificato da `check`).

## Accessibilità

- Un solo `h1`, un `h2` per ogni battuta successiva e per il logotipo finale, `lang="it"` sulla pagina e
  `lang="en"` sul titolo e sul motto in inglese.
- Collegamento «Salta al contenuto»; carota di profondità come `nav` con `aria-current` sulla battuta attiva.
- Comandi nativi: `range` con etichetta e descrizione, tasti con `aria-pressed` e `aria-label`; fuoco visibile.
- Il canvas è decorativo (`aria-hidden`): tutto il racconto è nel DOM.
- `prefers-reduced-motion`: timeline senza inerzia e salti immediati, niente apertura automatica della frattura
  (la apre solo lo scroll), niente micro-scossa, onde più lente, foschia di calore ridotta (verificato da `check`:
  `motion 0.25`, nessun errore).
- **Senza WebGL 2** resta una pagina editoriale leggibile con gli stessi testi e una nota che lo dichiara
  (verificato: 28 testi visibili, nessun errore).
- Contesto WebGL perso e ripristinato senza ricaricare (verificato da `check`).

## Performance misurate

Misure di `scripts/vol3.mjs perf` (scroll reale con la rotella lungo tutta la pagina) su **GPU software**
(SwiftShader, 4 core condivisi con altri processi: carico medio della macchina tra 2.6 e 4 durante le misure, che
tra una corsa e l'altra oscillano di qualche punto). Non sono fps
di hardware reale, che qui non è stato misurato.

| Misura | Desktop 1440×900 | Mobile 390×844 |
|---|---|---|
| Livello di qualità | mid | low |
| Risoluzione di rendering (inizio → fine) | scala 0.8 → 0.4, 576×360 | scala 0.8 → 0.75, 292×633 |
| fps medi | 18.1 | 30.2 |
| Tempo di frame p50 / p95 / p99 | 50 / 83.4 / 100.1 ms | 33.3 / 50 / 50.1 ms |
| Frame oltre 33 ms | 88.9 % | 28.9 % |
| Caricamento (fino a `ready`) | 4029 ms | 2833 ms |
| Long task più lungo al caricamento | 481 ms | 384 ms |
| Long task durante lo scroll (numero / più lungo) | 531 / 277 ms | 23 / 300 ms |
| LCP | 496 ms | 360 ms |
| CLS | 0.0005 | 0.002 |
| INP (click) | 104 ms | 80 ms |
| Chiamate / triangoli (ultimo frame, finale) | 12 / 10 726 | 10 / 6 126 |
| Heap JS | 14 MB | 11 MB |
| Risorse trasferite | 1122 KB | 1122 KB |
| Errori in console | 0 | 0 |

Cosa è stato fatto per il costo per pixel: rumore fine calcolato solo dove è risolvibile, nebbia che scarta i
frammenti prima del rumore, colonne ordinate dall'alto, gruppi spenti fuori dal loro intervallo, particelle senza
stato su CPU. Su renderer software il sito lo riconosce, spegne l'MSAA e lascia scendere la risoluzione dinamica
fino a 0.4 (altrimenti 0.6 / 0.55 / 0.5 secondo il livello): la tabella è misurata in questa condizione.

## Avvio in locale e deploy

```bash
node scripts/sync-shared.mjs stratum                      # rigenera sites/stratum/_shared
python3 -m http.server 8080 --directory sites/stratum      # poi http://127.0.0.1:8080/
```

Verifiche:

```bash
NODE_PATH=$(npm root -g) node scripts/test-sites.mjs --only=stratum
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=stratum --vp=desktop,mobile --query="scale=0.6"
NODE_PATH=$(npm root -g) node scripts/vol3.mjs check --site=stratum --actions=scripts/actions/stratum.mjs
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=stratum
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=stratum --mobile
```

**Netlify**: la cartella è statica e completa. `netlify.toml` ha `publish = "."` e nessun comando di build; base
directory `sites/stratum`. Prima del deploy va rigenerata `_shared/`.

## Quality gate

Voti 1–10 sui quindici criteri del §10 del prompt. «Misurato» = c'è un numero o un controllo automatico;
«soggettivo» = giudizio sugli screenshot, guardati uno a uno su desktop, telefono verticale e orizzontale.

| # | Criterio | Voto | Tipo | Nota |
|---|---|---|---|---|
| 1 | Originalità creativa | 8 | soggettivo | la carota di perforazione come navigazione, il marchio che torna come monolite, la larghezza del carattere che cambia con la roccia |
| 2 | Impatto della prima schermata | 8 | soggettivo | titolo monumentale sul massiccio in controluce; su telefono la metà bassa resta scura finché la frattura non si apre |
| 3 | Qualità del rendering 3D | 7 | soggettivo | forte in sezione, sedimenti, cristalli e finale; valutato solo su GPU software e a risoluzione ridotta |
| 4 | Qualità dei materiali | 7 | soggettivo | strati e cristalli convincenti; le teste delle colonne di basalto restano un po' piatte |
| 5 | Fluidità delle animazioni | 6 | misurato | 18.1 fps desktop e 30.2 mobile su GPU software; scroll reversibile con scarto 0.0000; nessuna misura su hardware reale |
| 6 | Qualità tipografica | 8 | soggettivo + misurato | sistema coerente; nessun titolo tagliato alle larghezze misurate (320, 390, 844, 1024, 1440 px) |
| 7 | Coerenza narrativa | 8 | soggettivo | una sola discesa senza tagli, dalla superficie al marchio |
| 8 | Innovazione delle interazioni | 8 | misurato + soggettivo | taglio solido, onde per strato, ipocentro a clic: 8 controlli automatici superati sulla sezione |
| 9 | Usabilità | 8 | misurato | salti dalla carota, «Ricomincia», rotella avanti e indietro: superati |
| 10 | Accessibilità | 8 | misurato | tastiera sul taglio verificata, reduced-motion e fallback senza WebGL verificati; non provato con un lettore di schermo reale |
| 11 | Esperienza mobile | 7 | soggettivo + misurato | regia verticale e orizzontale, nessuno scroll orizzontale; provata solo in emulazione |
| 12 | Performance | 6 | misurato | vedi tabella; long task fino a 481 ms al caricamento |
| 13 | Stabilità tecnica | 9 | misurato | 20 controlli su 20, console pulita, contesto WebGL ripristinato |
| 14 | Memorabilità del brand | 8 | soggettivo | marchio, logotipo e monolite sono lo stesso segno |
| 15 | Differenziazione dagli altri quattro | 8 | soggettivo | l'unico sito minerale, scuro e «museale», con geometria rasterizzata e piani di taglio come tecnica dominante |

## Limiti noti

- **Nessuna misura su hardware reale**: fps e fluidità sono misurati solo su GPU software. Su quella GPU il desktop
  resta sotto i 30 fps (18.1) e l'immagine, a scala 0.4 e senza MSAA, è morbida.
- **Browser**: provato solo in Chromium senza interfaccia (Playwright). Safari e Firefox non sono stati provati; il
  ramo che riconosce il renderer software in Firefox non è verificato.
- **Caricamento**: campo di quota e geometrie si costruiscono sul thread principale (a tappe, non in un worker):
  restano long task fino a circa mezzo secondo durante il loader.
- **Nebbia «volumetrica»**: è simulata (nebbia d'altezza analitica più banchi di rumore su piani), non un volume
  attraversato a passi.
- **Cristalli**: sono opachi; rifrazione e dispersione sono finte (un ambiente procedurale letto lungo il raggio
  rifratto), non c'è trasmissione reale.
- **Onde sismiche**: una funzione di distanza e tempo con una velocità per strato presa da una tabella narrativa,
  non una simulazione fisica.
- **Basalto**: le teste delle colonne viste da vicino sono il materiale meno riuscito.
- **Rotazione del telefono**: la regia cambia di colpo, senza dissolvenza tra le due.
- **Condividi**: usa il foglio di condivisione del sistema dove esiste, altrimenti copia il link; il tasto non
  compare se il browser non offre nessuna delle due cose.
- **Audio**: assente per scelta.
