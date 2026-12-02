# FORMA — Space Becomes Art

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 9 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 9. FORMA — Arredamento e design
>
> Concept: Space Becomes Art
>
> Uno spazio architettonico completamente vuoto, bianco e infinito.
>
> Dal pavimento emergono forme geometriche che si trasformano in materiali naturali: marmo, legno, tessuti, metallo e vetro.
>
> Gli elementi si modellano nello spazio dando vita a poltrone, tavoli, lampade e complementi di design.
>
> L'ambiente si costruisce intorno alla telecamera fino a diventare un interno architettonico straordinario, caldo e sofisticato.

## Dati del progetto

- **Brand**: FORMA — brand immaginario di arredamento e design d'interni. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `design`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Architetti, interior designer, privati: materia, calore, eleganza.
- **Materiali**: generati con Higgsfield in `sites/forma/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Lo spazio diventa arte: un vuoto bianco infinito si riempie di forme che diventano materia e poi arredi, fino a un interno caldo.
- **Prodotto eroe**: Poltrona in bouclé caramello e rovere, tavolo monolite in travertino, lampada in bronzo con globo di vetro, nicchia in terracotta.
- **Processo raccontato dallo scroll**: Spazio bianco → forme geometriche → materiali (marmo, legno, tessuto, metallo, vetro) → arredi → interno completo.
- **Particelle**: Pulviscolo nella luce del pomeriggio (pochissimo, il sito è chiaro).
- **Morphing / trasformazione**: Primitive bianche Three.js (cubo, cilindro, sfera) che si trasformano in silhouette di arredi e cambiano materiale (texture canvas procedurali: venature, venatura del legno, bouclé, bronzo).
- **Palette e font**: warm white `#F5F1EA` · travertine `#D9CBB4` · oak `#A8794B` · caramel `#B97A4A` · terracotta `#C4623F` · ink `#24201C`. Font: **Familjen Grotesk** + **Newsreader** (italic). Unico sito chiaro della collezione.
- **Linguaggio visivo**: Galleria d'arte: griglia architettonica, molto bianco, immagini in maschere ad arco, campioni di materiale circolari.
- **Navigazione**: Barra sottile in alto con 5 pallini-materiale che indicano la sezione; CTA "Prenota una consulenza".
- **Scena Three.js**: Stanza bianca con primitive che si trasformano; configuratore interattivo: si sceglie il materiale della poltrona e del tavolo (click/tap) e la scena cambia in tempo reale con camera in dolly.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 001 card_stack (collezione), 043 fan_card_scroll (materiali), 005 staggered_word_reveal.
- **Call to action**: Sì: "Prenota una consulenza in showroom" (nav e finale), "Esplora la collezione" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `53f8ed92` · end `631a684e` · video `3348704e`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Photorealistic architectural interior CGI, high-end editorial quality, global illumination, soft volumetric daylight. The camera performs one slow constant dolly forward with a gentle crane down, always facing the same tall arched opening. 0-2s: an infinite pure white architectural space, seamless white walls and floor, soft daylight through the arch; three white geometric primitives (cube, cylinder, sphere) rest on the floor; silence. 2-5s: more white geometric forms rise smoothly out of the white floor; their surfaces physically transform into natural materials: veins of travertine marble spread across a cylinder, oak grain grows across slabs, caramel boucle fabric swells over a block, brushed bronze and smoked glass condense on thin shapes. 5-9s: the materials sculpt themselves in space into design furniture: a sculptural lounge chair in caramel boucle with an oak frame, a low monolithic travertine table, a slim bronze floor lamp with a glass globe, a smoked glass vase; a sand-colored wool rug unrolls on an oak floor that spreads across the room; a warm terracotta niche carves itself into the wall. 9-12s: the space completes around the camera into a warm, sophisticated architectural interior with curved warm-white plaster walls, afternoon sunlight beams and an olive branch in the vase. Calm, refined pace, smooth continuous motion, realistic materials, consistent geometry, no flickering, no random objects. No text, no letters, no logos, no watermark, no people.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | OK, nessun taglio né dissolvenza | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-500vh pin | video scrub (12 s) | SPACE BECOMES ART, nomi dei materiali che compaiono | arco che si apre |
| 2 | Vuoto | 150vh | — | staggered reveal | — |
| 3 | Materia | 350vh pin | Three.js primitive → arredi | Marmo · Legno · Tessuto · Metallo · Vetro | colore pieno per materiale |
| 4 | Collezione | card stack | `detail-1`, key-end | 4 pezzi di fantasia | — |
| 5 | Configuratore | normale | 3D interattivo | campioni | — |
| 6 | Finale | 100vh | `hero-end.jpg` | CTA | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore)
- [x] Sezione prodotto interattiva
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL — fallback senza WebGL verificato;
      60 fps non misurabili qui (GPU software su macchina condivisa e carica): vedi "Prestazioni"
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Come è costruito

