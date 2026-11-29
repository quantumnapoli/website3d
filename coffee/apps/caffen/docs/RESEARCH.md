# Caffen — scheda di ricerca

Ricerca condotta il 29/11/2026 sul sito ufficiale **https://www.caffen.it/** (WordPress/Avada, raggiungibile; alcune
pagine mostrano a intermittenza una schermata anti-bot "One moment, please…" risolta ripetendo la richiesta).
Materiale grezzo scaricato in `raw/coffee/caffen/` (pagine HTML in `pages/`, immagini in `img/`, scontorni in `cut/`,
keyframe in `kf/`, clip in `vid/`) e audit iniziale in `raw/coffee-caffen/`.

## 1. Identità

| Voce | Dato | Fonte |
|---|---|---|
| Ragione sociale | Caffen S.r.l. | /capsule/ (nota marchi) |
| Nome / claim | **Caffen — "Il Don Caffè"**; claim su packaging: **"Aroma di Napoli dal 1955"** | logo, foto packaging ufficiali |
| Significato del nome | acronimo di **"Caffè Napoletano"** | /azienda/ |
| Fondatore | **Don Luigi Percuoco**, 1955, "nel cuore dell'antica città partenopea"; primo locale ai **Quartieri Spagnoli** | /azienda/, /storia/ |
| Generazioni | figlio (1985), figlia (1987), genero (2002), **Stefano, nipote, terza generazione (2013)** | /storia/ |
| Sede operativa | Via Giuseppe Meazza 39, 80026 Casoria (NA) · tel. +39 081 7871023 / 7871022 · fax 081 7871022 · caffen@caffen.it | /contatti/ |
| Sede legale | Via Santa Lucia 36, 80132 Napoli (NA) | /contatti/ |
| Social | facebook.com/caffen · instagram.com/caffenofficial · canale YouTube | header del sito |

### Logo
- File migliori disponibili: `wp-content/uploads/2020/06/CaffenLogo.png` (206×150 PNG trasparente, versione "retina"
  dichiarata dal tema) e favicon `CaffenIco_144.png` (rosso pieno). **Nessun SVG ufficiale**: l'SVG trovato dall'audit
  automatico (`logo-5868362a.svg`) è il logo del plugin cookie "CookieYes", **non** di Caffen → scartato.
- Ovale bianco con bordo rosso, Vesuvio fumante inciso in nero, lettering "CAFFEN" nero, nastro rosso "IL DON CAFFÈ".
- Uso nel concept: PNG ufficiale a ≤ 103 px CSS (2× densità), mai ridisegnato né ingrandito oltre la risoluzione.

### Colori e font del sito
- Colori CSS più frequenti: `#ffffff`, `#000000`, **`#b08f3e` (oro, colore del tema)**, `#333333`, `#d7282f`
  (rosso), `#efead7` (crema), `#8d7232` (oro scuro).
- Packaging: oro metallico con bande rosse e argento (Linea Espresso Bar / Golden), bianco con bande rosse (White),
  verde (Green Horeca), blu (Blue Bar Dek, Eventi), rosso (Assia, Lattina), nero/bianco (Small Line), kraft (Monorigine).
- Font: **Cormorant** (titoli serif del tema), Raleway, Lato, Open Sans, Dangrek, icomoon. Nel concept si mantiene
  **Cormorant** per i testi (continuità) e si introduce Geist come grotesk "architettonico".

## 2. Storia (cronologia verificata su /storia/)
L'anno di ogni voce è un'immagine (`/uploads/2019/05/<anno>.png`); l'abbinamento anno↔testo è stato verificato
sull'ordine nel codice HTML.

1955 nascita ai Quartieri Spagnoli, prima miscela di Luigi Percuoco · 1961 sito più grande, macchine per il
confezionamento in grani · 1968 macinato sottovuoto in sacchetto e lattina · 1970 diffusione tra i baristi di Napoli
e Campania · 1985 entra il figlio · 1987 entra la figlia · 1991 **impianto di torrefazione Probat** · 1996 macinato in
GDO · 1998 nuova confezionatrice sottovuoto · 2002 **inizio export** (con il genero) · 2006 primi riconoscimenti
internazionali, **oro a 3 miscele all'International Coffee Tasting** · 2007 **socio dell'Istituto Nazionale Espresso
Italiano** · 2009 trasferimento in un sito più grande · 2010 nuova medaglia d'oro · 2013 Stefano, terza generazione ·
2015 espansione · 2016 oro all'International Coffee Tasting "organizzato a Taiwan" · 2017 confezionatrice di cialde
(vending) · 2019 nasce **Caffen Accademy**.
Nota: la pagina dice "più di 60 anni" e "esportiamo in 30 paesi", mentre /distributori/ elenca **36 paesi**: il concept
mostra l'elenco di 36 (contato dalla pagina) e non cita il "30".

