# Media di albora

Foto: `<nome>.webp` (lato lungo 2200) e `<nome>-p.webp` (1200). Video: cartelle con `g/`, `p/` (telefono) e `dati.json` (`n` fotogrammi, misure di `g` e `p`).
Posizioni in percentuale di larghezza (x) e altezza (y) della foto. Fondo: angolo alto sinistro, alto centro, alto destro, basso sinistro, basso destro.

**Somma delle luci.** Le foto accese sono state ricostruite sopra la spenta: la luce della luna è identica, ogni foto aggiunge solo la sua lampada. In lineare:
`luce = spenta^2.2 + Σ quantità × max(0, accesa^2.2 − spenta^2.2)`, poi `^(1/2.2)`. Il `max(0, …)` serve: la compressione webp lascia qualche valore negativo sui bordi netti.
Provata con le tre accese a 1 insieme e con una sola a 1,4–1,5: resta naturale. Il calore si regola moltiplicando la differenza per una tinta.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `spenta` | soggiorno di notte, tre lampade spente (è il kv) | `c207f5fa-a1dc-4c18-8a84-0c91104ba8c2` | – | globo a parete x 18%, y 27%; lampada ad arco x 49%, y 24%; lampada rosa x 94%, y 41%. Vuoto: parete in alto fra x 56% e 100%, y 0–30%. Fondo `#042953` `#404043` `#29292a` `#2e2e2e` `#190c04` |
| `accesa-parete` | solo il globo opalino acceso | `f3281ee1-ece4-4306-95e5-209ac2334bf1` | `spenta` | luce calda da sinistra. Fondo `#042953` `#414043` `#29292a` `#3a3633` `#190c04` |
| `accesa-arco` | solo la lampada ad arco accesa | `d9f11a82-edbd-46b2-91e3-c580746ce37e` | `spenta` | luce sul divano, cono verso il basso. Fondo `#042953` `#404043` `#29292a` `#3a3634` `#1b0d04` |
| `accesa-tavolo` | solo la lampada rosa accesa | `57e9a782-828b-455d-b467-6e93e02ed129` | `spenta` | alone rosa a destra. Fondo `#042953` `#404043` `#29292a` `#323131` `#1a0d04` |
| `kvp-spenta` | stessa stanza, verticale per il telefono | `2ac7e815-dd6d-40e9-a8f1-971eb6e96a62` | – | globo x 13%, y 17%; arco x 57%, y 30%; rosa x 88%, y 46%. Vuoto: y 0–10% e il centro della parete. Fondo `#2c2f35` `#2b2c31` `#232325` `#363d42` `#393c40` |
| `kvp-parete` | solo il globo acceso | `bb1871a7-efd6-4c02-9160-ab72733c01ca` | `kvp-spenta` | coppia per il telefono. Fondo `#504643` `#2e2e32` `#232325` `#3e4348` `#414144` |
| `kvp-arco` | solo la lampada ad arco accesa | `8c5307b8-4c67-46c1-a51d-326c349cb805` | `kvp-spenta` | coppia per il telefono. Fondo `#2c2f35` `#2b2c31` `#232325` `#3c4147` `#504544` |
| `kvp-tavolo` | solo la lampada rosa accesa | `4dd55747-925e-4496-8f69-7b12b888df0e` | `kvp-spenta` | coppia per il telefono. Fondo `#2c2f35` `#2b2c31` `#232325` `#383f45` `#3b3e42` |
| `filo-inizio` | macro della lampada rosa spenta, foto di partenza del video | `4a839947-f2c5-4024-90fd-470591738ae5` | – | utile come fermo prima che i fotogrammi siano carichi; lampada x 15–58%. Fondo `#133050` `#14273f` `#09121d` `#1a1211` `#061222` |
| `filo/` | video: la mano entra, tira il cordino, la luce si accende, il cordino oscilla (120 fotogrammi) | `21357d8a-4b50-4de8-b496-2ce204b711b7` | – | 0–22 fermo; 24–40 mano; la luce si accende di colpo al fotogramma **39** (non è un taglio); poi solo oscillazione. Vuoto a destra (x 62–100%). Telefono: ritaglio verticale, lampada a sinistra, cordino a x 76%. |
| `esploso/` | video: la lampada rosa si apre in verticale (120 fotogrammi) | `62fe427c-43ea-4800-8414-785365162e89` | `tavolo` | 0–18 chiusa, 20–60 si apre, da 60 tutta aperta e quasi ferma: si può finire lo scroll a 90. Asse x 52%. Pezzi dall’alto: pomello, paralume, lampadina, portalampada, stelo, base. |
| `tavolo` | ritratto della lampada rosa su rosa | `ebc2cf6c-e096-41f2-a0ad-3b76228e320e` | – | lampada x 41–63%, y 27–87%; vuoto a sinistra (0–38%) e a destra in alto. Fondo `#f793a7` `#e97f93` `#b14b5a` `#faa1b8` `#b15162` |
| `tavolo-verde` | stessa lampada verde bosco su verde | `d1445153-7b79-4288-9489-e1d89dcecc97` | `tavolo` | coincide con `tavolo`: cambio tinta con maschera o taglio netto. Fondo `#22614a` `#104d38` `#002216` `#2c765c` `#002c1c` |
| `tavolo-crema` | crema su crema | `632ca978-d911-4b53-929d-f05e786cbbcc` | `tavolo` | unico fondo chiaro: testo scuro. Fondo `#e9dcca` `#dfcfb7` `#b59c7f` `#f2e2d4` `#b7a087` |
| `tavolo-blu` | blu su blu | `34998ba5-a407-447a-8ae9-736ef56d89a4` | `tavolo` | testo chiaro. Fondo `#003ea6` `#003594` `#001953` `#0056c3` `#001f5e` |
| `letto-spenta` | camera, notte, globo spento | `165f7c23-0ea4-4d32-8936-be875f11f4af` | – | globo x 91%, y 21%; vuoto: parete al centro x 35–80%, y 0–45%. Fondo `#0f58a2` `#1e2530` `#1a222e` `#1d1b17` `#212933` |
| `letto-accesa` | camera, globo acceso | `276ebda2-7f29-4b12-b279-a8fc42b69f3f` | `letto-spenta` | stessa formula di somma. Fondo `#0f58a3` `#3d3131` `#745444` `#26201a` `#4b3a38` |
| `cucina-spenta` | cucina, lampada ad arco spenta sopra il tavolo | `91c9fce3-8358-4f93-82bb-ad4ecd22b7a9` | – | lampada x 42%, y 18%; vuoto: parete x 52–82%, y 0–45%. Fondo `#232322` `#35353a` `#070e13` `#090703` `#201c17` |
| `cucina-accesa` | cucina, arco acceso | `45f4d96f-428d-41ba-a777-20510ee82d44` | `cucina-spenta` | stessa formula di somma. Fondo `#242322` `#3f373a` `#080f14` `#120c05` `#3e2a1d` |
| `scrivania-spenta` | scrivania, lampada rosa spenta | `e5e656f5-7f44-40a5-8964-c4db0eae082b` | – | lampada x 75%, y 35%; vuoto: parete x 18–46%, y 0–45%. Fondo `#011c3b` `#160f08` `#132333` `#0a0d10` `#0b0c0d` |
| `scrivania-accesa` | scrivania, lampada rosa accesa | `0e6e900c-f613-44e1-9dd8-5a61b0eb7a68` | `scrivania-spenta` | stessa formula di somma. Fondo `#011c3b` `#1d1109` `#22283a` `#0a0d10` `#1a1311` |
| `cordino` | macro del pomello in legno e del cordino | `927cd776-9fe2-4453-8994-c52624b630e4` | – | pomello x 65%, y 69%; vuoto in basso a sinistra. Fondo `#bd5553` `#ffcdcc` `#190502` `#011024` `#131113` |
| `smalto` | macro dello smalto e del bordo | `b4465f86-59a5-457b-b7cb-3f3ee22d7001` | – | soggetto x 30–100%; vuoto a sinistra e in basso. Fondo `#010a17` `#c86064` `#923b3c` `#000814` `#000105` |

`thumb.jpg` (900×1125) è la stanza verticale con le tre lampade accese, cioè la somma usata dal sito.
**Cordini.** Nella stanza orizzontale solo la lampada rosa ha il cordino in foto: pomello a x 97%, y 54%. Per globo e arco va disegnato sopra la foto: attacco del globo a x 18%, y 34%; attacco dell’arco a x 50,5%, y 27,5%.
Nella stanza verticale ci sono tutti e tre: pomello del globo a x 11%, y 31%; dell’arco a x 64%, y 39%; della rosa a x 93%, y 52%. Sono sottili: l’area da toccare va fatta più larga.
Controllo video: `filo` segnala un salto a 2,6 s, che è l’accensione voluta; `esploso` è un piano sequenza pulito.

## Crediti

foto 21 × 0,25 = 5,25 (compreso il rifacimento di letto-spenta e kvp-spenta) · video filo 8 s + esploso 6 s = 14 · totale 19,25 (spenta e accesa-tavolo erano già pronte, non contate)
