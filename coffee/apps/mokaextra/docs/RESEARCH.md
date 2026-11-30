# Moka Extra — Scheda di ricerca

Ricerca svolta il 29/11/2026. Materiale scaricato in `raw/coffee/mokaextra/` e `raw/coffee-mokaextra*/` (non versionato).

## 1. Fonti consultate

| Fonte | Esito |
|---|---|
| https://mokaextra.it/ (home) | 200 — Joomla + HikaShop (template SP Page Builder) |
| https://mokaextra.com/ | 200 — **stessa installazione** di mokaextra.it (contenuti identici byte per byte salvo il dominio; i link interni restano sul dominio richiesto). Non è un canale di vendita separato |
| /chi-siamo, /coffee-experience, /shop, /condizioni-di-vendita, /contatti, /privacy-policy-moka-extra | 200 — testi letti integralmente |
| /home-2, /chi-siamo-2, /shop-2, … | 200 — duplicati (menu del footer) con gli stessi testi in italiano |
| 21 schede prodotto `/shop/product/<id>` | 200 — nomi, descrizioni, varianti di macinatura |
| `python3 -I scripts/audit_brand.py coffee-mokaextra https://mokaextra.it/` e `coffee-mokaextra-com https://mokaextra.com/` | colori CSS, font, loghi, immagini |
| Instagram https://www.instagram.com/moka_extra/ | raggiungibile solo con login: non consultato |
| Facebook (pagina «Caffè Moka Extra») | link presente sul sito; non consultato (login) |
| Ricerca web su ragione sociale / P.IVA | nessun riscontro pubblico indicizzato |

**Canale di vendita:** il dominio canonico è **mokaextra.it** (email `info@mokaextra.it` / `contact@mokaextra.it`, link assoluti del sito su `.it`). Lo shop è la sezione `/shop` (voce di menu «Prodotti», nel footer «E-Shop») dello stesso sito; `mokaextra.com` serve la stessa installazione. Nel concept tutti i link puntano a `mokaextra.it`.

## 2. Identità

- **Ragione sociale (footer e condizioni di vendita):** Torrefazione Moka Extra S.r.l. — Via delle Conserve 42/B — 52100 Arezzo (AR) — P.IVA IT02281000519, iscritta al Registro delle Imprese di Arezzo.
- **Storia del marchio (Chi siamo):** «Quella di Moka Extra è una storia di tradizione, conoscenza e passione sempre viva di un’impresa familiare. Nasce ad Arezzo nel 1983 quando, dopo un’intensa esperienza nel campo della torrefazione, **Angiolo Camaiani** decide di dar vita a una propria iniziativa imprenditoriale. La chiama semplicemente Moka Extra e mette da subito al centro della sua missione l’eccellenza della miscela ed una nuova e attenta tostatura, capace di rendere distintivo l’aroma e il rito del caffè, al bar come a casa.»
- **Payoff:** «Fidati di noi» · «DAL 1983 UN GUSTO SENZA PARAGONI» (home) · «Dal 1983 facciamo caffè, unendo tradizione di famiglia e innovazione» (Chi siamo).
- **In cosa crediamo:** «La Tradizione incontra l’innovazione. Ogni tradizione di successo, in fondo, altro non è che una serie di piccole innovazioni ben riuscite che si consolidano nel tempo. […] Moka Extra punta, fin dall’avvio della sua produzione, proprio sulla qualità, prediligendo […] la varietà Arabica, già nota per il suo aroma e gusto intenso, delicato ma deciso.»
- **Entità legale vs storia del marchio:** la storia (1983, Angiolo Camaiani) è quella dichiarata dal brand. La ricerca preliminare indicava una S.r.l. costituita nel 2017: **non verificabile** con le fonti accessibili (nessun registro consultabile senza login). Nel sito la data 1983 è sempre attribuita al marchio/attività, mai alla società.

## 3. Logo, font, colori

- **Logo ufficiale:** `https://mokaextra.it/images/2020/12/04/logo-bordato2.png` (951×864, PNG trasparente: cerchio giallo con ellisse crema, scritta MOKA EXTRA bruno scuro, tre stelle, bordo bianco). Usato tale e quale (`public/media/logo.webp`). Variante piccola `images/moka-extra.png`. Sul 500 g esiste anche un logo storico «Caffè Moka Extra» (lettering 3D giallo): non usato come logo, visibile solo nelle foto.
- **Font del sito ufficiale:** Abril Fatface (titoli, un didone) + Montserrat (testi) da Google Fonts; Poppins marginale.
- **Colori CSS ricorrenti:** `#403436` (bruno titoli), `#c2855e` (caramello), `#ffd012` (giallo), `#333`, bianco. **Dal logo/packaging:** giallo zafferano ≈ `#F4B41A`, crema `#FBE7A6`, bruno stelle ≈ `#3B2416`; etichetta Velvet rosso ≈ `#D4463B`; Extra Blend giallo ocra; Bio verde ≈ `#3DBB4B`; buste nere lucide.

## 4. Packaging (foto ufficiali)

- **Sacchetti 250 g / 500 g / 1 kg** (`images/com_hikashop/upload/{250,500,1000}_<miscela>.jpg`, 875×1400): busta gialla con fascia bianca, logo Moka Extra, bordi a motivo di chicchi. Testo: «Miscela di caffè torrefatto in grani / macinato — Peso netto …». Il nome della miscela compare solo nel **timbro grafico** sovrapposto alla foto sul sito («ARABICA · BEST QUALITY», ecc.): è un elemento web, non della confezione. Il 500 g mostra il logo storico «Caffè Moka Extra».
- **Linea in busta nera** (home, «Il nostro caffè»; `images/2022/04/01/{bio,extra-blend,velvet}.jpg`): stand-up pouch nera, etichetta con ramo di caffè inciso. Testi letti sull'etichetta:
  - **VELVET** — «Miscela di caffè torrefatto macinato · Morbido e vellutato · 250 g · Torrefazione artigianale» (etichetta rossa)
  - **EXTRA BLEND** — «Miscela di caffè torrefatto macinato · Intenso e raffinato · 250 g · Torrefazione artigianale» (etichetta gialla). Nota: la home scrive «EXTRA BLAND», l'etichetta «EXTRA BLEND»: il concept usa la grafia della confezione.
  - **BIO** — «Miscela di caffè biologico macinato · Dolce e bilanciato · 250 g · Torrefazione artigianale» (etichetta verde)
  - Queste tre buste **non compaiono nell'elenco dello shop** al momento della ricerca: nel concept sono presentate come «linea mostrata nella home del sito ufficiale», con invito a contattare la torrefazione per la disponibilità.
- **Accessori:** moka antracite, tazzina e tazza cappuccino in porcellana con logo, bicchierino in vetro, scatola «L'Orzo Extra» 30 filtri, monodose decaffeinato.

## 5. Prodotti realmente in vendita (shop `mokaextra.it/shop`)

Ogni miscela: 250 g, 500 g, 1 kg; macinatura «Macinato per Moka», «Macinato per macchina espresso», «In grani».

| Prodotto | Sottotitolo | Descrizione (testo della scheda) | URL |
|---|---|---|---|
| 100% ARABICA | Miscela caffè 100% Arabica | Sapiente miscela delle migliori varietà Arabica. Gusto morbido e vellutato, ampio spettro aromatico e avvolgente cremosità frutto di un perfetto livello di delicata tostatura | /shop/product/1-100-arabica-250 · 55-…-500 · 59-…-1kg |
| MISCELA SUPER BAR | Miscela caffè varietà prevalentemente Arabica | Miscela sapientemente abbinata di caffè Arabica e Robusta selezionati pregiati. Gusto morbido e vellutato, con una cremosità pronunciata esaltata da una perfetta tostatura. | 63 · 67 · 68 |
| MISCELA ORO | Miscela caffè varietà Arabica e Robusta | Miscela sapientemente abbinata di pregiati caffè Arabica e Robusta. Gusto pieno e corposo accompagnato da intenso aroma. | 69 · 70 · 71 |
| FAMIGLIA | Monorigine selezionato | Monorigine selezionato tostato con cura. Caffè denso, cremoso, compatto e equilibrato. | 74 · 78 · 82 |
| CAFFÈ DECAFFEINATO | Monorigine Arabica Decaffeinato | Monorigine 100% Arabica decaffeinato in acqua. Morbido ed equilibrato, con un tasso di caffeina non superiore allo 0,1%. | 86 · 90 · 94 |
| MONODOSE IN POLVERE DECAFFEINATO | Confezione da 72 bustine | Morbido ed equilibrato, perfetto sostituto di un normale caffè. | 117 |
| ORZO | Confezione da 30 cialde | Cialde monodose confezionate singolarmente in due strati di cartafiltro compostabile. Orzo tostato e macinato dai migliori chicchi selezionati. Alternativa al caffè naturalmente priva di caffeina e dall’aroma genuino. | 113 |
| MOKA | Caffettiera in alluminio, Moka da 1 | …realizzata in alluminio… design moderno e compatto. Colore antracite. Adatta per piani a gas ed elettrici. Made in Italy | 120 |
| TAZZINA CAFFÈ / TAZZA CAPPUCCINO | Porcellana bianca con piattino, logo Moka Extra | — | 118 / 119 |
| BICCHIERINO CAFFÈ | Vetro trasparente con logo Moka Extra | — | 121 |

**Prezzi:** nascosti nell'HTML (`hikashop_product_price … display:none`), nessun pulsante di acquisto visibile nelle pagine statiche → **nessun prezzo nel concept**. Cialde/capsule di caffè: **non presenti** (solo cialde d'orzo).

