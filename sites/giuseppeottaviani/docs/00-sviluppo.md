# Giuseppe Ottaviani — The Sound Architect

Sito completo: un'esperienza 3D persistente in otto capitoli, dieci pagine interne e il **Sound Architecture Studio**.

```bash
npm install
npm run dev        # http://localhost:3100
npm run build && npm start
```

- Prima di toccare il codice leggere `docs/01…11` (identità, asset, design system, storyboard, geometrie, motion, architettura tecnica, collaudo).
- Contenuti: `src/data/content.ts` (ogni voce con la fonte) e `src/data/archive.generated.json` (116 uscite dalle news ufficiali).
- Asset ufficiali: `public/assets/official/` (origini in `docs/02-asset-inventory.md`).
- Parametri utili: `?nogl` forza il fallback senza WebGL; lo Studio accetta `?a=<8 cifre esadecimali>&s=<seed>`.

Stack: Next.js 15, TypeScript, three.js, GSAP + ScrollTrigger, Web Audio API.

## Versione 2 (6/12/2026)
Rifatta la parte di movimento e suono su richiesta del cliente: loader con ingresso con/senza audio, musica di base, suoni d'interfaccia, transizioni fra pagine, una timeline GSAP unica legata allo scroll, particelle e post-produzione nella scena, galleria delle uscite a carosello cliccabile con aggancio. Dettagli in `docs/08-motion-storyboard.md`, prove in `docs/11-qa-report.md`.

**Deroga video**: nessun video generato (decisione del cliente).
