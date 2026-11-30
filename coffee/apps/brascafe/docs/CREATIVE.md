# BrasCafè — Creative brief · «FROM NATURE TO ESPRESSO»

Concept dimostrativo indipendente (Progetto 04 del Coffee Cinematic Experience Lab). Moodboard: [`moodboard.jpg`](moodboard.jpg).

## 1. L'idea in una riga
**Un documentario naturalistico che, a metà strada, cambia luce.** Per tre capitoli seguiamo il caffè come lo racconterebbe
un film sulla natura — alba, foglie, ciliegie, il seme — poi una fessura di luce chiude la foglia e si apre l'acciaio di
Via Carlo di Tocco 27. Il sito mette in scena il confine che il committente ci chiede di rispettare: **la filiera del
caffè è di tutti; la parte che BrasCafè firma comincia dal verde importato e finisce in tazzina.**

## 2. Problema e opportunità
- Il sito ufficiale è commerciale, ricco di FAQ e di dati veri (1936, 4 generazioni, 800 kg/h, 15 min, 30+ paesi,
  ISO/BRC/FDA/CCPB) ma visivamente generico: icone disegnate a mano, foto piccole, nessuna narrazione d'insieme.
- Il brief chiede di partire dalla natura, ma BrasCafè **non dichiara piantagioni proprie**: comincia dalla selezione
  del verde all'origine. Trasformiamo il vincolo in idea: un **doppio binario** visibile, con due linguaggi di maschera
  (ellisse organica = filiera generale/CGI; rettangolo fotografico = documento BrasCafè/foto ufficiale).

## 3. Pubblico e percorso commerciale
- B2C (casa): shop online ufficiale → catalogo reale con prezzi e link alle schede.
- B2B ufficio / bar-horeca: campionatura gratuita, comodato, assistenza → pagine ufficiali dedicate.
- B2B private label / rivenditori / GDO / export: formati, 4 passi, FDA → pagine ufficiali.
- Buyer, partner, giornalisti: **visita allo stabilimento su appuntamento** → contatti.
CTA primaria «Shop» sempre visibile nella barra (desktop e mobile); CTA dopo il catalogo; finale con doppia CTA forte.

## 4. Narrazione (il sentiero a sei tappe)
| Tappa (nav) | Sezione | Cosa succede | Momento cinematico |
|---|---|---|---|
| Pianta | `#pianta` | Sequenza CGI pinnata, 6 beat (alba → pianta → ciliegia → chicco → tostatura → espresso); il fotogramma finale si raccoglie in un «seme» e compare il marchio | **(a)** hero pinnata scrubbata |
| Ciliegia | `#ciliegia` | «Due sentieri, una tazzina»: 4 righe filiera generale (CGI) ↔ pratiche documentate BrasCafè (foto ufficiali + fonte), uno stelo che cresce tra le due tracce | **(b)** doppio binario a maschere organiche |
| Chicco | `#chicco` | Oltre 30 paesi (contatore), 4 aree d'origine, citazione di Alfredo Resi 1936, cronologia verificata 1936→oggi | parallax + maschera ellittica |
| Tostatura | `#tostatura` | La foglia si chiude in una fessura di luce, si apre l'acciaio (foto ufficiale); numeri meccanici, 4 fasi, certificazioni, visite | **(c)** passaggio natura → stabilimento con cambio di luce |
| Tazzina | `#tazzina` | La luce torna calda (petalo che si apre); scala Arabica→Robusta con packshot ufficiali in compositing; catalogo filtrabile (Flip) | compositing packshot + Flip |
| BrasCafè | `#brascafe` `#private-label` `#contatti` | Ufficio e bar, private label e rivenditori, finale «Non devi crederci. Vieni a vederlo.» con l'espresso che cresce da un seme | maschera che cresce |

## 5. Tono di voce
Documentario, sobrio, preciso. Frasi brevi; note botaniche in corsivo come didascalie da erbario. Il brand parla con le
sue parole quando citato tra «», altrimenti parafrasi fedele. Nessun superlativo inventato, nessun «premium/lusso».

