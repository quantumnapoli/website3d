# STORYBOARD — Evan Caffè · THE COFFEE MACHINE

## 1. Sequenza principale (15,1 s · 6 beat del committente)

Sequenza CGI = **rappresentazione cinematografica**: la torrefattrice non è l’impianto di Evan Caffè (vedi RESEARCH §4).
Montaggio: 3 clip MAGI-2 da 5 s (A → B → C) a keyframe condivisi, concatenate con dissolvenze di 0,24 s sui giunti
(`ffmpeg xfade`), poi convertite in sequenza WebP per `<ScrollSequence>`.

| Beat | Tempo | Progresso scroll | Clip | Contenuto | HUD |
|---|---|---|---|---|---|
| B01 Un pezzo nel buio | 0–1,5 s | 0,00–0,10 | A | la flangia dell’oblò (acciaio + 6 bulloni ottone) sospesa nel buio, due strip light verticali | “B01 / 06 · Componente 01”, righello segmento 1, timecode/frame |
| B02 Entrano in asse | 1,5–3,3 s | 0,10–0,22 | A | corpo tamburo, tramoggia, camino, termometro, pomello entrano e si agganciano | “Componenti 02–09”, quota verticale che si disegna a scatti |
| B03 La macchina si compone | 3,3–5 s | 0,22–0,34 | A | vasca di raffreddamento e basamento: macchina completa, frontale e simmetrica | “Assemblaggio” |
| B04 Dentro il dettaglio | 5–7,6 s | 0,34–0,50 | B | dolly in avanti verso l’oblò | “Attraversamento” |
| B05 Da crudo a cotto | 7,6–12,7 s | 0,50–0,84 | B → C | il tamburo si accende (bagliore ambra), chicchi in rotazione; scarico dei chicchi nella vasca | “In funzione” (frase del brand “Da crudo a cotto”) |
| B06 Il prodotto, reale | 12,7–15,1 s | 0,84–1,00 | C | la busta oro 250 g Evan (ricostruita da foto ufficiale) sulla vasca piena di chicchi, vapore | “Rivelazione” + **scheda con il packshot ufficiale** (Miscela Strong 250 g) che si aggancia con overshoot |

Pin: desktop `+=360%`, mobile `+=380%`, `scrub: 0.35`. Didascalie con otturatore `clip-path` a `steps(5)`.

## 2. Sezioni del sito e intervalli di scroll

| # | id | Tipo | Scroll | Momento |
|---|---|---|---|---|
| 01 | `#macchina` | pin + sequenza 181/151 fotogrammi | 360 % / 380 % | ★ Hero CGI con HUD sincronizzato |
| 02 | `#azienda` | flusso | — | titolo a serranda, foto ufficiale con parallasse, contatori a scatti (1995, Ø 38, 3 sistemi, 2 sedi), citazione |
| 03 | `#anatomia` | pin | 220 % (mobile 200 % con panoramica orizzontale) | ★ esploso CGI con 9 richiami numerati + chiusura serranda a 10 lamelle |
| 04 | `#formati` | pin (solo desktop) | 230 % | ★ apertura serranda + esploso dei 13 packshot ufficiali con overshoot, steli, parallasse a 3 profondità, cartiglio |
| 05 | `#catalogo` | flusso + filtri sticky | — | schede tecniche (28) filtrabili formato × sistema, riordino Flip, contatore a scatti |
| 06 | `#processo` | flusso | — | binario che si riempie con lo scroll (scrub), 5 step reali con fonte |
| 07 | `#aziende` | flusso | — | 3 moduli B2B con spie, contatti diretti |
| 08 | `#negozi` | flusso | — | 2 stazioni con spia “aperto ora” (ora di Roma) e orari |
| 09 | `#finale` | flusso | — | ante d’acciaio che si aprono (scrub, `steps(10)`) sul fotogramma finale CGI, CTA shop |

## 3. Prompt — immagini (Higgsfield `gpt_image_2_6_flare`, quality high, 2k)

**K1 · 16:9 (master)** — job `ec8c5606-deee-4105-a31a-b9e2353c4f4d`
> Photorealistic CGI, industrial luxury product photography. A pitch-black studio with a faint haze. In the exact center, perfectly frontal and perfectly symmetrical, stands a complete artisan coffee drum roaster, fully assembled and idle: a horizontal cylindrical drum housing in brushed stainless steel; on its front face a circular flange with a round thick borosilicate glass porthole ringed by six polished brass hex bolts; above it a conical bean hopper made of clear glass with a brushed steel collar and a brass slide valve; a slim polished steel chimney pipe rising vertically at the back; below and in front of the drum a wide round stainless-steel cooling tray with perforated floor and four radial stirring arms around a central brass hub; machined brass knobs and a small round analog thermometer dial with a blank face. The machine stands on a dark matte steel plinth. Lighting: only two thin vertical LED strip lights placed symmetrically left and right just outside the frame, producing razor-sharp vertical highlight lines along every curved steel surface and warm golden glints on the brass; subtle reflections on a black glossy floor. Color palette: graphite black, cold steel, warm brass gold. Camera: 50mm, eye level, centered, shallow haze, high detail, no people, no text, no logos, no labels, no writing anywhere.

Gli altri keyframe usano K1 come `image_references` (coerenza della macchina); K3 usa anche la **foto ufficiale della busta 250 g** (`media_import_url` → `2a231879-d453-4438-bbc4-269c061b7e3c`).

