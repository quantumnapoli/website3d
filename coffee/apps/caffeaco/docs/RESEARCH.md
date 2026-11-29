# Caffè ACO — scheda di ricerca (FASE 1–2)

Rilevazione del 29/11/2026 su https://www.caffeaco.it (Wix, raggiungibile; versione /en presente). Audit automatico:
`python3 -I scripts/audit_brand.py coffee-caffeaco https://www.caffeaco.it/` → `raw/coffee-caffeaco/`. Pagine e immagini
scaricate e lette a mano in `raw/coffee/caffeaco/` (pages/, prod/, img/). Ogni fatto usato nel sito è qui con la sua fonte.

## 1. Identità verificata

| Dato | Valore | Fonte |
|---|---|---|
| Ragione / insegna | Caffè ACO (anche "ACO Caffè") — "Torrefazione artigianale" | title della home, `/` |
| Claim | "Creatori di sapori dal 1983" (anche sul logo storico) | h1 home `/`, logo `796b08_1e8f…png` |
| Logo attuale | "ACO LOGO 2025-2.png": scudo marrone, chicco, "ACO", "ARTIGIANA CAFFÈ OVADESE" | header home (`796b08_ce74a5…png`, 1620 px PNG trasparente) |
| Indirizzo | Via Rebba, 59 — 15076 Ovada (AL) (il title riporta "Strada Rebba, 59") | footer home, `/blank-2` (Contatti) |
| Email | info@caffeaco.it | footer, `/blank-2` |
| Telefoni | 0143 86169 · 335 6048218 | `/blank-2` |
| P.IVA | 02133630067 | footer |
| Social | facebook.com/caffeaco.it · instagram.com/caffe_aco | link nel footer (Instagram non consultato: login) |
| Font sito | Raleway (testi), font Wix custom, Avenir light | audit CSS |
| Colori sito | #28311b, #3f7652 (verdi del tema Wix), #000/#fff, #fdfcf9 | audit CSS (non usati: non sono i colori del brand ma del template) |
| Colori brand (ricavati da logo e pack) | marrone logo #3a3029; pack Miscela Bar cremisi; Extrabar rame/arancio; 100% Arabica oro; Decaffeinato azzurro | campionamento PIL dei PNG ufficiali |

## 2. Storia (post ufficiale "La nostra storia", 2/10/2023 — `/post/la-nostra-storia`, sintesi anche in `/azienda`)
- ACO Caffè nasce nel **1983** dalla realizzazione di un sogno.
- Il sogno di un bambino, **Stefano Carosio, per gli amici Nino**, che **negli anni '30 del Novecento**, ogni estate, partiva da
  **Ovada**, nel basso Piemonte, **alla volta di Genova dai cugini**, a scoprire il mestiere della torrefazione.
- "Il mare, la città e il suo porto, l'arrivo delle navi da mondi lontani, che portavano, impilati per bene, i sacchi di iuta con
  dentro il caffè a chicchi, accendevano la fantasia del piccolo piemontese."
- Dai cugini imparava come i chicchi duri e verdi, con il calore e il costante movimento, diventassero più grandi, marroni, leggeri,
  friabili; riconosceva dal profumo ogni fase; si emozionava quando il caffè scendeva dalla macchina espresso.
- Il sogno resta per un po' nel cassetto; nel 1983 Nino avvia una piccola torrefazione artigianale, che oggi **il figlio Alberto**
  porta avanti; Alberto ha evoluto e personalizzato i servizi per i professionisti. "Oggi ACO guarda avanti, pur restando saldamente
  ancorata alla tradizione e al sogno di Nino".

