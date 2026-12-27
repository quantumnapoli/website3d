# PIEGA — il modello scelto si stacca dal foglio e diventa configuratore

Sito n. 10 della **Flat Depth Collection Vol. 03**. Regole della collezione e deroghe: `docs/COLLECTION-VOL3.md`.

## Prompt del progetto

Testuale, dal committente (19/12/2026), come riportato in `docs/COLLECTION-VOL3.md`:

> Sì, sono diversi effetti, in realtà. Dovrebbero essere due o tre siti diversi. Sicuramente fai l'effetto del corridoio nel nuovo sito. Te ne giro altri.

> Per ognuno di questi devi ripropormi un'alternativa con lo stesso stile, ma con effetti che simulino il 3D. Se serve, crea delle immagini che poi puoi girare. Non so se generare video, ma non credo.
>
> Deve essere tutto molto flat, con effetti che sembrano uscire dallo schermo. Questi sono i riferimenti. Creami una decina di nuovi siti.

Riferimento assegnato a questo sito: carosello di bici pieghevoli su bianco, la scheda blu sale dietro il modello scelto e si
allarga fino a diventare configuratore (pin Pinterest, usato solo per studio: nomi, testi, logo e immagini sono originali).

## Dati del progetto

- **Brand**: PIEGA (di fantasia)
- **Settore** (`sector` in `sites.json`): `bike`
- **Sito ufficiale**: nessuno (brand di fantasia, nessun link esterno)
- **Pubblico / obiettivo**: dimostrare un carosello prodotto con profondità simulata e passaggio a configuratore
- **Materiali forniti**: nessuno; immagini generate con Higgsfield (tabella sotto), icone e scene in SVG
- **Informazioni verificate**: nessuna. Modelli (Lampo, Corte, Scatto), prezzi, misure e opzioni sono inventati e dichiarati tali in `concept-note`

## Concept

- **Idea portante**: una fila di bici ritagliate su bianco. Quella al centro si stacca dal foglio: dietro sale un pannello pieno,
  la bici cresce, sborda dal pannello e ci lascia sopra un'ombra piena. Proseguendo, il pannello si allarga a mezza pagina e
  diventa il configuratore.
- **Prodotto eroe**: Lampo, pieghevole a trave unica, generata in sei viste (lato, due tre quarti, fronte, piegata a metà, piegata).
- **Meccanica pseudo-3D**:
  1. *Carosello* (`#hero`): palco fisso; lo scroll e il trascinamento (che sposta lo scroll, con inerzia e aggancio alla bici
     più vicina) fanno scorrere la fila. Tre piani che rispondono al puntatore in modo diverso: numero sul pannello (dietro),
     pannello, bici (davanti, con inclinazione `rotateX/rotateY`) e ombra che si muove al contrario.
  2. *Configuratore* (`#configura`): FLIP del pannello con sole `transform` (traslazione + `scale` non uniforme, interno
     contro-scalato, raggio compensato), la bici passa dalla vista laterale ai tre quarti in scrub; a pannello aperto si gira
     col trascinamento (quattro viste) o con le frecce. Il colore del telaio cambia tinta alla bici e allaga il pannello con il
     nuovo colore; ruote e manubrio accendono l'icona e ribaltano una scheda di dettaglio con il disegno piatto; il totale si aggiorna.
  3. *Si piega* (`#piega`): tre fotogrammi generati (aperta, a metà, piegata) scambiati con lo scroll; il foglio con la griglia è
     steso a terra in prospettiva e si alza in piedi dietro la bici, poi compaiono le quote.
- **Palette e font**: bianco, blu notte `#1d2452`, rosso `#f0443c`; colori dei telai (sole, corallo, menta, cielo). Figtree 400-900.
- **Effetti dal catalogo `docs/gsap/`**: 008 draggable_carousel (riscritto senza Observer: il trascinamento guida lo scroll),
  048 360_media_rotation (viste scambiate), 039 3d_card_mouse_follow (inclinazione), 013 infinite_marquee (finale).
- **Call to action**: sì, interna. «Scegli la tua» nel finale riporta al carosello. Il carrello è un contatore dimostrativo: non raccoglie dati.

## Video

Nessuno (deroga Vol. 03).

## Immagini generate (Higgsfield, `gpt_image_2_6_flare`, quality high, fondo trasparente)

Otto immagini, il tetto della collezione. Crediti: circa 20 secondo la stima del brief (saldo non verificato).

