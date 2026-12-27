# Media di meriggio

Foto `muse_image_2_0`, video `muse_video_2_0`. Ogni foto ha `<nome>.webp` (2200 px) e `<nome>-p.webp` (1200 px, telefono).
Coordinate in frazioni del quadro (x, y), da 0 a 1. Tinte prese dalle foto: pietra al sole `#E8D7C7`, mare `#00397F`.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | occhiali tartaruga sul muro, ombra ambrata, mare cobalto | 347ee183-e9ee-4bc4-b063-6c06aa048730 | – | occhiali x 0,60–0,95 · y 0,38–0,80; ombra da x 0,31; pietra vuota a sinistra |
| `kvp` | la stessa scena in verticale | 476610d9-250a-4c8c-91cb-f2ea313257c9 | – | occhiali y 0,59–0,82; fra y 0,22 e 0,55 solo pietra, per il titolo |
| `montatura-nera` | acetato nero, lente fumo | bba631bd-cdd9-4d38-9eb8-d672c0f3fb44 | `kv` | fuori da occhiali e ombra coincide con il `kv` (verificato sui PNG in `raw/`, scarto massimo 4/255) |
| `montatura-miele` | acetato miele, lente verde, luce verde | a39c771b-630d-458f-bdce-cafbf1f0b955 | `kv` | come sopra |
| `montatura-salvia` | acetato salvia, lente rosa, luce rosa | f4793788-e406-49ff-9734-79e6a02f3d17 | `kv` | come sopra |
| `mare` | acqua con riverbero accecante | faee0e21-3b11-41f1-8c9e-6c19e2d34981 | – | scoglio in basso a destra; il nuotatore quasi non si vede |
| `mare-chiaro` | stessa acqua senza riverbero: fondale, ricci, nuotatore | 7f35fd02-1899-4d11-8033-a1ee35edeb60 | `mare` | nuotatore (0,75 · 0,40), ricci (0,30 · 0,82), scogli (0,18 · 0,45). Le onde piccole non coincidono una per una: nel gesto non si nota |
| `fronte` | gli occhiali di fronte, **scontornati**: montatura opaca, lenti vuote | 267aed0a-8599-46c4-b109-7263d0ad80ee | – | 1582×525 con trasparenza; va sopra a tutto |
| `fronte-lenti` | maschera delle due lenti (bianco con trasparenza), stessa misura di `fronte` | – | `fronte` | dentro va `mare-chiaro`. Lente sinistra x 0,106–0,432, destra x 0,567–0,893, y 0,154–0,880 |
| `lastre` | lastre di acetato impilate e un frontale appena fresato | b1f698b5-542b-46c4-9c03-9e24370abc69 | – | soggetto x 0,41–0,98; sinistra vuota |
| `cerniera` | macro della cerniera | a809ced1-7144-446c-b6c6-2342e7743351 | – | cerniera (0,33 · 0,54); in basso a destra pietra sfocata |
| `uomo` | uomo che ride a tavola in terrazza | 7dd4743b-91b5-401a-ba7b-15c0d47657b5 | – | volto (0,52 · 0,24); mare a sinistra |
| `donna` | donna in barca controluce | f455ca65-30a6-4c94-8fb8-09373b3a44c9 | primo fotogramma di `testa` | volto (0,52 · 0,38); mare a sinistra |
| `tasca` | occhiali nel taschino di una camicia di lino | 83760fbf-9139-4049-8a8b-55c55b98f6b7 | – | verticale 3:4 |
| `ombra/` | 120 fotogrammi: dal mattino al tramonto, l'ombra gira come una meridiana | 144285fd-0014-43af-a121-ca95e12a4a7e | stessa inquadratura del `kv` | mattino 0–30, mezzogiorno 35–42 (ombra proprio sotto), pomeriggio 45–90 (la più bella: 75–90, come il `kv`), tramonto 96–119. Telefono in **quadrato** 720×720. Fra 90 e 102 dietro il muro il mare diventa cielo e compare l'orizzonte: se dà fastidio, fermare la sequenza a 90 |
| `testa/` | 120 fotogrammi: la donna gira la testa, il sole passa nella lente | 4982dd1c-f17a-4617-a162-afbc12c6e3cd | parte da `donna` | lampo nella lente fra 50 e 68, poi la macchia arancio sullo zigomo; telefono 3:4 |
| `thumb.jpg` | 900×1125, dal `kvp` | – | – | – |

`check-video.sh` segnala una possibile dissolvenza in `ombra` a 7,8 s: guardata fotogramma per fotogramma, è il cielo che si schiarisce e si stacca dal mare; set, muro e occhiali non cambiano.
Crediti: 19,25 (13 foto = 3,25; video 10 s + 6 s = 16,00). Rifatta: `lastre` (la montatura aveva un'altra forma). `kv` era già pronto e non è nel conto.

## Derivati (Pillow e OpenCV, senza generazioni)

| file | cosa è | da |
|---|---|---|
| `dettaglio`, `dettaglio-p` | sola grana fine della pietra e degli occhiali, sommata al video `ombra` | `kv` |
| `maschera` | sagoma della montatura, per far passare la scritta dietro gli occhiali | differenza fra le montature |
| `pietra` | grana ripetibile, per continuare il muro sotto la foto | `kv` |
| `intonaco` | fondo della pagina, ripetibile | `kv` |
