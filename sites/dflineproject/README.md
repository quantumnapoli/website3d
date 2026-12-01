# D.F. LineProject — La Linea

> Valgono sempre anche `docs/PROMPT-BASE.md` (livello di qualità) e `docs/BRIEF.md` (regole operative).

## Prompt del progetto

> https://www.dflineproject.it/
>
> fallo come dio comanda!

## Dati del progetto

- **Brand**: D.F. LineProject (scritto anche "D.F.Lineproject" sul sito)
- **Settore** (`sector` in `sites.json`): `automotive`
- **Sito ufficiale**: https://www.dflineproject.it/
- **Pubblico / obiettivo**: appassionati di auto e moto che vogliono un veicolo unico. Obiettivo: far percepire il
  livello artigianale (scarichi su misura in inox saldati TIG, wrap 3M, grafiche fatte a mano) e portare al contatto WhatsApp.
- **Materiali**: audit e pagine in `raw/dflineproject/` (non pubblicato), foto ufficiali in `raw/dflineproject/ref/`,
  ottimizzate in `sites/dflineproject/media/official/`, logo in `sites/dflineproject/media/brand/`.
- **Informazioni verificate** (dal sito ufficiale, 01/12/2026):
  - Payoff: "Motorbike and car design". Rami: "D.F.Line Rent — Noleggia il tuo sogno", "D.F. Line Art — La tua passione diventa arte".
  - Filosofia (testo integrale nella home, sezione "LA NOSTRA FILOSOFIA"): personalizzazione estetica auto e moto
    "ad un livello mai visto prima"; formazione: corso Wrap ufficiale 3M, patentino da saldatore TIG, diploma
    Meccatronica, Laurea in economia/marketing; "la perfezione non esiste ma noi non smettiamo mai di alzare il livello".
  - Servizi auto: Modifiche Scarichi (downpipe su misura diretti, 100 o 200 celle; acciaio inox di prima scelta saldato
    da saldatori TIG certificati; mappatura dedicata), Progettazione Aspirazione, Assetto / Cerchi / Distanziali,
    Luci Ambiente (cruscotto, pannelli, cielo stellato), Wrap / PPF (installatori certificati 3M), Grafica,
    Vetri Oscurati (installatori ufficiali 3M), Possibilità Finanziamento, Manutenzione ordinaria.
  - Servizi moto: Modifica Scarichi (decat diretto, decat con chiocciola D.F.Lineproject o decat con valvola; inox saldato TIG),
    Porta Targa (Plasma CNC, verniciatura a polvere, acciaio inox), Personalizzazione Selle (pelle, alcantara, effetto carbonio),
    Grafica, Wrap / PPF, Finanziamento, Manutenzione ordinaria, selezione scarichi usati.
  - Finanziamento: in sede con Compass, da 1 a 12 mensilità, senza interessi, senza busta paga.
  - Rent: CLIO 2025 Diesel, ABARTH 595 black, altri "Presto disponibile".
  - Art: Turbo lampade, Orologio piccolo, Quadretti frase motivazionale, Estintore per auto (prezzi non riportati nel concept).
  - Recensioni pubblicate sul sito (citate testuali, con il nome come appare).
  - Sede: Via Amerigo Vespucci N 144, 84098 Pontecagnano Faiano SA. Tel. +39 339 345 4777. Email daviderfortunato@hotmail.com.
  - Orari: Lun–Ven 09.00–13.00 / 14.00–18.00, Sab 09.00–13.00.
  - Social: instagram.com/d.f.lineproject, tiktok.com/@d.f.lineproject, facebook (DF line projects).
  - WhatsApp "Richiedi Info / Prenota": api.whatsapp.com/send?phone=… (numero del sito).

## Concept

- **Idea portante**: **La Linea.** Il nome del brand diventa la regia: tutto nasce da una linea d'acciaio inox che
  la torcia TIG salda, piega e colora di calore, finché diventa lo scarico che dà carattere a un'auto o a una moto.
  Lo scroll segue quella linea dal banco di lavoro fino alla strada.
- **Prodotto eroe**: lo scarico su misura in inox saldato TIG (con la "chiocciola" D.F.Lineproject).
- **Processo raccontato dallo scroll**: tubo grezzo → saldatura TIG (scintille) → piega e "chiocciola" → colori di
  ricottura dell'inox (paglia, bronzo, viola, blu) → montato sul veicolo → la personalizzazione completa (wrap, grafica, luci).
