# Audit — Artigian (artigiansurgelati.it)

Audit del 29/11/2026 sul sito ufficiale https://www.artigiansurgelati.it/ (WordPress 5.7, tema Impreza + WPBakery).
Pagine scaricate in `raw/artigian/pages/` (fuori repo), catalogo estratto in `data/products.json`.
**Tutto ciò che il sito nuovo afferma deve trovarsi qui.**

## Azienda (pagina /azienda/)

- Titolo sezione: "Tradizione e Lavorazione Artigianale".
- Storia legata alla passione partenopea per la rosticceria.
- Fondata da **Marco Caragallo e Annamaria Curcio**, che avevano gestito per anni una piccola pizzeria artigianale
  con prodotti di rosticceria napoletana.
- Il marchio **Artigian nasce nel 1997**: "laboratorio artigianale per prodotti gastronomici surgelati dedicato alla
  lavorazione completa, dall'impastatura alla cottura, fino al surgelamento".
- **2008**: nuovo stabilimento di produzione "tecnologicamente all'avanguardia".
- Clienti: "dalle pizzerie e rosticcerie per il consumo pronto, fino ai supermarket e ai rivenditori".
- Linee: gastronomia, rosticceria, frittelleria; "si preparano velocemente e comodamente in forno o in friggitrice".
- Sezione "Qualità, Sicurezza e Certificazioni": analisi su materie prime e durante la produzione; sistema di
  tracciabilità e rintracciabilità per il prodotto fresco in ingresso (lotto + provenienza + analisi);
  macchinari all'avanguardia e **impianto di pannelli fotovoltaici**; impegno a certificare il Sistema di Gestione
  Integrato Qualità e Sicurezza Alimentare.
- Certificazioni dichiarate: **UNI EN ISO 9001:2015**, **H.A.C.C.P.**
- Documento ASL (immagine sul sito): Reg. (CE) 853/2004, Decreto Dirigenziale n. 36/SAN/STAP-CE del 04/04/2011,
  **numero di riconoscimento Y5G5W** a Gelartigian S.a.s. di Curcio Annamaria & C., stabilimento in Trentola Ducenta.

## Ragione sociale e contatti (footer e /contatti/)

- Gelartigian S.a.s. (titolare del trattamento dati); marchio Artigian — "Gastronomia Artigianale".
- **Sede legale**: Via Eduardo De Filippo, 2 — 80014 Giugliano in Campania (NA).
- **Ufficio e produzione**: Via Larga – Area P.I.P. — 81038 Trentola Ducenta (CE).
- **Tel.** 081 8142870 – 081 5063988 · **Fax** 081 19721052 · **Email** info@gelartigian.it
- Invito ufficiale: "Parlare con noi è molto semplice! Puoi inviarci una mail o, se preferisci, chiamarci direttamente…"
- Social verificato (linkato dal sito): Facebook https://www.facebook.com/artigian.festa — nessun altro social linkato.
- Nessun catalogo PDF pubblicato. Nessun e-commerce: l'azienda non vende online.

## Homepage (slider)

Claim dello slider, testuali: "Veloci da cuocere e preparati solo con ingredienti migliori" (sul sito: "praparati",
refuso), "Una fragranza invitante accompagnata da un sapore delizioso", "Tutta la bontà dei piatti della nostra
tradizione gastronomica", "Tanti nuovi gusti stuzzicanti da provare".

## News & eventi

- "Armonia, gusto e fantasia!" (04/01/2023): video di presentazione "Artigian Gastronomia Artigianale" —
  "Quando la tradizione incontra l'innovazione e diventa gusto Italiano." Video ufficiale `ARTI-1.mp4` (51 s, 1280×720).
- "ARTIGIAN_CIBUS22": partecipazione alla 21ª edizione di **Cibus 2022, Parma**; "Lascia i tuoi contatti ed entra in
  Artigian Family", "C'è sempre un posto in tavola per un amico in più"; ticket omaggio riservati ai clienti via e-mail.
- "Gelartigian a TuttoFood di Milano 2017", "Gelartigian alla fiera di Rimini 2016", iniziativa "Mamme Felici" (2018).

## Identità visiva

- **Logo**: marchio circolare rosso con "A" corsiva bianca e punto verde, ®. File: `artgian-logo.png` (119 px) e
  `segnaposto-gel-artigian.png` (1000 px, su bianco). Logotipo "Artigian" corsivo rosso + "GASTRONOMIA ARTIGIANALE"
  verde (`artigian-footer` 250×59 e ultimo fotogramma del video ufficiale).
- **Palette**: rosso `#e2131b` (dominante: titoli, separatori, icone), verde `#00983a` (punto del logo, sottotitolo),
  bianco, grigi `#666`/`#333`/`#f5f5f5`.
- **Font**: PT Sans (Google Fonts) su tutto il sito.
- **Fotografia**: packshot da studio su fondo bianco, uno per prodotto (531×472 tipico); video ufficiale con
  flat-lay su fondi pastello, mani, ceramiche decorate.
- **Iconografia schede**: orologio (tempo), forno (temperatura forno), friggitrice (temperatura friggitrice), indicatore
  a 4 pallini per Pub (boccale), Bar (cocktail), Gastronomia (cappello da chef).

## Catalogo — 57 prodotti (struttura del menu ufficiale)

| Categoria | Prodotti |
|---|---|
| Frittelleria | 11 |
| Rosticceria | 21 |
| Rusticheria | 14 |
| Gastronomia › Porzionati | 6 |
| Gastronomia › Finger food | 5 |

Campi disponibili per scheda (vedi `data/products.json`): nome, descrizione/ripieno quando presente, formati
(grande/medio/mignon, maxi; Mezza porzione/Mono/Doppia/Family per i porzionati e il finger food), diametro (pizzette
150 Ø), confezione ("In buste", "In vaschette termoretraibili", "In buste e termoretraibile"), "Preferiti da"
(Pub, Bar, Gastronomia e Self Service), tempo di cottura, temperatura forno, temperatura friggitrice (5 prodotti),
indice di preferenza per canale Pub/Bar/Gastronomia da 1 a 4 (51 prodotti, ricavato dal nome del file-icona).

Note di fedeltà:
- "Crocchè napoletano" ha titolo di scheda "Crocchè napoletano grande da forno".
- "Provola e speck in carrozza" usa sul sito la stessa foto del "Tramezzino cotto e formaggio".
- "Frittatina pastellata semilavorata": "Non disponibile da forno" ma la scheda riporta comunque l'icona forno 170°C:
  riportati entrambi così come sono.
- "Misto Napoli": "tramenzino" sul sito (refuso), reso come "tramezzino".
- Nessun prezzo, peso, codice, allergene, valore nutrizionale o pezzi per confezione pubblicati: **non vanno inventati**.

## Cosa NON è verificabile (non scriverlo)

Numero di dipendenti, volumi produttivi, mercati esteri, catena del freddo/logistica, ingredienti oltre a quelli citati,
shelf life, ordini minimi, listini, tempi di consegna, distributori, premi.
