# DROID — concept interattivo

## Prompt del progetto

Il committente ha inviato tre immagini di riferimento (siti interattivi con fondi pieni rossi, blu e bianchi, scritte
giganti, personaggi illustrati sopra il testo) e i file del modello `DROID.blend`, `DROID.obj`, `DROID.mtl`, `DROID.fbx`.

> Allora, per le carpe Poi utilizza uno di questi screenshot, la foto 1. Poi creane un altro. Sono dei concept che
> dobbiamo fare, molto fighi.
>
> Quindi che si muove da solo, oppure che puoi far muovere tu. Però con 3 blocchi: scritta grande "carpe", con il logo
> in alto a sinistra. Le carpe escono già velocemente subito. Poi dopo scrolli, c'è un secondo blocco: nel nostro
> negozio trovi delle schede, fai qualcosa di carino con GSAP. E poi il terzo blocco: fai 3 blocchi fighi, non sta
> cagata.
>
> Poi fai un altro sito, sempre tre blocchi, con questo droide. Sempre sullo stile di queste immagini che ti ho mandato.
> Quindi fondi pieni, scritte grandi, che magari si muovono. Il droide entra in 3D, quindi con l'ombra, che si muove
> all'interno dello schermo, e poi cerchiamo di capire se farlo saltare al blocco successivo.

La prima parte riguarda `sites/koi-italia-concept/`; questo sito è il secondo.

Seconda richiesta (v2), poi superata dalla v3:

> Per quanto riguarda Droid, lo devi colorare. O è possibile? Lo devi fare più grande e devi migliorare i movimenti.
> Fai finta che sia un negozio di robottini: crea delle immagini di robottini, non dico nello stile delle carpe koi, ma
> avendo una sorta di slider in 3D con tutti questi robottini.

Richiesta v3.1:

> Rendi più fluidi i movimenti di Trooper e Korah
>
> Tra l'altro, ci sono due che si attraversano l'un l'altro. Invece devi creare la possibilità di scontro.

Richiesta v4:

> Il problema è che si scontrano sempre. Il salto, secondo me, devi fare in modo che non avvenga da solo: tra uno
> sblocco e l'altro ci deve essere qualcosa. Per cui, se torno indietro, salgo sopra, fai in modo che cada, oppure deve
> saltare solo quando scende.
>
> Analizza bene tutti i movimenti, perché in questo momento non sono belli. Deve essere un prodotto wow: deve durare 15
> secondi, ma deve essere wow.

## Dati del progetto

- **Brand**: nessuno. È un concept dimostrativo di Two Buttons; "DROID" è il nome del file del modello.
- **Settore** (`sector`): `tech`.
- **Materiali forniti**: modello 3D in `raw/droid-concept/` (cartella non versionata). Il modello non ha animazioni né
  pelle: ha pezzi separati (corpo, anca, 4 cosce, 4 stinchi, pistoni, due armi) e i materiali `body`, `plastic`, `metal`,
  `glass`, `glow` (viola nell'originale).
- **Conversione**: `python3 scripts/obj-to-bin/convert.py <file.obj> sites/droid-concept/media` scarta pavimento e
  sfera d'ambiente e scrive `droid.bin` (posizioni int16 quantizzate, normali int8, indici uint16: 1,9 MB, 0,9 MB
  compresso) e `droid.json` (parti per oggetto e materiale, perni di anca, ginocchio e piede di ogni zampa).

## Concept

- **Tre blocchi** a tutto schermo, scroll a scatti (`scroll-snap`): blu con "DROID" giallo, giallo con il negozio di
  robottini ("BOTS" in contorno nero dietro lo slider), rosso con "ATTERRA" crema. Nav fissa con contatore 01/03 che cambia colore col blocco.
- **Droide**: canvas fisso sopra le scritte, pavimento invisibile che riceve solo l'ombra (più un'ombra di contatto
  morbida), quindi l'ombra cade sul colore del blocco. Entra da sinistra, poi gira da solo; clic o tocco sul pavimento
  e ci va (anello sul punto).
- **Colori (v2)**: il modello nel .blend è quasi nero; qui è verniciato (scocca crema laccata, telaio e dettagli
  arancio, metallo cromato). Quattro vernici nella nav (crema e arancio, crema e blu, rosso e nero, grafite): i colori
  sfumano e il droide fa un saltello. Più grande della v1 (scala 0,95 desktop, 0,78 mobile, prima 0,78 e 0,62).
