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
- **Informazioni verificate** (fonti stampa e comunicati, il sito ufficiale non è raggiungibile dalla sessione):
  - 29ª edizione, 7–9 novembre 2026, Mostra d'Oltremare, Padiglioni 1-2-3-3B; organizza Funtastic
  - 160 aziende, 500 marchi, oltre 40.000 presenze (bilancio di fine fiera)
  - 30ª edizione annunciata per il 6–8 novembre 2027
  - sponsor 2026: **SumUp** (Gold), **Flama Beauty Tek** (Silver)
  - espositori 2026 citati: Q Italy (Pad. 1, stand 117), Italwax (Pad. 1, stand 174), Selenia Italia,
    Jonathan Divisione Estetica (Bioline Jatò, Lunya di Panestetic, Antherbis), Denise Academy (Làmiè), Sauna Italia
  - aree: cosmetica e profumeria, manicure e pedicure, istituti di estetica, parrucchieri e barber
- **Loghi**: non scaricati (aestetica.it bloccato dal proxy, Wikimedia in rate limit). I nomi sono composti in tipografia;
  per i loghi aggiungere `logo: 'media/loghi/<file>.svg'` alle voci di `data.js`.

### Fonti

- [Pupia.tv – Aestetica 2026, edizione record](https://pupia.tv/2026/11/aree/home/napoli-aestetica-2026-edizione-record-con-oltre-40mila-presenze-alla-mostra-doltremare/659931)
- [NapoliNews24 – 40mila presenze, 150 aziende e 500 marchi](https://www.napolinews24.net/49061-aestetica-40mila-presenze-150-aziende-e-500-marchi-per-la-29a-edizione-record-marzoli-prepariamo-il-trentennale-con-un-profilo-sempre-piu-internazionale-e-la-partecipazione-a-cosmoprof.htm)
- [Il Denaro – 29ª edizione](https://www.ildenaro.it/aestetica-napoli-capitale-del-beauty-attesi-45-mila-visitatori-alla-mostra-per-la-29a-edizione/)
- [Mostra d'Oltremare – Aestetica 2026](https://mostradoltremare.it/event/aestetica-2026-29-edizione-2/)
- [Q Italy ad Aestetica 2026](https://blog.q-italy.it/q-italy-ad-aestetica-2026-appuntamento-a-napoli-dal-7-al-9-novembre/)
- [Italwax @ Aestetica Napoli 2026](https://www.italwaxitalia.it/italwax-aestetica-napoli-2026/)
- [Selenia Italia ad Aestetica Napoli 2026](https://www.seleniaitalia.it/selenia-italia-ad-aestetica-napoli-2026/)
- [Sauna Italia – Aestetica Napoli 2026](https://www.saunaitalia.com/aestetica-napoli-2026/)
- [Cosmoprof – Aestetica Beauty & Wellness Exhibition](https://www.cosmoprof.com/en/corporate/cosmoprof-network/eventi-digital/aestetica-beauty-wellness-exhibition/)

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
| Espositori 2026 | 011 horizontal_scroll + 038 indicatore | indicatore in `scaleX`, non `width` |
| Chiusura | 013 infinite_marquee | marchi a tutta larghezza dietro la CTA |

Tutti gli effetti funzionano col touch. Con `prefers-reduced-motion` la pagina è statica e completa.

## Come aggiornare i dati

Tutto sta in `data.js`: espositori (nome, stand, nota), marchi del muro, sponsor, aree. Per i loghi aggiungere
`logo: 'media/loghi/<file>.svg'` (senza logo il nome è composto in tipografia).

## Stato e note

- Stato: pubblicata su Netlify (`aestetica-gsap-concept`), `lab: false` in `sites.json` (fuori dal portfolio).
- URL: https://aestetica-gsap-concept.netlify.app
- Verifiche: `scripts/test-sites.mjs --only=aestetica` PASS; screenshot desktop 1440×900 e mobile 390×844 controllati.
