# Smash Tag — SINCE 1920s · Storyboard

Concept (docs/CONCEPTS.md, riga 10): **viaggio nel tempo dentro la pellicola**. Lo scroll è il proiettore:
la storia parte in seppia muto anni '20 (la radice dello smash burger citata dal sito ufficiale) e si colora
man mano che si avvicina all'oggi, fino al diner al neon. Il "tempo" è raccontato dalla tecnica del cinema
(muto seppia → due colori → technicolor → neon), **non** inventando una storia del locale: le uniche date del
brand sono quelle verificate sulle pagine ufficiali delle sedi.

Diverso da Smashamo (08: impatto/fuoco/rosso): qui niente onde d'urto né fiamme. Ritmo lento, da proiezione;
transizioni da moviola (countdown leader, bruciatura della pellicola, slittamento del fotogramma, iride, "The End").

Mascotte e logo ufficiali (badge circolare "SMASH TAG · LET'S BURGER" e mascotte con patatine e bibita) hanno
un tratto "rubber hose" da cartoon d'epoca: entrano naturalmente nel registro anni '20.

## Font e colori

- Brice (commerciale, sito ufficiale) → **Archivo** variabile (asse larghezza 62–125): Expanded Black per i titoli
  (= Brice Black Expanded), Condensed per i kicker (= Brice Condensed / SemiCondensed).
- **Inter Tight** (Google Fonts, dal sito ufficiale) per i testi.
- **Bodoni Moda** italic solo per le didascalie "intertitolo" del cinema muto (scelta di regia, non del brand).
- Colori: nero `#111111` (audit), bianco/carta `#f6f6f6` → carta seppia `#efe4cc`, giallo brand `#fbce2a`
  (campionato dal badge e dagli sfondi delle foto ufficiali del menu), rosa neon `#ff4fa3` (tubi neon nella foto
  ufficiale dello store di Frosinone). Colori dei nomi dei burger (Yellow, Red, Pink...) come neon nel diner.

## Scene

| # | id | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 0 | loader | — | Coda di pellicola: countdown 3-2-1 con lancetta a spazzola, cerchi, croce di registro. Poi stacco netto. | CSS/SVG |
| 1 | `#reel1` | pin 320vh | **Reel 1 — Le radici.** Shader pellicola su video scrubbato (lunch counter anni '20 → pressa che schiaccia la polpetta): seppia, grana, flicker, graffi, polvere, gate 4:3 con angoli arrotondati che ondeggia (gate weave). Badge logo + wordmark SMASH TAG in Archivo Expanded, kicker "Reel 01". A metà: **intertitolo da film muto** (cornice deco) con "What is a Smash Burger" + testo ufficiale. Fine: bruciatura della pellicola (shader burn) → nero. | `hero.mp4` (MAGI-2 k1→k2), shader film |
| 2 | `#timeline` | pin orizzontale ~ (n frame) × 100vw | **La pellicola del tempo.** Striscia 35 mm con perforazioni che scorre in orizzontale, contatore anni da proiettore. Ogni fotogramma si colora di più (sepia → colore): 1920s radici · 2000s ondata gourmet (lasciata alle spalle) · 2021 Piazza Bologna "lo store originale" · apr 2023 Prati (foto ufficiale, la fila) · lug 2024 Latina, primo fuori Roma · 26 giu 2026 Ostiense + Gallia · ott 2026 Cagliari (foto ufficiale) · Oggi: 10 insegne (foto ufficiale Frosinone). Sfondo carta seppia che vira al nero. | `still-1920`, `still-gourmet` (Higgsfield), foto ufficiali |
| 3 | `#smash` | pin 300vh | **Reel 2 — Two-strip.** Video della smashata scrubbato attraverso lo shader in modalità "registro technicolor": i canali R/G/B partono sfasati e in bicromia, si allineano con lo scroll fino al colore pieno. Tipografia cinetica BUN / BELIEV / ABLE! e citazione "The meat — JUICE NESS". | `smash.mp4` (MAGI-2 k2→k3) |
| 4 | `#craft` | normale | **Ingredienti** come provini a contatto: pane (potato rolls), carne, salse, con parallax e citazioni ufficiali (pagina Ingredients). Ingresso con slittamento del fotogramma (wipe con bordo a perforazioni). | `still-bun`, `still-meat`, `still-sauce` |
| 5 | `#diner` | pin 760vh | **Reel 3 — Il diner al neon (Three.js).** Corridoio 3D di un diner: pareti a piastrelle gialle con strisce neon continue, pavimento a strisce lucido con riflessi, tubi neon diagonali al soffitto. I burger sono 8 **lightbox appesi al soffitto**, girati verso la camera, con insegna al neon col nome. A ogni tappa la camera si ferma sulla normale del pannello (foto frontale, senza distorsione prospettica) e il pannello è spostato a destra (desktop) o in alto (verticale) col view offset, così il testo HUD (nome, ingredienti dal menu ufficiale) sta su fondo scuro senza coprirlo. Tra una tappa e l'altra la camera attraversa il corridoio da un lato all'altro. Il badge del brand compare solo nell'uscita. Qui la pellicola è quasi spenta (grana 0.07, niente graffi) e il buffer gira a ≥1 px/CSS px: le foto devono restare nitide. | foto ufficiali menu (`official/m-*.webp`), geometrie procedurali |
| 6 | `#better` | normale | Flood giallo dal basso (cambio colore pieno). "WE DIDN'T CREATE BURGER, WE MAKE IT BETTER" kinetic; la frase "regular burger" con le parole Industrialized / Single-ground / Frozen / Pre-cooked barrate una a una dallo scroll. Mascotte che cammina. Missione: "pionieri dello smash burger in Italia". | `brand/mascot.webp`, `official/fries.webp` |
| 7 | `#stores` | normale | **Now showing**: insegna da cinema con lampadine, lettere che cambiano, elenco sedi verificate. Sfondo video del diner scrubbato. | `diner.mp4` (MAGI-2 k5), `official/frosinone.webp` |
| 8 | `#finale` | pin 260vh | Orbita sullo Smash Pink doppio (video scrubbato), "WE CAME, WE SAW, WE SMASHED" parola per parola; chiusura a iride → cartello **THE END** con badge logo e CTA al sito ufficiale. Concept-note come titoli di coda. | `finale.mp4` (MAGI-2 k4) |

Overlay globale `#grain` (WebGL a parte, sopra il DOM in `mix-blend-mode`): grana, polvere, graffi, flicker,
vignetta. Intensità legata all'epoca (massima nel Reel 1, quasi nulla nel presente).

## Testi del brand (fonte)

- "What is a Smash Burger" + "A trend that is popping up faster than you can say “extra cheese”. A whole new way to
  think about burgers while staying true to their roots (we’re talking the 1920s, folks!). Our approach goes beyond
  the fast food giants and leaves behind the gourmet burger wave of the 2000s." — home (versione IT su /it/:
  "Una tendenza che sta spuntando più velocemente di quanto si possa dire "extra cheese"…")
