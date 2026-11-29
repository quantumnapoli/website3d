# BrasCafè — Scheda di ricerca (FASE 1–2)

Concept dimostrativo indipendente · Progetto 04 «FROM NATURE TO ESPRESSO» · ricerca del 29/11/2026.
Tutte le pagine sono state scaricate con `curl` (HTTP 200) e salvate in `raw/coffee/brascafe/html/` (testo estratto `*.txt`);
schede prodotto in `raw/coffee/brascafe/products/`; immagini ufficiali in `raw/coffee/brascafe/img/`.
L'audit automatico (`scripts/audit_brand.py coffee-brascafe …`) è in `raw/coffee-brascafe/audit.md` (molte immagini non scaricate
dall'audit per limiti di frequenza del server: recuperate a mano, una alla volta, con pausa).

## 1. Fonti consultate

| Sigla | URL | Contenuto usato |
|---|---|---|
| HOME | https://brascafe.it/ | claim, filiera corta in 4 passi, certificazioni, FAQ, contatti, footer legale |
| CHI | https://brascafe.it/chi-siamo/ | storia 1936 → oggi, Alfredo Resi, Paolo Resi, numeri dello stabilimento, FAQ |
| FIL | https://brascafe.it/filiera-del-caffe/ | 4 passaggi della filiera, origini, «oltre 30 paesi», FAQ (BRC grado AA, visite) |
| STA | https://brascafe.it/stabilimento-di-torrefazione/ | fasi nello stabilimento, capacità, visite su appuntamento, indirizzo |
| CERT | https://brascafe.it/caffe-certificato/ | ISO 9001 (dal 2009), BRC Food (dal 2016), FDA, biologico CCPB, HACCP |
| MIS | https://brascafe.it/miscele-caffe-napoletano/ | origini principali, tostatura lenta ~15 min, composizione Arabica/Robusta delle 4 miscele bar |
| CAT | https://brascafe.it/catalogo/ + `/categoria-prodotto/*` | elenco prodotti in vendita |
| PROD | https://brascafe.it/prodotto/<slug>/ (14 schede) | nome, formato, descrizione, prezzo, disponibilità (JSON-LD + testo) |
| UFF | https://brascafe.it/caffe-per-ufficio/ | offerta ufficio: compatibilità, comodato, assistenza, campionatura gratuita, 4 passi |
| PL | https://brascafe.it/caffe-private-label/ | private label: formati, 4 passi, mercati Italia/Europa/USA |
| BAR | https://brascafe.it/fornitore-caffe-per-bar/ | forniture horeca: comodato, formazione al banco, assistenza |
| RIV | https://brascafe.it/diventare-rivenditore-caffe/ | programma rivenditori, listino riservato |
| BIO | https://brascafe.it/caffe-biologico/ | linea biologica CCPB, cialde ESE in carta filtro compostabile |
| CASA | https://brascafe.it/caffe-per-casa/ | shop B2C: spedizione 24/48 h, reso 14 giorni |
| SCE | https://brascafe.it/come-scegliere-il-caffe/ | guida per metodo/intensità/aroma |
| CON | https://brascafe.it/contatti/ | telefono, email, indirizzo, orari |
| Social | instagram.com/brascafe · facebook.com/caffeadarte · linkedin.com/company/brascafè (link dal footer ufficiale) | solo come collegamenti; Instagram richiede login, non analizzato |

## 2. Identità

