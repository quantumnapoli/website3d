# Voltastella · foto e video (Vol. 09)

Muse Image 2.0 (2736×1536) e Muse Video 2.0 (720p, 24 fps). Ogni foto ha `<nome>.webp` (2200 px) e `<nome>-p.webp` (1200 px, telefono).
Crediti spesi: **27,5** (14 foto = 3,5; `cupola` 8 s; `saturno` 10 s scartato e rifatto in 6 s).

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `sala-luci` | la cupola con il pubblico, luci accese | `bc73c7dd-69e7-4388-8748-e180ed1d053c` | base | cupola vuota y 0-55: titolo scuro; proiettore al centro, x 45-55, y 58-80 |
| `sala-buio` | stessa sala, Via Lattea proiettata | `c3577a95-badd-4214-bfbd-989bcb352d10` | `sala-luci` | Via Lattea in diagonale da (50, 55) a (90, 5); vuoto a sinistra |
| `kvp` | sala in verticale, luci accese | `cacd3a82-bc1e-4303-bbe2-79e2db452810` | base | vuoto y 0-65 |
| `kvp-buio` | sala in verticale, stelle | `deb48cd7-5e40-4b1b-9fc2-7db13eb148eb` | `kvp` | qualche spettatore cambia di poco posa |
| `saturno` | Saturno intero su nero | `37685d8f-4272-471b-a3fc-78a16c4c53fe` | base del video | fondo `#000000` |
| `luna` | Luna crescente oltre il primo quarto | `2e666176-61bd-42a5-a9ff-1e84e88fbe18` | no | fondo `#000000`; vuoto ai lati |
| `giove` | Giove con la Macchia Rossa, un satellite e la sua ombra | `6f1873d0-49b4-4990-a2ae-e59c270314b4` | no | fondo `#000000`; satellite a x 8 |
| `anelli` | dentro gli anelli: blocchi di ghiaccio | `b5c3e775-1fd5-42b4-b33e-eda3014e0569` | no | in più rispetto alla scheda; vuoto nero in alto, x 40-65 |
| `proiettore` | macro del proiettore di stelle | `9f06a2a2-85f9-4489-898a-a62312332299` | no | soggetto a destra, vuoto x 0-45; fondo `#00030C` |
| `classe` | scolaresca di spalle sotto la cupola | `05c9b341-627e-4aaf-88cf-5392da8f419f` | no | |
| `telescopio` | serata al telescopio al tramonto | `3a4d8993-37b7-4707-9738-fafeebff874c` | no | cielo vuoto x 40-100, y 0-45, `#1A2F5E` |
| `oculare` | Saturno nell'oculare | `0c88dfba-2dbc-42a9-b614-99a991dfc6cf` | no | cerchio completo, centro (50, 50), raggio 43% dell'altezza; nero fuori. Per la messa a fuoco basta sfocarlo |
| `esterno` | il planetario al crepuscolo | `45b8f8d5-4468-438a-b93b-8b35e3408edd` | no | cielo vuoto in alto a sinistra |
| `cupola/` | 120 fotogrammi: si spengono le luci, escono le stelle, la camera sale | `a99cfa84-fd2f-49d4-adae-9b7a6c8af3e4` | 000 = `sala-luci` | alla fine cielo a tutto campo. Telefono: ritaglio 3:4 centrato |
| `saturno/` | 144 fotogrammi: dal pianeta intero agli anelli, poi dentro il ghiaccio | `8c0fe911-3adf-476b-b253-bf87d294c20b` | 000 = `saturno` | dentro gli anelli dall'80 circa. Telefono: ritaglio 3:4 spostato a destra |
| `thumb.jpg` | la cupola al buio con Orione unito, 900×1125 | scatto della pagina | | |

Luna, Giove e Saturno: immagini generate usando come riferimento le foto NASA già presenti nel sito (`disco-luna`, `disco-giove`, `disco-saturno`). Sono ritratti verosimili, **non** fotografie: non presentarle come foto NASA.
Per Giove la fonte del riferimento cita anche CC BY 3.0 (vedi README): lasciare l'attribuzione nel footer, scritta come «da un'immagine di».
Primo fotogramma di `cupola` su `sala-luci`: in genere 2 px (su 1920), fino a 4-6 in basso a destra. Primo di `saturno/` su `saturno`: circa 2 px sul bordo del pianeta, fino a 5 alle punte degli anelli.
Foto e fotogrammi hanno proporzioni appena diverse (1,781 e 1,778): metterli tutti e due in `object-fit: cover` centrato nello stesso riquadro. Allineati in alto scivolano di circa 2 px.
`sala-buio` coincide con `sala-luci` in cupola e proiettore (1 px circa); gli spettatori cambiano un poco.
Le distanze fra i blocchi in `anelli` e nel video sono ravvicinate per renderle leggibili.
Controllo video: `check-video.sh` segnala una dissolvenza a 0,5 s in `cupola` (sono le luci di sala che si abbassano) e salti a 3,5-3,8 s in `saturno`
(blocchi di ghiaccio che passano vicini alla camera). Riguardati fotogramma per fotogramma: è un'unica ripresa in entrambi i casi.
La versione scartata di `saturno` mostrava sassi marroni su un terreno: sbagliata, gli anelli sono ghiaccio e non hanno un suolo.
La vecchia `cupola.webp` è del sito precedente.
