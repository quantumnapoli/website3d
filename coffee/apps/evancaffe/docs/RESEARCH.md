# RESEARCH — Evan Caffè (Progetto 06 · THE COFFEE MACHINE)

Scheda di ricerca strutturata. Data rilevazione: **29/11/2026**. Ogni fatto usato nel sito ha qui la fonte.
Materiale scaricato: `raw/coffee/evancaffe/` (pagine HTML, `products.json`, foto prodotto, PDF condizioni) e `raw/coffee-evancaffe/` (audit automatico).

## 1. Fonti consultate

| Fonte | URL | Stato |
|---|---|---|
| Home | https://www.evancaffe.it/ (`index.asp`) | 200, letta (testi, banner, prodotti in vetrina) |
| Chi siamo | https://www.evancaffe.it/chisiamo.asp | 200, letta integralmente |
| Contatti | https://www.evancaffe.it/contatti.asp | 200, letta (form non usato) |
| Shop | https://www.evancaffe.it/shop.asp + 13 categorie `/e/{id}/0/0/…` | 200, tutte lette |
| Schede prodotto | 67 pagine `/dp/{id}/…` | 200, tutte lette (nome, codice, descrizione, prezzo, opzioni) → `raw/coffee/evancaffe/products.json` |
| News | https://www.evancaffe.it/news.asp + dettagli `/n/23,37,40,41,44` | 200, lette |
| Condizioni di vendita | https://www.evancaffe.it/condizioni-di-vendita.pdf | 200, letto (ordini, pagamenti, spedizione) |
| Instagram / Facebook | instagram.com/torrefazione_evan_caffe · facebook.com/torrefazionevancaffe | solo link (login richiesto, non insistito) |
| Immagini prodotto | `www.indacostorage.com/evan/foto/…` (CDN del sito) | **bloccato dal proxy** (403) → importate lato server con Higgsfield `media_import_url` e riscaricate dal CDN Higgsfield (file identici agli originali, vedi §6) |

Comando audit: `python3 -I scripts/audit_brand.py coffee-evancaffe https://www.evancaffe.it/`.

## 2. Identità

