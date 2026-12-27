# Napoli, sedici secondi in discesa

Ripresa di 16 secondi in Three.js: un longboard scende una strada bagnata di Napoli, inventata, con il Vesuvio di fronte.
È un'unica inquadratura calcolata nel browser, non un sito a scorrimento.

## Prompt del progetto

Richiesta iniziale, ambientata a Bo-Kaap (Cape Town):

> build a 16 second skateboarding shot in Three.js that looks like real footage, not a low poly demo.
>
> the street: a steep hill in Bo-Kaap, Cape Town, running straight down to the harbor. two-storey houses on both sides painted in bright pink, yellow, mint and lilac, flat roofs, small balconies, wooden doors, potted plants on the steps. power lines crossing above the road, wooden poles, a few parked old cars and a white minibus. Table Mountain rises behind the houses, the ocean and the city sit at the bottom of the hill.
>
> the ground: wet asphalt after rain with puddles that reflect the houses and the sky, cracks, loose gravel near the curb. use PBR materials with real roughness and normal maps on every surface.
>
> the skater: a rider in a red hoodie, black backpack, dark jeans and a white helmet, crouched low on a longboard. animate a real riding pose, small balance shifts, one foot push at the start, slight carve left and right on the way down.
>
> life in the scene: a flock of pigeons on the road that bursts into the air as he passes, laundry hanging on a balcony, a few people sitting on the steps.
>
> the camera: follow cam behind and slightly above him, moving at his speed, light shake on the rough parts, the horizon tilting a little in the carves.
>
> the light: late afternoon sun low on the right, long warm shadows, soft haze over the harbor. use an HDRI sky, real-time shadows, screen-space reflections on the wet road, bloom on the sun glints, filmic tone mapping and subtle motion blur.
>
> before adding anything new, check every frame at full resolution and fix anything that looks flat, plastic or like a toy.

Cambio di ambientazione, arrivato a lavoro in corso:

> ma possiamo fare che sta scendendo a Napoli ? in una strada inventata e con il vesuvio di fronte?

La seconda richiesta sostituisce solo il luogo. Restano validi asfalto bagnato, rider, piccioni, panni, persone sui
gradini, camera e luce. La versione di Bo-Kaap è nella storia di git, commit `2b63173`, cartella `sites/bokaap`.

| Bo-Kaap | Napoli |
|---|---|
| case a due piani rosa, gialle, menta e lilla | palazzi da due a quattro piani ocra, rosso pompeiano, crema, salmone, giallo |
| porte in legno, vasi sui gradini | portoni ad arco in piperno, bassi, saracinesche, edicole votive, vasi e sedie davanti ai bassi |
| pali di legno e linee elettriche | cavi tra i palazzi e lampade stradali sospese |
| Table Mountain dietro le case | Vesuvio di fronte: Gran Cono, sella e cresta del Monte Somma |
| città e oceano | chiese con la cupola maiolicata, porto, castello di tufo, traghetti, golfo, paesi vesuviani |

## Dati del progetto

- **Brand**: nessuno (scena dimostrativa)
- **Settore** (`sector` in `sites.json`): `lab`
- **Materiali forniti**: nessuno
- **Deroghe alle regole generali**: il prompt chiede una ripresa in Three.js di durata fissa, quindi niente video
  Higgsfield, niente scroll storytelling, GSAP, sezioni pinnate né call to action.
- **Luoghi**: la strada è inventata, come chiede il prompt. Lo sono anche palazzi, chiese, castello e porto: ricordano
  Napoli ma non riproducono edifici reali. Nessuna insegna, targa o marchio.
- **Vesuvio**: profilo ricostruito con proporzioni vicine al vero (cono a circa 1.280 m, Somma a circa 1.130 m), ma
  avvicinato rispetto alla distanza reale, come farebbe un teleobiettivo.