## 6. Regole di autenticità applicate
- Etichetta fissa nell'hero: «CGI — rappresentazione della filiera del caffè · non sono piantagioni né impianti BrasCafè».
- Ogni immagine generata ha il tag «CGI · rappresentazione»; ogni foto ufficiale «Foto: brascafe.it».
- Ogni affermazione sul brand ha la fonte linkata (pagina ufficiale) e la riga in `RESEARCH.md`.
- BRC: «BRC Food, dal 2016» (pagina Certificazioni); il «grado AA» compare solo come «secondo la pagina Filiera».
- Biologico: «referenze bio certificate; non tutta la gamma è biologica» — nessun badge bio sui prodotti.

## 7. Riferimenti (ispirazione, non copia)
Documentari naturalistici (macro con luce radente d'alba), erbari botanici, tavole di tostatura industriale; nel web:
siti editoriali «scroll-film» premiati per il ritmo narrativo — nessun layout o animazione ripresi.

## 8. Loading e ingresso
**Idea.** Il sito racconta «dalla natura all'espresso»: il loading è l'inizio di quel viaggio, la pianta stessa che nasce. Sul fondo
verde notte (`--leaf-900`) un **seme** di caffè a terra mette radici, lo **stelo** si disegna verso l'alto, le **foglie opposte** si aprono a
coppie (come nella *Coffea*) e le **drupe** compaiono e maturano **dal verde all'ocra al rosso** mentre avanza il progresso reale
(font + poster della hero). Una didascalia da erbario in corsivo Fraunces cambia con l'avanzamento: *il seme → il germoglio → le foglie →
la drupa, ancora verde → la drupa matura*, con il contatore in Instrument Sans `wdth 75`. Tutta la grafica è SVG inline pilotato da `--pre` in
CSS (nessuna immagine, nessuna richiesta di rete aggiuntiva); la luce d'alba ocra dietro la pianta cresce con `--pre`.

**Uscita — famiglia «forma di seme/foglia».** La ciliegia matura cresce e si fa **seme** (profilo ellittico stretto e alto con la fessura
centrale che si disegna); a quel punto la hero, sotto, viene tagliata da un `clip-path: ellipse()` con la stessa forma e centro, e **l'apertura si allarga**
(prima in verticale, poi in orizzontale) fino a coprire tutto lo schermo, con un filo ocra sul bordo. È l'unica meccanica del loading che
tocca la hero: nessun pannello, nessun sipario. Richiama la maschera ellittica «che cresce» del sito senza ripetere il seme del finale (`inset` arrotondato).
Durata uscita ≈ 1,7 s; `pre.reveal()` a 0,66 s (l'ingresso parte mentre l'apertura sta crescendo).

**Ingresso nella hero** (≈ 2,4 s, parte da `onReveal`):
- la scena si assesta: il fotogramma arretra da scala 1,12 a 1 (camera che si ritira);
- il titolo «Dalla natura all'espresso» **cresce lettera per lettera** dalla linea di base, come germogli (scaleY + yPercent + lieve rotazione, stagger 34 ms);
- il kicker «BrasCafè · Napoli · dal 1936» si scrive con un'apertura a clip; le **note botaniche** («Coffea arabica», «Coffea canephora · Robusta», le stesse del sito) si annotano con una linea di richiamo che si traccia e il testo che appare;
- **la barra a tappe si disegna**: il filo del sentiero si traccia da sinistra, le sei tappe sbocciano una dopo l'altra (su mobile: chip di tappa e azioni entrano dall'alto).
Gli stati iniziali sono impostati con GSAP (solo senza `prefers-reduced-motion` e senza `#ancora`): senza JavaScript la hero è leggibile subito.

**Tempi.** `min` 1500 ms; con rete veloce `done` a ≈ 3,6–3,9 s. Con `prefers-reduced-motion` o deep link: solo dissolvenza (0,4 / 0,2 s), nessuna trasformazione.

**Perché è di BrasCafè.** Palette (verde notte, salvia, ocra, ciliegia dal logo), Fraunces SOFT + corsivo botanico, il movimento «organico, lento-medio» del design system
(`sine.inOut`, `power2/3`), la forma-foglia e la maschera ellittica del sito; ciò che compare (pianta, drupa, Coffea) è la filiera generale dei beat, non una dichiarazione di piantagioni proprie.
Il «dal 1936» è un dato verificato (RESEARCH.md). Vincolo di prestazioni: si animano solo `transform`, `opacity` e `clip-path` (più proprietà di sola pittura come `stroke-dashoffset` e il colore).
