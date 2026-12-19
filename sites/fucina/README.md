# FUCINA — Sei forme, sei mestieri

Sito 7 della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`). Valgono le deroghe della collezione:
nessun video, brand di fantasia, nessun link esterno. Dalla «passata wow» (vedi in fondo) le sei forme sono **3D vero** in
Three.js; il layout resta piatto.

## Prompt del progetto

Prompt del committente (testuale, 19/12/2026), da `docs/COLLECTION-VOL3.md`:

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato (pin, solo studio, non in repo): bento neo-brutalista in una cornice nera arrotondata, con un mucchio
di forme 3D gonfie e lucide che escono dal riquadro e liquidi arancio e viola attorno.

## Dati del progetto

- **Brand**: FUCINA (di fantasia)
- **Settore** (`sector` in `sites.json`): `creative-platform` — piattaforma online per creativi
- **Sito ufficiale**: nessuno
- **Pubblico / obiettivo**: dimostrare una meccanica pseudo-3D su un layout piatto
- **Materiali forniti**: solo l'immagine di riferimento
- **Informazioni verificate**: nessuna. Nomi degli studi, prezzi e testi sono inventati e dichiarati tali nella `concept-note`.
  Nessun numero di utenti: i due contatori contano azioni di chi guarda (forme spostate, celle girate, attrezzi accesi).

## Concept

- **Idea portante**: sei forme gonfie stanno per sei mestieri (stella = illustrazione, fiore = identità, sfera = fotografia,
  disco = suono, cubo = modelli 3D, anello = motion). Il sito è un banco di lavoro a bento; le forme non stanno mai dentro le celle.
- **Oggetti protagonisti**: sei ritagli generati su trasparente, ognuno con la sua sagoma nera piena usata come ombra.
- **Meccanica pseudo-3D**: le forme stanno su un piano davanti alla cornice; ognuna ha una profondità che decide parallasse,
  scala al passaggio del puntatore e distanza dell'ombra. Con lo scroll la cornice si inclina all'indietro (`rotateX` in
  prospettiva), le forme si allargano, salgono e crescono, poi il bento si riassetta con FLIP (traslazione della cella, scala dello
  sfondo con raggio corretto, contenuti A/B in dissolvenza). Su touch le forme si trascinano (gesto orizzontale, lo scroll
  verticale resta libero), rimbalzano al loro posto e fluttuano da sole.
- **Palette e font**: lilla `#cdbdf2`, pesca `#ffcf9e`, arancio `#ff5a1f`, viola `#7a4dff`, nero `#0d0d0d`, carta `#fffdf8`.
  Unbounded (titoli) e Instrument Sans (testo).
- **Call to action**: nessuna esterna. Il finale ha un pulsante che riporta in cima.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, 1k, 1:1, sfondo trasparente)

Sei immagini in un solo invio, nessuna rigenerata. Crediti: non riportati dallo strumento; stima della collezione circa 2,5 per
immagine, quindi circa 15. Ogni prompt chiude con "no text, no letters, no logo, no brand marks, no watermark".

| file | prompt (sintesi) | peso |
|---|---|---|
| `media/stella.webp` | puffy inflated five-point star, glossy warm yellow vinyl, three-quarter front view | 58 KB |
| `media/fiore.webp` | chunky six-petal flower of bulbous lobes, velvety flocked cobalt blue | 131 KB |
| `media/sfera.webp` | polished chrome sphere reflecting lilac and orange panels | 67 KB |
| `media/disco.webp` | thick round disc with ribbed knurled edge, matte turquoise rubber | 58 KB |
| `media/cubo.webp` | solid glass cube with rounded edges, pale violet tint | 122 KB |
| `media/anello.webp` | fat inflated torus like a pool float, glossy orange vinyl | 73 KB |

`media/*-ombra.webp` (3-5 KB) sono le sagome nere ricavate dall'alfa con PIL. `media/thumb.jpg` è un ritaglio dello screenshot
desktop dell'hero. Codice a barre, bollino con testo sul bordo, frecce, campioni colore e liquidi sono SVG/CSS.

## Storyboard

