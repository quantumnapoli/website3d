# Libreria effetti (163 esempi pronti)

Sette serie, un effetto per cartella (`index.html` + `assets/style.css` + `assets/script.js`):

- **000–050, serie "MWG"** fornita dal committente, con `assets/medias/`; carica GSAP 3.12.5 da CDN;
- **051–086**, demo originali ispirate ai 5 studi di `docs/RIFERIMENTI-STUDI.md`, con librerie locali in `_vendor/`
  (anche three.js) e un `meta.json` per il catalogo;
- **087–091**, morphing foto al passaggio del puntatore (stesso formato delle 051+);
- **092–112**, effetti e componenti **gratuiti di [GSAP Vault](https://gsapvault.com)** (licenza MIT), codice originale
  invariato con `LICENSE.txt` e `meta.json` aggiunti dalla repo; caricano GSAP 3.15 da CDN;
- **113–137, "Scroll cinematico"**: effetti rifatti da zero partendo dalle idee in evidenza nella homepage di GSAP Vault
  (codice, testi e immagini nostri; stesso formato delle 051+, librerie locali in `_vendor/`).
- **138–149, "Prodotto in scena"**: effetti rifatti da zero dall'analisi di un sito vetrina di prodotto
  (`docs/RIFERIMENTI-ORYZO.md`; stesso formato delle 051+);
- **150–162, "Su richiesta"**: effetti rifatti da zero su indicazione del committente (stesso formato delle 051+);
  le 151–162 vengono dall'analisi di un editor di animazioni (`docs/RIFERIMENTI-PREMOTIO.md`), con foto generate
  con Nano Banana 3 per un atelier di fantasia.

Tutti gli effetti si sfogliano nel **sito catalogo** `docs/gsap/index.html` (vedi sotto).

**Sono riferimenti, non componenti da linkare**: si studiano qui e si riscrivono dentro il sito
(`sites/<slug>/main.js` e `style.css`), con i media del brand. Nessun sito deve puntare a `docs/gsap/`.
Prima di scegliere, si apre l'esempio in locale per vederlo dal vivo:

```bash
python3 -m http.server 8080 -d docs/gsap   # poi http://localhost:8080/<cartella>/
```

## Sito catalogo

`docs/gsap/index.html` è il **catalogo vivo** di tutti gli effetti: anteprima, nome della cartella (copiabile),
attivazione, tecnica, compatibilità touch e demo dal vivo in un visore con vista desktop/mobile.
Si filtra per fonte, per attivazione (scroll, mouse, hold…) e per tecnica (three.js, shader…).

```bash
python3 -m http.server 8080 -d docs/gsap   # poi http://localhost:8080/ (link diretto: /#051_cursor_tubes)
```

Online: **https://website3d-libreria-effetti.netlify.app** (progetto Netlify `website3d-libreria-effetti`,
siteId `c5339983-a4b6-463c-8175-1bd96d3f7719`). La cartella `docs/gsap/` si pubblica da sola (`netlify.toml` con
`publish = "."`, nessun build step): per aggiornarla si rilancia il deploy dalla cartella `docs/gsap/` come in `docs/BRIEF.md` §7.
I dati del catalogo (`_catalogo/effetti.js`) e le anteprime (`_catalogo/posters/`) si rigenerano con:

```bash
node scripts/gsap-catalog.mjs                                         # solo dati
NODE_PATH=$(npm root -g) node scripts/gsap-catalog.mjs --posters 051,052   # dati + anteprime (tutte se senza elenco)
```

## Catalogo serie MWG (000–050)

Legenda della colonna **Attivazione**: `scroll` = ScrollTrigger, `pin` = sezione bloccata, `scrub` = legato allo scroll,
`mouse` = movimento del puntatore, `hover` = passaggio sopra, `drag` = trascinamento, `wheel` = rotellina,
`observer` = plugin Observer, `loop` = animazione continua.
Colonna **Mobile**: ✅ funziona col touch · ⚠️ va adattato (su touch non c'è mouse/hover/wheel: serve una variante,
es. versione a scroll o autoplay) · le note indicano cosa cambiare.

