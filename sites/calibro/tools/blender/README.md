# CALIBRO — prova Blender + RenderBoy

Prova pilota: l'orologio LAUDI costruito interamente da codice in Blender (`laudi.py`) e renderizzato con Cycles
su GPU in cloud con RenderBoy, come alternativa ai video generati con l'AI.

- `laudi.py`: costruisce la scena (cassa, lunetta, quadrante soleil, indici, lancette, vetro zaffiro, corona,
  anse, cinturino, luci da studio, camera in piano sequenza di 120 fotogrammi a 30 fps). Non chiama il render.
  Variabili per le prove: `LAUDI_RES` (es. `854x480`), `LAUDI_SAMPLES`, `LAUDI_VIDEO=0` per i PNG.
- Prove locali gratuite: `pip install bpy` e render CPU a bassa risoluzione.
- `render/`: risultato del 20/12/2026 su RenderBoy, 2 × RTX 4090, 1280×720, 256 campioni, 120 fotogrammi
  in meno di un minuto, costo 0,06 $. Il video è codificato all-intra (`-g 1 -bf 0`) per lo scrub e passa
  `scripts/check-video.sh`.

Non è ancora collegato al sito.

## LAUDI esploso (30 s, piano sequenza)

`laudi_esploso.py` si esegue dopo `laudi.py` nello stesso interprete. Riusa la scena e sostituisce animazione e camera:
l'orologio intero, poi l'esplosione assiale a cascata con la camera che gira attorno ai componenti (anche da sotto e quasi
a picco), le lancette in time-lapse, gli indici in un anello che rivoluziona, il vetro che si ribalta, poi la ricomposizione
fino al quadrante alle 10:10.

Per RenderBoy la scena si salva in un `.blend` (bpy 5.3, `pack_all`) e si carica con `upload_file` (host upload.renderboy.dev).
Job del 20/12/2026: 900 fotogrammi 1280x720, 160 campioni, 2 RTX 4090, 0,48 s a fotogramma, **0,35 $**.
Risultato: `render/laudi-esploso-720.mp4` (all-intra, 30 s) e `render/laudi-esploso-720-sheet.jpg`; `check-video.sh`: piano sequenza OK.
