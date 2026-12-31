"""Katmanları (araclar/katman/ham) ve ek görselleri siteye uygun boya indirir: public/katman. Kullanım: python araclar/gorsel.py"""
from pathlib import Path
from PIL import Image
KOK = Path(__file__).resolve().parents[1]; HAM = KOK / 'araclar/katman/ham'; CIK = KOK / 'public/katman'; CIK.mkdir(parents=True, exist_ok=True); ESKI = KOK.parent / 'public/gorseller'; HAMESKI = KOK.parent / 'araclar/ham'
top = 0
def yaz(im, ad, q, **k):
    global top; p = CIK / ad; im.save(p, **({'quality': q, 'method': 6} | k)); top += p.stat().st_size; return p.stat().st_size // 1024
for ad, son in dict(pasta='son-dilim', racer='istanbul-racer', hadal='hadal', isin='isin-izleyici', borsa='borsa-veri-hatti', netlik='netlik', otel='mini-otel', sahne='onceki-portfolyo').items():
    b = []
    for i in (1, 2, 3, 'son'):
        im = Image.open(HAM / f'{ad}-{i}.png'); im = im.convert('RGB' if i == 'son' else 'RGBA'); dik = im.height > im.width
        for w, ek in ((900 if dik else 1600, ''), (520 if dik else 860, '-k')):
            w = min(w, im.width); k = im.resize((w, round(im.height * w / im.width)), Image.LANCZOS)
            b.append(yaz(k, f'{son}-{4 if i == "son" else i}{ek}.webp', 82 if i == 'son' else 60, **({} if i == 'son' else {'alpha_quality': 60 if ek else 68})))
    print(son, b)
# Bölüm metinlerinin yanındaki gerçek kareler
for a, b, w in (('son-dilim-en-1.png', 'son-dilim-a', 640), ('son-dilim-en-3.png', 'son-dilim-b', 640)):
    p = HAMESKI / a; im = Image.open(p).convert('RGB'); print(b, yaz(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), b + '.webp', 80))
print(f'toplam {top / 1e6:.2f} MB')
# Açılıştaki harflerin içine giren kırpmalar (2,51:1). Aydınlık kareler olduğu gibi; çizgili katmanlar neon zeminde koyu çizgi olur
def kirp(im, x, y, w): return im.crop((x, y, x + w, y + round(w / 2.51))).resize((1200, 478), Image.LANCZOS)
def neon(ad, renk, x, y, w, guc=1.0, isik=False):
    a = Image.open(HAM / ad).convert('RGBA'); a = Image.composite(a.getchannel('G'), Image.new('L', a.size, 0), a.getchannel('A')).point(lambda v: max(0, v - 14)) if isik else a.getchannel('A'); a = a.point(lambda v: min(255, int(v * guc))); z = Image.new('RGB', a.size, renk); z.paste(Image.new('RGB', a.size, '#0b0c10'), (0, 0), a); return kirp(z, x, y, w)
ac = lambda p: Image.open(p).convert('RGB'); T = KOK.parent / 'taslaklar/g'
for ad, im in {
    'son-dilim': kirp(ac(HAM / 'pasta-son.png'), 40, 318, 700), 'istanbul-racer': kirp(ac(HAM / 'racer-son.png'), 0, 150, 1080), 'hadal': neon('hadal-2.png', '#12e2ff', 330, 300, 1180, 1.5, True), 'isin-izleyici': kirp(ac(HAM / 'isin-son.png'), 180, 30, 1300),
    'borsa-veri-hatti': neon('borsa-3.png', '#2bff7c', 60, 200, 1200, 1.3), 'netlik': neon('netlik-1.png', '#eaff2e', 24, 40, 900, 1.5), 'mini-otel': neon('otel-1.png', '#a47bff', 20, 180, 1010, 1.5), 'onceki-portfolyo': kirp(ac(HAM / 'sahne-cizim.png'), 200, 40, 1300)}.items():
    print('ad', ad, yaz(im, f'ad-{ad}.webp', 64))
for a, b, w in (('garaj.jpg', 'istanbul-racer-a', 1400), ('arn1.jpg', 'istanbul-racer-b', 1400), ('hadal-1.jpg', 'hadal-a', 1400), ('hadal-3.jpg', 'hadal-b', 1400)):
    im = ac(T / a); w = min(w, im.width); print(b, yaz(im.resize((w, round(im.height * w / im.width)), Image.LANCZOS), b + '.webp', 80))
# "Tüm projeler" listesindeki 3:1 şeritler: bitmiş işin en çok şey anlatan yeri (sol, üst, genişlik)
for ad, (son, x, y, w) in dict(pasta=('son-dilim', 279, 385, 491), racer=('istanbul-racer', 367, 267, 1100), hadal=('hadal', 300, 250, 1167), isin=('isin-izleyici', 200, 90, 1200), borsa=('borsa-veri-hatti', 400, 250, 1167), netlik=('netlik', 57, 199, 1023), otel=('mini-otel', 270, 300, 1200), sahne=('onceki-portfolyo', 500, 233, 1100)).items():
    print('dizin', son, yaz(ac(HAM / f'{ad}-son.png').crop((x, y, x + w, y + round(w / 3))).resize((540, 180), Image.LANCZOS), f'dizin-{son}.webp', 78))
for a in ('a', 'a-en', 'b'): print('isin', a, yaz(ac(HAM / f'isin-ek-{a}.png'), f'isin-izleyici-{a}.webp', 80))
