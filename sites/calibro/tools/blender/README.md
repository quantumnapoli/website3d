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
