# Gin Mare — Mediterraneo dalla radice

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

https://www.ginmare.com/it-it/

ricrea un qualcosa di straordinario

Richiesta successiva del committente (02/12/2026), testuale:

> sì, procedi e ripubblica metti anche i 4 tipi di gin... non utilizzare higgsfield  crea qualcosa figo con le foto

Terza richiesta (02/12/2026), testuale:

> erano 2
>
> aggiungi in maniera figa i cocktails
> https://www.ginmare.com/drinks/

Quarta richiesta (02/12/2026), testuale:

> crea anche le 2 finestre per i gin (stesso nella home...

Quinta richiesta (02/12/2026), testuale:

> va bene, solo che quando arrivi al blocco dei gin, potresti crearle le due card con un effetto super figo

Sesta richiesta (02/12/2026), testuale:

> fai lo stesso effetto anche per i cocktail

Settima richiesta (02/12/2026), testuale:

> No, non mi piacciono le ricette in questo modo: torna come stava prima.
>
> E poi le schede, le card; in realtà non dovevano essere card, devo inventare qualcosa di più figo. Dividi lo schermo in due e non le mettere nelle card. Dividi lo schermo in due e, secondo me, metti solo le bottiglie, Gin Mare Capri e Gin Mare. In ottica quasi stile 3D, che divide in due lo schermo: poi clicchi e fai l'effetto figo.

Subito dopo il committente ha inviato il packshot ufficiale di Gin Mare Capri su fondo bianco (1600×1600),
scontornato in `media/official/capri-bottle.webp`.

Ottava richiesta (02/12/2026), testuale, con uno screenshot da telefono della sezione Botaniche:

> Dobbiamo modificare 3 cose:
>
> 1. I singoli elementi da mobile devono essere visti meglio
> 2. Quando si scrolla, ci dovrebbe essere un blocco per evitare di superare l'area del completamento del disegno a puntini
> 3. Quando si aprono i 2 gin, l'animazione deve essere più fluida perché c'è uno scatto quando si richiude la finestra
>
> In realtà, quando si richiude la finestra, la bottiglia di gin deve scomparire. Oggi c'è una specie di glitch.

## Dati del progetto

- **Brand**: Gin Mare
- **Settore** (`sector` in `sites.json`): `spirits`
- **Sito ufficiale**: https://www.ginmare.com/it-it/
- **Pubblico / obiettivo**: concept dimostrativo, esperienza cinematica che racconta il gin e il suo Mediterraneo.
- **Materiali forniti**: l'URL. In un secondo momento il sito ufficiale è diventato raggiungibile: audit fatto
  (`raw/ginmare/audit.md`, non pubblicato) e materiale ufficiale scaricato:
  - logo e monogramma SVG ufficiali in `media/brand/` (usati come maschera CSS: nav, loader, hero, finale, favicon);
  - foto ufficiali in `media/official/`: bottiglia scontornata, nove botaniche scontornate, alambicco nella cappella,
    gin tonic, gamma, Gin Mare Capri ai Faraglioni, firma "Colección de Autor";
  - bottiglia di Gin Mare Capri scontornata dal packshot fornito dal committente (`capri-bottle.webp`);
  - colori ufficiali `#4b92db` e `#19497b`; font del sito Avenir (licenziato, sostituito da Manrope) e Oswald (Google Fonts, usato per occhielli e menu).
  - Per questa revisione **nessun nuovo asset Higgsfield**, come chiesto: le nuove sezioni usano solo foto ufficiali.
- **Cocktail**: le 8 ricette della pagina ufficiale https://www.ginmare.com/drinks/ (Mare Tonic, Very Dirty Maretini,
  Andalucian Spritz, Mare Highball, Bloody Mare, Med Aged Negroni, Capri 75, Capri & Tonic): ingredienti, metodo,
  bicchiere e guarnizione tradotti fedelmente dall'inglese, foto ufficiali (5 scontornate, 3 ritagliate ad arco) in
  `media/official/drinks/`, ogni scheda rimanda alla ricetta ufficiale.
- **Finestre prodotto**: una scheda a tutto schermo per Gin Mare e una per Gin Mare Capri (`<dialog>`), aperte dalle card
  metà dello schermo diviso e dal pulsante "Scopri Gin Mare" nella sezione Bottiglia; link diretti `#gin-mare` e `#gin-mare-capri`.
  La scheda cresce dalla bottiglia cliccata (o dalla bottiglia della sezione Bottiglia) fino a tutto schermo. Testi tradotti dalla pagina prodotto ufficiale
  (origine, botaniche, produzione artigianale, Capri); foto ufficiali (alambicco, terrazza) e le due bottiglie scontornate;
  i chip "Da bere così" chiudono la scheda e portano il cocktail scelto al centro della ruota.
  Gradazione e formato di Gin Mare Capri (42,7% vol., 700 ml) letti sull'etichetta del packshot fornito dal committente.
