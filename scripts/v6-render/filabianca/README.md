# Lavorazione di Filabianca

- `treccia.py`: la pasta che si tira (fotogrammi 0–8) e si intreccia (9–39), geometria e materiali procedurali, sfondo trasparente.
  Uso, con Python e `bpy`: `treccia.py <cartella> <larghezza> <altezza> <campioni> seq <fotogrammi, es. 0-9>`.
- `coda.sh`: i lotti finali (500×1160, 16 campioni). I percorsi sono quelli della cartella di lavoro: adattarli.
- `codifica_treccia.py <cartella PNG/>`: PNG trasparenti in `sites/filabianca/media/tr/*.webp`.
- `ritaglio.py`: scontorno delle fotografie con OpenCV; `codifica.py`: scontorni e foto in webp.
- Ripresa: primi 5,68 s, 50 fotogrammi, ffmpeg (1440 px intera; 720 px con ritaglio verticale `crop=1300:2160:1370:0`).