| # | Effetto | Cosa fa | Attivazione | Plugin extra | Mobile |
|---|---|---|---|---|---|
| 000 | inertia_grid | Griglia di immagini che reagiscono al passaggio del mouse con spinta inerziale | mouse, hover | InertiaPlugin | ⚠️ |
| 001 | card_stack | Card impilate che si sovrappongono una sull'altra durante lo scroll | scroll, pin, scrub | — | ✅ |
| 002 | mouse_move_parallax | Livelli di immagini in parallasse col movimento del mouse | mouse | — | ⚠️ |
| 003 | fan_scroll | Elementi che si aprono a ventaglio con lo scroll | scroll, pin, scrub | — | ✅ |
| 004 | word_reveal | Paragrafo che si rivela parola per parola nella sezione pinnata | scroll, pin, scrub | — | ✅ |
| 005 | staggered_word_reveal | Reveal delle parole con sfasamento (stagger) | scroll, pin, scrub | — | ✅ |
| 006 | paragraph_highlight | Testo che si "accende" progressivamente con lo scroll | scroll, pin, scrub | — | ✅ |
| 007 | rotating_circle_scroll | Immagini disposte su un cerchio che ruota con lo scroll | scroll, pin, scrub | — | ✅ |
| 008 | draggable_carousel | Carosello infinito trascinabile | observer, drag, loop | Observer | ✅ (pointer+touch) |
| 009 | sentence_reveal | Reveal di frasi intere in sequenza | scroll, pin, scrub | — | ✅ |
| 010 | horizontal_text_scroll | Testo gigante che scorre in orizzontale mentre si scrolla in verticale | scroll, pin, scrub | — | ✅ |
| 011 | horizontal_scroll | Sezione a scorrimento orizzontale pinnata | scroll, pin, scrub | — | ✅ |
| 012 | infinite_z_scroll | Galleria infinita in profondità (asse Z) | mouse, loop | — | ⚠️ |
| 013 | infinite_marquee | Marquee infinito | loop | — | ✅ |
| 014 | scroll_image_trail | Scia di immagini generata dalla rotellina | wheel | — | ⚠️ solo wheel |
| 015 | word_float_up | Parole che salgono fluttuando con lo scroll | scroll, scrub | — | ✅ |
| 016 | circular_carousel_scroll | Carosello circolare guidato dallo scroll | scroll, pin, scrub | — | ✅ |
| 017 | mouse_follow_3d_grid | Griglia 3D che si inclina seguendo il mouse | mouse | — | ⚠️ |
| 018 | stacked_cards_parallax | Card impilate con parallasse e ease personalizzata | scroll, pin, scrub | CustomEase | ✅ |
| 019 | elastic_scroll_list | Lista con risposta elastica alla velocità di scroll | observer, loop | Observer | ✅ (wheel+touch) |
| 020 | mouse_trail_images | Scia di immagini che segue il mouse | mouse | — | ⚠️ |
| 021 | mouse_trail_images_simple | Versione semplificata della scia di immagini | mouse | — | ⚠️ |
| 022 | text_disappear_scroll | Testo che si dissolve/scompare con lo scroll | scroll, pin, scrub | — | ✅ |
| 023 | wheel_gallery | Galleria a ruota guidata dalla rotellina | wheel | — | ⚠️ solo wheel |
| 024 | opposing_marquee | Marquee su righe in direzioni opposte, legati allo scroll | scroll, pin, scrub, loop | — | ✅ |
| 025 | portion_hover_reveal | Immagine rivelata a porzioni al passaggio del mouse | mouse, hover | — | ⚠️ |
| 026 | infinite_grid_scroll | Griglia infinita navigabile in tutte le direzioni | observer, drag | Observer | ✅ (wheel+touch+pointer) |
| 027 | random_letter_drop | Lettere che cadono in ordine casuale | scroll, scrub | — | ✅ |
| 028 | draggable_carousel_rotate | Carosello trascinabile con rotazione | observer, drag | Observer | ✅ (pointer+touch) |
| 029 | word_scatter_scroll | Parole che si disperdono/ricompongono con lo scroll | scroll, scrub | — | ✅ |
| 030 | list_item_media_reveal | Lista: al passaggio su una voce compare la sua immagine | mouse, hover | — | ⚠️ |
| 031 | 3d_slide_scroll | Slide con rotazione 3D durante lo scroll | scroll, pin, scrub | — | ✅ |
| 032 | svg_text_path_scroll | Testo che scorre lungo un tracciato SVG | scroll, pin, scrub | — | ✅ |
| 033 | horizontal_scatter_scroll | Scorrimento orizzontale con elementi sparsi a profondità diverse | scroll, pin, scrub | — | ✅ |
| 034 | multi_column_scroll | Colonne che scorrono a velocità/direzioni diverse | wheel | — | ⚠️ solo wheel |
| 035 | accordion_media_reveal | Accordion con immagini che si aprono al passaggio | hover | — | ⚠️ |
| 036 | word_hover_image_trail | Passando su una parola parte una scia di immagini | hover | — | ⚠️ |
| 037 | card_deck_reveal | Mazzo di card che si distribuisce con lo scroll | scroll, pin, scrub | — | ✅ |
| 038 | horizontal_gallery_sync | Galleria orizzontale sincronizzata con un indicatore | scroll, pin, scrub | — | ✅ (anima `width`: vedi sotto) |
| 039 | 3d_card_mouse_follow | Card che si inclina in 3D seguendo il mouse | mouse | — | ⚠️ |
| 040 | dual_rotating_circles | Due cerchi di immagini che ruotano in senso opposto | scroll, pin, scrub | — | ✅ |
| 041 | letter_hover_stagger | Lettere che si animano in sequenza al passaggio | hover | — | ⚠️ |
| 042 | z_scroll_gallery | Galleria che avanza in profondità (Z) con lo scroll | scroll, pin, scrub | — | ✅ |
| 043 | fan_card_scroll | Card a ventaglio che si aprono entrando in vista | scroll | — | ✅ |
| 044 | spotlight_reveal | Riflettore che segue il mouse e rivela l'immagine sotto | mouse | — | ⚠️ |
| 045 | 3d_slide_transition | Transizione 3D tra slide | mouse, loop | — | ⚠️ |
| 046 | letter_shuffle_reveal | Lettere che si mescolano prima di comporre la parola | scroll, pin | — | ✅ |
| 047 | horizontal_infinite_loop | Loop orizzontale infinito legato allo scroll | scroll, scrub | — | ✅ |
| 048 | 360_media_rotation | Rotazione a 360° di un set di immagini con lo scroll | scroll, scrub | — | ✅ |
| 049 | letter_rain | Pioggia di lettere | scroll, pin, scrub | — | ✅ |
| 050 | infinite_zoom_gallery | Galleria a zoom infinito | observer, loop | Observer | ✅ (wheel+touch) |

Le descrizioni sono sintetiche: guarda sempre l'esempio dal vivo prima di sceglierlo.

## Demo 051–086: effetti ispirati ai 5 studi di riferimento

Demo originali che riproducono il **metodo** degli effetti analizzati in `docs/RIFERIMENTI-STUDI.md`
(Active Theory, Immersive Garden, Locomotive, Resn, Unseen Studio): nessun asset o codice dei loro siti.
La colonna **Rif.** è il codice dell'effetto in quel documento. A differenza della serie MWG:

- librerie **locali** in `_vendor/` (GSAP 3.12.5 + plugin, Lenis 1.1.18, three.js r170 via importmap), niente CDN;
- immagini condivise in `_media/`; cornice comune (etichetta e suggerimento) in `_vendor/demo-chrome.css`;
- ogni cartella ha un `meta.json` (titolo, descrizione, fonte, attivazione, tecnica, note mobile) letto dal catalogo;
- tutte gestiscono il touch: ⚠️ qui significa che la demo contiene già la variante touch descritta.

