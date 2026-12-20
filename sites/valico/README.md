# VALICO — sei bici con il nome dei passi alpini

> Sito della **Flat Depth Collection Vol. 03** (`docs/COLLECTION-VOL3.md`): brand di fantasia, niente video,
> 3D vero solo dove serve (bici e lettere). Valgono anche `docs/PROMPT-BASE.md` e `docs/BRIEF.md`.

## Prompt del progetto

Prompt del committente, testuale:

```
https://pub-1e5b4001b36b47e28e6a2fb775966a79.r2.dev/previews/windrose.mp4

rifacciamo anche questo, dimmi come sono fatte le biciclette

e poi facciamo un nuovo progetto simile, secondo te con cosa potremmo sostituire le biciclette?
```

Indicazioni operative ricevute con l'incarico, in sintesi:
- un'alternativa **originale** al riferimento, non una copia: niente nome né aspetto del prodotto di riferimento;
- brand di fantasia **VALICO**, sei modelli chiamati come passi alpini italiani;
- al posto della scala Beaufort, la **quota reale** del passo; al posto della bussola, un **inclinometro** che ruota;
- sei tipi diversi: corsa aero, gravel, pista, crono, trail, città;
- nessun prezzo inventato e nessun finto acquisto: si mostrano il peso e la taglia, al massimo "Configura";
- ogni modello ha la propria palette, e il font è condensato e self-hosted;
- le bici sono modelli Three.js procedurali con dettaglio da prodotto, e i colori si cambiano in tempo reale;
- il nome gigante è fatto di lettere 3D estruse;
- il cambio modello ha fronte topografico, bici che esce e entra, lettere che salgono;
- allo scroll la bici si gira di spalle e sale una sezione scura con la scheda e il calcolo della taglia;
- seguono un carosello e il footer;
- il loader diventa l'interfaccia;
- servono reduced motion, fallback senza WebGL e mobile curato.

## Dati del progetto

- **Brand**: VALICO (di fantasia: modelli, pesi e specifiche sono inventati e dichiarati come tali nel footer).
- **Settore**: `bike`.
- **Sito ufficiale**: nessuno (concept).
- **Pubblico / obiettivo**: mostrare come si costruisce un catalogo "un prodotto per schermata" con prodotto 3D vero.
- **Materiali forniti**: solo il video di riferimento. Nessun asset generato: niente Higgsfield, 0 crediti.
- **Informazioni verificate**: solo le quote dei passi (tabella sotto).

### Quote dei valichi

| Modello | Valico | Quota usata | Fonti | Note |
|---|---|---|---|---|
| STELVIO | Passo dello Stelvio | 2757 m | Wikipedia (Stelvio Pass), cyclingup.eu | alcune fonti danno 2758 |
| GAVIA | Passo di Gavia | 2621 m | Wikipedia (Gavia Pass) | una fonte dà 2618 |
| PORDOI | Passo Pordoi | 2239 m | Wikipedia, mountainpassessite | |
| GIAU | Passo Giau | 2236 m | Wikipedia (Giau Pass) | Komoot dà 2233 |
| FEDAIA | Passo Fedaia | 2057 m | Wikipedia (Passo Fedaia) | fassa.com e mountain-forecast danno 2054 |
| MORTIROLO | Passo del Mortirolo | 1852 m | Wikipedia, cyclingup.eu | |

Ho usato le quote di Wikipedia. it.wikipedia.org non era raggiungibile dal container, quindi le quote sono state
controllate tramite ricerca web e non sulla pagina italiana. Prima della pubblicazione conviene
ricontrollarle su it.wikipedia.org.

## Concept

- **Idea portante**: ogni bici porta il nome di un passo e ne eredita il numero. La quota fa da protagonista
  tipografico: sta nel contatore del loader, nel righello altimetrico e nella card.
- **Prodotto eroe**: sei bici costruite in codice (`bikes.js`), ognuna con geometria, ruote, gruppo e
  componenti del proprio tipo.
- **Processo raccontato dallo scroll**:
  1. la scena è fissata (pin);
  2. la bici ruota fino alla vista posteriore;
  3. le lettere affondano nel pavimento;
  4. sale il pannello scuro con la scheda.
- **Transizione tra modelli**:
  1. un fronte di isoipse (rumore fbm, linee di livello) attraversa lo schermo e porta il nuovo colore;
  2. la bici esce rotolando, con le ruote che girano davvero in proporzione allo spostamento;
  3. la nuova entra dal lato opposto;
  4. le lettere escono dal pavimento una per una (clipping plane sul pavimento).
- **Palette e font**: una palette per modello (sfondo, testo, faccia e fianco delle lettere, linee, scuro).
  Il font è Sofia Sans Extra Condensed 900 (OFL) per il display e Sofia Sans per il testo, entrambi self-hosted in `fonts/`.
- **Call to action**: solo "Configura", che porta alla scheda taglia. Non c'è nessun acquisto.

### Modelli

