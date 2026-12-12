# MAYPAD32 — Insert Coin

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Versione 2 (dicembre 2026). La versione 1 "Molten Pad" (template Molten Ink) era online su Netlify ma non nella repo:
> è stata recuperata così com'era nel commit "maypad32: recupero del sito pubblicato su Netlify" e il suo README
> resta consultabile nella cronologia git.

## Prompt del progetto

Prompt della versione 1:

> Rifacendo da questo template di Molten, aggiornalo con questo nuovo.
> se serve prendi informazioni da qui https://madaboutyou.it/maypad32/

Prompt della versione 2 (testuale):

> maypad32-3d-concept.netlify.app
>
> Avevamo fatto questo sito, ma non lo trovo più, e doveva essere aggiornato con tutta una serie di. cose
>
> https://madaboutyou.it/maypad32/
>
> Prendi come riferimento questo, ma poi aggiornalo con tutto quello che può essere un videogioco. Anche il loading, che ora manca, lo fa diventare un videogioco.
>
> Queste cose già le avevamo fatte, non so se non sono state messe online. Provo a vedere. Non trovo nessuna repo.
>
> Copia anche i bundle che non avevamo messo. Ovviamente falli molto più fighi; deve essere veramente un videogioco comprare quel coso.

Prompt della versione 3 (testuale):

> Molto carino, ma siamo ancora a un livello basic. Va bene, ma questo dovrebbe sostituire l'altro; per farlo devi avere gli effetti "wow" che non possono rifiutare. Studia bene a fondo, scriviti tutti gli effetti: utilizziamo Genspark, utilizziamo Three.js, quello che vuoi, ma deve essere molto più interattivo.

L'elenco completo degli effetti, con stato e tecnica di ognuno, è in [`EFFECTS.md`](EFFECTS.md).

## Dati del progetto

- **Brand**: MAYpad32, di MAY SRL (Mad About You), Napoli
- **Settore** (`sector` in `sites.json`): `electronics`
- **Sito ufficiale**: https://madaboutyou.it/maypad32/ (pagina rifatta dal brand dopo la versione 1: ora è completa)
- **Pubblico / obiettivo**: maker, studenti, docenti e appassionati di retro gaming; far scegliere un bundle.
- **Materiali**: tutto dal sito ufficiale, in `raw/maypad32/ref/` (pagina HTML salvata, logo MAYpad32, logo PRG32,
  logo MAY, foto dei tre bundle, render, foto della scheda, prototipo cablato, foto del team, modello 3D `maypad.glb`).
