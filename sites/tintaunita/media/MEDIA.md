# Media di tintaunita

Foto: `<nome>.webp` (lato lungo 2200) e `<nome>-p.webp` (1200). Video: cartelle con `g/` (1280×720), `p/` (telefono) e `dati.json`.
Posizioni in percentuale di larghezza (x) e altezza (y) della foto. Fondo: angolo alto sinistro, alto centro, alto destro, basso sinistro, basso destro.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | la scarpa nell'esplosione di polvere | `4e677226-373a-4e2b-95de-8b8397bec7a4` | – | scarpa x 21–79%, y 22–73%; poco vuoto: angoli in alto a sinistra e in basso. Fondo `#e26992` `#f27ca4` `#ef79a3` `#dd608a` `#ed729d` |
| `polvere/` | video: la polvere esplode e la scarpa gira (120 fotogrammi) | `8d11f398-dddf-4c15-8e98-ad6c6b83bc30` | – | telefono 16:9; parte pulita, finisce pulita di tre quarti. Tinta portata su quella di `kv` |
| `kvp` | la stessa scena verticale | `32954f9a-c3da-4854-b155-c3a6e7fbe999` | – | scarpa x 12–76%, y 31–70%; vuoto nel 15% in alto e nel 12% in basso. Fondo `#e1628d` `#eb6d98` `#f274a0` `#e4618d` `#f275a1` |
| `vasca-inizio` | scarpa bianca appesa sopra la vasca | `055f3685-56b1-47ac-8b87-68528703dc81` | – | scarpa x 23–78%, y 24–72%. Fondo `#d3557d` `#f678a1` `#fe8ab2` `#b5385d` `#d65079` |
| `vasca/` | video: la scarpa bianca si tuffa ed esce rosa (120 fotogrammi) | `14a6b239-1ce6-4703-b15f-3b5808cd6435` | `vasca-inizio` → `vasca-fine` | telefono 16:9. **Fotogrammi 0–10 scarpa asciutta, 55–60 tutta immersa (punto naturale di pausa e per cambiare colore), da 97 in poi sospesa e rosa che gocciola.** Se il sito cambia tinta, farlo durante l'immersione |
| `vasca-fine` | scarpa rosa che gocciola | `69f26237-3f32-4c88-bc38-4434b0779afc` | `vasca-inizio` | Fondo `#d54e7d` `#f673a6` `#ff89b7` `#bb305e` `#d94779` |
| `lato` | profilo su fondo pieno | `fbc197ba-cb15-4eac-b148-3bc82d3b56e5` | – | x 22–79%, y 24–73%; fondo pieno sopra e sotto. Fondo `#da597e` `#fb7fa2` `#ff90b3` `#e4648c` `#fd87ad` |
| `alto` | dall'alto | `194d2812-e402-413a-b2ab-5b3912fee4d6` | – | x 22–77%, y 32–68%, ombra in basso a destra. Fondo `#feabc8` `#fe97b5` `#ea719a` `#f583a7` `#de658d` |
| `suola` | la suola | `ba72f190-2d58-403a-a74f-866a3dce4524` | – | x 16–84%, y 29–73%. Fondo `#df5f8a` `#f87ba5` `#fb85ae` `#e56691` `#f984ab` |
| `tela` | trama e cucitura | `8177afa4-a4a5-48ab-9a37-bcd7f325b84b` | – | riempie il quadro |
| `lacci` | lacci da vicino | `aa0349f2-6017-447b-80ed-4f24252aa627` | – | diagonale; vuoto in alto a destra. Fondo `#df5d8b` `#f374a1` `#ef74a4` `#9d1543` `#f270a2` |
| `pezzi` | la scarpa smontata in cinque strati | `601519e6-2086-40b9-8f29-58dc6d2c9757` | – | colonna x 23–76%: lacci y 7–20%, soletta 19–36%, tomaia 35–64%, intersuola 67–76%, suola 78–94%; lati liberi. Fondo `#e6618b` `#fc80a6` `#fd87af` `#e35c86` `#f7739e` |
| `passo` | qualcuno che cammina, tutto rosa | `6e7a04f5-4cfc-4079-97fc-89831c91f0c2` | – | x 30–95%; sinistra libera. Fondo `#eb6d96` `#f989ac` `#f984ad` `#ed749c` `#fe96b8` |
| `paio` | le due scarpe | `e6278c6d-2afc-413d-bddd-e122ac01ebf1` | – | x 35–86%, y 22–84%; sinistra libera. Fondo `#ce547a` `#f4789e` `#ff91b4` `#db5d88` `#ff8db0` |
| `scaffale` | le dieci tinte in uno scaffale bianco | `503851e8-ec65-48f2-a829-28251bee21e0` | – | **non ricolorare.** Celle in griglia 5 × 2: colonne centrate a 13, 32, 50, 67,5, 86% e righe a 30% e 72%. Ordine: rosa, rosso, arancio, giallo, verde / acqua, blu, viola, marrone, nero |
| `lavaggio` | lavaggio a mano, guanti rosa | `b4cb576b-7372-48bf-9bfc-b12d8f4acb87` | – | bacinella x 0–75%; destra libera. Fondo `#dc5f8b` `#f884ad` `#f685b1` `#8c1338` `#fa8cb7` |

`thumb.jpg`: copertina 900×1125 da `kvp`.

Crediti (a listino: 0,25 a foto, 1 al secondo di video): foto 15 × 0,25 = 3,75 · video `vasca` 8 s = 8 · **totale 11,75** (`kv` e video `polvere` erano già pronti, non contati).

Tutte le foto rosa sono sulla stessa tinta (angolo Lab 3–4,6°): per ricolorare basta ruotare la tinta o rimappare la luminosità. Il bianco della scarpa in `vasca` resta neutro.

## Lavorazioni fatte per il sito (gli originali sono quelli dei job qui sopra)

- Foto e fotogrammi rosa: fondo spianato su `#f77ba5` esatto. `kv` è allineata al fotogramma 31 di `polvere`, `vasca-inizio` e `vasca-fine` al primo e all'ultimo di `vasca`.
- Alfa come maschera (128 = fuori, 255 = dentro): `kv` e `kvp` la scarpa, `pezzi` i sei ritagli in colonna, `passo` pantaloni e calze.
- `scaffale` (5 × 2) e `scaffale-m` (2 × 5, telefono): mobile trasparente, celle sulle tinte del sito.
- Non usati nella pagina: `lato`, `lato-p`, `scaffale-p`.
