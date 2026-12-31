"""Geologica yazı ailesini (SIL OFL) sitede kullanılan harflere indirir; keskin kesim ekseni (SHRP) 100'de sabitlenir, kalınlık değişken kalır.
Kullanım: python araclar/yazi.py   (gerekli: pip install fonttools brotli)"""
import io
import pathlib
from fontTools.ttLib import TTFont
from fontTools.subset import Subsetter, Options
from fontTools.varLib.instancer import instantiateVariableFont

KOK = pathlib.Path(__file__).resolve().parents[1]
KAYNAK = KOK / 'node_modules/@fontsource-variable/geologica/files'
LATIN = {*range(0x20, 0x7F), 0xA0, 0xA9, 0xB0, 0xB1, 0xB2, 0xB7, 0xD7, *map(ord, 'çÇöÖüÜâîûı'), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0x2212}
TR = set(map(ord, 'ğĞİşŞ₺'))
(KOK / 'src/yazi').mkdir(parents=True, exist_ok=True)
for ad, dosya, harf in (('geologica', 'latin', LATIN), ('geologica-tr', 'latin-ext', TR)):
    f = TTFont(KAYNAK / f'geologica-{dosya}-full-normal.woff2')
    f = instantiateVariableFont(f, {'wght': (400, 900), 'SHRP': 100, 'CRSV': 0, 'slnt': 0})
    ara = io.BytesIO(); f.flavor = None; f.save(ara); ara.seek(0); f = TTFont(ara)
    s = Options(); s.layout_features = ['kern', 'mark', 'ccmp', 'locl', 'tnum', 'lnum', 'zero']; s.flavor = 'woff2'; s.hinting = False; s.name_IDs = [0, 1, 2, 13, 14]
    a = Subsetter(s); a.populate(unicodes=harf); a.subset(f); f.flavor = 'woff2'
    yol = KOK / 'src/yazi' / f'{ad}.woff2'; f.save(yol)
    eksik = [chr(c) for c in harf if c not in f.getBestCmap()]
    print(f'{ad:14} {yol.stat().st_size / 1024:.1f} KB', [(x.axisTag, x.minValue, x.maxValue) for x in f['fvar'].axes], 'eksik: ' + ''.join(eksik) if eksik else '')
