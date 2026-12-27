"""Only synthetic geometry. No copy of provider data goes into this file."""
from unittest import TestCase

from tools import ohre_geo as geo


class OhreGeometryTest(TestCase):
    def test_bbox_gap_not_obvious_from_endpoints(self):
        segment=((13.,50.),(13.02,50.))
        boxes=[(49.9,12.9,50.1,13.005),(49.9,13.015,50.1,13.1)]
        self.assertFalse(geo.covered(*segment,boxes))
        boxes.append((49.9,13.005,50.1,13.015))
        self.assertTrue(geo.covered(*segment,boxes))
        self.assertTrue(geo.covered(*segment[::-1],boxes))

    def test_intersection_must_be_on_both_finite_segments(self):
        a,b = (13.,50.), (13.01,50.)
        self.assertEqual(geo.cross(a,b,(13.005,49.9),(13.005,50.1)),(13.005,50.))
        self.assertIsNone(geo.cross(a,b,(13.005,49.9),(13.005,49.999999)))
        self.assertIsNone(geo.cross(a,b,(13.004,50.),(13.005,50.)))

    def test_shared_vertex_is_not_invented_or_duplicated(self):
        lines = {'A':[(13.,50.),(13.01,50.)], 'B':[(13.01,50.),(13.02,50.)]}
        self.assertEqual(set(geo.hits(geo.index(lines),[(13.01,49.99),(13.01,50.01)])),{(13.01,50.)})

    def test_missing_and_branching_lines_stop_the_topology_check(self):
        lines = {'C':[(13.03,50.),(13.04,50.)], 'A':[(13.,50.),(13.01,50.)]}
        with self.assertRaises(ValueError):
            geo.order(lines)
        lines['B']=[(13.01,50.),(13.03,50.)]
        self.assertEqual(geo.order(lines),['A','B','C'])
        lines['D']=[(13.01,50.),(13.02,50.)]
        with self.assertRaises(ValueError):
            geo.order(lines)

    def test_no_segment_generated_across_a_gap(self):
        lines = {'A':[(13.,50.),(13.01,50.)], 'C':[(13.03,50.),(13.04,50.)]}
        self.assertFalse(geo.hits(geo.index(lines), [(13.02,49.99),(13.02,50.01)]))

    def test_local_view_does_not_connect_disjoint_runs(self):
        a=[(13.,50.),(13.0001,50.),(13.01,50.),(13.02,50.),(13.0001,50.001),(13.,50.001)]
        parts=geo.local_lines({'a':a},(13.,50.),130)
        self.assertEqual(len(parts),2)
        for part in parts:
            self.assertTrue(all(x in a for x in part))

    def test_partial_or_mixed_collections_are_rejected(self):
        root=geo.ET.fromstring('<FeatureCollection xmlns="http://www.opengis.net/wfs/2.0" numberReturned="2"/>')
        with self.assertRaises(ValueError):
            geo.check_page(root,'Watercourse')
