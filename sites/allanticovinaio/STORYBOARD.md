# All'Antico Vinaio — LA SCHIACCIATA · Storyboard

Concept (docs/CONCEPTS.md, riga 11): la schiacciata come paesaggio. La camera vola radente sulla crosta
(terreno 3D con displacement ricavato da una texture generata), poi un taglio di luce apre la schiacciata
e la camera scende nel "canyon" fra le due metà, lungo gli strati del ripieno. Unico brand non-burger della
collezione: la schiacciata è protagonista assoluta, il pane è il set.

Idea tipografica: *schiacciata* = schiacciata. I titoli in Archivo (asse `wdth` 62→125) vengono "schiacciati"
dallo scroll: si allargano e si abbassano come l'impasto sotto le dita.

Prodotto simbolo: **La Paradiso** (Mortadella · Crema di pistacchio e stracciatella · Granella di pistacchio),
dal menu schiacciate pubblicato su allanticovinaio.com (pagina /forte-dei-marmi-new/, categoria "Le più richieste").
Foto ufficiale `wp-content/uploads/2025/07/17.png` usata come `image_references` su Higgsfield.

Font: Archivo Black (brand, Google Fonts) · Archivo variabile (brand, Google Fonts; assi wdth/wght/ital).
Colori audit: bordeaux `#9c233c`, rosso logo `#ff0000`, nero `#111111`, crema `#fef8ee`, oro crosta `#cc9955`.
Logo ufficiale `media/brand/logo.png` (rosso, 2025/07/logo-Antico-Vinaio.png) e `logo-cream.png`
(stesso file, solo ricolorato in crema per i fondi scuri; non deformato).