## 3. VERIFICA DEL COMMITTENTE — legami con Genova e con la filiera
| Domanda | Esito | Fonte |
|---|---|---|
| L'azienda ha un legame con Genova? | **VERIFICATO (biografico)**: negli anni '30 il fondatore Nino, bambino, passava le estati a Genova dai cugini e lì scoprì la torrefazione; il porto, le navi e i sacchi di iuta sono un suo ricordo raccontato dall'azienda. | `/post/la-nostra-storia`, `/azienda` |
| ACO importa dal porto di Genova / ha sede o fornitori a Genova? | **NON VERIFICATO** — il sito non lo dice. Nel concept non si afferma mai. | nessuna fonte |
| Origini dei caffè, piantagioni, fornitori, rotte, navi | **NON VERIFICATI** — il sito dice solo "Abbiamo selezionato negli anni i caffè più pregiati dal mondo. Abbiamo studiato piantagioni, chicchi, territorio". Nessun paese, fornitore o rotta citati. | `/azienda` |
| Processo | Verificato in forma generale: torrefazione artigianale e famigliare a Ovada; "impariamo l'innovazione… ma non intendiamo cedere all'industrializzazione"; aromi naturalmente presenti e non aggiunti; confezioni sottovuoto in atmosfera protetta; i "tempi" (ricerca, torrefazione, ~24 s di estrazione, pausa). Nessun dato tecnico su impianti, temperature, tempi di tostatura. | `/post/torrefazione`, `/azienda`, schede prodotto, `/post/quanto-conta-il-tempo…` |

**Decisione per il sito**: il porto di Genova è l'ambientazione del ricordo di Nino (fatto biografico pubblicato) ed è dichiarato
"CGI · rappresentazione"; il footer precisa che non indica rotte, fornitori o provenienze. La rotta tratteggiata del diario di bordo
è dichiarata decorativa; le uniche coordinate mostrate sono quelle geografiche reali di Genova e Ovada. Nessuna nave, rotta,
origine, fornitore o macchina viene attribuita ad ACO.

## 4. Catalogo reale (shop Wix `/category/all-products`, 21 prodotti, prezzi IVA inclusa al 29/11/2026)
| Prodotto | Prezzo | Formati / note (dalla scheda) | URL |
|---|---|---|---|
| Miscela Bar | da 7,90 € | Arabica+Robusta, "intensa ed aromatica con sentori di fave di tonka, zucchero caramellato, malto e gianduia"; 250 g macinato, 500 g grani, 1 kg grani, 3 kg grani; sottovuoto in atmosfera protetta | /product-page/miscela-bar-3-kg |
| Miscela Extrabar | da 8,40 € | Arabica + piccola % Robusta, "dolce e amabile… nocciola, miele, caramello e datteri appassiti"; 250 g macinato, 1 kg grani, 3 kg grani; "Gold Medal 2020" (medaglia sul packshot: "International Coffee Tasting – IIAC") | /product-page/miscela-extrabar-3kg |
| Miscela 100% Arabica | 28,90 € | 1 kg in grani; "gusto dolce e morbido… agrumi caldi e fiori dolci" | /product-page/miscela-100-arabica |
| Miscela Decaffeinato | da 9,50 € | Arabica e Robusta; 250 g macinato, 500 g grani | /product-page/miscela-decaffeinato-scegli-il-formato |
| Cialde E.S.E. compatibili compostabili | da 8,90 € | conf. 20 pz / scatola 150 pz | /product-page/cialde-e-s-e-compatibili-compostabili-150-pz |
| Capsule compatibili "A Modo Mio" 192 pz | 57,90 € | | /product-page/capsule-compatibili-a-modo-mio |
| Capsule FAP compatibili Lavazza 100 pz | 40,90 € | | /product-page/capsule-fap-lavazza-compatibili-100-pz |
| Bustine monodose Decaffeinato 160 pz | 50,90 € | | /product-page/bustine-monodose-decaffeinato-pz-160 |
| Kit degustazione macinato 3×250 g | 24,00 € | Bar, Extrabar, 100% Arabica | …/bundle-degustazione-…-3-conf-250-g |
| Kit degustazione 3 kg in grani | 81,90 € | 3×1 kg | …/bundle-kg-3-degustazione-… |
| Barattolo regalo 100% Arabica 250 g | 9,50 € | latta a chiusura ermetica | …/barattolo-regalo-miscela-100-arabica-macinato-250g |
| Miscela Bar macinato 500 g in latta | 16,90 € | | …/barattolo-regalo-miscela-bar-macinato-500g |
| Extrabar 2×250 g confezione regalo avana | 14,90 € | | …/miscela-extrabar-2-x-250g-macinato-confezione-regalo-avana |
| 100% Arabica 1 kg + 2 tazzine ACO | 41,90 € | ceramica artigianale italiana | …/bundle-miscela-100-arabica-1kg-set-2-tazzine-ceramica-aco |
| Extrabar 1 kg + 2 tazzine ACO | 39,90 € | | …/bundle-miscela-extrabar-1kg-set-2-tazzine-ceramica-aco |
| 100% Arabica 1 kg + Ovada DOCG La Piria | 44,00 € | cantina La Piria di Rocca Grimalda (AL) | …/bundle-miscela-100-arabica-1kg-ovada-docg |
| Extrabar 1 kg + Ovada DOCG La Piria | 41,90 € | | …/bundle-miscela-extrabar-1kg-ovada-docg |
| 100% Arabica 1 kg + KAFA | 54,00 € | grappa al caffè KAFA 0,70 l | …/bundle-miscela-100-arabica-1kg-grappa-al-caffè-0-75-lt |
| Extrabar 1 kg + KAFA | 51,90 € | | …/bundle-miscela-extrabar-1kg-grappa-al-caffè-0-75-lt |
| KAFA — grappa al caffè 0,70 l | 30,00 € | "Dalla passione per la torrefazione ACO e dall'arte della distillazione nasce KAFA" | …/kafa-grappa-al-caffè-0-70-lt |
| Grembiule ACO | 15,90 € | cotone, logo ricamato | …/grembiule-aco |