| # | Effetto | Cosa fa | Fonte · Rif. | Attivazione | Tecnica | Mobile |
|---|---|---|---|---|---|---|
| 051 | cursor_tubes | Tubi che seguono il cursore | Active Theory · AT1 | mouse, touch, loop | three.js, shader | ✅ Su touch il tubo segue il dito; senza input segue un percorso automatico. |
| 052 | velocity_pill_nav | Menu a pillola che sente la velocità | Active Theory · AT2 | scroll, wheel, touch | gsap, lenis, css | ✅ Lenis legge anche lo scroll touch nativo: la pillola reagisce allo stesso modo. |
| 053 | prompt_nav | Navigazione a conversazione | Active Theory · AT3 | click, touch | gsap, lenis, css | ✅ Chip e campo di testo funzionano al tocco; su mobile la griglia è sotto la guida e la pagina scorre fino al risultato. |
| 054 | scroll_camera_path | Camera su un percorso guidato dallo scroll | Active Theory · AT4 | scroll, scrub | three.js, scrolltrigger, lenis | ✅ Funziona con lo scroll touch; su schermi verticali il campo visivo si allarga. |
| 055 | liquid_chroma_shader | Superficie liquida iridescente | Active Theory · AT5 | mouse, touch, loop | three.js, shader | ✅ Il dito trascina il liquido; senza input il punto d'attrazione vaga da solo. Densità dei pixel limitata a 1.5. |
| 056 | particle_morph | Particelle che cambiano forma | Active Theory · AT6 | scroll, scrub, loop | three.js, shader, scrolltrigger, lenis | ✅ Su schermi piccoli le particelle scendono a circa 18.000 e la camera si allontana; la rotazione col mouse diventa autorotazione. |
| 057 | video_color_sync | La pagina prende il colore del video | Active Theory · AT V4 | loop, click, touch | canvas2d, css | ✅ Nessuna interazione necessaria; il tocco sul video passa alla scena successiva. |
| 058 | flowmap_relief | Bassorilievo rivelato dalla scia | Immersive Garden · IG1 | mouse, touch, scroll, loop | three.js, shader, lenis, gsap | ✅ Il dito disegna la scia come il mouse; senza interazione lo sweep automatico mantiene vivo il rilievo. |
| 059 | rapid_scroll_dots | Modalità scroll veloce | Immersive Garden · IG6 | scroll, wheel, touch | canvas2d, lenis, gsap | ✅ Uno swipe deciso del pollice supera la soglia come la rotella; la velocità è misurata sulla posizione di scroll, quindi vale anche per lo scroll nativo. |
| 060 | velocity_bend_planes | Immagini che si piegano con la velocità | Immersive Garden · IG7 | scroll, hover, touch | three.js, shader, lenis, gsap | ⚠️ La curvatura funziona con lo scroll a dito; l'hover diventa un tap che mostra lo stato per un secondo con l'etichetta nel punto toccato. |
| 061 | mask_loader | Loader con logo a maschera | Immersive Garden · IG4 | loop, click | gsap, svg, lenis | ✅ Identico su mobile; numero e puntini si riposizionano per non coprire il logo. |
| 062 | trio_dot_cursor | Cursore a tre punti con etichette | Immersive Garden · IG11 | mouse, hover, touch | gsap, css | ⚠️ Su touch il cursore resta nascosto e il cursore di sistema non viene toccato; ogni tap disegna un'onda breve nel punto toccato, chiara o scura secondo il fondo. |
| 063 | roman_numeral_menu | Menu con numeri romani in rilievo | Immersive Garden · IG12 | click, mouse, hover, touch | css, gsap | ⚠️ Senza mouse i numeri oscillano lentamente da soli; il tap su una voce la evidenzia e fa girare il suo numero. |
| 064 | link_micro_interactions | Micro-interazioni di link e bottoni | Immersive Garden · IG16 | hover, touch | css | ⚠️ Il tap attiva la stessa animazione per circa un secondo; da tastiera lo stato si accende con il focus visibile. |
| 065 | page_crossfade | Transizione di pagina a dissolvenza incrociata | Immersive Garden · IG13 | click | gsap | ✅ Identica su mobile; la pagina uscente resta ferma alla posizione di scroll mentre la nuova parte dall'alto. |
| 066 | scroll_tilt_object | Oggetto prezioso che si inclina con lo scroll | Immersive Garden · IG9 | scroll, loop | three.js, lenis, gsap | ✅ Su mobile l'oggetto resta centrato in alto e più lontano dalla camera, i testi scorrono sotto con un fondo leggibile. |
| 067 | text_scramble_swap | Testo che cambia rimescolando le lettere | Locomotive · LO1 | loop, hover, touch | gsap | ⚠️ Su touch i link si rimescolano al tap invece che all'hover; la parola del titolo ruota da sola. |
| 068 | pixel_reveal | Immagini che si mettono a fuoco a pixel | Locomotive · LO2 | scroll | canvas2d, gsap, scrolltrigger, lenis | ✅ Funziona con lo scroll touch; la griglia diventa a una colonna. |
| 069 | idle_avatars | Personaggi 3D del team in idle | Locomotive · LO3 | mouse, click, touch, loop | three.js, gsap | ⚠️ Su touch il tap anima il personaggio e orienta gli sguardi; i personaggi si dispongono su due file. |
| 070 | scroll_color_sections | La pagina cambia colore per progetto | Locomotive · LO 2019 | scroll | gsap, scrolltrigger, lenis, css | ✅ Funziona con lo scroll touch; il layout diventa a una colonna. |
| 071 | bouncing_line | Linea che vibra come una corda | Locomotive · LO 2019 | mouse, touch | svg | ✅ Il dito che scorre sulle linee le pizzica anche durante lo scroll (touchmove passivo). |
| 072 | data_scroll_attributes | Attributi data-scroll in stile Locomotive | Locomotive · Locomotive Scroll v5 | scroll | lenis, css | ✅ Funziona con lo scroll touch; le colonne di parallasse restano tre ma più strette. |
| 073 | hold_to_enter | Tieni premuto per entrare | Resn · RE1/RE3 | hold, touch | three.js, shader, gsap, svg | ✅ Il tieni premuto funziona col dito; menu contestuale e selezione del testo sono disattivati. |
| 074 | refraction_drop | Goccia nera che rifrange | Resn · RE2 | mouse, click, touch, loop | three.js, shader, canvas2d | ✅ Il dito orienta la goccia e il tocco la fa pulsare; dimensione adattata agli schermi stretti. |
| 075 | corner_nav | Navigazione dai quattro angoli | Resn · RE5 | hover, click, touch, loop | gsap, css | ⚠️ Su touch i pannelli si aprono e chiudono al tap; tap fuori per chiudere. |
| 076 | resize_easter_egg | La pagina protesta quando la stringi | Resn · RE6 | resize, click, touch | gsap | ⚠️ Su telefono reagisce alla rotazione e il pulsante «Simula resize» stringe il foglio a mano. |
| 077 | glitch_transition | Transizione glitch tra immagini | Resn · RE7 | click, touch, drag | three.js, shader, gsap | ✅ Tap per avanzare, swipe orizzontale avanti/indietro, bottoni grandi. Con ?p=0.5 nell'URL la transizione resta ferma a metà (anteprima). |
| 078 | hold_veil_reveal | Velo che si apre tenendo premuto | Resn · RE8 | hold, touch | three.js, shader | ✅ Pensato per il dito: il centro del velo segue il tocco, menu contestuale disattivato. |
| 079 | render_target_transition | Transizione tra stanze 3D via render target | Unseen Studio · UN1/UN2 | click, wheel, drag, touch | three.js, shader, gsap | ✅ Swipe verticale o bottoni; campo visivo più ampio sugli schermi stretti. Con ?p=0.5 nell'URL la transizione resta ferma a metà (anteprima). |
| 080 | underwater_dive | Tuffo sotto la superficie | Unseen Studio · UN3 | scroll, scrub, click | three.js, shader, gsap, scrolltrigger, lenis | ✅ Scroll nativo col dito; il bottone «Tuffati» fa tutta la discesa in automatico. |
| 081 | ripple_reflection | Riflesso d'acqua che si increspa | Unseen Studio · UN4 | mouse, click, touch, loop | three.js, shader | ✅ Il dito crea la scia e il tocco un'onda più forte; da fermo cadono gocce automatiche. |
| 082 | wind_grass | Prato al vento | Unseen Studio · UN5 | mouse, touch, loop | three.js, shader | ⚠️ Su touch l'erba si schiaccia sotto il dito mentre lo si trascina; meno fili (26.000) per mantenere la fluidità. |
| 083 | fog_tunnel_scroll | Tunnel di progetti nella nebbia | Unseen Studio · UN6 | wheel, drag, touch, loop | three.js, gsap | ✅ Si trascina col dito in verticale; da fermo il tunnel avanza piano da solo. |
| 084 | wireframe_globe_cursor | Globo wireframe e cursore a pixel 3D | Unseen Studio · UN8 | mouse, drag, touch, loop | three.js, shader | ⚠️ Il dito trascina il globo e il cursore 3D lo segue; quando si stacca il dito il cursore torna a girare attorno al globo. |
| 085 | ascii_fluid | Fluido in caratteri ASCII | Unseen Studio · Unseen 2025 Wrapped | mouse, touch, drag, loop | canvas2d | ⚠️ Sul telefono si agita il fluido trascinando il dito; griglia più piccola (circa 43 × 56 celle). |
| 086 | sound_toggle | Interruttore audio, muto di default | Immersive Garden · Unseen Studio · IG17 · UN13 | click, touch, audio | webaudio, gsap, css | ✅ Su iOS e Android l'audio parte solo dopo il tocco, come previsto; l'interruttore ha un'area di tocco ampia. |

