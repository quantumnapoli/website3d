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
- **Informazioni verificate** (fonti stampa, non il sito ufficiale):
  - fiera della bellezza e del benessere alla **Mostra d'Oltremare di Napoli**; settori: estetica, make-up, capelli, unghie, benessere
  - edizione 2024 (27ª, 9–11 novembre): **500 brand espositori**, **40.000 visitatori attesi**, **4 padiglioni**
    ([Road TV Italia](https://roadtvitalia.it/napoli-torna-aestetica-tra-le-novita-anche-lintelligenza-artificiale))
  - edizione 2026 elencata alla Mostra d'Oltremare ([expomap](https://expomap.ru/en/expo/aestetica/)), date non trovate
- **Segnaposto da sostituire** (in `data.js`): tutti i nomi di espositori e sponsor, i livelli sponsor (Main, Gold, Silver),
  stand e padiglioni per settore, le date 2026, il link della CTA.

## Concept

- **Idea portante**: chi espone è lo sfondo della fiera. Il nome Aestetica sta davanti a un muro di marchi espositori in
  movimento continuo: la fiera esiste perché ci sono loro. Poi gli sponsor hanno una sezione propria, gli espositori
  due (per padiglione e in elenco completo).
- **Deroghe a PROMPT-BASE** (richieste dal committente): niente 3D, niente video, niente WebGL. Solo GSAP + ScrollTrigger + Lenis.
  Il `body` dichiara `data-no-webgl`.
- **Palette e font**: inchiostro `#1b1512`, avorio `#f3ede6`, carta `#fbf8f4`, accento ciliegia scuro `#9c3f4f`.
  Instrument Serif (titoli, wordmark) + Manrope (testo).
- **Call to action**: sì, "Esponi" nel menu e "Richiedi informazioni" in chiusura (link al sito ufficiale, da sostituire con la pagina contatti).

## Effetti GSAP (da `docs/gsap`)

| Sezione | Effetto | Note |
|---|---|---|
| Hero, muro espositori | 024 opposing_marquee | righe alternate in direzioni opposte; la velocità dello scroll accelera i marquee |
| Hero, nome | 046 letter_shuffle_reveal | lettere in ordine casuale, al caricamento invece che allo scroll |
| Manifesto | 006 paragraph_highlight | parole che si accendono nella sezione pinnata |
| Sponsor | 043 fan_card_scroll | card a ventaglio all'ingresso (su mobile solo rotazione e salita) |
| Espositori per settore | 011 horizontal_scroll + 038 indicatore | indicatore in `scaleX`, non `width` |
| Chiusura | 013 infinite_marquee | marchi a tutta larghezza dietro la CTA |

Tutti gli effetti funzionano col touch. Con `prefers-reduced-motion` la pagina è statica e completa.

## Come inserire i dati reali

In `data.js`: sostituire i nomi; per usare i loghi aggiungere `logo: 'media/loghi/<file>.svg'` a ogni voce
(senza logo viene mostrato un wordmark tipografico). Settori e padiglioni si cambiano nello stesso file.

## Stato e note

- Stato: pubblicata su Netlify (`aestetica-gsap-concept`), `lab: false` in `sites.json` (fuori dal portfolio).
- URL: https://aestetica-gsap-concept.netlify.app
- Verifiche: `scripts/test-sites.mjs --only=aestetica` PASS; screenshot desktop 1440×900 e mobile 390×844 controllati.