File: `index.html`, `style.css`, `main.js` (regia), `scene.js` (stanza Three.js), `textures.js` (texture procedurali canvas).
Derivati locali in `media/` creati con PIL: `card-nido.webp`, `crop-table.webp`, `crop-lamp.webp`, `crop-niche.webp`
(ritagli di `key-end`), `detail-2-sm.webp`, `key-start-sm.webp`.

1. **Loader**: arco che si riempie di terracotta con il progresso reale (font, video, poster, compilazione shader).
2. **Hero** (pin 550vh): il video entra in una **maschera ad arco** (clip-path `inset … round`) che si apre a tutto schermo
   con lo scroll e alla fine si richiude in un "quadro" con la targhetta da galleria (*Stanza n.1*). Scrub di `currentTime`
   (un seek per frame, mai durante `seeking`, solo con la sezione a schermo), `hero-mobile.mp4` se verticale.
   Testi sulle 4 fasi (0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1), timecode del piano sequenza, **etichette dei materiali
   agganciate agli oggetti del video** (Travertino, Rovere, Bronzo, Bouclé, Vetro fumé, Terracotta) con mappatura
   `object-fit: cover` anche sul ritaglio mobile. Parallax col puntatore su 3 piani (video, testi, etichette).
3. **Vuoto** (005 staggered word reveal, pin): manifesto che entra parola per parola; arco con `key-start`, campioni
   circolari fluttuanti (parallax scroll + puntatore).
4. **Materia** (pin 350vh, Three.js): stanza bianca con finestra ad arco, nicchia scavata, ombre, pulviscolo.
   Ogni capitolo si apre con una **tavola a colore pieno** del materiale (wipe verticale), poi la trasformazione:
   cilindro che si vena di travertino e si allarga nel tavolo *Soglia*; cubo che diventa rovere e si apre nel telaio;
   cuscini in bouclé che si gonfiano e si arrotondano (**morph target** box → cuscino); stelo di bronzo che cresce
   (draw range del tubo) nella lampada *Meridiana*; sfera che diventa vetro fumé e vola a fare da globo, lampada che si
   accende, pavimento che diventa rovere dalla parete verso la camera, nicchia terracotta, tappeto che si srotola.
   Il cambio di materia è uno shader di "rivelazione" (la materia sale dal basso con un bordo irregolare).
   Camera in dolly/crane per capitolo, luce del sole che si scalda, pointer parallax sulla camera.
5. **Campionario** (043 fan card scroll): ventaglio di cinque campioni ad arco con le stesse texture procedurali della
   scena; hover isola un campione, su touch il tap; descrizione in `aria-live`.
6. **Collezione** (001 card stack): binario orizzontale pinnato di card ad arco (*Nido*, *Soglia*, *Meridiana*,
   *Anfora*, misure dichiarate "di concept"), rotazioni sfalsate, immagine con parallax interno, tilt col puntatore,
   CTA a metà "Esplora la collezione".
7. **Configuratore**: la stessa scena 3D; si sceglie il pezzo (Poltrona / Tavolo) e uno dei cinque materiali; il nuovo
   materiale sale con lo shader di rivelazione, la camera fa dolly sul pezzo scelto; trascinamento (mouse e swipe
   orizzontale con `touch-action: pan-y`) per girare intorno. Tastiera: frecce su tab e campioni.
8. **Finale**: arco che si apre su `hero-end.jpg`, CTA "Prenota una consulenza in showroom".
- **Navigazione**: barra sottile con 5 pallini-materiale (texture vere) che indicano la sezione, barra di progresso, CTA.
- **CTA**: tutte aprono il `<dialog>` concept (focus su "Ho capito", Esc, click fuori, ritorno del focus). Il dialog si
  anima in CSS: GSAP, misurandolo, lo sposterebbe fuori dal top layer e perderebbe lo stato modale.
- **Fluidità**: il 3D si renderizza solo con Materia o Configuratore a schermo e, da fermo, un frame su tre; ombre
  ricalcolate solo quando la scena cambia; pareti in Lambert, IBL solo sugli arredi; risoluzione adattiva (scende fino
  a 0.5× se i frame superano ~45 ms); nessun `backdrop-filter`, `mix-blend-mode` solo sul cursore di base non usato.
- **Reduced motion**: niente pin/scrub, `hero-end.jpg` con wordmark, capitoli in griglia, 3D statico nello stato finale.
- **Senza WebGL**: `noWebGLFallback()`, `key-end` dietro i capitoli e `card-nido` nel configuratore (verificato).

