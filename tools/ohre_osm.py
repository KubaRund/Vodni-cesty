"""Separate ODbL database for the Ohře. Uses no external point data."""
from pathlib import Path
import bisect, json, sys, math
import osmium as o
import shapely as sh
from shapely.affinity import scale

ROOT=Path('.local/osm')
FILES=sorted(ROOT.glob('*.osm.pbf'))
REL=1736630
PLACES=['Marktleuthen','Cheb','Kynšperk nad Ohří','Sokolov','Loket','Karlovy Vary','Kyselka',
 'Stráž nad Ohří','Klášterec nad Ohří','Kadaň','Žatec','Louny','Libochovice','Budyně nad Ohří']
TAGS=['waterway','place','whitewater','canoe','leisure','amenity','shop','railway','tourism','highway','name','access','bridge','man_made','natural','admin_level','boundary','lock','sport','seamark:type']
FOOD={'bar','cafe','fast_food','food_court','pub','restaurant','biergarten','ice_cream'}
SHOPS={'bakery','convenience','supermarket','greengrocer','general','food'}
def classify(t):
    if t.get('waterway') in ('dam','weir'): return t['waterway']
    if t.get('waterway') in ('river','stream') and t.get('name'):return 'stream'
    if t.get('admin_level')=='2' and t.get('boundary')=='administrative':return 'border'
    if t.get('bridge') not in (None,'no') and (t.get('highway') or t.get('railway') in ('rail','narrow_gauge')):return 'bridge'
    if t.get('place') in ('city','town','village','hamlet'):return 'place'
    if t.get('natural')=='spring' and t.get('name')=='Egerquelle':return 'source'
    if t.get('leisure')=='slipway':return 'slipway'
    ww=t.get('whitewater') or t.get('whitewater:section')
    if ww in ('put_in','put_in;egress','put_in;take_out','put_in;exit'):return 'launch'
    if ww in ('egress','take_out','exit'):return 'exit'
    if ww or t.get('canoe') in ('put_in','put_in;take_out','portage','egress','take_out'):return 'whitewater'
    if t.get('tourism') in ('camp_site','caravan_site'):return 'camp'
    if t.get('railway') in ('station','halt') and t.get('name'):return 'rail'
    if t.get('highway')=='bus_stop' and t.get('name'):return 'bus'
    if t.get('amenity') in FOOD and t.get('name'):return 'food'
    if t.get('shop') in SHOPS and t.get('name'):return 'shop'
    if t.get('man_made') in ('monitoring_station','gauge') and t.get('monitoring:water_level')=='yes':return 'gauge'

def dump(data,dest):
    dest.parent.mkdir(exist_ok=True,parents=True)
    dest.write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'),allow_nan=False),encoding='utf-8')

def read():
    assert {f.stem.split('.')[0] for f in FILES}=={'karlovarsky','oberfranken','ustecky'}
    for rel in o.FileProcessor(str(FILES[0]),o.osm.RELATION).with_filter(o.filter.IdFilter([REL])):
        assert rel.tags.get('name')=='Ohře' and rel.tags.get('destination')=='Labe'
        order=[m.ref for m in rel.members if m.role=='main_stream']
        spring=next(m.ref for m in rel.members if m.role=='spring')
    dates=set()
    candidates={};ways={};needed=set()
    for f in FILES:
        fp=o.FileProcessor(str(f),o.osm.WAY).with_filter(o.filter.KeyFilter(*[x for x in TAGS if x not in ('name','highway','access')]))
        dates.add(fp.header.get('osmosis_replication_timestamp'))
        for w in fp:
            t={k:v for k,v in w.tags if k in TAGS or k.startswith('whitewater') or k=='monitoring:water_level'}
            kind=classify(t)
            if w.id in order:ways[w.id]=[n.ref for n in w.nodes];needed.update(ways[w.id])
            elif kind and kind not in ('place','source','bus'):
                ids=[n.ref for n in w.nodes]
                if not ids:continue
                needed.update(ids)
                candidates['w'+str(w.id)]=(kind,t,ids)
    assert len(dates)==1 and set(ways)==set(order)
    nodes={}
    for f in FILES:
        for i in o.FileProcessor(str(f),o.osm.NODE).with_filter(o.filter.IdFilter(list(needed))):
            nodes[i.id]=[i.location.lon,i.location.lat]
        for i in o.FileProcessor(str(f),o.osm.NODE).with_filter(o.filter.KeyFilter('place','amenity','shop','highway','whitewater','canoe','tourism','leisure','natural','railway','waterway','monitoring:water_level')):
            if not (49.97<i.location.lat<50.60 and 11.76<i.location.lon<14.20):continue
            t={k:v for k,v in i.tags if k in TAGS or k.startswith('whitewater') or k=='monitoring:water_level'}
            kind=classify(t)
            if kind and kind not in ('stream','bridge','border'):
                nodes[i.id]=[i.location.lon,i.location.lat]
                candidates['n'+str(i.id)]=(kind,t,[i.id])
    main=[]
    for idx in order:
        if main:assert main[-1]==ways[idx][0]
        main.extend(ways[idx][1:] if main else ways[idx])
    assert main[0]==spring and candidates['n'+str(spring)][0]=='source'
    assert any(t.get('name')=='Labe' and main[-1] in refs for k,t,refs in candidates.values())
    # Limit the private intermediate file to the river corridor.
    axis=metric(sh.LineString([nodes[n] for n in main]))
    kept={}
    for ident,(kind,t,refs) in candidates.items():
        if any(n not in nodes for n in refs):continue
        points=[nodes[n] for n in refs]
        xy=sh.Point(points[0]) if len(points)==1 else sh.LineString(points)
        if axis.distance(metric(xy))<=3000:kept[ident]=[kind,t,points]
    dump(dict(ways=order,axis=[nodes[i] for i in main],source=spring,mouth=main[-1],date=dates.pop(),rows=kept),ROOT/'raw.json')
    print(len(kept),'corridor candidates',flush=True)