| # | Scena (`id`) | Scroll | Profondità | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | `hero` | pinned 260%: cornice inclinata, forme fuori, FLIP verso la seconda disposizione | forme su 6 profondità, liquidi dietro e gocce davanti | «Accesa» a lettere, poi «Sei forme. Sei mestieri.» | le celle cambiano posto e misura |
| 2 | `categorie` | pinned 230%: sei tessere colorate diventano un elenco; la riga attiva si allarga oltre la cornice | le forme passano dal centro della tessera al bordo destro, fuori dal riquadro | titolo a lettere | FLIP griglia → righe |
| 3 | `strumenti` | scrub: la sfera rotola sui sei tondi e li accende | sfera con ombra, salta su ogni tondo, esce dalla cornice ai due lati | barra di ricerca che scrive | su mobile il nastro scorre sotto la sfera |
| 4 | `passi` | pinned 220%: tre celle arrivano da davanti allo schermo e si impilano in profondità | carte con ombra piena, forme agganciate all'angolo | numeri grandi | le carte sotto arretrano e ruotano |
| 5 | `creativi` | ingresso a cascata | celle che si girano (rotateY), forma che salta sull'angolo, inclinazione al passaggio | nomi di fantasia sul retro | contatore «celle girate» |
| 6 | `fine` | pinned 190%: due saracinesche chiudono il bento, la cornice si rimpicciolisce, le forme si ammucchiano davanti | forme da fuori schermo | logo bianco nella cornice chiusa | pulsante «Riaccendi il banco» |

## Checklist (adattata alle deroghe Vol. 03)

- [x] Flat: colori pieni, nessun gradiente decorativo, ombre piene solo sotto gli oggetti staccati dal foglio
- [x] In ogni scena un elemento rompe la cornice
- [x] Almeno tre piani a velocità diverse (liquidi dietro, bento, forme, gocce davanti)
- [x] Sezioni pinned in scrub (hero, categorie, passi, fine)
- [x] FLIP con sole transform (più `border-radius` corretto a ogni passo sullo sfondo delle celle, vedi note)
- [x] Reveal tipografici, microinterazioni (cursore, inclinazione delle celle, pulsanti, «Scuoti»)
- [x] Variante touch: trascinamento, tocco, movimento autonomo a riposo
- [x] `prefers-reduced-motion`: nessun pin, ogni scena in uno stato compiuto
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)
- [x] `noindex`, `concept-note`, nessun link esterno, nessun form

## Stato e note

- Stato: wip (non pubblicato)
- URL: nessuno
- Autovalutazione: l'hero e la scena delle categorie sono le più riuscite; la meccanica (forme davanti, ombra sul layout,
  cornice che si inclina, FLIP) è leggibile su desktop e mobile. Limiti:
  - durante il FLIP lo sfondo delle celle scala e il raggio viene ricalcolato a ogni passo (`border-radius`, una proprietà di
    paint su 6-9 elementi): non è solo transform/opacity in senso stretto;
  - su touch il trascinamento parte solo con un gesto orizzontale (`touch-action: pan-y`), altrimenti la pagina scorre;
  - fluidità misurata solo in Chromium headless, non su dispositivi reali.

## Passata wow (19/12/2026)

Richiesta del committente dopo la prima consegna (testuale): «Molto carini, ma devono essere migliorati drasticamente per avere
l'effetto wow. […] Devi migliorare drasticamente tutti i loading, proprio per avere un effetto strategico, e incredibile
l'apertura del sito. […] sono progetti molto statici. Carini come UI, ma a livello di UX non spaccano».
UI, palette, font e testi sono rimasti; è cambiato ciò che succede.

### Le sei forme in 3D vero (`forme.js`)

- Strada scelta: **procedurale in codice**, nessun GLB e nessuna immagine nuova. `forme.js` pesa 10 KB; Three.js r170 è in
  `_shared/vendor/` (import map `three` e `three/addons/`, serve solo `BufferGeometryUtils`).
- Geometrie (raggio circa 1, colori nei vertici, un solo `MeshStandardMaterial` opaco per tutte):
  stella e fiore sono «cuscini» costruiti da un contorno polare sfumato con sezione ellittica (due metà che condividono il bordo);
  la sfera ha fasce colorate (senza un disegno non si vedrebbe rotolare); il disco è tornito con 40 costole sul fianco;
  il cubo è un box con spigoli arrotondati e un riquadro chiaro per faccia; l'anello è un toro.
