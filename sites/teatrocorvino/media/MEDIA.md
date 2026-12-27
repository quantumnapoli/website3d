# Teatro Corvino · foto e video (Vol. 09)

Muse Image 2.0 (2736×1536) e Muse Video 2.0 (720p, 24 fps). Ogni foto ha `<nome>.webp` (2200 px) e `<nome>-p.webp` (1200 px, telefono).
Posizioni in percentuale dell'immagine (x, y). Crediti spesi: **20,75** (19 foto di cui 2 rifatte = 4,75; 2 video da 8 s = 16).

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `palco` | palco vuoto, sipario blu aperto, platea di spalle | `6bb604ef-130e-4ce3-88ad-4b0d06b45e6f` | base | boccascena circa x 9-91, y 11-90; teste degli spettatori sotto y 90. Vuoto scuro al centro, x 28-72, y 25-70 |
| `chiuso` | stesso palco, sipario chiuso | `ba70b411-a131-4f18-9e55-e59ff3a0a062` | `palco` | da usare in apertura: i titoli chiari stanno bene sul velluto, x 15-85, y 25-80 |
| `s1` | salotto arancio con la pioggia, attore con ombrello | `7d6be9e5-6440-4621-ae14-2f8d07694bb2` | `palco` | prosa |
| `s2` | bosco di carta e luna | `d978c93b-b90b-4698-9464-3b0fb35dd7c7` | `palco` | spettacolo per bambini, viola |
| `s3` | tavolo e due sedie in un fascio di luce | `5cee04d9-8129-4d83-82c7-b2dcfcb3a671` | `palco` | la più scura: regge testo ai lati |
| `s4` | onde dipinte e balena di legno | `eb466abb-d69f-4cab-9078-f84f380e741d` | `palco` | le onde davanti sporgono di poco sul bordo sinistro del boccascena |
| `s5` | fondale rosso, fili sospesi, danzatrice | `ccd964de-316c-434a-adbd-0945d7244cc2` | `palco` | danza |
| `kvp` | palco vuoto in verticale 9:16 | `0af066ed-b119-460c-ae4a-f3b459df381b` | no | inquadratura propria, non coincide con `palco` |
| `sedia` | sedia vuota nel fascio di luce davanti al sipario | `217660b7-3929-4a46-b6b3-5be7881f4504` | base | sedia x 40-60; vuoto a sinistra e a destra |
| `corvo` | il corvo posato sullo schienale | `ab4f18e5-1c46-4544-b1f9-14a177e33e56` | `sedia` | arrivo del video `corvo/`; vuoto x 65-100 |
| `vista-platea` | la balena vista dalle prime file | `bb0fde49-f802-4299-b236-6c1237763003` | no | stesso spettacolo di `s4` |
| `vista-palco` | la stessa scena da un palco laterale | `30858378-39ff-474a-95fa-3c93fa44e2af` | no | mano e occhiali in basso a sinistra |
| `vista-loggione` | la stessa scena dal loggione | `589d30b1-8186-41c8-bb55-125d605a35e6` | no | palco piccolo al centro, molto buio in alto (y 0-30) |
| `corde` | graticcia, macchinista che tira una fune | `9652b184-5667-4071-a289-8a084c697e26` | no | la vecchia cartella `corde/` è un'altra cosa |
| `trucco` | attore al trucco nel camerino | `c5cadc49-cb32-4ec5-aa4e-c726dc2ddf5e` | no | |
| `sartoria` | sarta che cuce un mantello di piume nere | `6b59ced3-8711-403f-9a6b-7f5b18a40d26` | no | |
| `foyer` | il foyer prima dello spettacolo | `9b0e3cca-1039-433a-8db4-02353171164d` | no | il sipario in fondo era rosso: virato in blu a mano |
| `sipario/` | 120 fotogrammi: il sipario si apre dal centro | `dacf8b4d-f8ac-4968-8f03-3f957a3af3a0` | 000 = `chiuso`, 119 = `palco` | generato in chiusura e poi invertito. Si apre dal fotogramma 6 circa. Telefono: ritaglio 3:4 centrato |
| `corvo/` | 120 fotogrammi: il corvo arriva da destra e si posa | `f7dce88c-daaa-49f8-b24f-5ae026916a35` | 000 = `sedia`, 119 = `corvo` | entra verso il 14, è posato verso il 50, poi si sistema. Telefono: ritaglio 3:4 centrato |
| `thumb.jpg` | corvo sulla sedia, 900×1125 | da `corvo` | | presa da `corvo` e non da `kvp`, che è un palco vuoto |

Colori: velluto fra `#110D92` e `#1B2BD0`; stucco `#AD753F` / `#885D33`; parti scure `#090829`.
Allineamento (misurato a riquadri, su 2200 px di larghezza): `chiuso` e le cinque scene avevano fino a 8 px di scarto, corretti. Residuo tipico 1 px, massimo 2 (3 in un riquadro di `s4`).
Fotogrammi rispetto alle foto (su 1920 px): in genere 1-1,5 px; fino a 4-6 px in qualche piega del velluto. Il cambio va fatto con una breve sfumatura, non netto.
Foto e fotogrammi hanno proporzioni appena diverse (1,781 e 1,778): metterli tutti e due in `object-fit: cover` centrato nello stesso riquadro. Allineati in alto scivolano di circa 2 px.
Video: `scripts/check-video.sh` OK per entrambi. File interi in `raw/teatrocorvino/sipario.mp4` e `corvo-video.mp4`.

## Ricavati per la pagina (nessuna generazione, nessun credito)

| file | da dove viene | a cosa serve |
|---|---|---|
| `telo/` (120), `telo-m/` (60, telefono) | fotogrammi di `sipario/` | teli del sipario con la maschera, senza il palco dietro |
| `maschere` | `palco`, `chiuso` | boccascena, teste degli spettatori, zone di luce |
| `pezzi1` … `pezzi4` | `s1`-`s5` | pezzi di scena ritagliati; le coordinate sono in `pezzi.js` |
| `s5-vuoto` | `s5` | fondale rosso senza danzatrice, per farla entrare |
| `compagnia` | `palco` e pezzi delle cinque scene | palco con tutti insieme, dietro il sipario |
| `velluto` | `chiuso` | ritaglio di stoffa per il sipario del modulo |

La parete del salotto dietro divano e attore è ricostruita a mano: si vede solo mentre la scena cambia. Lo stesso per il rosso dietro la danzatrice.
Non richiamati dalla pagina: `kvp`, `corvo.webp` e `corvo-p.webp` (c'è la sequenza), `chiuso-p`, la cartella `sipario/` (serve a rifare `telo/`).