- **Ora del giorno**: da Napoli il Vesuvio sta a est-sud-est, quindi un sole basso da quella parte è quello del mattino.
  La luce resta quella chiesta dal prompt: bassa, calda, da destra.

## Come è fatto

| Richiesta | Dove | Come |
|---|---|---|
| Palazzi, portoni, balconi, persiane, bassi, vicoli, giardini, cavi | `tools/street.py`, `tools/props.py` | geometria generata in Blender; cornici, infissi, stecche delle persiane, ringhiere, gradini e interno dei bassi aperti sono modellati, non dipinti |
| Vesuvio, città, porto, golfo | `tools/vesuvio.py`, `tools/city.py` | vulcano modellato e reso in panorama, città e porto in geometria, mare nello shader |
| Intonaci scrostati, muri di tufo | `surface()` in `js/glsl.js` | distacchi, bordi, colature e umidità alla base, calcolati per ogni parete |
| Asfalto bagnato, pozzanghere, crepe, ghiaia | `tools/textures.py`, `road()` in `js/glsl.js` | mappe normale/rugosità procedurali; la quota dell'acqua decide film umido e pozza |
| Rider, persone, auto, minibus | `tools/prep_assets.py` | modelli 3D generati con Higgsfield, poi ripuliti, scalati e con vetri separati |
| Posa, spinta, carve, camera | `js/motion.js` | cinematica inversa su scheletro, traiettoria e camera calcolate dal tempo |
| Piccioni, sguardi, bucato | `js/vita.js`, `js/glsl.js` | 40 piccioni che beccano, camminano e si alzano al passaggio |
| Cielo HDRI | `tools/sky.py` | cielo HDR calcolato (Nishita) con nuvole, usato per luce e riflessi: **non** è una fotografia |
| Luce | `tools/bake.py`, `js/ripresa.js` | sole con ombre in tempo reale a penombra variabile; rimbalzi precalcolati per vertice; 14 panorami di riflesso |
| Riflessi a schermo, bloom, mosso, tono | `js/glsl.js`, `js/ripresa.js` | SSR sulla strada, antialias temporale, sfocatura 1/110 s, bloom, curva AgX, grana leggera |

Il fotogramma dipende solo dal tempo: la stessa funzione `Ripresa.frame(t, dt)` disegna la pagina e il video.

## Pagina

Online: <https://napoli-in-discesa.netlify.app> (esclusa dai motori di ricerca con `noindex`). Si pubblicano solo `index.html`,
`style.css`, `main.js`, `netlify.toml`, `js/`, `media/` e `_shared/`: `tools/` e questo README restano nella repo.

- Computer: parte in **tempo reale**. Durante il caricamento la pagina misura il costo di un fotogramma e adatta la
  risoluzione; se il dispositivo non regge, mostra la stessa ripresa in video.
- Telefoni e tablet: parte il **video**, il tempo reale resta a un tocco. Fino a 940 px di larghezza arriva
  `media/ripresa-mobile.mp4`, più leggero; su schermi verticali il ritaglio segue il rider nelle curve.
- Parametri utili: `?reale` forza il tempo reale, `?video` forza il video, `?q=alta|media|leggera` fissa la qualità,
  `?guida` apre subito "Guida tu".
- Con "riduci movimento" attivo la ripresa resta ferma finché non si preme play.

## Guida tu

Richiesta del committente (testuale): «Sì, ma io non avevo capito tutto. Mi davi una possibilità di giocarci con questa cosa?
O è possibile anche muoversi?», poi «Aggiungi Guida tu». La ripresa resta com'era; il pulsante "Guida tu" apre la stessa strada
con lo skater guidato da chi guarda.

| | Tastiera e mouse | Telefono e tablet |
|---|---|---|
| Curvare | ← → oppure A D | trascinare il dito nella parte bassa |
| Spingere, poi raccogliersi | ↑ oppure W | pulsante "Spingi" |
| Frenare col piede | ↓ oppure S | pulsante "Frena" |
| Guardarsi intorno | trascinare col mouse | trascinare il dito nella parte alta |
| Pausa, ricomincia, esci | Spazio, R, Esc | pulsanti in basso |

