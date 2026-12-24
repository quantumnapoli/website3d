# SERRAMENTI LUCESPINA

Sito n. 4 della Collection Vol. 06 (`docs/COLLECTION-VOL6.md`). Azienda inventata: finestre e porte finestre su misura, con posa.

## Richiesta del committente (testuale)

> No, già ce l'abbiamo. Fai tutti i nomi, fai tutti quelli nuovi: piscine, gioielli, birrificio, serramenti, padel. Vai, falli tutti e 36.

Riga della tabella: «La finestra si monta strato per strato; fuori cambia stagione» · «Apre l'anta: entra il mondo di fuori».

## Concept

- **Settore**: serramenti (`sector`: `home`). **Slug**: `lucespina`.
- Una stanza gialla, una finestra bianca, lo stesso albero nelle quattro stagioni.
- **Hero**: finestra spalancata a grandezza piena, petali che entrano nella stanza, nome e frase concreta.
- **Scena forte**: si vola fuori dalla finestra; compare lo spaccato del profilo, tagliato a metà altezza, e cresce pezzo per pezzo
  (telaio, camere, acciaio, anta, ferramenta, guarnizioni, tre vetri, fermavetro). Poi il taglio sale, la camera arretra e la finestra è montata.
- **Stagioni**: la luce della stanza è renderizzata una volta per stagione, il paesaggio cambia con una passata morbida.
- **Gesto**: la maniglia si trascina (mouse e dito), si tocca o si usa da tastiera (Invio, frecce). Chi scorre senza farlo vede comunque la finestra aprirsi.
- **Sezioni**: materiali e colori, tipi di apertura, posa, preventivo con misura trascinabile.
- **Carattere**: Afacad (OFL), disegnato per le scritte sulle facciate delle case. Pesi 400 e 600.
- **Colori**: muro `#f0cf80`, testo `#14283a`, bianco `#ffffff`, blu brocca `#26527a`.

## Tecnica

- Una sola tela 2D: dietro il paesaggio (foto), davanti la stanza (fotogrammi webp con i vetri trasparenti). Nessun WebGL.
- `media/g/` schermi larghi (1400×860: 50 fotogrammi di montaggio, 18 di apertura, 3 luci di stagione); `media/p/` schermi verticali
  (640×1280: 40, 14, 3), con una finestra più stretta e alta modellata apposta.
- `quadri.js`: posizione di finestra, maniglia e pezzi in ogni fotogramma (generato). `dati.js`: testi.
- Modello, materiali, luci e conversione: `scripts/v6-render/lucespina/` (Cycles via `bpy`).
- `?fermo` mostra la versione senza movimento (la stessa di `prefers-reduced-motion`).

## Fotografie (Envato Elements, licenza di progetto «SERRAMENTI LUCESPINA», 23/12/2026)

| Uso | Titolo | Autore | Pagina | Licenza |
|---|---|---|---|---|
| Le quattro stagioni | Four Seasons Tree Collage on a Sunny Day | byrdyak | https://app.envato.com/photos/4f428da5-c40b-4119-aca4-19b9b49a4838 | 47f9448c-46ff-44ac-b44b-17f6c4314b86 |
| Posa | Window Installation with Electric Screwdriver by Adult | DragonImages | https://app.envato.com/photos/2bdad7b8-f99c-4b26-b958-da8c030be362 | 19cbfd7f-c2dd-465b-8bd2-f94ab0ee7828 |
| Officina | Close-up of Hands Installing Metal Hardware on a White Window Frame | Iakobchuk | https://app.envato.com/photos/183a81da-9017-4bfe-b7ae-323e8a7f4ee9 | 300fe7a7-7462-423b-9b18-190b7bfa9352 |

Le foto delle stagioni sono ritagliate e allineate sul tronco; il prato in primo piano è allungato per arrivare al davanzale.

## Settore: cosa comunicano loro, cosa facciamo noi

Le pagine delle aziende non erano apribili dalla sessione (rete limitata): il confronto si basa sugli estratti dei risultati di ricerca.

| Fonte | Cosa comunica | Qui |
|---|---|---|
| https://www.reteimprese.it/crespi | Preventivo, rilievo misure, posa, nessun minimo | Percorso dal rilievo alla regolazione |
| https://www.fossatiserramenti.it/wp-content/uploads/2026/04/Catalogo-Vision-76_2026.pdf | Linee in PVC, legno, alluminio; rinforzi in acciaio | Spaccato interattivo, finiture |
| https://www.cosedicasa.com/ristrutturare/finestre/ristrutturazione-finestre/finestre-tipi-di-apertura-78040 | Tipi di apertura e materiali | «Come vuoi che si apra?» |

## Limiti

- Nome segnato ✓ nella tabella della collezione (ricerca sul web): nessuna verifica nel registro dei marchi.
- Lo spaccato è un profilo in PVC semplificato; nessun valore di isolamento o certificazione è dichiarato.
- Il modulo non invia dati.

## Verifiche (24/12/2026)

- [x] `scripts/test-sites.mjs --only=lucespina`: PASS
- [x] Schermate guardate a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844: nessun errore, nessuno scroll orizzontale
- [x] Maniglia con mouse, tocco, trascinamento col dito, Invio e frecce; lo scroll della pagina passa sempre
- [x] Finiture, misura trascinabile, riepilogo e controllo del modulo
- [x] `prefers-reduced-motion`: pagina completa con immagini ferme
- [x] Pagina sotto i 10 MB, immagini sotto i 400 KB
- [ ] Fluidità su un telefono vero e su Safari: non provata (solo Chromium)
