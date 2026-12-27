# Media di lastra

Foto: `<nome>.webp` (lato lungo 2200) e `<nome>-p.webp` (1200). Video: cartelle con `g/` (1280×720), `p/` (telefono) e `dati.json`.
Posizioni in percentuale di larghezza (x) e altezza (y) della foto. Fondo: angolo alto sinistro, alto centro, alto destro, basso sinistro, basso destro.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `kv` | telefono chiuso con la lama di luce | `f697d6bf-03b2-4394-aadb-166e937ce94a` | – | telefono x 27–71%, y 7–90%, inclinato; vuoto a sinistra (0–25%) e a destra (73–100%). Fondo `#000351` `#0019a0` `#000763` `#000973` `#000f83` |
| `dentro` | lo stesso telefono trasparente | `5986d78a-031a-490e-b783-02b32e951186` | `kv` | coincide con `kv` (scarto mediano 0,2 px su 2736): si scopre con una maschera, senza dissolvenza. Fondo `#000251` `#001ba2` `#000760` `#00096f` `#000f7e` |
| `kv-pulito` | telefono chiuso **senza** lama di luce | `89388a7a-6e1c-4d3c-a252-32e4f7da8242` | `kv` | da usare se la lama la disegna il sito. Fondo `#00014d` `#0018a0` `#00065e` `#00076a` `#000c75` |
| `dentro-pulito` | telefono trasparente **senza** lama | `9d2838c9-a23d-4db2-928b-1d3d00f28b9f` | `kv` | coppia consigliata per il gesto: `kv-pulito` sotto, `dentro-pulito` nella maschera, lama disegnata nello shader. Inclinazione della lama nella foto: da 67% / 25% a 45% / 74%. Fondo `#000150` `#001ba2` `#00075f` `#000764` `#000d70` |
| `kvp` | telefono chiuso (telefono, verticale) | `3031878a-039f-4c97-b487-3ff73f44d807` | – | x 14–80%, y 31–83%; vuoto nel 30% in alto. Fondo `#000039` `#00014f` `#010026` `#000253` `#00034f` |
| `dentrop` | trasparente verticale | `8890a497-aba1-4f9c-86d7-f83311476eaf` | `kvp` | coincide con `kvp`. Fondo `#00003c` `#000152` `#000025` `#00024c` `#000246` |
| `kvp-pulito` | verticale chiuso senza lama | `ecfcefe5-e9d8-4511-a6dc-658c1d2b8713` | `kvp` | Fondo `#00003b` `#000050` `#000025` `#00014f` `#000248` |
| `dentrop-pulito` | verticale trasparente senza lama | `af8887a8-c1e3-4697-a7a5-a33304806c2c` | `kvp` | coppia consigliata su telefono con `kvp-pulito`. Fondo `#00003d` `#000153` `#000026` `#000149` `#000146` |
| `corallo` | colore corallo | `bbd77187-ddd2-41d8-aeb4-1b9845147daf` | `kv` | tinta piena `#b4272a` ai bordi, più chiara al centro. Fondo `#3d000b` `#b4272a` `#4a020e` `#5e0612` `#750f18` |
| `bosco` | colore verde bosco | `1bc9f005-ad2f-4540-bda1-3255a522ee72` | `kv` | fondo molto scuro ai lati: testo chiaro. Fondo `#001307` `#003119` `#001a0b` `#001d0c` `#00200e` |
| `sabbia` | colore sabbia | `6454766c-8044-4862-a4b4-e5a563d08da5` | `kv` | Fondo `#56371e` `#b48257` `#5f3d23` `#6a462b` `#7a5031` |
| `strati/` | video: il telefono si gira e si apre in sei strati (120 fotogrammi) | `92121bbe-4888-4ec4-8812-192761be61c2` | parte da `kv` | telefono 16:9; soggetto fra x 25% e 88%. Ultimo fotogramma simile a `strati-aperto` |
| `strati-aperto` | i sei strati distanziati | `1ba46fba-865a-4134-a0fa-f2510ab90f69` | – | diagonale x 26–87%, y 6–94%; vuoto in alto a sinistra e in basso a destra. Fondo `#00014e` `#001aa4` `#000762` `#000663` `#000d74` |
| `lenti` | obiettivo di fronte | `80297fa1-69ed-4c89-be05-a31d7bdbd436` | – | cerchio al centro, raggio circa 25% della larghezza. Fondo `#1b44cd` `#0c41ce` `#0132ba` `#01259c` `#011f8f` |
| `obiettivo/` | video: la camera entra nelle lenti fino al sensore (120 fotogrammi) | `b94f2301-dad5-4bf3-9a32-e8ae6cac80fc` | parte da `lenti`, finisce su `sensore` | telefono 3:4 centrato. Ritmo già uniformato: usare lo scroll lineare. Da un terzo in poi il fondo è nero: testo chiaro |
| `sensore` | il sensore | `044109d6-1c67-45fe-8673-833e16b59bc2` | – | x 24–76%, y 18–83%. Fondo `#000336` `#010219` `#000234` `#000338` `#000236` |
| `fronte` | telefono di fronte, schermo nero | `fff7ba55-8658-4e2a-96d6-01033181d9b9` | – | rettangolo dello schermo nella foto: left 20,51% top 13,30% width 58,92% height 73,21%. Fondo `#000863` `#001285` `#000760` `#00138a` `#001181` |
| `fronte-taglio` | lo stesso, scontornato (trasparente) | `fff7ba55-8658-4e2a-96d6-01033181d9b9` | `fronte` | **schermo: left 3,586% top 1,263% width 92,725% height 97,328%**, angoli raggio 15,5% della larghezza dello schermo; proporzioni 976 × 2058. Piccola fotocamera nera in alto al centro: tenere libero il primo 7% dell'interfaccia |
| `piazza-giorno` | piazza di paese a mezzogiorno | `8367299b-192d-4bc8-9d4e-3f5491d178a5` | – | cane, fontana, bar a destra; il cielo in alto a sinistra è l'unico vuoto. Fondo `#8b7c68` `#a5978c` `#927357` `#9a8971` `#97866c` |
| `piazza-notte` | la stessa piazza di notte | `6734b62a-5ad2-4729-a03c-9bab0f8ff3c6` | `piazza-giorno` | coincide (scarto mediano 0,1 px). Le due persone del giorno di notte non ci sono. Fondo `#1b171b` `#0a1125` `#20130f` `#171924` `#201d22` |
| `bordo` | il profilo in metallo | `7afc3d9c-e4fe-47c5-b78f-ad9fed35898a` | – | diagonale dal basso a sinistra; vuoto in alto a sinistra e in basso a destra. Fondo `#001586` `#001b8f` `#00000c` `#000311` `#000f5a` |
| `banco` | riparazione sul banco | `11bc2e5c-2df3-4186-bccf-451ba936c416` | – | mani x 47–90% in alto, telefono x 25–55%; angolo in basso a destra scuro e libero |
| `mano` | donna che usa il telefono di sera | `146fad5f-e374-486d-a9a4-7c22ff21769d` | – | viso a 65% / 25%, telefono a 55% / 68%; metà sinistra scura e libera |

`thumb.jpg`: copertina 900×1125 da `kvp`.

Crediti (a listino: 0,25 a foto, 1 al secondo di video): foto 20 × 0,25 = 5 · video `strati` 8 s e `obiettivo` 8 s = 16 · **totale 21,00** (`kv` e `dentro` erano già pronte, non contate).

Prima di uniformare il ritmo, `check-video.sh` segnalava su `obiettivo` un salto a 3,6 s: è il passaggio rapido fra due lenti, non un taglio; sulla versione consegnata il controllo è pulito.

## Ritocchi fatti impaginando (nessuna nuova generazione)

- `bordo`, `sensore`: tolti granelli di polvere e un pelo dall'originale in `raw/lastra/`.
- `piazza-notte`, `piazza-giorno`: ritagliate allo stesso modo (2700×1516 dell'originale) per eliminare una riga sporca in basso; restano allineate.
- `fronte-corallo`, `fronte-bosco`, `fronte-sabbia`: cornice di `fronte-taglio` ricolorata, stesse misure e stesso rettangolo dello schermo.
