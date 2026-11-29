# PERICAFF — Scheda di ricerca (FASE 1–2)

Ricerca svolta il 29/11/2026 sul sito ufficiale **https://pericaff.com/** (raggiungibile, WordPress + Elementor 4.4.1 + WooCommerce).
Audit automatico: `python3 -I scripts/audit_brand.py coffee-pericaff https://pericaff.com/ chi-siamo/` → `raw/coffee-pericaff/`.
Pagine e immagini scaricate e lette a mano in `raw/coffee/pericaff/{pages,pages/prod,img}` (31 schede prodotto, 14 pagine).

## 1. Fonti consultate

| Pagina | URL | Esito |
|---|---|---|
| Home | https://pericaff.com/ | 200 · storia breve, prodotti, claim |
| Chi siamo | https://pericaff.com/chi-siamo/ | 200 · famiglia, valori, prodotto, formazione |
| Contatti | https://pericaff.com/contatti/ | 200 · telefono, email, WhatsApp, indirizzo, orari |
| Produzione artistica | https://pericaff.com/produzione-artistica/ | 200 · calendari, opere |
| Dicono di noi | https://pericaff.com/dicono-di-noi/ | 200 · recensioni Google (non usate) |
| Shop | https://pericaff.com/shop/ | 200 · 5 categorie |
| Caffè in grani (p. 1–2) | /product-category/caffe-in-grani/ | 200 · 17 prodotti (8 miscele + 9 specialty) |
| Altogradimento – Specialty | /product-category/specialty-altogradimento/ | 200 · 9 prodotti |
| Caffè macinati | /product-category/caffe-macinato/ | 200 · 2 prodotti |
| Caffè monodose / Capsule / Cialde | /product-category/caffe-monodose/ (+ /capsule/, /cialde/) | 200 · 9 prodotti |
| Merchandising & idee regalo | /product-category/merchandising-regali/ | 200 · 3 prodotti |
| Termini e condizioni | /termini-e-condizioni/ | 200 · recesso 14 gg, spedizioni |
| /product-category/caffe-altogradimento/ (link in home) | — | **404** (link rotto sul sito ufficiale; la categoria valida è `specialty-altogradimento`) |
| Instagram @pericaff_official, Facebook /Pericaff/ | link dal sito | Non consultati in dettaglio (login richiesto): usati solo come link |

## 2. Identità

- **Ragione sociale**: Coffee and Coffee Group S.r.l. (la ricerca preliminare indicava "Coffee & Coffee S.r.l.": **corretto** secondo footer e note legali del sito). P.IVA/C.F. 09562591009 · REA RM 1171981.
- **Marchio**: Pericaff. Claim ufficiale: **«Il caffè secondo passione»** (title e hero della home).
- **Sede / uffici commerciali e magazzino**: Via E. Carnevale, 50 – 00173 Roma. Orari: lunedì–venerdì 08:00–17:00.
- **Logo**: `Pericaff-logo-sitoweb.png` 300×300 (quadrato giallo con "PE/RI" rosso e "Caff" corsivo, cornice bruno scuro). Nessun SVG o versione più grande disponibile (anche `Pericaff-logo.jpg` è 300×300). Usato **così com'è**, mai ridisegnato, a ≤ 56 px.
- **Colori del logo** (misurati sui pixel): giallo `#FFDF1D`, rosso `#E0393E`, bruno `#150904`. Il CSS del sito usa anche `#E0393E`, `#F9C421`, `#160A05`, `#200C02`.
- **Font del sito**: Abril Fatface (display, didone), Average Sans (testo), Decotura ICG (decorativo). → Nel concept: **Abril Fatface** mantenuta come display.
- **Packaging**: buste da 1 kg con valvola, un colore per miscela e illustrazioni gialle a tratto (Fior di Crema bordeaux, Espresso blu, Gusto Napoli rosso, Sambito giallo, First Cup viola, Decaffeinato azzurro, Pericaff nero/oro, Arabica nero/verde); linea Altogradimento in buste nere/bianche con etichetta minimale; barattolo «Roma» illustrato.

## 3. Storia (verificata, testo del brand)

