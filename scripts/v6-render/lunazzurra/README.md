# Render di PISCINE LUNAZZURRA

Blender 5.3 come modulo Python (`bpy`), Cycles su CPU. Nessun file esterno: geometria e materiali sono tutti generati dagli script.

- `scena.py <g|p> <cartella> <LxA> <campioni> <t,…> [riv=azzurro|verde|sabbia|pietra] [notte=0|1]`: giardino in sezione. `t` va da 0 (prato) a 1 (piscina piena).
- `gruppo.py`: più immagini ferme in un solo lancio. `alto.py`: vasca dall'alto, mappa di profondità (`mappa=1`) e galleggianti. `luna.py`: la luna.
- `base.py`, `materia.py`, `giardino.py`, `cantiere.py`, `scavatore.py`: moduli.
- `codifica.sh`: PNG → `media/`. `cattura.mjs`: immagini ferme dell'apertura prese dallo shader.

Usati per il sito: sequenza `g` 1240×827 a 10 campioni e `p` 720×926 a 10, fotogrammi `t = k/47`; ferme `g` 1600×1067 a 16, `p` 900×1157 a 12.
I percorsi dentro `codifica.sh` e `cattura.mjs` sono quelli della cartella di lavoro.
