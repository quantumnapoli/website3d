# AUREA — Beyond the Ordinary

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità), `docs/BRIEF.md` (regole operative) e
> `docs/IMMERSIVE-10.md` (prompt completo della collezione e differenze: brand immaginari, CTA a `<dialog>`).

## Prompt del progetto

Categoria 2 del prompt "Immersive Web Experiences — Creative Studio" (testo completo in `docs/IMMERSIVE-10.md`):

> 2. AUREA — Immobiliare di lusso
>
> Concept: Beyond the Ordinary
>
> Un'isola rocciosa affacciata sul Mediterraneo. La roccia si trasforma progressivamente in una residenza monumentale dalle forme organiche, con terrazze sospese, piscine a sfioro e grandi superfici vetrate.
>
> La telecamera si avvicina alla struttura, attraversa fluidamente una vetrata, percorre gli interni e raggiunge una terrazza panoramica affacciata sul mare al tramonto.
>
> L'intera esperienza deve sembrare un viaggio dentro un sogno architettonico.

## Dati del progetto

- **Brand**: AUREA — real estate immaginario di residenze d'autore nel Mediterraneo. **Brand immaginario**: nomi, prodotti e dati sono di fantasia.
- **Settore** (`sector` in `sites.json`): `real-estate`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: Clienti privati di altissima fascia: serenità, unicità, sogno. Ritmo lento.
- **Materiali**: generati con Higgsfield in `sites/aurea/media/` (`key-start`, `key-end`, `detail-1`, `detail-2`, `hero.mp4`,
  `hero-mobile.mp4`), originali in `raw/keyframes/`, `raw/details/`, `raw/videos/` (non versionati).
- **Informazioni verificate**: non applicabile. Vietato inventare clienti reali, certificazioni, premi o risultati commerciali.

## Concept

