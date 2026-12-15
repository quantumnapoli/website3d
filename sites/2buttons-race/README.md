# Two Buttons — Race

> Gioco tecnico, non un sito completo: valgono `docs/PROMPT-BASE.md` e `docs/BRIEF.md` salvo le deroghe scritte qui sotto.
> Nasce dal test drive (`sites/2buttons-drive/`), da cui riprende modello, logo, suono e fiamme.

## Prompt del progetto

Richieste del committente in conversazione, testuali:

> nono, non apriamo, la mia idea è creare una specie di gioco tra 2 macchine , dimmi se questa pista potrebbe andare bene

(con uno screenshot di una pista ovale con misto interno in vendita su CGTrader, "Race Oval Track 3D Model")

> Online tra due persone famm icapire cosa serve

> Vai, procedi. Procedi con tutto e dopo ti carico anche l'altra macchina.
>
> Nel frattempo inizio a fare il sistema per giocare con tastiera condivisa, oppure magari contro il computer. Fai la pista.

## Dati del progetto

- **Brand**: Two Buttons (agenzia del committente, sito principale in `sites/2buttons/`)
- **Settore** (`sector` in `sites.json`): `agency`
- **Pubblico / obiettivo**: dimostrazione di 3D interattivo: un gioco di corsa fra due auto nel browser
- **Materiali**: da `sites/2buttons-drive/`: modello `media/mustang.glb` (1,35 MB), livelli del logo
  (`media/layer-*.svg`, `media/logo-two-buttons.svg`), font Gatega, `engine-sound.js` (con mix per auto
  e contesto audio condiviso) ed `effects.js`.
- **Pista**: il modello CGTrader mostrato dal committente **non è stato comprato né usato**. La pista è generata
  dal codice (tracciato a spline), con una forma ispirata a quella dell'immagine: ovale con un misto interno.
  Motivi: i materiali di quel modello sono nodi di Blender (non si esportano in glTF), il peso sul web,
  la licenza (il file GLB sul sito sarebbe scaricabile da chiunque) e i dati di gioco (traiettoria, muri,
  traguardo) che comunque andavano costruiti.
- **Informazioni verificate**: colori del logo (blu `#2438d9`, rosso `#ff304f`). Nessun altro dato del brand.

## Concept

- **Idea portante**: due auto, una pista notturna con le luci dello stadio. Contro il computer o in due sulla
  stessa tastiera, a schermo diviso.
- **Partenza**: cinque semafori sul portale del traguardo (e nell'HUD), uno al secondo; si spengono tutti
  insieme dopo una pausa casuale.
- **Pista** (`track-data.js`, `track.js`): 1.814 m, larghezza 13 m, curva più stretta con raggio di 18,7 m,
  almeno 67 m fra tratti vicini (verificato con uno script). Asfalto, cordoli rossi e bianchi nelle curve,
  scacchi del traguardo e caselle della griglia disegnati in uno shader; pozze di luce di 14 torri e fasci dei
  fari delle auto calcolati negli shader di asfalto e prato. Muri con pannelli LED del logo, tribuna con il
  pubblico, alberi, cielo con stelle.
- **Auto** (`car.js`): un GLB caricato una volta e clonato; vernice per pilota (P1 blu, P2/CPU rossa), logo su
  portiere e cofano, ruote che girano e sterzano, fari e fanali (più forti in frenata), fiamme agli scarichi,
  ombra morbida. Per la seconda auto del committente basta aggiungere una voce in `MODELS`.
- **Fisica** (`car-sim.js`): cambio automatico a cinque marce, freno, retromarcia, boost; sterzo limitato
  dall'aderenza (sottosterzo, stridio e fumo oltre il limite); erba che rallenta; muri e urti fra le auto
  risolti a 120 Hz.
- **Computer**: segue una traiettoria verso l'interno delle curve, frena in base alla curvatura che vede
  arrivare, schiva l'auto davanti, usa il boost sui rettilinei. Tre livelli. In Node, da solo: circa 56 s al
  giro (facile), 53 s (normale), 52 s (difficile), senza toccare i muri.
- **Comandi**: un giocatore WASD o frecce, Shift boost, R reset, C camera, Esc pausa. Due giocatori: P1 WASD
  + Shift sinistro + R; P2 frecce + Shift destro + Invio. Gamepad: uno per pilota. Telefono: pulsanti a
  sfioramento (solo contro il computer).
- **Camere**: ripresa aerea che percorre la pista nel menu, poi transizione morbida all'inseguimento;
  inseguimento, lontana e cofano (tasto C).
- **Call to action**: no.

## Deroghe alle regole generali (gioco tecnico)

- **Niente video Higgsfield, nessuno scroll**: è un gioco a schermo intero.
- **Non in Lab**: `"lab": false` in `sites.json`.
- **`scripts/test-sites.mjs`** segna FAIL solo perché chiede almeno un ScrollTrigger (`triggers ≥ 1`): qui non c'è
  scroll. Gli altri controlli passano su desktop e mobile: stato 200, canvas WebGL, GSAP, zero errori in console.

## Non fatto

- **Gioco online fra due persone**: serve un canale in tempo reale (proposto Supabase Realtime). I comandi sono
  già separati per pilota, quindi un pilota "remoto" si aggiunge accanto a tastiera, gamepad e IA.
- **Seconda auto**: in attesa del modello del committente.

## Struttura

| file | contenuto |
|---|---|
| `track-data.js` | tracciato (punti di controllo, spline, campioni a 2 m, curvatura), ricerca della posizione sulla pista |
| `track.js` | pista 3D: asfalto, prato, muri, portale con i semafori, tribuna, torri, alberi, cielo, ambiente per i riflessi |
| `car.js` | auto 3D da GLB (cloni con materiali propri), logo, ruote, luci, fiamme |
| `car-sim.js` | fisica, urti, pilota automatico |
| `main.js` | menu, partenza, giri e classifica, comandi, camere, schermo diviso, HUD, minimappa, suono |
| `engine-sound.js`, `effects.js` | da `2buttons-drive`, con mix per auto |

## Checklist

- [x] Scena Three.js con camera movement (ripresa aerea, transizione, tre camere di gara)
- [x] Illuminazione dinamica (torri, fari delle auto sull'asfalto, fanali in frenata)
- [x] Effetti particellari (fumo delle gomme, fiamme)
- [x] Microinterazioni (semafori, banner, boost, vibrazione su telefono negli urti)
- [x] Zero errori in console (prove automatiche: menu, contro il computer, due giocatori, telefono, arrivo, muri)
- [x] Screenshot desktop, due giocatori e mobile controllati
- [ ] 60 FPS da verificare su dispositivi veri (le prove automatiche girano senza GPU)
- [ ] Suono di due motori insieme da ascoltare su un dispositivo vero

## Stato e note

- Stato: pubblicato su Netlify (progetto `twobuttons-race`, `noindex`), deploy `ready`.
- URL: https://twobuttons-race.netlify.app
