"""Check the deliverable, not an intermediate build directory."""
from pathlib import Path
import json,sys,zipfile
p=Path(sys.argv[1] if len(sys.argv)>1 else 'out/Vodni-cesty-0.1.0.apk')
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
    print('APK integrity and packaged pilot OK',len(stations),'stations',len(geo['lines']),'separate lines')