## 6. Coffee Experience (pagina ufficiale «Le regole d'oro del buon caffè»)

- **Scegli — La scelta della miscela giusta:** torrefazione in «un vero e proprio laboratorio artigianale, posto su una delle colline più belle e panoramiche della città di Arezzo, a poco più di due chilometri dalla Casa del Vasari»; al mattino «i suoi tipici sbuffi bianchi di vapore si elevano al cielo dal camino della torrefazione, come da una grande “moka” domestica». «Dosaggio di numerose varietà di caffè provenienti da tutto il mondo, principalmente dal Brasile […] perizia trentennale […] solo grani tracciati all’interno di una filiera sostenibile» (dichiarazione del brand, riportata come tale).
- **Prepara — I segreti di un caffè perfetto:** macinare i chicchi sul momento; caffeina ≈ 40 mg espresso, ≈ 80 mg moka, 115 mg filtrato all'americana.
- **Gusta — Come servire e gustare il caffè:** «Secondo le neuroscienze dalle 9,30 alle 11,00 del mattino ogni momento è quello giusto».

## 7. Commerciale, B2B/B2C, contatti

- **B2C:** shop/catalogo su `mokaextra.it/shop`. **Condizioni di vendita:** vendita a distanza riservata ai consumatori (persone fisiche, maggiorenni), rivendita vietata, consegna solo in Italia, lingua italiana, prezzi IVA inclusa in euro, spese di spedizione indicate separatamente, consegna entro 30 giorni, assistenza `contact@mokaextra.it`.
- **B2B / bar:** nessun programma horeca dichiarato. Il brand parla di caffè «al bar come a casa» e ha una «Miscela Super Bar»; il modulo contatti prevede il motivo «Informazioni aziendali». Nel concept: «Bar & attività → pagina contatti», senza promettere servizi.
- **Contatti:** Uffici e Torrefazione, Via delle Conserve 42/B, 52100 Arezzo · tel. +39 0575 371534 (header) · mobile +39 353 3230388 (pagina contatti) · info@mokaextra.it (header) · contact@mokaextra.it (contatti/condizioni).
- **Social:** Instagram @moka_extra; Facebook «Caffè Moka Extra».
- **Punti vendita / distributori:** non indicati sul sito → non inseriti.

## 8. Verifiche richieste dal committente

| Verifica | Esito | Come è riflessa nel sito |
|---|---|---|
| **Luxury** (regola chiave) | Il brand **non** si dichiara luxury/premium/esclusivo. Usa invece aggettivi di prodotto: «morbido e vellutato», «intenso e raffinato», «dolce e bilanciato», «pregiati», «migliori varietà», «eccellenza della miscela» | Il luxury è solo direzione artistica (velluto, still-life, tipografia). Nei testi solo aggettivi del brand, citati o attribuiti. Nota esplicita nel footer |
| Arezzo, 1983, Angiolo Camaiani | **Verificato** (Chi siamo + home) | Capitolo Atelier |
| S.r.l. 2017 | **Non verificato** | Non citato |
| Indirizzo Via delle Conserve 42/B | **Verificato** (footer, contatti, condizioni) | Sezione Acquista |
| «Velvet» | **Verificato:** prodotto reale («Morbido e vellutato»); anche 100% Arabica e Super Bar sono descritti «morbido e vellutato» | Packaging protagonista del video e della trilogia |
| Shop .it vs .com | Stessa installazione; canonico .it | Tutti i link a mokaextra.it |
| Origini, filiera | Solo «principalmente dal Brasile» e «grani tracciati … filiera sostenibile» come dichiarazione del brand | Riportato come «Moka Extra dichiara…», nessuna piantagione o certificazione inventata |
| Bio | L'etichetta dice «biologico»: nessun dettaglio di certificazione sul sito | Solo il testo d'etichetta |

## 9. Fotografie ufficiali usate

Foto prodotto HikaShop (scontornate con remove_background di Higgsfield; ai sacchetti da 1 kg è stato tolto in locale il timbro grafico web sovrapposto, senza alterare la confezione) · foto di ambiente dal sito (`images/2021/01/14/*.jpg`, `images/2021/10/08/*.jpg`, `images/2026/11/20/*.jpg`): mani con chicchi, caffè macinato, moka sul fornello, tazzina, bicchierino. Etichettate «Fotografia · mokaextra.it». Il packshot Velvet ingrandito con upscale AI è stato **scartato** perché alterava il testo dell'etichetta («E» → «&»).

## 10. Non verificabile

Data di costituzione della S.r.l. · contenuti Instagram/Facebook · prezzi e disponibilità reali · disponibilità attuale delle buste Bio/Extra Blend/Velvet · eventuali certificazioni bio · rete horeca/distributori · licenza d'uso delle foto (usate a scopo dimostrativo, attribuite).
