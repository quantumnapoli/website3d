#!/usr/bin/env python3
"""Censimento dei campi da padel in Italia con contatti pubblici.

Fasi:
  1. OpenStreetMap (Overpass): tutti gli elementi con sport=padel in Italia.
  2. Raggruppamento dei campi vicini in un unico circolo.
  3. Comune, provincia e regione dalla località GeoNames più vicina (stima, in locale).
  4. Email dal sito web del circolo (home e pagine contatti, robots.txt rispettato).
  5. Export in CSV e, se c'è openpyxl, in Excel.

Uso:
  python3 scripts/padel/cerca_campi.py                 # censimento completo
  python3 scripts/padel/cerca_campi.py --limite 30     # prova veloce
  python3 scripts/padel/cerca_campi.py --extra miei.csv  # aggiunge circoli da un CSV

I dati scaricati restano in cache nella cartella di output.
"""
import argparse
import csv
import html
import ipaddress
import json
import math
import re
import socket
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
import urllib.robotparser
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

UA = "censimento-padel/1.0"
OVERPASS = [
    "https://overpass-api.de/api/interpreter",
    "https://overpass.kumi.systems/api/interpreter",
]
QUERY = """
[out:json][timeout:300];
area["ISO3166-1"="IT"][admin_level=2]->.it;
nwr["sport"~"(^|;) *padel *(;|$)"](area.it);
out center tags;
"""
GEONAMES = "https://cdn.jsdelivr.net/npm/cities.json@1"
REGIONI = {
    "01": "Abruzzo", "02": "Basilicata", "03": "Calabria", "04": "Campania", "05": "Emilia-Romagna",
    "06": "Friuli-Venezia Giulia", "07": "Lazio", "08": "Liguria", "09": "Lombardia", "10": "Marche",
    "11": "Molise", "12": "Piemonte", "13": "Puglia", "14": "Sardegna", "15": "Sicilia",
    "16": "Toscana", "17": "Trentino-Alto Adige", "18": "Umbria", "19": "Valle d'Aosta", "20": "Veneto",
}
NOMI_PROVINCE = {
    "Roma Capitale": "Roma", "Province of Florence": "Firenze",
    "autonoma di Trento": "Trento", "autonoma di Bolzano": "Bolzano", "Province of Arezzo": "Arezzo",
    "Province of Fermo": "Fermo", "Province of Pisa": "Pisa", "Metropolitan City of Sassari": "Sassari",
    "l' Aquila": "L'Aquila",
}
COLONNE = [
    "regione", "provincia", "comune", "nome", "indirizzo", "cap", "campi_mappati",
    "localita", "email", "altre_email", "pec", "telefono", "sito", "social",
    "lat", "lon", "fonte", "consenso", "data_invio", "note",
]
EMAIL_RE = re.compile(r"[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,24}")
SCARTA_EMAIL = re.compile(
    r"\.(png|jpe?g|gif|webp|svg|css|js)$|@(.*\.)?(example|sentry|wixpress|domain|dominio|email)\.|"
    r"^(nome|tuo|tua|your|name|utente|user|email)@|^(no-?reply|donotreply)@", re.I)
PEC_RE = re.compile(r"@(.*\.)?(pec\.[a-z]+|legalmail\.it|pecimprese\.it|postacert\.[a-z.]+|arubapec\.it)$|@pec", re.I)
SOCIAL = ("facebook.com", "instagram.com", "tiktok.com", "twitter.com", "x.com")
PAGINE_CONTATTI = re.compile(r"contatt|contact|dove-siamo|chi-siamo|info|privacy", re.I)


# ---------------------------------------------------------------- rete
def scarica(url, dati=None, timeout=20, massimo=2_000_000):
    richiesta = urllib.request.Request(url, data=dati, headers={"User-Agent": UA})
    with urllib.request.urlopen(richiesta, timeout=timeout) as risposta:
        return risposta.read(massimo), risposta.geturl()


def url_pubblico(url):
    """Gli URL arrivano da dati pubblici modificabili: niente schemi strani o reti interne."""
    parti = urllib.parse.urlsplit(url)
    if parti.scheme not in ("http", "https") or not parti.hostname:
        return False
    try:
        indirizzi = {i[4][0] for i in socket.getaddrinfo(parti.hostname, None)}
    except (OSError, UnicodeError):
        return True  # dietro un proxy il nome può non risolversi in locale
    return all(ipaddress.ip_address(a.split("%")[0]).is_global for a in indirizzi)


