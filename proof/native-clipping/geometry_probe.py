#!/usr/bin/env python3
"""Read-only clipping diagnostic. Never installs, writes device state or declares release success."""
import argparse, hashlib, json, math
from pathlib import Path
from PIL import Image


def numeric(value):
    return isinstance(value, (float, int)) and not isinstance(value, bool) and math.isfinite(value) and value > 0


def screenshot(path, native_width, native_height, threshold=12):
    data = Path(path).read_bytes()
    with Image.open(path) as image:
        image = image.convert('RGB')
        width, height = image.size
        result = {'name': Path(path).name, 'sha256': hashlib.sha256(data).hexdigest(), 'width_px': width, 'height_px': height}
        if width <= height or abs(width/height - native_width/native_height) > .04:
            return dict(result, classification='GEOMETRY_MISMATCH_OR_PORTRAIT')
        # Inspect every pixel, not a downsampled screenshot. Require at least 98% near-black per column.
        pix = image.load()
        counts = [sum(max(pix[x,y]) <= threshold for y in range(height)) for x in range(width)]
        dark = [n >= .98*height for n in counts]
        edge = width
        while edge and dark[edge-1]:
            edge -= 1
        tail = (width-edge)/width
        if edge == 0 or sum(not d for d in dark) < width*.1:
            return dict(result, classification='INCONCLUSIVE_ALMOST_ALL_DARK', right_dark_fraction=tail)
        cutoff = edge/width*native_width
        match = tail >= .20 and abs(cutoff - native_height) <= max(4, native_height*.02)
        return dict(result, classification='PORTRAIT_WIDTH_RIGHT_DARK_BOUNDARY' if match else ('LARGE_RIGHT_DARK_REGION' if tail >= .20 else 'NO_LARGE_CONTIGUOUS_DARK_RIGHT_REGION'), right_dark_fraction=round(tail,5), boundary_px=edge, boundary_points=round(cutoff,3))


def web_class(metrics, native_width, native_height):
    if not metrics:
        return 'NO_WEB_METRICS'
    def comparable(v, target): return numeric(v) and abs(v-target) <= max(5,target*.025)
    required = ('innerWidth', 'documentWidth', 'visualViewportWidth', 'rootWidth', 'activeScreenWidth')
    if any(not numeric(metrics.get(k)) for k in required): return 'INCOMPLETE_WEB_METRICS'
    if not numeric(metrics.get('visualViewportScale')) or abs(metrics['visualViewportScale']-1) > .025: return 'ZOOM_OR_SCALE_UNRESOLVED'
    widths = [metrics[k] for k in required]
    if all(comparable(w,native_height) for w in widths[:3]): return 'NARROW_WEB_VIEWPORT_MEASURED'
    if all(comparable(w,native_width) for w in widths[:3]) and any(comparable(w,native_height) for w in widths[3:]): return 'FULL_VIEWPORT_NARROW_DOM_SHELL_MEASURED'
    if all(comparable(w,native_width) for w in widths): return 'FULL_WIDTH_WEB_VIEWPORT_AND_DOM_MEASURED'
    return 'MIXED_OR_UNRESOLVED_WEB_GEOMETRY'


def analyze(app, screen, metrics, native_width, native_height):
    if not numeric(native_width) or not numeric(native_height) or native_width <= native_height:
        raise ValueError('Landscape native dimensions required.')
    a = screenshot(app,native_width,native_height)
    b = screenshot(screen,native_width,native_height) if screen else None
    c = web_class(metrics,native_width,native_height)
    cut = 'PORTRAIT_WIDTH_RIGHT_DARK_BOUNDARY'
    clear = 'NO_LARGE_CONTIGUOUS_DARK_RIGHT_REGION'
    if b is None: capture = 'SINGLE_CAPTURE_ONLY'
    elif a['sha256'] == b['sha256']: capture = 'IDENTICAL_BYTES_NOT_INDEPENDENT_EVIDENCE'
    elif a['classification'] == b['classification'] == cut: capture = 'BOUNDARY_REPRODUCED_IN_TWO_CAPTURE_FILES'
    elif {a['classification'],b['classification']} == {cut,clear}: capture = 'CAPTURE_GEOMETRY_DISAGREES'
    elif a['classification'] == b['classification'] == clear: capture = 'NO_LARGE_DARK_BOUNDARY_IN_EITHER_CAPTURE'
    else: capture = 'CAPTURE_COMPARISON_INCONCLUSIVE'
    return {'status':'DIAGNOSTIC_ONLY_NOT_A_RELEASE_GATE', 'native_points':[native_width,native_height], 'app':a,'screen':b,'capture_comparison':capture,'web_geometry':c, 'limitation':'Dark art can resemble clipping. Verify same screen/time and independent capture origins. No automated root-cause or hardware pass is asserted.'}


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--app-png',required=True);p.add_argument('--screen-png');p.add_argument('--web-metrics');p.add_argument('--native-width',type=float,required=True);p.add_argument('--native-height',type=float,required=True)
    a=p.parse_args(); m=json.loads(Path(a.web_metrics).read_text()) if a.web_metrics else None
    print(json.dumps(analyze(a.app_png,a.screen_png,m,a.native_width,a.native_height),indent=2))
if __name__=='__main__':main()