- Home: «La nostra storia inizia in una piccola bottega sulla via Tiburtina, vicino agli stabilimenti di posa della De Paolis, quando il cinema italiano era florido e il pubblico impazziva per gli "spaghetti western" di Sergio Leone. Lì, in quella piccola torrefazione artigianale, tostavamo i crudi del caffé con la stessa maestria delle antiche caffetterie del '700, utilizzando una tostatrice a legna.»
- Home: «Da oltre 60 anni siamo al servizio degli amanti del caffè…»; «Da quella piccola realtà artigianale siamo cresciuti diventando un'azienda solida e proattiva…».
- Chi siamo: «Nasciamo oltre 60 anni fa da una storia d'amore…»; «Si diceva all'epoca che il nostro caffè era "la vitamina dello spirito"»; famiglia Perifano «nucleo dell'organismo dirigenziale».
- Chi siamo: Michele Perifano **fondatore del marchio e dell'attività**; Stefano Perifano Direttore Generale, «Nel 2000, ho preso le redini dell'azienda»; Leandro Perifano Direttore Commerciale e Amministratore Unico (citazione «…nel mio caso il 99% è caffè!»); Roberta Perifano Direttrice Amministrativa e Logistica.
- «Ad oggi il marchio Pericaff è presente con la sua linea di Caffè e i servizi integrati in buona parte dei bar e ristoranti d'Italia.» · «In una tazzina di espresso Pericaff sono racchiusi 60 anni di esperienza nella torrefazione».
- Anno di fondazione: **non dichiarato** dal sito (solo "oltre 60 anni"). Non è riportato nessun anno nel concept.

## 4. Processo (verificato, home + chi siamo)