Foto prodotto: URL `static.wixstatic.com/media/<id>` (elenco completo in `raw/coffee/caffeaco/pages/products.json`). Packshot scontornati
usati nel compositing: Miscela Bar (`796b08_e99adc…png`, PNG trasparente 500 px), 100% Arabica (`796b08_d70b15…png`, 600 px, ripulito
dal cerchio "special blend" con PIL), Extrabar (`796b08_d1a040…png` su bianco, scontornato con Higgsfield `remove_background`).

## 5. Percorso commerciale reale
- **B2C**: shop online Wix (carrello e pagamento sul sito ufficiale) — `/category/all-products` e schede prodotto.
- **B2B / Horeca** — pagina "Mondo Bar" (`/mondo-bar-1`): "Bar, Pasticcerie, Laboratori e Ristoranti"; "Abbiamo scelto di restare una
  torrefazione pura e semplice per non andare in concorrenza con i nostri clienti"; assistenza e fornitura, formazione specifica,
  supporto tecnico; da `/azienda`: allestimento del locale (targa in metallo, stoviglie, materiale usa e getta, grembiuli, vasellame
  in ceramica italiana, tessuti di cotone).
- **Private label** — "Con il tuo Logo" (`/progetto-personal`): confezioni con nome e logo del cliente ("La nostra qualità… Il tuo marchio!").
- **Contatti**: email, due telefoni, indirizzo (nessun WhatsApp o punto vendita indicato).
- **Vending**: NON documentato sul sito (non citato nel concept).
- Blog "Profumo di Caffè" (`/blog`): 4+ articoli (tempo, miscela, conservazione, autunno).

## 6. Immagini ufficiali usate (tutte da caffeaco.it / static.wixstatic.com)
Tostatrice B/N, chicchi crudi e tostati, chicchi su iuta, magazzino con sacchi, vasca di raffreddamento, tazzina al bar, portafiltro,
barattolo/portabustine, confezioni personalizzate (2), espresso in estrazione, foto prodotto del catalogo. La persona nella foto del
magazzino non viene identificata nel sito (nessuna didascalia nominativa).

## 7. Cosa NON è verificabile
Paesi d'origine e fornitori del crudo; impianti e macchinari (modello, capacità); legami commerciali con il porto di Genova; premi oltre
alla "Gold Medal 2020" indicata dal brand; quantità prodotte; dipendenti; punti vendita fisici; offerta vending; contenuti Instagram
(login richiesto). Nessuno di questi elementi compare nel sito come fatto.
