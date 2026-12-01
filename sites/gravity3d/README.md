# GRAVITY — Zero-G Showroom

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).
> Brand immaginario, come la collezione Immersive-10 (`docs/IMMERSIVE-10.md`): CTA a `<dialog>` concept, nota "brand immaginario" nel footer.

## Prompt del progetto

> Allora, nello stesso modo che hai creato questi, mi servirebbe crearne altri... diciamo un po' più "effetto wow". Quindi mi servirebbe: uno sul sneakers, quindi già l'avevi creato, però soprattutto in 3D. Senza magari con smontaggio, ma in realtà con movimento di camera che possa essere effetto wow, o magari con diverse paia di scarpe che si muovono all'interno di uno spazio, dove c'è la possibilità anche di muoversi in 3D. Quindi di far girare le scarpe. Quindi ci serve una hero con 4-5 paia di scarpe fatti bene, magari proprio Nike, o 5 modelli diversi, vedi tu.

## Decisioni sul prompt

- **Niente Nike**: è un marchio reale; la repo vieta dati e loghi di brand reali e un sito che imita Nike sarebbe
  un'impersonificazione. Si usa il brand immaginario **GRAVITY** (già presente in `sites/gravity/`, concept
  "Defy Physics") con **5 modelli originali** disegnati per questo sito, senza loghi.
- **Niente smontaggio**: diversamente da `sites/gravity/`, la scarpa resta intera. Il "wow" sta nei movimenti di
  camera e nella possibilità di muoversi nello spazio e girare le scarpe.
- **Modelli 3D veri** (GLB con materiali PBR), non procedurali: immagine di riferimento GPT Image 2.6 Flare →
  modello 3D Tripo H3.1 su Higgsfield → ottimizzazione con `gltf-transform` (texture WebP, compressione meshopt).
- **Video**: PROMPT-BASE chiede almeno un video scroll-driven; qui è un intermezzo secondario (macro dei materiali),
  il protagonista resta il 3D in tempo reale.

## Dati del progetto

- **Brand**: GRAVITY — brand immaginario di sneaker. **Nomi, modelli e dati sono di fantasia.**
- **Settore** (`sector` in `sites.json`): `fashion`
- **Sito ufficiale**: nessuno (brand immaginario).
- **Pubblico / obiettivo**: sneakerhead e pubblico sportivo-tech; far esplorare la collezione come in uno showroom a gravità zero.
- **Materiali**: generati con Higgsfield. Riferimenti in `raw/sneakers/` (non versionati), modelli in `sites/gravity3d/models/`.
- **Informazioni verificate**: non applicabile. Vietato inventare prezzi, clienti reali, premi, certificazioni, risultati.

### I 5 modelli (nomi di fantasia)

| # | Nome | Tipo | Materiali | Riferimento Higgsfield | Modello 3D |
|---|---|---|---|---|---|
| 1 | G-0 ORBIT | runner sperimentale | maglia ice-white, gabbia cobalto lucida, intersuola lattice con accento infrarosso | `2f7c92c8` | `48de6d95` |
| 2 | G-1 PULSE | basket high-top | pelle nera martellata, tallone e striscia infrarossi, suola fumé traslucida | `2643a054` | `255d6c0f` |
| 3 | G-2 DRIFT | runner retrò chunky | suede crema, mesh grigia, nabuk sabbia, intersuola a onde | `792791ad` | `d2efef01` |
| 4 | G-3 TERRA | trail | ripstop oliva, lacci a levetta volt, suola a tasselli | `957db66c` | `b50d726b` |
| 5 | G-4 HALO | court minimal | pelle bianca, punta forata, suola ghiaccio traslucida | `017b86b2` | `3cd1f99e` |

## Concept

- **Idea portante**: uno showroom a gravità zero. Cinque sneaker sospese nel buio come una costellazione; lo scroll
  è la macchina da presa che vola fra loro, e in ogni momento si può prendere una scarpa e girarla.
- **Prodotto eroe**: le 5 sneaker GLB, illuminate con environment PBR, rim light colorata per modello e ombre morbide.
- **Processo raccontato dallo scroll**: costellazione → volo verso ciascun modello (5 capitoli con movimenti di camera
  diversi: dolly-in, orbita, crane, rollio, passaggio radente) → intermezzo video dei materiali → line-up finale
  in cui si sceglie la propria scarpa.
- **Interazione 3D**: trascinare per ruotare la scena / la scarpa; click o tap su una scarpa = la camera vola
  in modalità "ispeziona" (rotazione libera 360°, zoom limitato, Esc o "Chiudi" per tornare); variante touch e tastiera.
- **Particelle**: pulviscolo in gravità zero che reagisce al puntatore; scie luminose durante i passaggi veloci.
- **Palette e font**: void navy `#050A1F` · cobalt `#1E3CFF` · ice `#EEF3FF` · infrared `#FF4D1A` (coerente con GRAVITY);
  ogni modello porta il suo colore d'accento nella luce. Font: scelta dello sviluppatore, display largo + mono.
