# Bo-Kaap, sedici secondi in discesa

Ripresa di 16 secondi in Three.js: un longboard scende una strada bagnata di Bo-Kaap (Cape Town) verso il porto.
È un'unica inquadratura calcolata nel browser, non un sito a scorrimento.

## Prompt del progetto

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

## Dati del progetto

- **Brand**: nessuno (scena dimostrativa)
- **Settore** (`sector` in `sites.json`): `lab`
- **Materiali forniti**: nessuno
- **Deroghe alle regole generali**: il prompt chiede una ripresa in Three.js di durata fissa, quindi niente video
  Higgsfield, niente scroll storytelling, GSAP, sezioni pinnate né call to action.
- **Luoghi**: strada, case, targhe e skyline sono d'invenzione, ispirati al quartiere; nessuna insegna o marchio reale.

## Come è fatto

| Richiesta | Dove | Come |
|---|---|---|
| Strada, case, balconi, porte, vasi, pali e cavi | `tools/street.py`, `tools/props.py` | geometria generata in Blender; cornici, infissi, persiane e gradini sono modellati, non dipinti |
| Table Mountain, città, porto, oceano | `tools/mountain.py`, `tools/city.py` | montagna resa in panorama, città e porto in geometria, mare nello shader |
| Asfalto bagnato, pozzanghere, crepe, ghiaia | `tools/textures.py`, `road()` in `js/glsl.js` | mappe normale/rugosità procedurali; la quota dell'acqua decide film umido e pozza |
| Rider, persone, auto, minibus | `tools/prep_assets.py` | modelli 3D generati con Higgsfield, poi ripuliti, scalati e con vetri separati |
| Posa, spinta, carve, camera | `js/motion.js` | cinematica inversa su scheletro, traiettoria e camera calcolate dal tempo |
| Piccioni, sguardi, bucato | `js/vita.js`, `js/glsl.js` | 40 piccioni che beccano, camminano e si alzano al passaggio |
| Cielo HDRI | `tools/sky.py` | cielo HDR calcolato (Nishita) con nuvole, usato per luce e riflessi: **non** è una fotografia |
| Luce | `tools/bake.py`, `js/ripresa.js` | sole con ombre in tempo reale a penombra variabile; rimbalzi precalcolati per vertice; 14 panorami di riflesso |
| Riflessi a schermo, bloom, mosso, tono | `js/glsl.js`, `js/ripresa.js` | SSR sulla strada, antialias temporale, sfocatura 1/110 s, bloom, curva AgX, grana leggera |

Il fotogramma dipende solo dal tempo: la stessa funzione `Ripresa.frame(t, dt)` disegna la pagina e il video.

## Pagina

- Computer: parte in **tempo reale**. Durante il caricamento la pagina misura il costo di un fotogramma e adatta la
  risoluzione; se il dispositivo non regge, mostra la stessa ripresa in video.
- Telefoni e tablet: parte il **video** (`media/ripresa.mp4`), il tempo reale resta a un tocco.
- Parametri utili: `?reale` forza il tempo reale, `?video` forza il video, `?q=alta|media|leggera` fissa la qualità.
- Con "riduci movimento" attivo la ripresa resta ferma finché non si preme play.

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

In corso: render finale e verifiche.
