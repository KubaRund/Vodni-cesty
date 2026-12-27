"""Build the local ČHMÚ pilot data bundle. See docs/hydrologie.md for attribution."""
import json
from pathlib import Path
import re
import time
from urllib.error import HTTPError, URLError
from urllib.request import urlopen

BASE = "https://opendata.chmi.cz/hydrology/now/"
OUTPUT = Path(__file__).resolve().parents[1] / ".local"
RIVERS = {"Vltava", "Ohře"}


def fetch(path):
    url = BASE + path
    for attempt in range(3):
        try:
            with urlopen(url, timeout=15) as response:
                if response.geturl() != url:
                    raise ValueError(f"Unexpected redirect from {path}")
                raw = response.read(2_000_001)
                if len(raw) > 2_000_000:
                    raise ValueError(f"Oversize response for {path}")
                return json.loads(raw.decode("utf-8-sig"))
        except (URLError, TimeoutError, ConnectionError) as error:
            if attempt == 2 or isinstance(error, HTTPError) and error.code < 500:
                raise
            time.sleep(2 ** attempt)


def metadata(name):
    envelope = fetch(f"metadata/{name}.json")
    if envelope["datovyZdrojID"] != "hydrologie" or envelope["datovyTokID"] != "Open.Data.Metadata":
        raise ValueError(f"Invalid source in {name}")
    table = envelope["data"]["data"]
    keys = table["header"].split(",")
    if len(set(keys)) != len(keys):
        raise ValueError(f"Ambiguous columns in {name}")
    return [dict(zip(keys, row, strict=True)) for row in table["values"]]


def profile_id(row):
    codes = set()
    for field, regex in (
        ("WWW_CHMI", r"https://hydro\.chmi\.cz/hpps/pov/objekt/([0-9]+)"),
        ("WWW_EL", r"https://hydro\.chmi\.cz/hppsevlist/download\?seq=([0-9]+)"),
    ):
        if row.get(field):
            match = re.fullmatch(regex, row[field])
            if not match:
                raise ValueError(f"Invalid HPPS link for {row['objID']}")
            codes.add(match[1])
    if len(codes) > 1:
        raise ValueError(f"Conflicting HPPS links for {row['objID']}")
    return next(iter(codes), None)


def stations(active, profiles):
    result = []
    seen = set()
    for row in active:
        river = row["STREAM_NAME"]
        if river not in RIVERS:
            continue
        key = row["objID"]
        if not re.fullmatch(r"0-203-1-[A-Z]*[0-9]{6}", key) or key in seen or key == "0-203-1-110200":
            raise ValueError(f"Invalid or duplicate station {key}")
        seen.add(key)
        name = row["STATION_NAME"]
        lat, lon = row["GEOGR1"], row["GEOGR2"]
        if not (isinstance(name, str) and name.strip() and 48 <= lat <= 52 and 12 <= lon <= 19):
            raise ValueError(f"Invalid station metadata for {key}")
        matches = [p for p in profiles if p["objID"] == key]
        if len(matches) > 1 or (matches and any(matches[0][f] != row[f] for f in
                                              ("STREAM_NAME", "STATION_NAME", "GEOGR1", "GEOGR2"))):
            raise ValueError(f"Ambiguous profile for {key}")
        profile = profile_id(matches[0]) if matches else None
        if key == "0-203-1-CB110100" and (river != "Vltava" or profile != "307039"):
            raise ValueError("Check Český Krumlov station identity")
        result.append(dict(id=key, name=name, river=river, lat=lat, lon=lon, profile=profile))
    if {s["river"] for s in result} != RIVERS:
        raise ValueError("Missing pilot river")
    return result


def valid_payload(payload, key):
    objects = payload.get("objList") if isinstance(payload, dict) else None
    if not isinstance(objects, list) or len(objects) != 1:
        return False
    item = objects[0]
    return (isinstance(item, dict) and item.get("objID") == key
            and isinstance(item.get("tsList"), list)
            and all(isinstance(s, dict) and isinstance(s.get("tsData"), list)
                    for s in item["tsList"]))


def main():
    catalog = stations(metadata("meta1"), metadata("meta3"))
    water = {}
    for station in catalog:
        key = station["id"]
        try:
            raw = fetch(f"data/{key}.json")
        except HTTPError as error:
            if error.code != 404:
                raise
            print(f"{key} unavailable (404)")
            continue
        if not valid_payload(raw, key):
            raise ValueError(f"Invalid station payload for {key}")
        water[key] = raw

    if not water:
        raise ValueError("No station files received")
    files = {name: json.dumps(obj, ensure_ascii=False, allow_nan=False, separators=(",", ":"))
             for name, obj in (("stations", catalog), ("water", water))}
    OUTPUT.mkdir(exist_ok=True)
    for name, text in files.items():
        (OUTPUT / f"{name}.json").write_text(text, encoding="utf-8")
    print(f"ČHMÚ CC BY 4.0: {len(catalog)} stations, {len(water)} station files")
    for river in sorted(RIVERS):
        print(river, sum(s["river"] == river for s in catalog))


if __name__ == "__main__":
    main()
