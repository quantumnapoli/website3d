# Caffè OPERA — scheda di ricerca

Rilevazione: 29/11/2026. Fonte principale: sito ufficiale **https://www.caffeopera.com/** (piattaforma Wix, raggiungibile).
Audit automatico: `python3 -I scripts/audit_brand.py coffee-caffeopera https://www.caffeopera.com/` → `raw/coffee-caffeopera/`.
Pagine scaricate e lette integralmente (testo estratto dall'HTML): `raw/coffee/caffeopera/pages/` — home, le-nostre-miscele,
specialty-coffee, caffè, opera-family-box, box-degustazione, shop, cialde-in-carta-ese-44-mm, tutte le 9 categorie di capsule
compatibili, caffè-in-grani-e-macinato, altri-prodotti, accessori, bevande-dolce-gusto, bevande-e-infusi, infusi-in-cialda2,
collezione-dolce, macchine-da-caffè, spedizione, resi-e-recessi, privacy-policy + 6 schede prodotto (`prod_*.html`).
Catalogo estratto dalle griglie prodotto: **134 schede prodotto** con nome, prezzo e immagine (`raw/coffee/caffeopera/products.json`).

> Attenzione: **operacafenapoli.it** è un'altra attività (locale a Poggiomarino) e non è stata usata.

## Identità

| Voce | Dato verificato | Fonte |
|---|---|---|
| Nome commerciale | Caffè OPERA (titolo sito: "Caffè OPERA \| Torrefazione Artigianale") | home |
| Ragione sociale | FRABAR SRL · P.IVA 04399690611 | footer di tutte le pagine |
| Definizione | "torrefazione artigianale nata da una profonda passione per il mondo del caffè e per quello che rappresenta in termini di storia, arte e tradizione, è la magia di un'arte, quella della torrefazione, che per noi non conosce segreti" | home, sezione CHI SIAMO |
| Tradizione | "espressione della più alta tradizione artigianale napoletana, 100% Made in Italy" | home |
| Territorio | "un'esperienza di gusto autentica, raffinata e di eccellenza tutta campana" | home |
| Viaggio | "dalle migliori piantagioni sparse per il mondo al vostro piccolo universo di piacere chiamato tazzina" | home |
| Cura | "L'attenzione alla qualità e la cura per ogni dettaglio sono il nostro marchio di fabbrica." | home |
| Motto | "Più di un caffè, un'opera d'arte!" (headline home) · "Perchè Caffè OPERA è più di un caffè... E' un'opera d'arte!" · "più di un caffè, un'opera d'arte!" stampato sulle confezioni | home + packshot |
| Ruolo di mercato | "produttore e grossista di caffè in cialde, capsule e grani, presentandosi sul mercato con quattro differenti miscele" | /le-nostre-miscele |
| Sito realizzato da | Di Nardi Social & Communication (credito nel footer) | footer |

## Logo, font, colori

- **Logo ufficiale**: PNG 500×500 `static.wixstatic.com/media/87e009_4e70db55167b4b359d475d9cb0b49369~mv2.png` (scritta "caffè OPERA"
  con "O" a chicco/goccia, gradiente bronzo→oro chiaro, filetto tricolore, ®). Sfondo bianco reso trasparente per unmixing
  (nessun ridisegno) → `public/media/logo-opera.png`, `public/portfolio/logo.png`. Non è stato trovato un SVG ufficiale.
- **Colori logo** (campionati): bronzo `#a8784a`/`#a07850`, oro chiaro `#e0d098`. Sul packaging: argento + un colore per miscela —
  Leonardo nero `#2f2f2d`, Raffaello bordeaux `#66241e`, Michelangelo azzurro `#33b3ff`→`#1e7fc4`, Donatello verde `#89d13e`→`#5f9e2a`,
  Monorigine India magenta/oro (`#8c2a5f` circa).
- **Font del sito** (Wix): DIN Next Light, DIN Neuzeit Grotesk, Baskerville semibold italic, Marck Script, Avenir. Non disponibili come
  Google Font: nel concept → Barlow (grotesk di matrice DIN) e Instrument Serif (serif contemporaneo sottile).
- I colori CSS più frequenti dell'audit (`#116dff`, `#016fd0`…) sono del tema Wix/Klarna, non del brand: scartati.

## Prodotti (catalogo autentico)

Quattro miscele + una monorigine (pagine /le-nostre-miscele, /specialty-coffee, /box-degustazione, schede prodotto):

| Miscela | Sottotitolo | Composizione | Descrizione (sintesi fedele) |
|---|---|---|---|
| LEONARDO | Qualità Oro | 90% Robusta – 10% Arabica | intensa e corposa, "la prima nata in casa Caffè OPERA", aroma intenso e raffinato, "la giusta carica di energia al mattino" |
| RAFFAELLO | Classica | 70% Robusta – 30% Arabica | la più equilibrata e delicata, colore quasi ambrato, dolce retrogusto di nocciola, "irresistibile crema" |
| MICHELANGELO | Arabica | 70% Arabica – 30% Robusta | per i palati più esigenti, "prodotto in tiratura limitata: Gran Riserva" |
| DONATELLO | Decaffeinato | 0,01% di caffeina | "ottenuta da una particolare tostatura a fiamma diretta" e "particolari tecnologie", conserva le caratteristiche del classico espresso napoletano |
| MONORIGINE INDIA | Specialty coffee | robusta, "dalle migliori piantagioni di robusta" | aroma intenso e deciso, note di cioccolato e spezie, corpo pieno, finale di nocciole tostate; disponibile in cialda ESE 44 mm e capsule compatibili Dolce Gusto®, Nespresso®, A Modo Mio®, Bialetti® alluminio |

Sistemi ("Il nostro caffè nei vari sistemi", /caffè): cialde ESE 44 mm in carta; capsule compatibili Nespresso® (anche alluminio),
Dolce Gusto®, A Modo Mio®, Espresso Point®, Bialetti® alluminio, Lavazza Firma®, Uno System®, Essse®, Lui/Fior Fiore/Mitaca/Aroma Vero®;
grani (Bar e Vending, 1 kg) e macinato fresco 250 g. Disclaimer ufficiale: i marchi citati "non sono di proprietà di FRABAR SRL nè di
aziende collegate e controllate" (ripreso nel sito).

Altre linee: Opera Family Box (270 cialde, o 180 capsule, + bicchierino in vetro; assortita = 80 Leonardo, 80 Raffaello, 50 Michelangelo,
30 Donatello, 30 Monorigine India — scheda prodotto), Box Degustazione (esaurita al 29/11/2026), Collezione dolce (Crema Noir 220 g,
Babà napoletano in crema di caffè, panettone "Incanto Noir" 1 kg, Tentazioni, Chocup), infusi in cialda, bevande compatibili Dolce Gusto,
cialde aromatizzate, crema caffè istantanea, crema di liquore al caffè, accessori (kit, tazzone), macchina a cialde Slot Inox (15 bar,
specifiche tecniche pubblicate; optional portacialda e portabicchieri inclusi).

Prezzi usati nel concept (23 opere dell'Inventario + Family Box): copiati dalle griglie prodotto il 29/11/2026, indicati come tali nel sito.
Esempi: 100 cialde Leonardo 17,90 €; 100 cialde Monorigine India 24,90 €; Family Box assortita 49,90 €; grani Bar Leonardo 1 kg 23,50 €;
Crema Noir 6,63 € (scontata da 7,80 €). Elenco completo in `raw/coffee/caffeopera/products.json`.

**Fotografie ufficiali** (static.wixstatic.com, scaricate in originale in `raw/coffee/caffeopera/{img,prod}/`): packshot delle cialde
delle 4 miscele 6000×5500 (scontornati con PIL per i piedistalli), astucci 3D delle confezioni, buste grani, Family Box, Crema Noir, Babà,
panettone, tazzone, Slot Inox. Usate nel sito solo come foto di prodotto, con dicitura "fotografia di prodotto ufficiale".

## Percorso commerciale (canali reali)

| Canale | Dato | Fonte |
|---|---|---|
| Shop online | https://www.caffeopera.com/shop + categorie + `/product-page/<slug>` | sito |
| Spedizione | "SPEDIZIONE IN 24/48H — GRATIS SE SPENDI € 29" (banner); corriere BRT 5,90 €, gratuita da 29 €; 2–4 giorni lavorativi; contrassegno +7 € | home, /spedizione |
| Promozioni | "PROMO 15% PER ORDINI SUPERIORI A 99€ · PROMO 10% PER ORDINI SUPERIORI A 59€" | griglie prodotto |
| Pagamento rateale | immagine "Pagamento rateale Klarna" nel footer | home |
| E-mail | info@grancaffeopera.it · ordini@grancaffeopera.it · shop@caffeopera.com | home, Contatti |
| Telefono | "Tel: 39 0823-412161" · "Mob.: 39 348 4247187" | home, Contatti |
| WhatsApp | "Assistenza WhatsApp: + 39 376 2812707" → link wa.me/393762812707 | home, Contatti — **verificato** |
| B2B | "Diventa subito nostro "Rivenditore" ufficiale e scopri gli innumerevoli vantaggi a te riservati!" (form nel sito ufficiale, non replicato); "produttore e grossista"; grani Bar/Vending 1 kg | home, /le-nostre-miscele |
| Social | facebook.com/GranCaffeOpera (non raggiungibile dal proxy: 403) · instagram.com/caffe__opera (raggiungibile solo la meta-descrizione) | audit |

## Verifiche richieste e cosa NON è verificabile

- **Concept "The Art of Coffee" / galleria**: scelta creativa del committente. Il collegamento all'arte è però autentico: motto
  "un'opera d'arte", nomi delle miscele (Leonardo, Raffaello, Michelangelo, Donatello). Nel sito si dice solo che le miscele "portano nomi
  da capolavoro", senza attribuire al brand intenzioni o storie non scritte.
- **Sede / città**: il sito **non pubblica indirizzo** né città. Il prefisso 0823 è quello dell'area di Caserta, ma non è un dato
  dichiarato: nel concept si usa solo "eccellenza tutta campana" / "tradizione artigianale napoletana" come scritto dal brand.
- **Anno di fondazione, storia, impianti, persone, certificazioni, premi**: non pubblicati → non usati.
- **Processo di tostatura**: l'unico dato tecnico pubblicato è la "tostatura a fiamma diretta" del decaffeinato Donatello; nessun dato su
  impianto, curve, origini delle miscele (salvo "Monorigine India", robusta). La sequenza CGI e le immagini (corridoio, spirale, tazzina)
  sono dichiarate "CGI · rappresentazione" e non mostrano impianti o luoghi dell'azienda.
- **Panettone "Incanto Noir"**: il sito lo attribuisce a "una pasticceria artigianale del Cilento, pluripremiata da Gambero Rosso,
  Dissapore…": non citato come premio del brand.
- **Numeri social**: non usati (variabili e non verificabili in dettaglio).
- **Prezzi**: rilevati il 29/11/2026; possono cambiare (il sito lo dichiara: "fa fede lo shop").
