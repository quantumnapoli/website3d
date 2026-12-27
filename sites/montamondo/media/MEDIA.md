# Montamondo · foto e video (Vol. 09)

Muse Image 2.0 (2736×1536) e Muse Video 2.0 (720p, 24 fps). Ogni foto ha `<nome>.webp` (2200 px) e `<nome>-p.webp` (1200 px, telefono).
Crediti spesi: **31,25** su 32 (25 foto = 6,25; Eiffel 5 s; gli altri quattro 4 s; Opera rifatta una volta).

**Fondo di giorno: `#FFFFFF` puro** su foto e fotogrammi, bordi compresi: si appoggiano su una pagina bianca senza stacco.
**Fondo di notte: `#00122E`** ai bordi di tutte e cinque le notti.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | i cinque plastici insieme | `f2e107f4-c6d1-4dbb-bc96-e567bc5ece23` | no | vuoto per il titolo in alto a sinistra, x 0-48, y 0-38 |
| `kvp` | i cinque plastici in verticale | `99922c63-e7f5-4483-a8b4-f2a3a073c6d8` | no | vuoto in alto, y 0-8, e a sinistra della torre fino a y 28 |
| `eiffel` | Torre Eiffel, metallo rosso | `68b89b8f-330d-4cde-b1c0-ece7c04cf64d` | base | al centro, x 26-74; vuoto ampio ai due lati |
| `colosseo` | Colosseo, travertino ocra | `074535ed-5d5b-4941-a87a-3a8884fcf3ad` | base | riempie il quadro, x 9-98 con l'ombra; testo sopra o sotto |
| `tower` | Tower Bridge, ferro blu | `4a7043ed-4cdc-4131-a591-5f0aa7729f39` | base | x 5-97, y 22-84; vuoto y 0-20 |
| `taj` | Taj Mahal, marmo rosa | `e5e3089e-c5ee-48d5-87bd-edcdc75f3e06` | base | x 7-94; vuoto in alto ai due lati della cupola |
| `opera` | Opera House, ceramica verde acqua | `7fd903bc-4db9-43d2-a691-cd36c9ed2319` | base | x 3-97; vuoto in alto a destra e a sinistra |
| `eiffel-notte` | luci accese, fondo blu | `fe7eef1c-2d4d-4bfc-b6a5-56e04cc36c27` | `eiffel` | |
| `colosseo-notte` | | `9e091f04-8fcf-4c1a-a968-5771a4529245` | `colosseo` | |
| `tower-notte` | | `78842045-f4db-41b0-9c5a-6a2f9f59d28b` | `tower` | |
| `taj-notte` | | `b4fd0d28-9d5e-4624-9e71-4027c3300317` | `taj` | |
| `opera-notte` | | `d537d5c4-9ea4-4161-aa7b-7f653756c972` | `opera` | |
| `eiffel-macro` | dettaglio con omini | `86958884-ac21-4aa8-8393-f3097ec2fa41` | no | |
| `colosseo-macro` | dettaglio con omini | `087809d0-dbfe-4905-8f5a-123d3b41e321` | no | |
| `tower-macro` | omini alla ringhiera, bus rosso | `26b97f1f-6879-41de-ac63-48e32d91bcc4` | no | bianco in alto a destra |
| `taj-macro` | dettaglio con omini | `94224968-6292-4bfa-b592-c17079d74354` | no | |
| `opera-macro` | dettaglio con omini | `291f004c-7f0b-4e78-88d5-5334f807090a` | no | |
| `monta-eiffel/` | 120 fotogrammi, dalla basetta alla punta | `d6039e2a-cc31-4080-947c-8e874b040e84` | ultimo = `eiffel` | |
| `monta-colosseo/` | 96 fotogrammi | `b8c23f74-e18f-4ba5-984d-5371d7289acd` | ultimo = `colosseo` | prima l'anello esterno, poi l'arena, poi i piani |
| `monta-tower/` | 96 fotogrammi | `9ae7dde5-ce96-41f9-a86d-462c1ff6d76e` + basetta `943a6bcb-fbb2-44b6-b084-293b50ac38a8` | ultimo = `tower` | vedi sotto |
| `monta-taj/` | 78 fotogrammi | `844d2114-a3fe-4ddf-89e5-cd200928a4ab` | ultimo = `taj` | la terrazza compare in fretta, fotogrammi 7-14 |
| `monta-opera/` | 77 fotogrammi | `a3749c56-b37e-46be-b680-0ceeb7eeebf2` | ultimo = `opera` | i gusci crescono cavi, con le nervature a vista |
| `thumb.jpg` | i cinque plastici, 900×1125 | da `kvp` | | margini bianchi aggiunti ai lati |

I cinque cantieri sono generati come smontaggio dall'alto verso il basso e poi invertiti: così l'ultimo fotogramma è la foto finita e nessun pezzo vola.
Posizione e colore dei fotogrammi sono corretti sulla foto: alla fine si può passare a `<nome>.webp` in alta definizione. Residuo tipico sotto 1 px (su 1920), qualche dettaglio di omini e verde fino a 3 e oltre: meglio una sfumatura breve che un cambio netto.
Foto e fotogrammi hanno proporzioni appena diverse (1,781 e 1,778): metterli tutti e due in `object-fit: cover` centrato nello stesso riquadro. Allineati in alto scivolano di circa 2 px.
Notti sul giorno: residuo tipico 1-2 px, ma omini, alberi e lucine non sono identici. In `eiffel-notte` la cima è circa 3 px più a destra e l'antenna è un po' diversa: fare il passaggio in dissolvenza, non con una tendina che taglia la torre.
Il numero di fotogrammi è diverso per ogni monumento: leggerlo da `dati.json`.

Ponte: Muse aveva cancellato anche la parte alta della basetta e la barchetta insieme al ponte. Sopra la linea di lavoro è stata rimessa la foto della
basetta vuota (`tower-base`, stesso set); è un montaggio locale, non un'altra ripresa. Le sommità delle torri restano tagliate dritte mentre crescono.
Le vecchie cartelle `g/` e `p/` e le foto `sydney`, `tajmahal`, `towerbridge` sono del sito precedente.
Proporzioni e dettagli sono verosimili ma non sono un rilievo: altezze e dati vanno presi dalle fonti, non misurati qui.

## File ricavati in locale (nessun credito)

| file | da dove viene | a cosa serve |
|---|---|---|
| `kv-vuoto.webp`, `-p` | `kv` con i monumenti tolti e le basette vuote ridipinte | apertura: da qui i cinque crescono, qui si torna smontando |
| `kvp-vuoto.webp`, `-p` | lo stesso da `kvp` | telefono |
| `kv-mappa.png`, `kvp-mappa.png` | rosso = quale monumento (indice × 40), verde = quando compare, blu = dove cresce qualcosa | shader dell'apertura e puntatore |
| `puntini.json` | contorno di `eiffel`, `tower`, `taj` ricavato dalla differenza con il primo fotogramma | `[x, y, quando]`: decimillesimi della foto e centesimi di montaggio; ogni punto sa quando il suo pezzo lo copre |
| `omini/*.webp` | undici personaggi scontornati dai `*-macro` | «Nella scatola ci sono anche loro.» |

`kv-vuoto` e `kvp-vuoto` sono allineati al pixel con `kv` e `kvp`: se si rifanno le foto vanno rifatti anche questi e le mappe.
