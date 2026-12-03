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

## Dati del progetto

- **Brand**: Aestetica
- **Settore** (`sector` in `sites.json`): `events` (fiera di settore: bellezza e benessere)
- **Sito ufficiale**: https://www.aestetica.it/ (non raggiungibile da questa sessione: il proxy di rete lo blocca)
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
- **Palette e font**: inchiostro `#15110f`, avorio `#f3ede6`, carta `#fbf8f4`, azzurro del marchio `#1689c9`
  (`#116f9f` per il testo su chiaro). Instrument Serif (titoli) + Manrope (testo).
- **Call to action**: "Esponi" nel menu e "Diventa espositore" in chiusura (pagina ufficiale).

## Effetti GSAP (da `docs/gsap`)

| Sezione | Effetto | Note |
|---|---|---|
| Hero, muro dei loghi | 024 opposing_marquee | righe alternate in direzioni opposte; la velocità dello scroll accelera i marquee |
| Hero, logo | reveal a maschera (`clip-path`) | il logo ufficiale si apre da sinistra |
| Manifesto | 006 paragraph_highlight | parole che si accendono nella sezione pinnata |
| Sponsor | 043 fan_card_scroll | card a ventaglio all'ingresso (su mobile solo rotazione e salita) |
| Padiglioni 1-2-3 | 011 horizontal_scroll + 038 indicatore | indicatore in `scaleX`, non `width` |
| Chiusura | 013 infinite_marquee | marchi a tutta larghezza dietro la CTA |

Tutti gli effetti funzionano col touch. Con `prefers-reduced-motion` la pagina è statica e completa.

## Stato e note

- Stato: pubblicata su Netlify (`aestetica-gsap-concept`), `lab: false` in `sites.json` (fuori dal portfolio).
- URL: https://aestetica-gsap-concept.netlify.app
- Verifiche: `scripts/test-sites.mjs --only=aestetica` PASS; screenshot desktop 1440×900 e mobile 390×844 controllati.
