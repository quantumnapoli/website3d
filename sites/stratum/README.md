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
| 3 | Formazioni rocciose | 0.366 – 0.477 | anfiteatro a gradoni di colonne di basalto: prismi esagonali istanziati, opachi e a contatto, con le teste a quote diverse | rallenta sopra l'imbuto, poi si infila nella gola | FORMAZIONI ROCCIOSE | la gola si apre nella cavità |
| 4 | Cavità cristalline | 0.477 – 0.601 | geode d'agata scura, cristalli istanziati con rifrazione finta e dispersione, scintille | si accosta alla parete, lo sguardo sale sui cristalli | CAVITÀ CRISTALLINE | la cavità si richiude nel pozzo |
| 5 | Faglie geologiche | 0.601 – 0.712 | strati sfalsati da tre piani di faglia, roccia macinata lungo i piani, onde in viaggio, micro-scossa; in fondo al pozzo il bagliore lontano del magma | discesa con rollio | FAGLIE GEOLOGICHE | la roccia si scurisce, compaiono le prime vene |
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
- **Shader scritti a mano** (`ShaderMaterial`): strati, grana, nebbia d'altezza con soluzione analitica, onde come
  funzione di distanza e tempo, rampa del calore, morphing del monolite nel vertex shader.
- **Grana minerale per frammento** (`GRAIN` in `js/shaders/common.js`): rumore di valore con interpolazione
  quintica e gradiente in forma chiusa, sommato in ottave a banda limitata (un'ottava entra solo se il suo periodo
  copre qualche pixel) con il dominio ruotato tra un'ottava e l'altra. La normale si piega con quel gradiente,
  frammento per frammento. Le derivate di schermo valgono per blocchi di 2×2 pixel: usate sul rumore fine davano
  una grana a quadretti e, sui rilievi ripidi o lucidi, una luce a blocchi. Ovunque la pendenza si possa scrivere
  in forma chiusa la normale si piega per frammento: grana, laminazioni, smusso degli strati, bande dell'agata,
  solco delle faglie. Alle derivate di schermo restano i giunti della parete di basalto e le vene del magma (celle
  di Worley, senza gradiente in forma chiusa): lì il rilievo piega solo la luce diffusa, non il riflesso del faro.
- **Faglie senza scaletta**: la coordinata stratigrafica salta oltre ogni piano di faglia, quindi le larghezze di
  sfumatura si calcolano sulla coordinata continua, non su quella che salta. Entro mezzo pixel dal piano si
  mescolano strati e fronte d'onda delle due facce. Il solco di roccia macinata ha un fianco in luce e uno in
  ombra, e il passaggio è più stretto di un pixel: la luce del faro si calcola in quattro punti lungo l'impronta
  del pixel e se ne fa la media. Fascia scura e filo chiaro al centro non scendono mai sotto il pixel di larghezza.
- **Confini di strato netti ma lisci**: lo smusso tra due unità di durezza diversa ha una pendenza nota in forma
  chiusa e una larghezza che non scende sotto i tre pixel (`fwidth`); il giunto scuro è largo almeno un pixel; sul
  confine il fronte delle onde è la miscela dei fronti delle due unità, non un fronte a velocità intermedia.
- **Bordo del taglio**: il tappo ha una copertura calcolata per frammento (`fwidth` della quota) e, dove c'è MSAA,
  esce come alpha-to-coverage; lungo il bordo prende l'ombreggiatura del terreno che tocca.
- **GPU instancing**: colonne di basalto e cristalli sono `InstancedMesh` (letto dalla scena, livello «mid»: 504
  colonne e 661 cristalli; livello «low»: 335 e 476). Le colonne sono prismi a contatto su una griglia a nido d'ape;
  la normale di faccia è in forma chiusa, quindi gli spigoli restano puliti.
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
js/shaft.js           pozzo (un solo tubo, cinque rocce), colonne e cristalli istanziati, pulviscolo, scintille, braci,
                      bagliore del fondo
