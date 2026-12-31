import unittest,tempfile
from pathlib import Path
from PIL import Image, ImageDraw
from geometry_probe import analyze,web_class
class GeometryTest(unittest.TestCase):
    def setUp(self): self.temp=tempfile.TemporaryDirectory(); self.path=Path(self.temp.name)
    def tearDown(self): self.temp.cleanup()
    def image(self,name,cut,shade=(180,80,20)):
        im=Image.new('RGB',(844,390),(0,0,0)); ImageDraw.Draw(im).rectangle((0,0,cut-1,389),fill=shade);path=self.path/name;im.save(path);return path
    def metrics(self,outer,root,screen):return dict(innerWidth=outer,documentWidth=outer,visualViewportWidth=outer,visualViewportScale=1,rootWidth=root,activeScreenWidth=screen)
    def test_same_boundary_two_distinct_files(self):
        a=self.image('a.png',390);b=self.image('b.png',391,(40,120,180));r=analyze(a,b,self.metrics(390,390,390),844,390);self.assertEqual(r['app']['boundary_points'],390);self.assertEqual(r['capture_comparison'],'BOUNDARY_REPRODUCED_IN_TWO_CAPTURE_FILES');self.assertEqual(r['web_geometry'],'NARROW_WEB_VIEWPORT_MEASURED')
    def test_capture_disagreement(self):
        a=self.image('a.png',390);b=self.image('b.png',844);r=analyze(a,b,self.metrics(844,844,844),844,390);self.assertEqual(r['capture_comparison'],'CAPTURE_GEOMETRY_DISAGREES');self.assertEqual(r['web_geometry'],'FULL_WIDTH_WEB_VIEWPORT_AND_DOM_MEASURED')
    def test_full_viewport_narrow_shell(self):self.assertEqual(web_class(self.metrics(844,844,390),844,390),'FULL_VIEWPORT_NARROW_DOM_SHELL_MEASURED')
    def test_identical_not_independent(self):
        a=self.image('a.png',390);r=analyze(a,a,None,844,390);self.assertEqual(r['capture_comparison'],'IDENTICAL_BYTES_NOT_INDEPENDENT_EVIDENCE')
    def test_black_is_not_evidence(self):
        a=self.image('a.png',390,(0,0,0));r=analyze(a,None,None,844,390);self.assertEqual(r['app']['classification'],'INCONCLUSIVE_ALMOST_ALL_DARK')
    def test_invalid_geometry(self):
        a=self.image('a.png',390)
        with self.assertRaises(ValueError):analyze(a,None,None,390,844)
    def test_missing_or_zoom(self):
        self.assertEqual(web_class({},844,390),'NO_WEB_METRICS');self.assertEqual(web_class({'innerWidth':390},844,390),'INCOMPLETE_WEB_METRICS');m=self.metrics(390,390,390);m['visualViewportScale']=2;self.assertEqual(web_class(m,844,390),'ZOOM_OR_SCALE_UNRESOLVED')
    def test_not_every_dark_edge_portrait(self):
        a=self.image('a.png',600);self.assertEqual(analyze(a,None,None,844,390)['app']['classification'],'LARGE_RIGHT_DARK_REGION')
if __name__=='__main__':unittest.main()
