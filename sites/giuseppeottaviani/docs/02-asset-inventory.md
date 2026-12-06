# 02 — Inventario degli asset

Tutti gli asset grafici sono **ufficiali**: caricati sul sito dell'artista o miniature del suo canale YouTube. Nessun volto generato, nessuna foto di repertorio. Copie in `public/assets/official/`, ritagliate solo per togliere scritte sovrapposte (mai ritoccate).

| File | Origine | Uso |
|---|---|---|
| go-logo-outlines.png | giuseppeottaviani.com/wp-content/uploads/2025/08/Logo-outlines.png | logo, ovunque |
| go-live-2-logo-official.webp | /uploads/2015/12/GO_LIVE_2.0_Logo-05.jpg | identità Live 2.0 |
| portrait-2026.webp | /uploads/2025/10/titleimage2026.webp (solo la foto) | Bio, hero mobile |
| portrait-horizons-studio.webp | YouTube 366LmohcuRI | Bio |
| stage-official-hero.webp | /uploads/2025/10/GO_Landing-Page-Design_Homepage-scaled-2026-new.webp | hero (strato fotografico) |
| ottagon-dreamstate-stage.webp | YouTube PYeruCZ3k6I (OTTAGON live at Dreamstate Europe, 12/04/2025) | **match-cut** cap. 05 |
| ottagon-bolsena.webp | YouTube 0Nj0NA-7pCE (OTTAGON sunrise set, Lake Bolsena) | OTTAGON |
| eight-artwork-frame.webp | YouTube 0OChRzVhnj4 (OUT NOW OTTAGON – EIGHT) | Eight |
| ottagon-azzurro-ep.webp | /uploads/2026/05/ottoganlatestalbum.png | Music |
| soundboy.webp | /uploads/2026/10/soundboy.png | Music |
| alma.webp | /uploads/2016/08/Alma-Album-Cover-400X400.jpg | Music |
| magenta-remix-pack.webp | /uploads/2013/07/GO_Magenta_Single_Magenta_REMIX-Pack_AW-02.jpg | Music |
| yt-*.webp | miniature ufficiali del canale (ID nel nome in `src/data/content.ts`) | Media, Live, Music |
| studio-walkthrough.webp | YouTube HooNE1bnQyA (studio walkthrough) | Masterclass |

Testi e dati: `src/data/archive.generated.json` (116 uscite, generato dalle news ufficiali: data della news, titolo, etichetta, link d'ascolto), `src/data/content.ts` (scritto a mano, ogni voce ha la sua fonte).

## Mancano (da chiedere al management)
- Foto stampa ad alta risoluzione (le migliori disponibili sono miniature 1280×720 e un ritratto di 963 px).
- Modello CAD del palco OTTAGON: la ricostruzione 3D è **dichiaratamente artistica**.
- Stem o tracce autorizzate per lo Studio: oggi suona materiale originale neutro, dichiarato.
- Date future del tour in un formato leggibile (oggi solo Bandsintown e una locandina).
- Qualunque materiale su Live 3.0.
- Licenza d'uso dei caratteri ufficiali, se esistono.
