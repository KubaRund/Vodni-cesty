"""Assemble the non-OSM Ohře catalog. Do not mix OSM into these records."""
from pathlib import Path
from urllib.parse import urlparse
import json, math, re, hashlib, shutil
BASE=Path('.local')
RESULT=BASE/'android2'
OSM=Path('data/osm/ohre.json')
LABELS=['Pramen – Marktleuthen','Marktleuthen – hranice','Hranice – Cheb','Cheb – Kynšperk',
 'Kynšperk – Sokolov','Sokolov – Loket','Loket – Karlovy Vary','Karlovy Vary – Kyselka',
 'Kyselka – Stráž nad Ohří','Stráž n. O. – Klášterec n. O.','Klášterec – Kadaň','Kadaň – Žatec',
 'Žatec – Louny','Louny – Libochovice','Libochovice – Budyně','Budyně – Litoměřice']
SOURCES=[
 ('WWA Hof · společný úsek 5_F002_CZ','https://www.wwa-ho.bayern.de/themen/fluesse_seen/umsetzungskonzepte_wrrl/doc/5_f002/1_uebersicht.pdf#page=1'),
 ('ČÚZK · RÚIAN','https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_RUIAN-STATY-SHP.jsonld'),
 ('ČÚZK · adresy','https://atom.cuzk.cz/api/responses/CZ-00025712-CUZK_AD.jsonld'),
 ('AOPK · pasport','https://data.aopk.gov.cz/ds/135'),
 ('AOPK · starší evidence','https://data.aopk.gov.cz/sds/8'),
 ('© OpenStreetMap contributors','https://www.openstreetmap.org/copyright'),
 ('Licence ODbL 1.0','https://opendatacommons.org/licenses/odbl/1-0/'),
 ('Ohře · průvodce Vodácké navigace','https://www.vodackanavigace.cz/ohre-vodacky-pruvodce'),
 ('Ohře · Raft.cz','https://www.raft.cz/CECHY/ohre.aspx'),
 ('Ohře · Dronte','https://www.dronte.cz/cs/rivers/72-ohre'),
 ('OSM · samostatný soubor','https://github.com/KubaRund/Vodni-cesty/blob/a4b89d5bae39f47fec912a0fa91ff8f4944c17fb/data/osm/ohre.json'),
]
# Checked individually against the object, source title, metadata and visible subject.
# An image of a reservoir is never offered as a diagram of its dam.
PHOTOS={
 'de-source':(58439776,'Pramen Ohře ve Smrčinách'),
 'g-04d8a9338fb1':(163975121,'Loket · pohled na horní jez z výšky'),
 'g-e12ff776f3a6':(199807803,'Loket · dolní jez'),
 'g-a3e7259580c5':(61581532,'Karlovy Vary · Tuhnický jez'),
 'g-cf4d53614c34':(11190539,'Radošov · krytý most'),
 'g-631f29ccc9f0':(49635218,'Skalka · vodní plocha nádrže'),
 'g-062aeb4bd815':(40975039,'Nechranice · pohled od hráze na nádrž'),
 'g-5ec4506612e1':(106793805,'Litoměřice · soutok Ohře a Labe')}
NAMES={'g-04d8a9338fb1':'Loket · horní jez','g-e12ff776f3a6':'Loket · dolní jez',
       'g-cf4d53614c34':'Radošov · krytý most'}
DAMS={'w-135-3052780':'g-631f29ccc9f0','w-135-3059089':'g-062aeb4bd815','w-135-3059090':'g-f082b12b7842'}

