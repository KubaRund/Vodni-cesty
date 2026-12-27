"""Check the deliverable, not an intermediate build directory."""
from pathlib import Path
import json,sys,zipfile
p=Path(sys.argv[1] if len(sys.argv)>1 else 'out/Vodni-cesty-0.2.0.apk')
assert p.is_file(),'Installable APK missing'
with zipfile.ZipFile(p) as z:
    assert z.testzip() is None
    assert {'AndroidManifest.xml','classes.dex','resources.arsc','assets/index.html'} <= set(z.namelist())
    assert all(not x.endswith(('.jks','.keystore','.env','.py','.log','.p12','.db','.sqlite')) for x in z.namelist())
    stations=json.loads(z.read('assets/stations.json'))
    water=json.loads(z.read('assets/water.json'))
    geo=json.loads(z.read('assets/geometry.json'))
    assert {s['river'] for s in stations}=={'Ohře','Vltava'}
    assert len(stations)>=16 and len({s['id'] for s in stations})==len(stations)
    assert '0-203-1-110200' not in water
    assert next(s for s in stations if s['profile']=='307039')['id']=='0-203-1-CB110100'
    assert all(water[s['id']]['objList'][0]['objID']==s['id'] for s in stations)
    assert {line['river'] for line in geo['lines']}=={'Ohře','Vltava'}
    assert geo['source'] and geo['license']
    import hashlib,re,datetime
    atlas=json.loads(z.read('assets/atlas.json'))
    links=set(json.loads(z.read('assets/links.json')))
    osm=json.loads(z.read('assets/osm.json'))
    assert z.read('assets/osm.json')==Path('data/osm/ohre.json').read_bytes()
    assert len(atlas['parts'])==len(osm['lines'])==16
    assert {r['section'] for r in atlas['rows']}==set(range(1,17))
    assert {r['section'] for r in osm['rows']}==set(range(1,17))
    assert all(a[-1]==b[0] for a,b in zip(osm['lines'],osm['lines'][1:]))
    assert all(s.startswith('https://') for s in links)
    ids=set()
    for r in atlas['rows']+osm['rows']:
        assert re.fullmatch('[a-z0-9-]+',r['id']) and r['id'] not in ids,r['id']
        ids.add(r['id'])
        assert (r['lat'] is None and r['lon'] is None) or (49.9<=r['lat']<=50.7 and 11.7<=r['lon']<=14.3)
        if 'method' in r:
            assert 'km' not in r and 'https://www.openstreetmap.org/'+('node' if r['id'][0]=='n' else 'way')+'/'+r['id'][1:] in links
            continue
        assert all(r.get(k) for k in ['name','source','url','license','date','confidence','accuracy','kmType','note']),r['id']
        assert r['url'] in links and ('kmUrl' not in r or r['kmUrl'] in links)
        assert r.get('km') is None or isinstance(r['km'],(float,int))
        datetime.date.fromisoformat(r['date'])
        if r.get('stationId'):assert r['stationId'] in water
    assert {r.get('planId',r['id']) for r in atlas['rows']}>=atlas['plans'].keys()
    assert set(osm['plans'])<=set(r['id'] for r in osm['rows'])
    for plan in list(atlas['plans'].values())+list(osm['plans'].values()):
        assert plan['feature'] and all(len(line)>=2 for line in plan['feature'])
    assert all(plan.get('river') and plan.get('source') and plan.get('license') for plan in atlas['plans'].values())
    for key,pic in atlas['photos'].items():
        assert key in ids and pic['author'] and pic['license'] and pic['url'] in links and pic['terms'] in links
        datetime.date.fromisoformat(pic['date'])
        assert re.fullmatch(r'p[0-9]+\.jpg',pic['file'])
        jpg=z.read('assets/'+pic['file'])
        assert jpg[:2]==b'\xff\xd8' and hashlib.sha256(jpg).hexdigest()==pic['sha256']
    assert {s for s in z.namelist() if s.endswith('.jpg')}=={'assets/'+f['file'] for f in atlas['photos'].values()}
    print('Ohre checked:',len(atlas['rows']),len(osm['rows']),len(atlas['photos']),'images')
    print('APK integrity and packaged pilot OK',len(stations),'stations',len(geo['lines']),'separate lines')
