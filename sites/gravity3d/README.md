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

## Stato e note

- Stato: in sviluppo.
- URL: —
