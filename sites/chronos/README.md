# CHRONOS — Inside Time

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 8 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 8. CHRONOS — Orologeria
>
> Concept: Inside Time
>
> Un singolo ingranaggio dorato ruota nel buio.
>
> La telecamera entra nel meccanismo e attraversa un universo di ruote dentate, molle, rubini, viti e componenti microscopici.
>
> Centinaia di elementi si assemblano con precisione meccanica, formando un movimento complesso. La cassa si chiude, il quadrante emerge e il vetro si solidifica.
>
> L'orologio completo appare sospeso in un ambiente nero, elegante e senza tempo.

## Dati del progetto

- **Brand**: CHRONOS — manifattura orologiera immaginaria; il calibro scheletrato si chiama C-01. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `watches`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Collezionisti di alta orologeria: precisione, eleganza, tempo.
- **Materiali**: generati con Higgsfield in `sites/chronos/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Dentro il tempo: da un singolo ingranaggio la camera entra nel meccanismo e lo vede assemblarsi fino all'orologio completo.
- **Prodotto eroe**: Orologio in oro champagne con quadrante scheletrato, rubini, cinturino nero.
- **Processo raccontato dallo scroll**: Ingranaggio nel buio → città di ruote, molle, rubini → movimento assemblato → cassa, quadrante, vetro.
- **Particelle**: Microscopiche viti e polvere d'oro che brillano nel buio.
- **Morphing / trasformazione**: Treno di ingranaggi procedurali Three.js (ExtrudeGeometry con denti) che si incastrano e ruotano in sincrono con lo scroll; la cassa si chiude intorno.
- **Palette e font**: black `#000000` · champagne `#CBB28A` · ruby `#9B111E` · smoke `#8A8580` · ivory `#EFE9DE`. Font: **Bellefair** + **Barlow Condensed**.
- **Linguaggio visivo**: Geometria circolare: tacche dei minuti, cerchi concentrici, tutto ruota; precisione millimetrica, molto nero.
- **Navigazione**: Quadrante circolare in basso a destra: le lancette mostrano l'avanzamento della pagina; click apre un menu radiale; CTA "Prenota in boutique" in alto.
- **Scena Three.js**: Meccanismo procedurale: ingranaggi dorati PBR con riflessi, rubini, la camera vola tra le ruote nella sezione pinnata; velocità di rotazione legata alla velocità dello scroll.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 007 rotating_circle_scroll (complicazioni), 044 spotlight_reveal con variante touch (anatomia), 027 random_letter_drop (titoli).
- **Call to action**: Sì: "Prenota un appuntamento in boutique" (nav e finale), "Scopri il calibro" a metà. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `7d342ce7` · end `d8914084` · video v1 `ee3d03d1` (scartato) · v2 `62d351cb`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt della v2 (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Haute horlogerie commercial, photorealistic CGI extreme macro, physically based metals, warm gold key light and thin rim light in pure black space for the whole clip, controlled shallow depth of field. 0-2s: a single champagne-gold gear wheel with a ruby jewel at its center rotates slowly in the darkness, its polished teeth catching the light; the camera pushes in. 2-5s: the camera travels past the gear into a growing mechanism: more gold wheels, pinions, a spiralling hairspring, ruby jewel bearings and tiny screws float in from the dark and mesh together, the camera gliding between them like through a city of metal. 5-9s: hundreds of microscopic components assemble with perfect mechanical precision into a complex skeleton movement with a beating balance wheel; the camera slowly pulls back as bridges and plates lock in place, every part ticking in rhythm. All bridges, plates and wheels are smooth, polished or circular-brushed and completely blank: no engravings, no stamped numbers, no markings, no inscriptions of any kind. 9-12s: a polished champagne-gold case closes around the movement, the open-worked skeleton dial and slim baton hands settle on top, the sapphire crystal solidifies like liquid glass into a perfect dome, and the complete watch with black alligator strap hangs suspended in pure black, a few tiny screws floating nearby. Elegant, precise, timeless rhythm, smooth continuous camera motion, consistent geometry, no flickering, no random objects. No text, no numerals, no digits, no letters, no engravings, no logo, no brand name, no watermark.
```

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| hero | sequenza completa del concept | vedi sopra | 12,24 s | 30 | v1 SCARTATA: piano sequenza corretto ma numero "45" inciso su un ponte del movimento (testo nel frame). v2 con superfici senza incisioni: nessun taglio, nessun testo: OK | `media/hero.mp4` (16:9, all-intra 1280 px, 24 fps), `media/hero-mobile.mp4` (ritaglio centrale 3:4, 720×960, all-intra) |

- **Integrazione**: scrub di `currentTime` (video all-intra: ogni fotogramma è un keyframe, seek istantaneo in avanti e indietro).
  Su mobile verticale si usa `hero-mobile.mp4`. `prefers-reduced-motion`: niente scrub, si mostra `hero-end.jpg` con il testo.
- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero | 0-500vh pin | video scrub (12 s) | INSIDE TIME, secondi che scorrono | iride circolare |
| 2 | Un secondo | 150vh | polvere d'oro | testo a tacche | — |
| 3 | Il movimento | 350vh pin | ingranaggi Three.js | fasi | rotazione 90° |
| 4 | Complicazioni | 250vh pin | cerchio rotante con `detail-1` | 4 complicazioni | — |
| 5 | Anatomia | normale | `detail-2` con spotlight | scheda calibro di fantasia | — |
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
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL (fallback verificato; fps non verificabili qui: vedi note)
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Regia realizzata

| # | Sezione (`id`) | Cosa succede |
|---|---|---|
| 0 | loader | 60 tacche che si accendono con il caricamento reale (font + buffer del video), poi iride che si chiude. Intro < 2 s: lettere di CHRONOS che cadono in ordine casuale, anello di 120 tacche che si disegna, il video avanza da solo fino a 0,45 s. |
| 1 | `hero` | Pin 450%: `currentTime` del video segue lo scroll avanti e indietro (un seek per frame, mai durante `seeking`, nessun seek a hero superata). 4 fasi di testo sincronizzate (0-0,17 / 0,17-0,42 / 0,42-0,75 / 0,75-1), HUD con tempo interno, righello di tacche e indice di fase. Uscita: iride circolare sull'orologio con anello d'oro, fuori dall'iride compare la polvere d'oro 3D. `hero-mobile.mp4` se la viewport è verticale. |
| 2 | `secondo` | Sticky 150vh: quadrante di 60 tacche con lancetta dei secondi a scatti legata allo scroll, testo "a tacche" (le parole si accendono a ogni scatto), titolo a lettere che cadono (027). Dietro: polvere d'oro e viti microscopiche Three.js, la camera vola in avanti. Uscita: il quadrante ruota di 90°. |
| 3 | `movimento` | Pin 300%: treno di 7 ingranaggi procedurali (ExtrudeGeometry con denti, razze scheletrate, pignoni), rapporti reali fra i denti e scatto dello scappamento (tutto il treno avanza a scatti, il bilanciere con spirale oscilla a ogni scatto). Ingresso con rollio di 90° della camera e titolo che ruota. Assemblaggio (morphing esploso → montato), camera su CatmullRom fra le ruote, luce key che gira, rubino che pulsa a ogni battito. Finale: la cassa si chiude in due metà, il quadrante emerge, il vetro si solidifica, le lancette segnano l'ora reale. Velocità legata allo scroll (anche all'indietro) + corona da trascinare per "caricare" il movimento (pointer, touch, tastiera). |
| 4 | `complicazioni` | Pin 200%: l'iride si apre dal centro dell'orologio 3D (zoom-through nel vetro), 4 lenti circolari su un cerchio di tacche che ruota con soste (007), testo e contatore I-IV. Ritagli locali di `detail-1` (`media/cx-*.webp`). |
| 5 | `anatomia` | Riflettore (044) su `detail-2`: segue il mouse; su touch tocchi un punto o lo lasci percorrere i 5 hotspot con lo scroll. Hotspot accessibili da tastiera, scheda calibro di fantasia dichiarata. |
| 6 | `boutique` | `hero-end.jpg` che si apre da una tendina `inset` arrotondata, anelli di tacche, CTA "Prenota un appuntamento in boutique", "Scopri il calibro C-01", "Riavvolgi il tempo" (torna su in 4 s: il video si riavvolge). |

Navigazione: quadrante fisso in basso a destra (lancetta delle ore = pagina, dei minuti = sezione, secondi rossi = ora reale,
numero romano della sezione), click/tap → menu radiale a mezzo quadrante con lancetta che punta la voce (iride dal pulsante,
Esc, frecce, focus intrappolato). CTA "Prenota in boutique" fissa in alto. Tutte le CTA aprono il `<dialog>` concept.

## Stato e note

- Stato: **sviluppato, test locali OK** (`test-sites` PASS desktop e mobile, zero errori in console, zero 404).
- URL: https://chronos-immersive-concept.netlify.app
- Verificato con Playwright: scrub del video avanti/indietro, menu radiale (focus, Esc, link), dialog (focus su "Ho capito",
  Esc, focus restituito), `prefers-reduced-motion` (niente pin/scrub, `hero-end.jpg` con testo, 3D statico a orologio chiuso,
  complicazioni in griglia), senza WebGL (`--disable-3d-apis`: immagine `key-end` al posto della scena, nessun errore).
- Server di prova: serve il supporto ai Range HTTP (come Netlify). Con `python3 -m http.server` il video **non** fa seek
  (resta a 0): per gli screenshot ho usato un server Node con Range sulla porta 5108.
- Prestazioni (`scripts/perf.mjs`, SwiftShader, macchina condivisa con load average 13-21 su 4 core): ~4 fps nello scroll
  completo. Misure per sezione: hero (video) ~58 fps, anatomia ~60 fps, movimento 3D ~2 fps. Per confronto un singolo cubo
  illuminato a tutto schermo nello stesso ambiente fa ~16 fps: il collo è il rendering software, la scena è leggera
  (~59k triangoli, 54 draw call, DPR max 1,25, particelle mobile 1/3). Fluidità reale su GPU **non verificata** qui.
- Ottimizzazioni: 3D acceso solo fra la fine della hero e l'apertura delle complicazioni (`setActive` + `visibility`),
  nessun calcolo nel frame quando è spento, nessun `backdrop-filter`, `mix-blend-mode` assente, animazioni solo transform/opacity
  (clip-path solo circle/inset), immagini webp lazy sotto la piega.
- Media derivati aggiunti: `media/cx-1..4.webp` (ritagli 640 px di `detail-1`, 50-100 KB).
- Autovalutazione (1-10, criteri `docs/BRIEF.md` §8): impatto visivo 9 · originalità 9 · fedeltà al brand 9 · animazioni 9 ·
  qualità media 9 · fluidità scroll 7 (non misurabile su GPU reale qui) · mobile 8 · prestazioni 7 · storytelling 9 ·
  qualità complessiva 9.

## Esperienza v2 (loading, musica, HD)

- **Loading "la carica"**: avanzamento reale in byte con `preload()` (video hero leggero, poster HD, font): le 60 tacche
  si accendono, la riserva di marcia si riempie, la corona dentata gira con la carica, i piccoli secondi a ore 6 battono a
  4 Hz (8 passi al secondo), il nome CHRONOS cade lettera per lettera, fasi "Carica del movimento → Regolazione · 4 Hz →
  Messa all'ora → Pronto", registro con la percentuale di ogni file. Il video riceve l'URL blob. Timeout di sicurezza 12 s.
- **Porta d'ingresso** (`enterGate`) e **uscita coreografata**: la corona fa un giro rapido, le tacche si spengono in
  sequenza, il quadrante ruota e si ingrandisce mentre l'iride si chiude sull'ingranaggio della hero; solo dopo partono
  wordmark, tacche della hero, HUD, testata e quadrante di navigazione. Movimento ridotto: dissolvenza breve.
- **Musica**: `media/music.mp3` a volume 0,45; pulsante "Musica" nella testata (desktop) e piccolo quadrante nero in basso a
  sinistra su mobile (HUD e corona spostati di conseguenza); `duck` mentre il dialog è aperto.
- **HD**: `upgradeVideo()` dopo l'ingresso (`media/hd/hero.mp4` / `hero-mobile.mp4`), poster HD, `hd/hero-end.jpg` nel finale e
  nel movimento ridotto; lenti delle complicazioni `cx-1..4.webp` rigenerate da `raw/details/chronos-detail-1.png` alla
  risoluzione nativa del ritaglio (640-896 px, q 92, prima 640 px ricompressi). Scena 3D procedurale, nessuna texture immagine.
- **Animazioni**: titoli delle fasi hero e dei passi del movimento a maschera parola per parola (scrub), etichette che scattano
  lettera per lettera come la lancetta dei secondi, iride che apre l'anatomia, lead per parole, info delle complicazioni.
- **Correzioni**: velo sfumato sotto la testata; i testi del movimento si spengono a fine pin (prima salivano sopra il
  marchio); con movimento ridotto su mobile il testo della fase III non si sovrappone più al wordmark.
- **Verifica**: `test-sites` PASS; Playwright desktop e mobile (loader al 40% con rete rallentata, porta d'ingresso, audio
  attivo dopo il click e spento dal toggle, `video.dataset.hd === '1'`, 8 punti di scroll), movimento ridotto.
