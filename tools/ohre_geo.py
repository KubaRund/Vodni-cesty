"""Extract only ČÚZK HY_P water features intersecting the Czech Ohře axis."""
import argparse
import hashlib
import json
import math
import time
import xml.etree.ElementTree as ET
from bisect import bisect_right
from collections import Counter, defaultdict
from pathlib import Path

if __package__:
    from .geometry import (BOXES, CATALOG, CRS, NS, WFS, download, read_points, simplify,
                           verify_license)
else:
    from geometry import (BOXES, CATALOG, CRS, NS, WFS, download, read_points, simplify,
                          verify_license)

LOCAL = Path(__file__).resolve().parents[1] / ".local"
CACHE = LOCAL / "hyohre"
OHRE_BOXES = [
    (50.035,12.18,50.175,12.275), (50.035,12.275,50.175,12.35),
    *BOXES[7:],
    (50.305,13.83,50.395,13.995),
    (50.335,13.995,50.425,14.11),
    (50.335,14.11,50.425,14.225),
    (50.425,14.025,50.555,14.17),
]
# Editorial section breaks at the start of actual features. Recheck if the graph changes.
CUTS = [0,29,101,136,156,183,213,260,290,308,341,374,413,420]
GRAPH = "e71c06b4949ad9b991efc94ad410a27560098b68466d9bb941cd94419cd8cda6"
XLINK = "{http://www.w3.org/1999/xlink}href"
SOURCE = "ČÚZK · INSPIRE HY_P (ZABAGED®)"
LICENCE = "CC BY 4.0"


def merged(boxes):
    return min(b[0] for b in boxes), min(b[1] for b in boxes), max(b[2] for b in boxes), max(b[3] for b in boxes)


GROUPS = [merged(OHRE_BOXES[i:i+3]) for i in range(0,len(OHRE_BOXES),3)]
DETAIL_BOXES = OHRE_BOXES + [(50.343,13.065,50.38,13.115),(50.385,13.92,50.415,13.96)]


def covered(a, b, boxes):
    """Check the entire parameter interval of a segment, including box seams."""
    intervals=[]
    for south,west,north,east in boxes:
        start, end = 0., 1.
        for x,y,lo,hi in ((a[0],b[0],west,east),(a[1],b[1],south,north)):
            if x==y:
                if not lo<=x<=hi:
                    end=-1
            else:
                l,r=sorted(((lo-x)/(y-x),(hi-x)/(y-x)))
                start,end=max(start,l),min(end,r)
        if end>=start:
            intervals.append((start,end))
    right=0.
    for start,end in sorted(intervals):
        if start>right:
            return False
        right=max(right,end)
    return right>=1.


def check_page(root, layer):
    elements = root.findall('w:member/p:'+layer,NS)
    if (root.tag != f"{{{NS['w']}}}FeatureCollection"
            or int(root.get("numberReturned", "-1")) != len(elements)
            or len(root.findall('w:member',NS)) != len(elements)
            or root.get("numberMatched","unknown") not in {"unknown",str(len(elements))}
            or "next" in root.attrib or len(elements)>=1000):
        raise ValueError(f"Neúplný výřez {layer}, zmenši dotaz.")
    return elements


def block(name, url, reuse):
    filename = CACHE / name
    if reuse:
        return filename.read_bytes()
    time.sleep(0.65)
    data = download(url)
    filename.write_bytes(data)
    return data


def layer_data(layer, dates, reuse):
    result = {}
    boxes = DETAIL_BOXES if layer in {"Crossing","Watercourse","LandWaterBoundary"} else GROUPS
    for box in boxes:
        bbox = ",".join(map(str,box))
        url = (f"{WFS}?service=wfs&version=2.0.0&request=GetFeature&typeNames=hy-p:{layer}"
               f"&srsName={CRS}&count=1000&bbox={bbox},{CRS}")
        root = ET.fromstring(block(layer+"-"+bbox+".xml",url,reuse))
        dates.add(root.attrib["timeStamp"][:10])
        for el in check_page(root,layer):
            k = el.attrib[f"{{{NS['g']}}}id"]
            shape = el.find("p:geometry/g:LineString", NS)
            names = tuple(n.text for n in el.findall("p:geographicalName//n:text",NS) if n.text)
            if shape is None or (layer=="Watercourse" and not names):
                continue
            if layer=="Crossing":
                typ = el.find("p:type",NS)
                if typ is None or typ.get(XLINK,"").split("/")[-1] != "bridge":
                    continue
            level = el.findtext("p:level",namespaces=NS)
            known = el.findtext("p:delineationKnown",namespaces=NS)
            row = (names,[tuple(x) for x in read_points(shape)],level,known)
            if result.setdefault(k,row)!=row:
                raise ValueError(f"Změna prvku {k} mezi výřezy.")
    return result


