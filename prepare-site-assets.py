"""Prepare small local fonts and pixel-identical, precomputed rope assets.

Requires Pillow, NumPy, fonttools[woff] and the original installed Pretendard font.
The website itself has no Python or package dependencies.
"""
from pathlib import Path
from html.parser import HTMLParser
from tempfile import TemporaryDirectory
import json
import hashlib
import io
import re
import subprocess
import sys

from PIL import Image
import numpy as np

try:
    from fontTools import subset
    from fontTools.ttLib import TTFont
except ImportError:
    sys.path.insert(0, '/private/tmp/portfolio-font-tools')
    from fontTools import subset
    from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent
FONT = Path.home() / 'Library/Fonts/PretendardVariable.ttf'


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.text = ''

    def handle_data(self, value):
        self.text += value


def prepare_fonts():
    html = (ROOT / 'index.html').read_text()
    hero = Text()
    body = html.index('<body>')
    hero.feed(html[body:html.index('</section>', body) + len('</section>')])
    source = ''.join(p.read_text() for p in ROOT.iterdir() if p.suffix in ['.js', '.html'])
    font = TTFont(FONT)
    available = set(font.getBestCmap())
    all_chars = {ord(c) for c in source} & available
    critical = ({ord(c) for c in hero.text} | set(range(32, 127))) & available
    groups = [('hero', critical), ('content', all_chars - critical)]
    fonts_dir = ROOT / 'assets/fonts'
    fonts_dir.mkdir(exist_ok=True)
    faces = []
    for name, chars in groups:
        options = subset.Options()
        options.flavor = 'woff2'
        options.layout_features = ['*']
        face = TTFont(FONT, recalcTimestamp=False)
        cutter = subset.Subsetter(options=options)
        cutter.populate(unicodes=chars)
        cutter.subset(face)
        face.flavor = 'woff2'
        buffer = io.BytesIO()
        face.save(buffer)
        data = buffer.getvalue()
        fingerprint = hashlib.sha256(data).hexdigest()[:12]
        target = fonts_dir / f'pretendard-{name}-{fingerprint}.woff2'
        target.write_bytes(data)
        if name == 'hero':
            html = re.sub(r'\./assets/fonts/pretendard-hero-[^"\s]+\.woff2', f'./assets/fonts/{target.name}', html)
        ranges = ','.join(f'U+{c:X}' for c in sorted(chars))
        faces.append(f'@font-face{{font-family:"Pretendard Variable";font-style:normal;font-display:swap;font-weight:45 920;src:url("./assets/fonts/{target.name}") format("woff2");unicode-range:{ranges};}}')
        print(f'Font {name}: {len(chars)} characters, {target.stat().st_size:,} bytes')
    (ROOT / 'fonts.css').write_text('\n'.join(faces) + '\n')
    (ROOT / 'index.html').write_text(html)

def prepare_rope_assets():
    original = Image.open(ROOT / 'assets/identity-rope.png').convert('RGBA')
    photo = ROOT / 'assets/optimized/identity-rope-20261209.webp'
    original.save(photo, 'WEBP', lossless=True, exact=True, method=6)
    assert np.array_equal(np.asarray(original), np.asarray(Image.open(photo).convert('RGBA')))
    print(f'Rope: {photo.stat().st_size:,} bytes, pixel-identical lossless WebP')

    # Execute the existing atlas algorithm once, outside visitors' browsers.
    with TemporaryDirectory(prefix='portfolio-rope-') as temporary:
        raw = Path(temporary) / 'source.rgba'
        atlas = Path(temporary) / 'atlas.rgba'
        raw.write_bytes(original.tobytes())
        code = '''
import fs from 'node:fs';
import {createPhotographicAtlas,sampleRopeCurve} from './rope-material.js';
import {knotStrokePose} from './knot-stroke.js';
const pixels=new Uint8ClampedArray(fs.readFileSync(process.argv[1]));
let result;
globalThis.document={createElement(){return {getContext(){return {
 drawImage(){},getImageData(){return {data:pixels};},
 createImageData(w,h){return {data:new Uint8ClampedArray(w*h*4)};},
 putImageData(value){result=value.data;}
};}};}};
createPhotographicAtlas({},sampleRopeCurve(knotStrokePose(1).points));
fs.writeFileSync(process.argv[2],result);
'''
        subprocess.run(['/Applications/ChatGPT.app/Contents/Resources/node', '--input-type=module', '-e', code, str(raw), str(atlas)], cwd=ROOT, check=True)
        target = ROOT / 'assets/optimized/identity-rope-atlas-20261209.png'
        Image.frombytes('RGBA', (1024, 128), atlas.read_bytes()).save(target, optimize=True)
        print(f'Rope atlas: {target.stat().st_size:,} bytes, same original algorithm')

if __name__ == '__main__':
    prepare_fonts()
    if '--rope' in sys.argv:
        prepare_rope_assets()