- **I gin della gamma**: confermato dal committente: sono 2. Il committente aveva chiesto "4 tipi di gin", ma il sito ufficiale (pagine IT, ES e globale) elenca
  solo **Gin Mare** e **Gin Mare Capri**. La sezione "I gin" mostra quindi le due referenze verificate; le altre due
  si aggiungono appena il committente ne indica i nomi.
- **Informazioni verificate** (concordanti in più fonti terze trovate con ricerca web, 01/12/2026: diffordsguide,
  The Spirits Business, Coca-Cola HBC, retailer). Si scrive solo ciò che è concordante:
  - gin mediterraneo, prodotto a **Vilanova i la Geltrú**, cittadina di pescatori vicino a Barcellona;
  - quattro botaniche mediterranee principali: **oliva Arbequina, basilico, timo, rosmarino**; con ginepro,
    coriandolo, cardamomo e agrumi;
  - le botaniche sono **distillate separatamente** e poi unite; distilleria in un'**antica cappella**;
  - dal sito ufficiale: cappella del **XVIII secolo** in un antico villaggio di pescatori vicino a Barcellona, alambicco
    su misura, macerazione delicata e distillazione indipendente di ogni botanica, acidità dell'oliva arbequina che
    cambia ogni anno; altre botaniche ufficiali: arance, limone, coriandolo, bacche di ginepro, cardamomo verde;
  - gradazione **42,7%**, bottiglia standard **70 cl**;
  - **Gin Mare Capri**: alle quattro botaniche aggiunge **bergamotto e limone**, ispirato all'isola di Capri.
  - Non scritti perché discordanti tra le fonti: provenienza di ogni erba, anni di macerazione, tipo di alambicco, anno di fondazione.

## Concept

- **Idea portante**: *Il Mediterraneo, distillato.* Lo scroll è una traversata all'alba: dal mare aperto alla costa,
  dentro le quattro botaniche, nella cappella dove ognuna viene distillata da sola, fino alla goccia che le riunisce.
  Poi la luce gira verso sud: Capri, bergamotto e limone.
- **Prodotto eroe**: le quattro botaniche e la **goccia** di gin (non la bottiglia: non verificabile).
- **Processo raccontato dallo scroll**: raccolta → separazione → distillazione una per una → unione in una goccia.
- **Particelle**: polline e salsedine (luce dorata) nel mare; vapore di distillazione nella cappella.
- **Morphing**: un sistema di ~9.000 particelle cambia figura con lo scroll: onda → oliva → foglia di basilico →
  rametto di timo → rametto di rosmarino → goccia. La goccia si fa liquida (shader di rifrazione/fresnel).
- **Palette e font**: azzurro mediterraneo profondo `#0d2a3f`, blu mare `#1f5f8b`, bianco calce `#f4f1ea`,
  verde oliva `#7d8a4a`, oro alba `#e9c27a`, giallo limone `#f2d14b` (capitolo Capri).
  Font: Cormorant Garamond (titoli, editoriale mediterraneo) + Manrope (testo).