def interroga_overpass(cache):
    if cache.exists():
        return json.loads(cache.read_text())
    dati = chiedi_overpass(QUERY)
    if dati is None:
        sys.exit("Overpass non raggiungibile: controlla la rete e riprova.")
    cache.write_text(json.dumps(dati))
    return dati


# ---------------------------------------------------------------- circoli
def metri(a, b):
    x = math.radians(b["lon"] - a["lon"]) * math.cos(math.radians((a["lat"] + b["lat"]) / 2))
    y = math.radians(b["lat"] - a["lat"])
    return 6_371_000 * math.hypot(x, y)


def primo(tag, *chiavi):
    for chiave in chiavi:
        if tag.get(chiave):
            return tag[chiave].strip()
    return ""


def normalizza_sito(url):
    url = url.split(";")[0].strip()
    if url and "://" not in url:
        url = "https://" + url
    return url


def da_elemento(elemento):
    tag = elemento.get("tags", {})
    centro = elemento.get("center", elemento)
    sito = normalizza_sito(primo(tag, "website", "contact:website", "url"))
    social = primo(tag, "contact:facebook", "contact:instagram", "facebook", "instagram")
    if sito and any(s == dominio(sito) or dominio(sito).endswith("." + s) for s in SOCIAL):
        social, sito = social or sito, ""
    via = " ".join(filter(None, [tag.get("addr:street"), tag.get("addr:housenumber")]))
    return {
        "nome": primo(tag, "name", "operator"),
        "indirizzo": via,
        "cap": primo(tag, "addr:postcode"),
        "comune": primo(tag, "addr:city"),
        "email_note": [e.strip() for e in primo(tag, "email", "contact:email").split(";") if e.strip()],
        "telefono": primo(tag, "phone", "contact:phone", "contact:mobile"),
        "sito": sito,
        "social": social,
        "lat": centro["lat"],
        "lon": centro["lon"],
        "campi_mappati": 1 if tag.get("leisure") == "pitch" else 0,
        "fonte": f"https://www.openstreetmap.org/{elemento['type']}/{elemento['id']}",
    }


def dominio(url):
    return (urllib.parse.urlsplit(url).hostname or "").removeprefix("www.")


def raggruppa(voci, raggio=150):
    """Unisce campi e centro sportivo che stanno entro `raggio` metri."""
    circoli = []
    # prima chi ha un nome, così i campi anonimi si agganciano al circolo
    for voce in sorted(voci, key=lambda v: (not v["nome"], v["campi_mappati"])):
        for circolo in circoli:
            nomi_diversi = voce["nome"] and circolo["nome"] and voce["nome"].lower() != circolo["nome"].lower()
            if not nomi_diversi and metri(voce, circolo) <= raggio:
                circolo["campi_mappati"] += voce["campi_mappati"]
                for chiave in ("nome", "indirizzo", "cap", "comune", "telefono", "sito", "social"):
                    circolo[chiave] = circolo[chiave] or voce[chiave]
                circolo["email_note"] += voce["email_note"]
                break
        else:
            circoli.append(dict(voce))
    return circoli


def chiedi_overpass(query):
    corpo = urllib.parse.urlencode({"data": query}).encode()
    for tentativo in range(4):
        for server in OVERPASS:
            try:
                dati = json.loads(scarica(server, corpo, timeout=330, massimo=60_000_000)[0])
                if dati.get("remark"):  # risultato parziale o timeout lato server
                    raise ValueError(dati["remark"])
                return dati
            except (OSError, ValueError) as errore:
                print(f"  {server}: {errore}", file=sys.stderr)
        time.sleep(30 * (tentativo + 1))
    return None


def carica_localita(cartella):
    """Località italiane di GeoNames (pacchetto npm cities.json, licenza CC BY 4.0)."""
    tabelle = {}
    for nome in ("cities", "admin2"):
        copia = cartella / f"geo_{nome}.json"
        if not copia.exists():
            copia.write_bytes(scarica(f"{GEONAMES}/{nome}.json", timeout=120, massimo=60_000_000)[0])
        tabelle[nome] = json.loads(copia.read_text(encoding="utf-8"))
    province = {v["code"]: re.sub(r"^(Provincia( Autonoma)?|Citt[aà] [Mm]etropolitana|Libero [Cc]onsorzio [Cc]omunale)( di| del| della| dell')? ?", "", v["name"])
                for v in tabelle["admin2"] if v["code"].startswith("IT.")}
    luoghi = [{**v, "lat": float(v["lat"]), "lon": float(v["lng"])}
              for v in tabelle["cities"] if v["country"] == "IT"]
    return luoghi, province


