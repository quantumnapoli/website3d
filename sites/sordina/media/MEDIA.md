# sordina · foto e video

Ogni foto ha due misure: `nome.webp` (lato lungo 2200) e `nome-p.webp` (1200, telefono). I video sono fotogrammi in `nome/g/NNN.webp` (1280×720) e `nome/p/NNN.webp`, con `dati.json`.
Le coordinate sono in percentuale della foto (x da sinistra, y dall'alto). Foto 16:9 = 2200×1235, verticali 9:16 = 1235×2200.
Le coppie folla / vuoto sono state riallineate: sulla persona lo scarto mediano è sotto 0,4 pixel dell'originale da 2736 (prima era fino a 3,4). Si possono sovrapporre e sfumare senza che il viso si muova.
I fondi pieni non sono una tinta sola: hanno la luce da sinistra. Per unire foto e pagina usa il colore del bordo indicato, oppure tieni la foto a tutto schermo.

| file | cosa mostra | job_id | allineato a | note per chi impagina |
|---|---|---|---|---|
| `folla.webp` | donna con cuffie corallo ferma in mezzo alla folla (kv) | ad369f15-4a94-41b2-a291-9a73eb64bec5 |  | viso a x 48, y 27; persona da x 32 a 69. Nessun vuoto: per il testo usa `vuota` o un velo |
| `vuota.webp` | stessa donna, incrocio deserto, un piccione | 8745ce45-b916-4e3e-9a9f-ed59bb98b618 | folla | vuoto a sinistra (x 0-30) e a destra (x 70-100), strisce pedonali in basso |
| `kvp.webp` | la folla, verticale | b0d76381-4163-4fea-bc32-6895ea1686e8 |  | viso a x 49, y 41; cielo e palazzo sopra (y 0-28) per il titolo |
| `vuotap.webp` | incrocio deserto, verticale | ef2a77f4-f815-4e4b-af63-aa65d4b4ded4 | kvp | come kvp |
| `metro.webp` | uomo con cuffie glicine in metropolitana piena | b54b2033-28d4-4780-8bf6-5faffb170a91 |  | viso a x 50, y 32; persona da x 32 a 69 |
| `metro-vuota.webp` | stesso uomo, vagone vuoto | 8b6b9ff2-8ee6-4e4d-a2cb-1c54d745e8cc | metro | sedili blu liberi ai lati |
| `ufficio.webp` | donna con cuffie lime in un ufficio pieno | 2a1a96c6-84a2-47e1-b52d-107c20c85b80 |  | viso a x 50, y 48; portatile in basso al centro |
| `ufficio-vuoto.webp` | stessa donna, ufficio vuoto e scrivanie sgombre | ae744dd8-6d37-4310-a422-d1af21be6239 | ufficio | tavoli liberi a sinistra e a destra (y 62-100) |
| `aereo.webp` | uomo con cuffie corallo che dorme in un aereo pieno | 8a904c0f-bd3e-4046-a6ad-5c6b04150fb2 |  | viso a x 50, y 46; persona da x 35 a 68 |
| `aereo-vuoto.webp` | stesso uomo, aereo vuoto | 500bbf76-fe33-4cd6-b97a-377171cef9a6 | aereo | file di sedili vuoti ai lati |
| `corallo.webp` | cuffie corallo su corallo (prodotto) | d3153739-58cd-4010-81ea-de6c9edf274d |  | soggetto da x 30 a 68; fondo da `#FF6B4C` a sinistra a `#D73D28` a destra; vuoto a sinistra e a destra |
| `glicine.webp` | cuffie glicine su glicine | 05bd0b79-19df-45da-8cfb-deadc2dad472 | corallo | fondo da `#D3A2EB` a `#A06DBB` |
| `lime.webp` | cuffie lime su lime | 447cec34-a109-4165-9c1b-f9e605927d8f | corallo | fondo da `#CDD93A` a `#96A909`: più scuro del `#CDEB3C` della scheda |
| `padiglione.webp` | cuscinetto in maglia, macro | 072703b0-b82a-4cce-8489-f813c6a5b37f |  | soggetto da x 37 a 100; vuoto a sinistra |
| `cerniera.webp` | cerniera fra archetto e padiglione, macro | 81bb9253-f7e2-414e-9f23-4334f9efb820 |  | soggetto da x 8 a 62; vuoto a destra |
| `borsa.webp` | cuffie che spuntano da una borsa di tela su una panchina | fee76466-1472-49dd-8d21-1af25758c38c |  | soggetto da x 33 a 98; vuoto a sinistra |
| `v-folla/` | 120 fotogrammi: la folla scorre veloce, lei resta immobile | ddc586c3-367e-4baf-b36e-7ebfca51619f | folla (fotogramma 000) | telefono: ritaglio verticale 540×720 sulla persona. Flusso costante, senza inizio né fine: per il ciclo va bene avanti e indietro |
| `v-pezzi/` | 120 fotogrammi: le cuffie si aprono in pezzi e si richiudono | 76585346-f16c-4177-8862-3f214785272c | corallo (000 e 119) | massima apertura dal fotogramma 40 al 60 circa; si torna esatti alla partenza. Aperte occupano da x 8 a 84 |
| `ufficio-gente.webp` | la folla di `ufficio` sulla scrivania sgombra di `ufficio-vuoto` | montaggio in casa | ufficio | serve a far sparire i colleghi a gruppi senza lasciare bordi sul tavolo |
| `padiglione-glicine.webp`, `cerniera-lime.webp` | le due macro riportate alla tinta della loro sezione | correzione colore in casa | padiglione, cerniera |  |
| `v-folla-v/` | la folla in movimento per i formati verticali, montata su `kvp` | montaggio in casa da `v-folla` e `kvp` | kvp | `g` e `p` hanno gli stessi fotogrammi |
| `m-*.webp` | maschere in grigio: chi deve restare (folla, kvp, metro, ufficio, aereo) e dove cede il cuscinetto (padiglione) | fatte in casa | la foto con lo stesso nome | le legge lo shader, non si mostrano |
| `thumb.jpg` | anteprima 900×1125 da kvp |  |  |  |

Colori del video riportati a quelli della foto di partenza e spostamento di 3 pixel corretto: `corallo.webp` e `v-pezzi/g/000.webp` si scambiano senza salto (la stessa cosa vale per `folla` e `v-folla`).

**Crediti**: 17 foto (4,25, compreso un rifacimento di `padiglione`) + video 6 s e 8 s (14,00) = **18,25**.