- **Camminata procedurale**: ogni zampa ha un perno all'anca e uno al ginocchio calcolati dalla geometria; coppie
  diagonali in controfase, molleggio del corpo. Nella v2: accelerazione e frenata morbide, velocità di sterzata
  limitata, passi anche girando sul posto (tutte le zampe spazzano nello stesso verso), rollio verso l'interno della
  curva e beccheggio in accelerazione, torretta (scocca, armi, pistoni) che ruota sul bacino e guarda il puntatore,
  da fermo si guarda intorno e ogni tanto fa un saltello o una scrollata.
- **v3, quattro blocchi con due compagni**. Richiesta del committente, con i file `BATTLE_DROID_KORAH.7z` e
  `TOON_TROOPER.7z`: "Secondo me vuoi togliere quelle foto del cazzo E aggiungere questi 2 robot che possono fare qualcosa
  di carino all'interno del sito. Gli metti 4 aree e vediamo quello che succede." Le foto dei robottini e lo slider sono
  stati tolti.
  - **Modelli**: FBX con scheletro, convertiti con FBX2glTF in GLB, poi con gltf-transform: tolto il pavimento,
    semplificati al 50 %, quantizzati (`media/trooper.glb` 1,9 MB, `media/korah.glb` 3,5 MB; 1,1 e 1,7 MB compressi).
    Originali in `raw/droid-concept/models/` (non versionata). Caricati con `GLTFLoader` (r170, in `shared/vendor/three-addons/`).
  - **Animazione** (`actors.js`): nessuna clip registrata; le ossa ruotano negli assi del modello rispetto alla posa a T.
    Camminata, respiro, testa che segue il droide, saluto, salto, fendente, fendente girato, ballo. Gli stivali del
    Trooper nel file sono comandi IK fuori dalla catena della gamba: vengono riattaccati agli stinchi.
  - **Blocchi**: 1 blu "DROID", il droide da solo. 2 giallo "CIAO": arriva Trooper e saluta; se il droide gli si avvicina
    risaluta; cliccandolo salta o saluta. 3 rosso "KORAH": arriva Korah con la spada in guardia; se il droide si avvicina
    tira un fendente e il droide lo salta; cliccandolo fa un fendente girato. 4 crema "BALLA": tutti e tre ballano a tempo.
    Chi non è nel suo blocco esce camminando dal suo lato.
  - **Clic sul droide**: salto alto con avvitamento.
  - **Regia v4 (circa 15 secondi, quattro blocchi da 3–4 s)**: il passaggio tra blocchi non segue più la posizione dello
    scroll ma il suo verso. Scendendo il droide si carica, salta con una ruota completa vista di fronte e atterra nel
    posto del blocco nuovo; risalendo viene trascinato giù con il blocco che se ne va e ricade dall'alto. Ogni atterraggio
    è un urto: due onde sul pavimento nel colore del testo, schegge che rimbalzano, scossa della camera, lettere giganti
    che saltano a molla, chi è vicino barcolla. All'apertura il droide piomba dal cielo nel primo blocco.
  - **Ingressi**: Trooper entra di corsa (busto avanti, gomiti chiusi), frena, saluta; il droide risponde con un saltello.
    Korah piomba dal cielo in ginocchio con la spada indietro, l'onda d'urto sbalza il droide, poi si rialza in guardia.
  - **Niente scontri continui**: il droide ha un posto per blocco, lontano dai compagni, e da solo si muove solo verso il
    lato libero; Trooper e Korah, se la strada passa sul droide, gli girano dietro. Lo scontro con lampo c'è solo quando
    sei tu a mandare il droide addosso a qualcuno.
  - **Passo senza scivolate**: la fase del passo avanza con la strada percorsa (lunghezza della gamba misurata sul
    modello), passo e piegamento crescono con la corsa, busto in avanti in accelerazione e indietro in frenata, girandosi
    sul posto fanno piccoli passi.
  - **Fluidità (v3.1)**: ogni osso raggiunge la posa con uno slerp smorzato (niente scatti tra camminata, gesti e
    guardia); passo, piegamento del ginocchio, oscillazione delle braccia e saltello crescono con la velocità;
    la guardia di Korah sfuma dentro e fuori.
  - **Scontri (v3.1)**: droide, Trooper e Korah sono corpi solidi (cerchi sul pavimento, il droide pesa di più) e non
    si attraversano. Se si vengono addosso abbastanza veloci è uno scontro: si respingono, barcollano e compare un
    lampo d'impatto. Chi aspetta fuori scena è nascosto, così la sua ombra non entra nell'inquadratura.