| Keyframe | Job id | Prompt (sintesi) |
|---|---|---|
| K0 16:9 — frame iniziale | `cebd1a8f-597c-49fd-955b-bcee5872069b` | stesso studio e strip light, la macchina non c’è: solo la flangia dell’oblò sospesa al centro, stessa posizione/scala |
| K2 16:9 | `f138624e-4f95-4bf3-9067-cdbd62e12a5d` | macro frontale dell’oblò, chicchi tostati che rotolano nel tamburo, bagliore ambra, fumo |
| K3 16:9 — frame finale | `22b4f100-baf5-4cfb-acb9-f3c6df57f70c` | camera bassa sulla vasca piena di chicchi, vapore; “the exact coffee bag from the second reference photo… same label, same colors, same round red and black emblem, same logo placement… unchanged” |
| Esploso tecnico 16:9 | `ea732cd8-6ecb-4b0f-bd40-1543bfbe2daa` | esploso assonometrico dei componenti su un asse, fondo nero, nessun testo/numero |
| K0 9:16 | `fd9eb795-4fd8-4738-be8c-b8cac33f001e` | come K0, composizione verticale |
| K1 9:16 | `2b22da77-a207-4a40-a097-5a7a3d93ae4b` | come K1, la macchina riempie il frame verticale |
| K2 9:16 | `7307f49b-a4a9-4d4a-859c-95a1878645a3` | come K2, oblò centrato nel frame verticale |
| K3 9:16 | `a583cea1-253b-40ab-aa6e-a42cd46ac8a3` | come K3, busta grande nella metà inferiore |

Controllo fedeltà (Read sui PNG): etichetta della busta leggibile e coerente (“Miscela di caffè torrefatto in grani”, medaglione “caffè EVAN”, “Tostatura artigianale”, “Peso netto 250 g”); nessun testo inventato sulla macchina. Nel sito la busta CGI è comunque affiancata, al B06, dal **packshot ufficiale** in una scheda HUD (compositing).

## 4. Prompt — video (Higgsfield `magi_2`, 1080p, 5 s, `generate_audio: false`, start_image + end_image)

| Clip | Formato | Job id | Start → End | Prompt (sintesi) |
|---|---|---|---|---|
| A — assemblaggio (B01–B03) | 16:9 | `8a175865-1b1e-4060-84a8-cc5bcc373c48` | K0 → K1 | “locked-off symmetrical camera with a very slow dolly back… one by one, precision machine parts glide in from the darkness and lock into place… with tight mechanical precision and a tiny settle… The coffee roaster assembles itself completely.” |
| A | 9:16 | `7842850e-ceea-4927-b459-03a751784427` | K0v → K1v | idem, verticale |
| B — attraversamento + accensione (B04–B05) | 16:9 | `98edb513-ec3d-4c23-addd-324d1f7d0f10` | K1 → K2 | “slow, perfectly centered dolly push-in toward the round brass-bolted glass porthole… the drum starts rotating, a warm amber glow ignites inside, … beans begin to tumble…” |
| B | 9:16 | `2fdf6830-80c0-4a5d-b9c4-e2e3c449a04d` | K1v → K2v | idem |
| C — scarico + rivelazione (B05–B06) | 16:9 | `b9d77228-e7d2-4ce9-b974-28252e1dd152` | K2 → K3 | “camera slowly pulls back and cranes down while the drum discharge opens and a cascade of… roasted coffee beans pours into the cooling tray… revealing a gold foil coffee bag… the bag label stays sharp and unchanged.” |
| C | 9:16 | `73f3b500-8ccf-4b5f-a226-15884c7fb337` | K2v → K3v | idem |

Scelta: clip B e C generate in parallelo partendo dai keyframe (non dall’ultimo fotogramma reale della clip precedente) per
tempi di render; i giunti sono stati verificati fotogramma per fotogramma e raccordati con dissolvenze di 0,24 s: nessuno stacco visibile.

**Mobile**: sequenza verticale **dedicata** (keyframe e clip 9:16), non un crop: il crop centrale del 16:9 tagliava tramoggia e vasca.

## 5. Asset prodotti

| File | Specifica |
|---|---|
| `public/seq/roaster/desktop/` | 181 fotogrammi WebP 1280×720 @12 fps, q72 — 8,3 MB |
| `public/seq/roaster/mobile/` | 151 fotogrammi WebP 640×1138 @10 fps, q56 — 7,0 MB |
| `public/media/cgi-esploso.webp`, `cgi-reveal(-v).webp`, `cgi-macchina(-v).webp` | still CGI (etichettati) |
| `public/portfolio/cover.webp/.jpg` (900×1125), `preview.mp4` (8 s, 595 KB), `logo.png` | portfolio |
| Sorgenti | `raw/coffee/evancaffe/gen/` (keyframe PNG, clip MP4, `roaster-169.mp4`, `roaster-916.mp4`) |

## 6. Crediti Higgsfield

| Voce | Quantità | Costo unitario (stima ufficiale `estimate_*`) | Totale |
|---|---|---|---|
| Keyframe/still `gpt_image_2_6_flare` high 2k | 9 | 2,25 | 20,25 |
| Clip `magi_2` 1080p 5 s | 6 | 12,5 | 75 |
| Import media (`media_import_url`, 41 file) | 41 | 0 | 0 |
| **Totale** | | | **≈ 95 crediti** (budget 300) |

Nessuna generazione ripetuta o scartata.