## Demo 087–091: morphing foto

Cinque modi diversi di trasformare una foto nella sua "gemella" al passaggio del puntatore. Su touch il morphing
segue lo scroll (pieno quando la foto è al centro dello schermo) e il tap lo inverte. Stesse regole delle 051+
(librerie in `_vendor/`, `meta.json`, cornice comune). Per la galleria di un sito: 090 è la più leggera (solo SVG),
087/091 le più "cinematiche", 089 la più spettacolare ma anche la più pesante.

| # | Effetto | Cosa fa | Attivazione | Tecnica | Mobile |
|---|---|---|---|---|---|
| 087 | hover_liquid_morph | Foto che si scioglie nella sua gemella | hover, mouse, scroll, touch | three.js, shader, gsap, lenis | ⚠️ Su touch il morphing segue lo scroll e si completa quando la foto è al centro dello schermo; il tap lo inverte partendo dal punto toccato. |
| 088 | hover_rubber_morph | Foto di gomma che cambia forma | hover, mouse, scroll, touch | three.js, shader, gsap, lenis | ⚠️ Su touch il morphing segue lo scroll e si completa quando la foto è al centro; il tap preme la superficie nel punto toccato e inverte il morphing. |
| 089 | hover_particle_morph | Foto che si sciolgono in particelle e diventano un'altra | hover, scroll, touch | three.js, shader, lenis, gsap | ⚠️ Su touch il morphing segue lo scroll mentre la foto attraversa il centro dello schermo (l'onda sale dal basso) e il tap lo inverte; circa 13.000 punti per foto. |
| 090 | hover_gooey_morph | Gocce liquide che trasformano la foto | hover, scroll, touch | svg, gsap, lenis | ⚠️ Su touch il morphing segue lo scroll mentre la foto attraversa il centro dello schermo, con la goccia guida che vaga da sola; il tap lo inverte e sposta la goccia nel punto toccato. |
| 091 | hover_ripple_morph | Onda che trasforma la foto nella sua gemella | hover, mouse, scroll, touch | three.js, shader, gsap, scrolltrigger, lenis | ⚠️ Su touch l'onda sale dal basso mentre la foto attraversa il centro dello schermo (legata allo scroll); un tap fa partire un'onda inversa dal punto toccato. |

## Demo 092–112: GSAP Vault gratuiti (MIT)