def order(lines):
    start = {points[0]: k for k, points in lines.items()}
    heads = set(start) - {points[-1] for points in lines.values()}
    if len(heads) != 1 or len(start) != len(lines):
        raise ValueError("Chybí jediný počátek nebo se osa větví.")
    result, current = [], heads.pop()
    while current in start:
        k = start.pop(current)
        result.append(k)
        current = lines[k][-1]
    if start or current in {pts[0] for pts in lines.values()}:
        raise ValueError("Nesouvislá nebo cyklická osa.")
    return result


def cells(a, b):
    # 0.01-degree search grid. Membership never implies a confirmed crossing.
    x1, x2 = sorted((math.floor(a[0]*100), math.floor(b[0]*100)))
    y1, y2 = sorted((math.floor(a[1]*100), math.floor(b[1]*100)))
    for i in range(x1, x2+1):
        for j in range(y1, y2+1):
            yield i, j


def index(lines):
    grid = defaultdict(list)
    for k, points in lines.items():
        for i, (a, b) in enumerate(zip(points, points[1:])):
            for cell in cells(a,b):
                grid[cell].append((k, i, a, b))
    return grid


def cross(a, b, c, d):
    # Intersect segments in the source lon/lat plane. Ignore overlapping lines.
    u, v = b[0]-a[0], b[1]-a[1]
    w, z = d[0]-c[0], d[1]-c[1]
    divisor = u*z-v*w
    if not divisor:
        return None
    dx, dy = c[0]-a[0], c[1]-a[1]
    t = (dx*z-dy*w)/divisor
    s = (dx*v-dy*u)/divisor
    if 0 <= t <= 1 and 0 <= s <= 1:
        return round(a[0]+t*u,8), round(a[1]+t*v,8)
    return None


def hits(grid, points):
    result = {}
    for c, d in zip(points, points[1:]):
        for cell in cells(c,d):
            for k, i, a, b in grid.get(cell,()):
                pt = cross(a,b,c,d)
                if pt is not None:
                    result[pt] = (k,i)
    return result


def local_lines(lines, point, metres):
    # Preserve complete source segments touching this window. Never link gaps.
    dx, dy = metres/71000, metres/111000
    x, y = point
    result = []
    for line in lines.values():
        part = []
        for a,b in zip(line,line[1:]):
            if (max(a[0],b[0]) >= x-dx and min(a[0],b[0]) <= x+dx and
                    max(a[1],b[1]) >= y-dy and min(a[1],b[1]) <= y+dy):
                if not part:
                    part=[a]
                    result.append(part)
                part.append(b)
            else:
                part=[]
    return result


def subset(grid, lines, pt, radius):
    x,y=pt
    around = cells((x-radius/71000,y-radius/111000), (x+radius/71000,y+radius/111000))
    keys = sorted({row[0] for cell in around for row in grid.get(cell,())})
    return local_lines({k:lines[k] for k in keys},pt,radius)


