"""Synthetic WFS fixtures only. No river data is distributed with these tests."""
import unittest

from tools import geometry


def feature(key="a", name="Ohře", coords="50 13 50.01 13.01", level="onGroundSurface"):
    return f"""
    <w:member>
      <p:Watercourse g:id="{key}">
        <p:geographicalName><n:GeographicalName><n:spelling><n:SpellingOfName>
          <n:text>{name}</n:text>
        </n:SpellingOfName></n:spelling></n:GeographicalName></p:geographicalName>
        <p:level>{level}</p:level>
        <p:delineationKnown>true</p:delineationKnown>
        <p:geometry><g:LineString srsName="http://www.opengis.net/def/crs/EPSG/0/4326">
          <g:posList>{coords}</g:posList>
        </g:LineString></p:geometry>
      </p:Watercourse>
    </w:member>"""


def response(*features):
    return f"""<w:FeatureCollection xmlns:w="http://www.opengis.net/wfs/2.0"
        xmlns:p="http://inspire.ec.europa.eu/schemas/hy-p/4.0"
        xmlns:n="http://inspire.ec.europa.eu/schemas/gn/4.0"
        xmlns:g="http://www.opengis.net/gml/3.2"
        timeStamp="2026-07-01T10:00:00Z" numberReturned="{len(features)}">
      {''.join(features)}</w:FeatureCollection>""".encode()


class GeometryTest(unittest.TestCase):
    def test_license_must_apply_to_the_wfs_distribution_and_database(self):
        rights = {key: "https://creativecommons.org/licenses/by/4.0/" for key in
                  ("autorské_dílo", "databáze_jako_autorské_dílo", "databáze_chráněná_zvláštními_právy")}
        service = "https://geoportal.cuzk.gov.cz/geoserver/hy-p/wfs?service=wfs&request=getcapabilities"
        data = {"distribuce": [{"přístupové_url": service, "podmínky_užití": rights}]}
        geometry.verify_license(data)
        rights.pop("databáze_chráněná_zvláštními_právy")
        with self.assertRaises(ValueError):
            geometry.verify_license(data)
        with self.assertRaises(ValueError):
            geometry.verify_license({"distribuce": []})

    def test_axes_are_swapped_once_and_gaps_are_kept(self):
        data = geometry.extract([response(feature(), feature("b", coords="50 13.1 50 13.2")),
                                 response(feature(), feature("c", "Vltava", "49 14 49 14.1"))])
        self.assertEqual(data["lines"], [
            {"river": "Ohře", "points": [[13, 50], [13.01, 50.01]]},
            {"river": "Ohře", "points": [[13.1, 50], [13.2, 50]]},
            {"river": "Vltava", "points": [[14, 49], [14.1, 49]]},
        ])
        self.assertEqual(data["year"], "2026")
        self.assertEqual(data["license"], "CC BY 4.0")
        self.assertIn("ČÚZK", data["source"])
        self.assertTrue(data["url"].endswith("HY-P.jsonld"))

    def test_only_exact_names_and_known_surface_lines(self):
        data = geometry.extract([response(
            feature(), feature("b", "Teplá Vltava"), feature("c", "Polečnice"),
            feature("d", level="underground"), feature("e").replace("true", "false"),
            feature("f").replace("LineString", "Polygon"),
        )])
        self.assertEqual(data["lines"], [{"river": "Ohře", "points": [[13, 50], [13.01, 50.01]]}])

    def test_invalid_point_fails_without_bridging(self):
        for coords in ("13 50 13 51", "50 13 50", "50 13 NaN 14 50 15", "50 13 50 13"):
            with self.subTest(coords=coords), self.assertRaises(ValueError):
                geometry.extract([response(feature(coords=coords))])

    def test_rejects_unexpected_projection_and_incomplete_batches(self):
        for batch in (response(feature().replace("4326", "5514")),
                      response(feature()).replace(b'numberReturned="1"', b'numberReturned="2"'),
                      response(feature()).replace(b'timeStamp=', b'next="page2" timeStamp='),
                      b"<ExceptionReport/>"):
            with self.subTest(batch=batch[:80]), self.assertRaises(ValueError):
                geometry.extract([batch])

    def test_conflicting_duplicates_are_not_silently_overwritten(self):
        with self.assertRaises(ValueError):
            geometry.extract([response(feature()), response(feature(coords="50 13 50 13.5"))])

    def test_keeps_bend_and_removes_only_redundant_points(self):
        data = geometry.extract([response(feature(coords="50 13 50 13.01 50 13.02 50.01 13.02"))])
        self.assertEqual(data["lines"][0]["points"], [[13, 50], [13.02, 50], [13.02, 50.01]])