- **Idea portante**: Un viaggio dentro un sogno architettonico: la roccia di un'isola diventa casa e la camera ci entra fino alla terrazza sul tramonto.
- **Prodotto eroe**: Villa organica scolpita nel calcare chiaro, terrazze sospese, piscine a sfioro, grandi vetrate curve.
- **Processo raccontato dallo scroll**: Isola grezza → la roccia fluisce in architettura → la camera attraversa la vetrata → interni → terrazza sul tramonto.
- **Particelle**: Pulviscolo dorato nella luce radente (haze), lento.
- **Morphing / trasformazione**: Shader di transizione organica (noise displacement) tra la roccia grezza (`key-start`) e la villa (`key-end`) in una sezione pinnata; maschere a forma di ciottolo (SVG blob) che si deformano.
- **Palette e font**: limestone `#EFE6D8` · honey `#C9A24A` · deep sea `#0E2A47` · ink `#1B1712` · lavender shadow `#B9A9C9`. Font: **Cormorant Garamond** (300 e italic, display) + **Manrope** (testo).
- **Linguaggio visivo**: Editoriale di lusso: serif sottile e italico molto grande, righe dorate sottili, composizioni asimmetriche e ariose, immagini in maschere organiche, nessun angolo vivo.
- **Navigazione**: Wordmark AUREA centrato con spaziatura ampia; pulsante "Menu" apre un overlay a tutto schermo rivelato da un cerchio che si espande dalla posizione del sole; CTA "Visita privata" a destra.
- **Scena Three.js**: Mare al tramonto in shader (piano d'acqua con onde, riflesso del sole, gradiente cielo) nella sezione "L'orizzonte": lo scroll porta l'ora da golden hour a ora blu, il puntatore sposta il riflesso del sole; più la transizione roccia→villa in WebGL.
- **Effetti GSAP dal catalogo** (`docs/gsap/README.md`): 004 word_reveal (manifesto), 039 3d_card_mouse_follow con variante touch (residenze), 042 z_scroll_gallery (interni), parallax multilivello.
- **Call to action**: Sì: "Prenota una visita privata" (nav e finale), "Scopri le residenze" a metà pagina. `<dialog>` concept.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, 1080p, `generate_audio: false`, 30 crediti.
- **Keyframe**: `gpt_image_2_6_flare` high 2K 16:9 (2,25 crediti l'uno). Prima il frame finale (design del prodotto),
  poi il frame iniziale generato con il finale come `image_references`, per coerenza di prodotto, set e luce.
- **Job Higgsfield**: start `75cf0fb5` · end `220ae0d8` · video `901a19b0`.
- **Piano sequenza**: un'unica ripresa continua da 12 s che copre 0-2 / 2-5 / 5-9 / 9-12 s del prompt, nessun montaggio.
- **Nessun testo nei frame**.

Master video prompt (inglese, inviato a MAGI-2 con start frame + end frame):

```text
Single continuous shot, one uninterrupted 12-second take. No cuts, no transitions, no dissolves, no crossfades, no fades, no scene changes. Photorealistic luxury architectural CGI, high-end commercial film quality, physically based rendering, global illumination, volumetric golden haze. One fluid drone-to-steadicam camera move that never stops. 0-2s: magnetic aerial opening on a rugged pale limestone island in the calm deep-blue Mediterranean at warm golden hour, the camera gliding slowly toward it. 2-5s: as the camera descends and approaches, the raw rock surface flows and reshapes itself like slow liquid stone into sweeping organic architecture: curved terraces peel out of the cliff, infinity pools fill with water, smooth travertine surfaces polish themselves, large curved glass walls grow out of the stone. 5-9s: the camera glides continuously across a terrace and passes straight through a tall open glass wall into the interior, travelling smoothly through a vast curved living space of warm travertine and soft light, reflections sliding on the glass, sun beams moving across the floor. 9-12s: the camera continues forward out onto the suspended panoramic terrace and slows down, revealing the sculpted edge of an infinity pool merging with the sea horizon, the sun setting low and golden over the Mediterranean with a few rocky islets. Dreamlike serenity, slow elegant pace, consistent architecture, realistic water caustics and reflections, smooth continuous motion, temporal consistency, no flickering, no unintended morphing, no random objects. No text, no letters, no logos, no watermark, no people, no boats.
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
| 1 | Hero | 0-600vh pin | video scrub (12 s): isola → villa → interni → terrazza | 4 capitoli in serif italico: L'isola · La pietra diventa casa · Attraversare la luce · La terrazza | maschera organica che si apre |
| 2 | Il sogno | 150vh pin | — | word reveal | cambio colore pieno limestone |
| 3 | Dalla roccia alla casa | 250vh pin | shader morph key-start → key-end | didascalie | zoom-through |
| 4 | Residenze | normale | card 3D tilt con `detail-1/2` | 3 residenze di fantasia | parallax |
| 5 | L'orizzonte | 200vh pin | mare shader, sole interattivo | claim | luce che cala |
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
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL (fallback verificato; fps non misurabili qui, vedi note)
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] `prefers-reduced-motion`
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Regia realizzata

| # | Sezione (`id`) | Scroll | Cosa succede |
|---|---|---|---|
| 0 | loader → hero | — | Il sole del loader si riempie col caricamento reale (font, video, texture), poi diventa un ciottolo SVG che si deforma e si apre sull'isola; il wordmark "Beyond the Ordinary" sale lettera per lettera (< 2 s). |
| 1 | `hero` | 600vh, pin 500vh | Video all-intra in scrub bidirezionale (un seek per frame, mai durante un seek, mai fuori dall'hero; `hero-mobile.mp4` se la viewport è verticale). 4 capitoli in serif italico sincronizzati alle fasi 0-0.17 / 0.17-0.42 / 0.42-0.75 / 0.75-1. Meridiana del sole come indicatore. Parallasse col puntatore su tre piani: pellicola, pulviscolo WebGL, testi. |
| 2 | `sogno` | 260vh, pin | Il calcare sale con un bordo ondulato e copre la pellicola (colore pieno). Manifesto parola per parola (effetto 004), ciottolo con parallasse. |
| 3 | `metamorfosi` | 360vh, pin | Shader: un ciottolo che respira si apre nel calcare, la roccia (`key-start`) fluisce nella villa (`key-end`) con fronte di noise dorato e displacement liquido, poi zoom-through dentro il sole fino al calcare della sezione successiva. Didascalie in tre tempi. |
| 4 | `residenze` | normale | Tre residenze di fantasia in maschere organiche (ciottolo, arco, ovale): card 3D che seguono il puntatore (effetto 039), variante touch (dito + oscillazione con lo scroll), hotspot dorati (hover/tap), parallasse multilivello (parola fantasma, card a velocità diverse). CTA "Scopri le residenze". |
| 5 | `interni` | 420vh, pin | Il fondo scuro si apre con un `clip-path: inset` arrotondato; galleria in profondità (effetto 042) con fotogrammi del piano sequenza in archi. |
| 6 | `orizzonte` | 320vh, pin | Shader mare/cielo/isolotto a risoluzione ridotta: si apre come un cerchio dal sole, lo scroll porta da ora dorata a ora blu (la camera scende verso l'acqua, si accendono le luci della casa sull'isolotto), il puntatore (o il trascinamento su touch) sposta il sole e il suo riflesso. |
| 7 | `visita` | 110vh | Ciottolo con `hero-end` che si allarga, titolo a parole, CTA "Prenota una visita privata". |

- Nav: wordmark centrato spaziato, "Menu" con un piccolo sole che tramonta con la pagina; il menu a tutto schermo si apre
  come un cerchio (`clip-path: circle`) dalla posizione di quel sole, con focus trap, Esc e chiusura sul sole.
  CTA "Visita privata" a destra. Tutte le CTA aprono il `<dialog>` concept (nessun form, nessun dato raccolto).
- WebGL: un solo renderer con render manuale (`stage.setActive(false)`): si disegna solo la scena della sezione visibile
  (hero: pulviscolo; metamorfosi: shader al 72%; orizzonte: shader al 55%), il canvas è `visibility:hidden` altrove.
  Pulviscolo 820 punti desktop, 260 mobile.
- Media derivati (PIL/ffmpeg, nessuna nuova generazione): `interni-1..6.webp` (fotogrammi 4:5 del video originale,
  864×1080), `terrazza.webp` (ritaglio 4:5 a piena risoluzione di `raw/keyframes/aurea-end.png`, 1216×1520).
- Movimento ridotto: niente Lenis, pin, scrub né WebGL; l'hero mostra `hero-end` con i quattro capitoli in sequenza,
  metamorfosi e orizzonte con immagini statiche nei ciottoli, solo dissolvenze brevi. Senza WebGL: stesse immagini statiche.

## Stato e note

- Stato: sviluppato, test locali OK (`test-sites` PASS desktop e mobile, zero errori console, zero 404).
- Verificati con screenshot: hero (scrub avanti/indietro su desktop e mobile), tutte le sezioni a 10/50/90 %,
  intro, menu aperto e salto ai capitoli, dialog (si chiude con Esc), card tilt + hotspot, movimento ridotto, senza WebGL.
- Prestazioni: `perf.mjs` misurato due volte con la macchina satura da altri processi (load average ~36 su 4 core,
  GPU software): 3,9 fps, valori non significativi. Fluidità reale su GPU e su telefono da verificare su hardware.
  Già applicato: shader a risoluzione ridotta, render solo della sezione attiva, video all-intra con un seek per frame,
  nessun `backdrop-filter`, nessun `mix-blend-mode`, animazioni su transform/opacity (clip-path solo circle/inset).
- Il server di test locale deve supportare le richieste Range (lo fanno Netlify e `test-sites`): con
  `python3 -m http.server` Chrome non può fare seek e il video resta sul primo fotogramma.
- URL: https://aurea-immersive-concept.netlify.app

## Autovalutazione (`docs/BRIEF.md` §8)

| Criterio | Voto |
|---|---|
| Impatto visivo | 9 |
| Originalità | 9 |
| Fedeltà al brand (palette, font, linguaggio del README) | 9 |
| Animazioni | 9 |
| Qualità media | 9 |
| Fluidità scroll | 8 (non misurabile qui) |
| Mobile | 9 |
| Prestazioni | 8 (non misurabile qui) |
| Storytelling | 9 |
| Qualità complessiva | 9 |

## Esperienza v2 (loading, musica, HD)

- **Loader "il sole sale"**: avanzamento reale in byte (`preload()` di video hero, poster HD e delle due texture 2688 px dello
  shader); il sole sale lungo un arco dorato dall'orizzonte allo zenit e si riempie, l'arco si traccia dietro di lui, orizzonte e
  riflessi sull'acqua si disegnano, contatore in Cormorant italico, lettere di AUREA che si raccolgono dal centro. Video come URL
  blob (scrub in memoria), texture WebGL dagli stessi blob. Timeout di sicurezza 12 s.
- **Porta d'ingresso** "Entra con musica" / "Entra in silenzio" (pillole ink e outline); **uscita**: i pulsanti e le lettere si
  ritirano, il sole diventa il ciottolo organico che si apre sull'isola, poi titolo, occhiello, quadrante e nav (l'intro della hero
  parte solo dopo l'ingresso). Reduced motion: dissolvenza breve.
- **Musica**: `media/music.mp3` (originale, royalty-free) a volume 0,42; pulsante "Musica" con equalizzatore nella nav accanto a
  "Visita privata" (su mobile cerchio accanto al sole del menu); volume abbassato con il dialog aperto.
- **HD**: `upgradeVideo()` a intro finita (`media/hd/hero.mp4` 1920 / `hero-mobile.mp4` 1080×1440); poster HD; `hd/hero-end.jpg` per
  pellicola, finale e reduced motion; card e ciottoli con `detail-1/2.webp` (1792×2240) e `terrazza.webp` (1216×1520) al posto
  delle versioni 880; interni rigenerati dal video originale (864×1080, prima 576×720); texture dello shader con anisotropia massima
  e mipmap trilineari.
- **Animazioni**: righe dorate degli occhielli che si tracciano, bordo del calcare che ondeggia salendo, maschere delle residenze
  che si aprono dal basso con testi in cascata e hotspot che sbocciano, CTA e nota finale in ingresso.
- Verifica: `test-sites` PASS (desktop e mobile, zero errori); screenshot loader 36 %, porta, uscita, hero, scroll a 6 punti su
  1440×900 e 390×844; audio in riproduzione dopo "Entra con musica", toggle che lo spegne, `video.dataset.hd === '1'`; reduced motion OK.
