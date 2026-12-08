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
| 0 | Boot | — | LCD 320×240 con Bit catcher, log di boot che si spunta col carico reale | pixel font | lo schermo si spegne a riga (CRT) e si apre sul titolo |
| 1 | Title screen | 0-100svh | scheda 3D che fluttua e segue il puntatore, pixel in profondità | logo, menu ▶, marquee specifiche | wipe a pixel |
| 2 | Cutscene | pin | video scrubbato in letterbox con sottotitoli | sottotitoli a macchina | bande letterbox che si chiudono |
| 3 | Mondo 1 · Assembla | pin | i tre livelli del `.glb` arrivano, camera in orbita, esploso e ricomposto | item get | wipe a pixel |
| 4 | Mondo 2 · Boss | — | prima/dopo trascinabile, barra vita del groviglio | "0 fili" | flash |
| 5 | Mondo 3 · Missioni | — | terminale che scrive `game.c` + Pong giocabile | mappa a tre nodi | wipe a pixel |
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
- [x] 60 FPS desktop: `scripts/perf.mjs` su GPU software 48,3 fps, p95 50 ms, frame > 50 ms 1,5 %, seek medio 8 ms
      (v1: 26,8 fps); mobile verificato in emulazione 390 × 844; fallback senza WebGL verificato (render ufficiale al posto del 3D)
- [x] Caricamento ottimizzato: il boot carica davvero modello (con progresso a byte), video e font mentre si gioca; immagini lazy;
      sito 9,2 MB senza `_shared` (cutscene 3,1 MB, modello 2,1 MB; `reel.mp4` resta solo come riserva e non si scarica)
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`: PASS desktop e mobile)
- [x] Screenshot desktop (1440 × 900) e mobile (390 × 844) controllati (`scripts/shots.mjs` + percorso giocato con Playwright:
      boot, K.O. del boss, cambio bundle con le frecce, Player 1 ready, Konami)

## Stato e note

- Stato: v2 "Insert coin" pubblicata
- URL: https://maypad32-3d-concept.netlify.app (Netlify site id `4564f219-dd70-4b14-b6df-1f9ef0073a91`)
- Link d'acquisto: sul sito ufficiale i pulsanti "Buy on Amazon" non hanno ancora un link, quindi "Player 1 ready" porta
  allo shop della pagina ufficiale (`#shop`). Quando ci saranno i link Amazon basta cambiare `href` di `.ready-go`.
- Modello 3D: `vendor/loaders/GLTFLoader.js` e `vendor/utils/BufferGeometryUtils.js` da three 0.170.0 (stessa versione di `_shared`).
- Font: Orbitron al posto del Microgramma del logo (commerciale), Press Start 2P per l'HUD, Chakra Petch per i testi.
- Autovalutazione (1-10): impatto visivo 9, originalità 9, fedeltà al brand 9 (tutti i dati e le foto dal sito ufficiale,
  modello 3D ufficiale), animazioni 9, qualità media 9, fluidità scroll 9, mobile 8 (il boot su telefono in verticale ha la
  scheda piccola), prestazioni 9, storytelling 9, complessiva 9.