## 3. Il caffè e il processo (/caffe/, /azienda/)
- Citazione (riportata fedelmente): "Il caffè, più che una semplice bevanda è un rito sociale, un piacere quotidiano
  che apre alla vita; una passione tutta napoletana che ha superato i confini locali conquistando tutto il mondo."
- **Origine**: crudi da piantagioni che garantiscano qualità, costanza, zero difetti, attenzione ad ambiente e
  lavoratori; origini **Brasile, Centro America, Colombia, India**.
- **Selezione**: campioni prelevati dai sacchi che arrivano al **porto di Napoli** per l'assaggio.
- **Controllo qualità**: **ISO 9001:2015** + analisi microbiologiche periodiche presso il laboratorio della
  **Camera di Commercio di Napoli**. (Il footer espone anche il logo RINA AGROQ ISO 9001.)
- Produzione: sede nuova e "modernamente organizzata", controllo qualità in tutte le fasi; Don Luigi "in giro per il
  mondo a selezionare le migliori qualità di crudi".
- Foto dello stabilimento (galleria /azienda/: RICC1408/1410/1414/3713, 02.jpg archivio) → usate come "Foto: Caffen".

## 4. Prodotti (catalogo autentico)
Fonte: pagine prodotto ufficiali; link "Acquista" = pagine di **shop.caffen.it** presenti sul sito ufficiale.

| Famiglia | Linea | Miscele (% arabica) | Formati | Pagina |
|---|---|---|---|---|
| Grani · Espresso Bar | Espresso Italiano Certificato | **Maxima 100%** (certificata INEI; Brasile + America Centrale) | 1000 g / 3000 g | /espresso-italiano/ |
| Grani | Golden Bar (Golden Line) | **Delizia 90%**, **Bar 80%** | 1000 / 3000 g | /golden-bar/ |
| Grani | White Bar (White Line) | **Vesuvio 70%**, **Special 65%**, **Excelsa 60%** | 1000 / 3000 g | /white-bar/ |
| Grani | Small Line | **Top Quality 100%** (busta nera), **Napoli 70%** (busta bianca) | 250 g | /small-line/ |
| Grani · Dek | Blue Bar Dek | Decaffeinato 70% | 250 / 1000 g | /espresso-bar-decaffeinato/ |
| Grani | Vending | Vending 20% | 500 g | /vending/ |
| Grani | Green Bar (Green Line) | Horeca 50% | 1000 g | /green-bar/ |
| Grani | Assia (Red Line) | Assia 30% (grani o cialde) | 1000 g / 7 g | /assia/ |
| Macinato | Miscela Oggi (House Line) | Oggi 70% — "il prodotto maggiormente venduto" della House Line | 250 g sottovuoto | /miscela-oggi/ |
| Macinato | Miscela Eventi | Eventi 100% | 250 g sottovuoto | /miscela-eventi/ |
| Macinato | Dek | Decaffeinato 60% | 250 g | /dek/ |
| Macinato | Lattina Classica | Classica 90% (atmosfera protettiva) | 250 g | /lattina-classica/ |
| Monodose | Cialde | Oro, Classica, Intensa, Decaffeinato | 7 g (ESE 44 mm) | /cialde/ |
| Monodose | Capsule | Oro, Classica, Decaffeinato — compatibili Lavazza Espresso Point®, A Modo Mio®, Nespresso®, Dolce Gusto® (marchi non di Caffen) | — | /capsule/ |
| Monorigine | Excellence Monorigine | Brasile (Pedra Retonda, Matas de Minas), Guatemala (Chimaltenango, comunità di donne), Costa Rica (Los Santos–Tarrazù) | 250 g | /excellence-monorigine/ |

Descrizioni nel concept: sintesi fedeli dei testi delle pagine. Le note decaffeinato (≤ 0,1% caffeina, DPR 10/05/76) e
la nota sui marchi delle capsule sono riportate. **Nessun prezzo** è mostrato (lo shop non è raggiungibile, vedi §8).
Accessori bar (tazze coordinate, tovaglioli e dispenser, portazucchero, grembiule, chicco al cioccolato, specchio,
orologio) esistono sul sito: citati nel percorso Bar/Horeca con link a /accessori-bar/.

