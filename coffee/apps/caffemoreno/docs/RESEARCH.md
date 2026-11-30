# Caffè Moreno — Scheda di ricerca (FASE 1–2)

Ricerca svolta il 29/11/2026 su fonti ufficiali. Materiale scaricato in `raw/coffee/caffemoreno/` e `raw/coffee-caffemoreno/` (non pubblicato).
Strumenti: `scripts/audit_brand.py coffee-caffemoreno https://caffemoreno.it/`, lettura diretta delle pagine con `requests`/BeautifulSoup,
`products.json` dello shop Shopify, testo del catalogo PDF ufficiale (`pdftotext`).

## Fonti consultate

| Fonte | URL | Stato |
|---|---|---|
| Home | https://caffemoreno.it/ | 200 |
| Storia | https://caffemoreno.it/storia/ | 200 |
| Produzione | https://caffemoreno.it/produzione/ | 200 |
| Linea Premium (Electus) | https://caffemoreno.it/electus-premium-quality-coffee/ | 200 |
| Linea Bar | https://caffemoreno.it/linea-bar/ | 200 |
| Linea Casa | https://caffemoreno.it/linea-casa/ | 200 |
| Linea Monoporzionato | https://caffemoreno.it/linea-monoporzionato/ | 200 |
| Linea Retail | https://caffemoreno.it/linea-retail/ | 200 |
| Linea Vending | https://caffemoreno.it/linea-vending/ | 200 |
| Le nostre compatibilità | https://caffemoreno.it/le-nostre-compatibilita/ | 200 |
| Merchandising | https://caffemoreno.it/merchandising/ | 200 |
| Linea Caffè Greco | https://caffemoreno.it/caffe-greco/ | 200 |
| Catalogo (pagina + PDF 20 pp., 2025) | https://caffemoreno.it/catalogo/ · https://caffemoreno.it/wp-content/uploads/2025/10/Catalogo-Caffe-Moreno.pdf | 200 |
| Shop ufficiale (Shopify) | https://caffemorenoshop.it/ · `/products.json` (24 prodotti) · `/collections/all` | 200 |
| `/chi-siamo/`, `/contatti/` | link del menu puntano a `/#contatti`; gli URL diretti danno 404 | 404 |
| Social | https://www.instagram.com/caffemoreno/ · https://www.facebook.com/caffemorenonapoli/ (linkati dal sito; non letti: login) | — |

## Identità visiva

- **Logo**: `cropped-logo-moreno-bianco.png` (2798×1031, PNG trasparente): "Caffè" corsivo bianco + "MORENO" grottesco nero-condensato rosso. Usato tale e quale (non ridisegnato) in `public/brand/logo-moreno.(webp|png)` e `public/portfolio/logo.png`. Nessun SVG disponibile.
- **Colori** (campionati): rosso logo **#D51422**; rosso latte Top Espresso ~#C80000; blu notte buste Linea Bar ~#0B0B2A / #12143A; azzurro/blu Linea Casa; bianco. Il CSS del sito usa anche #DD3333, #003399, #004888 (tema WordPress).
- **Font del sito ufficiale**: Raleway, Playfair Display, Roboto (tema). Il wordmark MORENO è un grottesco heavy condensato (stile Impact/Compacta): nel concept → **Anton** come display.
- **Packaging autentico** (foto ufficiali scontornate): latta 3 kg Top Espresso / Top Espresso Extra (rossa, wordmark bianco, tazzina, skyline di Napoli col Vesuvio, "IL VERO ESPRESSO NAPOLETANO"); buste Linea Bar 1 kg blu notte con MORENO rosso verticale; Electus verde/rame; Linea Casa (lattina Aroma di Napoli, buste sottovuoto blu Gran Miscela e gialla Miscela Classica); cialde/capsule in scatole blu/rosse; Vending in buste avana.
- **Elementi distintivi**: claim "Il vero espresso napoletano" (stampato su latte e buste); skyline di Napoli col Vesuvio sulla latta (→ legittima il Vesuvio dello storyboard come elemento del packaging reale); bandierina tricolore sulla tazzina.
- Badge esposti in home: "Marchio Storico" e "ISO 22000 Certified" (solo immagini, senza testo esplicativo) → **non usati** nel concept perché il sito non ne specifica dettagli. Logo "Official Partner 26/27" (U.S. Avellino 1912) → non usato.

## Storia (fonte: /storia/, home, catalogo)

| Dato | Testo ufficiale (sintesi) |
|---|---|
| Fondazione | "Agli inizi degli anni 60" Ferdinando Percuoco crea una piccola torrefazione artigianale a **Casoria**, zona industriale alle porte di Napoli: 2 dipendenti, tostatrice da **60 kg**. Nasce "CM". |
| Anni '70 | Dopo 10 anni affermata in Campania; **1972** inizio fornitura al **Gran Caffè Gambrinus** ("che ancora oggi serve le nostre migliori miscele"); tostatrice 4 volte più grande, dipendenti ×10. |
| Stabilimento | 16.000 mq. Capacità giornaliera "circa 80 ton" (pagina Storia) / "circa 70 ton" (pagina Produzione) → **discrepanza**: il concept usa ~70 t della pagina Produzione, citata. |
| Anni '80 | coinvolgimento dei 4 figli; crescita Ho.Re.Ca. |
| 1996 | prime produzioni di cialde. "Tra le prime torrefazioni campane" a dedicare linee al monoporzionato (/le-nostre-compatibilita/). Presenti nel monoporzionato "da oltre 20 anni". |
| 2010 | acquisizione del marchio **Caffè Teichner** → primo deposito a Roma, fornitura all'**Antico Caffè Greco** di via Condotti. |
| Oggi | **7 depositi** (Lombardia, Lazio, Calabria, Puglia, Sicilia, Piemonte, Molise); presenza in **4 continenti, 60 nazioni** ("oltre 60 paesi" in home); **terza generazione** famiglia Percuoco; "Da 50 anni" (meta description home). |

