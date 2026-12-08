# Aestetica — Il muro degli espositori

## Prompt del progetto

> Aestetica.it
>
> Dobbiamo
> Rifare questa in chiave moderna, considera che la
> Home
> Deve essere semolice ma
> Dimoatto, nessum 3d ne video, solo
> Gsap, valore alle
> Azemde espsitrici e agli sponsor sullo
> Sfomdo, in docs/gsap ce la lista, fammi una homepage di esempio

Richieste successive:

> aggiungi altre cose e poi crea una pagina espositore singolo, dove la apri, la copi dal sito originale,
>
> gli sponsor li puoi mettere con essetto gsap figo (ellisse o altro)  riempi con altre cose che stanno in homepage del sito attuale

> cambia il font con Inter-TIght

> passa a bianco e nero con l'azzurro Aestetica

> la transizione per aprire una scheda deve essere fighissima

> fai anche la transizione per tornare alla homepage

> Allora, fai una grande modifica: tutte le transizioni devono essere migliorate. Nella lista di tutti i brand devi copiarli, devi mettere solo 1, per non far vedere che già l'abbiamo fatto. Quindi tieni questa repo da qualche parte. Fai tutti nello stesso modo: devi migliorare drasticamente l'animazione tra quando clicchi e quando si apre l'espositore, così non va bene a scatti, fa schifo. Crea un'animazione molto più bella anche quando si apre la pagina. Dai più informazioni possibili. Inoltre, devi migliorare proprio la Hero. La Hero poi è molto piatta, quindi dai un po' di colore: devi fare una palette colore magari con il viola che spacca.

> Allora, sì, molto meglio, ma praticamente mi devi mettere un loading all'inizio. Deve spaccare, riapri il sito in due e il logo si deve formare: fai un'animazione su questa roba qui. Dopodiché miglioriamo ulteriormente l'estetica e poi dobbiamo sfoltirlo. Come ti dicevo, ci deve essere un'unica azienda che si apre sempre, devono essere tutte finte, perché altrimenti non si capisce. Non mi piace l'area padiglione per padiglione Mi invento qualcos'altro, così non fa un po' cagare.

> No, vabbè, continua. Fai tutte le modifiche che bisogna fare. Questa homepage va bene, però non fa la differenza: mi servono FTG, ISAP, transazioni, qualcosa di figo, ma che va bene per una piattaforma del beauty.

> migliora anche la scheda espositore con altri effetti
> Ma non è svoltato, diciamo, in homepage. Sembra sempre uguale, quindi non saprei.

## Dati del progetto