1. «Acquistiamo solo crudi di caffè che conosciamo bene, selezionati con cura in base ad elevati standard di qualità.»
2. «Tostiamo il caffè premiscelato, senza aggiungere acqua per il suo raffreddamento e il recupero del peso»
3. «…permettiamo che riposi nei silos fino al raggiungimento della giusta maturazione.»
4. «Eccolo poi lavorato presso i nostri clienti, macinato fresco e sapientemente estratto in tazzina»
- Prodotto: di alta qualità (selezionato all'origine dal nostro specialista e testato con panel di valutazione organolettica), trasversale, flessibile (personalizzabile), garantito (controllato a campione in tutta la filiera), in evoluzione.
- Sala polifunzionale: formazione interna, corsi e seminari di **Caffetteria e Latte Art** con formatori abilitati per i clienti del piano formativo, test dei crudi, controllo qualità dei lotti, **Panel Test** di degustazione con i clienti.
- **Tostatrice a legna**: citata come metodo della bottega delle origini; **non** è dichiarato che sia in uso oggi → nel sito compare solo come "flashback · ricostruzione CGI" legato alla storia.

## 5. Verifica richiesta dal committente — Pericaff e il cinema

| Affermazione | Esito | Fonte / trattamento nel sito |
|---|---|---|
| La Roma cinematografica degli anni '60 è parte della storia aziendale | **NON verificato / non affermato** | È la direzione artistica del concept: dichiarato nella "Nota di regia" (SC. 2) e nei titoli di coda (SC. 9). |
| Prossimità della prima bottega agli stabilimenti di posa De Paolis, sulla via Tiburtina | **Verificato (testo del brand)** | Citazione fedele, attribuita al sito ufficiale, in SC. 2. È l'unico riferimento al cinema usato come fatto. |
| Collegamenti con film, attori, set, produzioni, anni specifici | **Nessuno** | Nessuno inventato. Il sito cita Sergio Leone solo dentro la frase originale del brand (contesto d'epoca), senza elaborazioni. |
| "60 anni di esperienza" | **Verificato** ("oltre 60 anni", home e chi siamo) | Usato come «oltre 60 anni». |
| Via Tiburtina, tostatrice a legna | **Verificato** (home) | Usato con citazione; tostatrice rappresentata solo come CGI dichiarata. |
| Presenza in bar e ristoranti in Italia | **Verificato** («buona parte dei bar e ristoranti d'Italia») | SC. 2 e SC. 8. |
| "Piccoli spazi di mercato nazionale ed estero" (valori) | Verificato come obiettivo | Non usato come dato commerciale. |

## 6. Prodotti reali (31 schede, catalogo integrale)

Prezzi presenti sul sito ma **non riportati** nel concept (rimando allo shop). Immagini: foto ufficiali delle schede (`wp-content/uploads`), ottimizzate in `public/products/`.

**Caffè in grani — miscele, busta 1 kg con valvola di degasamento** (macinatura moka/espresso/filtro su richiesta nelle note d'ordine)
| Miscela | Tag sito | Composizione | Fonte |
|---|---|---|---|
| Pericaff | Miscela Gourmet | Arabica 85% – Robusta 15% | /shop/caffe-in-grani/pericaff/ |
| Espresso | Miscela Suprema | Arabica 70% – Robusta 30% («gusto romano») | /shop/caffe-in-grani/espresso/ |
| Fior di Crema | Ho.Re.Ca, Miscela Bar | Arabica 30% – Robusta 70% | /shop/caffe-in-grani/fior-di-crema/ |
| Gusto Napoli | Ho.Re.Ca, Miscela Bar | Arabica 15% – Robusta 85% | /shop/caffe-in-grani/gusto-napoli/ |
| Sambito | Miscela Bar | Arabica 50% – Robusta 50% | /shop/caffe-in-grani/sambito/ |
| Arabica 100% | Miscela Gourmet | 100% Arabica | /shop/caffe-in-grani/arabica-100/ |
| First Cup | Miscela Bar, Vending | 100% Robusta | /shop/caffe-in-grani/first-cup/ |
| Decaffeinato | Miscela Bar, Vending | — | /shop/caffe-in-grani/decaffeinato/ |

**Altogradimento – Specialty Coffee** («Speciali dal mondo», «il mondo attraverso i sapori del caffè»): Colombia Barrique, Colombia Caturra El Silencio, Ethiopia Sidamo, Etiopia Sakicha, Guatemala Washed Maragogype, Rwanda Kabaya, Tanzania AA Top Quality (250 g), India Kaapy Royal (500 g), India Plantation Mysore (250 g). Dati FARM/ALTITUDE/REGION/VARIETY/PROCESS/CUP PROFILE copiati dalle schede (in inglese come sul sito; refusi ortografici corretti: "Dasrk"→"Dark", "Burbon"→"Bourbon", "Huehuetenengo"→"Huehuetenango"). Nota: Etiopia Sakicha riporta «200 – 2100 m» (riportato tale e quale).

**Macinato**: Arabica Filter Coffee (500 g, macinato dopo l'ordine, filtro/Bunn); Miscela in barattolo (collezione «Roma», 250 g, per moka).
**Monodose**: Cialde ESE Pericaff / Fior di Crema / Gusto Napoli (150 cialde), Decaffeinato (50 cialde); Capsule compatibili Nespresso® Arabica e Fior di Crema (50), Decaffeinato (25), con la nota ufficiale «il marchio Nespresso non è di proprietà di Coffee and Coffee Group srl, né di aziende ad essa collegate»; Ginseng; Orzo (schede senza descrizione).
**Merchandising**: Bauletto Pericaff, Tazzina Pericaff, Orologio Pericaff — illustrazioni originali «Dedicato a Roma» dell'artista **Filippo Sassoli** (come da schede).

## 7. Produzione artistica (verificata)
Calendari Pericaff; 2023: «Kosmopolitès», opere di Desire Perifano, a cura di Alessia Perifano (pagina /produzione-artistica/). Citato in SC. 3 come "fuori campo".

## 8. Percorso commerciale reale
- **B2C**: shop WooCommerce su pericaff.com (carrello, checkout); recesso 14 giorni (Termini e condizioni); assistenza ordini via WhatsApp +39 339 313 8040.
- **B2B / Ho.Re.Ca**: nessuna pagina dedicata; canale = pagina Contatti (form, telefono 06.7232022, info@pericaff.com). Servizi documentati: linea caffè e servizi integrati per bar e ristoranti, prodotto personalizzabile, formazione Caffetteria e Latte Art, panel test.
- **Social**: Instagram @pericaff_official, Facebook /Pericaff/.
- Nessun form, raccolta dati o pagamento nel concept: solo link `target="_blank" rel="noopener"`.

## 9. Fotografie ufficiali usate (da pericaff.com)
Packshot schede prodotto (31), `Pericaff-contatti.jpg` (Fior di Crema su chicchi), `pericaff-prodotti-…jpg` (cascata di chicchi), `pericaff-bar-contatti-mob.jpg` (macinatura in busta), `DSC08782.jpg` (buste Altogradimento su sacco), `Caffe-monodose.jpg` (cialde). I ritratti della famiglia **non** sono usati (scelta prudenziale sui diritti d'immagine: il "cast" è tipografico).
Download da `pericaff.com` riuscito; `media_import_url` di Higgsfield rifiutato dal server del sito (risponde HTML): i riferimenti sono stati caricati con `media_upload`.

## 10. Cosa NON è verificabile
- Anno esatto di fondazione e data di apertura della bottega su via Tiburtina.
- Se la tostatura a legna sia ancora in uso (non dichiarato → non affermato).
- Volumi, numero di bar serviti, mercati esteri effettivi, certificazioni (nessuna dichiarata).
- Origini e provenienze delle miscele oltre a quanto scritto nelle schede.
- Contenuti di Instagram/Facebook (login richiesto).
- Tempi di spedizione (le condizioni riportano "x-x giorni": placeholder sul sito ufficiale, non riportato).
