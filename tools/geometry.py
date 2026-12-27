"""Build a local-only overview of named river segments from ČÚZK HY_P."""
import json
import time
import xml.etree.ElementTree as ET
from pathlib import Path
from urllib.request import urlopen

CATALOG = "https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_HY-P.jsonld"
WFS = "https://geoportal.cuzk.gov.cz/geoserver/hy-p/wfs"
CRS = "urn:ogc:def:crs:EPSG::4326"
RIVERS = {"Vltava", "Ohře"}
NS = {"w": "http://www.opengis.net/wfs/2.0", "g": "http://www.opengis.net/gml/3.2",
      "p": "http://inspire.ec.europa.eu/schemas/hy-p/4.0",
      "n": "http://inspire.ec.europa.eu/schemas/gn/4.0"}

# WFS EPSG:4326 uses latitude first. Boxes select features, never route vertices.
BOXES = [
    # Vyšší Brod, Český Krumlov, České Budějovice
    (48.605, 14.275, 48.715, 14.395), (48.715, 14.275, 48.815, 14.395),
    (48.815, 14.275, 48.89, 14.435), (48.89, 14.39, 49.01, 14.495),
    # Zbraslav, Praha, Vraňany
    (49.94, 14.37, 50.12, 14.485), (50.12, 14.275, 50.235, 14.445),
    (50.235, 14.275, 50.355, 14.49),
    # Skalka, Citice, Karlovy Vary, Kadaň, Žatec, Louny
    (50.05, 12.35, 50.135, 12.44), (50.05, 12.44, 50.135, 12.53),
    (50.095, 12.53, 50.205, 12.675),
    (50.125, 12.675, 50.24, 12.815), (50.19, 12.815, 50.285, 12.975),
    (50.22, 12.975, 50.35, 13.105), (50.3, 13.105, 50.41, 13.235),
    (50.3, 13.235, 50.4, 13.4), (50.295, 13.4, 50.38, 13.59),
    (50.305, 13.59, 50.395, 13.83),
]


def verify_license(data):
    keys = ("autorské_dílo", "databáze_jako_autorské_dílo", "databáze_chráněná_zvláštními_právy")
    for entry in data["distribuce"]:
        if entry["přístupové_url"].split("?")[0] == WFS:
            terms = entry["podmínky_užití"]
            if all(terms.get(k) == "https://creativecommons.org/licenses/by/4.0/" for k in keys):
                return
    raise ValueError("Chybí potvrzení CC BY 4.0 pro WFS HY_P.")


def simplify(points):
    """Douglas–Peucker within one LineString, ~1 m in a local approximation."""
    xy = [(lon * 73000, lat * 111300) for lon, lat in points]
    keep = {0, len(points) - 1}
    stack = [(0, len(points) - 1)]
    while stack:
        start, end = stack.pop()
        x, y = xy[start]
        dx, dy = xy[end][0] - x, xy[end][1] - y
        length2 = dx * dx + dy * dy
        max_dist2, pivot = 1.0, None
        for i in range(start + 1, end):
            u, v = xy[i][0] - x, xy[i][1] - y
            t = min(1, max(0, (u * dx + v * dy) / length2)) if length2 else 0
            dist2 = (u - t * dx) ** 2 + (v - t * dy) ** 2
            if dist2 > max_dist2:
                max_dist2, pivot = dist2, i
        if pivot is not None:
            keep.add(pivot)
            stack.extend([(start, pivot), (pivot, end)])
    if len(keep) == 2 and points[0] == points[-1]:
        return points
    return [points[i] for i in sorted(keep)]


def read_points(line):
    if line.get("srsName") != "http://www.opengis.net/def/crs/EPSG/0/4326":
        raise ValueError("Neznámý souřadnicový systém.")
    pos = line.find("g:posList", NS)
    if pos is None or pos.get("srsDimension", line.get("srsDimension", "2")) != "2":
        raise ValueError("Očekávány dvojice souřadnic.")
    values = list(map(float, (pos.text or "").split()))
    if len(values) % 2:
        raise ValueError("Chybějící souřadnice.")
    points = [[lon, lat] for lat, lon in zip(values[::2], values[1::2])]
    if len({tuple(p) for p in points}) < 2 or not all(
            12 <= lon <= 19 and 48 <= lat <= 52 for lon, lat in points):
        raise ValueError("Neplatná linie v oblasti ČR.")
    return points


def extract(batches):
    features, years = {}, set()
    for batch in batches:
        root = ET.fromstring(batch)
        members = root.findall("w:member/p:Watercourse", NS)
        if (root.tag != f"{{{NS['w']}}}FeatureCollection" or "next" in root.attrib
                or int(root.get("numberReturned", "-1")) != len(members)):
            raise ValueError("Chybná nebo neúplná odpověď WFS.")
        years.add(root.attrib["timeStamp"][:4])
        for item in members:
            names = {node.text for node in item.findall("p:geographicalName//n:text", NS)}
            line = item.find("p:geometry/g:LineString", NS)
            if (len(names) != 1 or not names <= RIVERS or line is None
                    or item.findtext("p:level", namespaces=NS) != "onGroundSurface"
                    or item.findtext("p:delineationKnown", namespaces=NS) != "true"):
                continue
            key = item.attrib[f"{{{NS['g']}}}id"]
            feature = (names.pop(), read_points(line))
            if features.setdefault(key, feature) != feature:
                raise ValueError("Konflikt verzí stejného objektu.")
    if len(years) != 1:
        raise ValueError("Nesouhlasí rok pořízení výběru.")
    return {
        "source": "ČÚZK · INSPIRE HY_P (ZABAGED®), výběr a zjednodušení",
        "year": years.pop(), "license": "CC BY 4.0", "url": CATALOG,
        "lines": [{"river": river, "points": simplify(points)}
                  for _, (river, points) in sorted(features.items())],
    }


def download(url):
    limit = 8_000_000
    with urlopen(url, timeout=60) as response:
        data = response.read(limit + 1)
    if len(data) > limit:
        raise ValueError("Příliš velká odpověď.")
    return data


def batches():
    verify_license(json.loads(download(CATALOG)))
    for box in BOXES:
        time.sleep(0.5)
        bbox = ",".join(map(str, box))
        url = (f"{WFS}?service=wfs&version=2.0.0&request=GetFeature&typeNames=hy-p:Watercourse"
               f"&srsName={CRS}&count=1000&bbox={bbox},{CRS}")
        print(bbox, flush=True)
        yield download(url)


def main():
    data = extract(batches())
    lines = data["lines"]
    if {line["river"] for line in lines} != RIVERS:
        raise ValueError("Chybí řeka.")
    local = Path(__file__).resolve().parents[1] / ".local"
    local.mkdir(exist_ok=True)
    pending = local / "geo-pending.json"
    pending.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    pending.replace(local / "geometry.json")
    for river in sorted(RIVERS):
        counts = [len(line["points"]) for line in lines if line["river"] == river]
        print(river, len(counts), "linií,", sum(counts), "bodů")


if __name__ == "__main__":
    main()