Scaricati dal sito di GSAP Vault (sezioni *Free Effects* e *Free UI Elements*) e copiati **senza modifiche**:
ogni cartella ha il `LICENSE.txt` MIT con l'origine, più il `README.md` dell'autore. La licenza MIT permette uso e modifica
anche commerciale purché si conservi l'avviso di copyright: nel porting in un sito, lascia un commento con l'origine.
Attenzione: caricano **GSAP 3.15** (le altre serie e il motore usano 3.12.5) e, alcune, Lenis 1.3 o three.js da CDN; nel porting
si usa la versione del motore e si verifica che i metodi usati esistano.

| # | Cartella | Originale | Cosa fa | Attivazione | Mobile |
|---|---|---|---|---|---|
| 092 | vault_spotlight_background | Spotlight Background | Sfondo con occhi di bue | mouse, loop | ✅ Senza puntatore i riflettori restano sul titolo; senza WebGL resta la versione CSS. |
| 093 | vault_scroll_text_highlight | Scroll Text Highlight | Testo che si illumina allo scroll | scroll, scrub | ✅  |
| 094 | vault_tailwind_class_playground | Tailwind Component Remixer | Rimescolatore di componenti Tailwind | click | ✅  |
| 095 | vault_hover_underline | Hover Underline | Sottolineature all'hover | hover | ⚠️ Su touch le sottolineature partono al tap e sulla voce attiva. |
| 096 | vault_image_clip_reveal | Image Clip Reveal | Rivelazione d'immagine a poligono | scroll | ✅  |
| 097 | vault_parallax_hero | Parallax Hero | Hero in parallasse | scroll, pin, scrub | ✅  |
| 098 | vault_typewriter_text | Typewriter Text | Macchina da scrivere | loop | ✅  |
| 099 | vault_scroll_progress | Scroll Progress Indicator | Indicatore di lettura | scroll | ✅  |
| 100 | vault_3d_card_flip | 3D Card Flip Gallery | Galleria di carte che si girano in 3D | hover, click | ✅ Su touch la carta si gira al tap. |
| 101 | vault_css_scroll_reveal | CSS Scroll Reveal | Rivelazioni allo scroll in CSS | scroll | ✅ Solo CSS: nei browser senza animation-timeline il contenuto resta statico e leggibile. |
| 102 | vault_faq_disclosure_accordion | FAQ Accordion | Accordion FAQ | click | ✅  |
| 103 | vault_sliding_indicator_tabs | Animated Tabs | Tab con indicatore scorrevole | click | ✅  |
| 104 | vault_announcement_banner_bar | Announcement Bar | Barra annunci | click, loop | ✅  |
| 105 | vault_star_rating_input | Star Rating | Valutazione a stelle | hover, click | ✅  |
| 106 | vault_scrollspy_toc_rail | Scrollspy Table of Contents | Indice laterale con scrollspy | scroll, click | ✅  |
| 107 | vault_copy_to_clipboard_button | Copy to Clipboard Button | Bottone copia negli appunti | click | ✅  |
| 108 | vault_skeleton_to_content_reveal | Skeleton Loader | Da skeleton a contenuto | loop | ✅  |
| 109 | vault_step_progress_indicator | Progress Stepper | Indicatore di avanzamento a passi | click | ✅  |
| 110 | vault_ios_toggle_switch | iOS Toggle Switch | Interruttore stile iOS | click, drag | ✅  |
| 111 | vault_accordion_sidebar_nav | Collapsible Sidebar Menu | Menu laterale ad accordion | click | ✅  |
| 112 | vault_hamburger_fullscreen_menu | Fullscreen Hamburger Menu | Menu hamburger a tutto schermo | click | ✅  |

## Demo 113–137: scroll cinematico (rifatti da zero)

Venticinque effetti scritti da zero a partire dalla sola idea degli effetti in evidenza nella homepage di GSAP Vault:
nessun codice, testo o immagine loro (il loro codice è a pagamento e non è stato consultato). Le foto vengono dalle serie
MWG e `_media/`, copiate nella cartella di ogni demo. Quasi tutte sono sezioni fissate (pin + scrub) con introduzione e
chiusura, Lenis sincronizzato col ticker GSAP; 113, 126 e 128 usano three.js.

