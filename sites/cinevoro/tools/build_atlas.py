"""Costruisce gli asset del muro a partire da tools/cache (prodotta da tools/build-data.mjs).

Uscita nella cartella del sito:
  atlas/low.webp          tutte le locandine a 32x48 in una griglia di 100 colonne
  posters/m/<i>.webp      ogni locandina a 128x192 (caricata solo quando la cella è grande)
  data/films.json         elenco compatto: [tmdbId, titolo, anno, [generi], voto, poster_path, voti]
  data/detail/<k>.json    trame e titoli originali, a blocchi di 250 film

Uso (dalla cartella del sito): python3 tools/build_atlas.py
"""
import json
import os
from pathlib import Path

from PIL import Image

SITE = Path(__file__).resolve().parent.parent
CACHE = SITE / "tools" / "cache"
LO = (32, 48)
HI = (128, 192)
COLS = 100
CHUNK = 250


def fit(img, size):
    # ritaglio "cover" in proporzione 2:3, poi ridimensionamento di qualità
    w, h = img.size
    tw, th = size
    r = max(tw / w, th / h)
    nw, nh = round(w * r), round(h * r)
    img = img.resize((nw, nh), Image.LANCZOS)
    x, y = (nw - tw) // 2, (nh - th) // 2
    return img.crop((x, y, x + tw, y + th))


def main():
    raw = json.loads((CACHE / "films-raw.json").read_text())
    films = [f for f in raw["films"] if (CACHE / "posters" / f"{f['id']}.jpg").exists()]
    genre_ids = [g["id"] for g in raw["genres"]]
    genre_names = [g["name"] for g in raw["genres"]]
    gidx = {gid: k for k, gid in enumerate(genre_ids)}

    n = len(films)
    rows = (n + COLS - 1) // COLS
    atlas = Image.new("RGB", (COLS * LO[0], rows * LO[1]), (11, 10, 9))
    (SITE / "atlas").mkdir(exist_ok=True)
    mid = SITE / "posters" / "m"
    mid.mkdir(parents=True, exist_ok=True)
    for i, f in enumerate(films):
        img = Image.open(CACHE / "posters" / f"{f['id']}.jpg").convert("RGB")
        fit(img, HI).save(mid / f"{i}.webp", "WEBP", quality=72, method=6)
        atlas.paste(fit(img, LO), ((i % COLS) * LO[0], (i // COLS) * LO[1]))
        if i % 500 == 0:
            print("locandine", i, "/", n)
    atlas.save(SITE / "atlas" / "low.webp", "WEBP", quality=74, method=6)

    compact = []
    for f in films:
        year = int(f["release_date"][:4]) if f.get("release_date") else None
        compact.append([
            f["id"], f["title"], year,
            [gidx[g] for g in f.get("genre_ids", []) if g in gidx],
            round(f.get("vote_average") or 0, 1), f["poster_path"], f.get("vote_count") or 0,
        ])
    out = {
        "source": "TMDB API, /discover/movie ordinati per numero di voti, lingua it-IT",
        "fetched": raw.get("fetched"),
        "count": n,
        "genres": genre_names,
        "atlas": {"src": "atlas/low.webp", "cols": COLS, "rows": rows, "tw": LO[0], "th": LO[1]},
        "mid": {"path": "posters/m/", "ext": ".webp", "tw": HI[0], "th": HI[1]},
        "tmdbImage": "https://image.tmdb.org/t/p/w342",
        "detail": {"path": "data/detail/", "size": CHUNK},
        "films": compact,
    }
    (SITE / "data").mkdir(exist_ok=True)
    (SITE / "data" / "films.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")))
    det = SITE / "data" / "detail"
    det.mkdir(exist_ok=True)
    for k in range(0, n, CHUNK):
        block = {str(i): {"o": films[i].get("overview") or "", "ot": films[i].get("original_title") or "", "d": films[i].get("release_date") or ""}
                 for i in range(k, min(n, k + CHUNK))}
        (det / f"{k // CHUNK}.json").write_text(json.dumps(block, ensure_ascii=False, separators=(",", ":")))
    size = sum(p.stat().st_size for p in mid.iterdir()) / 1e6
    print(f"film: {n}  atlante: {os.path.getsize(SITE / 'atlas' / 'low.webp') / 1e6:.1f} MB  locandine medie: {size:.1f} MB")


if __name__ == "__main__":
    main()
