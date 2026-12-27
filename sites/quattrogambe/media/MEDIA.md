# Media di quattrogambe

Foto: `<nome>.webp` (lato lungo 2200) e `<nome>-p.webp` (1200). Video: cartelle con `g/`, `p/` (telefono) e `dati.json` (`n` fotogrammi, misure di `g` e `p`).
Posizioni in percentuale di larghezza (x) e altezza (y) della foto. Fondo: angolo alto sinistro, alto centro, alto destro, basso sinistro, basso destro.

**La sedia non si muove.** In ogni stanza la sedia è stata riportata esattamente sopra quella del kv (o del kvp per il telefono): cambiando stanza si muove solo il mondo.
**Maschere** in scala di grigi, bianco = sedia: `<nome>-m.webp` (2200) e `<nome>-m-p.webp` (1200) per `kv`, `kvp` e tutte le stanze. Sono la stessa maschera per tutte (ne basta una per formato), tranne `neve` e `neve-v`, dove i piedini affondano.
Ordine dei piani per la scritta gigante: stanza → scritta → stanza mascherata con `<nome>-m`. Le ombre a terra restano nella stanza, quindi la scritta va tenuta sopra y 80%.
`sedia.webp` e `sedia-p.webp`: la sedia rossa scontornata con trasparenza (1040×1400 circa), bordi controllati su bianco, nero e blu.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | sedia rossa su rosso (chiave) | `b23ec53e-9abf-4403-97ee-d4c2c9239be4` | – | sedia x 31–64%, y 13–92%, ferma in tutte le stanze orizzontali; vuoto a sinistra e a destra. Fondo `#910d07` `#cf2917` `#8a0602` `#e13c28` `#ac1208` |
| `terrazza` | terrazza mediterranea al tramonto | `84b6185d-5657-4772-91cf-69e099af2fdd` | `kv` | sedia identica al kv. scena calda, cielo in alto; testo chiaro in basso, scuro sul cielo. Fondo `#e98149` `#5ea9d8` `#95c1e2` `#bc6d43` `#c67c54` |
| `scuola` | aula vuota | `b9a8d83e-5c88-4560-89d0-6b777cce70e1` | `kv` | sedia identica al kv. legno e parete bruna; testo chiaro. Fondo `#725739` `#292917` `#533919` `#756861` `#47321e` |
| `cucina` | cucina di notte, frigo aperto | `66a45177-8179-4b61-a178-b01b4cded4c5` | `kv` | sedia identica al kv. molto scura, luce fredda del frigo; testo chiaro. Fondo `#040711` `#130c08` `#191411` `#040302` `#17110c` |
| `teatro` | palco vuoto, un faro | `cbf2f222-6753-4bc6-adbc-0998d24520a3` | `kv` | sedia identica al kv. fondo quasi nero ai lati; testo chiaro. Fondo `#130705` `#76645a` `#040102` `#131211` `#261e19` |
| `lavanderia` | lavanderia a gettoni | `b0798b38-422e-4d2e-8f81-77bdf0621e60` | `kv` | sedia identica al kv. fondo verde acqua e acciaio, fitto: scritta grande bianca (in pomodoro si confonde con la sedia). Fondo `#6e7a6f` `#dbd8d2` `#707a6b` `#9e9fa0` `#747b73` |
| `museo` | sala con quadri astratti | `00872a84-a375-4a4c-9235-101a78498fd6` | `kv` | sedia identica al kv. parete chiara e parquet; testo scuro. Fondo `#35323c` `#e1d8ce` `#a09081` `#d4b28e` `#c5a17b` |
| `neve` | campo innevato | `e4431f05-a21d-4ffa-9709-23364ed7f398` | `kv` | sedia identica al kv. piedini affondati nella neve: ha una maschera sua. Fondo `#c8daec` `#b2cfe9` `#91b9dd` `#d4d7df` `#5482b4` |
| `spiaggia` | bassa marea all’alba | `526081e2-4e58-452c-928c-5cb2a44f3c2b` | `kv` | sedia identica al kv. cielo rosa in alto molto pulito; testo scuro. Fondo `#93b4df` `#c7cbe3` `#f1d4d7` `#9f6e5a` `#ac877f` |
| `kvp` | sedia rossa su rosso, verticale | `c9c3f148-80b0-46dc-8547-0a506e3b8cad` | – | sedia x 12–79%, y 36–86%, ferma in tutte le stanze `-v`; vuoto in alto (y 0–33%). Fondo `#9a1309` `#b21509` `#860300` `#d22b1a` `#b71206` |
| `terrazza-v` | terrazza mediterranea al tramonto, verticale | `861eb759-cc3d-4ca2-8f4a-a664051ac181` | `kvp` | sedia identica al kvp. Fondo `#fed9a8` `#72a9d5` `#69adde` `#be6233` `#fda764` |
| `scuola-v` | aula vuota, verticale | `aa843b7b-63e7-4f48-9973-b55c3b7e434a` | `kvp` | sedia identica al kvp. Fondo `#604527` `#9e7448` `#5c4022` `#9f7f66` `#604831` |
| `cucina-v` | cucina di notte, frigo aperto, verticale | `a2f3c1ee-e652-4f76-b7ac-1a084d9de5b9` | `kvp` | sedia identica al kvp. Fondo `#080705` `#040201` `#070401` `#1b110a` `#000000` |
| `teatro-v` | palco vuoto, un faro, verticale | `2b09514d-508d-4116-9f57-0b01627850b4` | `kvp` | sedia identica al kvp. Fondo `#3f1d0b` `#3c1904` `#040202` `#322a27` `#110d0c` |
| `lavanderia-v` | lavanderia a gettoni, verticale | `d83c9df5-4459-4a37-bd03-d1a7ae0bf6c8` | `kvp` | sedia identica al kvp. Fondo `#9ca09a` `#f1eeec` `#9e9e98` `#9f9e9c` `#898b85` |
| `museo-v` | sala con quadri astratti, verticale | `3d0d31cf-64e1-4430-81d0-6d32d7542199` | `kvp` | sedia identica al kvp. Fondo `#e2e1dd` `#ebeae8` `#fbfdff` `#d9b18a` `#d2ab85` |
| `neve-v` | campo innevato, verticale | `6aa1c146-b9af-411e-84ec-bbd2a9ae06c5` | `kvp` | sedia identica al kvp. Fondo `#8cbdea` `#7ab7e8` `#65ace2` `#ccd4e5` `#c4cedf` |
| `spiaggia-v` | bassa marea all’alba, verticale | `00f82247-c891-4e20-b58e-fcbb8c1ad703` | `kvp` | sedia identica al kvp. Fondo `#89afe0` `#a9bae0` `#d3bbd1` `#b3715a` `#b2705e` |
| `kv-giallo` | sedia gialla su giallo | `adb8c100-12eb-4c77-8c24-82b47f2303dd` | `kv` | stessa maschera del kv; testo scuro. Fondo `#ca8100` `#f3ae01` `#c27400` `#fbbe12` `#d89100` |
| `kv-verde` | verde su verde | `bd54b430-d2f0-46ff-9702-85f0d257cf53` | `kv` | stessa maschera; testo chiaro. Fondo `#032919` `#165338` `#012415` `#266246` `#05361f` |
| `kv-blu` | blu su blu | `92445d79-515f-41ab-9ec0-2002bddd8582` | `kv` | stessa maschera; testo chiaro. Fondo `#00226c` `#0042a2` `#001b5f` `#034db3` `#01297c` |
| `kv-panna` | panna su panna | `ea0b4404-bd66-480b-ae0c-ef9d87c5b2ac` | `kv` | stessa maschera; testo scuro. Fondo `#aa9172` `#d8c5a8` `#a78d6d` `#e4d3be` `#c1a88a` |
| `pila/` | video: quattro sedie scendono una alla volta sulla rossa (120 fotogrammi) | `50480ffe-02e2-4eb1-8409-a004ef76685c` | – | posate ai fotogrammi: gialla 30, verde 56, blu 80, panna 100; dal 104 ferma. Pila x 37–62%; vuoto ai due lati. Telefono: ritaglio verticale centrato. |
| `giro/` | video: giro completo della sedia (161 fotogrammi) | `fcd373f0-a3ba-4d6f-ac18-211eee007ec8` | – | velocità angolare resa costante; dopo il 160 si torna a 0 senza salto: indice = `(i % n + n) % n`. Sedia x 31–63%. Trascinare di circa 1000 px per un giro. |
| `bordo` | macro del bordo dello schienale | `3e121b16-77f0-4703-a0f6-ab38e198960a` | – | il bordo sale da sinistra in basso a destra in alto; vuoto in alto a sinistra e in basso a destra. Fondo `#bc2113` `#d12412` `#a80b03` `#c01604` `#8b0000` |
| `piedino` | macro del piedino | `2276c643-c13f-45b9-8789-81f64b98b923` | – | piedino a x 40%, y 78%; vuoto a destra (x 70–100%). Fondo `#df2f1b` `#dd2612` `#ab0b04` `#ec4630` `#bf1306` |
| `sotto` | la sedia capovolta, si vede sotto | `fb36a5b2-3445-4146-845f-55c3cc307a4c` | – | sedia x 30–70%, y 13–92%; vuoto ai lati. Fondo `#910b04` `#d12613` `#880300` `#e73821` `#ad0f04` |
| `mensa` | lunga fila di sedie colorate in mensa | `3c7066fd-558e-47cc-98a3-be5efc97e8a3` | – | prospettiva verso destra; la foto è piena: il testo va fuori o su una fascia. Fondo `#e7f0f9` `#97826a` `#635940` `#746753` `#5f4c2a` |