| # | Cartella | Cosa fa | Idea di partenza | Attivazione | Mobile |
|---|---|---|---|---|---|
| 113 | exploded_view_scroll | Esploso tecnico guidato dallo scroll | Exploded View Scroll | scroll, pin, scrub | ✅ Scroll nativo col dito; le etichette si stringono ai lati del prodotto. |
| 114 | laptop_screen_scroll | Il portatile si apre e lo schermo diventa la pagina | Laptop Screen Scroll | scroll, pin, scrub | ✅ Scroll nativo col dito; in verticale lo schermo si ingrandisce fino a coprire la finestra e il sito è impaginato per la larghezza del telefono. |
| 115 | receipt_printer_scroll | Stampante termica che emette uno scontrino con lo scroll | Receipt Printer Scroll | scroll, pin, scrub | ✅ Scroll nativo col dito; la scena si ridimensiona sulla larghezza del telefono. |
| 116 | ring_align_zoom | Anelli che si riallineano a scatti e aprono la foto | Ring Align Zoom | scroll, pin, scrub | ✅ Scroll nativo col dito; il quadrante si adatta alla larghezza del telefono. |
| 117 | postcard_flip_zoom | Cartolina che si scrive, si gira e diventa tutto schermo | Postcard Flip Zoom | scroll, pin, scrub | ✅ Scroll nativo col dito; in verticale la cartolina è impaginata in verticale e la foto si ritaglia sul formato del telefono. |
| 118 | keyhole_scroll_zoom | Zoom nel buco della serratura | Keyhole Zoom | scroll, pin, scrub, touch | ✅ Su touch resta lo scroll nativo con scrub leggermente smorzato; la porta riempie la larghezza dello schermo in verticale. |
| 119 | nested_scroll_zoom | Zoom dentro immagini annidate | Nested Scroll Zoom | scroll, pin, scrub, touch | ⚠️ Su schermo verticale le aperture diventano verticali, più grandi e più vicine al centro; scroll nativo con scrub smorzato. |
| 120 | letterbox_scroll_reveal | Inquadratura che si apre dalle bande nere | Letterbox Scroll Reveal | scroll, pin, scrub, touch | ✅ In verticale la foto riempie l'altezza e il titolo resta su due righe; scroll nativo con scrub smorzato. |
| 121 | arch_window_reveal | Finestre ad arco che aprono la vista | Arch Window Reveal | scroll, pin, scrub, touch | ⚠️ Sotto i 700 px di larghezza le finestre sono quattro, più strette e slanciate; scroll nativo con scrub smorzato. |
| 122 | last_word_zoom | Zoom dentro l'ultima parola | Last Word Zoom | scroll, pin, scrub, touch | ✅ In verticale la frase va su più righe con corpo ridotto e l'ultima parola resta su una riga sua; scroll nativo con scrub smorzato. |
| 123 | photo_reel_zoom | Flipbook di ritratti che cresce a tutto schermo | Photo Reel Zoom | scroll, pin, scrub | ✅ Con lo scroll nativo il pin regge; in verticale le foto riempiono lo schermo in cover e il riquadro iniziale resta 3:4. |
| 124 | image_tile_assemble | Tessere che ricompongono una foto | Image Tile Assemble | scroll, pin, scrub | ⚠️ In verticale la griglia diventa 4×6 e l'anello di partenza si allunga in altezza; lo scroll nativo guida il pin. |
| 125 | floor_to_wall_zoom | Stampa che si alza dal pavimento fino allo schermo | Floor to Wall Zoom | scroll, pin, scrub | ✅ In verticale la stampa ha le proporzioni dello schermo e parte più grande sul pavimento; il titolo della parete si ingrandisce. Lo scroll nativo guida il pin. |
| 126 | dolly_zoom_scroll | Effetto vertigine guidato dallo scroll | Dolly Zoom | scroll, pin, scrub | ⚠️ In verticale l'altezza inquadrata cresce perché il ritratto stia nella larghezza; lo scroll nativo guida il pin. |
| 127 | breakout_zoom | Oggetto scontornato che sfonda la cornice | Cut-out Breakout Zoom | scroll, pin, scrub | ⚠️ In verticale la scheda è più stretta perché il titolo resti leggibile ai lati, e il messaggio finale va in alto sopra la lampada. |
| 128 | rosette_scenes | Scene che si aprono in un rosone a spirografo | Pinwheel Scenes | scroll, pin, scrub, touch | ✅ Lo scroll nativo col dito guida lo scrub; in verticale le foto sono ritagliate sul soggetto con un punto focale per scena. |
| 129 | liquid_wipe_scenes | Scene che salgono dietro un bordo liquido | Liquid Wipe Scenes | scroll, pin, scrub, touch | ✅ Con lo scroll nativo del dito il bordo reagisce allo stesso modo; in verticale le foto sono ritagliate su un punto focale per scena. |
| 130 | panel_to_panorama | Pannelli verticali che diventano panorami | Image Transition Slider | scroll, pin, scrub, touch | ✅ Su schermi stretti il pannello è più largo in proporzione e le due parole del titolo vanno su due righe, poi si separano verso i margini opposti. |
| 131 | scroll_hotspot_tour | Tour a tappe su una mappa guidato dallo scroll | Scroll Hotspot Tour | scroll, pin, scrub, click, touch | ⚠️ Su schermi stretti la cronologia diventa una barra di numeri in alto (tappabili) e la scheda scende in basso; la linea guida parte dal numero attivo. |
| 132 | image_reveal_kit | Kit di rivelazioni foto allo scroll | Image and Video Reveal Kit | scroll, scrub, touch | ✅ Su schermi stretti le foto vanno in colonna singola; le rivelazioni seguono lo scroll nativo, ammorbidite con quickTo. |
| 133 | smart_sticky_header | Header che cambia forma con lo scroll | Smart Sticky Header | scroll, click, touch | ⚠️ Su schermi stretti la barra mostra solo logo e bottone Menu (pannello a discesa); l'isola si adatta alla larghezza e un tocco riporta in cima. |
| 134 | stained_glass_light | Luce colorata di una vetrata sulla pagina | Stained Glass Window Light Effect | scroll, scrub | ⚠️ Su schermi stretti la vetrata apre la pagina e la luce si accende quando il testo arriva sotto di lei; la proiezione è più larga e meno inclinata. |
| 135 | word_reel_headline | Titolo a rulli di parole | Slot Reel Headline | click, drag, touch | ✅ I rulli si impilano uno per riga; si trascinano col dito in verticale e il bottone Gira funziona al tocco. |
| 136 | stamp_press_headline | Timbro di gomma che lascia l'impronta | Stamp Press Headline | scroll, click, mouse, touch | ⚠️ Su touch il timbro riposa sotto al foglio e, al tocco, vola sul punto toccato e preme; il primo colpo parte da solo all'ingresso del foglio. |
| 137 | inline_image_headline | Foto a pillola che cresce dentro al titolo | Inline Image Headline | scroll, pin, scrub | ✅ Su schermi stretti il titolo va su più righe e le parole vengono spinte secondo la riga in cui cadono; lo scroll nativo guida il pin. |

Nel porting: le demo con script classici racchiudono il codice in una funzione (o in un blocco) per i globali corti di `lenis.min.js`.

Nel porting delle demo three.js nel sito: lo stage del motore (`_shared/engine/`) fornisce già renderer e loop,
quindi si porta la scena/shader, non il setup. Nei file JS classici (non moduli) racchiudi il codice in una
funzione: `lenis.min.js` dichiara globali con nomi corti (`W`, `z`…) e un `let W` di primo livello va in conflitto.

## Demo 138–149: prodotto in scena (rifatti da zero)

Dodici effetti scritti da zero dall'analisi di un sito vetrina di prodotto in `docs/RIFERIMENTI-ORYZO.md` (colonna «Rif.»):
solo la descrizione della meccanica, nessun codice, testo, modello o immagine del sito. Prodotti e marchi sono di fantasia
(lampade, ceramiche, pane, carta); le foto vengono dalle serie MWG e `_media/`, copiate nella cartella di ogni demo.