- **Call to action**: sì, "Pre-ordina il drop" (nav e finale) → `<dialog>` concept senza form.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`), 12 s, `generate_audio: false`, massimo 30 crediti.
- **Una sola clip**, intermezzo "Materiali" fra il capitolo 5 e il line-up finale, scrubbata dallo scroll in una sezione pinned.
- **Scena**: la G-0 ORBIT (stessa scarpa del modello 3D, riferimento immagine `2f7c92c8`) sospesa nella camera a gravità
  zero blu notte. Macro continua: la camera parte radente sulle fibre della maglia ice-white, scorre lungo la gabbia
  cobalto lucida, scende nel lattice dell'intersuola che brilla infrarosso dall'interno, poi arretra fino a mostrare la
  scarpa intera che ruota lenta. **Niente smontaggio**, la scarpa resta intera.
- **Keyframe**: start frame `gpt_image_2_6_flare` 16:9 con il riferimento `2f7c92c8` in `image_references`.
- **File attesi** in `sites/gravity3d/media/`: `lab.mp4`, `lab-mobile.mp4`, `lab-poster.jpg`, `lab-mobile-poster.jpg`.
- **Piano sequenza**, nessun testo nei frame, verifica con `scripts/check-video.sh`.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| `lab` (job `656671bd-0530-4c38-b029-6780030da603`, `magi_2`, 1080p, 1° tentativo) | Materiali G-0 ORBIT: macro radente sulla maglia → gabbia cobalto → lattice infrarosso → arretra alla scarpa intera che ruota lenta | piano sequenza, camera che scivola sulle fibre, segue la gabbia, scende nell'intersuola che brilla, poi arretra senza fermarsi; scarpa intera e invariata; camera a gravità zero blu notte, key cobalto da sinistra, rim infrarosso, pulviscolo; nessun testo/logo | 12,24 s (finale 12,25 s, 24 fps) | 30 video + 6,75 keyframe | OK: 0 tagli, 0 salti, 0 dissolvenze; contact sheet e controllo fitto 7-10 s senza fantasmi, scarpa fedele, nessun testo | `media/lab.mp4` 1280×720 all-intra 5,0 MB · `media/lab-mobile.mp4` 720×406 all-intra 2,1 MB · `media/lab-poster.jpg` 1280×720 78 KB · `media/lab-mobile-poster.jpg` 720×406 37 KB |

Dettagli di generazione:
- **Keyframe** (`gpt_image_2_6_flare`, high, 2k, 16:9, `image_references` = `2f7c92c8`): scarpa intera nella camera blu notte
  `95c35800-d44c-4b34-9752-866065caece4`; macro avampiede con la stessa luce `699d9629-a00d-4dd5-acd4-5548ecb9ea5c`
  (riferimenti: `95c35800` + `2f7c92c8`); una prima macro `26410375-b6aa-4da3-83ac-9909c4f7b328` scartata perché
  specchiata rispetto all'inquadratura finale (punta a sinistra). Originali in `raw/gravity3d/lab-*-key*.png`.
- **Video**: inviati `699d9629` come `start_image` e `95c35800` come `end_image`, ma il job li ha registrati come
  `reference_images`. Il primo fotogramma è quindi una macro radente sulle fibre generata dal modello, non il keyframe;
  il finale coincide con il design di riferimento (vedi `raw/gravity3d/check-src/lab-src-last.jpg`). Il risultato
  corrisponde alla regia prevista, quindi la clip è stata tenuta.
- **Prompt esatto**: "Single continuous shot, one uninterrupted take. No cuts, no transitions, no dissolves, no crossfades,
  no fades to black, no scene changes. The camera begins extremely close to the exact sneaker from the start frame,
  gliding slowly just above the ice-white engineered knit so the interlaced fibers pass through the focal plane, then
  drifts left along the glossy cobalt-blue sculpted cage, its specular highlights sliding across the curved surface, then
  sinks down to the white lattice midsole where the infrared-orange cells glow brighter from within. Without stopping,
  the camera smoothly pulls back and away, revealing the whole sneaker floating weightless, intact and unchanged, slowly
  rotating in place. The shoe never comes apart and never changes shape, materials or colors. Same location, same lighting
  setup for the whole clip: dark midnight-navy zero-gravity chamber, cool cobalt-blue key light from the upper left, warm
  infrared-orange rim light from behind, light haze, fine dust particles drifting slowly. Photorealistic, cinematic macro
  product photography, shallow depth of field, smooth constant motion. No text, no letters, no numbers, no captions, no
  logos, no watermark, no signage." (`generate_audio: false`, `enhance_prompt: false`)
- **Tempi utili per lo scrub**: 0-2,5 s maglia; 2,5-6 s gabbia cobalto; 6-8,5 s lattice infrarosso; 8,5-10,5 s arretramento;
  10,5-12,2 s scarpa intera che ruota lenta (ultimo fotogramma: scarpa di 3/4, punta a destra, centrata).
- **Crediti totali**: 36,75 (video 30 + 3 keyframe da 2,25). Nessuna clip rigenerata.
- Sorgente 1920×1080 25 fps in `raw/gravity3d/lab-src.mp4`; versioni GOP pre-intra in `raw/gravity3d/media-gop/`.

## Stato e note

- Stato: in sviluppo.
- URL: —
