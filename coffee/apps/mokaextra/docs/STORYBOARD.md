# Storyboard — Moka Extra · The Velvet Experience

## 1. Sequenza principale «Velvet» (15,5 s) — sei beat del committente

Struttura: **3 clip MAGI-2 da 5 s concatenate a fotogrammi condivisi** (clip B parte dall'ultimo fotogramma reale di A, C dall'ultimo
di B; il primo fotogramma duplicato viene scartato in `ffmpeg concat`). Stessa catena in **16:9 (desktop)** e **9:16 (mobile, generata
in verticale, non ritagliata)**: la composizione centrata del sacchetto non sopravvive a un crop centrale 9:16 del 16:9.

| Beat | Tempo | Immagine | Clip | Overlay nel sito (scroll hero, pin +440% desktop / +320% mobile) |
|---|---|---|---|---|
| I | 0–1,8 s | Superficie di velluto oxblood a tutto schermo, luce radente | A | «I — Una superficie di velluto riempie lo sguardo.» (5–11%) |
| II | 1,8–3,4 s | Le pieghe respirano, la luce scorre sul pelo | A | «II — Il tessuto respira, lentamente.» (12–19%) |
| III | 3,4–5,2 s | Una goccia di espresso con orlo di crema scivola sulla cresta di una piega | A | «III — Una goccia di espresso attraversa la trama.» (20–30%) |
| IV | 5,2–8 s | La goccia affonda, il velluto si scioglie in un'onda di espresso e crema | B | «IV — La trama diventa materia liquida.» (31–47%) |
| V | 8–11 s | La camera segue il flusso; il liquido rientra nel velluto, le pieghe si sollevano come un sipario | B→C | «V — Lo sguardo segue il movimento.» (48–68%) |
| VI | 11–15,5 s | Il sacchetto Velvet emerge dal drappo, piccola pozza di espresso alla base | C | «VI — Velvet. Morbido e vellutato.» + CTA (74–100%) |

Chiusura in **compositing**: dall'86% dello scroll il packshot ufficiale scontornato (`pack-velvet.webp`) emerge con una maschera
dal basso esattamente sopra il sacchetto CGI dell'ultimo fotogramma (rettangolo misurato allineando l'etichetta: desktop
`x .3496 y .0708 w .2962 h .7932`, mobile `x .2273 y .3056 w .5503 h .4664`, ricalcolato su ogni resize con la stessa logica `cover`
del canvas). Etichetta «Packshot ufficiale Moka Extra». La sequenza viene ripresa a ritroso nel **Sipario** finale (il packaging torna
nel velluto mentre i teli si chiudono).

### Keyframe (GPT Image 2.6 Flare, `quality: high`, `resolution: 2k`)

| Id | Job id Higgsfield | Formato | Prompt (sintesi) |
|---|---|---|---|
| K0 desktop | `c49ba656-b61d-45c3-a94b-94c1aca2dabd` | 16:9 | velluto oxblood a tutto campo, pieghe diagonali come un sipario disteso, luce teatrale radente da sinistra, highlight oro tenue, ombre prugna mai nere, macro 100 mm, still-life di moda, nessun testo/logo/persona |
| K1 desktop | `782a31d3-65ec-4907-8ef0-1d1e9048495d` | 16:9 | stesso velluto; al centro una goccia di espresso lucida con orlo di crema nocciola che rotola sulla cresta di una piega |
| K2 desktop | `326398ff-3ab5-46e9-a758-2f3ec14a8e2d` | 16:9 | il drappo si scioglie: al centro un'onda scultorea di espresso con crema che segue le pieghe, velluto ai bordi |
| K3 desktop | `b5eef36a-e7b7-4689-b672-0f69b43f6472` | 16:9 | **the exact pouch from the reference photo** (image_reference = foto ufficiale Velvet, media `fd6116ab-7634-4f48-bfcc-3b292fdcf47f`), in piedi al centro, il velluto avvolge la base, pozza di espresso, rim light oro |
| K0–K3 mobile | `7c3401be-5ff9-4b73-ae56-9bc4ec7fd24b`, `bd1223c0-75a5-4237-883b-c8d46652c428`, `ede10a45-365e-45f2-bee2-a7b007791f35`, `aca7b5d0-255b-4cbf-be76-243c615a6d5a` | 9:16 | stessi prompt, composizione verticale |

Controllo di fedeltà (Read): etichetta di K3 corretta («VELVET / MISCELA DI CAFFÈ / TORREFATTO MACINATO / MORBIDO E VELLUTATO /
250 g / TORREFAZIONE ARTIGIANALE», logo nel bollo). **Frame iniziale** = K0, **frame finale** = K3 (+ compositing del packshot).

### Clip video (MAGI-2, 1080p, `generate_audio: false`, `start_image` + `end_image`)

| Clip | Job id | Formato | Start → End | Prompt (sintesi) |
|---|---|---|---|---|
| A desktop | `416aa5e4-e56b-4916-8f33-26931c602997` | 16:9, 5 s | K0 → K1 | il velluto respira, le pieghe ondeggiano, la luce scivola; una goccia di espresso entra e rotola sulla cresta; lenta spinta macro in avanti |
| B desktop | `e065ab11-07be-49eb-9fc7-f35171a09a1a` | 16:9, 5 s | ultimo fotogramma A (media `08623b1d-…`) → K2 | la goccia affonda, il velluto si scioglie in un'onda di espresso e crema; la camera segue il flusso |
| C desktop | `e8493962-8c82-4411-92fa-470cfceceba7` | 16:9, 5 s | ultimo fotogramma B (media `ad904cda-…`) → K3 | il flusso rientra nel velluto, le pieghe si alzano come un sipario, il sacchetto emerge al centro |
| A mobile | `440bfa0b-dd27-43e8-9fa1-cc5ef2505ccf` | 9:16, 5 s | K0m → K1m | come A |
| B mobile | `956d4384-c0c1-450a-8ccd-fa396220ad96` | 9:16, 5 s | ultimo fotogramma A (media `8f2865f4-…`) → K2m | come B, la camera scende |
| C mobile | `1eb5027f-632e-4366-9bdb-5b8593dd4e4b` | 9:16, 5 s | ultimo fotogramma B (media `72cdbcb8-…`) → K3m | come C |

