# VETRERIA SOFFIOLENTO

- **Slug**: `soffiolento` · **Settore**: `glass` · **Collezione**: V6, n. 16
- **Marchio di fantasia.** Ricerca web del nome con «vetreria»: nessun omonimo trovato (non è una verifica di marchio registrato).

## Prompt del committente (testuale)

> Il tuo sito è il n. 16: slug `soffiolento`, il laboratorio di vetro soffiato […]. Usa una ripresa vera Envato di soffiatura (bolla incandescente sulla canna) legata allo scroll e foto vere di vasi e bicchieri scontornabili; in alternativa vetro in WebGL con rifrazione, solo se credibile. Scena forte: la bolla incandescente si gonfia fino a riempire lo schermo e raffreddandosi diventa vetro trasparente colorato, attraverso cui si vede la sezione dopo. Gesto: soffiare tenendo premuto (mouse, dito, barra spaziatrice) per dare forma e colore al proprio vaso; nessun microfono. Sezioni concrete: vasi, bicchieri, lampade, pezzi su misura, provare a soffiare in laboratorio. Dentro la collezione c'è già Velmara Gioielli con una colata d'oro su fondo scuro: la tua apertura deve essere chiara, luminosa e diversa.

Riga di `docs/COLLECTION-VOL6.md`: «Vetro soffiato · La bolla incandescente diventa vaso · Tiene premuto e soffia».

## Concept

La «o» di Soffiolento è una bolla vera. Scorrendo cresce, spinge via le lettere e i vasi, riempie lo schermo, si raffredda dal bordo al
cuore e diventa vetro color acqua: dietro, rifratti, si vedono i vasi della sezione dopo. Poi il vetro si apre dal centro.

- **Bolla**: ripresa vera, un solo piano sequenza, vista di fronte. Lo shader (`bolla.js`) la usa anche come rilievo della lente quando è fredda.
- **Vasi, bicchieri, lampada**: foto vere. Ombre colorate ottenute dalla stessa foto, che girano con lo scroll.
- **Gesto**: vaso in WebGL2 (`vaso.js`), un raggio per pixel che attraversa le due pareti. Si gonfia all'altezza del puntatore; tasti: spazio o
  invio per soffiare, frecce su e giù per l'altezza. Lo scorrimento col dito resta libero. Il vaso finito passa alla richiesta.
- **Passaggi**: foro nel vetro, strisce lungo le ombre dei bicchieri, sera che scende a cupola, luce dell'ultima lampada che si allarga, forno che si apre.
- **Tipografia**: Quicksand (OFL), pesi 300 e 500: aste con la punta tonda come un filo di vetro e una «o» che è un cerchio vero.
- **Colori**: fondo `#eef2f2`, testo `#221b3a`, accento `#f4581c`; sera `#221b3a`, forno `#ffa63d` → `#ff7a35`.
- **Zero render Blender.**

## File

| File | Cosa fa |
|---|---|
| `main.js` | regia, sezioni, gesto, modulo |
| `bolla.js` | shader della «o»: caldo, freddo, foro |
| `vaso.js` | profilo del vaso soffiato e resa del vetro |
| `dati.js` | vasi, bicchieri, vetri della lampada, colori |
| `media/bolla.*`, `bolla-p.mp4` | la ripresa in ciclo, schermo grande e telefono |

Lavorazione delle immagini: `scripts/v6-render/soffiolento/`. `?fermo` nell'indirizzo mostra la versione ferma.

## Fonti

Lette solo nei risultati di ricerca, per sezioni e lessico: https://www.funbooker.com/it · https://www.headout.com/it ·
https://www.visittuscany.com/it/offerte/la-magia-del-vetro-soffiato · https://museovetro.visitmuve.it

## Licenze Envato (progetto «VETRERIA SOFFIOLENTO», 24/12/2026)

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Video | Orange Glass Vase with Swirling Reflections, Kmeel_films | https://app.envato.com/stock-video/96c07157-1cd7-4831-ac78-ec1b4b8828b2 | 1d374a60-f1e2-4ae6-9faa-d4a4b6d8ab48 |
| Foto | Four Colorful Textured Glass Vases Isolated on White Background, africaimages | https://app.envato.com/photos/c17107e7-fb40-4557-b12e-c8fbbeb423a7 | 2036a301-ffef-428e-87c6-47c1d1240edd |
| Foto | Colorful Glassware Creates a Kaleidoscope of Refracted Light, Rawpixel | https://app.envato.com/photos/45e356a9-1246-4e4b-b7f2-7dab0f493b5f | 0695e331-d07f-4533-99a1-41ccb3938bfd |
| Foto | Abstract Glass Spheres Lighting Fixture Modern Design, PedaltotheStock | https://app.envato.com/photos/7f58e352-4fb2-4556-b530-c5bd79d8e5a5 | 9f430761-6e45-4003-ab59-57d175d45dd9 |

**Ritocchi**: nella ripresa la bolla è isolata, centrata, con i due spicchi tagliati dall'inquadratura ricostruiti per specchio e il ciclo
chiuso da una dissolvenza di 30 fotogrammi; vasi scontornati con trasparenza vera; fondo dei bicchieri portato a bianco; lampada con versione
spenta ricavata dalla stessa foto. Nessuna persona ritratta.

## Dati

Prodotti, colori, misure del vaso e modalità della prova sono esempi. Indirizzo, orari, prezzi e date vanno forniti dal cliente.
Il modulo non invia nulla. `noindex`.

## Checklist

- [x] Prima schermata: nome, prodotto grande, frase concreta
- [x] Scena legata allo scroll, sempre in avanti
- [x] Gesto con mouse, dito e tastiera
- [x] 390×844, 820×1180, 1366×640, 1440×810, 1920×1080, movimento ridotto, nessun errore in console
- [ ] Prova su telefoni veri e su Safari
