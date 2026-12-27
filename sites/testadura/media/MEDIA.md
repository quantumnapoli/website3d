# Media di testadura

Foto `muse_image_2_0`, video `muse_video_2_0`. Ogni foto ha la versione grande `<nome>.webp` (2200 px) e quella da telefono `<nome>-p.webp` (1200 px).
Coordinate in frazioni del quadro (x, y), da 0 a 1.

**Fondi esatti** (il bordo della foto è portato a questa tinta: mettila come colore della sezione e la foto non ha più bordi)
lime `#BFDE00` · arancio `#FE5E00` · blu `#0037BB` · rosa `#FC77B3`

**Coppie casco/volto**: fuori dalla zona del casco le due foto sono **identiche pixel per pixel** (spalle, maglia, fondo). Cambia solo ciò che sta
dentro l'ellisse centro (0,50 · 0,40), raggi 0,19 in x e 0,42 in y. Il volto sta tutto dentro la sagoma del casco.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | casco nero, visiera a specchio blu | 0c34bda0-ff78-43ea-bc0c-b00c61adfa61 | – | casco x 0,33–0,67 · y 0,035–0,76; spalle x 0,18–0,82; vuoto a sinistra e a destra; fondo `#BFDE00` |
| `volto` | la donna sotto il casco | e28da3ac-d6e2-4c98-b5e8-23de217b3e52 | `kv` | occhi a y 0,38, x 0,44 e 0,56; testa x 0,36–0,64 |
| `kvp` | casco, verticale 9:16 | af856d2c-d533-4e74-bf33-e18e79dd1b19 | – | casco x 0,16–0,85 · y 0,355–0,83; terzo alto vuoto per il titolo |
| `kvp-volto` | la donna, verticale | 521a879e-1194-4fb0-bac9-7322d076d4b8 | `kvp` | coppia per il telefono; ellisse (0,50 · 0,59), raggi 0,38 e 0,28 |
| `alzata` | visiera alzata, occhi della donna | 7a90fb91-072a-417b-ad22-31da3b922480 | `kv` | cambia solo l'area del casco |
| `chiara` | visiera trasparente | e1f2ccc0-6327-43c4-97e5-07a9c3ff6f4c | `kv` | cambia solo la visiera |
| `p1-casco` / `p1-volto` | uomo sui settanta, barba bianca | c278cb67-c9e4-4cce-88a2-1550e1940cee / 0055c7fc-5483-4322-93d5-0373bea9302c | fra loro; il casco coincide con `kv` | fondo `#FE5E00` |
| `p2-casco` / `p2-volto` | ragazzo riccio, cicatrice sul sopracciglio | d064ba8b-9042-4630-8395-d8a04a28242b / 042aa833-6daa-437b-a99a-b7f133299063 | fra loro; il casco coincide con `kv` | fondo `#0037BB`; visiera argento |
| `p3-casco` / `p3-volto` | donna sui cinquanta, capelli grigi corti | c1307e1b-061c-463b-bf78-adfb3af5dff0 / c3c4957c-5da8-4b27-b303-31cc75b2d25f | fra loro; il casco coincide con `kv` | fondo `#FC77B3` |
| `lato` | profilo, guarda a sinistra | e26d3def-a679-44e3-b7d9-17367da40d5b | – | fondo pieno `#BFDE00` ovunque; casco x 0,28–0,72 · y 0,16–0,82 |
| `sezione` | il casco tagliato a metà: guscio, polistirolo bianco, spugna grigia, tessuto | a60b54c3-67f0-49e6-bdd2-d4e57b1a288f | `lato` | stessa sagoma; il cinturino sporge sotto (x 0,45, y 0,79). Ancore per le etichette: guscio (0,50 · 0,17), polistirolo (0,50 · 0,21), spugna (0,50 · 0,26), tessuto (0,50 · 0,30) |
| `solo` | casco vuoto, di fronte | a64cd35f-830a-4501-a2a3-ed956504a69d | primo fotogramma di `giro` | fondo pieno `#BFDE00` |
| `interno` | macro: tessuto, bordino lime, bottone | 1f3f5fb3-a990-4a47-940c-28e512e42897 | – | foto al vivo, toni antracite; zona calma in alto a sinistra |
| `strada` | moto ferma al semaforo, notte, pioggia | 7c9d5754-f231-4d5f-a9ec-63707a876879 | – | pilota a destra (x 0,74, casco a y 0,16); a sinistra scuro, buono per il testo |
| `giro/` | 120 fotogrammi, giro completo di 360° | 43c3f2b9-418a-4324-9eba-52fa0b4fadad | – | anello chiuso: dopo il 119 viene lo 0. Fondo sostituito con `#BFDE00` esatto, casco sempre centrato. Ordine: fronte, profilo che guarda a sinistra (30), retro (60), profilo a destra (90) |
| `visiera/` | 120 fotogrammi, la città di notte nella visiera, poi una galleria | 09686be1-29de-43a7-ba1e-ad73849137c5 | – | scena intera; sul telefono ritaglio 3:4 centrato sulla visiera |
| `thumb.jpg` | 900×1125, dal `kvp` | – | – | – |

Crediti: 20,00 (16 foto = 4,00; due video da 8 s = 16,00). Un rifacimento: `p3-volto`, la prima somigliava troppo alla donna del `kv`.
`kv` e `volto` erano già pronti e non sono nel conto.
