# Attimo, clip di prodotto (5 secondi)

Orologio da polso automatico. Con «Guarda dentro» si apre a strati in volo (vetro, lunetta, lancette, quadrante, cassa, ingranaggi,
ponti, massa oscillante, fondello), spinge via le lettere, poi si richiude e il nome torna al suo posto.
Un cerchio che parte dal quadrante cambia i colori: da celeste e vino a vino, celeste e arancio. Marchio di fantasia.

- `attimo.py` scena Blender/Cycles, orologio modellato via codice (usa `../comune/comune.py`); `ui.html` e `ui.mjs` interfaccia;
  `monta.py` e `colori.json` montaggio. I percorsi negli script vanno adattati.

Licenza Envato, progetto «Clip prodotto orologio» (file originale non incluso nella repo): carattere «Brasky» corsivo.
Testi piccoli: Instrument Sans (OFL).

## File

`attimo-orizzontale.mp4` (1920×1080) e `attimo-verticale.mp4` (1080×1920): 5 secondi, 30 fps, senza audio.

Prima del montaggio i fotogrammi passano da `py/rifila.py`, che porta il cinturino fino al bordo basso e centra il nome nel finale: il montaggio parte da `out/F2`, non da `out/F`.
