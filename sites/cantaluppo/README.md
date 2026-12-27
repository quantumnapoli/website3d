# BIRRIFICIO CANTALUPPO

- **Slug**: `cantaluppo` · **Settore**: `beer` · **Collezione**: V6
- **Marchio di fantasia.** Ricerca web «"Cantaluppo" birrificio birra»: nessun birrificio trovato con questo nome (non è una verifica di marchio registrato).

## Prompt del committente (testuale)

> BIRRIFICIO CANTALUPPO, birra artigianale con spaccio e visite. Scena forte: dal malto e dal luppolo al bicchiere: la birra riempie il bicchiere, bollicine, schiuma che monta e trabocca appena, condensa sul vetro. Valuta con onestà se il liquido viene meglio renderizzato (bicchiere, bottiglia e lattina sì) o con una ripresa Envato in un'unica inquadratura, e scegli la cosa più bella. Gesto: spillare tenendo premuta la leva (il bicchiere si riempie, si può sbagliare la schiuma), scegliendo lo stile di birra (colore vero diverso). Fresco e moderno, niente pub finto antico, niente legno e lavagna. Dichiara che è riservato ai maggiorenni e invita a bere responsabilmente.

## Concept

Un bicchiere enorme su un fondo che cambia colore con la birra scelta. Scorrendo ci si tuffa dentro: malto e luppolo cadono nella birra,
la schiuma sale, pulisce lo schermo e lascia il bicchiere vuoto, che si riempie seguendo lo scroll. Le quattro birre salgono come livelli
di liquido con le loro lattine; poi si spilla con la leva, si chiede una visita, si compone il cartone da dodici.

- **Liquido: ripresa vera, non render.** Una sola inquadratura fissa di 101 secondi: vuoto, getto, schiuma, trabocco. Più bella di qualunque
  simulazione ottenibile qui. Lattine, spina e chicchi di malto sono invece renderizzati in Cycles.
- **Fondo e colore.** Ogni fotogramma porta la propria maschera; lo shader appoggia il vetro sul colore della pagina e ricalcola la birra
  come assorbimento della luce (`vetro.js`). I quattro colori nascono quindi dalla stessa ripresa.
- **Tipografia**: Onest (OFL), pesi 450 e 700.
- **Colori**: fondo `#c3e4f2` (varia: `#c4ecd2`, `#ffd3c6`, `#cfdad8`), testo `#0c2a21`, accento `#0f8f56`, giallo `#ffcb2e`.

## File

| File | Cosa fa |
|---|---|
| `main.js` | regia: percorso, quattro birre, spillatura, visite, cartone |
| `vetro.js` | shader del bicchiere e lettore di sequenze |
| `dati.js` | le quattro birre · `schiuma.js` altezza della schiuma per fotogramma · `cono.js` disegno del luppolo (logo, etichette) |
| `media/g`, `media/p` | 120 fotogrammi, schermo grande e telefono |
| `media/spilla.mp4` | la stessa ripresa per il gesto · `media/lattine/<id>` mezzo giro in 18 pose (l'etichetta si ripete) |

Script dei render e della lavorazione: `scripts/v6-render/cantaluppo/`.

## Fonti

Lette solo nelle pagine dei risultati di ricerca (i siti dei birrifici non erano raggiungibili da questo ambiente), per sezioni e lessico:
https://freedome.it/attivita/degustazione-birra-nizza-monferrato/ ·
https://www.holidoit.com/e/visita-e-degustazione-di-birra-nelle-langhe ·
https://www.holidoit.com/e/visita-di-un-birrificio-artigianale-con-degustazione-di-birre-a-manerba-del-garda

## Licenze Envato (progetto «BIRRIFICIO CANTALUPPO», 23/12/2026)

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Video | Golden Beer Pouring Into Glass Creates Frothy Head, yoycg | https://app.envato.com/stock-video/9a10e2b0-9b92-41a9-b49b-869cd26f9b8e | e81e0c90-46cf-4f59-8f0e-018f7bd1793b |
| Foto | Green Hops on a Vine Against White Background, magone | https://app.envato.com/photos/8dd5f8cb-4997-4c3c-ae23-8729e7b4c125 | e987d80f-1764-4c6c-92b5-350cb07fb348 |
| Foto | Stainless Steel Tanks in a Modern Industrial Setting, AnnaStills | https://app.envato.com/photos/12a68a0e-4b8f-40c4-9053-81604687544d | dfebe479-cf4c-4893-8d2d-d589ec8343b0 |
| Foto | Falling Malted Grains on White Background for Beer, aetb | https://app.envato.com/photos/c2c052d7-a872-48da-a293-27742a6c06b2 | 73673e73-f334-407d-b4ff-f3f611b2ff02 (scaricata, non usata nella pagina) |

**Ritocchi**: nel video fondo portato a bianco e tolto, colore della birra ricalcolato, nel bicchiere finale dell'apertura cancellata la colata
di schiuma; luppolo scontornato in rami, coni e foglia. Nessuna persona ritratta.

## Dati

Birre, visite, spaccio e fusti sono esempi. Le gradazioni sono gli intervalli tipici dello stile, non misure. Indirizzo, orari e prezzi non ci
sono: vanno forniti dal cliente. Moduli dimostrativi, non inviano nulla. `noindex`.

## Checklist

- [x] Prima schermata: nome, cosa vende, prodotto grande, oggetti su più piani
- [x] Sequenza di 120 fotogrammi sempre in avanti
- [x] Gesto con mouse, tocco e tastiera
- [x] Movimento ridotto: pagina completa con immagini ferme
- [x] Riservato ai maggiorenni e invito a bere responsabilmente
- [ ] Prova su telefoni veri
