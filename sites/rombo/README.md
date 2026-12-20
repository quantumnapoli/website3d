# ROMBO — Pezzo per pezzo

Flat Depth Collection Vol. 03 · settore `moto` · brand di fantasia.

## Prompt del progetto

> anche moto e scooter mi piacciono, ma ovviamente devi poi modificare la tipologia, altrimenti sembrano uguali  prova a vedere come farli ma sempre quell'effetto wow

Contesto: il committente ha chiesto di rifare un sito di biciclette in stile windrose (slider orizzontale, nome gigante dietro al
prodotto, righello in basso: è VALICO) e poi un progetto simile con un altro prodotto (orologi: CALIBRO). ROMBO è la terza
variante, con moto e scooter: **tipologia diversa**, stesso livello di effetto.

## Dati del progetto

- **Brand**: ROMBO, officina di moto e scooter **di fantasia**.
- **Settore**: `moto` (`collection: vol-03`, `status: wip`, Netlify `rombo-flat-depth-concept`).
- **Sito ufficiale**: nessuno (brand inventato). `noindex`, nessun link esterno, nota di concept nel footer.
- **Informazioni verificate**: nessuna. Nomi dei modelli (Brezza, Strale, Sterro), tinte e dati tecnici sono dichiaratamente
  inventati; nessun prezzo, nessun pulsante d'acquisto.
- **Materiali**: nessuno. Tutto in codice: i tre mezzi sono costruiti proceduralmente in Three.js. Nessun video, nessuna foto,
  nessun credito Higgsfield.

## Concept: perché non sembra VALICO né CALIBRO

VALICO e CALIBRO sono slider orizzontali con il nome gigante dietro al prodotto. ROMBO è **una storia verticale in un'unica
ripresa**: la camera non taglia mai, ogni sezione è una posa e fra due pose la camera si fonde. Il prodotto non si sfoglia, si
**costruisce, si vernicia, si guida e si trasforma**. Niente nome gigante: la tipografia grande sta nelle didascalie dei passi
e nel contatore fisso, i numeri 3D estrusi sono a terra come stalli d'officina.

| # | Sezione | Scroll | 3D | Testo | Sfondo |
|---|---|---|---|---|---|
| 0 | Caricamento → esploso | bloccato | i pezzi arrivano dal vuoto mentre si costruiscono davvero (un pezzo per fotogramma) | contatore «pezzi in arrivo» | carta `#ECE6DA` |
| 1 | Hero | — | esploso sospeso che galleggia, etichette a filo SVG agganciate ai pezzi | «Pezzo per pezzo.» | carta |
| 2 | Montaggio | pinned 820vh | 7 passi: telaio, motore, forcella, ruote, serbatoio, sella, fanale; ogni pezzo si avvita con assestamento elastico e i bulloni girano mentre entrano | didascalia per passo, numero 3D a terra che si alza, contatore 0n/07 | crema |
| 3 | Cabina | pinned 280vh | moto in fondo grigio; il puntatore (o il dito, col tasto «Dipingi») è l'aerografo: maschera in texture 3D, bordo puntinato, nebulizzato, colature; 5 tinte; «Verniciatura completa» fa correre un'onda di colore | % di carrozzeria verniciata | verde cabina `#C9D2CB` |
| 4 | Strada | pinned 860vh | nastro d'asfalto procedurale, rettilineo, curva a sinistra e a destra (piega attorno al contatto gomma, sospensioni, ruote e catena girano), poi la camera gira dietro e segue la moto nell'imbocco: galleria, fanale acceso (SpotLight vero), pozze di luce, lampade che diventano scie, scia rossa del fanalino | gradi di piega | ocra `#E9B44C` → notte `#0E1015` |
| 5 | Gamma | pinned 300vh | pedana in lamiera mandorlata, cono di luce; Brezza (scooter), Strale (café racer), Sterro (scrambler): la scelta smonta il mezzo e rimonta l'altro pezzo per pezzo; trascina o scorri in orizzontale per girare | 0n/03 e nome | blu garage `#1D2B5C` |
| 6 | Fine | — | camera che sale a vista dall'alto | «Si smonta scorrendo su.» | carta |

Call to action: **no** (brand di fantasia). Il finale rimanda solo all'inizio della pagina.

### Apertura: ogni elemento del loader diventa un pezzo dell'interfaccia