js/chamber.js         volta, lago di lava, monolite (geometria con due stati per vertice), braci
js/ui.js              loader, carota di profondità, comandi della sezione, finale, fallback
js/shaders/common.js  GRAIN, STRATA, WAVES, BUMP, nebbie, HEAT, LAMP: blocchi GLSL condivisi
js/shaders/*.js       shader di paesaggio, sottosuolo, camera magmatica, passata finale
_shared/              copia generata del nucleo (node scripts/sync-shared.mjs stratum): non modificare a mano
```

- **Caricamento a tappe reali**: dentro il loader si costruisce solo la superficie (campo di quota, due blocchi,
  cielo e nebbia, polvere, compilazione dei programmi). Pozzo e camera magmatica sono moduli importati dopo
  l'ingresso, mentre la montagna si spacca, e i loro programmi si compilano prima che servano.
- **Scene**: una sola scena Three. Ogni gruppo si accende solo nell'intervallo di p in cui può essere visto
  (misurato a metà battuta, livello «mid»: da 223 192 triangoli e 17 chiamate in superficie a 10 726 e 12 nel finale).
- **Shader principali**: blocchi del paesaggio (TOP / WALL / CAP da un solo sorgente), cielo, nebbia, polvere; tubo
  del pozzo (peso di ogni roccia in funzione della quota), colonne, cristalli, particelle, bagliore del fondo;
  volta, lago, monolite; passata finale (esposizione, foschia di calore, grana, vignetta).
- **Fondo del pozzo**: guardando in basso non c'è mai nero con punti chiari. Il pulviscolo è fatto di granelli
  larghi, caldi e molto trasparenti, che si spengono quando scenderebbero sotto qualche pixel; la bocca in fondo è
  chiusa da un disco che vale la foschia della zona (roccia buia) e, dalle faglie in giù, un bagliore rosso senza
  bordo, che si dissolve quando la camera magmatica vera entra in scena.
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

Misure di `scripts/vol3.mjs perf` (scroll reale con la rotella lungo tutta la pagina). **Tutte le misure sono su
GPU software** (SwiftShader su CPU, 4 core condivisi con altri processi: carico medio della macchina tra 1.7 e 2.4
all'avvio di ogni corsa). Non sono fps di hardware reale, che qui non è stato misurato.

Il sito ha due profili grafici, e le misure sono due per ogni formato:

- **Profilo ridotto per renderer software**: quando il sito riconosce un renderer software (`softwareRenderer()`
  in `main.js`) spegne l'MSAA e lascia scendere la risoluzione dinamica fino a 0.4. È ciò che vede chi apre il sito
  senza accelerazione grafica. Comando: `vol3.mjs perf` (file `perf-desktop.json`, `perf-mobile.json`).
- **Profilo pieno**: quello di una GPU vera. MSAA 4× / 2× / assente secondo il livello di qualità, risoluzione
  dinamica con minimo 0.6 / 0.55 / 0.5. Qui si ottiene con `--hw`, che nasconde il nome del renderer: la scena è
  quella piena, ma a disegnarla è sempre la CPU, quindi gli fps di questa colonna dicono quanto costa il profilo
  pieno su una GPU software, non come gira su una GPU vera (file `perf-desktop-hw.json`, `perf-mobile-hw.json`).

| Misura | Desktop, profilo ridotto | Desktop, profilo pieno (`--hw`) | Mobile, profilo ridotto | Mobile, profilo pieno (`--hw`) |
|---|---|---|---|---|
| Formato | 1440×900 | 1440×900 | 390×844 | 390×844 |
| Livello di qualità | mid | mid | low | low |
| MSAA | assente | 2× | assente | assente |
| Risoluzione (fine caricamento → fine scroll) | scala 0.8 → 0.4, 576×360 | scala 0.6 → 0.55, 792×495 | scala 0.8 → 0.65, 253×548 | scala 0.8 → 0.75, 292×633 |
| fps medi | 17.3 | 7.8 | 32.9 | 28.5 |
| Tempo di frame p50 / p95 / p99 | 50 / 100 / 116.8 ms | 116.7 / 183.4 / 233.3 ms | 33.3 / 50 / 50.1 ms | 33.3 / 50 / 66.7 ms |
| Frame oltre 33 ms | 89.3 % | 100 % | 23 % | 32.5 % |
| Caricamento (fino a `ready`) | 4194 ms | 4624 ms | 2721 ms | 3078 ms |
| Long task più lungo al caricamento | 479 ms | 616 ms | 429 ms | 633 ms |
| Long task durante lo scroll (numero / più lungo) | 603 / 575 ms | 853 / 589 ms | 15 / 516 ms | 41 / 508 ms |
| LCP | 384 ms | 476 ms | 312 ms | 316 ms |
| CLS | 0.0005 | 0.0005 | 0.002 | 0.002 |
| INP (click) | 88 ms | 240 ms | 80 ms | 64 ms |
| Chiamate / triangoli (ultimo frame, finale) | 12 / 10 726 | 12 / 10 726 | 10 / 6 126 | 10 / 6 126 |
| Heap JS | 14 MB | 15 MB | 11 MB | 11 MB |
| Risorse trasferite | 1144 KB | 1144 KB | 1144 KB | 1144 KB |
| Errori in console | 0 | 0 | 0 | 0 |

Come leggere la tabella:

- **Mobile**: i due profili sono la stessa scena. Al livello «low» l'MSAA è spento comunque; la differenza tra
  32.9 e 28.5 fps si accompagna a una scala finale diversa della risoluzione dinamica (0.65 in una corsa, 0.75
  nell'altra, cioè un quarto di pixel in meno); in corse precedenti entrambe erano a 0.75, con 28.1 e 28.5 fps.
- **Desktop**: il profilo pieno, disegnato dalla CPU, scende a 7.8 fps con la scala al minimo (0.55). È il costo
  di MSAA e di una risoluzione quasi doppia in pixel su un renderer software, non una previsione per una GPU vera.
- **Variazione tra corse**: i valori dipendono molto dal carico della macchina. Dopo le correzioni della grana il
  desktop a profilo ridotto ha dato, in quattro corse, tra 15.4 e 19.0 fps (11.7 in una quinta, con il carico salito
  a 7); nelle due serie di misure il long task più lungo è andato da 336 a 589 ms durante lo scroll e da 383 a
  633 ms al caricamento. La tabella riporta l'ultima corsa di ogni colonna, fatta sul codice definitivo.
- **Costo delle correzioni di shading**, misurato con confronti diretti a corse alternate contro la versione
  precedente. Grana per frammento al posto del rilievo dalle derivate di schermo: 17.4 e 18.3 fps prima, 16.3 e
  15.4 dopo (circa due fps su GPU software, dello stesso ordine della variazione tra corse). Faglie e bande
  dell'agata per frammento, a progresso fisso e scala 1, profilo pieno, tempo medio di frame prima → dopo su due
  corse: desktop 224 → 230 ms nella geode, 323 → 299 ms nelle faglie, 318 → 322 ms nel magma; mobile 49.2 →
  50.5 ms, 71.4 → 67.7 ms, 66.3 → 65.6 ms. Nessuna differenza fuori dal rumore (le due corse della stessa versione
  distano fino a 43 ms su desktop e 7 ms su mobile).

Cosa è stato fatto per il costo per pixel: ottave di grana calcolate solo dove sono risolvibili (banda limitata),
nebbia che scarta i frammenti prima del rumore, colonne ordinate dall'alto, gruppi spenti fuori dal loro
intervallo, particelle senza stato su CPU.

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
# profilo pieno (nasconde il nome del renderer: il sito non riconosce la GPU software)
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=stratum --hw --vp=desktop --out=.test-output/stratum/shots-hw
# faglie, geode e vene da guardare ingrandite (confini continui, niente blocchi di 2×2 pixel)
NODE_PATH=$(npm root -g) node scripts/vol3.mjs shots --site=stratum --hw --vp=desktop,mobile --points=0.657,0.55,0.72 --out=.test-output/stratum/shots-hw-faglie
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=stratum --hw
NODE_PATH=$(npm root -g) node scripts/vol3.mjs perf --site=stratum --mobile --hw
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
| 3 | Qualità del rendering 3D | 7 | soggettivo | forte in sezione, sedimenti, cristalli e finale; valutato solo su GPU software, a profilo ridotto e a profilo pieno (`--hw`: scala 1, MSAA 2×) |
| 4 | Qualità dei materiali | 7 | soggettivo | strati con grana continua e confini lisci (anche a cavallo delle faglie), agata levigata senza blocchi, cristalli convincenti, basalto scuro a colonne a contatto; a profilo ridotto (scala fino a 0.4, senza MSAA) l'immagine resta morbida |
| 5 | Fluidità delle animazioni | 6 | misurato | su GPU software 17.3 fps desktop e 32.9 mobile a profilo ridotto, 7.8 e 28.5 a profilo pieno; scroll reversibile con scarto 0.0000; nessuna misura su hardware reale |
| 6 | Qualità tipografica | 8 | soggettivo + misurato | sistema coerente; nessun titolo tagliato alle larghezze misurate (320, 390, 844, 1024, 1440 px) |
| 7 | Coerenza narrativa | 8 | soggettivo | una sola discesa senza tagli, dalla superficie al marchio |
| 8 | Innovazione delle interazioni | 8 | misurato + soggettivo | taglio solido, onde per strato, ipocentro a clic: 8 controlli automatici superati sulla sezione |
| 9 | Usabilità | 8 | misurato | salti dalla carota, «Ricomincia», rotella avanti e indietro: superati |
| 10 | Accessibilità | 8 | misurato | tastiera sul taglio verificata, reduced-motion e fallback senza WebGL verificati; non provato con un lettore di schermo reale |
| 11 | Esperienza mobile | 7 | soggettivo + misurato | regia verticale e orizzontale, nessuno scroll orizzontale; provata solo in emulazione |
| 12 | Performance | 6 | misurato | vedi tabella; long task fino a 633 ms al caricamento e fino a 589 ms durante lo scroll |
| 13 | Stabilità tecnica | 9 | misurato | 20 controlli su 20, console pulita, contesto WebGL ripristinato |
| 14 | Memorabilità del brand | 8 | soggettivo | marchio, logotipo e monolite sono lo stesso segno |
| 15 | Differenziazione dagli altri quattro | 8 | soggettivo | l'unico sito minerale, scuro e «museale», con geometria rasterizzata e piani di taglio come tecnica dominante |

## Limiti noti

- **Nessuna misura su hardware reale**: fps e fluidità sono misurati solo su GPU software. Su quella GPU il desktop
  resta sotto i 30 fps (17.3 a profilo ridotto, 7.8 a profilo pieno) e l'immagine del profilo ridotto, a scala 0.4
  e senza MSAA, è morbida.
- **Profilo ridotto e livello «low»**: senza MSAA (profilo ridotto, e telefoni anche a profilo pieno) gli spigoli
  della geometria (cresta tra tappo e parete, orli degli anelli del pozzo) restano a gradini, più evidenti a scala
  bassa; la grana, i confini di strato e le faglie sono continui anche lì. Con il taglio attivo, sul
  bordo lontano del tappo visto di striscio restano chiazze scure: è il terreno più basso del piano, ancora
  nell'ombra dei rilievi che il taglio ha tolto (le ombre d'orizzonte sono precalcolate e si liberano solo
  nelle prime 2.5 unità sotto il piano).
- **Bagliore del fondo**: guardando in basso dal pozzo non si vede la camera magmatica vera, ma un disco con uno
  shader che ne imita il calore da lontano e che si dissolve quando la camera vera entra in scena.
- **Browser**: provato solo in Chromium senza interfaccia (Playwright). Safari e Firefox non sono stati provati; il
  ramo che riconosce il renderer software in Firefox non è verificato.
- **Caricamento**: campo di quota e geometrie si costruiscono sul thread principale (a tappe, non in un worker):
  restano long task fino a circa 0.6 secondi durante il loader (misurati: tra 383 e 633 ms). Anche durante lo
  scroll c'è almeno un long task lungo (il più lungo misurato: tra 336 e 589 ms); la causa non è stata isolata.
- **Nebbia «volumetrica»**: è simulata (nebbia d'altezza analitica più banchi di rumore su piani), non un volume
  attraversato a passi.
- **Cristalli**: sono opachi; rifrazione e dispersione sono finte (un ambiente procedurale letto lungo il raggio
  rifratto), non c'è trasmissione reale.
- **Onde sismiche**: una funzione di distanza e tempo con una velocità per strato presa da una tabella narrativa,
  non una simulazione fisica.
- **Basalto**: crepe, giunti e fratture trasversali delle colonne sono disegnati nello shader, non modellati; la
  sala è volutamente scura e si legge soprattutto nel fascio del faro.
- **Rotazione del telefono**: la regia cambia di colpo, senza dissolvenza tra le due.
- **Condividi**: usa il foglio di condivisione del sistema dove esiste, altrimenti copia il link; il tasto non
  compare se il browser non offre nessuna delle due cose.
- **Audio**: assente per scelta.
