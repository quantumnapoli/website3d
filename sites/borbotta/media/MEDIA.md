# Media di borbotta

Foto: `<nome>.webp` (lato lungo 2200) e `<nome>-p.webp` (1200). Video: cartelle con `g/`, `p/` (telefono) e `dati.json` (`n` fotogrammi, misure di `g` e `p`).
Posizioni in percentuale di larghezza (x) e altezza (y) della foto. Fondo: angolo alto sinistro, alto centro, alto destro, basso sinistro, basso destro.

Le quattro tazze dall’alto (`t-…`), le quattro macchine (`kvm…`) e la coppia `estrazione-vuota` / `estrazione` si sovrappongono: si cambia dentro una maschera o con un taglio netto.
`macina`, `pressa`, `aggancia` e le `t-…` sono in 4:3 (2200×1650); il resto è in 16:9.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kvm` | macchina intera, burro su burro (chiave del prodotto) | `a90564b4-046f-481d-bac6-13e1257b18c0` | – | macchina x 28–69%, y 3–97%, leva in alto a x 52%; vuoto a destra (x 72–100%) e a sinistra (0–25%). Fondo `#feeaa5` `#eec757` `#cda137` `#ffebab` `#ca9c32` |
| `kvp` | macchina intera, verticale | `9938b0c1-f239-4d2d-8fc1-42604b21a3cf` | – | macchina x 16–80%, y 41–89%; vuoto in alto (y 0–38%). Fondo `#ffe794` `#f2cf5f` `#cda02a` `#fcdc7d` `#e4bb47` |
| `kvm-pomodoro` | macchina e fondo pomodoro | `fa4ff993-1895-4d8e-b990-2298549929df` | `kvm` | testo chiaro. Fondo `#fd5135` `#c61a08` `#900e04` `#fa4025` `#940e03` |
| `kvm-salvia` | macchina e fondo salvia | `5c9251a7-9383-4a31-b37c-49e2febbab5b` | `kvm` | testo scuro. Fondo `#d3d3b5` `#969e74` `#71754d` `#cbcfaf` `#777a4f` |
| `kvm-panna` | macchina e fondo panna | `23ca083a-64ba-4b72-ab41-3beb2d73f2a2` | `kvm` | testo scuro. Fondo `#fbf2e7` `#e0cbb1` `#c4ab8c` `#faefe4` `#c4a988` |
| `estrazione-vuota` | tazza vuota sotto il beccuccio | `034d1885-8c75-4999-b20d-ca0238382297` | `estrazione` | foto di partenza del video; utile come fermo iniziale. Fondo `#e6debd` `#3e2a1d` `#040303` `#9b7f74` `#380f07` |
| `estrazione` | caffè che scende in due fili, crema tigrata | `85092482-c74e-448d-8108-9307a795c2f9` | – | tazza x 31–90%, y 53–100%; vuoto sfocato a sinistra (x 0–28%). Fondo `#e6dfc0` `#3b291c` `#030203` `#977d73` `#361209` |
| `estrazione/` | video per il gesto «tieni premuto» (120 fotogrammi) | `85092482-c74e-448d-8108-9307a795c2f9` | `estrazione-vuota` | 0–8 vuota; 10–26 gocce; da 28 due fili; livello che sale fino al 119, tazza piena. Soglie proposte: ristretto 40–60, espresso 60–90, lungo 90–119; bruciato se si resta premuti oltre la fine. Telefono: ritaglio verticale sulla tazza. |
| `t-ristretto` | tazza dall’alto: ristretto, poco e scuro | `72d87ee8-e5f1-494f-9130-da3dae50e754` | `t-espresso` | tazza al centro (x 50%, y 50%), caffè raggio 16% della larghezza, piattino x 20–80%; coincide con le altre tre e col primo fotogramma di `latte`. Fondo `#ffe574` `#ffd950` `#ecb81c` `#fbcf3c` `#de9e06` |
| `t-espresso` | tazza dall’alto: espresso, crema nocciola | `e208f652-cf12-4fa0-b024-27f13b3200f8` | – | tazza al centro (x 50%, y 50%), caffè raggio 16% della larghezza, piattino x 20–80%; coincide con le altre tre e col primo fotogramma di `latte`. Fondo `#ffe278` `#fed655` `#e9b626` `#f9cc43` `#d79b0f` |
| `t-lungo` | tazza dall’alto: lungo, crema chiara e rada | `b42e4b9e-9f71-47e3-b9b4-e84bee6ff719` | `t-espresso` | tazza al centro (x 50%, y 50%), caffè raggio 16% della larghezza, piattino x 20–80%; coincide con le altre tre e col primo fotogramma di `latte`. Fondo `#ffe575` `#ffd950` `#ecb71c` `#fbd13d` `#dc9e06` |
| `t-bruciato` | tazza dall’alto: bruciato, scuro senza crema | `98329d76-5fcd-457b-9227-4427d0723e35` | `t-espresso` | tazza al centro (x 50%, y 50%), caffè raggio 16% della larghezza, piattino x 20–80%; coincide con le altre tre e col primo fotogramma di `latte`. Fondo `#ffe574` `#ffd950` `#ecb81c` `#fbd03d` `#dc9e05` |
| `latte/` | video dall’alto: il latte disegna una foglia (120 fotogrammi, **960×720**, non 1280) | `7228665f-4161-4a8d-a4f3-36a93d501fb6` | `t-espresso` | il fotogramma 0 coincide con `t-espresso`: si può partire dalla tazza appena fatta. 12 entra il bricco, 24–90 versa, da 100 foglia finita. |
| `macina` | macinacaffè a mano e portafiltro pieno | `42526dc1-0b7b-49dc-a6c2-bee1c62843be` | – | portafiltro x 37–88%, y 28–78%; vuoto in basso a destra. Fondo `#ffefa4` `#f9d869` `#dfb73f` `#fee387` `#e4b943` |
| `pressa` | due mani pressano il caffè | `4187e4a9-14b9-499e-81ec-a5c457b8e2a6` | – | mani a destra, portafiltro x 30–55%; vuoto a sinistra (x 0–28%). Fondo `#ffe587` `#f7eee3` `#c69a2a` `#ffdf80` `#d9bb8f` |
| `aggancia` | una mano aggancia il portafiltro | `c7add256-788b-43c5-affd-fea777a852c0` | – | macchina a sinistra, mano a destra; vuoto in alto a destra. Fondo `#fee079` `#57240c` `#d3a633` `#ffe98d` `#e3c8a5` |
| `manometro` | manometro senza numeri | `f0c44e38-e3e9-4b31-b5e4-baa00aca9787` | – | quadrante x 44–85%, y 13–88%; vuoto a sinistra (x 0–42%). Fondo `#fff0cb` `#f2c438` `#ae7718` `#fdd146` `#965500` |
| `leva` | la mano tira la leva | `ef6693e3-9a1e-408b-b637-1dcaf9d2de22` | – | mano in alto al centro; vuoto a sinistra (x 0–22%) e a destra in basso. Fondo `#ffe794` `#ecc653` `#606d82` `#ffea98` `#b9861f` |
| `cucina` | domenica mattina in cucina, due persone di fantasia | `d4382653-8d26-45b3-96c2-cdb03996677e` | – | macchina x 15–45%, y 25–95%; foto piena: testo su un blocco accanto. Le scritte finte dei giornali sono state sfumate. Fondo `#e1c7a0` `#d6d293` `#6e4825` `#bbaa97` `#461f08` |

