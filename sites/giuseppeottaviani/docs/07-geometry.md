# 07 — Geometrie

Tutto deriva dall'ottagono regolare: lato `s`, raggio inscritto `r = s(1+√2)/2`, angoli a 45°, fase 22.5°.

## Il segmento (×8, indipendenti) — `src/scene/segment.ts`
Una tastiera-modulo, ricostruzione **artistica** (nessun CAD ufficiale):
- **Scocca**: trapezio estruso (bordo interno = lato dell'ottagono interno, bordo esterno più lungo), smussi 0.02, alluminio anodizzato (metalness 1, roughness 0.32).
- **Fascia comandi**: piano inclinato di 8° verso l'esterno, Carbon.
- **Tastiera**: 25 tasti bianchi + 15 neri (due ottave), istanziati, in scala reale relativa (1 tasto = 0.022 r).
- **Encoder**: 8 cilindri (InstancedMesh, tutti i segmenti insieme) — il numero otto anche nel dettaglio.
- **LED perimetrale**: striscia emissiva sul bordo esterno, intensità animata.
- **Viti**: 4 per modulo, istanziate.
- **Serigrafia**: numero mono `01…08` sulla fascia, CanvasTexture.

## Strati interni
- Piano centrale ottagonale (pedana), ribassato, con la foto ufficiale del palco come texture (hero) o specchio scuro.
- 3 anelli ottagonali concentrici a filo (LineSegments), ruotati di 22.5° l'uno dall'altro.
- Nucleo: un punto Electric Blue — l'unico blu della scena.

## Frequenza — `src/scene/frequency.ts`
8 polilinee da 160 punti: a progressione 0 sono sovrapposte in una sola sinusoide orizzontale; poi ognuna ruota al suo angolo `k·45°` e si accorcia fino al bordo del segmento k. Ampiezza e fase seguono l'audio quando il suono è acceso.

## Architettura parametrica (Studio) — `src/scene/architecture.ts`
Generatore deterministico (seed mulberry32) di elementi attorno all'oggetto: anelli, lamelle, pilastri, gradonate, torri. Le regole sono in `08-motion-storyboard.md` → «Studio».

## Budget
≤ 60 draw call nella home (InstancedMesh per tasti, encoder, viti, lamelle), ≤ 120k triangoli, texture ≤ 2048 px. Qualità adattiva (vedi `10`).