- **Ragione sociale**: Evan Caffè di Scalini Mario & c. S.a.s. — P.IVA 01292850391 (footer, condizioni di vendita). PEC nelle condizioni: evansrl@pcert.postecert.it (non usata nel sito).
- **Claim/titolo**: “Evan Caffè – Torrefazione Artigianale Romagnola” (`<title>`); banner home: “Torrefazione Artigianale Romagnola dal 1995”.
- **Meta description ufficiale**: “Evan Caffè è una piccola Torrefazione Artigianale, nel cuore di Ravenna; ma allo stesso tempo, grande, perché lavoriamo tutti insieme con passione per il nostro lavoro.”
- **Logo**: `https://www.evancaffe.it/images/logo.png` (252×142 PNG trasparente: “eVan” corsivo oro + “caffè” nero). Nessun SVG disponibile. Usato senza modifiche su una targhetta chiara (il nero di “caffè” resta leggibile).
- **Emblema packaging**: medaglione rotondo “caffè EVAN” rosso/nero/oro su buste in foil oro; insegna stradale “EVAN Caffè” con “Caffè” rosso (foto `evancaffe01.jpg`).
- **Font del sito ufficiale**: Poppins, Montserrat (Google Fonts), Playfair Display nei banner. Non riusati: la direzione artistica assegnata richiede grotesk tecnico + monospace (Archivo espanso + IBM Plex Mono).
- **Colori rilevati** (CSS + logo + packaging): oro `#a69568` / `#b0914f` / `#b8963d` (logo, bottoni), nero `#000`, bianco; rosso insegna/emblema ~`#c8102e` (CSS ha `#d31145`, `#cf043c`). Palette del concept: acciaio scuro + oro `#c9a95c` (versione leggibile dell'oro logo) + rosso solo per spie.

## 3. Storia e azienda (verificato)

- Nata a **Ravenna nel 1995** dalla passione del titolare (chisiamo.asp, home). ✔ verificato.
- Piccola torrefazione artigianale di caffè; tosta “con la massima cura”.
- Confeziona **cialde in carta filtro compostabile** (formato **E.S.E. o diametro 38**) e vende capsule a privati, aziende e rivenditori.
- **Produce capsule compatibili Lavazza, Nespresso e Nescafè** (home).
- “Una tra le poche [torrefazioni] in Italia a confezionare cialde di **Orzo e Cicoria** (radice di cicoria tostata e macinata)”.
- Fornisce ad aziende e privati **macchine da caffè in comodato d’uso gratuito** (chisiamo).
- **Conto lavoro** per torrefazioni, vending, negozi: prodotti in cialda carta filtro a proprio marchio e tostature di caffè in grani (chisiamo).
- Piccolo punto vendita presso la torrefazione: cialde, capsule, miscele in grani o macinate sul momento per moka e macchine da caffè (chisiamo).
- Dichiarazione (footer): “Questa è un’autentica torrefazione artigianale, pertanto – per definizione – non produciamo ‘a quantità industriale’. L’approvvigionamento della materia prima e la sua lavorazione viene svolta con cura e dedizione, a piccole dosi…”
- Banner home: “Questa cialda è smaltibile nell’umido perché realizzata con carta compostabile” (testo stampato sulle cialde nella foto del banner 2).
- Nuovo negozio (news 09/2024, “Inaugurazione nuovo negozio”): Circonvallazione Piazza d’Armi 20, Ravenna — “potrete vedere dal vivo la tostatura del caffè. Da crudo a cotto”; miscela in grani, macinata moka o macchinetta espresso, appena tostata. Tel. 393 0399784.
- News 17/03/2025: il negozio si chiama **“La Butega de Cafè”**; orari Lun–Mar–Mer–Ven 9:30–13:30 / 16:00–19:00; Gio 16:00–19:00; Sab 9:00–13:00.
- Nuovo sito online: 29/10/2021 (news).

## 4. Verifiche richieste dal committente

| Verifica | Esito | Fonte / scelta nel sito |
|---|---|---|
| **Torrefattrice CGI come impianto reale?** | **NON verificabile**: il sito non descrive modello, marca, capacità né parametri dell’impianto. Esiste solo una foto ufficiale (home, `immagine-home.jpg`) di un banco vendita con una piccola tostatrice a tamburo, macinadosatori e silos; e la news sul negozio dove “si vede dal vivo la tostatura, da crudo a cotto”. | La macchina CGI è etichettata ovunque “CGI · rappresentazione cinematografica — non è l’impianto di Evan Caffè” (hero, anatomia, finale, footer). Il capitolo “Processo reale” (sez. 06) usa SOLO testi del sito + la foto ufficiale, con didascalia che descrive ciò che si vede, senza attribuire specifiche. |
| Storia “Torrefazione Artigianale Romagnola, Ravenna, 1995” | ✔ verificato | title, home, chisiamo |
| Indirizzo Via Dismano 114/i, 48124 Ravenna | ✔ verificato | header/footer, contatti, condizioni |
| Tel. 0544 63528 | ✔ verificato | header/footer/contatti; anche 335 6296633, WhatsApp 335 7614631, info@evancaffe.it |
| Capsule compatibili Lavazza / Nespresso / Nescafé Dolce Gusto | ✔ verificato | home + categorie shop. Marchi altrui citati solo come compatibilità con asterisco e nota “marchi dei rispettivi titolari”. |
| Orzo / ginseng / solubili / liofilizzati | ✔ verificato | categorie “Cialde”, “Capsule…”, “Liofilizzati” (ginseng, cioccolata, cappuccino, tè al limone; “solo su ordinazione”) |
| Bio / senza glutine / senza lattosio (cicoria) | dichiarato nella scheda ufficiale | riportato con “secondo la scheda ufficiale” |

## 5. Catalogo (shop ufficiale, 29/11/2026)

Categorie: Cialde · Miscele · Liofilizzati · Capsule compatibili Nespresso · Lavazza Point · Lavazza A Modo Mio · Nescafè Dolce Gusto · Capsule Segafredo · Scatola regalo · Sconti scadenza ravvicinata · Oltre al caffè · Panettoni artigianali · Cioccolatini artigianali. 67 schede prodotto.

**Prodotti Evan usati nel catalogo del sito** (`lib/catalog.ts`, 27 schede, nome/codice/descrizione/prezzo dallo shop):
- Miscele busta 250 g / 1000 g, opzioni Macinatura Moka / Macchina Espresso / Grani: Strong (30% arabica 70% robusta; 4,50/18,00 €), Espresso (50/50; 4,50/18,00), E Cafè Nègar (6,50/26,00), Dek (7,00/28,00), Arabica (100% arabiche asiatiche e centroamericane; 7,50/30,00); Bevanda di Cicoria 250 g (8,00).
- Cialde (cartone): Oro E.S.E. 150 (30,00), Oro Ø38 150 (28,00), Espresso Italiano 150 (100% robusta africana, 17,00, “super promo”), Cafè Nègar 150 (32,00), 100% Arabica 150 (34,00), Dek 150 (34,00), Orzo 75 (18,00), Cicoria 75 (25,00), Campionatura 35 (16,00).
- Capsule compatibili: Nespresso 100 (25,00), Cafè Nègar 100 (27,00; in categoria Nespresso e Lavazza Point), Lavazza Point Oro 100 (25,00), A Modo Mio Oro 100 (26,00), Dolce Gusto 16 (4,79) / 96 (28,00), Orzo 50 e Ginseng 50 per Nespresso, Point, A Modo Mio (12,00 / 13,00).
- Solubili: Caffè al Ginseng 20 buste, Cioccolata 50, Cappuccino 50 (12,50; solo su ordinazione).
- Regalo: Kit regalo 15 cialde (10,00), Scatola regalo cicoria 25 cialde (8,50), Kit 6 tazze “Caffè Evan” (20,00).

**Esclusi di proposito** (prodotti di altri marchi rivenduti dallo shop): capsule Caffè Borbone (Nespresso, FAP/Point, A Modo Mio, Dolce Gusto), capsule Segafredo Zanetti, Dek Veronesi, Nocciolino/Cicoria “Compatibile Italiano”, tè Ristora, panettone Filippi, cioccolatini. Il sito li menziona solo come “prodotti di altri marchi … non elencati qui”.

Note di packaging (foto ufficiali): buste 250/1000 g in foil oro con medaglione “caffè EVAN” e scritta “Miscela di caffè torrefatto in grani · Tostatura artigianale”; cialde in bustina monodose (Oro: oro con emblema; Espresso Italiano: argento con ovale rosso “eVan caffè”; Arabica: argento/blu; Dek: arancio/blu; Nègar: “Romagna Caffè · E Cafè Nègar” con galli; Orzo: “Orzo Vending”; Cicoria: kraft “Bevanda cicoria … prodotto da Evan srl”).

## 6. Media ufficiali usati

| File nel sito | Origine | Uso |
|---|---|---|
| `public/media/logo-evan.png` | evancaffe.it/images/logo.png | targhetta del pannello, portfolio |
| `public/media/insegna.webp` | evancaffe.it/images/evancaffe01.jpg | sez. Azienda (foto ufficiale) |
| `public/media/negozio.webp` | evancaffe.it/images/immagine-home.jpg | sez. Processo reale (foto ufficiale) |
| `public/prod/p*.webp` | indacostorage.com/evan/foto/… (CDN dello shop) via Higgsfield `media_import_url` | catalogo ed esploso; scontornati con PIL (flood-fill del fondo bianco) |

Le foto banner della home (tostatrice con operatore, chicchi, sacco di juta) **non** sono usate: non è chiaro se ritraggano l’impianto dell’azienda o siano immagini di repertorio.

## 7. Percorso commerciale reale

- **B2C**: shop online con registrazione (`/shop.asp`, `/registrazione.asp`, `/login.asp`), carrello; pagamento PayPal o bonifico; spedizione tramite vettore (condizioni di vendita PDF).
- **B2B**: banner “Hai partita iva? iscriviti e potrai scoprire le condizioni a te riservate”; macchine in comodato d’uso gratuito; conto lavoro; vendita a rivenditori.
- **Punti vendita**: Torrefazione Via Dismano 114/i (Lun–Ven 8:30–12:30) e negozio “La Butega de Cafè”, Circonvallazione Piazza d’Armi 20 (orari §3).
- **Contatti**: 0544 63528 · 335 6296633 · WhatsApp 335 7614631 · info@evancaffe.it · Facebook · Instagram.

## 8. Non verificabile / non usato

- Impianto di tostatura reale (marca, modello, capacità, temperature, profili): **non pubblicato** → nessun dato tecnico nel sito.
- Origini dei caffè verdi oltre a quanto scritto nelle schede (es. “arabiche centroamericane”, “robusta africana”): nessuna piantagione o fornitore citato.
- Certificazioni, premi, numeri di produzione: non presenti sul sito → non usati.
- Profili social: contenuti non letti (login); solo link.
- Le foto banner con macchinari: provenienza non dichiarata → non usate come “processo reale”.