`thumb.jpg` (900×1125) viene dal kvp.
Punti deboli: la macchina in foto è più vicina al giallo chiaro che al burro della tinta di sito; per i blocchi pieni accanto alle foto conviene campionare il fondo dalla tabella. Manca la foto della vaschetta raccogligocce, citata nel racconto ma non nell’elenco dei media: si vede bene in `kvm` ritagliando x 28–66%, y 78–97%.
Controllo video: `estrazione` e `latte` sono piani sequenza puliti.

## Crediti

foto 16 × 0,25 = 4 · video estrazione 10 s + latte 8 s = 18 · totale 22,00 (estrazione era già pronta, non contata)

## Derivati (fatti a mano da questi media, nessun credito)

| File | Da | Uso |
|---|---|---|
| `ago.webp`, `quadrante.webp` | `manometro` | ago staccato (perno al centro) e quadrante senza ago per la cima; perno a 51,08% × 49,5% |
| `manometro-senza` (e `-p`) | `manometro` | sezione del manometro, ago tolto; perno a 64,69% × 50,13% |
| `tazza-maschera.webp` | `t-espresso` | scontorno di tazza, piattino e manico |
| `vaschetta` (e `-p`), `goccia-via.webp` | `kvm` | ritaglio della base; toppa di griglia pulita che copre la goccia |
| `estrazione.mp4`, `.webm` | video `estrazione` | il gesto; i fotogrammi in `estrazione/` sono la riserva |
