# FORNO CROSTANERA

- **Slug**: `crostanera` · **Settore**: `bakery` · **Collezione**: V6
- **Marchio di fantasia.** Ricerca web «Crostanera forno panificio»: nessun panificio con questo nome. Esistono nomi vicini
  («Crosta», «Forno Crosta»). Non è una verifica di marchio registrato.

## Prompt del committente (testuale)

> FORNO CROSTANERA (nome da verificare sul web prima di partire), panificio con pane a lievitazione naturale, pane scuro e prenotazione della pagnotta. Scena forte: dalla farina che cade all'impasto, alla cottura: il pane si gonfia, il taglio si apre e la crosta si scurisce, poi si spezza e si vede la mollica. Gesto: incidere il taglio sull'impasto con il dito o il mouse; il disegno scelto si ritrova sulla pagnotta cotta. Moderno e grafico, niente legno, spighe finte o carta da pacchi.

## Concept

Una pagnotta scura enorme su rosa pieno. Scorrendo, la farina cade e copre lo schermo; dal bianco nasce l'impasto, chi visita lo incide, la bocca
del forno scende e lo prende. Il pane cuoce (ripresa vera), esce con il taglio disegnato aperto sulla crosta, si spezza, la mollica riempie lo schermo
e allontanandosi diventa la fetta. Il taglio scelto si ritrova nella prenotazione, sullo scontrino.

- **Gesto**: `pane.js`. Il tratto diventa un campo di distanze; lo shader sposta la crosta ai lati, scava il solco e scopre l'interno. Mouse, dito
  (tratto che parte di lato; in verticale la pagina scorre), quattro tagli pronti da tastiera. Se nessuno incide, il taglio a croce si fa da solo.
- **Cottura**: ripresa Envato in un'unica inquadratura fissa, 56 fotogrammi scelti a movimento costante.
- **Pagnotta da incidere**: render Cycles visto dall'alto (cruda e cotta), con la crosta presa dalla fotografia vera. Sono a 700 px:
  i finali a 1200 px (`pagnotta.py cruda|cotta uscita 1200 24`) non sono stati fatti, la coda dei render era occupata.
- **Tipografia**: Familjen Grotesk (OFL), variabile, usata intorno a due pesi. Motivo: le lettere hanno piccole tacche, come incisioni.
- **Colori**: fondo `#f5aebe`, testo `#1c1210`, accento brace `#ec4c24`, farina `#ffffff`.
- **Bordo spezzato** fra le sezioni: la stessa rottura irregolare della crosta.

## Storyboard

| Scena | Scroll | Immagine | Passaggio |
|---|---|---|---|
| Apertura | 0–1 | pagnotta, briciole su più piani | la farina sale e copre |
| Impasto | 1–2 | render, cresce | — |
| Taglio | 2–3 | gesto | la bocca del forno scende |
| Forno | 3–4 | ripresa | il rosso scende con il pane |
| Pane cotto | 4–5 | render con il taglio | si spezza |
| Mollica | 5–6 | foto macro | riempie lo schermo |
| Fetta | 6–7 | foto | il rosa continua in «I pani» |

## File

`main.js` regia e sezioni · `pane.js` shader e tagli · `dati.js` pani, giorni, conservazione · `media/g`, `media/p` fotogrammi per schermo grande e
telefono · `scripts/v6-render/crostanera/` lavorazione delle immagini e render.

## Fonti

I siti dei panifici non erano raggiungibili da questo ambiente. Letti solo i riassunti nei risultati di ricerca, per sezioni e lessico:
https://www.dissapore.com/spesa/pane-delivery-i-grandi-panificatori-ora-spediscono-in-tutta-italia/ ·
https://www.gamberorosso.it/notizie/le-migliori-panetterie-artigianali-nel-nord-italia/ ·
https://www.scattidigusto.it/il-pane-piu-buono-ditalia-14-panifici-migliori

## Licenze Envato (progetto «Forno Crostanera», 24/12/2026)

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Video | Sourdough Bread Baking in Oven (Timelapse Loaf is Raised), SPY_studio | https://app.envato.com/stock-video/d67bd4e3-ccd3-4748-95c6-3be750f70fed | 4e01ed10-52c2-4c89-b8d6-bbeb1546ee77 |
| Foto | Artisan Sourdough Bread Loaf on a White Surface, Svetlana_Lazhko | https://app.envato.com/photos/56d42526-8ea4-4881-a944-311e86f2543e | b282c79c-4648-4f9c-8f0d-1102232d9adb |
| Foto | Artisan Bread Loaves on Beige Background, Top View, CastOfThousands | https://app.envato.com/photos/5e9cd74a-29dc-4608-afc4-17ff84b302b2 | 6bdff53f-fd5a-4f6d-8325-6d65938b10dd |
| Foto | Delicious Sliced Brown Bread on White Background, Svetlana_Lazhko | https://app.envato.com/photos/7f977459-e1f8-42dd-82f3-9d49b24cb611 | 934b0043-4594-4650-8a4b-53369faddcb1 |

`scripts/check-video.sh`: piano sequenza OK, nessun taglio. Ritocchi: pani scontornati, due piccole tacche del contorno chiuse, tono del video appena
schiarito. Nessuna persona ritratta.

## Dati

Pani, farine, pesi, calendario, allergeni e servizi sono esempi; i nomi dei pani sono dati alle fotografie, non le ricette vere dei pani ritratti.
Indirizzo, orari, telefono e prezzi non ci sono: vanno forniti dal cliente. Moduli dimostrativi, non inviano nulla. `noindex`.

## Checklist

- [x] Apertura che dice subito cosa vende, prodotto grande, elementi su più piani
- [x] Scena legata allo scroll, sempre in avanti; ripresa in piano sequenza
- [x] Gesto con mouse, tocco e tastiera, senza bloccare lo scroll
- [x] `prefers-reduced-motion`: pagina completa con immagini fisse
- [x] Schermate guardate a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844
- [x] Nessun errore in console, nessuno scorrimento orizzontale
- [ ] Fluidità su un telefono vero (qui solo browser simulato)