`thumb.jpg` (900×1125) viene dal kvp.
Punti deboli: in `cucina-v` le piastrelle vicino al piede davanti sono leggermente piegate; in `terrazza-v` la maschera è circa 10 px più larga sopra lo schienale (su 2736), da coprire con una sfumatura di 1–2 px. In basso in `museo-v` e in alto in `neve-v` una striscia è stata completata specchiando la foto: non si nota.
Controllo video: `pila` e `giro` sono piani sequenza puliti.

## Crediti

foto 33 × 0,25 = 8,25 (compresi i rifacimenti delle stanze verticali e di cucina) · video pila 8 s + giro 8 s = 16 · totale 24,25 (kv e terrazza erano già pronte, non contate)

## Derivati fatti in casa (nessun credito)

- `giro-m/`, `pila-m/`: gli stessi fotogrammi di `giro/` e `pila/` con sotto la maschera della sedia (1280×1080: 720 di colore, 360 di maschera). Il telefono usa un ritaglio più stretto, le misure stanno in `dati.json`. Sono quelli che la pagina carica; `giro/g` e `pila/g` servono solo senza WebGL.
- `s-<colore>.webp`: la sedia scontornata nei cinque colori, per la fila e per la chiusura; `s-ombra.webp` è la sua ombra.
- Maschere usate: `kv-m`, `kvp-m`. Quelle delle singole stanze (`<stanza>-m`, `<stanza>-v-m`) non sono caricate.
