# I nove manifesti di Mazzo

Le immagini sono scene 3D scritte in codice e calcolate con Blender Cycles sul processore, senza foto e senza crediti.

1. `python -m venv v && v/bin/pip install bpy scipy matplotlib` (Python 3.13)
2. `v/bin/python <scena>.py <cartella>/g [larghezza] [campioni]`: definitivi a 900 e 96 (`dune.py` a 1100, `ombre.py` a 800).
   `marea.py <cartella>/g 900 96 solo` calcola il faro da solo, che passa davanti al titolo.
3. In `<cartella>/caratteri/` i woff2 citati in `manifesti.html` (Archivo, Bodoni Moda, Unbounded, Bagel Fat One, Instrument Serif, Syne,
   Bricolage Grotesque, tutti OFL, dai pacchetti `@fontsource`).
4. `node componi.cjs <cartella> <uscita>`: nove PNG da 720 × 900, da convertire in webp per `sites/mazzo/media/`.

`comune.py` tiene luci, materiali e oggetti usati da tutte le scene.