| Modello | Tipo | Tratti 3D distintivi | Colori |
|---|---|---|---|
| STELVIO | corsa aero | tubi a coda tronca (Kamm), ruote 50 mm in carbonio, manubrio drop con nastro a elica, 2×12 | Vermiglio, Ghiaccio, Carbonio |
| GAVIA | gravel | tubi tondi, manubrio svasato, gomme 45 mm tassellate con fianco para, 1×12, borraccia | Lichene, Ruggine, Ardesia |
| PORDOI | crono | sezioni a lama, lenticolare posteriore e 80 mm davanti, appendici con poggiagomiti | Perla, Lime, Notte |
| GIAU | pista | acciaio a congiunzioni, forcella cromata, tre razze davanti e lenticolare, scatto fisso, niente freni | Cromo (cromato vero), Nero, Celeste |
| FEDAIA | città | telaio a passaggio basso, parafanghi, portapacchi, carter, cavalletto, fanale, sella a molle, campanello | Panna, Salvia, Bordeaux |
| MORTIROLO | trail | front, forcella 130 mm con steli dorati, reggisella telescopico, gomme 29×2,4 tassellate, manubrio rialzato | Petrolio, Arancio, Grafite |

Elementi presenti su tutte le bici:
- raggi;
- gomme con normal map del battistrada;
- corona, catena (InstancedMesh di maglie) e pedivelle;
- deragliatore dove serve;
- dischi o freni a seconda del tipo;
- sella e cavi.

Materiali (MeshPhysicalMaterial):
- vernice con clearcoat e flake (patch `onBeforeCompile`);
- carbonio a twill procedurale;
- alluminio satinato, cromo e gomma.

### Taglia

Formula dichiarata nella pagina:

- **telaio (cm) = altezza × 0,305**;
- **sella dal movimento centrale = altezza × 0,415**.

Lettere: < 50 XS, < 53 S, < 56 M, < 59 L, oltre XL. Per trail e città si mostra solo la lettera.

### Dal loader all'interfaccia

| Nel loader | Diventa |
|---|---|
| contatore che sale con il caricamento reale (6 passi) | la quota del modello |
| tacche che si accendono | il righello altimetrico 1800–2800 m |
| sfondo piatto | lo sfondo della scena |
| — | le lettere salgono dal pavimento e la bici entra rotolando |

## Video

Nessun video, per la deroga Vol. 03 (`docs/COLLECTION-VOL3.md`).

## Tecnica

- Un solo canvas WebGL. Si renderizza solo quando serve (dirty flag o animazioni attive, IntersectionObserver).
- DPR massimo 2, 1,5 su mobile; su mobile la qualità è ridotta (meno segmenti, niente riflesso).
- Luci e ombre:
  - RoomEnvironment + PMREM;
  - tone mapping ACES;
  - ombra morbida del sole più ombra di contatto (blob radiali);
  - riflesso leggero del pavimento, renderizzato a metà risoluzione.
- Lettere estruse:
  - i contorni sono estratti dal font con fontTools (istanza wght 900, sovrapposizioni rimosse) in `fonts/glifi.json`;
  - nel browser diventano `ShapePath` e poi `ExtrudeGeometry` con smusso.
- Miniature delle card: `media/<id>.webp`, renderizzate dalla scena stessa (render target offscreen e ACES fatto a mano).
- Input:
  - frecce, tastiera ← →, nomi laterali;
  - trascinamento col mouse per girare la bici;
  - swipe orizzontale su touch per cambiare modello;
  - slider per l'altezza.
- `?m=<id>` sceglie il modello iniziale; `?nowebgl` forza il fallback statico (nome in CSS più miniatura).
- `prefers-reduced-motion`: niente smooth scroll, parallax o intro. I cambi modello sono istantanei.

## Checklist

- [x] Scena Three.js con camera che si muove (inquadratura hero → scheda, parallax col puntatore)
- [x] Parallax multilivello: sfondo a isoipse, lettere, bici, HUD
- [x] Morphing: fronte topografico che cambia palette; lettere che affondano e risalgono
- [x] Transizioni non banali tra modelli
- [x] Reveal tipografici (testi a maschera, quota che conta)
- [x] Sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Microinterazioni: trascinamento, puntatore, colori, hover sulle card, variante touch
- [x] Fallback senza WebGL e reduced motion verificati
- [x] `scripts/test-sites.mjs --only=valico`: PASS, desktop e mobile
- [x] Screenshot desktop e mobile controllati
- [ ] Video: non previsti (deroga Vol. 03)
- [ ] Particelle: non usate, sostituite dalle isoipse animate

## Stato e note

- Stato: wip, non pubblicato.
- URL: `valico-flat-depth-concept` (Netlify, da creare).
- Autovalutazione:
  - **Funziona bene**:
    - le bici sono credibili e diverse per tipo;
    - le lettere 3D sono pulite, con buchi e smussi corretti;
    - la transizione è coerente (fronte, bici e lettere vanno nella stessa direzione);
    - la scheda posteriore funziona con la taglia calcolata.
  - **Limiti**:
    - le verifiche sono fatte con SwiftShader (software). Il frame rate reale va misurato su GPU vera, soprattutto su mobile di fascia bassa;
    - i parafanghi della bici da città sono sottili visti di profilo;
    - le quote vanno ricontrollate su it.wikipedia.org.
