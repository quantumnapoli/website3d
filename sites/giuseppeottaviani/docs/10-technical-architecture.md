# 10 — Architettura tecnica

- **Next.js 15 (App Router) + TypeScript**, pagine statiche (SSG): tutto il contenuto è HTML indicizzabile.
- **three.js** (senza R3F): la scena è un oggetto imperativo con un ciclo solo; R3F aggiungerebbe una riconciliazione React a 60 fps senza vantaggi qui.
- **GSAP + ScrollTrigger**: orchestrazione, una timeline per capitolo che scrive in un unico oggetto `state` letto dal render loop.
- **Web Audio API**: motore con clock comune (scheduler lookahead 25 ms / 100 ms), 8 strati sintetizzati.

```
src/
  app/                      pagine (/, /giuseppe-ottaviani, /ottagon, /discography, /live, /tour, /media, /studio, /booking, /management, /masterclass)
  components/               Experience (motion controller: ScrollTrigger → scena, CSS vars), StudioApp, StudioPanel, SoundToggle, Header+menu, ...
  scene/
    SceneManager.ts         renderer, scena, luci, ciclo, resize, dispose
    CameraController.ts     interpolazione camera fra stati + parallasse mouse
    states.ts               gli stati dei capitoli (funzioni pure della posizione di scroll)
    OctagonInstrument.ts    gli 8 segmenti
    segment.ts              geometria del modulo
    frequency.ts            la frequenza
    architecture.ts         generatore parametrico (Studio)
    gallery.ts              architettura delle uscite (cap. 04)
    world.ts                mappa ottagonale (cap. 07)
    QualityManager.ts       DPR e ombre adattivi (FPS medio)
    capabilities.ts         WebGL, reduced motion, dispositivo
  audio/AudioEngine.ts      clock comune + 8 strati
  data/                     contenuti ufficiali con fonte
```

## Versione 2: moduli aggiunti
- `src/lib/bus.ts`: compiti del loader e evento `entered`. `src/lib/scroll.ts`: Lenis sul ticker di GSAP.
- `src/components/Shell.tsx`: loader, soglia audio, diaframma fra pagine, cursore, suoni d'interfaccia. `PageMotion.tsx`: animazioni delle pagine interne.
- `src/components/Experience.tsx`: testina `p`, timeline unica, carosello, cue sonori.
- `src/scene/particles.ts` (un solo sistema che cambia forma a ogni capitolo: anelli della pianta, frequenza, pianta dei moduli, tunnel, cornici, luci del pubblico, elica, anelli della mappa, linea), `fx.ts` (fasci, membrana del portale, foto ufficiale come fondale), `post.ts` (bloom solo sugli emettitori, vignettatura, grana, aberrazione solo in velocità e nell'attraversamento).
- `SceneManager`: `setPlayhead(p)`, `start()`, `pulse()`, `ready`. Non smorza più da solo: la testina la possiede l'Experience.
- `src/audio/AudioEngine.ts`: musica di base a 124 BPM su 8 livelli con mix per capitolo, filtro legato alla velocità di scroll, effetti (`sfx.*`), forma d'onda per la scena.

## Prestazioni
- three.js caricato con `import()` dopo il primo paint; le immagini sono HTML con dimensioni fisse (LCP = foto ufficiale del palco, 160 ms in locale).
- DPR max 2 desktop, 1.5 mobile; QualityManager scende di livello se la media FPS su 2 s < 50 (ombre off → DPR 1 → meno anelli).
- Pausa del render quando la scheda non è visibile o il canvas è fuori schermo (pagine interne).
- Dimensioni fisse per tutte le immagini (CLS < 0.1).

## Accessibilità
Skip link, landmark, menu a tastiera con focus trap, `aria-live` per lo Studio, contrasti AA (Porcelain/Obsidian 17:1, Titanium/Obsidian 7.6:1), modalità «Archive view» senza scroll orizzontale.
