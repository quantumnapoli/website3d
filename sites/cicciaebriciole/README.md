# Ciccia e Briciole — BRICIOLE

Sito Vol. 01 per un marchio reale (www.cicciaebriciole.com). Concept, scene, testi verificati del brand e asset
sono in [`STORYBOARD.md`](STORYBOARD.md); il concept di partenza è la riga 07 di `docs/CONCEPTS.md`.
Nessun dato del brand inventato: valgono solo i testi elencati nello storyboard.

- **Brand**: Ciccia e Briciole, burger corner, Firenze (dal 2015)
- **Settore** (`sector` in `sites.json`): food
- **Online**: https://cicciaebriciole-3d-concept.netlify.app/

## Richieste del committente

### Glitch del video "pieno → vuoto" (dicembre 2026)

Richiesta testuale:

> Allora, qui abbiamo ancora il problema del video che fa il glitch mentre diventa pieno e poi diventa vuoto.

**Diagnosi.** Il video è `media/torre.mp4` (scena 04 `#burger`): si apre con un cerchio che si allarga fino a
riempire lo schermo e il suo `currentTime` segue lo scroll (scrub tra il 64% e il 97% della sezione).
La codifica non c'entra: tutte e quattro le clip sono già tutte intra (un keyframe a ogni frame, niente B-frame),
i seek non producono frame neri e il poster coincideva con il primo frame. Il difetto è **dentro la clip generata**:
`scripts/check-video.sh` segnalava un SALTO a 1,83 s. I frame 0–43 mostrano il panino già completo (tutti gli
strati in colonna, "pieno"); al frame 44 c'è un taglio netto e il panino perde di colpo cappello e anelli di
cipolla ("vuoto"), poi gli strati ricadono e si ricompongono. Allo scroll il salto cadeva proprio mentre il
cerchio si allargava (p ≈ 0,74 della sezione), per questo si vedeva come un glitch "pieno → vuoto".
Misura con Playwright (scroll lento a 101 passi da p = 0,50 a 1,00, frame del `<video>` confrontato con i frame
del file sorgente): un salto di contenuto (frame sorgente 41 → 44, differenza 22 contro una mediana di 1,8 tra
frame consecutivi) su desktop 1440×900 e su iPhone 13, nessun frame nero, nessun frame fuori ordine allo scroll
a passi. La clip aveva inoltre un frame quasi duplicato ogni 24 (giunture della generazione: 47, 71, 95…).

**Correzione.** Nessun video nuovo: `torre.mp4` è stata rifilata con ffmpeg a partire dal frame 44 (il panino
esploso che si ricompone, cioè la storia k1 → k0 prevista dallo storyboard) togliendo i duplicati 47, 71 e 95.
Risultato: 101 frame, 4,2 s, 1280×720, H.264 High tutta intra (`-g 1 -bf 0`, crf 20, `+faststart`), 2,41 MB
(prima 2,49 MB). `torre-poster.jpg` è di nuovo il primo frame esatto della clip; `preview.mp4` (anteprima del
portfolio, 720×406) è rigenerata dalla clip corretta perché conteneva lo stesso salto. Codice invariato.
`check-video.sh` sulla nuova clip: nessun taglio, nessun salto, nessuna dissolvenza.

**Verifica (stesso protocollo, prima → dopo).** Salti di contenuto: 1 → 0 su desktop e su iPhone 13; frame neri
0 → 0; frame fuori ordine (scroll a passi) 0 → 0; scroll continuo avanti e indietro: fuori ordine 2 → 0 su
desktop, 0 → 0 su iPhone 13. I tempi di seek (decine di ms) dipendono dal carico della macchina di test
(Chromium headless con SwiftShader) e non sono confrontabili tra le due prove; con clip tutte intra il seek non
era comunque la causa. `scripts/test-sites.mjs --only=cicciaebriciole`: PASS.
