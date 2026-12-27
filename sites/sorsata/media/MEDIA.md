# Media di sorsata

Foto: `<nome>.webp` (lato lungo 2200) e `<nome>-p.webp` (1200). Video: cartelle con `g/`, `p/` (telefono) e `dati.json` (`n` fotogrammi, misure di `g` e `p`).
Posizioni in percentuale di larghezza (x) e altezza (y) della foto. Fondo: angolo alto sinistro, alto centro, alto destro, basso sinistro, basso destro.

**Borraccia che cambia colore.** `giro/` ha i fotogrammi scontornati con trasparenza e, in `giro/m/`, la maschera del corpo (bianco = metallo colorato, nero = tappo), stessa misura di `g/`.
Per qualsiasi tinta `C`, nel canvas o nello shader: `n = clamp((b − r) / 0.62, 0, 1.15) × C + r × 0.9`, poi `colore = mix(foto, n, maschera)`; l’alfa resta quella della foto. Provata su vermiglio, bosco, prugna, panna e giallo: riflessi e ombre restano veri, il tappo resta nero.
Per cambiare tinta sulla linea fra due sezioni basta disegnare due volte lo stesso fotogramma con due tinte e due ritagli.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | borraccia blu con schizzo d’acqua su vermiglio | `4c61819a-b8dd-4bed-81fb-a69d69fa69ee` | – | borraccia x 34–63%, y 6–90%, inclinata; schizzo x 25–85%; vuoto a sinistra (0–22%) e a destra (87–100%). Fondo `#e71902` `#e31b02` `#ee1f05` `#e71601` `#f8270c` |
| `kvp` | lo stesso, verticale | `2ef5dc33-2c7e-4120-9f5c-dd6d23a756cd` | – | borraccia x 26–72%, y 41–86%; vuoto in alto (y 0–32%). Fondo `#c30a01` `#d31100` `#de1301` `#e71100` `#f61c03` |
| `giro/` | video: giro completo su trasparente (120 fotogrammi, `g` 416×720, `p` 312×540, `m` 416×720) | `0b47b9f3-f642-4240-baaa-4cdeee3c29bd` | – | 3° per fotogramma; dopo il 119 si torna a 0 senza salto. La borraccia mentre gira oscilla da inclinata a destra (0) a inclinata a sinistra (50) e torna: sembra già che galleggi o cada. Il 119 è quasi uguale allo 0. |
| `tuffo/` | video: sott’acqua, la borraccia entra, bolle, risale (120 fotogrammi) | `5e331e33-c38d-4aa9-8748-0dcecbc147bd` | – | 0–5 acqua vuota, 8 entra, 12–40 bolle, 42–80 risale, da 90 il tappo tocca la superficie. Vuoto ai lati (x 0–35% e 65–100%). |
| `intera` | borraccia in piedi, blu su blu | `a0747ed3-f9cb-4e5e-a94f-f9c9bc281ecb` | – | x 43–58%, y 5–95%; molto vuoto ai lati. Fondo `#0050b5` `#0043a5` `#002a79` `#005ec7` `#003589` |
| `sezione` | la stessa tagliata a metà: doppia parete, vuoto, acqua e ghiaccio | `b5b1ff94-c5ad-4a9a-bdff-ead46714d555` | `intera` | coincide con `intera`: si scopre con una maschera che scorre. Fondo `#004eb6` `#0042a6` `#00277a` `#005cc8` `#00348a` |
| `pezzi` | smontata: corpo, tappo, guarnizione, filtro, scovolino | `47275456-17d2-4d28-9149-f5498477bbaa` | – | in fila da x 15% a x 85%, base a y 93%; vuoto in alto. Fondo `#004ab1` `#003ea0` `#002574` `#005bc7` `#003286` |
| `tappo` | macro del tappo che si stacca | `0a64f0a8-6cea-418b-a235-9700ad668d6b` | – | soggetto x 41–94%; vuoto a sinistra (x 0–40%). Fondo `#cb0f00` `#e01700` `#ef1e01` `#da1100` `#f72202` |
| `fontana` | riempita a una fontanella di strada | `bbfb5b2b-e4e2-4be1-8f88-9a58ee0e3a7a` | – | borraccia x 50–67%, y 25–92%; persona di fantasia senza volto. Fondo `#656a82` `#a2856d` `#c0966f` `#393536` `#35291d` |
| `montagna` | brina sulla borraccia, alba in quota | `abf5b322-02fa-4098-a5e5-a2d0918f1f81` | – | borraccia x 16–31%, y 9–90%; vuoto: cielo x 40–100%, y 0–45%. Fondo `#3e71b1` `#4579b9` `#789bcf` `#28364b` `#132335` |
| `zaino` | nella tasca dello zaino, in treno | `8e5a9475-e06a-4ba7-946b-2e5a06c8f5dd` | – | borraccia x 68–82%, y 15–62%; vuoto sfocato in alto a sinistra. Fondo `#a8b49e` `#847564` `#a1845b` `#163340` `#313022` |
| `scrivania` | sulla scrivania di lavoro | `eb29bd51-14d3-47d9-81fa-82ed61e70c52` | – | borraccia x 16–26%, y 21–79%; vuoto: parete x 65–100%, y 0–35%. Fondo `#a4957f` `#ae906f` `#776149` `#aaa09c` `#4e2a0e` |
| `lavaggio` | pezzi nello scolapiatti | `481fa18a-3e16-4965-820b-3e3e71d4825e` | – | corpo capovolto x 45–64%, y 17–78%; vuoto in alto a sinistra. Fondo `#6f6961` `#aba6a3` `#f6f6ec` `#605b58` `#daccc8` |

**File derivati per la pagina rifatta** (nessuna generazione nuova, ricavati dagli originali):
`cade/` le 120 pose di `giro` raddrizzate sull'asse e affiancate alla loro maschera, per farla cadere con un'inclinazione qualsiasi · `kvt` ritaglio verticale di `kv` per il telefono · `kv-m`, `kvt-m` maschera della borraccia nella foto d'apertura · `intera-g/-v`, `sezione-g/-v` la coppia allineata ritagliata sul centro, per schermo e telefono · `pezzi-m` maschera dei cinque pezzi · `solo-*` quattro pezzi con trasparenza per le domande · `fontana-v`, `zaino-v`, `scrivania-v`, `lavaggio-v`, `montagna-v`, `tappo-v` ritagli verticali.

`thumb.jpg` (900×1125) viene dal kvp.
Punti deboli: in `sezione` resta un filo blu di 10–14 px (su 2736) a sinistra e in basso, che si legge come spessore della parete. Il corpo di `giro` è alto circa 670 px: oltre 900 px di altezza a schermo comincia ad ammorbidirsi.
Per scrivere il nome sulla borraccia usare `intera`: la zona piatta è x 45–56%, y 35–85%.
Controllo video: `giro` e `tuffo` sono piani sequenza puliti.

## Crediti

foto 14 × 0,25 = 3,5 (compresi i rifacimenti di pezzi, tappo e montagna) · video giro 8 s + tuffo 8 s = 16 · totale 19,50 (kv era già pronta, non contata)