### Packshot
Foto prodotto ufficiali (650×858 e 600×600) importate in Higgsfield con `media_import_url` e scontornate con
`image_background_remover` (14 job, 1 credito l’uno); `prod00-400x400.png`, `prod02.png`, `prod03.png`, `prod04` sono già
PNG trasparenti ufficiali. Gli scontorni conservano l'immagine originale (nessuna rigenerazione).

## 5. Riconoscimenti (/blog/category/riconoscimenti/, pagine 1–2)
2006 IIAC International Coffee Tasting (Brescia, 16–17/11/2006): oro a **Maxima**, **Bar**, **Eventi** · 2006 AD e
direttore commerciale soci IIAC "Espresso Specialist", tutti in azienda con la Patente di Assaggiatore · 2010
secondo diploma di Medaglia d'Oro a **Miscela Bar** (Brescia, 26–27/10/2010) · 2011 Tuttofood, "Premio di Nicchia" a
Miscela Bar · 2014 "Gran Premio Isola Sensoriale Coffee Experience 2014" a **Maxima** (Vinitaly, Verona) · 2015 Gold
Medal **Delizia**, International Coffee Tasting 2015 Asia (Taipei) · 2016 Gold Medal **Delizia** · 2020 Gold Medal
**Maxima** · 2020 premio ITCE (International Tea and Coffee Evaluation, Taiwan).

## 6. Caffen nel mondo (/distributori/)
36 paesi elencati: Albania, Austria, Belgio, Bulgaria, Canada, Corea del Sud, Danimarca, Emirati Arabi Uniti, Estonia,
Filippine, Finlandia, Francia, Germania, Giappone, Grecia, Irlanda, Kenia, Libano, Libia, Malta, Norvegia, Polonia,
Repubblica Ceca, Russia, Serbia, Singapore, Slovacchia, Slovenia, Spagna, Svezia, Sud Africa, Svizzera, Taiwan,
Ungheria, UK, USA. Distributore esclusivo per la Serbia (i recapiti personali del distributore non sono ripubblicati).
Fiere (blog News/Eventi): FOODEX Japan 2025, Tokyo 11–14/03 (stand Regione Campania, 50ª ed.); SIAL Paris 19–23/10/2024;
Cibus Parma 7–10/05/2024 (22ª ed.); FOODEX Japan 2024, 5–8/03 (49ª ed.).

## 7. Offerta commerciale reale (B2C / B2B)
- **B2C**: shop online **https://shop.caffen.it/** (link presente in tutto il sito; categorie grani, macinato, cialde ESA).
- **B2B Bar/Horeca**: linee Espresso Bar 1000/3000 g, Green Line per ristoranti e comunità, accessori bar coordinati.
- **Vending**: miscela Vending + cialde (confezionatrice dal 2017).
- **Private label** (/private-label/): miscele personalizzate, grani, macinato sottovuoto, cialde e capsule compatibili.
- **Formazione** (/formazione/): corsi con l'Istituto Internazionale Assaggiatori Caffè — Espresso Italiano Tasting
  (mod. I), Espresso Italiano Specialist (mod. II), Espresso Italiano Experience, Latte Art.
- **Distribuzione estero**: contatto da /distributori/.
- Contatti: telefono, email, form sul sito ufficiale (il concept non ha form: rimanda a /contatti/).
- Target: B2C (casa: macinato, Small Line, cialde/capsule, monorigine) e B2B (bar, horeca, vending, importatori,
  private label).

## 8. Cosa NON è verificabile / scelte prudenti
- **shop.caffen.it non raggiungibile** dall'ambiente di lavoro (proxy: host non consentito): esistenza e prezzi
  non verificati direttamente; i link sono quelli pubblicati dal sito ufficiale. Il dominio legacy `caffen.eu/shop`
  (ancora linkato nel menu) **non risolve** → non usato.
- Nessun SVG del logo; nessuna guida di marca pubblica.
- Instagram/Facebook non consultati (login).
- Le persone nella foto d'archivio `02.jpg` non sono identificate dal sito → didascalia "Foto: archivio Caffen" senza nomi.
- Il "30 paesi" della pagina Storia non coincide con i 36 della pagina Distributori → mostrato solo l'elenco.
- Il video CGI è una **rappresentazione**: la galleria di cemento, l'apertura del pacchetto e la trasformazione dei
  chicchi non rappresentano impianti o processi dell'azienda (dichiarato in pagina: "CGI · rappresentazione generata con IA").
- L'impianto Probat è citato solo come fatto storico 1991; le foto del processo sono quelle della galleria aziendale,
  senza attribuire modelli specifici alle macchine ritratte.
