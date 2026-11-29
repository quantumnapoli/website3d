# Libreria effetti GSAP (51 esempi pronti)

Effetti di riferimento forniti dal committente (serie "MWG"), uno per cartella: `index.html` + `assets/style.css`
+ `assets/script.js` + `assets/medias/`. Ogni cartella si apre da sola nel browser (carica GSAP 3.12.5 da CDN).

**Sono riferimenti, non componenti da linkare**: si studiano qui e si riscrivono dentro il sito
(`sites/<slug>/main.js` e `style.css`), con i media del brand. Nessun sito deve puntare a `docs/gsap/`.
Prima di scegliere, si apre l'esempio in locale per vederlo dal vivo:

```bash
python3 -m http.server 8080 -d docs/gsap   # poi http://localhost:8080/<cartella>/
```

## Catalogo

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