def write_local(name, obj):
    target = LOCAL / name
    pending = target.with_suffix('.pending')
    pending.write_text(json.dumps(obj,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf-8')
    pending.replace(target)


def build(reuse=False):
    CACHE.mkdir(parents=True,exist_ok=True)
    verify_license(json.loads(block("catalog.jsonld",CATALOG,reuse)))
    dates=set()
    water=layer_data("Watercourse",dates,reuse)
    banks={k:r[1] for k,r in layer_data("LandWaterBoundary",dates,reuse).items()}
    structures={}
    for layer in ("DamOrWeir","Crossing","Ford","Lock","Falls"):
        structures.update(layer_data(layer,dates,reuse))
    if len(dates)!=1:
        raise ValueError(f"Zkontroluj datum výřezů {dates}.")
    day=dates.pop()
    full={k:r[1] for k,r in water.items() if r[0]==('Ohře',)}
    route=order(full)
    for line in full.values():
        if not all(covered(a,b,DETAIL_BOXES) and covered(a,b,GROUPS) for a,b in zip(line,line[1:])):
            raise ValueError("Chybí část dotazovaného území. Rozšiř výběr pro celou osu.")
    if hashlib.sha256('|'.join(route).encode()).hexdigest()!=GRAPH:
        raise ValueError("Osa se změnila. Ověř začátky úseků a hráze před dalším sestavením.")
    pos={k:i for i,k in enumerate(route)}
    surface={k:full[k] for k in route if water[k][2:]==('onGroundSurface','true')}
    excluded={k:full[k] for k in route if k not in surface}
    if len(excluded)!=4 or any(water[k][2:]!=('underground','false') for k in excluded):
        raise ValueError("Jiný rozsah nevymezených částí toku.")
    axis=index(surface)
    boundary=index(banks)
    endpoints={pt:k for k,vs in surface.items() for pt in (vs[0],vs[-1])}
    last=full[route[-1]][-1]
    geofile=json.loads((LOCAL/'geometry.json').read_bytes())
    if (geofile['url']!=CATALOG or geofile['license']!=LICENCE or geofile['year']!=day[:4]):
        raise ValueError("Ověř původ a rok podkladu Vltavy.")
    vltava=[x for x in geofile["lines"] if x['river']=='Vltava']
    if not vltava:
        raise ValueError("Chybí Vltava.")
    newlines=[{"river":"Ohře","points":simplify(vs)} for vs in surface.values()]
    geofile["lines"]=vltava+newlines

    def section(k):
        return 2+bisect_right(CUTS,pos[k])

    sections=[]
    for i,cut in enumerate(CUTS):
        end=CUTS[i+1] if i+1<len(CUTS) else len(route)
        keys=route[cut:end]
        sections.append(dict(section=i+3,start=full[keys[0]][0],end=full[keys[-1]][-1],
                             first=sum(k in surface for k in route[:cut]),
                             count=sum(k in surface for k in keys),
                             gaps=[k for k in keys if k not in surface]))

    rows=[]
    plans={}
    def add(ref, k, pt, title, kind, accuracy, confidence, note, feature=None, refs=None):
        code='g-'+hashlib.sha256(ref.encode()).hexdigest()[:12]
        if not title:
            title={'bridge':'Most přes Ohři','barrier':'Hráz nebo jez','other':'Brod'}[kind]
            title+=' · '+code[2:7].upper()
            note+=' Krátký kód nahrazuje chybějící vlastní název.'
        row=dict(id=code,name=title,kind=kind,section=section(k),lat=pt[1],lon=pt[0],
                 accuracy=accuracy+' Číselná přesnost neuvedena.',km=None,kmType="Nedostupná",
                 source=SOURCE,url=CATALOG,date=day,license=LICENCE,confidence=confidence,
                 note=note+' ČÚZK '+ref+'.')
        rows.append((pos[k],row))
        if feature:
            radius=220
            plans[code]=dict(feature=feature,river=subset(axis,surface,pt,radius),
                             banks=subset(boundary,banks,pt,radius),source=SOURCE,url=CATALOG,
                             license=LICENCE,date=day,ref=', '.join(refs or [ref]))

    labe=[]
    for ref,(names,line,level,known) in sorted(water.items()):
        if len(names)!=1 or names==('Ohře',) or (level,known)!=('onGroundSurface','true'):
            continue
        if names==('Labe',):
            if last in (line[0],line[-1]):
                labe.append(ref)
            continue
        for direction in (-1,0):
            pt=line[direction]
            if pt not in endpoints:
                continue
            k=endpoints[pt]
            branch=local_lines({ref:line},pt,220)
            if direction==-1:
                add(ref,k,pt,'Soutok · '+names[0],'tributary','Společný uzel os toků.',
                    'Shodný koncový bod v datech ČÚZK',
                    'Pojmenovaná osa zde končí na ose Ohře. Uzel nepotvrzuje aktuální proudění ani přístup.',branch)
            else:
                add(ref,k,pt,'Odbočení · '+names[0],'other','Společný uzel os toků.',
                    'Shodný počáteční bod v datech ČÚZK',
                    'Pojmenovaná osa zde začíná na ose Ohře. Směr proudění a přístup nejsou ověřeny.',branch)
    if len(labe)!=2:
        raise ValueError("Chybí společný koncový uzel Ohře s oběma úseky Labe.")
    add(route[-1],route[-1],last,'Ústí Ohře do Labe','mouth','Společný uzel tří linií.',
        'Ověřeno topologií os Ohře a Labe','Koncový bod osy Ohře se shoduje s uzlem Labe. Přístup neověřen.',
        local_lines({k:water[k][1] for k in labe},last,220),labe)

    hidden=index(excluded)
    for ref,(names,line,_,_) in sorted(structures.items()):
        title=names[0] if len(names)==1 else ''
        match=hits(axis,line)
        layer=ref.split('.')[0]
        if not match:
            # Only the dam line is delineated. The underground axis is not rendered.
            if layer=='DamOrWeir' and title in {'Skalka','Nechranice','Kadaňský stupeň'}:
                under=hits(hidden,line)
                if len(under)!=1:
                    raise ValueError('Ověř rozsah hráze '+title)
                k=next(iter(under.values()))[0]
                x,y=full[k][0]
                pt=min(line,key=lambda v: ((x-v[0])*71000)**2+((y-v[1])*111000)**2)
                add(ref,k,pt,title,'dam','Původní vrchol linie hráze u mezery v ose.',
                    'Poloha na doložené linii objektu',
                    'Přesné vymezení podzemní části osy chybí. Bod označuje hráz, nikoli průjezd nebo místo přenášení.',[line])
            continue
        if len(match)!=1 or layer not in {'DamOrWeir','Crossing','Ford'}:
            raise ValueError('Ručně prověř více průsečíků nebo nový typ: '+ref)
        pt,(k,_) = next(iter(match.items()))
        k=endpoints.get(pt,k)
        refs=[ref]
        notes={'bridge':'Křížení mostní linie s osou řeky. Podjezdná výška a průjezdnost nejsou ověřené.',
               'other':'Křížení evidované jako brod. Přístup a použitelnost nejsou ověřené.',
               'weir':'Jez podle názvu v datech. Bez ověřeného přenášení nebo průjezdu.',
               'barrier':'Společná třída hrází a jezů. Přesný druh, přístup a průjezd nejsou ověřené.'}
        kind={'Crossing':'bridge','Ford':'other','DamOrWeir':'barrier'}[layer]
        if layer=='DamOrWeir' and title:
            if 'jez' in title.casefold().split():
                kind='weir'
            # Separate, nearby pieces bearing the same official name, never joined.
            for other,(labels,part,_,_) in sorted(structures.items()):
                if (other!=ref and other.startswith('DamOrWeir.') and labels==names
                        and local_lines({other:part},pt,100) and not hits(axis,part)):
                    refs.append(other)
        add(ref,k,pt,title,kind,'Odvozený průsečík dvou původních linií.',
            'Geometrické křížení podle ČÚZK',notes[kind],
            [structures[s][1] for s in refs],refs)

    records=[row for _,row in sorted(rows,key=lambda x:(x[0],x[1]['id']))]
    if len(records)!=len({r['id'] for r in records}):
        raise ValueError("Duplicitní identifikátor objektu.")
    for item in sections:
        item['poi']=sum(r['section']==item['section'] for r in records)
        item['plans']=sum(r['section']==item['section'] and r['id'] in plans for r in records)
    for name,obj in [('geometry2.json',geofile),('ohre-geo.json',records),
                     ('ohre-plans.json',plans),('ohre-sections.json',sections)]:
        write_local(name,obj)
    print(day,len(newlines),"linií Ohře",len(vltava),"linií Vltavy",len(plans),"půdorysů")
    print(Counter(r['kind'] for r in records))


if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--reuse",action="store_true",help="Použít lokální odpovědi WFS bez sítě.")
    build(parser.parse_args().reuse)
