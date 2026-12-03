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
- **Palette e font** (richiesta del committente: bianco e nero con l'azzurro Aestetica): nero `#0b0b0c`, bianco `#ffffff`, grigio chiaro `#f1f1f1` per le superfici, azzurro del marchio `#1689c9`
  (`#116f9f` per il testo su chiaro e per la fascia ticket). Inter Tight per tutto (titoli 500 con tracking stretto).
- **Pagine**: `index.html` (homepage) ed `espositore.html?e=<slug>` (scheda del singolo espositore, lo slug è quello di aestetica.it).
- **Call to action**: "Esponi" nel menu e "Diventa espositore" in chiusura (pagina ufficiale).

## Effetti GSAP (da `docs/gsap`)

| Sezione | Effetto | Note |
|---|---|---|
| Hero, muro dei loghi | 024 opposing_marquee | righe alternate in direzioni opposte; la velocità dello scroll accelera i marquee |
| Hero, logo | reveal a maschera (`clip-path`) | il logo ufficiale si apre da sinistra |
| Manifesto | 006 paragraph_highlight | parole che si accendono nella sezione pinnata |
| Padiglioni 1-2-3 | 011 horizontal_scroll + 038 indicatore | indicatore in `scaleX`, non `width` |
| Chi siamo | reveal a tendina + parallasse | foto ufficiali |
| Eventi | 041 letter_hover_stagger | su touch le lettere girano all'ingresso in pagina |
| Servizi | 037 card_deck_reveal | le carte escono dal mazzo con lo scroll |
| Sponsor e partner | 007 rotating_circle + 040 dual_rotating_circles | orbita ellittica pinnata: anello interno sponsor, esterno partner; il nome del logo in primo piano compare al centro |
| Milano | 044 spotlight_reveal | la foto si apre a cerchio |
| Ticket | 010 horizontal_text_scroll | fascia di testo guidata dallo scroll |
| Apertura scheda | transizione su misura (`transizione.js`) | tende azzurra e nera dal riquadro cliccato, il logo vola al centro su una card e si posa sul logo della scheda (FLIP tra le due pagine via sessionStorage) |
| Ritorno alla homepage | transizione su misura (`transizione.js`) | dai link a `index.html` della scheda: tende che scendono dall'alto, la card del logo va al centro; in homepage la pagina si porta sull'azienda nel catalogo, la card si posa sul suo logo e la riga si illumina d'azzurro |
| Pagina espositore | card 3D che segue il mouse, 006 sulla storia, 037 sui marchi, 013 sugli altri espositori del padiglione | |
| Chiusura | 013 infinite_marquee | marchi a tutta larghezza dietro la CTA |

Tutti gli effetti funzionano col touch. Con `prefers-reduced-motion` la pagina è statica e completa.

## Stato e note

- Stato: pubblicata su Netlify (`aestetica-gsap-concept`), `lab: false` in `sites.json` (fuori dal portfolio).
- URL: https://aestetica-gsap-concept.netlify.app
- Verifiche: `scripts/test-sites.mjs --only=aestetica` PASS; screenshot desktop 1440×900 e mobile 390×844 controllati.