| # | Cartella | Cosa fa | Rif. · effetto | Attivazione | Mobile |
|---|---|---|---|---|---|
| 138 | wearable_frame_gallery | Galleria che scorre dietro una cornice ferma | O4 · Galleria «indossabile» | scroll, pin, click, touch | ⚠️ Cornice più alta e una sola striscia di miniature sotto, centrata sulla foto corrente; lo scroll nativo guida il pin e «Invia» funziona al tocco. |
| 139 | powers_of_ten_zoom | Discesa continua dal tavolo al microscopio | O9 · Zoom fino al microscopio | scroll, pin, scrub | ⚠️ Lo scroll nativo col dito guida lo zoom; in verticale il campo si misura sul lato corto, la scheda sale in alto e il righello si stringe sul bordo destro. |
| 140 | material_split_title | La corteccia si spacca e accende il titolo | O10 · La corteccia si spacca e accende il titolo | scroll, pin, scrub | ⚠️ Lo scroll nativo guida la scena; la grana della corteccia si adatta alla larghezza e le tre schede si impilano una sopra l'altra invece di stare affiancate. |
| 141 | blueprint_curve_to_logo | Dal quadrato al cerchio, poi al marchio inciso | O7 · Dal quadrato al cerchio, poi al logo | scroll, pin, scrub | ⚠️ Su schermi stretti il testo della fase sta in alto e la tavola sotto, a tutta larghezza; lo scroll nativo col dito guida la sequenza. |
| 142 | unclip_panel_strip | Striscia di pannelli che si apre e scorre di lato | O13 · Striscia orizzontale di pannelli | scroll, pin, scrub | ⚠️ Un pannello per schermo: lo scroll verticale nativo diventa orizzontale e uno snap morbido (nel verso dello scroll) aggancia ogni pannello. |
| 143 | thermal_vision_slider | Cursore tra vista normale e visione termica | O6 · Visione termica con cursore | scroll, pin, drag, touch | ✅ Il cursore si trascina col dito in orizzontale su tutta la scena (lo scroll verticale resta libero); in verticale la camera si allontana per tenere in quadro tazza e lattiera. |
| 144 | cover_to_scene_dive | Copertina di rivista che diventa una scena 3D | O5 · Copertina di rivista che diventa scena | scroll, pin, scrub, mouse | ✅ Scroll nativo col dito; la copertina occupa quasi tutta la larghezza, un sommario in meno e a fine corsa la tazza sale per lasciare spazio alla didascalia. La parallasse del mouse su touch è disattivata. |
| 145 | rainbow_edge_glow | Alone iridescente che pulsa lungo i bordi dello schermo | O2 · Mano 3D con bordo arcobaleno | scroll, click, touch, loop | ✅ Su touch le domande si scelgono con un tocco e un tocco libero sulla scena fa partire l'onda; l'alone segue gli angoli arrotondati del telefono. |
| 146 | object_through_title | Oggetto 3D che attraversa il titolo | O3 · Il prodotto attraversa il titolo | scroll, pin, scrub, mouse, touch | ⚠️ Su touch la lampada oscilla da sola al posto della parallasse del mouse; il titolo si adatta alla larghezza e le righe si aprono meno, così la lampada passa comunque fra le lettere. |
| 147 | stack_chooser_3d | Configuratore con pila 3D | O14 · Scegli il tuo modello | scroll, click, touch | ✅ Pillole e intestazioni della tabella si toccano col dito (aree da 44 px); senza interazione parte da sola la sequenza 1 → 2 → 3. Il piatto occupa più larghezza e la pila sale dentro il titolo. |
| 148 | letter_flip_hover | Lettere che girano al passaggio | T1 · Lettere che girano al passaggio | hover, mouse, click, touch, loop | ⚠️ Al tocco la voce fa il giro partendo dalla lettera sotto il dito e resta evidenziata con la sua nota; i pulsanti fanno il giro completo su e giù. All'apertura un autoplay fa girare alcune voci finché non si interagisce. |
| 149 | fluid_cursor_paint | Pennello fluido sotto il cursore | T2 · Pennello fluido sotto il cursore | mouse, touch, loop | ✅ Il dito dipinge come il mouse (la pagina non scorre sotto il dito); in verticale la foto sta in alto e il testo sotto. Senza tocchi riparte la traiettoria automatica. |

## Demo 150–162: su richiesta

Effetti rifatti da zero su indicazione del committente a partire da un sito di riferimento: codice nostro, immagine
generata con Higgsfield. Per usarlo in un sito basta sostituire la foto con quella del prodotto **su fondo piatto e uniforme**
(il fondo viene riconosciuto dagli angoli e scontornato).

Le 151–162 ("carte in scena") usano le stesse nove foto dell'Atelier Ardesia: per un sito vero si sostituisce
l'atlas delle carte con le foto del brand (stesso formato 3:4) e si riscrivono i testi. Le demo WebGL partono anche
senza GPU vera (qualità ridotta) e hanno un ripiego statico con la classe `.senza-webgl`.

