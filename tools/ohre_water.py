"""Reproduce the audited Czech AOPK + ČHMÚ part of the Ohře atlas.

See docs/ohre-km.md for source links, local filenames and attribution.
Run with pyshp 3 and pyproj 3. No network, no route calculation.
"""
from collections import Counter
from datetime import datetime
import hashlib
import io
import json
from pathlib import Path
import zipfile

import pyproj
import shapefile


LOCAL = Path(__file__).resolve().parents[1] / '.local'
CHECKED = '2026-12-27'
REVIEWED = 'a7e1b0021324e13477bbccc0d2ce685268df29f46ba5012b3ef9f25860f700ed'
AOPK = 'https://data.aopk.gov.cz/ds/'
CC = 'CC BY 4.0'
DA = 'Bod AOPK ve WGS 84, přesnost v metrech neuvedena'
DAM_INFO = {
    # Separately verified individual operator facts, NOT the RICNI_KM field.
    3052780: ('Skalka', '242,410', 'skalka/d-2615'),
    3059090: ('Kadaň', '126,0', 'kadan/d-2600'),
    3059089: ('Nechranice', '103,44', 'nechranice/d-2598'),
}
# Separate archive. These are not proven to be extant or navigable.
ARCHIVE = {
    (117, 9406): 'V roce 2017 už evidence uváděla zatopení ve vzdutí nádrže.',
    (117, 7553): 'Evidence z roku 2016 již vedla tento jez jako zaniklý.',
    (119, 8141): 'Při tehdejším průzkumu byl zachycen poškozený stupeň.',
    (121, 7052): 'V roce 2017 tu evidence uváděla pozůstatky staršího jezu.',
    (121, 7046): 'Při průzkumu zde byl zaznamenán poškozený skluz.',
    (121, 7048): 'V roce 2017 byl na místě někdejšího jezu evidován skluz.',
}
# Human-reviewed filing boundaries for this specific edition, not published
# endpoints, official start points or recommended stopping places.
FOLDERS = (
    (237, 3), (215, 4), (201, 5), (190, 6), (179, 7), (160, 8),
    (143, 9), (130, 10), (123, 11), (93, 12), (55, 13), (23, 14), (16, 15), (0, 16)
)
GAUGES = {'206000': 4, '207300': 5, '214000': 8, '215100': 12,
          '216000': 13, '219000': 14, '219500': 16}


def require(ok, label):
    if not ok:
        raise ValueError(label)


def shape_reader(key, layer=None):
    """Use only the requested file(s) in each distribution, never unpack paths."""
    with zipfile.ZipFile(LOCAL / f'ohre-water-{key}.zip') as z:
        def file(ext):
            if layer:
                return z.read(f'1/{layer}_P.{ext}')
            (name,) = [x for x in z.namelist() if x.lower().endswith('.' + ext)]
            return z.read(name)
        crs = pyproj.CRS.from_wkt(file('prj').decode('ascii'))
        require(crs.to_epsg() == (4326 if key == 135 else 5514), f'CRS changed in {key}')
        cp = file('cpg').decode('ascii').strip()
        return shapefile.Reader(shp=io.BytesIO(file('shp')), dbf=io.BytesIO(file('dbf')),
                                shx=io.BytesIO(file('shx')), encoding=cp)


def contains(polygon, x, y):
    """Odd/even crossing including holes. Only used for a locality label."""
    inside = False
    for start, end in zip(polygon.parts, list(polygon.parts[1:]) + [len(polygon.points)]):
        ring = polygon.points[start:end]
        require(ring[0] == ring[-1], 'Unclosed cadastral boundary')
        for (ax, ay), (bx, by) in zip(ring, ring[1:]):
            if (ay > y) != (by > y) and x < (bx-ax)*(y-ay)/(by-ay)+ax:
                inside = not inside
    return inside