| file | vista | prompt (sintesi) | risoluzione |
|---|---|---|---|
| `lampo-lato.webp` | lato | modern compact folding bicycle, perfect flat side view, thick curved main beam, glossy sunflower yellow, black five-spoke wheels, no logo | 2k |
| `corte-lato.webp` | lato | low step-through frame of two slim tubes, matte off-white, tan leather saddle, wire spokes, mudguards, rear rack | 1k |
| `scatto-lato.webp` | lato | angular triangulated frame, satin mint green, three-spoke black wheels, front carrier | 1k |
| `lampo-34a.webp` | tre quarti anteriore | the exact same bicycle (riferimento: lato), rotated 40 degrees toward the camera | 1k |
| `lampo-fronte.webp` | fronte | the exact same bicycle, straight front view | 1k |
| `lampo-34p.webp` | tre quarti dall'altro lato | the exact same bicycle, rotated 140 degrees (uscita come tre quarti con la ruota dietro in primo piano) | 1k |
| `lampo-mezza.webp` | piegata a metà | the exact same bicycle, half folded, side view | 1k |
| `lampo-piegata.webp` | piegata | the exact same bicycle, fully folded into a compact package, side view | 1k |

Tutti i prompt chiudono con «no text, no letters, no logo, no brand marks, no watermark». Ritaglio del bordo trasparente e
conversione in WebP con alfa (PIL, qualità 84); il file più pesante è 219 KB. Le tinte corallo, menta e cielo sono un filtro
CSS statico (`hue-rotate`) sul giallo: gomme e parti nere restano uguali.

## Storyboard

| # | Scena (`id`) | Scroll | Profondità | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Carosello (`hero`) | palco fisso, 300vh: la fila scorre tra 4 schede | pannello che sale, bici che sborda, ombra piena, inclinazione al puntatore | H1 a due righe, reveal per riga | l'ultima scheda resta al centro |
| 2 | Configuratore (`configura`) | stesso palco, 320vh: FLIP del pannello in scrub | bici a cavallo del bordo del pannello, viste che girano, colore che allaga | titolo e opzioni entrano in sequenza | il palco scorre via |
| 3 | Si piega (`piega`) | sticky, 340vh | foglio che si alza da terra, quote davanti | passi 01-03 che si accendono | fondo blu pieno |
| 4 | Dove la porti (`porta`) | tre fasce a colore pieno, scrub per fascia | la bici piegata entra nella scena da fuori cornice | titolo grande + tre H3 | cambio di colore pieno |
| 5 | Dettagli (`dettagli`) | statico con parallasse | la bici passa davanti a L, A, P, O e dietro la M; note con ombra piena | parola a 27vw | — |
| 6 | Finale (`finale`) | parallasse delle due righe | tre bici che attraversano lo schermo davanti alle lettere, a velocità diverse | «Piega e vai.» a 23vw | CTA interna |

## Checklist (adattata alle deroghe Vol. 03)