- Il traguardo è a 168 m dalla partenza e ci si ferma intorno ai 183 m; la ripresa ne percorre circa 120. Oltre i 200 m la
  strada è solo fondale. Una discesa dura 18-30 secondi. Il tempo migliore resta nel browser (`localStorage`).
- Quattro auto in seconda fila, presenti solo qui, obbligano a scegliere il lato: senza curvare si sbatte. Dopo un urto si
  riparte poco prima. Il cordolo preso di striscio rallenta, preso di petto ferma.
- I piccioni volano via quando arriva lo skater, in due punti della strada.
- Serve il tempo reale: se il dispositivo non regge, la pagina lo dice e torna al video.
- Con "riduci movimento" la camera non trema e non si inclina.

File: `js/guida.js` (fisica a passo fisso di 240 Hz, urti, camera, auto in seconda fila), `js/partita.js` (comandi e scritte).
`js/motion.js` e `js/vita.js` servono sia alla ripresa sia alla guida.

## Rifare video e dati

```bash
node tools/render.mjs /percorso/fotogrammi
```

```bash
bash tools/video.sh /percorso/fotogrammi
```

Gli script Python in `tools/` richiedono il modulo `bpy` di Blender 5.x e i modelli sorgente, che non sono nella repo
per il peso: i dati già pronti stanno in `media/geo`, `media/img` e `media/tex`.

## Checklist

- [x] 384 fotogrammi (16 s a 24 al secondo, 1920×1080) renderizzati dalla stessa funzione che disegna la pagina.
- [x] Controllo automatico su tutti: nessuno mancante o duplicato, luminosità senza salti, nessuna giunta visibile tra i
      tre processi di render. `scripts/check-video.sh`: un'unica ripresa, nessun taglio.
- [x] Controllo a occhio: provini dell'intera sequenza (un fotogramma ogni 5-7) e 12 fotogrammi del render definitivo a piena
      risoluzione, scelti dove ci sono auto, persone, piccioni, pozze e vani. Gli altri li ha esaminati solo il controllo
      automatico.
- [x] Difetti trovati e corretti: bassi aperti neri e vuoti (ora arredati e illuminati), spallette di porte e portoni
      buie, un cuneo nero sulla soglia dei bassi, ruote tagliate dall'inquadratura, persiane annodate, bordi delle pozze a gradini.
- [x] Pagina provata su computer, telefono verticale e orizzontale, tablet, con movimento ridotto, in tempo reale e con il
      ripiego automatico sul video: nessun errore. `scripts/test-sites.mjs --only=napoli`: PASS.
- [x] Guida tu: la ripresa non è cambiata (posa, camera e piccioni confrontati prima e dopo su 769 istanti, differenza massima
      10⁻¹⁵). Piloti automatici a 60 e 24 fotogrammi al secondo: chi guida bene arriva senza urti, chi va dritto sbatte.
      Tastiera, mouse, dito, urto, arrivo, uscita e rientro provati nella pagina, senza errori.
- [x] Oltre i 128 m, dove la ripresa non arrivava da vicino, corretta la luce di portoni, davanzali e muri di tufo (`tools/pack.py`).
- [x] Fluidità in tempo reale su computer: il committente ha provato "Guida tu" sul proprio e riferisce che va fluida
      (giudizio a occhio, fotogrammi al secondo non misurati; le prove automatiche sono state fatte senza GPU).
- [ ] **Telefono vero: non provato.** Comandi e schermate sono stati verificati solo su un telefono simulato.

Limiti noti: niente pali di legno (in questa strada cavi e lampade sono tesi tra le facciate); il cielo HDR è calcolato,
non fotografico; auto e minibus sono modelli generati e da molto vicino mostrano lamiere un po' ondulate; il tempo reale
scarica circa 53 MB.