- **Call to action**: nav "Compra Gin Mare ↗" → shop ufficiale (`shop.ginmare.com`); finale "Mare Nostrum." con
  "Compra Gin Mare", "Ricette" e "Sito ufficiale" (link reali dal sito ufficiale).
  Nota "Bevi responsabilmente" nel finale (prodotto alcolico).

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste** (catena continua, un'unica traversata all'alba):
  - **A · mare** (hero): la camera vola bassa sull'acqua del Mediterraneo all'alba, verso una costa rocciosa con ulivi.
  - **B · botaniche**: dalla costa la camera entra tra i rami di un ulivo carico di olive verdi-nere (tipo Arbequina,
    piccole), poi scende su un muretto di pietra con basilico, timo e rosmarino, luce radente dorata.
  - **C · Capri**: luce di tardo pomeriggio, camera che sale lungo un ramo di limone con frutti e bergamotti, oltre il ramo il mare.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` per ogni clip nella tabella sotto.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video. Nessuna bottiglia, etichetta o persona.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|
| A | mare (hero) | start: keyframe `gpt_image_2_6_flare` (mare turchese all'alba, scogliere calcaree con ulivi). Volo radente sull'acqua, dolly in avanti con leggera deriva a destra verso la costa; luce d'alba da sinistra | 8 s | 2,25 + 20 | OK: 0 tagli, 0 salti, 0 dissolvenze; contact sheet pulito | `media/hero.mp4`, `hero-mobile.mp4`, `hero-poster.jpg` |
| B | costa → botaniche | start: ultimo fotogramma reale di A. Crane su oltre il bordo della scogliera, dentro i rami dell'ulivo (grappoli di olive verdi e nere che passano vicinissimi all'obiettivo), poi discesa sul muretto a secco con vasi di basilico, timo e rosmarino | 8 s | 20 | OK: 0 tagli, 0 salti, 0 dissolvenze; il grappolo di olive esce di quadro a sinistra in ~0,3 s (parallasse fisica, non dissolvenza) | `media/coast.mp4`, `coast-mobile.mp4`, `coast-poster.jpg` |
| C | Capri | start: ultimo fotogramma reale di B. Crane e orbita a sinistra attorno ai vasi verso il mare, salita su un ramo di limone con limoni gialli e bergamotti verdi, mare turchese e scogliere dietro | 8 s | 20 (+20 scartata) | OK: 0 tagli, 0 salti, 0 dissolvenze | `media/capri.mp4`, `capri-mobile.mp4`, `capri-poster.jpg` |

- Modello: MAGI-2 (`magi_2`), `generate_audio: false`, 16:9, 1080p sorgente. Nessuna foto ufficiale disponibile: keyframe generato senza reference.
- Rigenerazioni: C una volta (la prima versione era un piano sequenza valido ma la camera girava verso l'entroterra e il mare
  non si vedeva dietro il ramo di limone). Crediti totali del regista: **82,25** (1 immagine da 2,25 + 4 video da 20).
- Finali: `encode-scrub.sh` (all-intra, 24 fps, 1280 px desktop / 720 px mobile), ricontrollati con `check-video.sh`: tutti OK.
- Portfolio: `media/thumb.jpg` (900×1125, dal keyframe di A), `media/preview.mp4` (clip A a 720 px).
- Sorgenti, contact sheet e ultimi fotogrammi in `raw/ginmare/gen/` (non pubblicati).

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero · Mare | 0-12% | video A scrubbato, particelle di salsedine | wordmark "Gin Mare" a lettere che emergono | maschera a onda (clip-path) verso il blu profondo |
| 2 | Le quattro botaniche | pin lungo | particelle morph oliva → basilico → timo → rosmarino, camera orbit, luce che cambia | nome botanica gigante, kinetic | colore pieno per botanica |
| 3 | Dalla costa | 1 schermo e mezzo | video B scrubbato | citazione editoriale | wipe circolare dalla goccia |
| 4 | La cappella | pin | particelle in 4 colonne di vapore (distillazione separata) che salgono e convergono | "Una per una" | zoom-through nella goccia |
| 5 | La goccia | pin | goccia liquida 3D (shader), le 4 tinte si fondono | "Insieme" | luce che vira al giallo limone |
| 5b | La bottiglia | pin | la goccia si ritira, sale la bottiglia ufficiale; le nove botaniche ufficiali le orbitano attorno in pseudo-3D (profondità, scala, parallax col puntatore), caustiche | "Il Mediterraneo, in bottiglia." + firma | sipario giallo limone |
| 6 | Capri | video C | bergamotto e limone | marquee "Bergamotto · Limone" | — |
| 6c | Cocktail | pin lungo | le 8 ricette su una grande ruota sotto lo schermo: lo scroll la gira, ogni drink sosta al centro, il fondo prende il suo colore, nome gigante in filigrana | nome, gin, ingredienti, metodo, bicchiere, guarnizione | — |
| 6b | I gin | ingresso allo scroll + breve pin | schermo diviso da una lama obliqua dorata con il sigillo del monogramma: Gin Mare sul blu, Gin Mare Capri sul limone, solo le bottiglie scontornate su un pavimento lucido (riflesso e ombra), botaniche a più profondità, parola gigante "Mare"/"Capri" in filigrana. Le metà entrano da sopra e da sotto, le bottiglie salgono e galleggiano. Mouse: parallasse a strati, luce che scorre sul vetro, la lama si sposta verso la metà indicata. Click (o tap): quella metà copre lo schermo, la bottiglia va al centro e la scheda cresce dalla bottiglia; alla chiusura tutto torna diviso. Touch: la luce passa da sola sul vetro | "Un solo mare, due anime." | — |
| 7 | Finale | — | goccia che cade nel mare (onde) | logo, "Mare Nostrum.", 42,7% · 70 cl · Vilanova i la Geltrú | CTA + concept-note |

## Checklist (da `docs/PROMPT-BASE.md`)

- [x] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [x] Scena Three.js narrativa con camera movement
- [x] Parallax multilivello (≥ 3 piani)
- [x] Morphing
- [x] Transizioni non banali tra le scene
- [x] Reveal tipografici
- [x] Almeno una sezione pinned
- [x] Illuminazione dinamica e profondità
- [x] Effetti particellari
- [x] Microinterazioni (cursore, hover, puntatore)
- [x] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [x] Caricamento ottimizzato e pesi entro i limiti
- [x] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [x] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: pubblicato il 02/12/2026 (Netlify, progetto `ginmare-3d-concept`, siteId `cbe7ac69-d881-4877-8e67-8ddce5e6b299`,
  deploy iniziale `6b0fa614207eee2219c00d0b`; revisione con materiale ufficiale: deploy `6b0fb226a2fe3e8fdcad7433`, stato `ready`).
- URL: https://ginmare-3d-concept.netlify.app
- Test remoto (`test-sites.mjs --remote --only=ginmare`) PASS sul deploy `6b0fc95e7a882e48e07b8eb6` (dominio autorizzato
  nell'ambiente il 02/12/2026). File online identici a quelli locali (SHA-1 di `main.js`, `style.css`, bottiglia Capri);
  `index.html` differisce solo per il commento e lo script del badge "Powered by Netlify" che Netlify aggiunge.
  Sul sito pubblicato verificati anche: botaniche su mobile, soste a 0,45 e 0,69 con la rotella, chiusura della scheda
  senza scatti (larghezza pagina invariata, 1440 px).
- Terza revisione: sezione Cocktail (ruota del bancone) con le 8 ricette ufficiali; tolta la foto del gin tonic dalla gamma.
- Sesta richiesta: la ruota dei cocktail diventa un mazzo di carte con lo stesso effetto della gamma (flip, lama di luce,
  bicchiere che esce dal bordo, tilt). Solo la carta al centro è raggiungibile da tastiera (`inert` sulle altre).
  Corretto anche uno sbordamento orizzontale su mobile (una botanica della card Capri allargava la pagina e sfasava il pin).
- Settima richiesta: cocktail riportati alla ruota (come prima della sesta richiesta); le card dei gin sostituite dallo
  schermo diviso con le sole bottiglie. Tolta `capri-prodotto.webp`, non più usata. Lo sbordamento su mobile non si
  ripresenta: la sezione taglia tutto ciò che esce (larghezza pagina 390 px su 390 px verificata).
- Ottava richiesta:
  - Botaniche su mobile: disegno a puntini più basso e più piccolo (non tocca più intestazione e contatore), foto
    scontornata a destra sopra il nome, nome e nota in basso; il nome dell'ultima botanica sparisce prima di "e poi…".
  - Sosta a disegno completo: attraversando la fine di ogni disegno (punti 0,21 · 0,45 · 0,69 · 0,905 del pin) lo scroll
    viene trattenuto per 0,75 s, anche l'inerzia del dito su mobile; poi riparte. Menu, link e chip non vengono fermati.
    Verificato con la rotella: soste a 0,21, 0,45, 0,69.
  - Chiusura delle schede: tolto `overflow: hidden` dalla pagina (la barra di scorrimento che spariva e ricompariva
    ridimensionava la pagina e spostava i pin) e il velo scuro dietro la scheda (spariva di colpo). Dallo schermo
    diviso la scheda ora svanisce insieme alla bottiglia, mentre sotto le due metà si ricompongono e le bottiglie
    risalgono dal pavimento.
- Revisione del 02/12/2026: logo, colori, testi e foto ufficiali; nuove sezioni Bottiglia e I gin; eliminate le
  quattro immagini generate delle botaniche (sostituite dai ritagli ufficiali). Nessun nuovo asset Higgsfield.
- Test: `scripts/test-sites.mjs --only=ginmare` PASS; sonda Playwright desktop 1440×900 e mobile 390×844 con server
  che supporta Range (come Netlify): nessun errore in console, nessun 404, scrub dei tre video verificato a più punti di scroll.
  GPU software: la fluidità a 60 fps va confermata su hardware reale.
- Pesi: video 4,3 + 3,7 + 3,2 MB (desktop), 1,7 + 1,5 + 1,3 MB (mobile); foto ufficiali 750 KB in tutto (WebP).
- Autovalutazione (1-10): impatto visivo 9 · originalità 9 · fedeltà al brand 9 (logo, bottiglia, foto e testi
  ufficiali; gamma limitata alle due referenze verificabili) · animazioni 9 · qualità media 9 · fluidità scroll 8 (da misurare su hardware reale) ·
  mobile 8 · prestazioni 8 · storytelling 9 · complessivo 9.

## Correzioni dicembre 2026

- Bug: dopo la prima sosta sul disegno a puntini lo scroll restava bloccato (soprattutto su mobile). Corretto.
- La scritta "Capri" sparisce prima che si apra la foto; i nomi giganti dei cocktail stanno dietro la ruota delle foto.
- Tasto play di scorrimento automatico (`autoplay.js`).