## Stato e note

- Stato: **sviluppato, test locali OK**.
- `scripts/test-sites.mjs --only=forma`: PASS, 0 errori console, 0 risposte 404, 40 ScrollTrigger, video pronti
  (desktop `hero.mp4`, mobile `hero-mobile.mp4`).
- Screenshot desktop (1440×900) e mobile (390×844) controllati sezione per sezione, più i capitoli di Materia uno per uno,
  reduced motion e senza WebGL (0 errori in entrambi).
- Nota per i test locali: `python3 -m http.server` non supporta le richieste Range, quindi Chrome non può fare seek del
  video (resta fermo a 0 s). Netlify e il server di `scripts/test-sites.mjs`/`perf.mjs` le supportano.
- **Prestazioni** (`scripts/perf.mjs`, SwiftShader su macchina con load average 13-38 per i siti in parallelo, valori
  molto pessimistici): desktop 9.5 fps, mobile 22.9 fps, seek medio 56.6 ms / 16.3 ms. Nelle stesse condizioni NOIR 27
  misura 8.1 / 19 fps. Il costo è nella scena 3D a schermo pieno (rasterizzazione software); su GPU reale la scena
  è leggera (26 draw call, 18k triangoli). Fluidità su hardware reale da confermare.
- Peso della pagina (desktop): ~5 MB (video hero 4,2 MB, immagini webp ≤ 160 KB l'una).
- Limite del video: tra 5 e 6 s MAGI-2 rende il bouclé "peloso" mentre si forma; è parte della trasformazione e
  dura un attimo, non è stato rigenerato (budget gestito dal coordinatore).
- URL: https://forma-immersive-concept.netlify.app

### Autovalutazione (criteri `docs/BRIEF.md` §8)

| Criterio | Voto |
|---|---|
| Impatto visivo | 9 |
| Originalità | 9 |
| Fedeltà al brand | 9 |
| Animazioni | 9 |
| Qualità media | 9 |
| Fluidità scroll | 8 (non misurabile su GPU reale qui) |
| Mobile | 9 |
| Prestazioni | 8 |
| Storytelling | 9 |
| Qualità complessiva | 9 |

## Esperienza v2 (loading, musica, HD)

- **Loading "la stanza si compone"**: avanzamento reale in byte con `preload()` (video hero leggero, poster HD, font): la
  griglia della galleria si traccia, l'arco si disegna e si riempie di luce con un raggio obliquo che lo attraversa, il nome
  FORMA sale lettera per lettera, i cinque campioni di materia (texture procedurali del sito) arrivano uno alla volta, fasi
  "Il vuoto → La forma → La materia → Lo spazio → La stanza è pronta", registro con la percentuale di ogni file.
  Il video riceve l'URL blob (lo script inline non imposta più `src`, solo poster HD e `data-src`/`data-hd-src`).
  Timeout di sicurezza 12 s.
- **Porta d'ingresso** (`enterGate`) e **uscita coreografata**: nome e campioni escono, l'arco si alza e si dissolve, la
  griglia si ritira, il sipario sale con un bordo ellittico mentre l'arco della hero si apre e il wordmark entra. Movimento
  ridotto: dissolvenza breve, nessun video.
- **Musica**: `media/music.mp3` a volume 0,45; pulsante "Musica" nella barra (desktop, accanto alla CTA) e piccolo
  campione tondo in basso a sinistra su mobile (il testo d'apertura della hero e la nota finale gli lasciano spazio);
  `duck` mentre il dialog è aperto.
- **HD**: `upgradeVideo()` dopo l'ingresso (`media/hd/hero.mp4` / `hero-mobile.mp4`), poster HD, `hd/hero-end.jpg` per la
  hero statica e il finale, `key-start.webp` e `detail-2.webp` a piena risoluzione (prima le versioni `-sm`), `card-nido.webp`
  dall'originale 1792×2240, ritagli `crop-lamp/niche/table.webp` rigenerati da `raw/keyframes/forma-end.png` alla risoluzione
  nativa (q 92). Scena Three.js: anisotropia massima disponibile (prima limitata a 8), texture SRGB con mipmap.
- **Animazioni**: etichette delle sezioni lettera per lettera, l'arco della figura del campionario si apre dal basso con la
  didascalia, titolo della materia a maschera parola per parola (catalogo `docs/gsap`: split text, clip reveal).
- **Verifica**: `test-sites` PASS; Playwright desktop e mobile (loader al 40% con rete rallentata, porta d'ingresso, audio
  attivo dopo il click e spento dal toggle, `video.dataset.hd === '1'`, 8 punti di scroll), movimento ridotto.