## Deroghe

- Niente video MAGI-2: il protagonista è il modello 3D fornito dal committente.
- Nessun dato di brand: testi solo descrittivi del concept. Il negozio di robottini è di fantasia su richiesta del
  committente ("fai finta che sia un negozio di robottini").

## Verifiche

- `scripts/test-sites.mjs` e screenshot desktop 1440×900 e mobile 390×844 a riposo, a metà salto e in ogni blocco.
- Movimento ridotto: droide fermo, niente salto, lettere ferme.

## Pubblicazione

- Netlify: progetto `droid-concept` (siteId 091dd5f9-8d58-4f20-873c-c98f095b43e3), https://droid-concept.netlify.app

## Musica (21/12/2026)

> https://droid-concept.netlify.app/ Aggiungi la musica a questo.

> Devi mettere un loading, poi devi partire. Devi mettere pure degli effetti sul drone e sui vari droidi. La musica è un po'
> troppo forte. Devi mettere tutte le varie cose: quando cade, metti gli effetti. Ma la musica la devi prendere. Non la devi
> generare, la dovevi prendere da Envato Elements.

Musica ed effetti vengono **solo da Envato Elements** (royalty-free, licenza intestata al progetto "DROID concept"),
come da `docs/BRIEF.md` §5bis. La prima base generata con ElevenLabs è stata tolta.

| File | Titolo Envato (autore) | ID licenza |
|---|---|---|
| `media/music.mp3` | Dancing Robots (LoopsLab), 128 BPM, 2:49 | 12e557d1-a309-42db-95a4-6c8a479c9048 |
| `media/sfx/step.mp3` | Robot Footstep With Mechanical Servo | 84a2df8e-0041-46bf-bd8b-b2c15147600c |
| `media/sfx/land.mp3` | Heavy Robot Footstep Metal Impact | c110af05-34b1-4bb9-9f22-baac15bd2215 |
| `media/sfx/slam.mp3` | Heavy Landing Cinematic Impact (OhmLab) | db0f2c2e-9422-4e0f-a895-8d97bc5a8c21 |
| `media/sfx/jump.mp3` | Robot Jump Charge (Top-Up-Sounds) | bed2592d-118f-45f9-95c7-cd25a612ff20 |
| `media/sfx/boot.mp3` | SCIENCE FICTION ROBOT Boot Up 01 | a0f145f8-a929-4c62-aea0-24b514a83744 |
| `media/sfx/slash.mp3` | Sword Swipe Whoosh (HollywoodEdge) | e11fa1b0-61e9-4d91-8411-395c05c9bd47 |
| `media/sfx/joy.mp3` | Cartoon Robot Jumping (sonic-boom) | a2c50a31-30ab-43d7-a02e-0f5c3d9442ff |

Gli effetti sono tagliati sul colpo, normalizzati in loudness, mono 96 kbps, senza metadati né copertina.

- **Loading**: schermata blu con barra di avanzamento reale (modelli 60 %, audio 40 %). A fine caricamento compaiono
  "Accendi DROID" (con audio) ed "Entra senza audio"; il sito parte solo dopo la scelta (suono di accensione, il loader sale).
- **Motore audio** `sound.js` (Web Audio): bus musica a 0.16 (più bassa di prima), bus effetti a 0.9, master ridotto su
  touch; pulsante in basso a sinistra per spegnere/riaccendere, scelta salvata in `localStorage` (`droid-audio`).
- **Effetti**:
  - passi del droide e di Trooper e Korah (Korah più grave, Trooper più acuto), panoramica stereo sulla posizione;
  - salto in giù tra i blocchi: carica + fendente in volo; atterraggio: `land`, più `slam` se l'urto è forte;
  - Korah che piomba nella scena: fendente rallentato in caduta e `slam` all'impatto;
  - gesti degli attori: salto (joy + land), saluto (joy), spinta (land), fendente e giravolta (slash);
  - risalita trascinata, saltello e capriola del droide ai clic.
- Le didascalie in basso sono salite di 64 px per non finire sotto il pulsante dell'audio.
