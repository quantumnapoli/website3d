# Cavo Paradiso — Paradiso, su una roccia

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

```
https://www.cavoparadiso.gr/
https://dc10ibiza.com/en/
https://papaya.com.hr/

Fai tre siti. Bellissimi
```

Contesto del committente: tre club della classifica DJ Mag Top 100 Clubs con un sito ufficiale debole; ogni sito è un
**concept dimostrativo** da proporre al club, livello Awwwards Site of the Day. Questo è il sito di Cavo Paradiso.

## Dati del progetto

- **Brand**: Cavo Paradiso (Mykonos, Grecia)
- **Settore** (`sector` in `sites.json`): `nightlife`
- **Sito ufficiale**: https://www.cavoparadiso.gr/
- **Pubblico / obiettivo**: chi pianifica l'estate a Mykonos e il pubblico internazionale della musica elettronica;
  il concept deve far dire "lo voglio" al club al primo scroll.
- **Materiali**: `raw/cavoparadiso/audit.md`, `audit.json`, `ref/` (logo e foto ufficiali). Logo in `media/brand/`
  (`logo.png` wordmark con il pesce argentato, `fish.png` per la favicon), foto ufficiali ottimizzate in `media/official/`.
- **Informazioni verificate** (sito ufficiale):
  - club open air su una roccia sopra Paradise Beach, dal 1993 ("An iconic open-air club overlooking the Aegean, shaping
    nightlife since 1993", "An icon of Mykonos Nightlife");
  - frase ufficiale: "nestled on a rock over the aegean sea... your paradise in Europe!";
  - dove: "Paradise beach - Left side on the hill"; orari: "Club hours: 23:00 - 07:00"; ingresso 18+ con documento (FAQ);
  - Sushi Bar ("Take a break from the dancefloor and enjoy sushi inside the club"), Boutiques ("Official merchandise and
    ticket points in Mykonos"), Floating Platform ("Arrive by sea. Enter through Cavo Paradiso's most exclusive
    approach"), Radio, Cavo Paradiso Records (Beatport: label 117994), VIP Area;
  - social: instagram.com/cavoparadisoclub, tiktok.com/@cavoparadisoclub, youtube.com/@CavoParadisoClub, facebook.com/cavoparadiso;
  - DJ Mag Top 100 Clubs (citato solo come "Top 100 Clubs · DJ Mag", senza posizione).
- **Font**: Jost (Google Fonts, è il font ufficiale). **Palette**: nero `#000`, bianco, oro `#c3a65a` (+ `#e2cd8f` chiaro),
  blu Egeo per la notte. Il rosso `#dc2626` del sito ufficiale non è usato (non serve al concept).
- **Foto scartate**: `img-76c669e5` (piscina) è di Zenit Events Center, `img-02bd62dc`, `img-056c474d`, `img-7253b09a`
  sono dei locali della sezione "Also visit": non sono Cavo Paradiso, quindi non sono usate. Le locandine con DJ e date
  non sono usate (eventi specifici).

## Concept

- **Idea portante**: "Sulla roccia sopra l'Egeo". Lo scroll è una notte intera a Cavo Paradiso, dal tramonto all'alba,
  sempre sul filo tra mare e roccia.
- **Prodotto eroe**: il luogo (la roccia, il club open air, il mare) nei video; in 3D il **pesce argentato** del logo,
  procedurale (corpo affusolato metallico iridescente con squame, occhio, coda a velo doppia, dorsale, anale, ventrali e
  pettorali con shader iridescente argento/oro che ondeggiano).
- **Processo raccontato dallo scroll**: mare all'ora d'oro → scogliera → club → tramonto → mezzanotte → alba → il luogo
  nelle foto ufficiali → il resto della roccia → la frase ufficiale → il programma.
- **Particelle**: il pesce diventa ~9.600 particelle (3.200 su mobile) che si dispongono in 13 fasci laser che spazzano il
  cielo e in un campo di stelle; sotto, un mare di particelle che respira con la scia di luce al centro.
- **Morphing**: pesce → particelle → laser e stelle → pesce ricomposto all'alba (shader con due bersagli per particella e
  scia a vortice durante il passaggio).
- **Palette e font**: oro su nero profondo, blu Egeo a mezzanotte, rosa-oro all'alba; Jost 200/300 molto grande, kicker
  maiuscoli spaziati.
- **Call to action**: sì. Nav sempre visibile "Programma della stagione ↗" (events.asp); finale con inondazione d'oro:
  "Il programma della stagione" (events.asp) + "Area VIP" (vip.asp) + "Info e FAQ" (faq.asp), social, dove/orari/18+.
- **Musica**: loop melodic/deep house strumentale a 122 BPM, 10 battute (19,68 s) senza giunture, -18 LUFS
  (`media/music.mp3`, ElevenLabs Music v2.5 via Higgsfield). Parte al primo gesto, pulsante audio in basso a sinistra.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 1080p, senza audio. Keyframe `gpt_image_2_6_flare` (high, 2k)
  con le foto ufficiali come riferimento (scogliera di notte `dsc07687`, dancefloor `cavo-paradiso-mykonos-dancefloor-1`,
  laser `dsc07227`).
- **Scene video**: (1) hero: dal pelo dell'acqua alla scogliera fino al club al tramonto; (2) dal tramonto alla notte con
  i laser; (3) dalla notte all'alba sul mare. 2 e 3 sono concatenate in un unico file (`notte.mp4`, 16 s).
- **Piano sequenza**: catena continua. La clip 2 parte dall'ultimo fotogramma reale della 1, la 3 dall'ultimo della 2.
- **Nessun testo nei frame**: verificato sui contact sheet.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| kf ×4 | keyframe | mare all'ora d'oro sotto la scogliera; club dall'alto (×2); club di notte con laser | — | 9 | — | `raw/cavoparadiso/gen/kf-*.png` |
| 1 | hero | start mare + end club sulla roccia: la camera sale lungo la roccia e scavalca il bordo | 10 s | 25 | OK (nessun taglio/salto/dissolvenza) | `media/hero.mp4` (5,4 MB) + `hero-mobile.mp4` |
| 2a | tramonto → notte (scartata) | start ultimo frame clip 1 + end keyframe notte | 8 s | 20 | salti a 0,2 s; nel contact sheet la roccia si trasforma in folla (non fisico) → scartata | — |
| 2 | tramonto → notte | solo start (ultimo frame clip 1): punto di vista fisso, lento push-in, il cielo si spegne, i laser si accendono | 8 s | 20 | OK | in `media/notte.mp4` |
| 3 | notte → alba | start ultimo frame clip 2: la camera sale e ruota verso il mare, l'alba si alza | 8 s | 20 | OK; anche la concatenazione 2+3 è OK | in `media/notte.mp4` (3,7 MB) + `notte-mobile.mp4` |
| musica | loop | melodic deep house 122 BPM strumentale, 40 s → loop di 10 battute | 19,7 s | 5,8 | — | `media/music.mp3` |

Totale crediti spesi: ~100 (budget 300). Tutti i video sono all-intra (`scripts/encode-scrub.sh`; `notte.mp4` ricodificato
a 1024 px / 20 fps per stare sotto i 4 MB). Versioni mobile a 720 px.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero (`#hero`, 460vh sticky) | 0 → 0,9 scrub del video | clip 1; il pesce 3D nuota su un percorso (entra dal mare a destra, sale con la camera, chiude al centro); parallasse col puntatore | "Paradiso, su una roccia." + 3 didascalie I mare / II roccia / III club | iride: il video si chiude in un cerchio attorno al pesce (clip-path) |
| 2 | La notte (`#notte`, pin 340vh) | Tramonto → Mezzanotte → Alba | il pesce si scompone in particelle → 13 laser che spazzano + stelle + mare di particelle → si ricompone; camera in dolly e crane verso i laser; luci da oro a blu a rosa | capitoli 01/02/03 con reveal, binario laterale | cielo CSS che cambia colore pieno sotto la scena |
| 3 | Fino all'alba (`#alba`, 380vh sticky) | scrub 16 s | clip 2+3 | orologio 23:00 → 07:00, 3 didascalie | wipe dal basso come linea d'orizzonte (clip-path inset) |
| 4 | Il luogo (`#luogo`, pin orizzontale) | galleria | foto ufficiali che entrano sparse e ruotate (effetto 033) + parallasse interna | "Una roccia a sinistra di Paradise Beach." | — |
| 5 | Marquee | scrub | — | "Open air · Paradise Beach · Mykonos · dal 1993 · 23:00 — 07:00" | — |
| 6 | Oltre il dancefloor (`#oltre`) | — | lista con immagine che segue il cursore (effetto 030); su touch miniature nelle righe | 5 voci con link ufficiali | riempimento oro al passaggio |
| 7 | Citazione (`#citazione`, sticky) | parola per parola | il pesce nuota dietro il testo | frase ufficiale in inglese, "rock / aegean / paradise" in oro, resa italiana | — |
| 8 | Programma (`#programma`) | — | — | "Ci vediamo sulla roccia." | inondazione d'oro (scaleY) e nav che si inverte |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement (pesce del logo, dolly/crane nella notte)
- [x] Parallax multilivello (video, pesce 3D col puntatore, camera, testi; galleria con tre velocità)
- [x] Morphing (pesce → laser/stelle → pesce)
- [x] Transizioni non banali tra le scene (iride, cielo a colore pieno, wipe d'orizzonte, inondazione d'oro)
- [x] Reveal tipografici (split, kicker, parola per parola, marquee)
- [x] Almeno una sezione pinned (notte, luogo)
- [x] Illuminazione dinamica e profondità (key/rim/low animate per capitolo, env map procedurale)
- [x] Effetti particellari (pesce, laser, stelle, mare)
- [x] Microinterazioni (cursore oro con etichetta, bottoni magnetici, hover a riempimento, pesce che segue mouse o tocco)
- [x] Fallback senza WebGL (pesce del logo statico), `prefers-reduced-motion` (niente smooth scroll, video sul poster, pesce fermo)
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: wip (concept completo, da pubblicare a cura del coordinatore).
- URL: —
- Test: `scripts/test-sites.mjs` PASS (0 errori, 0 404). Perf (`scripts/perf.mjs`, SwiftShader): desktop 35,7 fps, p95 66,7 ms,
  seek medio 25 ms; mobile 53,8 fps, p95 33,3 ms, seek 9,4 ms (riferimento rockburger desktop: 12,6 fps, p95 233 ms).
- Autovalutazione: vedi report finale dell'agente.

- Online: https://cavoparadiso-3d-concept.netlify.app (test remoto PASS, 05/12/2026)