Ottimizzazione: `make-seq.sh` → `public/seq/velvet/desktop` 155 fotogrammi 1280×720 @10 fps (QUALITY 68, 7,7 MB) e
`public/seq/velvet/mobile` 155 fotogrammi 540×960 @10 fps (QUALITY 66, 4,8 MB: il canvas del kit è limitato a DPR 1,5, quindi su 390 CSS px disegna ≈ 585 px — 540 px bastano e dimezzano decodifica e peso rispetto ai 720 px provati prima).

## 2. Asset secondari

| Asset | Job id | Uso |
|---|---|---|
| Lookbook L1 chicchi nella piega (4:5) | `93d08903-8e8a-4bc2-a8f3-aff7e943ea96` | Lookbook tavola II, drappo look IV |
| L2 espresso su velluto (4:5, tazza senza logo) | `5e58fc23-ca54-456e-9b5c-652cb3333d32` | Lookbook tavola III |
| L3 velluto zafferano con macinato (4:5) | `0d2adc88-f2bd-43d1-8b55-825c989eee33` | Lookbook tavola V, drappo look III |
| L4 velluto cacao + nastro di espresso su raso (4:5) | `f60ba1ae-a307-4f21-bbb1-5bbef652ec10` | start frame del video lookbook, drappo look II |
| Video lookbook (MAGI-2, 3:4, 6 s, solo start_image L4) | `92d7b88a-4e54-4640-957c-3487f87f805d` | `public/media/lookbook.mp4` all-intra 720 px, `<ScrubVideo>` sulla tavola IV |
| Scontorni (image_background_remover) | `2330d8bb…` tazzina, `eb6b693e…` moka, `db12dd3d…` bicchierino, `417a814e…` cappuccino, `e1e1ca28…` orzo, `3ebb1f42…` monodose, `80f47520…` Velvet, `6cc00f12…` Extra Blend, `e0aa7ccc…` Bio, `acebb3c8…` 100% Arabica, `bac4b928…` Super Bar, `2f0d6dea…` Oro, `a2d7fb6b…` Famiglia, `34e065c8…` Deca | packshot della trilogia, della collezione e degli accessori (foto ufficiali; ai sacchetti 1 kg tolto prima in locale il timbro grafico web) |
| Upscale Velvet (bytedance) | `e88bdfea-9406-4ced-bda1-ee0a0e924ed7` (+ scontorno `fe323819…`) | **scartato**: alterava «MORBIDO E VELLUTATO» in «MORBIDO & VELLUTATO» |
| Copertina portfolio | — | ultimo fotogramma di C mobile + packshot ufficiale composto sull'etichetta, 900×1125 |
| Anteprima portfolio | — | 8 s (7,4–15,4 s) della sequenza mobile, crop 4:5, 720×900, 0,9 MB |

## 3. Crediti Higgsfield

| Voce | Quantità | Crediti |
|---|---|---|
| GPT Image 2.6 Flare high 2k (quotazione 2,25 cr) | 12 | 27 |
| MAGI-2 1080p, 5 s (12,5 cr) | 6 | 75 |
| MAGI-2 1080p, 6 s (lookbook) | 1 | 15 |
| Upscale bytedance 2k (quotazione) | 1 | 2 |
| Background remover | 15 | non quotabile dallo strumento (stima ≤ 15) |
| **Totale** | | **≈ 119 + scontorni (≤ 134)** — budget 300 |

Il saldo dell'account è condiviso con gli altri 9 siti in lavorazione parallela e lo strumento `transactions` restituiva un errore di
schema: i totali sono calcolati dai preventivi ufficiali di `estimate_image_cost` / `estimate_video_cost` / `upscale get_cost`.

## 4. Sezioni del sito e intervalli di scroll

| Sezione | id | Regia scroll |
|---|---|---|
| I Velluto | `#velluto` | pin `+=440%` (mobile `+=320%`), scrub 0.8/0.4, sequenza 0→86%, beat I–VI, compositing 86–98% |
| II Atelier | `#atelier` | testi `expo.out` 1.8 s; foto con drappeggio a onda (clip-path 21 punti) e immagine che affonda (scale 1.2→1, scrub) |
| III Lookbook | `#lookbook` | desktop: pin orizzontale per tutta la larghezza del binario (≈ 4,4 schermi), parallax interno con `containerAnimation`, video scrubbato sulla tavola IV; mobile: impaginato verticale |
| IV Il nostro caffè | `#trilogia` | buste che emergono dal drappo (scrub 1.2, stagger, rotazioni minime), ombre che si allargano |
| V Collezione | `#collezione` | ogni look: arco di velluto con parallax, packshot che sale dalla piega (yPercent 22→−6), ombra ellittica |
| VI Rituale | `#rituale` | desktop (componente `Rituale.tsx`): pin `+=200%`, gli atti II e III salgono come teli sopra il precedente; mobile: atti impilati |
| VII Acquista | `#acquista` | rivelazioni testuali |
| VIII Sipario | `#sipario` | desktop: pin `+=140%`, sequenza a ritroso 100→70%, teli di velluto che si chiudono verso il monogramma |