| # | Cartella | Cosa fa | Riferimento | Attivazione | Mobile |
|---|---|---|---|---|---|
| 150 | liquid_particle_hero | Scultura che si scioglie in granelli al passaggio del cursore | — · hero a particelle liquide di un sito studio indicato dal committente | mouse, touch, loop | ⚠️ Col dito si trascina in orizzontale (lo scroll verticale resta libero); finché nessuno tocca, un giro dimostrativo attraversa la scultura ogni pochi secondi. |
| 151 | card_vortex_to_wall | Carte in vortice che diventano un cilindro, poi una parete che si sgretola | P1+P2 · Vortice di carte che diventa un cilindro · Il cilindro si srotola in una parete inclinata | loop, scroll, pin, scrub, mouse | ⚠️ Titoli sopra e sotto il cilindro, parete nella metà alta e testo in basso; senza mouse le carte oscillano da sole. Con WebGL software parte comunque (meno carte se i fotogrammi sono lenti), senza WebGL mostra le nove foto ferme. |
| 152 | layout_morph_list | Elenco che cambia la disposizione delle carte | P3 · Elenco che cambia la disposizione delle carte | scroll, pin, scrub, click, touch, loop | ⚠️ Le voci diventano un elenco compatto in alto e le carte stanno nel riquadro sotto; lo scroll nativo col dito guida i passaggi e il tap su una voce ci porta. Con WebGL lento il campo usa meno carte. |
| 153 | lens_distort_modes | Mosaico di foto con tre lenti: bagliore, prisma, curva | P7 · Distorci tutto: Flare, Prism, Bend | scroll, pin, click, drag, mouse, touch | ⚠️ Mosaico in due colonne verticali, distorsioni un po' più leggere e centro della lente che deriva da solo; pillole e cursore si usano col dito, lo scroll nativo cambia la lente. |
| 154 | screen_bend_dive | Lo schermo si piega a barile e diventa la sezione seguente | P6 · Lo schermo si piega e si tuffa | scroll, pin, scrub | ✅ Scroll nativo col dito: la frase sta sopra il riquadro (in 4:3) e il tuffo riempie lo schermo verticale, con la foto ritagliata in verticale. |
| 155 | aspect_frame_morph | Cornice che cambia formato allo scroll | P10 · Cornice che cambia formato | scroll, pin, click, mouse, touch | ✅ Su schermo stretto titolo in alto, cornice al centro e pillole sotto; un tocco su un formato porta lo scroll a quel formato. Senza mouse la spirale oscilla da sola. |
| 156 | card_stack_through_sentence | Mazzo di carte che attraversa la frase | P4 · Mazzo di carte che attraversa la frase | scroll, pin, scrub, touch | ✅ Lo scroll nativo col dito guida frase e mazzo; carte e riga più piccole, il ventaglio si apre un po' meno. |
| 157 | phone_fly_in_follow | Telefono 3D che arriva di taglio e segue il puntatore | P9 · Telefono 3D che arriva e segue il mouse | scroll, pin, scrub, mouse, touch | ⚠️ Su touch niente inseguimento del dito: il telefono oscilla da solo con la stessa molla (nessun giroscopio, nessun permesso); testo in alto e indice delle schermate in basso. |
| 158 | scripted_cursor_chat | Chat a copione con un cursore finto che usa l'editor | P8 · Chat dell'assistente che usa l'editor | scroll, pin, scrub, click | ⚠️ Chat sopra ed editor sotto, miniature in una fila, cursore più piccolo con l'etichetta che passa a sinistra vicino al bordo; lo scroll nativo fa avanzare il copione. |
| 159 | steps_recolor_panel | Quattro passi che rifanno una locandina nell'editor | P5 · Passi che ricolorano il pannello | scroll, pin, scrub, click | ⚠️ Editor sopra e passi sotto in un elenco compatto (si legge solo la descrizione del passo attivo); la locandina lascia spazio alla tavolozza e nel collage si centra e si rimpicciolisce per restare nella tela. |
| 160 | card_rain_cta | Pioggia di carte intorno all'invito finale | P11 · Pioggia di carte intorno all'invito finale | scroll, mouse, touch, loop | ✅ Il dito scosta le carte come il mouse (anche mentre si scorre); senza input il campo deriva piano. Carte più piccole sopra e sotto il blocco di testo; senza WebGL restano otto foto ferme intorno all'invito. |
| 161 | bracket_word_marquee | Parola tra parentesi che scorre come un nastro | P12 · Parola tra parentesi che scorre | loop, scroll, hover, touch | ⚠️ Titoli più piccoli su più righe; la variante che si ferma col mouse si ferma e riparte al tocco. Scroll nativo per la variante legata alla velocità. |
| 162 | overscroll_open_panel | Footer che, scorrendo oltre il fondo, apre l'app | P14 · Footer che apre l'app | scroll, pin, scrub, click | ✅ Con lo scroll nativo il pannello sale allo stesso modo; sul telefono l'app mostra due colonne di carte e nasconde barra laterale e ricerca. |

## Come portare un effetto in un sito

1. **Scegli** l'effetto in base al concept (README del progetto) e annotalo nello storyboard.
2. **Copia la logica** di `assets/script.js` nel `main.js` del sito:
   - `gsap` e `ScrollTrigger` arrivano da `./_shared/engine/core.js` (stessa versione 3.12.5): non ricaricarli;
   - **togli l'inizializzazione di Lenis** dell'esempio: lo smooth scroll lo gestisce già `smoothScroll()` del motore
     (due istanze di Lenis = scroll a scatti);
   - rinomina i selettori `.mwg_effectNNN` con classi del sito, così più effetti convivono senza conflitti;
   - se l'esempio aspetta `document.fonts.ready`, mantienilo (le misure del testo dipendono dal font).
3. **Copia lo stile** necessario da `assets/style.css` nello `style.css` del sito e adattalo a palette e font del brand.
4. **Plugin extra**: niente CDN. Sono in `shared/vendor/gsap-plugins/` (dopo `sync-shared` in `_shared/vendor/gsap-plugins/`):
   `Observer`, `CustomEase`, `InertiaPlugin`. Caricali con `<script defer>` dopo `ScrollTrigger.min.js` e prima di `main.js`,
   poi `gsap.registerPlugin(Observer)` (o il plugin usato) nel `main.js`.
5. **Media**: sostituisci le immagini dell'esempio con quelle del brand (`sites/<slug>/media/`), stesse proporzioni.
6. **Mobile**: per gli effetti ⚠️ prevedi una variante touch (versione a scroll, autoplay lento o statica curata) e
   verifica la fluidità su mobile come richiesto da `docs/PROMPT-BASE.md`.
7. **Fluidità** (`docs/BRIEF.md` §12.1): anima solo `transform` e `opacity`. Il 038 anima `width`: nel sito usa `scaleX`.
   Più effetti pinnati nella stessa pagina: crea i pin nell'ordine della pagina e chiama `ScrollTrigger.refresh()` a fine setup.