def facts():
    def record(key,name,section,kind,source,url,note,km=None):
        return dict(id=('de-' if section<=2 else 'cz-')+key,section=section,name=name,kind=kind,lat=None,lon=None,km=km,
          kmType='LfU Bayern · Eger, německá kilometráž' if km is not None else 'Nedostupná',
          license='Jednotlivý fakt a odkaz · bez převzetí textu',source=source,url=url,note=note,date='2026-12-27',
          confidence='Úřední zdroj · rozsah viz originál',accuracy='Bez bodu v této vrstvě')
    return [
     record('source','Pramen Ohře · Egerquelle',1,'source','Bayerisches Landesamt für Umwelt',
       'https://www.lfu.bayern.de/wasser/hw_risikomanagement_umsetzung/hwrm_plan_elbe/einzugsgebiet/index.htm',
       'Pramen leží na severozápadním svahu Schneebergu ve Smrčinách. Průběh toku je na samostatné mapě OSM. Nejde o ověřený nástup.'),
     record('zone','Bavorská evidence záplavového území',1,'other','Landkreis Wunsiedel i. Fichtelgebirge',
       'https://www.landkreis-wunsiedel.de/landratsamt/wasserwirtschaft/ueberschwemmungsgebiete/gebiet-eger',
       'Okres popisuje podklady k záplavovému území mezi německými km 0 a 45,2. Jde o místní systém. Čísla nelze přímo srovnávat s českými.'),
     record('reserve','Egertal bei Neuhaus · zákaz plavby v rezervaci',2,'restriction','Regierung von Oberfranken · NSG 054',
       'https://www.regierung.oberfranken.bayern.de/mam/service/umwelt/natur/54_02_egertal_bei_neuhaus_verordnung.pdf',
       'V hranicích této rezervace zakazuje § 4 odst. 2 body 4 a 5 táboření a plavbu na Eger. Výjimky upravuje § 5. Zákaz se nevztahuje automaticky na celý úsek v nabídce. Ověř oficiální vymezení a změny předpisu.'),
     record('jakubov','Jakubov · historická nehoda u jezu',9,'warning','HZS Karlovarského kraje',
       'https://hzscr.gov.cz/docDetail.aspx?docid=21886578&doctype=ART',
       'Hasiči popsali převrácení raftu u jezu za zvýšené hladiny. Historická událost neurčuje aktuální podmínky ani způsob průjezdu.'),
     record('kadan','Nádrž Kadaň · omezení motorových plavidel',12,'restriction','Povodí Ohře',
       'https://www.povodiohre.cz/vodni-dilo-kadan/d-2600',
       'Správce uvádí zákaz provozu plavidel se spalovacím motorem. Podmínky pro pádlování ověř samostatně.'),
     record('nechranice','Nádrž Nechranice · omezení motorových plavidel',12,'restriction','Povodí Ohře',
       'https://www.povodiohre.cz/vodni-dilo-nechranice/d-2598',
       'Správce uvádí zákaz provozu plavidel se spalovacím motorem. Mapa míst pro rybáře sama nezaručuje veřejný nástup pro vodáky.'),
     record('markt','Marktleuthen · 53201505',2,'gauge','HND Bayern · LfU',
       'https://www.hnd.bayern.de/pegel/oberer_main_elbe/marktleuthen-53201505/stammdaten?days=365',
       'Profil Eger. Hodnoty z Bavorska se v aplikaci živě neobnovují.',25.95),
     record('hohen','Hohenberg · 53202508',2,'gauge','HND Bayern · LfU',
       'https://www.hnd.bayern.de/pegel/oberer_main_elbe/hohenberg-53202508/stammdaten?days=1',
       'Profil Eger před hranicí. Hodnoty z Bavorska se v aplikaci živě neobnovují.',2.56)]

def load(p):return Path(p).read_text(encoding='utf-8-sig')
def data(name):return json.loads(load(BASE/('ohre-'+name+'.json')))
def dump(path,d):path.write_text(json.dumps(d,ensure_ascii=False,allow_nan=False,separators=(',',':')),encoding='utf-8')
def separation(a,b):
    return math.hypot((a['lon']-b['lon'])*71300,(a['lat']-b['lat'])*111200)
