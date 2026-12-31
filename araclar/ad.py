"""Açılıştaki adın harf çizgilerini Geologica'dan (kalınlık 900) yol olarak çıkarır: src/ad.js. Birim: em/1000, y aşağı. Kullanım: python araclar/ad.py"""
from pathlib import Path
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
KOK = Path(__file__).resolve().parents[1]; F = instantiateVariableFont(TTFont(KOK / 'src/yazi/geologica.woff2'), {'wght': 900}); gs = F.getGlyphSet(); cm = F.getBestCmap(); em = F['head'].unitsPerEm; k = 1000 / em; ARA, SATIR = -45, 860
kern = {}
for lk in F['GPOS'].table.LookupList.Lookup if 'GPOS' in F else []:
    for st in lk.SubTable:
        st = getattr(st, 'ExtSubTable', st)
        if st.LookupType != 2: continue
        def bul(a, b, st=st):
            if a not in st.Coverage.glyphs: return None
            if st.Format == 1:
                for r in st.PairSet[st.Coverage.glyphs.index(a)].PairValueRecord:
                    if r.SecondGlyph == b: return r.Value1.XAdvance if r.Value1 else 0
                return None
            c = st.Class1Record[st.ClassDef1.classDefs.get(a, 0)].Class2Record[st.ClassDef2.classDefs.get(b, 0)]; return c.Value1.XAdvance if c.Value1 and getattr(c.Value1, 'XAdvance', 0) else 0
        kern.setdefault('f', []).append(bul)
def kr(a, b):
    for f in kern.get('f', []):
        v = f(a, b)
        if v is not None: return v
    return 0
def satir(m, y):
    x = 0; p = SVGPathPen(gs, lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')); sinir = [1e9, 1e9, -1e9, -1e9]; g = [cm[ord(c)] for c in m]
    for i, n in enumerate(g):
        t = (k, 0, 0, -k, x, y); gs[n].draw(TransformPen(p, t)); b = BoundsPen(gs); gs[n].draw(TransformPen(b, t)); sinir = [min(sinir[0], b.bounds[0]), min(sinir[1], b.bounds[1]), max(sinir[2], b.bounds[2]), max(sinir[3], b.bounds[3])]
        x += gs[n].width * k + ARA + (kr(n, g[i + 1]) * k if i + 1 < len(g) else 0)
    return p.getCommands(), [round(v) for v in sinir]
a, sa = satir('AHMET', 0); b, sb = satir('ERTÜRK', SATIR)
(KOK / 'src/ad.js').write_text(f'// araclar/ad.py üretir: Geologica 900 harfleri. Birim em/1000, y aşağı; sınır [x0,y0,x1,y1]\nexport const UST={a!r},ALT={b!r},SINIR_UST={sa},SINIR_ALT={sb};\n', 'utf-8'); print(sa, sb, len(a) + len(b))
