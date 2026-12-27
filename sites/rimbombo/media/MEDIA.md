# Media di rimbombo

Foto: `<nome>.webp` (lato lungo 2200) e `<nome>-p.webp` (1200). Video: cartelle con `g/` (1280×720), `p/` (telefono) e `dati.json`.
Posizioni in percentuale di larghezza (x) e altezza (y) della foto. Fondo: angolo alto sinistro, alto centro, alto destro, basso sinistro, basso destro.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | la cassa nel prato al tramonto | `c9a2f8c0-703c-4678-8964-a8f279e2c688` | – | cassa x 47–81%, y 34–78%; coni a 53,5% / 55% e 66,5% / 59%. Sinistra libera; in basso resta spazio per i quattro bottoni. Fondo `#e1b38e` `#d7bfac` `#bdbab5` `#272206` `#292305` |
| `notte` | stesso prato di notte, lucciole | `e33fa576-58f3-4841-b733-897610cba5d0` | `kv` | coincide (scarto mediano sotto 0,1 px): passaggio diretto. Fondo `#050e19` `#08131e` `#06121e` `#010608` `#000505` |
| `alba` | stesso prato all'alba, nebbia | `66695e69-8c43-4cbf-8a20-dcd5ef5de3c7` | `kv` | come sopra; cielo chiaro, testo scuro in alto. Fondo `#dfdde3` `#e5e5e9` `#d6dde5` `#273218` `#1e2b11` |
| `kvp` | la cassa nel prato (telefono) | `385f78b8-b461-4883-a75e-6b1364c2e4b9` | – | cassa x 37–82%, y 64–84%; coni a 47% / 74% e 63% / 76%; cielo libero nel 40% in alto. Fondo `#b2a499` `#bdada0` `#a2a6a4` `#2f2a03` `#3e3302` |
| `cono-fermo` | il cono con la polvere ferma | `ac927189-89a3-4a32-b860-cce6bce68630` | – | riempie il quadro; centro della cupola 55% / 58%. Fondo `#050404` `#5e3521` `#060504` `#010100` `#180201` |
| `cono/` | video: il cono batte e la polvere salta (120 fotogrammi) | `f8d94d46-eb63-49aa-bff0-50fe0e0a3424` | parte da `cono-fermo` | telefono 3:4 centrato sulla cupola. Batte più volte fra i fotogrammi 10 e 100; alla fine resta polvere sospesa, quindi non torna identico a `cono-fermo` |
| `prato-alto` | la cassa dall'alto nell'erba ferma | `2ca7e5c6-aa84-45ac-bc04-c29a66f1b4c9` | – | cassa x 41–60%, y 39–64%. Fondo `#373305` `#2a3606` `#3d3f06` `#313505` `#363705` |
| `prato/` | video: gli anelli si allargano nell'erba (**96** fotogrammi) | `c385cf08-6b06-4daa-991c-bc829bb16baa` | parte da `prato-alto` | camera ferma; telefono 3:4. L'erba pesa molto: 96 fotogrammi, 10 MB su computer e 4 MB su telefono, da caricare solo vicino alla sezione |
| `chiusa` | di fronte su arancio | `02088494-82ac-4991-8f9f-b20eb242f239` | – | x 31–69%, y 33–77%; coni a 40,5% / 59% e 59% / 59%. Tinta piena `#fd7512` in basso, `#f3650c` in alto. Fondo `#e85c0c` `#f3650c` `#cf4201` `#ff851c` `#e45808` |
| `aperta` | stessa vista senza frontale | `14a0298d-2f2a-42df-b866-6bcd864906b0` | `chiusa` | scocca e maniglia coincidono (scarto mediano 0,4 px); i coni interni sono un po' più piccoli, come dietro una griglia. Passare con una maschera. Fondo `#ed5a05` `#f76203` `#d33f00` `#ff8411` `#ea5701` |
| `spiaggia` | in spiaggia al tramonto | `68f71c73-d9f5-4f32-b92d-f81282ba7462` | – | cassa x 53–91%, y 38–85%; cielo e mare liberi a sinistra |
| `cortile` | festa in cortile | `0c83c70e-4d0d-442a-8bd2-68e56e20dc2f` | – | cassa x 55–87%, y 50–92%; persone a sinistra |
| `bici` | sul portapacchi | `0908c38b-d8f2-4960-8ae0-2e8ba9222c06` | – | cassa x 53–80%, y 20–51%; strada libera a sinistra |
| `maniglia` | mano che la solleva | `1addd071-9783-48fa-8697-060b92cf51cb` | – | x 35–94%; sinistra sfocata e libera |
| `manopole` | comandi da vicino | `177c83ef-6aa0-4ebc-bbc0-e7261ee57e35` | – | quattro tasti arancio x 4–46% e tre manopole x 50–78%, y 40–60%: si possono richiamare come i quattro bottoni |

`thumb.jpg`: copertina 900×1125 da `kvp`.

Crediti (a listino: 0,25 a foto, 1 al secondo di video): foto 12 × 0,25 = 3 · video `cono` 6 s e `prato` 7 s = 13 · **totale 16,00** (`kv` era già pronta, non contata).

`fermo.webp` è la foto vecchia, non sostituita.

## Ricavati dalle foto (Pillow e OpenCV, nessun credito)

| file | da dove viene | a cosa serve |
|---|---|---|
| `kv-v`, `notte-v`, `alba-v` | ritaglio di `kv`, `notte`, `alba` con il cielo prolungato in alto (1080×1800) | telefono e tablet in piedi; tutte e tre con lo stesso ritaglio, quindi restano allineate |
| `spiaggia-v`, `bici-v`, `cortile-v`, `maniglia-v`, `manopole-v`, `chiusa-v`, `aperta-v` | ritaglio verticale con il fondo prolungato in alto (1080×1800); `chiusa-v` e `aperta-v` allineate | telefono e tablet in piedi |
| `cono-fermo-v`, `prato-alto-v` | ritaglio verticale (1080×1440), come i video in `p/` | telefono e tablet in piedi |
| `maschere` | sagome su sei inquadrature: `kv`, `spiaggia`, `cortile`, `bici`, `maniglia`, `prato-alto` | dicono allo shader dove c'è erba, dove c'è la cassa, dove ci sono le luci |
| `cono-solo` | un cono di `chiusa` su fondo trasparente (640×640) | caricamento e cono che si suona nelle domande |

Le misure dei ritagli sono in `RITAGLI`, dentro `palco.js`. `kvp` e `kvp-p` non sono usate nella pagina: sul telefono serve la stessa inquadratura per tramonto, notte e alba.