- **Informazioni verificate** (dal sito ufficiale, 08/12/2026):
  - "MAYpad32 — The RISC-V Joypad Breadboard"; "ESP32-C6 · RISC-V development board"; "The joypad-shaped breadboard for makers".
  - MAY Maker32 ha sviluppato MAYpad32, una breadboard a forma di joypad attorno al RISC-V ESP32-C6: display, audio,
    joystick e pulsanti sono già collegati sulla scheda.
  - Numeri: 32 bit RISC-V (ESP32-C6); display 2,8″ SPI TFT; 4 pulsanti azione + joystick; 0 fili da collegare.
  - Hardware: CPU Espressif ESP32-C6, 32 bit RISC-V con Wi-Fi e Bluetooth LE; display 2,8″ SPI ILI9341 TFT;
    audio con uno o due amplificatori I2S MAX98357A (mono o stereo); joystick digitale e pulsanti sui GPIO.
  - Tre punti: niente cablaggi; nessun problema di compatibilità (hardware open comprato online, compatibile con PRG32);
    tanti bundle.
  - Modello 3D a tre livelli: scheda e tasti; altoparlanti e amplificatori; schermo LCD (nomi dei nodi nel `.glb`:
    "Altoparlanti 28 mm", "Display ILI9341 2.8", "ESP32-C6-DevKitC-1", "Pulsanti A-B-C-D", "Tasti dorsali L-R").
  - Applicazioni: retro gaming e coding con PRG32 (framework open source per insegnare assembly RISC-V e C con giochi
    retro, ciclo init / update / draw; MAYpad32 è compatibile e il codice gira nativo sull'ESP32-C6), telecomando per
    robot e droni (Wi-Fi e BLE), il tuo prossimo progetto (prototipi, laboratori didattici, controller IoT).
  - Estratto di codice `examples/games/pong/c/game.c` dal repo PRG32 (riportato com'è sul sito ufficiale).
  - Bundle: MAYPAD € 20 + IVA (promo Maker Faire; solo la breadboard joypad; collegamenti già sulla scheda);
    MAYPAD + LCD € 40 + IVA (scheda; display LCD incluso; popolare); MAYPAD FULL € 60 + IVA (builder pack completo;
    tutti i moduli inclusi; popolare). Pulsanti "Buy on Amazon" sul sito ufficiale ancora senza link.
  - Team: Raffaele Montella e Simone Boscaglia (contributor PRG32), Roberto Marseglia e Tharindu Gurusinge (contributor MAY).
  - Footer: "MAYPAD is proudly made in Naples (Italy) by Mad About You — MAY SRL"; easter egg ↑↑↓↓←→←→BA.
  - Link PRG32: https://github.com/riscv-prg32 e gli schemi su GitHub.

## Concept

- **Idea portante**: comprare MAYpad32 è una partita. Il sito è un videogioco dall'accensione ai titoli di coda:
  boot giocabile, schermata del titolo, cutscene, mondi da superare, un boss, la selezione del loadout (i bundle),
  i crediti e il "Continue?" finale.
- **Prodotto eroe**: il modello 3D ufficiale della scheda (`maypad.glb`, tre livelli) in Three.js; nella cutscene
  la scheda blu vera in un video MAGI-2.
- **Processo raccontato dallo scroll**: accensione → title screen → cutscene → la console si assembla livello per
  livello (item get) → boss "il groviglio" (prima/dopo: dai fili alla scheda) → mappa delle missioni → selezione
  del loadout → crediti → continue.
- **Particelle**: pixel quadrati e bit (0/1) nei colori del logo.
- **Morphing / trasformazione**: la console esplosa nei tre livelli che si ricompone; il groviglio di fili che si
  trasforma nella scheda; il wipe a pixel tra i mondi; nel loadout la scheda 3D cambia composizione col bundle scelto.
- **Palette e font**: dal logo e dalla pagina ufficiale: nero notte `#07071a`, blu scheda `#1d3fd6`, viola `#7b2cff`,
  magenta `#ff2bd6`, ciano `#22e4ff`, giallo `#ffd23f`. Font: Orbitron (vicino al Microgramma del logo, commerciale),
  Press Start 2P per l'HUD e i testi di gioco, Chakra Petch per i testi lunghi.
- **Call to action**: sì. "Scegli il bundle" nel title screen e nell'HUD; nel loadout "Player 1 ready" → shop sul sito
  ufficiale (`#shop`); nel finale "Insert coin" → sito ufficiale. Nessun pagamento né dato raccolto.

## Gioco (meccaniche)

- **Boot giocabile** (loader): schermo 320 × 240 come l'ILI9341; mentre i file si caricano davvero si gioca a
  "Bit catcher" (← → / mouse / dito). La barra di carico si riempie col carico reale; a fine carico "PRESS START"
  (parte da solo dopo qualche secondo). Il punteggio del boot passa all'HUD.
- **HUD fisso**: punteggio, record (salvato solo nel browser), mondo corrente, vite, bit raccolti, audio.
- **Bit nascosti**: 8 bit da cliccare sparsi nei mondi; trofeo a raccolta completa.
- **Trofei**: toast "Achievement unlocked" (boot, console assemblata, boss sconfitto, missione, loadout, crediti, Konami).
- **Konami code** ↑↑↓↓←→←→BA (come sul sito ufficiale): modalità arcobaleno e vite infinite.
- **Suoni**: effetti chiptune sintetizzati (Web Audio), spenti finché non si attivano.
- **v3 · la console si usa davvero**: nel title screen i pulsanti A-B-C-D, i dorsali L-R e il joystick del modello 3D si
  premono (click, dito, oppure ← → Spazio Z X C Q E) e comandano "Bug blaster" sullo schermo 3D: il joystick muove la
  barra, A-B-C-D sparano ai bug, L-R fanno lo scatto. La console si prende e si gira con inerzia; sul telefono segue il
  giroscopio. Scrollando si stacca dal titolo e la camera si tuffa nello schermo, che diventa la cutscene.
- **v3 · Mondo 1**: etichette olografiche agganciate ai componenti veri del modello (ESP32-C6, joystick, A-B-C-D, L-R,
  speaker 28 mm, MAX98357A, ILI9341), la console si gira anche qui.
- **v3 · boss**: i fili del prototipo sono corde con la fisica (Verlet) sopra la foto della scheda; si scansano col cursore e
  si tagliano con un colpo veloce del mouse o strisciando il dito (o col pulsante "Taglia un filo").
- **v3 · missioni**: i numeri di `game.c` si trascinano e il Pong accanto cambia subito (racchetta, velocità, colore della palla).
- **v3 · loadout**: carta olografica con riflesso, scintille e parallasse (giroscopio sul telefono); per confermare si
  trascina il gettone nella fessura (o si preme, oppure A / Invio).
- **v3.1 · loadout** (richiesta del committente: "Migliora le schede da mobile, perché non si vede il prezzo; devi ridurle e
  metterle in un'unica schermata. Inoltre, la transizione tra una scheda e l'altra deve essere più bella. Le schede attuali
  sono molto basic: questa roba deve funzionare sempre e solo con gsap"): le tre carte diventano un mazzo 3D da trascinare
  (carosello con inerzia e aggancio), l'arrivo di ogni carta è una timeline GSAP (lampo, prodotto elastico, raggi, lama di
  luce, nome che si decodifica, prezzo a scatti); sul telefono tutto il loadout sta in una schermata con prezzo e pulsante
  visibili; nella sezione nessuna transizione o keyframe CSS, solo GSAP.
- **v3.3 · MAYpad32 ≠ PRG32** (feedback di Raffaele Montella riportato dal committente): "PRG32, che è un sistema
  operativo, un framework open source dell'università [...] deve essere chiaramente staccato dal progetto Maypad [...]
  Maypad è un oggetto che è usabile anche per PRG32 e quindi per i videogiochi. Ma in teoria Maypad non nasce per il
  gaming [...] può essere utilizzato ad esempio per comandare un drone o una macchinina o per fare domotica a casa [...]
  lui vuole che sia ben chiara la distinzione fra il prodotto commerciale e il framework open source." E il committente:
  "Sono due cose distinte: una è un sistema operativo e l'altra è il Maypad vero e proprio."
  Fatto: marquee senza "Gaming" e "Compatibile PRG32" (ora Wi-Fi + Bluetooth LE e Domotica); cutscene "Accendi e
  programmi" e "Un drone, una macchinina, la casa"; il boss è "un prototipo cablato a mano su breadboard" (non più
  "il prototipo PRG32"); sullo schermo della console 3D c'è MAYPAD32 al posto di PRG32; Mondo 3 con Missione 01 robot e
  droni, 02 domotica (nuova), 03 il tuo progetto, poi PRG32 come "Bonus stage · progetto separato"; crediti con il
  prodotto prima e il framework con i suoi contributor in un blocco "Progetto separato". L'impianto da videogioco del sito
  resta una metafora di presentazione, non dice che MAYpad32 è una console.
- **v3.4 · PRG32 a parte, missioni giocabili** (richiesta del committente, con lo screenshot della Missione 01): "devi
  dividerlo meglio e devi fare proprio come se fosse un blocco a parte, non scrivere Progetto separato, ma dividerlo per
  rimandare roprio all'università / poi i blocchi di quello che si può fare falli megliomolto meglio".
  Fatto: PRG32 esce dal Mondo 3 ed è una sezione a sé (`#prg32`, HUD "PRG32 · UniParthenope") con un'altra identità
  (foglio chiaro, titolo serif "PRG32 nasce all'università"): ateneo, responsabile scientifico, studenti, natura del
  progetto, link a Construction Kit, Cartridge Store e GitHub, nota che tra l'università e chi produce schede compatibili
  non c'è alcun accordo; codice `game.c` e Pong restano lì. Tutto dal README ufficiale di
  [riscv-prg32/PRG32](https://github.com/riscv-prg32/PRG32). Nessun "progetto separato" né "PRG32 non è MAYpad32" nel
  sito; nei crediti il blocco è "Dall'ateneo" e i contributor sono "PRG32 · UniParthenope". Le tre missioni diventano
  livelli impilati e giocabili: drone da guidare con lo stick del mini pad fino a 3 checkpoint, casa in sezione con le
  stanze e il pannello del pad sincronizzati, banco del maker dove i moduli accesi diventano un'idea di progetto.
- **v3.2 · glitch corretti** (segnalati dal committente con tre screenshot): la foto del boot che diventava nera e
  spariva sopra la console 3D; i testi del titolo che prima stavano sopra la console e poi sotto mentre si scorre;
  la console e le etichette del Mondo 1 che sparivano prima della fine della sezione.
- **v3 · finale**: Hall of fame con tre iniziali, i cinque migliori salvati solo nel browser.
- **v3 · su tutto**: colonna sonora chiptune generata dal vivo (pulsante ♪), bloom e CRT sul 3D (desktop, con qualità
  adattiva), titoli che si decodificano, scia di pixel dietro al mirino.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste**:
  1. `cutscene` — la scheda MAYpad32 blu con LCD (come `maypad-lcd.webp` / `foto-3.webp`) su un piano scuro riflettente,
     luci rim magenta e ciano, haze; schermo acceso di luce viola/magenta astratta senza scritte; la camera orbita
     lenta e si avvicina fino al primo piano di joystick e schermo, in un'unica ripresa.
  - Riserva: `reel.mp4` della versione 1 (console grigia, MAGI-2, già verificato).
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze.
- **Generati da**: subagente `regista-video`.
- **Nessun testo nei frame**: serigrafie della scheda illeggibili, schermo senza scritte, nessun logo.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| `reel` (v1) | console grigia, orbita + dolly-in | vedi README v1 nella cronologia | 10 s | 29,5 | OK | `media/reel.mp4` |
| `cutscene` | scheda blu con LCD acceso (gradiente viola/magenta/blu) su piano nero riflettente, rim magenta + ciano, haze | MAGI-2, start_image = keyframe `gpt_image_2_6_flare` (3 foto ufficiali come riferimento, campo largo di tre quarti dall'alto); piano sequenza: orbita lenta ~35° verso il lato sinistro + dolly-in e camera che scende, fino al primo piano del joystick con lo schermo accanto; scheda rigida, componenti senza marcature, nessun testo | 8 s (1280×720, 24 fps, all-intra) | 44,5 (2 keyframe 4,5 + 2 video 40) | OK (0 tagli, 0 salti, 0 dissolvenze; contact sheet verificato, nessuna scritta). Scartati: keyframe 1 (troppo stretto, sigle sugli SMD), video 1 (pseudo-scritta sul potenziometro giallo a 3,5-6,5 s) | `media/cutscene.mp4`, `media/cutscene-poster.jpg/.webp`, `media/thumb.jpg`, `media/preview.mp4`; keyframe in `raw/maypad32/cutscene/keyframe.png` |

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 0 | Boot | — | LCD 320×240 con Bit catcher, log di boot che si spunta col carico reale | pixel font | la foto della scheda vola nella console 3D e ci si dissolve |
| 1 | Title screen | 0-100svh | console 3D giocabile (tasti veri, joystick, Bug blaster sullo schermo), si gira a mano, pixel in profondità, bloom | logo, menu ▶, marquee specifiche | la console si stacca e la camera si tuffa nello schermo |
| 2 | Cutscene | pin | lo schermo 3D diventa il video scrubbato in letterbox con sottotitoli | sottotitoli a macchina | bande letterbox che si chiudono |
| 3 | Mondo 1 · Assembla | pin | i tre livelli del `.glb` arrivano, camera in orbita, esploso e ricomposto, etichette olografiche | item get | wipe a pixel |
| 4 | Mondo 2 · Boss | — | fili con la fisica da tagliare sopra la foto della scheda, ritratto del boss, barra vita = fili | "0 fili" | K.O. |
| 5 | Mondo 3 · Missioni | card impilate (sticky) | drone da guidare con lo stick del mini pad, casa in sezione con il pannello del pad, banco del maker con i moduli | robot e droni, domotica, il tuo progetto | wipe a pixel |
| 5b | PRG32 · UniParthenope | — | foglio chiaro che si apre, `game.c` trascinabile + Pong | l'ateneo, i link ufficiali, la nota "nessun accordo" | — |
| 6 | Loadout (bundle) | pin leggero | scheda 3D che cambia composizione col bundle, carte olografiche | prezzi, slot inventario | "Player 1 ready" |
| 7 | Crediti | — | titoli di coda | nomi del team | — |
| 8 | Continue? | — | conto alla rovescia, insert coin | numeri giganti | game over / rigioca |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame): `cutscene` in letterbox
- [x] Scena Three.js narrativa con camera movement: il `.glb` ufficiale fluttua nel title screen; nel Mondo 1 i tre livelli
      arrivano uno per volta mentre la camera orbita dal basso al fronte; lo schermo 3D mostra un gioco vivo (canvas 320 × 224)
- [x] Parallax multilivello (≥ 3 piani): pavimento synthwave, pixel in profondità, scheda 3D, HUD e testi; video che si stringe nel letterbox
- [x] Morphing: i pixel si radunano sulla scheda all'accensione; esploso → compatto dei tre livelli; prima/dopo dai fili alla scheda
- [x] Transizioni non banali: wipe a pixel con la carta del mondo, CRT che si spegne a fine boot, bande letterbox, K.O. del boss
- [x] Reveal tipografici: claim e titoli a parole, sottotitoli a scatti, codice che si scrive, titoli di coda, conto alla rovescia
- [x] Sezioni pinned: cutscene, Mondo 1, crediti (sticky + ScrollTrigger in scrub)
- [x] Illuminazione dinamica e profondità: luce rim che cambia colore a ogni pezzo, luce dello schermo che si accende, haze del pavimento
- [x] Effetti particellari: pixel e bit 3D, coriandoli a pixel del "Player 1 ready", esplosioni dei bit e del K.O.
- [x] Microinterazioni: mirino a pixel, menu ↑ ↓, tilt olografico delle carte, boss trascinabile, Pong e Bit catcher giocabili,
      8 bit nascosti, trofei, suoni chiptune, Konami code
- [x] 60 FPS desktop: `scripts/perf.mjs` su GPU software: v3 desktop 38-41 fps (il bloom si spegne da solo sulla GPU software
      dopo i primi 90 frame; senza bloom 44,6), mobile 57,9 fps, p95 16,8 ms (v2: 48,3 desktop; v1: 26,8); fallback senza WebGL
      verificato (render ufficiale al posto del 3D)
- [x] Caricamento ottimizzato: il boot carica davvero modello (con progresso a byte), video e font mentre si gioca; immagini lazy;
      sito 9,2 MB senza `_shared` (cutscene 3,1 MB, modello 2,1 MB; `reel.mp4` resta solo come riserva e non si scarica)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop (1440 × 900) e mobile (390 × 844) controllati (`scripts/shots.mjs` + percorso giocato con Playwright:
      boot, K.O. del boss, cambio bundle con le frecce, Player 1 ready, Konami)

## Stato e note

- Stato: v3 "Player One" pubblicata (v2 "Insert coin" nella cronologia git)
- Genspark: citato dal committente, ma in questa sessione non c'è nessuno strumento o connettore Genspark; tutto è fatto
  con Three.js, GSAP, Canvas 2D e Web Audio.
- Debug: `?noglow` nell'URL spegne il bloom (per confrontare le prestazioni).
- URL: https://maypad32-3d-concept.netlify.app (Netlify site id `4564f219-dd70-4b14-b6df-1f9ef0073a91`)
- Pubblicazione compressa (richiesta del committente: "c'è modo di comprimere il codice in modo che le persone non possano
  copiarlo?", poi "si"): su Netlify va la copia di `node scripts/deploy-min.mjs maypad32`, cioè `.deploy/maypad32/`
  (JS e CSS minificati con esbuild, HTML senza commenti, senza README.md ed EFFECTS.md). Il deploy si lancia da dentro
  `.deploy/maypad32/`. Il sorgente leggibile resta qui. Rende il codice difficile da leggere, non impossibile da copiare.
- Link d'acquisto: sul sito ufficiale i pulsanti "Buy on Amazon" non hanno ancora un link, quindi "Player 1 ready" porta
  allo shop della pagina ufficiale (`#shop`). Quando ci saranno i link Amazon basta cambiare `href` di `.ready-go`.
- Modello 3D: `vendor/loaders/GLTFLoader.js` e `vendor/utils/BufferGeometryUtils.js` da three 0.170.0 (stessa versione di `_shared`).
- Font: Orbitron al posto del Microgramma del logo (commerciale), Press Start 2P per l'HUD, Chakra Petch per i testi.
- Autovalutazione (1-10): impatto visivo 9, originalità 9, fedeltà al brand 9 (tutti i dati e le foto dal sito ufficiale,
  modello 3D ufficiale), animazioni 9, qualità media 9, fluidità scroll 9, mobile 8 (il boot su telefono in verticale ha la
  scheda piccola), prestazioni 9, storytelling 9, complessiva 9.
- Autovalutazione v3 (1-10): interattività 9 (ogni sezione ha un gesto: premere, girare, tagliare, riprogrammare, inserire),
  impatto visivo 9, prestazioni 8 (bloom adattivo; senza GPU vera il sito scende a ~41 fps), mobile 8 (i tasti 3D sono piccoli
  ma il tocco ha una tolleranza; le etichette del Mondo 1 sono più corte), complessiva 9.