- Scena ortografica misurata in pixel CSS su una tela trasparente fissa (`#gl`, sopra la pagina e sotto il dock). Ogni forma ha
  una maniglia DOM invisibile (`.blob`) che ne decide posto e misura e riceve puntatore e tocco: la tela la legge a ogni
  fotogramma (`getBoundingClientRect`), quindi le forme seguono pin, celle inclinate e carte ruotate senza altra logica.
- Ombra piena: la stessa geometria, nera, schiacciata su un piano dietro la forma e spostata in basso a destra.
- Movimento: velocità angolare per forma. Girano in continuo sull'asse verticale (più svelte di taglio, più lente di faccia),
  una coppia di richiamo le raddrizza, lo scroll le fa ribaltare, la sfiorata col mouse e il trascinamento le girano nel verso
  del gesto, con inerzia.
- Fisica leggera (tutte le scene tranne il finale): ogni forma è legata al suo posto da una molla; si lancia, rimbalza sui bordi
  dello schermo e sulle altre forme della scena (urti tra cerchi, solo impulso) e torna a posto.
- Primo piano (hero): un tocco su una forma la porta al centro, grande; lì il trascinamento la gira soltanto. Tocco, `Esc`,
  clic altrove o scroll la rimettono a posto.
- Prestazioni: `devicePixelRatio` massimo 2 (1,5 su mobile), nessun postprocessing, si disegnano solo le forme delle scene in vista.
- Senza WebGL o con `?nowebgl`: tornano i ritagli WebP della prima versione, con la stessa apertura e la stessa fisica.

### Apertura

Il loader è il banco spento: fondo scuro, cornice nera con la saracinesca abbassata, logo, stato e contatore. Il contatore è
vero (font, modulo 3D, sei geometrie, compilazione degli shader; senza WebGL le dodici immagini) con durata minima di 1,6 s e
tetto a 6 s. A ogni settimo di avanzamento cade una forma dall'alto, rimbalza e accende una lettera di «ACCESA» (sei forme, sei
lettere: la parola è già il titolo dell'hero, nello stesso punto). Alla sesta: la cornice si comprime e l'insegna sfarfalla
(anticipo), la saracinesca sale, un disco di luce lilla si allarga dal centro e le forme saltano (colpo), poi celle, liquidi,
testi e dock entrano a cascata (assestamento). Clic, tasto, rotella o tocco saltano l'apertura. Con movimento ridotto non c'è.

### Scene

| Scena | Cosa è cambiato |
|---|---|
| `hero` | forme 3D, primo piano al tocco, «Scuoti» ora dà impulsi veri; nel FLIP i contenuti A e B si scalano l'uno nell'altro in dissolvenza incrociata: niente più celle vuote a metà |
| `categorie` | stesso FLIP senza buco; la forma della riga attiva cresce e gira più svelta |
| `strumenti` | ora è pinned (200%): la sfera percorre tutti e sei i tondi e rotola davvero (angolo = spazio / raggio) |
| `passi` | forme 3D agganciate alle carte; quando una carta atterra la sua forma prende un colpo e gira |
| `creativi` | forme 3D; girando la cella la forma salta sull'angolo con un giro |
| `fine` | la cornice chiusa diventa un piedistallo; le forme piovono e si ammucchiano con fisica vera (gravità, urti tra cerchi con correzione di posizione, pavimento, pareti, piedistallo) e si prendono e si lanciano |

In più: titoli che si piegano con la velocità dello scroll, pulsanti magnetici, cursore con stato «afferra».

### Crediti Higgsfield

Zero: nessuna immagine e nessun modello generati in questa passata.

### Limiti noti

- Tra una scena e l'altra non c'è una vera trasformazione (restano blocchi che si succedono).
- Su touch lo scroll nativo non passa da Lenis: nelle scene non pinned (`creativi`) le forme possono seguire le celle con un
  fotogramma di ritardo.
- Le forme stanno sempre davanti al DOM (una sola tela sopra la pagina): non passano dietro al testo.
- Gli urti sono tra cerchi: stella, fiore e cubo si toccano con la sagoma approssimata.
- Durante il FLIP resta il ricalcolo di `border-radius` sullo sfondo delle celle (come prima).
- Maniglie non raggiungibili da tastiera (come prima); il contenuto resta tutto leggibile senza interagire con le forme.
- Fluidità verificata solo in Chromium headless con GPU software: su dispositivi reali non è stata misurata.
