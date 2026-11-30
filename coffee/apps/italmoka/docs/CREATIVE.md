# Italmoka — Creative brief · BORN FROM FIRE

## Idea
Il fuoco è il protagonista e la luce è l'unico narratore. Il visitatore entra nel buio assoluto: una scintilla, poi le braci,
poi la legna, poi il chicco che cambia colore. Ogni contenuto **esiste solo quando la luce lo raggiunge**: il sito è una
stanza buia di una torrefazione a legna, e lo scroll è il respiro del fuoco.

A differenza di un generico "coffee site", qui la tesi è un fatto verificato: Italmoka tosta a legna (titolo della homepage
ufficiale; post del 17/07/2024 che elenca i legni). Il concept non inventa: amplifica.

## Pubblico e obiettivo commerciale
- **B2B**: bar, ristoranti, alberghi napoletani e non → miscele bar in grani 1/3 kg, miscele personalizzate (condizione:
  consumo minimo garantito). CTA: telefono, email, pagine ufficiali.
- **B2C**: chi usa moka e macchine a cialde → macinato 250 g, cialde ~7 g.
- Obiettivo del concept: dimostrare al brand un redesign che trasformi la "tostatura a legna" in esperienza memorabile.

## Tono
Lento, caldo, rituale. Frasi brevi in didone, come titoli di un film industriale. Nessun superlativo inventato.

## Momenti cinematici (≥ 3)
1. **La scintilla** — hero pinnata (≈430% di scroll desktop, 330% mobile): sequenza CGI di 14,8 s, 6 beat del committente,
   didascalie romane I–VI, bagliore che cresce, dissolvenza attraverso il nero verso il capitolo successivo.
2. **La torcia** — capitolo «La legna» pinnato: una maschera radiale (overlay trasformato, solo `transform`) segue il
   puntatore su desktop e lo scroll su mobile e rivela la catasta; i cinque legni del post ufficiale si "accendono" uno alla volta.
3. **Dal verde al bruno** — capitolo pinnato: una fila di chicchi scorre orizzontalmente con lo scroll mentre l'ambiente
   cambia colore dal verde crudo al bruno scuro e le fasi si illuminano; sfocia nel catalogo.
4. **Nato dal fuoco** — finale sticky: la tazzina emerge con un'iride di luce, braci su canvas, titolo che sale riga per riga, CTA.
Più: miccia luminosa che brucia lungo la timeline delle tre generazioni; titoli che emergono dal buio (SplitText con maschera);
menu a tutto schermo che si apre come un cerchio di luce dalla fiamma.

## Riferimenti (moodboard: `docs/moodboard.jpg`)
- Generati (Higgsfield, GPT Image 2.6 Flare): scintilla, braci sul chicco verde, tamburo di ghisa, tazzina, catasta spaccata,
  letto di braci, fila di chicchi dal verde al bruno, grani / macinato / cialda.
- Riferimenti reali del brand: **nessuna immagine ufficiale recuperabile** (vedi RESEARCH §0). Il moodboard è quindi
  interamente CGI e dichiarato come tale.
- Linguaggio di riferimento (non copiato): cinematografia industriale low-key, fotografia still-life a luce di candela, titoli
  di testa in didone.

## Cosa il concept NON fa
Non mostra packaging (non verificato), non presenta la torrefattrice CGI come impianto reale, non usa prezzi, non uniforma
la data di fondazione, non attribuisce premi o certificazioni.

## Loading e ingresso
**Idea — «la miccia».** Il sito è una stanza buia: il loading è il momento prima che qualcuno accenda la luce. Nel buio una
scintilla si accende a sinistra e una miccia brucia da sinistra a destra **con il progresso reale** del caricamento (font, poster
della hero; `--pre` del kit). Dove passa la scintilla le lettere di «ITALMOKA» (Bodoni, composizione tipografica del nome, non il
logo ufficiale) passano dal buio alla brace incandescente e poi si raffreddano in avorio; dalla parte già bruciata salgono braci
(14 elementi CSS, 9 su mobile); la stanza si scalda (alone radiale che cresce con il progresso). In basso a sinistra: percentuale in
didone corsivo oro e «Tostato a legna · Napoli» (frase del brand, RESEARCH). Nessuna cifra inventata.
- **Mobile (390×844)**: nome su due righe (ITAL / MOKA), le colonne si accendono insieme, miccia a tutta larghezza sotto il nome,
  contatore in basso a sinistra (angolo destro libero per il badge Netlify).
- **Tempi**: `min` 1500 ms; la miccia arriva in fondo a ~1,9 s; uscita 1,7 s; `done` a ~3,3–3,4 s con rete veloce (misure in QA).
  Reduced-motion / deep link `#ancora`: dissolvenza ≤ 0,4 s, niente movimento decorativo.
- **Uscita — famiglia «inondazione di luce».** Quando la miccia è consumata la testa avvampa e un bagliore caldo radiale
  (gradiente sfumato avorio → fiamma → brace → trasparente, nessun bordo netto) nasce dalla testa, viaggia verso il centro mentre
  cresce (`scale`, `power3.in`) fino a inondare lo schermo; a schermo pieno si toglie il fondo nero e parte `pre.reveal()`; poi la
  luce si ritira verso il centro, dove si accende il titolo, e si dissolve (1,7 s totali).
- **Ingresso nella hero** (stesso linguaggio, 2,2 s): «Nato dal fuoco» si accende parola per parola da sinistra a destra, come la
  miccia (nasce incandescente `#ff6a1a` con alone, si raffredda fino ad avorio/oro); un alone di calore lo accompagna; le braci su
  canvas salgono di slancio (velocità ×4 che decade in ~2 s); la fotografia si assesta con un push-out (scala 1,14 → 1); poi
  scendono la nav e, per ultima, il menu-fiamma si accende (grigio-brace → bianco-oro → oro) con un alone che nasce e si spegne.
  Animazioni già presenti nella hero: nessun `gsap.from/to` con delay né CSS d'ingresso (solo il loop `drip` della guida di scroll,
  invariato); la timeline a scrub non è toccata (si animano figli e wrapper interni).
- **Perché è di Italmoka**: la tesi del brand è «tostato a legna» e il concept è «la luce è l'unico narratore»: la miccia è la
  stessa grammatica (brace, buio, scintilla) della miccia delle tre generazioni e del menu-fiamma, ma qui è il *tempo di attesa*.
  Si anima solo `transform`/`opacity`/colore: nessun CLS.