- "Sounds fancy, right? But don’t worry, it’s not rocket science. It’s our superpower and we are ready to share it with you!" — home
- "WE CAME, WE SAW, WE SMASHED" · "WE DIDN’T CREATE BURGER, WE MAKE IT BETTER" · "If You’re Looking For A Regular
  Burger, Made With Industrialized, Single-ground, Frozen, Pre-cooked Meat, You’re In The Wrong Place. We Make It Better!" — home
- "We were the pioneers of the smash burger in Italy, and we want to maintain the leadership we have achieved." — /quality/
- Ingredients: "The bread POTATO ROLLS … The potato flour, which makes the bread very soft and slightly sweet, is the
  ideal shell for the crunchiness and flavor of our smashed burgers." · "The meat JUICE NESS … a meatball ready to
  crush on the hot griddle at the moment of order. All the juiciness of the freshest meat enclosed in a crunchy crust
  that will make you shout BUNBELIEVABLE!" · "The sauces CREAMY PLEASURE — The real secret ingredient of each of our
  sandwiches." — /ingredients/
- Menu (nomi e ingredienti, senza prezzi) — /menu/: Smash Yellow, Brown, Red, Pink, Black, Orange, Green, White.
- "the smash brown is our workhorse" — home.
- Date sedi: Piazza Bologna "Lo store originale · dal 2021" — /store-roma-piazza-bologna/; Prati "aperto nell’aprile
  2023 … oltre mille persone in coda" — /store-roma-prati/; Latina "Aperto nel luglio 2024 — primo store del brand
  fuori Roma" — /smash-tag-latina-…/; Ostiense e Gallia "26 giugno 2026 — doppia apertura" — pagine Ostiense e
  San Giovanni; Cagliari "fine ottobre 2026" — /smash-tag-cagliari-…/; Napoli "Il primo store del Sud · Chiaia";
  Frosinone "il primo store in Ciociaria"; Porto Cervo "temporary store stagionale".
- Indirizzi: home + pagine sedi. "Exclusive partner with Deliveroo" — home.

## Asset Higgsfield

Immagini `gpt_image_2_6_flare` (high, 2k) con riferimenti ufficiali (Smash Pink Doppio, Brown, foto store Frosinone):
k1 lunch counter anni '20 · k2 pressa sulla polpetta · k3 patty smashate con cheddar · k4 Smash Pink doppio nel
diner al neon · k5 interno diner al neon · k6 burger gourmet anni 2000 · k7 potato rolls · k8 salsa · k9 carne ·
k10 poster verticale (thumb).

Video `magi_2` (1080p, audio off): hero 8 s (k1→k2) · smash 6 s (k2→k3) · finale 6 s (k4) · diner 6 s (k5).