| # | Scena (id) | Scroll | Cosa succede | Asset |
|---|---|---|---|---|
| 0 | Loader | — | Fondo crema, logo rosso; la parola SCHIACCIATA viene schiacciata (scaleY + wdth) col progresso, poi il loader si "stende" verso l'alto. | logo |
| 1 | **La crosta** `#terra` | 320vh sticky | WebGL: terreno 16×24 unità, displacement da `tex/height.jpg` (derivata dalla crosta generata) + ondulazioni procedurali, shading con olio speculare nelle fossette, scintille di sale (InstancedMesh), cielo al tramonto bordeaux/oro, nebbia. Wow <2s: la camera parte già in volo radente. Titolo "Bada come la fuma" (claim del sito) split-char, HUD "quota" in mm. Parole cinetiche CROSTA / OLIO / SALE GROSSO. A fine sezione la camera si alza e rivela la schiacciata intera sospesa nel buio. | `tex/crust.jpg`, `tex/height.jpg` (k0), shader custom |
| 2 | **Il taglio** `#taglio` | 520vh sticky | Stessa scena: una lama di luce percorre la schiacciata lungo l'asse e lascia una cucitura incandescente; le due metà si separano; la camera scende nel canyon e percorre la parete di taglio (texture strati `tex/strata.jpg`, k1) dall'alto in basso; etichette agganciate in 3D agli strati (proiezione a schermo con linee). Scheda "La Paradiso" con ingredienti dal menu. | `tex/strata.jpg` (k1) |
| 3 | **Il forno** `#forno` | 300vh sticky | Iride circolare (goccia d'olio con bordo dorato) che si apre sul video: l'impasto con olio e sale grosso cuoce e diventa crosta dorata (scrub). Parole OLIO · SALE · FORNO che si schiacciano a tempo con la lievitazione. Uscita: il video viene schiacciato verticalmente (scaleY→0) come sotto una mano. | `forno.mp4` (MAGI-2, k4→k5) |
| 4 | **Via de' Neri** `#storia` | pin orizzontale | Fondo crema. Timeline orizzontale 1989 · 2006 · 2014 · 2016 · Firenze, anni giganti che si schiacciano entrando; foto ufficiali (Firenze col Palazzo Vecchio, bottega, schiacciate impilate, Favolosa scontornata); contatore "28.378 recensioni". | foto ufficiali `official/storia-*`, `menu-favolosa` |
| 5 | **Le schiacciate** `#menu` | flusso | Fondo bordeaux che sale col bordo inclinato. Lista tipografica di 10 schiacciate reali con ingredienti; hover: il nome si allarga (wdth 125) e la foto ufficiale scontornata segue il cursore con inerzia e rotazione; su mobile le foto sono in linea. | 10 foto ufficiali scontornate `official/menu-*.webp` |
| 6 | **Nel mondo** `#mondo` | 560vh sticky | Nero. Tunnel prospettico CSS 3D: le cartoline ufficiali (schiacciata davanti a Duomo, Colosseo, Mole, Arena, Times Square, Hollywood…) arrivano dal fondo e superano la camera; marquee con l'elenco città del sito; citazioni stampa riportate sul sito. | foto ufficiali `official/city-*` |
| 7 | **Bada come la fuma** `#fuma` | 300vh sticky + finale | Video scrubbato: la schiacciata "Bada come la fuma" (porchetta, provola affumicata, crema di patate arrosto, melanzane) fuma nel buio, push-in. Il claim si compone lettera per lettera; scheda ingredienti; foto ufficiale dell'insegna; Via dei Neri; CTA al sito ufficiale + social; concept-note. | `fuma.mp4` (MAGI-2, k8), `official/storia-insegna.jpg` |

Fallback: senza WebGL il `#terra` mostra il video `hero.mp4` (volo radente generato, k10) e `#taglio` mostra
`still-cut.jpg` (k3) con gli strati elencati; `prefers-reduced-motion`: niente smooth scroll, video fermi sul poster,
camera 3D senza deriva automatica. Mobile: geometria del terreno ridotta, meno cristalli, DPR ≤1.5.

## Testi del brand (fonte: allanticovinaio.com)

- "All'Antico Vinaio – Bada come la fuma" — `<title>` della home
- "Il locale più recensito al mondo nel 2014" · "28.378 recensioni" — home
- "Nel 1989, la famiglia Mazzanti, apre le porte dell'antico vinaio." — /firenze/
- "Il locale è conosciuto ai milioni di visitatori di Firenze come il luogo in cui vale la pena fare la coda per assaggiare una delle nostre schiacciate!" — /firenze/
- "I nostri locali si trovano tutti in via dei Neri ai civici 65,74,76,78, a due passi da piazza della Signoria." — /firenze/
- "La storia di All'Antico Vinaio Nasce nel 1989, quando la famiglia Mazzanti prende in gestione una piccola rosticceria in via dei Neri." — /lavora-con-noi/
- "Tommaso entra in azienda nel 2006. Con il suo arrivo la rosticceria si trasforma in schiacciateria…" — /lavora-con-noi/
- "I primi successi arrivano nel 2014 poichè l'Antico Vinaio diventa il locale più recensito al mondo su Tripadvisor e d'Italia per anni!" — /lavora-con-noi/
- "Nel 2016 Saveur magazine, la famosa rivista enogastronomica, dichiara che uno dei panini migliori del mondo si mangia proprio all'Antico Vinaio." + "Il panino celebrato da Saveur è la Favolosa, una schiacciata ripiena di sbriciolona, crema di carciofi, crema di pecorino e melanzane piccanti alla griglia." — /lavora-con-noi/
- Menu schiacciate (nomi e ingredienti, senza prezzi): La Paradiso, La Numero 1, La Favolosa, La Dante, L'Inferno, La Purgatorio, La Boss, La Toscana, La Summer, La Firenze, Bada come la fuma; categorie "Le più richieste", "Le storiche", "Le classiche" — /forte-dei-marmi-new/
- Elenco città "Firenze- Milano- Roma- Torino- Bergamo- Verona- Bologna- Forte dei Marmi- Napoli- Palermo- Bari- New York- Las Vegas- Los Angeles- Dubai- Nashville" — home, footer "Dove"
- "New Yorkers Line Up for Italy's Most Savored Specialties" (The Wall Street Journal), "People Waited Hours for an Italian Sandwich Pop Up in Greenwich Village" (EATER) — /new-york/
- "The sandwich shop is Florence's most legendary street eat" (INSIDER) — /los-angeles/
- "A Milano arriva la mitica schiacciata dell'Antico Vinaio: coda dalle 5:30 del mattino." (MILANO TODAY) — /milano/
- "Apre a Roma All'antico Vinaio: tutti in fila per la schiacciata fiorentina" (ROMA TODAY) — /roma/
- "Siamo all'Aeroporto Internazionale di Dubai, Terminal 3." — /dubai/
- Social: instagram.com/allanticovinaiofirenze, facebook.com/AllAnticoVinaio — header del sito

Testi evocativi non fattuali (scritti per il concept): "Una schiacciata, vista da vicino, è un paesaggio.",
"Crosta dorata. Olio. Sale grosso.", "Un taglio solo.", "Dentro, gli strati." ecc.

## Asset Higgsfield

Riferimenti: foto ufficiali `2025/07/17.png` (La Paradiso), `2025/07/foto-sito-12.jpg` (Bada come la fuma),
`2023/04/IMG_3903_small.jpg` (crosta).

Immagini `gpt_image_2_6_flare` (high, 2k): k0 crosta top-down (texture + heightmap) · k1 sezione strati Paradiso
(texture parete di taglio) · k2 Paradiso intera · k3 Paradiso tagliata (fallback) · k4 impasto crudo · k5 cotto ·
k6/k7 apertura/farcitura (non usate, in raw) · k8 Bada come la fuma fumante · k9 poster 4:5 (thumb) · k10 crosta come
paesaggio al tramonto.

Video `magi_2` (1080p, audio off): forno 6s (k4→k5) · fuma 6s (k8) · hero 8s (k10, volo radente: fallback no-WebGL e preview).

## Fase 2 — fluidità e CTA (28/11/2026)
- 3D: normal map precalcolata (RG normale, B altezza) al posto di 3 valutazioni di H() per pixel; gradiente analitico
  di rilievo largo e bordo; griglia remappata (fitta sulla rotta di volo, rada ai bordi); niente MSAA; DPR max 1.5/1.25;
  ordine di disegno terreno → tagliere → cielo (early-z); qualità adattiva sul delta rAF reale (scala risoluzione a gradini).
- Renderer fermo e canvas nascosto appena l'iride del forno copre lo schermo (forno, storia, menu, mondo, fuma, finale).
- Tipografia: asse wdth sostituito da scaleX (rapporto misurato sul font), scritture di stile solo quando cambiano.
- Scrub video: un seek per frame al massimo, mai durante `seeking`. Grana senza mix-blend-mode.
- CTA: "Ordina online" (AV Express, /order-online/) fissa nella nav; blocco dopo il menu; finale con primaria grande,
  "Dove trovarci", "Via dei Neri, Firenze", sito ufficiale e indirizzo dei civici di via dei Neri.
