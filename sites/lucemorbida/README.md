# LUCEMORBIDA

- **Slug**: `lucemorbida` · **Settore**: `lighting` · **Collezione**: V6, n. 24
- **Marchio di fantasia.** Ricerca web del nome con «lampade illuminazione negozio»: nessun omonimo trovato (non è una verifica di marchio registrato).

## Prompt del committente (testuale)

> Il tuo sito è il n. 24: slug `lucemorbida`, le lampade […]. Usa foto e riprese vere Envato (massimo 2 video e 3 foto: lampade vere scontornabili, stanza da illuminare) e WebGL per la luce che cade davvero su muri e oggetti. Scena forte: lampade vere colorate pendono grandi nello schermo e oscillano con lo scroll; la luce si sposta, le ombre girano e cambiano la stanza. Gesto: tiri la cordicella e la lampada si accende, poi regoli intensità, calore e posizione trascinandola (mouse, dito, tastiera). Lumecera (candele, già online) ha già la stanza che si fa sera e le candele accese col fiammifero: distinguiti nettamente, qui il protagonista è la luce che si regola e si sposta. Sezioni concrete: sospensioni, da tavolo, da terra, da parete, su misura per case e locali, quale luce per quale stanza (temperatura e lumen spiegati semplice, dati corretti), materiali, come sono fatte, riparazione e ricambi, negozio, contatti dimostrativi. Moderno e colorato, mai tutto nero. Il committente detesta tutto ciò che sembra 3D da Blender o illustrazione in rilievo: le lampade devono sembrare fotografate, perché lo sono. I testi non devono mai sovrapporsi tra loro né finire illeggibili sopra le immagini durante i passaggi di scroll: controlla i momenti intermedi, non solo le pose.

Riga di `docs/COLLECTION-VOL6.md`: «Lampade · Stanza che cambia con la luce · Muove la lampada e la regola».

## Concept

Quattro lampade di ceramica fotografate pendono grandi davanti a un muro lampone e si accendono una dopo l'altra: è la loro luce a far
leggere il nome dipinto sul muro. Scorrendo oscillano, tre risalgono e la gialla scende in una stanza vera con poltrona e pianta.

- **Luce** (`luce.js`, WebGL2): per ogni punto di muro, pavimento e oggetto si calcolano distanza, inclinazione, cono del paralume e ombra,
  proiettando la sagoma fotografata della poltrona e delle foglie. Il colore segue i kelvin. Nessun modello 3D, **zero render Blender**.
- **Gesto**: si tira la cordicella (mouse, dito, invio), si trascina la lampada (mouse, dito, frecce), si regolano intensità, calore e colore
  del muro. Chi scorre senza toccare vede la cordicella tirarsi da sola e la luce attraversare la stanza.
- **Passaggi**: la lampada sale e sotto la sua bocca si apre il colore nuovo; la ripresa del laboratorio nasce dentro la sagoma di una lampada;
  il colore di prima si ritira a forma di paralume; il ricambio si smonta lungo il cavo.
- **Tipografia**: Sen (OFL), pesi 400 e 600: le pance tonde delle lettere ricordano una lampadina.
- **Forme**: pulsanti a paralume con la luce che esce sotto, menu = cordicella con pomello di ceramica.
- **Colori**: fondo lampone `#a92a50`, testo crema `#fff1d6` e prugna `#331027`, accento giallo `#ffc23d`; poi celeste, giallo, mattone, rosa,
  verde, blu, pesca, acqua.

## File

| File | Cosa fa |
|---|---|
| `main.js` | regia, stanza, sezioni, modulo |
| `luce.js` | motore della luce e conversione kelvin → colore |
| `dati.js` | lampade, stanze (kelvin e lux), pezzi di ricambio |
| `media/terra*`, `media/colata*` | fotogrammi delle due riprese, schermo largo e telefono |

Lavorazione delle immagini: `scripts/v6-render/lucemorbida/`.

## Fonti

Lette solo nei risultati di ricerca, per sezioni e lessico del settore: https://architonic.com/it/microsite/italamp/3103339 ·
https://issuu.com/diezcompany/docs/contardi_lighting_catalogo_24-25 · https://viva-interiors.com/en/catalogs/oluce/generale-2020/9160/page-7 ·
https://ediltecnico.it/aziende/catellanismith/. Lux, kelvin e distanze sono valori d'uso comune scritti a memoria, orientativi e da far
confermare a un tecnico prima della pubblicazione. La relazione 1 lux = 1 lumen su 1 m² è la definizione; il conto dei lumen non tiene conto
delle perdite, e la pagina lo dice.

## Licenze Envato (progetto «LUCEMORBIDA», 24/12/2026)

| Tipo | Titolo e autore | Pagina | Licenza |
|---|---|---|---|
| Foto | Colorful Ceramic Pendant Lights Hanging Against a White Wall, superkitina | https://app.envato.com/photos/41d0bebe-42d6-4a3d-89b0-f79dc899ddf1 | 198fb27b-3a2e-4ec8-969f-e2aa18c0db2a |
| Foto | Collection of Various Modern Desk Lamps on a White Background, africaimages | https://app.envato.com/photos/f9e7fc7e-768b-449a-9a11-98289dcf30d0 | c51ce4d5-f2ee-4adb-895b-204adc6fb916 |
| Foto | Blue Armchair with Plant in a Well Lit Room, africaimages | https://app.envato.com/photos/0e9f4c77-e05b-4a9e-bc20-f767f7fe5dbd | 1e88b2c4-af8e-49ee-a94c-f52d5f15c3a9 |
| Video | Pouring Liquid Clay into a Ceramic Mold in a Workshop, okanakdeniz | https://app.envato.com/stock-video/e0e9ce4f-c5a3-4aea-87fb-5550830a0a28 | 75b2ef85-1dba-429e-a25b-2181d1a9bad0 |
| Video | Hand Pulling Chain to Turn on Floor Lamp in Dark Room, africaimages | https://app.envato.com/stock-video/9597fd09-1a81-4a8c-a93d-624c7a6db312 | 624168be-ddeb-4be9-95d6-469d9b4d36cd |

**Ritocchi**: lampade di ceramica scontornate, bordi regolarizzati e lato destro dell'azzurra (tagliato dall'inquadratura) completato per
specchio; lampade da tavolo scontornate; poltrona e pianta scontornate, con rilievo stimato dalla foto per farle illuminare; pavimento
ripulito e specchiato; muro ridipinto. Le lampade da parete sono le stesse campane senza collo e senza cavo. Pomello = collo di una lampada capovolto.
Nella ripresa della lampada da terra il nero è portato a blu notte. Nella colata colori più vivi. Delle persone si vedono solo mani e braccia, non ritoccate.

La colata mostra uno stampo generico, non una lampada. La foto delle lampade di ceramica è venduta come fotografia: non si può escludere che
l'autore l'abbia prodotta con altri mezzi.

## Dati

Modelli, nomi, misure e consigli sono esempi. Indirizzo, orari, telefono e prezzi vanno forniti dal cliente. Il modulo non invia nulla. `noindex`.

## Controlli

- [x] Scorrimento a 1440×810, 1366×640, 1920×1080, 820×1180, 390×844, momenti intermedi compresi
- [x] Ricerca automatica di testi sovrapposti lungo tutta la pagina (1440 e 390)
- [x] Gesto con mouse, dito e tastiera; lo scorrimento col dito resta libero sulla stanza
- [x] Movimento ridotto: pagina intera, stanza regolabile da ferma
- [ ] Prova su telefoni veri e su Safari
- [ ] Dati tecnici riletti da un tecnico, dati del negozio forniti dal cliente