- [x] Flat: colori pieni, nessun gradiente, ombre solo piene e solo dove spiegano una distanza
- [x] Almeno un elemento per scena esce dalla cornice
- [x] Tre piani a velocità diverse (numero, pannello, bici/ombra)
- [x] Sezione pinned in scrub (palco del carosello e del configuratore, scena «si piega»)
- [x] Variante touch: trascinamento del carosello e della bici, movimento autonomo a riposo
- [x] Reveal tipografici, microinterazioni (cursore, pulsanti che si alzano con ombra piena, scheda che si ribalta)
- [x] Solo `transform` e `opacity` nelle animazioni continue (eccezione: `border-radius` del pannello durante il FLIP, un solo elemento)
- [x] `prefers-reduced-motion`: niente smooth scroll, niente intro, niente puntatore; la pagina resta completa
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`), interazioni provate con Playwright
- [x] `noindex`, nessun link esterno, `concept-note`
- [ ] Video e scena Three.js: non previsti (deroga)

## Stato e note

- Stato: wip (non pubblicato)
- URL: nessuno
- Autovalutazione: il passaggio scheda → configuratore è fedele alla famiglia del riferimento e regge su desktop e mobile.
  Limiti: le viste sono quattro, quindi la rotazione è a scatti morbidi e non un giro completo; le tinte via `hue-rotate`
  sono credibili ma non identiche a una verniciatura reale; ruote e manubrio non cambiano sulla foto (cambiano icona, scheda
  e prezzo); la bici ai tre quarti è meno nitida della laterale perché generata a 1k.

## Passata wow (dicembre 2026)

Il committente ha giudicato il sito «carino ma statico»: la bici doveva girare davvero in 3D, ingrandirsi, fare qualcosa in più.
Questa passata sostituisce la meccanica pseudo-3D descritta sopra (che resta valida solo come ripiego senza WebGL).
Palette, testi, brand e le scene «porta» e «dettagli» sono rimasti; le sezioni «Concept» e «Storyboard» qui sopra descrivono la versione precedente.

### Modello 3D
- **Strada scelta: procedurale, solo codice** (`bike.js`, ~24 KB non compresso, nessun file GLB, nessuna texture).
  Un'unica bici parametrica in tre varianti: **Lampo** (trave unica, ruote a cinque razze, carter), **Corte** (scavalco basso a doppio tubo,
  ruote a raggi, manubrio curvo, parafanghi e portapacchi), **Scatto** (telaio triangolato, tre razze, portapacchi anteriore).
  Circa 10.500 triangoli e 22–26 draw call per bici; materiali `MeshToonMaterial` a 4 toni, niente riflessi, vetro o bloom.
- Metodo della skill **img2threejs** partendo da `media/lampo-lato.webp` (osservazione, gerarchia di parti e perni, render di confronto
  di lato, di tre quarti e da piegata). **Non** è stata eseguita la sua catena completa (stato `forge`, generatore TypeScript, gate automatici):
  è stato seguito il metodo a mano, in JavaScript, per restare senza build step.
- Perni reali: cerniera del telaio (asse verticale, 172°), piantone del manubrio (180°), reggisella che scorre (29 cm), ruote, sterzo.
  Le misure da piegata (**87 × 67 × 41 cm**) sono calcolate dai limiti del modello e scritte nella scheda: sostituiscono le
  59 × 62 × 34 della versione precedente. Restano misure di un prodotto di fantasia.
- `gl.js`: un solo canvas trasparente fisso tra i fondi delle sezioni e i livelli di testo in primo piano; mondo a pixel (a z=0 un'unità = 1 px CSS),
  ombra piana a terra in due passate con stencil, DPR massimo 2 (1,5 su mobile), disegno solo quando la posa cambia, nessun postprocessing.

### Cosa fa la bici
- **Apertura**: arriva piegata come un pacco; il contatore (vero: font, modulo 3D, tre bici, compilazione) la apre gesto per gesto
  (sella, manubrio, telaio). A 100 il blu del loader si richiude nel pannello del modello, la bici scatta, frena con un rimbalzo al centro,
  entra il titolo e le altre due arrivano girando. Minimo ~1,6 s, tetto 6 s, «Salta l'apertura», versione corta con riduzione del movimento.
- **Modelli**: le tre varianti sul loro pannello; trascinamento della fila e della bici (rotazione con inerzia); la scelta viene avanti e cresce.
- **Configura**: colore sul materiale (con giro completo e pannello che si allaga), ruote e manubrio cambiano geometria, totale aggiornato.
- **Si piega**: tre gesti legati allo scroll sul modello vero, poi scheda con le misure. Si può girare trascinando.
- **Dove la porti**: sezione fissata, la bici piegata entra nelle tre scene con il fondo che cambia colore.
- **Dettagli**: quattro punti cliccabili; la camera si avvicina davvero (dolly) a sella, cerniera, carter, ruota; la parola LAMPO resta dietro.
- **Finale**: le tre bici passano davanti a «Piega» e dietro a «e vai.».
- Micro-interazioni: stati del cursore, pulsanti magnetici, titoli che si inclinano con la velocità di scroll; varianti touch.

### Ripiego senza WebGL
Con `?nowebgl`, WebGL assente o tempo scaduto le stesse pose muovono i ritagli fotografici già presenti in `media/`: la pagina resta completa
(apertura, modelli, configuratore a tinte, piega a fotogrammi, porta, dettagli, finale) ma senza rotazione, dolly né cambio di ruote e manubrio.

### Crediti e verifiche
- **Crediti Higgsfield spesi in questa passata: 0** (nessuna immagine nuova, nessuna generazione 3D). Rifatta solo `media/thumb.jpg` da screenshot.
- `scripts/test-sites.mjs --only=piega`: PASS. Screenshot desktop e mobile in due giri, console pulita, nessuno scroll orizzontale.
- Limiti noti: fluidità non misurabile nel container (GPU software); Corte e Scatto si vedono solo aperte; sul finale mobile le bici sono vicine tra loro;
  a metà del gesto 2 la bici passa quasi di taglio.

## Passata «3D reale» (dicembre 2026)

Richiesta del committente: «fai 3d reali anche piega e lume». La bici resta procedurale (si piega sui perni veri, cambia ruote e manubrio)
ma non è più a toni piatti: deve sembrare una bici fotografata. Questa passata sostituisce, dove li contraddice, i punti della passata wow.

### Come è diventata vera
- **Materiali** (`bike.js`): telaio in vernice su alluminio (`MeshPhysicalMaterial` con trasparente lucido, il colore del configuratore va
  sulla vernice e viene compensato per il tone mapping), cerniera, leve e reggisella in metallo satinato, gomme con battistrada
  (normal map generata in codice da una mappa di altezze) e fianco, cerchi in alluminio, sella in similpelle con riflesso `sheen` e 84 punti
  di cucitura, manopole in gomma (marroni sulla Corte), pedali, nastri catarifrangenti rossi.
- **Geometria**: tubi estrusi lungo curve con sezione ovale e rastremata, saldature, forcella con testa e foderi rastremati; ruote piene
  a 5 o 3 razze con mozzo oppure a 32 raggi sottili; corona dentata e pignone (pacco di 7 pignoni e deragliatore sulla Scatto);
  **catena a maglie istanziate** che corre attorno a corona e pignone e gira con la pedalata; carter sulla Lampo; freni a V e **cavi**
  (tubi lungo curve ricalcolati quando la bici si piega, si sterza o si cambia manubrio); parafanghi e portapacchi sulla Corte, portapacchi
  anteriore sulla Scatto. Normali lisce, nessun poligono a vista.
- **Luce** (`gl.js`): ambiente `RoomEnvironment` filtrato con PMREM, tone mapping ACES, uscita sRGB, sole direzionale con ombre morbide
  (PCF soft) su un piano che riceve solo l'ombra, più tre macchie di contatto sotto le ruote. Le pagine restano piatte e grafiche: il 3D
  è solo l'oggetto.
- **Prestazioni**: geometrie e materiali condivisi tra le varianti, catena istanziata, un solo canvas, disegno solo quando la posa cambia,
  mappa d'ombra aggiornata solo con il disegno e inquadrata sulle bici visibili (2048, 1024 su mobile), DPR massimo 2 (1,5 su mobile),
  shader compilati prima della fine del caricamento. Nel container (GPU software, senza scheda video) uno scorrimento continuo nel
  configuratore misura ~250 ms a fotogramma su desktop 1440×900 e ~190 ms su mobile: il dato dice solo che non ci sono blocchi, la fluidità
  vera va controllata su un dispositivo con GPU.

### Caricamento e interfaccia sono una cosa sola
Ogni elemento del caricamento diventa un elemento dell'interfaccia, senza dissolvenze generiche:
- la bici del contatore → la Lampo della prima scheda (stessa istanza, si apre gesto per gesto mentre carica);
- il fondo blu del caricamento → il pannello della Lampo (si richiude nella scheda);
- il contatore 00–100 → il numero «01» della scheda (le cifre scorrono via e sale l'indice);
- la linea rossa di avanzamento nella barra in alto → il pallino rosso del carrello (la linea si ritira nel pallino, da cui esce il carrello);
- il titolo bianco sul blu → il titolo blu sulla pagina (è lo stesso testo: la copia bianca è ritagliata sul pannello mentre si ritira);
- «Salta l'apertura» → sale e lascia il posto ai comandi del carosello; le voci di menu salgono dalla linea in ordine di posizione;
- Corte e Scatto escono piegate da dietro il bordo della scheda Lampo e si aprono mentre si staccano.
Con riduzione del movimento la sequenza è corta ma i legami sono gli stessi.

### Correzioni
- **Dettagli**: la parola LAMPO sta tutta dietro la bici (niente più metà davanti e metà dietro), più chiara (`#8a90b8`, contrasto 3,11:1
  sul bianco, testo decorativo di 27vw nascosto ai lettori di schermo); i quattro numeri stanno su parti visibili e si nascondono quando
  la bici gira mostrando l'altro lato (la sella resta); il cursore di trascinamento non compare sopra titoli e testi.
- **Finale**: le bici passano tutte davanti a «Piega e vai.».
- **Gesto 2**: la bici gira di tre quarti e non passa mai di taglio.
- Corte e Scatto ora si piegano anche loro (all'uscita e con un clic sulla bici nel carosello).
- Logo della barra: bianco solo finché il pannello blu ci sta sotto.
- Tablet in verticale (larghezze sotto 760 px ma alte): la bici del carosello è limitata in altezza e non sale sul nome della scheda.

### Crediti e verifiche
- **Crediti Higgsfield: 0.** `media/thumb.jpg` rifatta da screenshot (900×1125).
- `scripts/test-sites.mjs --only=piega`: PASS.
- Limiti: la fluidità reale non è misurabile qui; i ritagli fotografici del ripiego senza WebGL sono quelli vecchi e non hanno i nuovi
  materiali; con riduzione del movimento il passaggio configuratore → «Si piega» mostra per un attimo la bici di fronte.