def completa_localita(circoli, luoghi, province):
    """Assegna la località abitata più vicina: il comune è indicativo vicino ai confini."""
    for circolo in circoli:
        vicino = min(luoghi, key=lambda luogo: metri(circolo, luogo))
        circolo["localita"] = "da OpenStreetMap" if circolo["comune"] else "stimata"
        circolo["comune"] = circolo["comune"] or vicino["name"]
        provincia = province.get(f"IT.{vicino['admin1']}.{vicino['admin2']}", vicino["admin2"])
        circolo["provincia"] = NOMI_PROVINCE.get(provincia, provincia)
        circolo["regione"] = REGIONI.get(vicino["admin1"], "")


# ---------------------------------------------------------------- email
def decodifica_cloudflare(codice):
    chiave = int(codice[:2], 16)
    return "".join(chr(int(codice[i:i + 2], 16) ^ chiave) for i in range(2, len(codice), 2))


def estrai_email(pagina):
    testo = urllib.parse.unquote(html.unescape(pagina))
    for codice in re.findall(r'data-cfemail="([0-9a-fA-F]{4,})"', testo):
        try:
            testo += " " + decodifica_cloudflare(codice)
        except ValueError:
            pass
    testo = re.sub(r"\s*[\[\(]\s*(at|chiocciola)\s*[\]\)]\s*", "@", testo, flags=re.I)
    trovate = (e.strip(".").lower() for e in EMAIL_RE.findall(testo))
    return [e for e in dict.fromkeys(trovate) if not SCARTA_EMAIL.search(e)]


def permesso_robots(url, memoria):
    radice = "{0.scheme}://{0.netloc}".format(urllib.parse.urlsplit(url))
    if radice not in memoria:
        regole = urllib.robotparser.RobotFileParser()
        try:
            regole.parse(scarica(radice + "/robots.txt", timeout=10)[0].decode("utf-8", "replace").splitlines())
        except urllib.error.HTTPError as errore:
            regole.parse(["User-agent: *", "Disallow: /"] if errore.code in (401, 403) else [])
        except Exception:
            regole.parse([])
        memoria[radice] = regole
    return memoria[radice].can_fetch(UA, url)


def email_dal_sito(sito):
    """Ritorna (email, nota) leggendo la home e al massimo tre pagine di contatto."""
    robots, email, coda, viste = {}, [], [sito], set()
    nota = ""
    while coda and len(viste) < 4:
        url = coda.pop(0)
        if url in viste:
            continue
        viste.add(url)
        try:
            if not url_pubblico(url) or not permesso_robots(url, robots):
                nota = nota or "pagina esclusa (robots o indirizzo non valido)"
                continue
            grezzo, finale = scarica(url, timeout=15)
        except Exception as errore:  # un sito rotto non deve fermare il censimento
            nota = nota or f"sito non leggibile: {type(errore).__name__}"
            continue
        pagina = grezzo.decode("utf-8", "replace")
        email += estrai_email(pagina)
        if len(viste) == 1:
            for link in re.findall(r'href=["\']([^"\'#]+)["\']', pagina):
                assoluto = urllib.parse.urljoin(finale, html.unescape(link))
                if dominio(assoluto) == dominio(finale) and PAGINE_CONTATTI.search(urllib.parse.urlsplit(assoluto).path):
                    coda.append(assoluto)
    email = list(dict.fromkeys(email))
    return email, "" if email else nota


def assegna_email(circolo, dal_sito):
    tutte = list(dict.fromkeys(e.lower() for e in circolo["email_note"] + dal_sito if EMAIL_RE.fullmatch(e)))
    pec = [e for e in tutte if PEC_RE.search(e)]
    normali = [e for e in tutte if e not in pec]
    sito = dominio(circolo["sito"]) if circolo["sito"] else ""
    # prima le email del dominio del circolo, poi info@ e simili
    normali.sort(key=lambda e: (not (sito and e.endswith("@" + sito)),
                                not e.startswith(("info@", "segreteria@", "padel@", "prenotazioni@"))))
    circolo["email"] = normali[0] if normali else ""
    circolo["altre_email"] = "; ".join(normali[1:5])
    circolo["pec"] = "; ".join(pec)