| Loader | Interfaccia |
|---|---|
| contatore «00 pezzi in arrivo» (conta i pezzi costruiti davvero) | resta fisso come strumento: pezzi sospesi → gruppi montati → % verniciata → gradi di piega → modello |
| pezzi che arrivano dal vuoto | l'esploso della hero (stessa scena, nessuna dissolvenza) |
| etichette che nascono quando un pezzo si ferma | etichette a filo dell'esploso, che spariscono quando il loro pezzo è montato |
| sfondo carta | sfondo della hero, poi cambia tinta per sezione |

## Tecniche

- **Tre mezzi procedurali** (`moto.js`, generatori che producono un montaggio alla volta): telaio a doppia culla in tubi
  sweep, bicilindrico alettato con carter, scarichi cromati, forcella con steli e piastre, cerchi a raggi incrociati e in lega,
  gomme con normal map del battistrada (tassellate per lo scrambler), disco forato, tamburo, corona e catena a rulli in
  InstancedMesh che scorre sulla trasmissione, serbatoio con incavi e stemma ROMBO in rilievo, sella in pelle con cuciture e
  sheen, fanale con parabola, lampadina e vetro in trasmissione, strumenti, specchi, scocca dello scooter da cubo-sfera
  deformato con normali saldate.
- **Materiali** (`geo.js`): MeshPhysicalMaterial per vernice (clearcoat + flake che svanisce sotto il pixel), cromo, alluminio
  spazzolato, gomma, pelle; RoomEnvironment + PMREM, ACES, ombre morbide PCF + ombra di contatto.
- **Vernice** (`scene.js`, `createPaintVolume`): Data3DTexture RGBA nello spazio del mezzo (~1,1 cm per voxel su desktop),
  pennello gaussiano, raycast sulla carrozzeria, colature che scendono seguendo la superficie, onda di colore nello shader.
- **Strada e galleria**: shader procedurale dell'asfalto con curva (z += k·x²), paletti instanziati, volta con lampade che si
  allungano con la velocità, scie additive.
- **Regia** (`main.js`): progresso di sezione calcolato dalle posizioni, pose camera fuse (target, azimut, elevazione,
  distanza, fov, spostamento del soggetto con `setViewOffset`, rollio in piega); render solo quando qualcosa cambia.
- **Lettere 3D**: Anybody 150/900 convertito in `fonts/glifi.json` ed estruso con bisello (numeri degli stalli).
- **Font**: Anybody (OFL, variabile in larghezza) per titoli e testo, IBM Plex Mono per i dati.

## Accessibilità, mobile, fallback

- Varianti touch: «Dipingi» attiva un pannello `touch-action: none` per dipingere col dito (si spegne uscendo dalla cabina);
  in gamma il trascinamento è orizzontale con `touch-action: pan-y`, quindi lo scroll verticale resta libero.
- Tinte e modelli sono radiogroup con frecce da tastiera; skip link; testi fuori dal canvas.
- `prefers-reduced-motion`: niente Lenis, niente galleggiamento, arrivi e trasformazioni istantanei.
- Telefono (e finestre verticali): mezzo in alto, testo in basso, meno segmenti, DPR max 1,5, ombre 1024.
- Senza WebGL (o `?nowebgl`): `body.no-webgl[data-no-webgl]`, canvas rimosso, pagina piatta completa con disegno a linee.

## Checklist

- [x] Scena Three.js narrativa con camera movement continuo (piano sequenza)
- [x] Sezioni pinned (montaggio, cabina, strada, gamma)
- [x] Morphing: un mezzo si smonta e l'altro si rimonta
- [x] Illuminazione dinamica (giorno → galleria, fanale vero, cono della pedana)
- [x] Particelle (nebulizzato dell'aerografo) e scie di luce
- [x] Microinterazioni con variante touch
- [x] Fallback senza WebGL
- [x] `scripts/test-sites.mjs --only=rombo`: PASS
- [x] Screenshot desktop 1440×900 e iPhone 13 controllati

## Stato e note

- Stato: wip, pronto per revisione.
- Limiti: sui telefoni lenti il caricamento costruisce i pezzi un fotogramma alla volta (la prima apertura dura qualche
  secondo, ma è il loader stesso). La vernice è salvata solo nella sessione. Brezza e Sterro si costruiscono dopo il
  caricamento: se si arriva in gamma in meno di 2–3 secondi i loro pulsanti rispondono appena sono pronti.
- Autovalutazione: montaggio, cabina e galleria sono i momenti forti; il fallback senza WebGL è sobrio, non spettacolare.
