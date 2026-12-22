# Ciciolìo — CALDO DI FORNO

Sito Vol. 01 per un marchio reale (www.ciciolio.it). Concept, scene, testi verificati del brand e asset
sono in [`STORYBOARD.md`](STORYBOARD.md); il concept di partenza è la riga 03 di `docs/CONCEPTS.md`.
Nessun dato del brand inventato: valgono solo i testi elencati nello storyboard.

- **Brand**: Ciciolìo, chiosco e cucina, Bologna
- **Settore** (`sector` in `sites.json`): food
- **Online**: https://ciciolio-3d-concept.netlify.app/

## Richieste del committente

### Intro: il video deve essere il protagonista (dicembre 2026)

Richiesta testuale:

> https://ciciolio-3d-concept.netlify.app/
> Qui ancora l'intro fa un po' cagare, quindi dovresti farlo risaltare in qualche modo. C'è il video, deve essere il video, poi dopo ci aggiungi il logo e tutto il resto. Oppure lo metti in basso e poi dopo diventa più grande. Vedi tu.

**Diagnosi.** Il video dell'hero (`media/hero.mp4`, farina nel fascio di luce che poi sbuffa) restava fermo sul
primo fotogramma finché non si scorreva. Sopra aveva un velo nero al 45%, una vignettatura scura su tutti i bordi,
la farina 3D a piena densità e il logo grande al centro. Il risultato era un fondo scuro e quasi immobile, con il
logo come unico soggetto. Il loader (mascotte + barra su fondo pieno) non mostrava nulla del video.

**Scelta: B (finestra in basso che si apre), seguita da A (testi che entrano dopo, ai margini).** La B dà subito
l'effetto "wow" e fa da loader: il caricamento non è una schermata vuota ma il video stesso. Dopo l'apertura vale
la A: per qualche istante c'è solo il video, poi entrano logo e resto.

1. **Caricamento = finestra.** Al primo paint c'è una finestra arrotondata in basso al centro (16:9 su desktop,
   4:5 su mobile) che ritaglia il mucchio di farina del video. Mostra il poster, che ora è il **primo fotogramma
   esatto** di `hero.mp4` (1280×720, rigenerato con ffmpeg, prima era 1920×1080 ricampionato). La parte non
   ancora caricata è velata, quella caricata si accende dal basso. Il progresso è quello reale: secondi di video
   in buffer su 5 s (`canplaythrough` = 100%), calcolati da uno script inline che parte prima dei moduli.
   Sopra la finestra ci sono "Si accende il forno" e la percentuale, sotto una barra sottile. Il vecchio loader
   a tutto schermo è stato rimosso. Fondo `#0c1511` inline, quindi niente flash bianco.
2. **Apertura.** Quando video e scena 3D sono pronti, il video parte (muted, playsinline) e la finestra si apre
   a tutto schermo in 2,1 s (`clip-path: inset(… round …)` guidato da `--o`, expo.inOut). Gli angoli si
   raddrizzano e lo zoom arretra da 1,3 a 1,08, quindi dal mucchio si scopre il fascio di luce.
3. **Il soffio.** Quando nel video la farina sbuffa (circa 2,2 s), esplode anche la farina 3D. Sull'hero ora è
   più rada (45% della densità, cresce allo scroll) e lascia libera l'area dei testi.
4. **Poi il resto.** Entrano in sequenza: occhiello con tracking che si chiude, logo con mask reveal da sinistra,
   titolo "Hai già provato Ciciolìo?" lettera per lettera, nav e CTA "Vieni al chiosco" dall'alto, termometro e
   "Scorri". I testi sono compatti in basso a sinistra, "Scorri" in basso a destra. Lo scrim scuro c'è solo dove
   servono i testi (angolo in basso a sinistra e fascia della nav) e il velo generale passa da 0,45 a 0,12.
5. **Fermo immagine.** Il video rallenta (playbackRate 1 → 0,07) e si ferma sul soffio formato (circa 3,8 s).
   Lo scrub allo scroll riparte **da quel fotogramma** e arriva alla fine della clip, quindi non ci sono salti.
   Se si scorre durante l'intro, l'intro salta alla fine e lo scrub riparte dal fotogramma corrente.

Casi limite:
- **Autoplay negato** (es. risparmio energetico su iOS): la stessa corsa viene fatta con dei seek. La clip è
  tutta intra.
- **prefers-reduced-motion**: niente apertura né riproduzione. Finestra già a tutto schermo, fotogramma del soffio
  e testi in dissolvenza.
- **Senza JS**: video e testi restano visibili, perché gli stati nascosti dipendono dalla classe `js-intro`.
- **Mobile**: il video 16:9 è ritagliato al centro, perché non esiste una versione verticale. Su mobile "Scorri"
  resta senza la seconda riga per non finire sotto il pulsante audio, e la CTA in nav passa a 11 px.

Scroll dell'hero (parole FARINA / ACQUA / TEMPO, condensazione nell'impasto) e sezioni successive: invariati.
`thumb.jpg` e `preview.mp4` non mostrano l'hero, quindi non sono stati rifatti.

**Verifica.** `node scripts/test-sites.mjs --only=ciciolio`: PASS (desktop e mobile, nessun errore JS).
Registrazioni Playwright, desktop 1440×900 e iPhone 13 (un fotogramma ogni 0,3 s da 0 a 5 s, più gli scroll
dell'hero): nessun frame bianco o nero. Il video si vede dal primo paint e i testi sono leggibili sugli scrim.
Testati anche movimento ridotto e scroll durante l'intro.

## Musica (Envato Elements)

- Traccia: **Feel Good** di SFmusic, Envato Elements, licenza di progetto «Ciciolio concept» (ID `e65b062c-9b64-409d-9606-713dd06abbd4`).
- `media/music.mp3`: loop senza giunture (coda sfumata nell'inizio), volume 0.16 (`data-volume`), `data-loop` pari alla durata del loop.
- Sostituisce il vecchio loop sintetico condiviso; non vanno usate tracce generate con l'AI.