## Produzione (fonte: /produzione/, catalogo)

Arabica e Robusta "girando per il mondo tra gli altopiani del Brasile e del Centro America e tra le coste dell'Africa"; miscelatura di chicchi
già tostati o crudi; **tostatura scura** ("Tipica delle torrefazioni del Sud… segreto per un espresso deciso e molto corposo, eliminando l'acidità") — citazione
fedele usata nel sito; linee: grani bar, macinato casa, vending, cialde e capsule; **azoto nelle latte, valvola nelle buste**.
Capacità singole linee: 57 t grani in confezioni, 25 t grani in barattolo, 18 t macinato sottovuoto, 720.000 pezzi monodose.
Catalogo: "La tradizione napoletana vuole una tostatura scura e lenta…" (citazione usata nella sezione Cultura); latte 3 kg "prodotte internamente con sistema salva-aroma e azoto"; leva/automatica.

## Prodotti (catalogo del sito: 18 schede, tutte reali)

| Prodotto | Linea | Formato (fonte) | Foto | Link |
|---|---|---|---|---|
| Top Espresso | Bar | latta banda stagnata 3 kg (/linea-bar/) | ufficiale | /linea-bar/ |
| Top Espresso Extra | Bar | latta 3 kg | ufficiale (scontornata da fondo bianco) | /linea-bar/ |
| Gran Miscela Bar, Super Bar, Extra Bar, Espresso Bar | Bar | busta con valvola 1 kg | ufficiali | /linea-bar/ |
| Decaffeinato Bar | Bar | grani 1 kg (catalogo) | ufficiale | /linea-bar/ |
| Electus | Premium | grani 1 kg, "100% Arabica" (titolo pagina), note frutta/cacao (catalogo), origini Brasile/Colombia (grafica pagina) | ufficiale | /electus-premium-quality-coffee/ |
| Aroma di Napoli | Casa | lattina 250 g | ufficiale | shop `500g-caffe-moreno-macinato-miscela-top-espresso` |
| Gran Miscela, Miscela Classica | Casa | sottovuoto 250 g | ufficiali | shop |
| Cialde E.S.E. 44 mm compostabili (CIC) | Monoporzionato | 50/150 pz, 7 g | ufficiale | shop |
| Aroma Top 30 cialde | Retail | 30 pz | ufficiale | /linea-retail/ |
| Capsule compatibili Nespresso®* | Monoporzionato | 50/100 pz; alluminio 10 pz | shop (ufficiale) | shop |
| Capsule compatibili A Modo Mio®* | Monoporzionato | 50/100 pz | ufficiale (scontornata) | shop |
| Capsule compatibili Espresso Point®* | Monoporzionato | 100 pz | ufficiale | shop |
| Vending Miscela Classica | Vending | 1 kg (shop: 1/3/6 kg) | ufficiale | shop |
| Vending Premium | Vending | 1 kg | ufficiale | /linea-vending/ |

Descrizioni riscritte mantenendo il significato dei testi ufficiali. **Prezzi non mostrati** (variano sullo shop). Disclaimer marchi terzi ripreso dal catalogo.
Non inseriti: Linea Caffè Greco (marchio distinto), prodotti "altri" del catalogo (ginseng, orzo, crema fredda) senza foto/schede web.

## Canali commerciali (verificati)

- **B2C**: shop ufficiale https://caffemorenoshop.it/ (Shopify; categorie Capsule, Cialde, Grani, Macinato; pagine prodotto verificate 200).
- **B2B / Ho.Re.Ca.**: agenti commerciali in tutte le regioni; officina interna e tecnici per assistenza macchine (home); 7 depositi; catalogo PDF; merchandising (insegne, tazze, stampe, abbigliamento).
- **Contatti**: Via Capri 1, 80026 Casoria (NA) · +39 081 759 0601 · info@caffemoreno.it · Caffè Moreno SRL P.IVA 03044771214.
- **Export**: 60 nazioni / 4 continenti; versione inglese https://caffemoreno.it/en/.
- Nessun form, nessuna raccolta dati nel concept.

## Cosa NON è verificabile / non usato

- Anno esatto di fondazione (il sito dice "inizi degli anni 60"): il concept usa "Anni '60".
- Capacità 70 vs 80 t/giorno (fonti interne discordanti): usato 70 t citando /produzione/.
- Dettagli di "Marchio Storico" e ISO 22000 (solo badge): non citati.
- Piantagioni/fornitori specifici: non dichiarati (solo aree d'origine generiche) → nessuna origine attribuita oltre a quelle del testo.
- Rapporto attuale con il Gran Caffè Gambrinus e l'Antico Caffè Greco: riportato "secondo l'azienda", nessuna foto dei locali usata.
- Instagram/Facebook: non consultati (login). Persone dello spot RAI: non usate (diritti d'immagine).
- Il brief committente non richiede verifiche specifiche per Moreno oltre a "solo informazioni verificabili" e "non cartolina turistica": Napoli è rappresentata con un'immagine CGI urbana (dichiarata) e con il Vesuvio, che compare sul packaging reale.