- **Particelle**: scintille TIG (arancio/bianco) che diventano polvere luminosa blu del laboratorio.
- **Morphing**: la linea 3D (TubeGeometry procedurale) passa da tubo dritto → downpipe piegato → chiocciola a spirale,
  interpolando i punti della curva; il materiale passa dall'inox lucido ai colori di ricottura.
- **Palette e font**: navy del brand `#101c64`, notte `#00003d` / `#000026`, bianco, acciaio `#c9ced8`; accento "arco TIG"
  `#7fb2ff` e calore `#ff8a3d` solo per luce e particelle. Font del sito ufficiale: **Barlow** (titoli, 600/700, qui anche
  Barlow Condensed) e **Ubuntu** (testo), entrambi Google Fonts.
- **Call to action**: sì. Primaria "Richiedi info" → WhatsApp ufficiale (nav, a metà pagina dopo i servizi, finale).
  Secondarie: chiama, Instagram, sito ufficiale. Nessun form.

## Video

- **Generatore**: Higgsfield, modello **MAGI-2** (`magi_2`).
- **Scene video previste** (un unico laboratorio buio, luce navy + arco TIG; le clip formano una catena continua):
  1. `hero` — macro su un tubo di scarico in inox sul banco: l'arco TIG si accende, scintille, il cordone di saldatura
     brilla e i colori di ricottura compaiono; la camera scorre lentamente lungo il tubo (dolly laterale).
  2. `auto` — dall'ultimo fotogramma della clip 1 la camera si allarga e attraversa il laboratorio fino al posteriore di
     una berlina sportiva scura (senza loghi), scendendo sui terminali di scarico in inox.
  3. `moto` — dall'ultimo fotogramma della clip 2 la camera prosegue fino a una naked sportiva scura con scarico
     artigianale, orbitando lentamente verso il terminale.
- **Piano sequenza**: ogni clip è un'unica ripresa continua, niente tagli né dissolvenze; le clip si concatenano.
- **Generati da**: subagente `regista-video`; esito di `scripts/check-video.sh` per ogni clip nella tabella sotto.
- **Nessun testo nei frame**: il testo sta in HTML sopra il video.

| clip | scena | prompt (sintesi) | durata | crediti | check-video | file |
|---|---|---|---|---|---|---|

- **Verifica desktop e mobile**: fluidità dello scroll su entrambi.

## Storyboard

| # | Scena | Scroll | 3D / video | Tipografia | Transizione |
|---|---|---|---|---|---|
| 1 | Hero "Motorbike and car design" | pin 200% | video `hero` in scrub + scintille 3D | logo + titolo a maschera | il video si stringe in una linea orizzontale |
| 2 | La Linea (manifesto) | pin 400% | tubo 3D che si disegna, poi si piega, poi chiocciola (morph), colori di ricottura | frasi della filosofia parola per parola | la linea attraversa lo schermo e apre la sezione successiva |
| 3 | Formazione | scroll | 4 "attestati" con parallax a 3 piani | numeri e titoli kinetic | wipe navy |
| 4 | Auto | pin + scroll | video `auto` in scrub, servizi auto con foto ufficiali | lista servizi con reveal | clip-path che si apre dal centro |
| 5 | Moto | pin + scroll | video `moto` in scrub, servizi moto | idem | clip-path diagonale |
| 6 | CTA a metà | — | — | "Richiedi info" magnetico | — |
| 7 | Rent / Art / Finanziamento | scroll orizzontale pinnato | foto ufficiali | marquee | — |
| 8 | Recensioni | marquee | — | citazioni testuali | — |
| 9 | Finale | — | la linea 3D torna dritta e luminosa | indirizzo, orari, CTA | — |

## Checklist (da `docs/PROMPT-BASE.md`)

- [ ] Video di background fotorealistico, scroll-driven (MAGI-2, piano sequenza, nessun testo nei frame)
- [ ] Scena Three.js narrativa con camera movement
- [ ] Parallax multilivello (≥ 3 piani)
- [ ] Morphing
- [ ] Transizioni non banali tra le scene
- [ ] Reveal tipografici
- [ ] Almeno una sezione pinned
- [ ] Illuminazione dinamica e profondità
- [ ] Effetti particellari
- [ ] Microinterazioni (cursore, hover, puntatore)
- [ ] 60 FPS desktop, fluidità dello scroll su mobile verificata, fallback senza WebGL
- [ ] Caricamento ottimizzato e pesi entro i limiti
- [ ] Zero errori in console e zero 404 (`scripts/test-sites.mjs`)
- [ ] Screenshot desktop e mobile controllati (`scripts/shots.mjs`)

## Stato e note

- Stato: in sviluppo
- URL:
- Autovalutazione:
