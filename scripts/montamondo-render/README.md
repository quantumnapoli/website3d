# Render di Montamondo

Sorgenti delle miniature di `sites/montamondo`. Servono Node, Python con il pacchetto `bpy` (Cycles) e ImageMagick.

1. `esporta.mjs`: costruisce i pezzi (`mon.mjs`) e li scrive in `geo/`. Vuole accanto `three.mjs` (copia di `shared/vendor/three.module.min.js`), la cartella `geo/`.
2. `film.sh`: rende i 64 fotogrammi per monumento; `still.sh`: le cinque immagini finali grandi.
3. `quota.py`: altezza costruita a ogni fotogramma. `codifica.sh` e `alfa.py`: webp per la pagina.

`materiali.py`: materiali e taglio progressivo. `contesto.py`: basette, alberi, persone, acqua, inquadrature.
Gli script usano percorsi della sessione in cui sono nati (`../bpyenv`): adattarli prima di rilanciarli.