def metric(g):
    return scale(g,xfact=71300,yfact=111200,origin=(0,0))
# Lengths in this script are solely a spatial search envelope. No route length
# or river stationing is derived from these approximations.
LIMIT={'source':1,'place':950,'bridge':0,'dam':0,'weir':0,'stream':0,
       'camp':350,'rail':1200,'bus':230,'food':175,'shop':350,
       'launch':100,'exit':100,'slipway':200,'gauge':100}
def choose(axis,geom,kind,t):
    if kind not in LIMIT or axis.distance(geom)>LIMIT[kind]:return
    if t.get('access') in ('private','no') and kind not in ('dam','weir','bridge'):return
    if kind=='stream':
        # Only end nodes connected to the main axis qualify. No invented confluences.
        if t.get('name') in ('Ohře','Eger','Labe','Elbe'):return
        pt=sh.Point(geom.coords[-1])
        if axis.distance(pt)>0.01 or axis.distance(sh.Point(geom.coords[0]))<0.01:return
        return pt,'end'
    if geom.geom_type=='Point':return geom,'node'
    if kind in ('bridge','weir','dam'):
        crossing=axis.intersection(geom)
        if crossing.geom_type=='MultiPoint' and geom.is_closed and not crossing.is_empty:
            return min(crossing.geoms,key=axis.project),'edge'
        if crossing.geom_type!='Point' or crossing.is_empty:return
        return crossing,'cross'
    # Actual source vertex, no guessed address or assumed gate.
    if not geom.is_closed:return
    return min((sh.Point(xy) for xy in geom.coords),key=axis.distance),'vertex'

def extract(r):
    line=sh.LineString(r['axis']);axis=metric(line)
    tags=r['rows']
    cuts={}
    border=[]
    for ident,(kind,t,c) in tags.items():
        if kind=='place' and t.get('name') in PLACES and len(c)==1:
            cuts[t['name']]=axis.project(metric(sh.Point(c[0])))
        if kind=='border' and len(c)>1:
            for p in sh.get_parts(line.intersection(sh.LineString(c))):
                if p.geom_type=='Point':border.append(axis.project(metric(p)))
    assert border and len(cuts)==len(PLACES)
    breaks=[cuts[PLACES[0]],min(border),*[cuts[s] for s in PLACES[1:]]]
    assert len(breaks)==15 and breaks==sorted(breaks)
    # Keep every original vertex. Two adjacent parts share an existing vertex.
    distances=[0]
    for a,b in zip(axis.coords,list(axis.coords)[1:]):distances.append(distances[-1]+math.dist(a,b))
    ends=[0]+[min(range(len(distances)),key=lambda i:abs(distances[i]-d)) for d in breaks]+[len(distances)-1]
    result={'license':'ODbL 1.0','author':'© OpenStreetMap contributors',
            'notice':'https://www.openstreetmap.org/copyright','terms':'https://opendatacommons.org/licenses/odbl/1-0/',
            'snapshot':r['date'],'relation':REL,'ways':r['ways'],
            'lines':[r['axis'][a:b+1] for a,b in zip(ends,ends[1:])],
            'rows':[],'plans':{}}
    for ident,(kind,t,c) in sorted(tags.items()):
        if kind not in LIMIT or (kind=='place' and not t.get('name')):continue
        geom=metric(sh.Point(c[0]) if len(c)==1 else sh.LineString(c))
        match=choose(axis,geom,kind,t)
        if not match:continue
        p,how=match
        distance=axis.project(p)
        sec=bisect.bisect_right(breaks,distance+0.001)+1
        if kind=='source' and ident!='n'+str(r['source']):continue
        if kind=='place' and t.get('name') in PLACES:sec=2 if t['name']==PLACES[0] else PLACES.index(t['name'])+3
        name=t.get('name','')
        detail=next((t[k] for k in ('whitewater','tourism','railway','amenity','shop','waterway','place','highway','leisure','natural') if t.get(k)),'')
        if kind=='gauge':detail='monitoring:water_level=yes'
        if kind=='food':detail=t['amenity']
        row=dict(id=ident,kind='tributary' if kind=='stream' else kind,section=sec,name=name,
                 lat=round(p.y/111200,7),lon=round(p.x/71300,7),method=how,tag=detail)
        if how in ('cross','edge'):
            result['plans'][ident]=dict(feature=[c])
        if t.get('access') in ('no','private','customers','permit'):row['access']=t['access']
        # Source order only, no calculated river km.
        result['rows'].append((distance,row))
    result['rows'].append((axis.length,dict(section=16,id='n'+str(r['mouth']),kind='mouth',name='Ohře × Labe',
                   lon=r['axis'][-1][0],lat=r['axis'][-1][1],method='node',tag='river')))
    result['rows']=[row for _,row in sorted(result['rows'],key=lambda x:x[0])]
    return result

if __name__=='__main__':
    if '--read' in sys.argv:read()
    raw=json.loads((ROOT/'raw.json').read_text(encoding='utf-8'))
    dump(extract(raw),Path('data/osm/ohre.json'))
