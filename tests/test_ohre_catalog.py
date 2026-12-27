import json
from pathlib import Path
import unittest
from tools.ohre_catalog import OSM, matches, checked_url, facts, LABELS

def point(key,x,kind):
    return {'id':key,'lat':50.1,'lon':12+x/71300,'kind':kind}

class TestCatalog(unittest.TestCase):
    def test_strict_kind_and_mutual_uniqueness(self):
        bridge=point('b',0,'bridge')
        self.assertEqual(matches([bridge],[point('a',1,'weir')]),{})
        self.assertEqual(matches([bridge],[point('a',1,'bridge'),point('c',3,'bridge')]),{})
        self.assertEqual(matches([bridge,point('d',2,'bridge')],[point('a',1,'bridge')]),{})
        self.assertEqual(matches([bridge],[point('a',4,'bridge')]),{'b':'a'})
        self.assertEqual(matches([bridge],[point('a',8,'bridge')]),{})
    def test_no_coordinates_for_region_wide_restriction(self):
        reserve=next(r for r in facts() if r['id']=='de-reserve')
        self.assertIsNone(reserve['lat'])
        self.assertTrue('zákaz' in reserve['name'])
        self.assertEqual(reserve['section'],2)
    def test_separate_bavarian_stationing(self):
        gauges=[r for r in facts() if r['kind']=='gauge']
        self.assertEqual([r['km'] for r in gauges],[25.95,2.56])
        self.assertTrue(all('německá' in r['kmType'] for r in gauges))
    def test_links_are_https_without_credentials(self):
        self.assertTrue(checked_url('https://example.org/a'))
        for url in ['http://example.org/a','data:x','javascript:x','https://a:b@example.org','https://example.org/a b']:
            self.assertFalse(checked_url(url))
    def test_osm_is_standalone(self):
        data=json.loads(OSM.read_bytes())
        self.assertEqual(data['license'],'ODbL 1.0')
        self.assertEqual(data['relation'],1736630)
        self.assertEqual(len(data['lines']),len(LABELS))
        self.assertEqual(len(data['rows']),len({r['id'] for r in data['rows']}))
        self.assertEqual(data['rows'][0]['kind'],'source')
        self.assertEqual(data['rows'][-1]['kind'],'mouth')
        self.assertTrue(all('km' not in r and 'stationId' not in r for r in data['rows']))
        for a,b in zip(data['lines'],data['lines'][1:]):self.assertEqual(a[-1],b[0])
    def test_hammermuehle_roslau_border_and_main_channel(self):
        data=json.loads(OSM.read_bytes())
        self.assertEqual(data['ways'][19:21],[478669735,82183535])
        self.assertNotIn(104488381,data['ways'])
        points=[tuple(p) for i,part in enumerate(data['lines']) for p in (part[1:] if i else part)]
        self.assertEqual(len(points),5323)
        self.assertEqual(len(set(points)),len(points))
        start=tuple(data['lines'][2][0])
        self.assertEqual(start,(12.2335513,50.0942158))
        tributary=next(r for r in data['rows'] if r['id']=='w104488381')
        self.assertEqual(tributary['kind'],'tributary')
        mouth=(tributary['lon'],tributary['lat'])
        self.assertEqual(mouth,(12.2461314,50.0975341))
        self.assertEqual(points.index(mouth)-points.index(start),58)
        self.assertEqual(points[points.index(mouth)+1],(12.2458919,50.097615))
    def test_offline_objects_only(self):
        data=json.loads(OSM.read_bytes())
        for r in data['rows']:
            self.assertRegex(r['id'],r'^[nw][0-9]+$')
            self.assertTrue(r['tag'])
            self.assertIn(r['method'],['node','end','cross','edge','vertex'])
            if r['method'] in ('cross','edge'):self.assertTrue(data['plans'][r['id']]['feature'])
        self.assertEqual(set(data['plans']),{r['id'] for r in data['rows'] if r['method'] in ('cross','edge')})