def matches(water,geo):
    # A reciprocal unambiguous proximity within 6 m can share a card.
    # Three large dams were checked individually by name and institution.
    pairs=[]
    for w in water:
        for g in geo:
            if ((w['kind']=='bridge' and g['kind']=='bridge') or
                (w['kind']=='weir' and g['kind'] in ('weir','barrier'))) and separation(w,g)<=6:
                pairs.append((w['id'],g['id']))
    out={a:b for a,b in pairs if sum(a==x or b==y for x,y in pairs)==1}
    for a,b in DAMS.items():
        if any(w['id']==a for w in water) and any(g['id']==b for g in geo):out[a]=b
    return out

def checked_url(url):
    p=urlparse(url)
    return p.scheme=='https' and p.hostname and not p.username and not p.password and not re.search(r'[\s\\<>"]',url)

def assemble(core=False):
    RESULT.mkdir(exist_ok=True)
    geo=data('geo'); water=data('water');places=[] if core else data('places')
    plans=data('plans'); sections=data('sections')
    index={r['id']:r for r in geo}
    pairs=matches(water,geo);reverse={v:k for k,v in pairs.items()}
    for w in water:
        if w['id'] not in pairs:continue
        g=index[pairs[w['id']]]
        w['section']=g['section']
        w['geometry']=g
        w['planId']=g['id']
        if g['id'] in NAMES:w['name']=NAMES[g['id']]
        elif g['kind']=='bridge' and '·' not in g['name']:w['name']=g['name']+' · '+w['name']
        elif w['kind']=='weir' and g['kind'] in ('barrier','weir') and not g['name'].startswith('Hráz nebo jez'):
            w['name']=g['name']+' · '+w['name']
    rows=facts()+water+places+[g for g in geo if g['id'] not in reverse]
    rows.sort(key=lambda r:r['section'])
    src={} if core else {p['id']:p for p in json.loads(load(BASE/'media/sources.json'))}
    photos={}
    more=BASE/'extra-media'
    extra={} if core else json.loads(load(more/'extra.json'))
    if extra:src.update({p['id']:p for p in json.loads(load(more/'sources.json'))})
    for gid,(pid,label) in ({} if core else {**PHOTOS,**extra}).items():
        key=reverse.get(gid,gid)
        assert any(p['id']==key for p in rows),key
        ref=src[pid];m=ref['meta']
        assert m['LicenseShortName'] in ('CC BY 4.0','CC BY-SA 4.0','CC BY-SA 3.0') and not m.get('Restrictions')
        jpg=(more if gid in extra else BASE/'media')/f'{pid}.jpg'
        name=f'p{pid}.jpg'
        assert jpg.read_bytes().startswith(b'\xff\xd8')
        photos[key]=dict(label=label,author=m['Artist'],license=m['LicenseShortName'],terms=m['LicenseUrl'],
                         date=m['DateTimeOriginal'][:10],url=ref['url'],file=name,original=ref['title'],
                         checked='2026-12-27',sha256=hashlib.sha256(jpg.read_bytes()).hexdigest())
        shutil.copyfile(jpg,RESULT/name)
    atlas=dict(parts=LABELS,sections=sections,rows=rows,photos=photos,plans=plans,sources=SOURCES)
    osm=json.loads(load(OSM))
    links=set(url for _,url in SOURCES)
    for r in rows+geo+list(photos.values())+list(plans.values()):
        links.update(r[k] for k in ('url','terms','kmUrl') if k in r)
    for p in osm['rows']:
        links.add('https://www.openstreetmap.org/'+('node' if p['id'][0]=='n' else 'way')+'/'+p['id'][1:])
    for s in links:
        if not checked_url(s):raise ValueError(s)
    assert len({r['id'] for r in rows})==len(rows)
    dump(RESULT/'atlas.json',atlas)
    dump(RESULT/'links.json',sorted(links))
    print(len(rows),'cards,',len(pairs),'paired features,',len(plans),'plans,',len(photos),'photos,',len(links),'links')
if __name__=='__main__':
    import sys
    assemble('--core' in sys.argv)