# ---------------------------------------------------------------- export
def cella(valore):
    """Neutralizza le formule: nomi e testi arrivano da fonti pubbliche."""
    testo = str(valore)
    return "'" + testo if re.match(r"[=@\t\r]|[+-](?![\d ])", testo) else testo


def esporta(circoli, cartella):
    circoli.sort(key=lambda c: tuple(c.get(k, "").lower() for k in ("regione", "provincia", "comune", "nome")))
    righe = [[cella(c.get(k, "")) for k in COLONNE] for c in circoli]
    percorso = cartella / "campi_padel_italia.csv"
    with percorso.open("w", newline="", encoding="utf-8-sig") as f:
        scrittore = csv.writer(f, delimiter=";")
        scrittore.writerow(COLONNE)
        scrittore.writerows(righe)
    print(f"CSV:   {percorso}")
    try:
        from openpyxl import Workbook
        from openpyxl.styles import Font
    except ImportError:
        print("Excel non creato: pip install openpyxl")
        return
    libro = Workbook()
    for indice, (titolo, dati) in enumerate((
            ("Tutti", righe),
            ("Con email", [r for r in righe if r[COLONNE.index("email")]]))):
        foglio = libro.active if indice == 0 else libro.create_sheet()
        foglio.title = titolo
        foglio.append(COLONNE)
        for riga in dati:
            foglio.append([re.sub(r"[\x00-\x08\x0b\x0c\x0e-\x1f]", "", v) for v in riga])
        for intestazione in foglio[1]:
            intestazione.font = Font(bold=True)
            foglio.column_dimensions[intestazione.column_letter].width = 24
        foglio.freeze_panes = "A2"
        foglio.auto_filter.ref = foglio.dimensions
    percorso = cartella / "campi_padel_italia.xlsx"
    libro.save(percorso)
    print(f"Excel: {percorso}")


def leggi_extra(percorso):
    """CSV con intestazioni: nome;comune;sito;email;telefono;indirizzo;provincia;regione."""
    with open(percorso, newline="", encoding="utf-8-sig") as f:
        campione = f.readline()
        f.seek(0)
        for riga in csv.DictReader(f, delimiter=";" if ";" in campione else ","):
            v = {k.strip().lower(): (x or "").strip() for k, x in riga.items() if k}
            yield {
                **{k: v.get(k, "") for k in ("nome", "comune", "indirizzo", "cap", "telefono", "provincia", "regione", "social")},
                "sito": normalizza_sito(v.get("sito", "")),
                "email_note": [v["email"]] if v.get("email") else [],
                "campi_mappati": "", "lat": "", "lon": "", "fonte": Path(percorso).name,
            }


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("--output", default=Path(__file__).parent / "output", type=Path)
    p.add_argument("--limite", type=int, help="elabora solo i primi N circoli (prova)")
    p.add_argument("--extra", help="CSV con circoli aggiuntivi da unire")
    p.add_argument("--senza-siti", action="store_true", help="non visita i siti dei circoli")
    args = p.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)

    print("1/4 OpenStreetMap...")
    elementi = interroga_overpass(args.output / "cache_overpass.json")["elements"]
    circoli = raggruppa([da_elemento(e) for e in elementi])[: args.limite]
    print(f"  {len(elementi)} elementi, {len(circoli)} circoli")

    print("2/4 Comuni e province...")
    completa_localita(circoli, *carica_localita(args.output))

    if args.extra:
        noti = {(c["nome"].lower(), c.get("comune", "").lower()) for c in circoli}
        circoli += [c for c in leggi_extra(args.extra) if (c["nome"].lower(), c["comune"].lower()) not in noti]

    print("3/4 Email dai siti...")
    siti = [] if args.senza_siti else sorted({c["sito"] for c in circoli if c["sito"]})
    with ThreadPoolExecutor(max_workers=8) as pool:
        risultati = dict(zip(siti, pool.map(email_dal_sito, siti)))
    for c in circoli:
        email, nota = risultati.get(c["sito"], ([], ""))
        assegna_email(c, email)
        c["note"] = nota

    print("4/4 Export...")
    esporta(circoli, args.output)
    print(f"Circoli: {len(circoli)} - con sito: {sum(bool(c['sito']) for c in circoli)}"
          f" - con email: {sum(bool(c['email']) for c in circoli)}"
          f" - solo PEC: {sum(bool(c['pec']) and not c['email'] for c in circoli)}")


if __name__ == "__main__":
    main()