- **Brand**: Aestetica
- **Settore** (`sector` in `sites.json`): `events` (fiera di settore: bellezza e benessere)
- **Sito ufficiale**: https://www.aestetica.it/
- **Pubblico / obiettivo**: aziende che espongono o sponsorizzano, professionisti del settore, visitatori
- **Materiali forniti**: nessuno
- **Informazioni verificate**: dal sito ufficiale aestetica.it (sbloccato nella rete dell'ambiente) e dalla stampa.
  - **Catalogo espositori 2026**: 144 aziende con padiglione e stand, dall'API WordPress del sito
    (`/wp-json/wp/v2/listings?anno=31418`) e dalle schede `aestetica.it/attivita/<slug>/`
  - **Loghi espositori**: dalle schede ufficiali, ripuliti (sfondo bianco rimosso, ritaglio, WebP 360×180) in `media/espositori/`
  - **Sponsor 2026**: SumUp (Gold), Flama Beauty Tek (Silver). **Partner tecnici**: Brand Salad Studio, TicketOne,
    Radio Marte, NapoliToday, Exelius Company, Mabella. **In collaborazione con**: MAECI, ITA – Italian Trade Agency, Opportunitaly
  - **Logo Aestetica** 29ª edizione e favicon dal sito ufficiale (`media/brand/`)
  - **Dal 2027** BolognaFiere Cosmoprof acquisisce la maggioranza della società organizzatrice (testo della homepage ufficiale)
  - 29ª edizione 7–9 novembre 2026: 160 aziende, 500 marchi, oltre 40.000 presenze (stampa); 30ª edizione 6–8 novembre 2027
  - "Prima fiera di settore del Centro-Sud Italia, seconda su scala nazionale" (sezione Chi siamo del sito ufficiale)
  - **Schede espositore** (`dettagli.js`): storia, marchi con logo (`media/marchi/`, 305 immagini), telefono, sito,
    edizioni a cui hanno partecipato, città e indirizzo, copiati dalle schede ufficiali
  - **Dalla homepage ufficiale**: Chi siamo (valori, Masterclass/B2B/Community), eventi, servizi, ticket e coupon,
    Milano Beauty Matching (Gold sponsor Cofidis; partner Casartigiani, Lotus, Milano Beauty Week, MilanoToday,
    Olfactory Industry), foto della fiera (`media/foto/`), link del footer e social
- **Aggiornare i dati**: `data.js` è generato dal catalogo; per il 2027 basta rifare l'estrazione con il nuovo anno.

### Fonti

- [aestetica.it](https://aestetica.it/) · [Catalogo espositori 2026](https://aestetica.it/catalogo-espositori-2026/)
- [Pupia.tv – Aestetica 2026, edizione record](https://pupia.tv/2026/11/aree/home/napoli-aestetica-2026-edizione-record-con-oltre-40mila-presenze-alla-mostra-doltremare/659931)
- [Mostra d'Oltremare – Aestetica 2026](https://mostradoltremare.it/event/aestetica-2026-29-edizione-2/)

## Concept

- **Idea portante**: chi espone è lo sfondo della fiera. Il logo ufficiale di Aestetica sta davanti a un muro dei loghi
  degli espositori 2026 in movimento continuo; poi i padiglioni, il catalogo completo ricercabile, sponsor e partner.
- **Deroghe a PROMPT-BASE** (richieste dal committente): niente 3D, niente video, niente WebGL. Solo GSAP + ScrollTrigger + Lenis.
  Il `body` dichiara `data-no-webgl`.
- **Palette e font** (ultima richiesta: viola che spacca): nero violaceo `#0c0618`, bianco, lilla `#f3effc` per le superfici, viola elettrico `#7b2ff7`,
  `#a855f7`, magenta `#d946ef`; l'azzurro Aestetica `#2ea8ff` resta come controcolore nei gradienti. Testo su chiaro `#6226d9` (contrasto AA). Inter Tight per tutto.
- **Hero, "il logo è una finestra"**: il viola copre lo schermo e il logo ufficiale è ritagliato nel viola (maschera CSS):
  dentro le lettere si vedono le foto della fiera in Ken Burns. Scorrendo (sezione pinnata) si entra nel logo: lo zoom punta
  a una lettera finché le foto riempiono lo schermo, poi passano "Nails.", "Make-up.", "Hair." lettera per lettera mentre le
  foto cambiano. Il muro dei loghi è stato tolto dall'hero.
- **Pagine**: solo `index.html`. La scheda dell'espositore è un livello a schermo intero sopra la homepage (`scheda.js`, nessun cambio pagina):
  `index.html?e=<slug>` (slug di aestetica.it) si apre direttamente e il tasto indietro del browser la chiude. `espositore.html` è un semplice reindirizzamento.
- **Una sola scheda, sempre quella**: qualunque azienda si clicchi (nuvola o catalogo) si apre la scheda completa di **Lakshmi**
  (`dettagli.js`); le altre sono segnaposto. Durante il volo il logo cliccato sfuma in quello di Lakshmi.
  La versione con tutte le 144 schede è archiviata in `archive/aestetica-schede-complete/` (README con le istruzioni per ripristinarla).
- **Loading** (`loader.js`): il logo ufficiale tagliato in strisce si forma dal centro, un riflesso lo attraversa mentre il contatore arriva a 100
  (aspetta anche il caricamento vero, al massimo 6 s), poi una linea di luce taglia lo schermo e le due metà si aprono sul sito: l'hero entra in quel momento.
  Niente loading con `?e=<slug>` o con `prefers-reduced-motion`.
- **Sfoltita**: tolte la sezione padiglione per padiglione (sostituita dalla nuvola di marchi), Milano Beauty Matching e il capitolo Cosmoprof.
- **Call to action**: "Esponi" nel menu e "Diventa espositore" in chiusura (pagina ufficiale).

## Effetti GSAP (da `docs/gsap`)

| Sezione | Effetto | Note |
|---|---|---|
| Hero | logo come finestra + zoom nella lettera | maschera CSS (`mask-composite`) sul livello viola, `scale` fino a 48× (70× su mobile) con `transform-origin` calcolato sul pixel pieno del logo più vicino al centro; foto in Ken Burns; parole Nails/Make-up/Hair dal fuori fuoco |
| Manifesto | 006 paragraph_highlight | parole che si accendono nella sezione pinnata |
| Loading | logo a strisce + apertura in due | strisce in `transform`, riflesso con una variabile CSS, metà ritagliate con `clip-path` che si separano |
| Espositori | nuvola di marchi | 32 loghi (20 su mobile) sparsi in profondità che con lo scroll, nella sezione pinnata, si compongono in griglia |
| Chi siamo | reveal a tendina + parallasse | foto ufficiali |
| Eventi | 041 letter_hover_stagger | su touch le lettere girano all'ingresso in pagina |
| Servizi | 037 card_deck_reveal | le carte escono dal mazzo con lo scroll |
| Sponsor e partner | 007 rotating_circle + 040 dual_rotating_circles | orbita ellittica pinnata: anello interno sponsor, esterno partner; il nome del logo in primo piano compare al centro |
| Ticket | 010 horizontal_text_scroll | fascia di testo guidata dallo scroll |
| Hero | glow, anelli, riflesso del logo, parallasse | tutto in `transform`/`opacity`; ingresso a timeline (chip, logo a maschera, tagline a parole, CTA, contatori) |
| Apertura scheda | FLIP + cerchio viola (`scheda.js`) | il logo vola dalla tessera alla scheda con scala uniforme, ritaglio (`clip-path`) e arco; un cerchio viola esce dal punto del click (scala); nessuna animazione di left/top/width/height |
| Ritorno alla homepage | stesso percorso inverso | il cerchio si richiude nella tessera, il logo torna al suo posto e la homepage non si muove; se la tessera non è più in vista atterra sulla riga del catalogo, che si illumina |
| Scheda: contenuto | 024 lettere del nome, 006 storia, 037 marchi, 013 marquee del padiglione | righello degli stand, edizioni 2021-2026, contatti, vCard, condividi, condividi e salva contatto |
| Cursore | su misura (`fx.js`) | punto + anello viola; sui loghi diventa "Apri", sui link esterni "Vai ↗"; solo con mouse |
| Transizioni tra sezioni | clip-path in scrub (`fx.js`) | nuvola, eventi, sponsor, ticket e chiusura entrano come card arrotondate che si allargano a tutto schermo |
| Hero e chiusura | brillantini + badge circolare (032) | stelline che si accendono; il badge "Napoli · Mostra d'Oltremare" gira più veloce con lo scroll e porta al ticket |
| Numeri | nastro di seta | due tracciati SVG disegnati dallo scroll (`stroke-dashoffset`) |
| Servizi | 039 3d_card_mouse_follow + riflesso | su touch il riflesso passa all'ingresso |
| Eventi | fascia viola al passaggio | si aggiunge alle lettere che girano (041) |
| Titoli | parole che salgono dal fuori fuoco | `blur` solo durante l'ingresso |
| Chiusura | 013 infinite_marquee | marchi a tutta larghezza dietro la CTA |
| Scheda: card del logo | 039 3d_card_mouse_follow + riflesso | inclinazione 3D col mouse; su touch fluttua e il riflesso passa da solo |
| Scheda: hero | anelli che si espandono + brillantini | nome che entra dal fuori fuoco con rotazione |
| Scheda: barra | anello di lettura | percentuale della scheda letta (`stroke-dashoffset`); la X ruota al passaggio |
| Scheda: dati e sezioni | contatori, sezioni a card (`clip-path` in scrub), linea sotto i titoli | padiglione e stand contano fino al valore; il pin dello stand pulsa |
| Scheda: marchi, CTA, fascia | tilt delle carte, CTA magnetiche (solo mouse), fascia loghi inclinata dalla velocità dello scroll | |

Tutti gli effetti funzionano col touch. Con `prefers-reduced-motion` la pagina è statica e completa.

## Stato e note

- Stato: pubblicata su Netlify (`aestetica-gsap-concept`), `lab: false` in `sites.json` (fuori dal portfolio).
- URL: https://aestetica-gsap-concept.netlify.app
- Verifiche: `scripts/test-sites.mjs --only=aestetica` PASS; screenshot desktop 1440×900 e mobile 390×844 controllati.