- **Società**: Resi Bras S.r.l. — **marchio**: BrasCafè (CHI, FAQ «Che differenza c'è tra Resi Bras e BrasCafè?»).
- **Sede e stabilimento**: Via Carlo di Tocco 27, 80142 Napoli (NA) — P.IVA 01538170638 (footer HOME; CON; STA). «A due passi dal porto di Napoli» (STA).
- **Torrefazione familiare dal 1936**, quarta generazione, famiglia Resi (CHI, HOME «Dal 1936 · 4 generazioni»).
- **Guida attuale**: Paolo Resi, quarta generazione, Managing Director e Direttore Commerciale (CHI).
- **Lingue del sito**: italiano / inglese (WPML).

### Storia (CHI) — date verificate
| Data | Fatto (parafrasi fedele) |
|---|---|
| 1936 | Alfredo Resi, imprenditore napoletano, attende al porto di Napoli i sacchi di juta dal Brasile; importa caffè verde e rifornisce le prime torrefazioni italiane. Citazione: «Il caffè buono non si improvvisa. Si studia, si sceglie, si tosta. E poi si ricomincia.» — Alfredo Resi, 1936 |
| 1946 | Nasce Brazil Company, «dalla rotta brasiliana da cui tutto era partito» |
| 1978 | La seconda generazione fonda Resi Bras |
| Anni '80 | La famiglia comincia a tostare in proprio nello stabilimento di Napoli: nasce il marchio BrasCafè |
| Oggi | Quarta generazione; caffè distribuito in Italia, Europa e Stati Uniti, tostato nello stesso stabilimento |

### Numeri dichiarati (CHI, FIL, STA, PL)
- 800 kg di caffè tostati ogni ora (capacità massima: «fino a 800 kg all'ora», STA FAQ)
- ~15 minuti per ciclo di tostatura, curva dedicata a ogni miscela (FIL, MIS)
- fino a 10.200 cialde confezionate ogni ora (CHI, STA FAQ)
- 7,5 g di caffè per ogni espresso (CHI)

## 3. Verifiche richieste dal committente (filiera, certificazioni, origini)

| Affermazione | Esito | Fonte |
|---|---|---|
| Torrefazione familiare dal 1936 | **VERIFICATO** — ma il 1936 è l'inizio dell'**importazione** del verde; la **tostatura in proprio** inizia negli **anni '80** | CHI, STA FAQ «La famiglia Resi importa caffè a Napoli dal 1936 e tosta in proprio dagli anni '80» |
| Marchio di Resi Bras S.r.l. | **VERIFICATO** | CHI FAQ, footer |
| Importa il verde da 30+ paesi | **VERIFICATO** («Selezioniamo il caffè verde in oltre 30 paesi») | FIL hero + FAQ |
| Origini principali | **VERIFICATO** come aree: Brasile; Centro e Sud America (Colombia, Honduras, Guatemala in FIL; Brasile, Colombia, Honduras in MIS); Africa (Uganda in MIS); India | FIL «Le origini», MIS «Le nostre origini principali», schede prodotto («Arabica da Brasile, Honduras, Uganda, Colombia e India») |
| Tosta e confeziona nello stesso stabilimento | **VERIFICATO** | STA, FIL, CHI («Selezione, tostatura e confezione: sotto lo stesso tetto, a Napoli») |
| Controllo in laboratorio di ogni partita prima della tostatura | **VERIFICATO** | FIL passo 2 + FAQ |
| Tostatura «a tamburo», lenta, ~15 min | **VERIFICATO** | HOME «Tostiamo a Napoli, a tamburo», MIS, FIL FAQ |
| ISO 9001 | **VERIFICATO** — «dal 2009», ente URS (logo «United Registrar of Systems», certificato N.214000/A/0001/AC/ITN visibile nel logo) | HOME, CERT |
| BRC | **VERIFICATO come «BRC Food», dal 2016**; il grado **AA** compare **solo** nella FAQ di FIL («certificata ISO 9001, BRC Food grado AA») → nel sito scriviamo «BRC Food (grado AA secondo la pagina Filiera)» | CERT, FIL FAQ |
| Biologico CCPB | **VERIFICATO** — «referenze certificate biologiche (CCPB)… Non tutta la gamma è biologica» | HOME FAQ, BIO |
| Registrazione FDA dello stabilimento | **VERIFICATO** | HOME, CERT |
| Piantagioni di proprietà | **NON DOCUMENTATO** — il sito parla di selezione del verde «nelle piantagioni» dei paesi produttori, mai di piantagioni proprie → nel concept le scene di piantagione sono **«rappresentazione della filiera del caffè»** | FIL, MIS |
| Lavorazione all'origine (raccolta, spolpatura, essiccazione, decorticazione) | **NON DOCUMENTATO** come attività BrasCafè → raccontata solo come **filiera generale** del caffè, traccia separata | — |
| Specifiche varietà/fattorie/produttori nominati | **NON DOCUMENTATO** (solo «pochi produttori», HOME) → non nominati | HOME |
| Packaging compostabile | **VERIFICATO solo per le cialde ESE in carta filtro** («compostabile e certificata») | BIO, SCE |
| Recupero di calore in torrefazione | **VERIFICATO** come dichiarazione («800 kg/ora con cicli da 15 minuti e recupero di calore») | BIO |
| Quale referenza esattamente è biologica | **NON VERIFICABILE** dalle schede prodotto scaricate (nessuna indicazione bio nelle 12 schede caffè) → nel catalogo nessun badge bio | PROD |

## 4. Logo, font, colori

- **Logo ufficiale**: `logo-menu.png` (456×101, PNG trasparente: «Bras» bianco su antracite, «cafè» corsivo bianco su mattone, tre quadratini e banda tricolore) e `cropped-logo-brascafe-quadrato.png` (512×512). Nessun SVG pubblicato. Usati senza modifiche (copia in `public/brand/`).
- **Colori del logo (campionati)**: antracite `#3E3C3E`, mattone `#843B35`, bianco, verde tricolore `#61B33B`, rosso tricolore `#E5201F`.
- **Colori CSS del sito ufficiale (audit)**: `#843b35` (92), `#391916` bruno scuro (52), `#fcf5f4` crema rosata (70), `#212121`.
- **Packaging (foto ufficiali)**: buste 1 kg in toni polverosi — salvia (Espresso Bar), malva/bordeaux (Full Arabica Bar), blu acciaio (Crema Bar), grigio (Moka Bar), bordeaux/nero (Forte), nero/rosso (Classico); in basso un orizzonte di chicchi tostati. Scatole cialde: ocra (Fantasia), salvia (Talento); capsule: cioccolato (Equilibrio), azzurro (Espresso Point).
- **Font**: Instrument Sans (file woff2 self-hosted sul sito ufficiale), Roboto/Roboto Slab (tema). → nel concept: **Instrument Sans** come testo (continuità col brand) + **Fraunces** (serif morbido, asse SOFT) per i titoli.

## 5. Prodotti realmente in vendita (shop online ufficiale, 29/11/2026)

| Prodotto (nome ufficiale) | Formato | Descrizione (sintesi fedele) | Prezzo | Stato | URL |
|---|---|---|---|---|---|
| Full Arabica Bar | grani 1 kg | 100% Arabica, tostatura scura, profilo burroso e fresco; Arabica da Brasile, Honduras, Uganda, Colombia, India | 22,00 € | disponibile | /prodotto/caffe-in-grani-100-arabica/ |
| Crema Bar | grani 1 kg | Arabica e Robusta (80/20 secondo MIS), crema densa e persistente, note floreali e fruttate, regge nel latte | 21,00 € | disponibile | /prodotto/caffe-in-grani-per-cappuccino/ |
| Espresso Bar | grani 1 kg | Arabica e Robusta (50/50 secondo MIS), note di vaniglia e frutta secca, crema compatta | 19,00 € | disponibile | /prodotto/caffe-in-grani-per-espresso/ |
| Moka Bar | grani 1 kg | Arabica e Robusta (30/70 secondo MIS), speziata e morbida, finale dolce | 18,00 € | disponibile | /prodotto/caffe-in-grani-per-moka/ |
| Forte | grani 1 kg | 100% Robusta, deciso e corposo, richiami speziati, crema abbondante | 15,00 € | disponibile | /prodotto/caffe-in-grani-100-robusta/ |
| Classico | grani 1 kg | Arabica e Robusta, speziato e corposo, «il ricordo del caffè del bar» | 15,00 € | **esaurito** | /prodotto/caffe-in-grani-classico/ |
| Fantasia | cialde ESE 44 mm, 50 / 150 pz | Arabica e Robusta, note fruttate e di arachidi tostate, carta filtro | 14,00 € / 26,00 € | disponibile | /prodotto/cialde-ese-fruttato-50-pezzi/ · -150-pezzi/ |
| Talento | cialde ESE 44 mm, 50 / 150 pz | 100% Robusta, speziato e corposo, crema abbondante | 8,00 € / 25,00 € | disponibile | /prodotto/cialde-ese-100-robusta-50-pezzi/ · /cialde-ese-100-robusta/ |
| Equilibrio | capsule compatibili Nespresso®*, 50 pz | Arabica e Robusta, note speziate e morbide | 13,00 € | disponibile | /prodotto/capsule-compatibili-nespresso/ |
| Espresso Point | capsule compatibili Lavazza Espresso Point®*, 100 pz | Arabica e Robusta, corposo e cremoso | 25,00 € | disponibile | /prodotto/capsule-compatibili-lavazza-espresso/ |
| Set 6 tazzine | accessorio | tazzine per espresso | 15,00 € | disponibile | /prodotto/set-6-tazzine-da-caffe/ |
| Tazzone porta zucchero | accessorio | tazzone brandizzato | 19,00 € | disponibile | /prodotto/tazzone-porta-zucchero/ |

\* marchi di terzi citati dal brand solo per indicare la compatibilità.
Prezzi: quelli pubblicati sullo shop ufficiale il 29/11/2026 (JSON-LD `offers.price`). Nel concept sono mostrati con la data di rilevazione e il rimando allo shop.

## 6. Percorso commerciale reale (B2C / B2B)

- **B2C**: shop online ufficiale (catalogo + carrello, pagamenti carta/PayPal/bonifico/Klarna; spedizione in tutta Italia 2–4 gg lavorativi secondo FAQ HOME, «entro 24 ore» la partenza secondo le schede; reso entro 14 giorni — CASA).
- **Ufficio** (UFF): capsule/cialde compatibili Nespresso, A Modo Mio, Espresso Point, ESE; macchina in comodato con manutenzione e ricambi; fornitura ricorrente; un'unica fattura mensile; **campionatura gratuita**; 4 passi (campionatura → prova → fornitura → avvio); multi-sede.
- **Bar/horeca** (BAR): fornitura ricorrente, referente dedicato, macchina in comodato, formazione al banco, assistenza tecnica, campionatura.
- **Rivenditori** (RIV): prodotto a marchio BrasCafè, listino riservato, materiali POS.
- **Private label** (PL): grani, macinato, cialde ESE, capsule compatibili (Nespresso e Lavazza Espresso Point) a marchio del cliente; miscela su profilo o da gamma; packaging a marchio; lotti tracciati; campionatura prima dell'impegno; produzione per Italia, Europa, USA; 4 passi.
- **Visite allo stabilimento**: su appuntamento, per buyer, distributori, partner private label e giornalisti (STA, FIL FAQ).
- **Contatti**: tel. +39 081 734 9555 · info@brascafe.it (CON, HOME; nella pagina STA compare anche info@brascafe.com: usiamo quella della pagina Contatti) · lun–ven 9:00–18:00 · WhatsApp (widget sul sito, numero non esposto nel codice → non linkato) · Google Maps «Resibras SRL».

## 7. Fotografie ufficiali usate (con permesso da verificare col brand: uso dimostrativo, attribuite)

Packshot prodotto (12), logo, foto stabilimento (`Stabilimento-1.jpg` tostatrice, `Torrefazione-1.jpg`, `Visita-1.jpg` reparto tostatura,
`Why-certificazioni-1.jpg` linea di confezionamento, `Import-diretto-2.jpg` magazzino verde, `Origini-1.jpg` sacchi Resibras,
`Fileiera-1.jpg` mani con caffè verde, `Napoli-1.jpg` verde in tramoggia Resibras), foto ufficio (`Ufficio-3.jpg`), private label (`La-private-label-1.jpg`).
Nel sito ogni foto ufficiale è etichettata «Foto: brascafe.it»; ogni immagine generata «CGI · rappresentazione».

## 8. Cosa NON è verificabile / non usato
- Piantagioni proprie, produttori o fattorie specifiche, metodi di lavorazione all'origine (lavato/naturale), varietà botaniche specifiche.
- Quali referenze dello shop sono biologiche.
- Recensioni Google (widget di terze parti, 5,0 su 9): non riportate.
- Numero WhatsApp (non presente nell'HTML), listini B2B (riservati), minimi d'ordine.
- Premi, quote di mercato, numero di dipendenti, clienti: non presenti → non usati.
- Il claim «Novant'anni» è del brand (BAR, STA): coerente con 1936 → 2026.
