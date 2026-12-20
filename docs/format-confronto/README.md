# Format "Come dovrebbe presentarsi" — confronto siti di settore vs concept 3D

Idea: si visitano i siti di alcuni brand noti di un settore, si nota che seguono quasi tutti lo stesso schema
(foto grande, titolo, pulsante, slider, griglia di prodotti) e si mostra con un nostro concept come potrebbe presentarsi
lo stesso prodotto. Video da 1:30–2:00 con voce fuori campo (ElevenLabs, voce "Guglielmo new") e post con i brand taggati.

Regole del format:
- nell'audio **nessun brand viene nominato o criticato singolarmente**: si parla dello schema ricorrente, con rispetto
  (i siti funzionano, il prodotto è curato). I brand si taggano nel post, non si deridono nel video;
- si dice solo ciò che è stato verificato sui siti (vedi sotto); niente dati inventati sui brand;
- i nostri siti sono dichiarati come **concept con brand di fantasia**.

## Siti visionati (20/12/2026, homepage desktop 1440×900)

Rilevazione automatica (Playwright) più screenshot. In nessuno c'è un canvas WebGL o un modello 3D del prodotto.

| Settore | Sito | Cosa si vede |
|---|---|---|
| Orologi | kienzle.it | hero a slider (Swiper/Owl), popup newsletter all'apertura, griglia collezioni |
| Orologi | as-watches.com | un video in apertura, poche immagini |
| Orologi | allemanotime.it | foto di gruppo degli orologi + titolo + "Scopri", 3 video, animazioni AOS |
| Orologi | capitalorologi.com | **non valutato**: Cloudflare blocca l'accesso automatico |
| Orologi | gaw-gruppoarditowatches.com | **non valutato**: la pagina risultava vuota |
| Bici | ciclicasadei.it | titolo + catalogo, immagini non caricate nella rilevazione |
| Bici | pennarola.com | hero con foto e due pulsanti, carosello Owl |
| Bici | doniselli.it | slider (RevSlider/Slick) con foto storica, video YouTube incorporato |
| Bici | lombardobikes.com | foto lifestyle a tutta larghezza con titolo e pulsante, slider |
| Bici | simoncinitelaibiciclette.it | slider (RevSlider/Owl) con foto del telaio, titolo e pulsante |
| Bici | grupposchiano.it | foto lifestyle con titolo e pulsante, slider Swiper |

## Testi della voce fuori campo

- `orologi.txt` → `orologi.mp3` (concept CALIBRO, https://calibro-flat-depth-concept.netlify.app/)
- `biciclette.txt` → `biciclette.mp3` (concept VALICO, https://valico-flat-depth-concept.netlify.app/)