def localities(points):
    tr = pyproj.Transformer.from_crs(4326, 5514, always_xy=True)
    projected = [(p, *tr.transform(p['lon'], p['lat'])) for p in points]
    municipalities = {r['KOD']: r['NAZEV'] for r in shape_reader('ruian', 'OBCE').iterRecords(
        fields=['KOD', 'NAZEV'])}
    seen = set()
    for sr in shape_reader('ruian', 'KATUZE').iterShapeRecords(
            fields=['KOD', 'NAZEV', 'OBEC_KOD'], bbox=(-920000, -1080000, -700000, -970000)):
        x0, y0, x1, y1 = sr.shape.bbox
        for p, x, y in projected:
            if x0 <= x <= x1 and y0 <= y <= y1 and contains(sr.shape, x, y):
                require(p['id'] not in seen, 'Ambiguous locality')
                seen.add(p['id'])
                area = sr.record['NAZEV']
                town = municipalities[sr.record['OBEC_KOD']]
                if p['kind'] != 'dam':
                    p['name'] += ' · ' + area
                p['note'] += f' Katastrální území {area}' + (f', obec {town}.' if area != town else '.')
    require(len(seen) == len(points), 'Recheck unmatched cadastral areas')
    names = Counter(p['name'] for p in points)
    for p in points:
        if names[p['name']] > 1:
            p['name'] += ' · km ' + str(p['km']).replace('.', ',')


def base(number, key, km, lat, lon):
    require(49.9 < lat < 50.6 and 12.2 < lon < 14.3 and 0 < km < 250, 'Outside reviewed area')
    return dict(id=f'w-{key}-{number}', section=next(s for low, s in FOLDERS if km >= low),
                lat=round(lat, 6), lon=round(lon, 6), accuracy=DA, km=km,
                url=AOPK + str(key), date=CHECKED, license=CC,
                source='(c) AOPK ČR · katastr ČÚZK, RÚIAN 2026')


def modern():
    layer = shape_reader(135)
    points = []
    for r in layer.iterRecords(fields=['IDVT', 'NAZEV_TOK', 'ID_PREK', 'RICNI_KM',
                                      'DATUM', 'PREK_TYP', 'ZDROJ_DAT']):
        if r['IDVT'] != 10100004:
            continue
        require(r['NAZEV_TOK'] == 'Ohře', 'Mismatched river')
        record = r['ID_PREK']
        shape = layer.shape(r.oid)
        require(len(shape.points) == 1, 'Expected one source point')
        lon, lat = shape.points[0]
        p = base(record, 135, r['RICNI_KM'], lat, lon)
        p['kmType'] = 'Pasport AOPK · RICNI_KM'
        if 'Povodí Ohře' in r['ZDROJ_DAT']:
            p['source'] = '(c) AOPK ČR · mapování Povodí Ohře · katastr ČÚZK, RÚIAN 2026'
        p['confidence'] = 'Bod a typ z pasportu, dnešní stav neověřen'
        desc = r['PREK_TYP']
        if desc == 'Most přes vodoteč':
            name, kind = 'Most', 'bridge'
            note = 'Podjezdná výška a průchodnost nejsou ověřené.'
        elif desc.startswith('Stupeň nebo jez'):
            name, kind = 'Stupeň nebo jez', 'weir'
            note = 'Pasport oba typy sdružuje. Bez ověřeného průjezdu a přenášení.'
        elif desc.startswith('Nízké stupně'):
            name, kind = 'Nízký stupeň nebo práh', 'weir'
            note = 'Výška ani možnost průjezdu nejsou potvrzené.'
        elif desc == 'Skluz':
            name, kind = 'Skluz', 'other'
            note = 'Označení v evidenci nepotvrzuje vodáckou propust ani sjízdnost.'
        elif desc == 'hráz':
            title, operator_km, suffix = DAM_INFO[record]
            name, kind = 'Hráz VD ' + title, 'dam'
            note = (f'Povodí Ohře uvádí u díla ř. km {operator_km}. '
                    'Pasport výše používá jinou kilometráž. Přístup ani přenášení neověřeno.')
            p['kmUrl'] = 'https://www.povodiohre.cz/vodni-dilo-' + suffix
            p['license'] += ' · kilometr správce je jednotlivý fakt s odkazem'
        else:
            raise ValueError('New category')
        when = datetime.strptime(r['DATUM'], '%d.%m.%Y').strftime('%d. %m. %Y') if r['DATUM'] else None
        note += ' ' + (f'Mapováno {when}.' if when else 'Datum mapování chybí.')
        p.update(name=name, kind=kind, note=note + f' ID překážky {record}.')
        points.append(p)
    require(Counter(p['kind'] for p in points) == dict(bridge=69, weir=42, dam=3, other=3),
            'Check categories, source date and geography in the new release')
    return points


