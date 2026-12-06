# 05 — Hero (desktop e mobile)

## Desktop (≥1024 px), 100svh
```
┌ col 1 ──────────────────────────────────────────────────── col 12 ┐
│ [LOGO ufficiale 168px]     Music   Live   OTTAGON        Menu ≡   │  header 88px, nessuna barra
│                                                                    │
│ 01—08  THE SOUND ARCHITECT · 43.0°N 13.6°E (mono)                  │
│                                     ╱‾‾‾‾‾‾‾‾╲                    │
│ THE SOUND                          ╱  oggetto  ╲   col 6-12        │
│ ARCHITECT.        ← col 1-7       │ ottagonale  │  3/4, dall'alto  │
│  (160px, la «T» di ARCHITECT       ╲  8 segmenti╱   a 28°           │
│   sovrapposta al bordo sinistro     ╲________╱                     │
│   dell'oggetto: sovrapposizione                                    │
│   controllata)                     [foto ufficiale del palco,      │
│ Beyond the music.                   in un'apertura ottagonale       │
│ Inside the experience.              DENTRO l'oggetto, alla luce     │
│ [ENTER THE SOUND →]                 dei LED perimetrali]           │
│                                                                    │
│ SOUND OFF/ON      Scroll to explore      01 02 03 04 05 06 07 08   │
│ ─────────────────────────────────────────────────────── progress 1px│
└────────────────────────────────────────────────────────────────────┘
```
- L'oggetto è centrato sulla colonna 9, diametro ≈ 0.62 della viewport; il bordo sinistro passa sotto «ARCHITECT.»: il testo è HTML sopra il canvas (z), con `mix-blend-mode: difference` **solo** sulla parola che tocca il metallo.
- La foto ufficiale del palco OTTAGON vive al centro dell'ottagono come texture su un piano, coperta per metà dal ponte superiore: è *dentro* il mondo, non un'immagine accanto.
- Immobile è già completa: oggetto lucido, LED accesi al 60%, ombra a terra, griglia a 12 colonne visibile al 6%.

## Mobile (<720 px)
Composizione verticale, non ridotta:
1. Header: logo 120 px, «Menu».
2. Oggetto in alto, visto **dall'alto** (pianta ottagonale), 92vw, tagliato dal bordo destro.
3. Titolo sotto, 2 righe, `clamp(52px, 15vw, 72px)`.
4. Sottotitolo, CTA a tutta larghezza.
5. Barra bassa: SOUND · capitolo corrente (`01/08`) · barra di progressione.

## Fallback
- **Senza WebGL**: SVG ottagonale (stessa pianta, 8 segmenti a filo) + foto ufficiale del palco nella maschera ottagonale.
- **prefers-reduced-motion**: nessun ingresso animato, nessuno scroll-scrub della camera; gli stati dei capitoli cambiano con dissolvenze di 200 ms.
