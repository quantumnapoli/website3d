# Media di veglia

Foto `muse_image_2_0`, video `muse_video_2_0`. Ogni foto ha `<nome>.webp` (2200 px) e `<nome>-p.webp` (1200 px, telefono).
Coordinate in frazioni del quadro (x, y), da 0 a 1. I bordi delle foto scure stanno fra `#02010B` e `#05082D`: con maschere morbide spariscono nel fondo notte.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | mano che dorme sul lino blu, luna, anello d'oro | f3aed92e-b4b5-4a17-a535-35410edf9fb5 | primo fotogramma di `notte` | anello (0,64 · 0,60); sinistra e alto liberi |
| `kvp` | la stessa scena in verticale | 61077cf2-0bf6-4d54-ae00-b2dd1954536c | – | anello (0,65 · 0,78); metà alta solo lino |
| `pietra` | anello d'oro su ardesia | 6a6ccc4b-2162-46c1-8aa8-1107f0893069 | – | anello x 0,61–0,81 · y 0,30–0,72; sinistra vuota |
| `finitura-acciaio` | lo stesso in acciaio | d4995d94-5d5b-47df-b7f4-2f4d3ee36fb2 | `pietra` | fuori dall'anello è identica a `pietra` (verificato sui PNG in `raw/`) |
| `finitura-nera` | lo stesso in nero satinato | 5bd564da-3c4f-4998-9e71-b71ef622c600 | `pietra` | come sopra |
| `dentro` | macro dell'interno con tre sensori verdi | bea49036-a82c-48a3-8b2c-fd5c184a77c4 | – | sensori (0,36 · 0,38) (0,48 · 0,48) (0,59 · 0,60); alto a destra e basso al centro bui |
| `strati` | tre anelli separati: oro, circuito, resina | 763d8b12-1a56-48c5-a5bc-cc748c671d93 | – | centri x 0,25 · 0,50 · 0,74, y 0,49; fondo circa `#05052D` |
| `stanza-notte` | camera da letto con la luna | 6cb73762-2702-40ae-b2b0-a4f0590bfddc | – | finestra a sinistra, letto a destra |
| `stanza-alba` | la stessa camera all'alba | 577d8f7b-5a77-41db-ad74-361237a86bc6 | `stanza-notte` | scarto mediano sotto un pixel |
| `acqua` | mani sotto il rubinetto | f6a0b5b5-44e5-4a21-915b-b56bd9039915 | – | mani x 0,42–1; sinistra sfocata |
| `caffe` | mano con tazza alla finestra, alba | 9e2e964b-cfa9-49de-9a8d-3bf481fcf1f9 | – | mano a sinistra, cielo rosa a destra per il testo |
| `piattino` | anello nel piattino, libro, occhiali, bicchiere | 27f291b7-d88d-4869-999e-6f97c5f7bcbd | – | anello (0,69 · 0,63); in alto a sinistra buio |
| `notte/` | 120 fotogrammi: dalla luna all'alba sulla stessa mano | c37673b7-64d6-47b1-8c15-55ae07652f66 | parte da `kv` | luna 0–40, punto più buio al 49, alba 63–119; telefono 3:4 centrato sull'anello |
| `giro/` | 120 fotogrammi: l'anello ruota e mostra i sensori | 8908ce7c-e3d6-4c9e-a557-0d71abdb3798 | – | anello chiuso: dopo il 119 viene lo 0. Sensori visibili circa 25–75. Bordi del quadro a `#0A092A` esatto: mettilo come fondo della sezione |
| `thumb.jpg` | 900×1125, dal `kvp` | – | – | – |

`check-video.sh` segnala una possibile dissolvenza in `notte` a 6,6 s: è la luce dell'alba che arriva, la mano e il lino restano gli stessi.
In `giro` l'anello non gira solo sull'asse verticale: si inclina mentre ruota. Si vede meglio l'interno, ma non è un giro tecnico.
Crediti: 18,75 (11 foto = 2,75; video 10 s + 6 s = 16,00). Nessun rifacimento. `kv` era già pronto e non è nel conto.

## Ricavati per la pagina (Pillow, nessun credito)

| file | da | cosa cambia |
|---|---|---|
| `mano`, `mano-p` | `kv` | la luce arancio sotto l'anello è verde; il telefono usa la fascia x 0,40–0,90 |
| `manop-p` | `kvp` | come sopra, in verticale |
| `lino`, `lino-p` | `kv` | solo il lenzuolo, a sinistra: fondo del gesto «Appoggia il dito» |
| `strato-1`, `-2`, `-3` | `strati` | i tre anelli separati, bordi sfumati nel fondo |
| `stanza-notte-alta`, `stanza-alba-alta` | `stanza-*` | versione da telefono più alta, stessa inquadratura |