def archive(points):
    dated = []
    for key in (117, 119, 121):
        for r in shape_reader(key).iterRecords():
            number = r['DBID']
            if r['NAZEV_TOK'] != 'Ohře' or (key, number) not in ARCHIVE:
                continue
            p = base(number, key, r['RICNI_KM'], r['WGS_Y'], r['WGS_X'])
            p.update(kind='other', kmType='Archiv AOPK 2017 · RICNI_KM',
                     confidence='Historický záznam, současná existence nepotvrzena',
                     name='Archiv · ' + {117:'jez', 119:'stupeň', 121:'skluz'}[key],
                     note=ARCHIVE[key, number] + f' Dnešní stav neznámý. ID záznamu {number}.')
            dated.append(p)
    require(len(dated) == len(ARCHIVE), 'Check historical IDs')
    # Proximity check only for historical annotation, never a route distance.
    geod = pyproj.Geod(ellps='WGS84')
    for r in shape_reader(128).iterRecords():
        if r['NAZEV_TOK'] != 'Ohře':
            continue
        nearby = [p for p in points if p['kind'] != 'bridge'
                  and geod.inv(p['lon'], p['lat'], r['WGS_X'], r['WGS_Y'])[2] < 40]
        if len(nearby) == 1:
            nearby[0]['note'] += (' V blízkosti je také historický záznam malé vodní elektrárny '
                                  f'(AOPK 2017, vrstva 128, ID {r["DBID"]}). Provoz neověřen.')
    return dated


def gauges():
    rows = json.loads((LOCAL / 'ohre-water-meta3.json').read_text('utf-8'))
    active = {r['id'] for r in json.loads((LOCAL / 'stations.json').read_text('utf-8'))}
    require(len(rows) == len(GAUGES), 'Recheck stations')
    for r in rows:
        number = r['objID'].removeprefix('0-203-1-')
        require(r['CEVT'] == 10100004 and r['STREAM_NAME'] == 'Ohře' and number in GAUGES,
                'Wrong ID or watercourse')
        km = r['RICKM']
        p = dict(id='w-chmu-' + number, name='Vodoměr · ' + r['STATION_NAME'], kind='gauge',
                 section=GAUGES[number], lat=r['GEOGR1'], lon=r['GEOGR2'],
                 accuracy='Souřadnice profilu ČHMÚ, přesnost v metrech neuvedena',
                 km=km, kmType='ČHMÚ · RICKM' if km is not None else 'Nedostupná',
                 source='ČHMÚ · meta3, profil HPPS', url=r['WWW_CHMI'], date=CHECKED,
                 license=CC, confidence='Identita a poloha stanice potvrzeny metadaty',
                 note=f'ČHMÚ {number}. Stanice nepotvrzuje přístup k vodě ani bezpečnost úseku.')
        if r['objID'] in active:
            p['stationId'] = r['objID']
        else:
            p['note'] += ' V aplikaci bez živých dat.'
        yield p


def main():
    rows = modern()
    rows.extend(archive(rows))
    localities(rows)
    rows.extend(gauges())
    require(len({p['id'] for p in rows}) == len(rows) == 130, 'Unexpected point count')
    rows.sort(key=lambda p: (p['section'], p['id']))
    output = LOCAL / 'ohre-water.json'
    payload = json.dumps(rows, ensure_ascii=False, allow_nan=False, indent=2)
    require(hashlib.sha256(payload.encode('utf-8')).hexdigest() == REVIEWED,
            'Source data changed. Recheck labels, sections, licenses and date before reuse.')
    output.write_text(payload, encoding='utf-8')
    print(len(rows), Counter(p['kind'] for p in rows))


if __name__ == '__main__':
    main()
