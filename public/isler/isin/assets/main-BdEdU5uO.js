(function(){let e=document.createElement(`link`).relList;if(e&&e.supports&&e.supports(`modulepreload`))return;for(let e of document.querySelectorAll(`link[rel="modulepreload"]`))t(e);new MutationObserver(e=>{for(let n of e)if(n.type===`childList`)for(let e of n.addedNodes)e.tagName===`LINK`&&e.rel===`modulepreload`&&t(e)}).observe(document,{childList:!0,subtree:!0});function t(e){var t;if(e.ep)return;e.ep=!0;let n=(t={},e.integrity&&(t.integrity=e.integrity),e.referrerPolicy&&(t.referrerPolicy=e.referrerPolicy),t.credentials=e.crossOrigin===`use-credentials`?`include`:e.crossOrigin===`anonymous`?`omit`:`same-origin`,t);fetch(e.href,n).catch(()=>{})}})();var c={"bvh.c":`#include "bvh.h"

#include <assert.h>
#include <float.h>
#include <math.h>
#include <stdint.h>
#include <stdlib.h>

enum { KOVA_SAYISI = 16 };

/* İki çocuğun kutusunu sınamanın, bir üçgeni sınamaya oranla maliyeti. 0.5 ile 4 arası
 * ölçüldü: hız neredeyse aynı, 2'de ağaç 1'dekinden %40 küçük. */
static const double KUTU_MALIYETI = 2.0;

/* Kutular, modelin en büyük koordinatına oranla bu kadar şişirilir. Kutu testi ile
 * üçgen testi ayrı ayrı yuvarlanıyor: pay olmasa üçgenin tam kenarına gelen ışını
 * kutu testi kıl payı eleyebilir, ağaç üçgenlerin tek tek denendiği sonuçtan sapardı. */
static const double KUTU_PAYI = 1e-9;

static double kucuk(double a, double b)
{
    return a < b ? a : b;
}

static double buyuk(double a, double b)
{
    return a > b ? a : b;
}

/* Her birleştirmenin etkisiz elemanı: hiçbir noktayı içermez. */
static Kutu bos_kutu(void)
{
    const double sonsuz = (double)INFINITY;
    return (Kutu){vec3(sonsuz, sonsuz, sonsuz), vec3(-sonsuz, -sonsuz, -sonsuz)};
}

static Kutu birlestir(Kutu a, Kutu b)
{
    return (Kutu){
        vec3(kucuk(a.en_az.x, b.en_az.x), kucuk(a.en_az.y, b.en_az.y), kucuk(a.en_az.z, b.en_az.z)),
        vec3(buyuk(a.en_cok.x, b.en_cok.x), buyuk(a.en_cok.y, b.en_cok.y),
             buyuk(a.en_cok.z, b.en_cok.z)),
    };
}

static Kutu noktayi_kat(Kutu kutu, Vec3 nokta)
{
    return birlestir(kutu, (Kutu){nokta, nokta});
}

static Kutu ucgen_kutusu(const Ucgen *u)
{
    return noktayi_kat(noktayi_kat((Kutu){u->a, u->a}, u->b), u->c);
}

/* Yüzey alanının yarısı; yalnızca oranlar kullanıldığı için 2 katsayısı gereksiz. */
static double yari_alan(Kutu kutu)
{
    const Vec3 boy = vec3_cikar(kutu.en_cok, kutu.en_az);
    return boy.x * boy.y + boy.y * boy.z + boy.z * boy.x;
}

static double eksende(Vec3 v, int eksen)
{
    return eksen == 0 ? v.x : eksen == 1 ? v.y : v.z;
}

static double merkez(const Ucgen *u, int eksen)
{
    return (eksende(u->a, eksen) + eksende(u->b, eksen) + eksende(u->c, eksen)) / 3.0;
}

/* Merkezler, seçilen eksende eşit aralıklı kovalara dağıtılır; bölme son_kova'dan sonra. */
typedef struct {
    int eksen;
    double alt;
    double olcek;
    int son_kova;
} Bolme;

static int kova_no(const Bolme *bolme, const Ucgen *u)
{
    const int no = (int)((merkez(u, bolme->eksen) - bolme->alt) * bolme->olcek);
    /* Tam üst uçtaki merkez bir fazla kovaya düşer. */
    return no < KOVA_SAYISI ? no : KOVA_SAYISI - 1;
}

/* Yüzey alanı ölçütü (SAH): bir ışının kutuya girme olasılığı kutunun yüzey alanıyla
 * orantılıdır. Bölmenin beklenen maliyeti bu yüzden iki taraf için "alan * üçgen
 * sayısı" toplamıdır. Üçgenleri ortadan ikiye bölmek boşlukları görmezdi: tek bir
 * uzak üçgen koca bir kutuyu büyük ölçüde boş bırakabilir.
 *
 * Bütün üçgen sınırları yerine kova sınırları deneniyor: sıralama gerekmez, süre
 * üçgen sayısıyla doğrusal artar. Bölünecek yer yoksa false döner. */
static bool bolme_sec(const Ucgen *ucgenler, size_t sayi, Bolme *secilen, double *en_ucuz)
{
    bool bulundu = false;
    *en_ucuz = (double)INFINITY;

    for (int eksen = 0; eksen < 3; ++eksen) {
        double alt = (double)INFINITY;
        double ust = -(double)INFINITY;
        for (size_t i = 0; i < sayi; ++i) {
            const double m = merkez(&ucgenler[i], eksen);
            alt = kucuk(alt, m);
            ust = buyuk(ust, m);
        }
        Bolme aday = {.eksen = eksen, .alt = alt, .olcek = KOVA_SAYISI / (ust - alt)};
        /* Merkezler üst üsteyse ölçek sonsuz çıkar; bu eksende ayrılamazlar. */
        if (!(aday.olcek <= DBL_MAX)) {
            continue;
        }

        Kutu kutular[KOVA_SAYISI];
        size_t adetler[KOVA_SAYISI] = {0};
        for (int k = 0; k < KOVA_SAYISI; ++k) {
            kutular[k] = bos_kutu();
        }
        for (size_t i = 0; i < sayi; ++i) {
            const int k = kova_no(&aday, &ucgenler[i]);
            kutular[k] = birlestir(kutular[k], ucgen_kutusu(&ucgenler[i]));
            ++adetler[k];
        }

        /* sag[k]: k ve sonrasındaki kovaların maliyeti. Bir kez sağdan, bir kez soldan
         * geçince her sınırın maliyeti kutular yeniden toplanmadan bulunur. */
        double sag[KOVA_SAYISI];
        Kutu kutu = bos_kutu();
        size_t adet = 0;
        for (int k = KOVA_SAYISI - 1; k > 0; --k) {
            kutu = birlestir(kutu, kutular[k]);
            adet += adetler[k];
            sag[k] = adet > 0 ? yari_alan(kutu) * (double)adet : (double)INFINITY;
        }
        kutu = bos_kutu();
        adet = 0;
        for (int k = 0; k < KOVA_SAYISI - 1; ++k) {
            kutu = birlestir(kutu, kutular[k]);
            adet += adetler[k];
            const double maliyet = adet > 0 ? yari_alan(kutu) * (double)adet + sag[k + 1]
                                            : (double)INFINITY;
            if (maliyet < *en_ucuz) {
                *en_ucuz = maliyet;
                *secilen = aday;
                secilen->son_kova = k;
                bulundu = true;
            }
        }
    }
    return bulundu;
}

/* Bölmenin solunda kalanları başa toplar ve sayılarını döndürür. */
static size_t ayir(Ucgen *ucgenler, size_t sayi, const Bolme *bolme)
{
    size_t sol = 0;
    size_t sag = sayi;
    while (sol < sag) {
        if (kova_no(bolme, &ucgenler[sol]) <= bolme->son_kova) {
            ++sol;
        } else {
            --sag;
            const Ucgen gecici = ucgenler[sol];
            ucgenler[sol] = ucgenler[sag];
            ucgenler[sag] = gecici;
        }
    }
    return sol;
}

static void dugum_kur(Bvh *bvh, Ucgen *ucgenler, double pay, size_t no, size_t ilk, size_t sayi,
                      int derinlik)
{
    Kutu kutu = bos_kutu();
    for (size_t i = ilk; i < ilk + sayi; ++i) {
        kutu = birlestir(kutu, ucgen_kutusu(&ucgenler[i]));
    }
    const Vec3 paylar = vec3(pay, pay, pay);
    BvhDugum *dugum = &bvh->dugumler[no];
    dugum->kutu = (Kutu){vec3_cikar(kutu.en_az, paylar), vec3_topla(kutu.en_cok, paylar)};
    dugum->ilk = ilk;
    dugum->sayi = sayi;

    /* Yaprak olarak bırakmanın maliyeti üçgen sayısı kadardır. Çok derindeki düğüm ise
     * maliyetine bakılmadan yaprak kalır: sonuç yine doğru, yalnızca daha yavaş. */
    Bolme bolme;
    double maliyet;
    if (derinlik == BVH_EN_DERIN || !bolme_sec(ucgenler + ilk, sayi, &bolme, &maliyet) ||
        KUTU_MALIYETI + maliyet / yari_alan(kutu) >= (double)sayi) {
        return;
    }

    const size_t sol_sayi = ayir(ucgenler + ilk, sayi, &bolme);
    const size_t cocuk = bvh->dugum_sayisi;
    bvh->dugum_sayisi += 2;
    dugum->ilk = cocuk;
    dugum->sayi = 0;
    dugum_kur(bvh, ucgenler, pay, cocuk, ilk, sol_sayi, derinlik + 1);
    dugum_kur(bvh, ucgenler, pay, cocuk + 1, ilk + sol_sayi, sayi - sol_sayi, derinlik + 1);
}

bool bvh_kur(Bvh *bvh, Ucgen *ucgenler, size_t sayi)
{
    assert(sayi > 0);
    *bvh = (Bvh){0};

    /* Her bölme iki boş olmayan parça verir: n yapraklı ağaçta en çok 2n - 1 düğüm olur.
     * Yer baştan ayrılınca kurulum ortasında bellek hatası olasılığı kalmaz. */
    if (sayi > SIZE_MAX / 2 / sizeof *bvh->dugumler) {
        return false;
    }
    bvh->dugumler = malloc((2 * sayi - 1) * sizeof *bvh->dugumler);
    if (bvh->dugumler == NULL) {
        return false;
    }
    bvh->dugum_sayisi = 1;
    bvh->ucgenler = ucgenler;

    double en_buyuk = 0.0;
    for (size_t i = 0; i < sayi; ++i) {
        const Kutu kutu = ucgen_kutusu(&ucgenler[i]);
        for (int eksen = 0; eksen < 3; ++eksen) {
            en_buyuk = buyuk(en_buyuk, fabs(eksende(kutu.en_az, eksen)));
            en_buyuk = buyuk(en_buyuk, fabs(eksende(kutu.en_cok, eksen)));
        }
    }
    dugum_kur(bvh, ucgenler, KUTU_PAYI * en_buyuk, 0, 0, sayi, 0);
    return true;
}

void bvh_birak(Bvh *bvh)
{
    free(bvh->dugumler);
    *bvh = (Bvh){0};
}

/* Kutu, her eksende iki paralel düzlemin arasıdır. Işının üç aralıkta birden bulunduğu
 * bir parça varsa kutudan geçiyordur. *giris o parçanın başı.
 *
 * ters = 1 / yön. Yön bileşeni 0 ise sonsuz olur; ışın o eksende aralığın içindeyse
 * sınırlar eksi ve artı sonsuza gider ve eksen hiçbir şeyi kısıtlamaz. */
static inline bool kutu_kesis(const Kutu *kutu, Vec3 kaynak, Vec3 ters, double t_min, double t_max,
                              double *giris)
{
    const double x1 = (kutu->en_az.x - kaynak.x) * ters.x;
    const double x2 = (kutu->en_cok.x - kaynak.x) * ters.x;
    const double y1 = (kutu->en_az.y - kaynak.y) * ters.y;
    const double y2 = (kutu->en_cok.y - kaynak.y) * ters.y;
    const double z1 = (kutu->en_az.z - kaynak.z) * ters.z;
    const double z2 = (kutu->en_cok.z - kaynak.z) * ters.z;
    const double yakin = buyuk(buyuk(kucuk(x1, x2), kucuk(y1, y2)), buyuk(kucuk(z1, z2), t_min));
    const double uzak = kucuk(kucuk(buyuk(x1, x2), buyuk(y1, y2)), kucuk(buyuk(z1, z2), t_max));
    *giris = yakin;
    return yakin <= uzak;
}

/* Özyineleme yerine elde tutulan bir yığın: ışın başına çalıştığı için çağrı masrafı
 * önemli, boyu da BVH_EN_DERIN ile sınırlı. */
static const Ucgen *dolas(const Bvh *bvh, Isin isin, double t_min, double t_max, bool ilki_yeter,
                          double *t)
{
    struct {
        const BvhDugum *dugum;
        double giris;
    } bekleyenler[BVH_EN_DERIN];
    int bekleyen = 0;

    const Vec3 ters = vec3(1.0 / isin.yon.x, 1.0 / isin.yon.y, 1.0 / isin.yon.z);
    const Ucgen *bulunan = NULL;
    double en_yakin = t_max;
    double giris;
    const BvhDugum *dugum = bvh->dugumler;
    if (!kutu_kesis(&dugum->kutu, isin.kaynak, ters, t_min, en_yakin, &giris)) {
        return NULL;
    }

    for (;;) {
        if (dugum->sayi == 0) {
            const BvhDugum *yakin = &bvh->dugumler[dugum->ilk];
            const BvhDugum *uzak = yakin + 1;
            double yakin_giris;
            double uzak_giris;
            const bool yakin_var =
                kutu_kesis(&yakin->kutu, isin.kaynak, ters, t_min, en_yakin, &yakin_giris);
            const bool uzak_var =
                kutu_kesis(&uzak->kutu, isin.kaynak, ters, t_min, en_yakin, &uzak_giris);
            if (yakin_var && uzak_var) {
                /* Önce yakın kutu: orada bir üçgen bulunursa uzaktakine çoğu zaman hiç
                 * bakılmaz. */
                if (uzak_giris < yakin_giris) {
                    const BvhDugum *gecici = yakin;
                    yakin = uzak;
                    uzak = gecici;
                    uzak_giris = yakin_giris;
                }
                bekleyenler[bekleyen].dugum = uzak;
                bekleyenler[bekleyen].giris = uzak_giris;
                ++bekleyen;
                dugum = yakin;
                continue;
            }
            if (yakin_var || uzak_var) {
                dugum = yakin_var ? yakin : uzak;
                continue;
            }
        } else {
            const Ucgen *ucgenler = &bvh->ucgenler[dugum->ilk];
            for (size_t i = 0; i < dugum->sayi; ++i) {
                if (ucgen_kesis(&ucgenler[i], isin, t_min, en_yakin, &en_yakin)) {
                    bulunan = &ucgenler[i];
                    if (ilki_yeter) {
                        *t = en_yakin;
                        return bulunan;
                    }
                }
            }
        }

        /* Beklemeye alındıktan sonra daha yakın bir üçgen bulunduysa kutu atlanır. */
        do {
            if (bekleyen == 0) {
                if (bulunan != NULL) {
                    *t = en_yakin;
                }
                return bulunan;
            }
            --bekleyen;
        } while (bekleyenler[bekleyen].giris >= en_yakin);
        dugum = bekleyenler[bekleyen].dugum;
    }
}

const Ucgen *bvh_kesis(const Bvh *bvh, Isin isin, double t_min, double t_max, double *t)
{
    return dolas(bvh, isin, t_min, t_max, false, t);
}

bool bvh_engel_var(const Bvh *bvh, Isin isin, double t_min, double t_max)
{
    double t;
    return dolas(bvh, isin, t_min, t_max, true, &t) != NULL;
}
`,"bvh.h":`#ifndef BVH_H
#define BVH_H

#include "isin.h"
#include "ucgen.h"
#include "vec3.h"

#include <stdbool.h>
#include <stddef.h>

/* Kutu ağacı (bounding volume hierarchy). Işın bir kutuyu ıskalıyorsa içindeki
 * üçgenlerin hiçbirine çarpamaz; hepsi tek bir testle elenir. */

/* Ağacın en çok inebileceği derinlik. Dolaşırken kullanılan yığının boyu da budur:
 * sınır kurulurken konduğu için yığın hiçbir modelde taşmaz. */
enum { BVH_EN_DERIN = 64 };

/* Kenarları eksenlere paralel kutu. */
typedef struct {
    Vec3 en_az, en_cok;
} Kutu;

typedef struct {
    Kutu kutu;
    /* Yaprakta ilk üçgenin sırası. Ara düğümde sol çocuğun sırası; sağ çocuk hep onun
     * hemen arkasındadır, ayrıca saklanmaz. */
    size_t ilk;
    /* Yapraktaki üçgen sayısı; ara düğümde 0. */
    size_t sayi;
} BvhDugum;

/* Düğümlerin sahibi ağaçtır, üçgenlerin sahibi çağıran. İlk düğüm köktür. */
typedef struct {
    BvhDugum *dugumler;
    size_t dugum_sayisi;
    const Ucgen *ucgenler;
} Bvh;

/* Üçgenlerin dizideki yerini değiştirir: aynı yapraktakiler yan yana gelir ve ayrı bir
 * sıra dizisi gerekmez. Ağaç yaşadıkça dizi yerinde kalmalı ve üçgenler taşınmamalı.
 * sayi > 0 olmalı. Bellek yetmezse false döner, *bvh boş kalır. */
bool bvh_kur(Bvh *bvh, Ucgen *ucgenler, size_t sayi);

/* Boş ya da zaten bırakılmış ağaçta da güvenlidir. */
void bvh_birak(Bvh *bvh);

/* Bütün üçgenleri tek tek denemekle aynı sonucu verir: t_min < t < t_max aralığındaki
 * en yakın üçgen; yoksa NULL döner ve *t değişmez. */
const Ucgen *bvh_kesis(const Bvh *bvh, Isin isin, double t_min, double t_max, double *t);

/* Aralıkta herhangi bir üçgen var mı? İlk bulduğunda durur. */
bool bvh_engel_var(const Bvh *bvh, Isin isin, double t_min, double t_max);

#endif
`,"cizim.c":`#include "cizim.h"

#include "renk.h"
#include "rng.h"
#include "yol.h"

#include <assert.h>
#include <math.h>
#include <stddef.h>

Vec3 piksel_rengi(const Sahne *sahne, const Kamera *kamera, const CizimAyari *ayar, int x, int y)
{
    /* Tohum piksel numarası: tek bir üreteç tüm görüntüde paylaşılsaydı her piksel
     * kendinden öncekilere bağlı olur, satırlar ayrı ayrı hesaplanamazdı. */
    Rng rng = rng_kur((uint64_t)y * (uint64_t)ayar->genislik + (uint64_t)x);
    Vec3 toplam = vec3(0.0, 0.0, 0.0);

    /* Piksel kutucuklara bölünüyor ve her birinden rastgele bir nokta alınıyor.
     * Tümüyle rastgele noktalar kümelenip boşluk bırakabilir; tam düzenli ızgara ise
     * damalı zemin gibi düzenli desenlerle çakışıp yeni desenler üretir. */
    for (int j = 0; j < ayar->izgara; ++j) {
        for (int i = 0; i < ayar->izgara; ++i) {
            const double u = (x + (i + rng_birim(&rng)) / ayar->izgara) / ayar->genislik;
            const double v = (y + (j + rng_birim(&rng)) / ayar->izgara) / ayar->yukseklik;
            const Isin isin = kamera_isin(kamera, u, v);
            const Vec3 renk = ayar->yontem == YONTEM_YOL
                                  ? yol_rengi(sahne, isin, ayar->sekme, &rng)
                                  : isin_rengi(sahne, isin, ayar->sekme);
            toplam = vec3_topla(toplam, renk);
        }
    }
    return vec3_olcekle(toplam, exp2(ayar->poz) / ((double)ayar->izgara * ayar->izgara));
}

void satirlari_ciz(const Sahne *sahne, const Kamera *kamera, const CizimAyari *ayar, int ilk,
                   int son, uint8_t *rgb)
{
    assert(ayar->is_parcacigi >= 1 && ayar->is_parcacigi <= EN_COK_IS_PARCACIGI);

    /* Yarış durumu (data race): iki iş parçacığı aynı veriye aynı anda erişir ve en az biri
     * yazarsa sonuç, hangisinin önce davrandığına bağlı kalır. Burada kilit ya da atomik
     * işlem yok, çünkü paylaşılan hiçbir şeye yazılmıyor:
     *  - sahne, kamera, ayarlar, üçgenler ve ağaç çizim boyunca yalnızca okunuyor;
     *  - her iş parçacığı rgb'nin yalnızca kendi satırına yazıyor, yeri y'den hesaplanıyor.
     *    Ortak ilerleyen tek bir yazma işaretçisi olsaydı yarış tam orada çıkardı;
     *  - rastgele sayı üreteci her pikselde baştan kuruluyor ve piksel_rengi'nin yerelinde.
     * Son madde görüntünün iş parçacığı sayısından bağımsız olmasını da sağlıyor.
     *
     * default(none): paylaşılan her değişken elle yazılmak zorunda; sonradan eklenen bir
     * değişken farkında olmadan paylaşılırsa kod derlenmez.
     *
     * dynamic: gökyüzü satırı ucuz, camdan geçen satır pahalı. Satırlar baştan eşit
     * bölünseydi ucuz payı alan erken bitirip ötekileri beklerdi. */
#pragma omp parallel for default(none) shared(sahne, kamera, ayar, ilk, son, rgb) \\
    schedule(dynamic) num_threads(ayar->is_parcacigi)
    for (int y = ilk; y < son; ++y) {
        uint8_t *yaz = rgb + (size_t)y * (size_t)ayar->genislik * 3;
        for (int x = 0; x < ayar->genislik; ++x) {
            const Vec3 renk = piksel_rengi(sahne, kamera, ayar, x, y);
            *yaz++ = renk_bayta(renk.x);
            *yaz++ = renk_bayta(renk.y);
            *yaz++ = renk_bayta(renk.z);
        }
    }
}

void goruntu_ciz(const Sahne *sahne, const Kamera *kamera, const CizimAyari *ayar, uint8_t *rgb)
{
    satirlari_ciz(sahne, kamera, ayar, 0, ayar->yukseklik, rgb);
}
`,"cizim.h":`#ifndef CIZIM_H
#define CIZIM_H

#include "kamera.h"
#include "sahne.h"
#include "vec3.h"

#include <stdint.h>

/* HIZLI: gürültüsüz, dolaylı ışık yerine sabit ortam payı (Whitted, 1980).
 * YOL: path tracing; dolaylı ışığı hesaplar, az örnekte gürültülüdür. */
typedef enum {
    YONTEM_HIZLI = 0,
    YONTEM_YOL
} Yontem;

/* Bütün çekirdekleri kullanmak dizüstünü ısıtıp kapatabiliyor; sınır bu yüzden var.
 * Tek yerde duruyor ki ortam değişkeni ya da yanlış bir çağrı onu aşamasın. */
enum { EN_COK_IS_PARCACIGI = 4 };

/* Piksel başına izgara * izgara örnek alınır. sekme, bir ışının en çok kaç kez
 * yansıyacağıdır ve 0 olabilir; genislik, yukseklik ve izgara en az 1 olmalı. */
typedef struct {
    int genislik;
    int yukseklik;
    int izgara;
    int sekme;
    Yontem yontem;
    /* Fotoğraftaki gibi durak cinsinden: +1 iki kat, -1 yarı ışık, 0 değişiklik yok. */
    double poz;
    /* Satırların aynı anda kaç iş parçacığıyla çizileceği: 1 ile
     * EN_COK_IS_PARCACIGI arası. Görüntüyü değil yalnızca süreyi değiştirir. */
    int is_parcacigi;
} CizimAyari;

/* Bir pikselin doğrusal (gamasız) rengi. Yalnızca parametrelerine bağlı: pikseller
 * hangi sırayla ya da hangi iş parçacığında hesaplanırsa hesaplansın sonuç aynı. */
Vec3 piksel_rengi(const Sahne *sahne, const Kamera *kamera, const CizimAyari *ayar, int x, int y);

/* rgb: genislik * yukseklik * 3 bayt, üst satırdan başlar. satirlari_ciz yalnızca
 * [ilk, son) satırlarını yazar; rgb yine görüntünün başını gösterir. */
void satirlari_ciz(const Sahne *sahne, const Kamera *kamera, const CizimAyari *ayar, int ilk,
                   int son, uint8_t *rgb);
void goruntu_ciz(const Sahne *sahne, const Kamera *kamera, const CizimAyari *ayar, uint8_t *rgb);

#endif
`,"dalga.c":`#include "dalga.h"

#include <math.h>
#include <stddef.h>

Vec3 dalga_normali(Vec3 birim_normal, Vec3 nokta, Vec3 gelen, double siddet)
{
    /* Payların toplamı 1: dalgalar üst üste gelse de eğim siddet'i aşamaz. Boylar ve yönler
     * birbirinin katı değil, yoksa desen kısa aralıkla tekrar eder ve göze çarpardı. */
    static const struct {
        double yon_derece, boy, faz, pay;
    } DALGALAR[] = {
        {12.0, 1.90, 0.3, 0.30}, {-31.0, 1.13, 2.1, 0.25}, {68.0, 0.71, 4.4, 0.20},
        {-77.0, 0.43, 1.2, 0.15}, {35.0, 0.27, 5.3, 0.10},
    };
    double egim_x = 0.0;
    double egim_z = 0.0;
    for (size_t i = 0; i < sizeof DALGALAR / sizeof DALGALAR[0]; ++i) {
        const double aci = DALGALAR[i].yon_derece * PI / 180.0;
        const double x = sin(aci);
        const double z = cos(aci);
        const double evre =
            2.0 * PI / DALGALAR[i].boy * (x * nokta.x + z * nokta.z) + DALGALAR[i].faz;
        const double egim = siddet * DALGALAR[i].pay * cos(evre);
        egim_x += egim * x;
        egim_z += egim * z;
    }

    /* Suya sıyırarak bakan ışında eğik normal, yansımayı suyun altına gönderebilir. Gerçekte
     * o yamaç öndeki dalganın arkasında kalır ve görünmezdi. Işının suya diklik payı c ise
     * eğimin 0.4c'yi aşmaması yansımanın üstte kalmasına yetiyor:
     * c(1 - e^2) > 2e, çünkü e <= 0.4c iken sol taraf en az 0.84c, sağ taraf en çok 0.8c. */
    const double egim = sqrt(egim_x * egim_x + egim_z * egim_z);
    const double en_cok = 0.4 * -vec3_nokta(gelen, birim_normal);
    const double olcek = egim > en_cok ? en_cok / egim : 1.0;
    return vec3_normalize(
        vec3_cikar(birim_normal, vec3_olcekle(vec3(egim_x, 0.0, egim_z), olcek)));
}
`,"dalga.h":`#ifndef DALGA_H
#define DALGA_H

#include "vec3.h"

/* Su yüzeyinin yansıma için eğilmiş normali (bump mapping, Blinn, 1978). Yüzeyin kendisi
 * düz kalır: dalgayı üçgenlerle kurmak binlerce üçgen isterdi, oysa bu kadar alçak bir
 * dalgada göze görünen yalnızca yansımanın kırılması.
 *
 * birim_normal yatay suyun, ışının geldiği tarafa bakan normali. siddet, dalganın en
 * büyük eğimi (0.02 = her birimde 0.02 yükselme). Yansıyan ışın her zaman suyun üstünde
 * kalır. */
Vec3 dalga_normali(Vec3 birim_normal, Vec3 nokta, Vec3 gelen, double siddet);

#endif
`,"dekor.c":`#include "dekor.h"

#include <assert.h>

bool dekor_tamamla(Dekor *dekor)
{
    assert(dekor->parca_sayisi <= DEKOR_EN_COK_PARCA);
    for (int i = 0; i < dekor->parca_sayisi; ++i) {
        UcgenDizisi *parca = &dekor->parcalar[i];
        if (parca->bellek_yok || !bvh_kur(&dekor->agaclar[i], parca->ucgenler, parca->sayi)) {
            dekor_birak(dekor);
            return false;
        }
        dekor->modeller[i] = (SahneModeli){.ucgenler = parca->ucgenler,
                                           .ucgen_sayisi = parca->sayi,
                                           .bvh = &dekor->agaclar[i],
                                           .malzeme = dekor->malzemeler[i]};
    }
    dekor->sahne = (Sahne){.kureler = &dekor->kure,
                           .kure_sayisi = dekor->kure_var ? 1 : 0,
                           .duzlemler = &dekor->zemin,
                           .duzlem_sayisi = 1,
                           .modeller = dekor->modeller,
                           .model_sayisi = (size_t)dekor->parca_sayisi,
                           .gunes_yonu = vec3_normalize(dekor->gunes_yonu),
                           .gunes_gucu = dekor->gunes_gucu,
                           .hava = &dekor->hava,
                           .ortam = dekor->ortam};
    return true;
}

void dekor_birak(Dekor *dekor)
{
    for (int i = 0; i < DEKOR_EN_COK_PARCA; ++i) {
        bvh_birak(&dekor->agaclar[i]);
        ucgen_dizisi_birak(&dekor->parcalar[i]);
    }
    *dekor = (Dekor){0};
}

bool dekor_kamerasi(const Dekor *dekor, Kamera *kamera, double en_boy)
{
    return kamera_kur(kamera, dekor->kamera_konumu, dekor->kamera_hedefi, vec3(0.0, 1.0, 0.0),
                      dekor->kamera_fov, en_boy);
}
`,"dekor.h":`#ifndef DEKOR_H
#define DEKOR_H

#include "bvh.h"
#include "kamera.h"
#include "sahne.h"
#include "yuzey.h"

#include <stdbool.h>

/* Geometrisi formülle üretilen sahnelerin ortak iskeleti. Her sahne kendi parçalarını,
 * ışığını ve kamerasını doldurur; ağaçları kurmak, birbirine bağlamak ve bırakmak burada. */

enum { DEKOR_EN_COK_PARCA = 40 };

/* sahne aynı yapının öteki alanlarını gösterir: tamamlandıktan sonra yapı taşınmamalı ve
 * kopyalanmamalı. */
typedef struct {
    /* Malzeme model başına olduğu için her renk ayrı bir parça. */
    UcgenDizisi parcalar[DEKOR_EN_COK_PARCA];
    Malzeme malzemeler[DEKOR_EN_COK_PARCA];
    int parca_sayisi;

    SahneDuzlemi zemin;
    SahneKuresi kure;
    bool kure_var;
    Hava hava;
    Vec3 gunes_yonu;
    double gunes_gucu;
    double ortam;

    Vec3 kamera_konumu;
    Vec3 kamera_hedefi;
    double kamera_fov;
    /* Durak cinsinden. */
    double poz;

    /* Buradan sonrasını dekor_tamamla doldurur. */
    Bvh agaclar[DEKOR_EN_COK_PARCA];
    SahneModeli modeller[DEKOR_EN_COK_PARCA];
    Sahne sahne;
} Dekor;

/* Bir sahnenin kurucusu: boş dekoru doldurur ve tamamlar. Bellek yetmezse false döner ve
 * ayrılan her şey bırakılmış olur. */
typedef bool (*DekorKurucu)(Dekor *dekor);

/* Üçgenler eklendikten sonra çağrılır; kurucuların son işi. gunes_yonu birim uzunlukta
 * olmak zorunda değil. */
bool dekor_tamamla(Dekor *dekor);

/* Boş ya da zaten bırakılmış dekorda da güvenlidir. */
void dekor_birak(Dekor *dekor);

bool dekor_kamerasi(const Dekor *dekor, Kamera *kamera, double en_boy);

#endif
`,"dizi.h":`#ifndef DIZI_H
#define DIZI_H

#include <stddef.h>
#include <stdint.h>
#include <stdlib.h>

/* Kapasiteyi ikiye katlar: teker teker büyütmek n eleman için n² kopya demekti.
 * Bellek yetmezse NULL döner; eski dizi olduğu gibi kalır ve bırakmak çağırana düşer. */
static inline void *dizi_buyut(void *dizi, size_t *kapasite, size_t eleman_boyu)
{
    if (*kapasite > SIZE_MAX / 2 / eleman_boyu) {
        return NULL;
    }
    const size_t yeni_kapasite = *kapasite == 0 ? 64 : *kapasite * 2;
    void *yeni = realloc(dizi, yeni_kapasite * eleman_boyu);
    if (yeni != NULL) {
        *kapasite = yeni_kapasite;
    }
    return yeni;
}

#endif
`,"domino.c":`#include "domino.h"

#include <math.h>

/* Komşu taşların ön yüzleri arasındaki yol. */
static const double ARALIK = 0.235;

static const Vec3 MERKEZ = {0.0, 0.0, -5.0};

Vec3 domino_noktasi(const DominoTasi *tas, Vec3 yerel)
{
    const double c = cos(tas->egim);
    const double s = sin(tas->egim);
    const double ileri = yerel.x * c + yerel.y * s;
    const double yukari = -yerel.x * s + yerel.y * c;
    const Vec3 on = vec3(cos(tas->yon), 0.0, sin(tas->yon));
    const Vec3 yan = vec3(-on.z, 0.0, on.x);
    return vec3_topla(vec3_topla(tas->yer, vec3(0.0, yukari, 0.0)),
                      vec3_topla(vec3_olcekle(on, ileri), vec3_olcekle(yan, yerel.z)));
}

/* İki taşın birbirine bakan yüzleri arasındaki en kısa uzaklık; eksiyse iç içeler. Az
 * eğik taşta ön üst köşe sonrakinin arkasına değer. Çok yatık taşlar ise neredeyse yüz
 * yüzedir ve sonrakinin arka alt köşesi önce değebilir. Sarmal kıvrıldığı için taşlar
 * paralel değil; bu yüzden her kenarın iki ucuna da bakılıyor. */
static double komsu_uzakligi(const DominoTasi *tas, const DominoTasi *sonraki)
{
    const Vec3 arka = domino_noktasi(sonraki, vec3(-DOMINO_KALINLIK, 0.0, 0.0));
    const Vec3 geri = vec3_cikar(domino_noktasi(sonraki, vec3(-1.0, 0.0, 0.0)), sonraki->yer);
    const Vec3 ileri = vec3_cikar(domino_noktasi(tas, vec3(1.0, 0.0, 0.0)), tas->yer);
    double en_az = (double)INFINITY;
    for (int i = -1; i <= 1; i += 2) {
        const double yan = i * DOMINO_EN / 2.0;
        const Vec3 ust = domino_noktasi(tas, vec3(0.0, DOMINO_BOY, yan));
        const Vec3 alt = domino_noktasi(sonraki, vec3(-DOMINO_KALINLIK, 0.0, yan));
        en_az = fmin(en_az, vec3_nokta(vec3_cikar(ust, arka), geri));
        en_az = fmin(en_az, vec3_nokta(vec3_cikar(alt, tas->yer), ileri));
    }
    return en_az;
}

/* Taş, sonrakine yaslandığı açıya kadar devrilir. Düz bir dizide açının formülü var:
 * boy * sin(a - b) = aralık * cos(b) - kalınlık. Sarmalda hangi köşenin değeceği de
 * değiştiği için ikiye bölme kullanılıyor; uzaklık eğim arttıkça hep azalıyor. */
static double yaslanma_egimi(DominoTasi tas, const DominoTasi *sonraki)
{
    double dik = 0.0;
    double yatik = PI / 2.0;
    for (int i = 0; i < 50; ++i) {
        tas.egim = 0.5 * (dik + yatik);
        if (komsu_uzakligi(&tas, sonraki) > 0.0) {
            dik = tas.egim;
        } else {
            yatik = tas.egim;
        }
    }
    return dik;
}

int domino_diz(DominoTasi *taslar, int *cephe)
{
    /* Arşimet sarmalı: her turda yarıçap aynı miktarda azalır, kollar arasındaki yol
     * hep aynı genişlikte kalır. */
    const double tur_payi = 0.80;
    const double ic_yaricap = 1.35;
    const double azalma = tur_payi / (2.0 * PI);
    /* Dalganın başı kameranın tam önüne denk gelsin diye bu açıdan başlıyor. */
    double aci = 3.60;
    double r = 4.3;
    int sayi = 0;
    while (sayi < DOMINO_EN_COK && r > ic_yaricap) {
        const double c = cos(aci);
        const double s = sin(aci);
        taslar[sayi++] = (DominoTasi){.yer = vec3_topla(MERKEZ, vec3(r * c, 0.0, r * s)),
                                      .yon = atan2(r * c - azalma * s, -r * s - azalma * c)};
        const double adim = ARALIK / sqrt(r * r + azalma * azalma);
        aci += adim;
        r -= azalma * adim;
    }

    /* Her taş bir sonrakine yaslandığı için hesap ayaktaki ilk taştan geriye gidiyor. */
    *cephe = sayi < 78 ? sayi - 1 : 78;
    for (int i = *cephe - 1; i >= 0; --i) {
        taslar[i].egim = yaslanma_egimi(taslar[i], &taslar[i + 1]);
    }
    return sayi;
}

/* Gökkuşağının renkleri; t 0-1. Dıştaki pembeden başlıyor ki kırmızı, dalganın başına
 * yani kameranın önüne denk gelsin. */
static Vec3 gokkusagi(double t)
{
    const double ton = 6.0 * fmod(0.83 + 0.84 * t, 1.0);
    const Vec3 saf = vec3(fabs(ton - 3.0) - 1.0, 2.0 - fabs(ton - 2.0), 2.0 - fabs(ton - 4.0));
    const Vec3 kirpik = vec3(fmin(fmax(saf.x, 0.0), 1.0), fmin(fmax(saf.y, 0.0), 1.0),
                             fmin(fmax(saf.z, 0.0), 1.0));
    /* Kanal hiç 0 olmuyor: gerçek boyalar her rengi biraz yansıtır, 0 olan kanal dolaylı
     * ışıkta kapkara kalırdı. */
    return vec3_olcekle(vec3_karistir(vec3(1.0, 1.0, 1.0), kirpik, 0.90), 0.78);
}

bool domino_kur(Dekor *dekor)
{
    enum { RENK = 30 };
    *dekor = (Dekor){0};
    DominoTasi taslar[DOMINO_EN_COK];
    int cephe;
    const int sayi = domino_diz(taslar, &cephe);
    for (int i = 0; i < sayi; ++i) {
        const DominoTasi *tas = &taslar[i];
        const Vec3 merkez =
            domino_noktasi(tas, vec3(-DOMINO_KALINLIK / 2.0, DOMINO_BOY / 2.0, 0.0));
        const Vec3 x = domino_noktasi(tas, vec3(DOMINO_KALINLIK / 2.0, 0.0, 0.0));
        const Vec3 y = domino_noktasi(tas, vec3(0.0, DOMINO_BOY / 2.0, 0.0));
        const Vec3 z = domino_noktasi(tas, vec3(0.0, 0.0, DOMINO_EN / 2.0));
        egik_kutu_ekle(&dekor->parcalar[i * RENK / sayi], merkez, vec3_cikar(x, tas->yer),
                       vec3_cikar(y, tas->yer), vec3_cikar(z, tas->yer));
    }
    for (int i = 0; i < RENK; ++i) {
        dekor->malzemeler[i] = malzeme_parlak(gokkusagi((double)i / RENK), 0.06);
    }
    dekor->parca_sayisi = RENK;

    dekor->kure = (SahneKuresi){{vec3_topla(MERKEZ, vec3(0.0, 0.75, 0.0)), 0.75},
                                malzeme_parlak(vec3(0.90, 0.90, 0.90), 0.92)};
    dekor->kure_var = true;
    const Malzeme masa = malzeme_parlak(vec3(0.05, 0.06, 0.09), 0.16);
    dekor->zemin = (SahneDuzlemi){.duzlem = {vec3(0.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0)},
                                  .malzeme_a = masa,
                                  .malzeme_b = masa,
                                  .kare_boyu = 1.0};
    dekor->hava = (Hava){.ufuk = vec3(0.95, 0.72, 0.55),
                         .tepe = vec3(0.20, 0.34, 0.70),
                         .gunes = vec3(1.0, 0.86, 0.68)};
    dekor->gunes_yonu = vec3(-0.80, 0.62, 0.35);
    dekor->gunes_gucu = 1.8;
    dekor->ortam = 0.35;
    dekor->kamera_konumu = vec3(0.6, 2.9, 2.6);
    dekor->kamera_hedefi = vec3(0.1, 0.0, -4.1);
    dekor->kamera_fov = 40.0;
    dekor->poz = -0.45;
    return dekor_tamamla(dekor);
}
`,"domino.h":`#ifndef DOMINO_H
#define DOMINO_H

#include "dekor.h"
#include "vec3.h"

#include <stdbool.h>

/* Dıştan içe sarılan bir domino dizisi, devrilirken donmuş bir an. Zemin y = 0'da. */

bool domino_kur(Dekor *dekor);

/* Taşın kendi ekseninde x devrildiği yön (ön yüz x = 0'da, arka yüz x = -KALINLIK'ta),
 * y yukarı, z yan. */
static const double DOMINO_KALINLIK = 0.085;
static const double DOMINO_BOY = 0.62;
static const double DOMINO_EN = 0.32;

enum { DOMINO_EN_COK = 400 };

typedef struct {
    /* Devrilirken yerinden kıpırdamayan kenarın, yani ön alt kenarın ortası. */
    Vec3 yer;
    /* Devrildiği yönün x ekseniyle açısı ve öne eğimi; radyan. */
    double yon;
    double egim;
} DominoTasi;

/* Taşın kendi eksenindeki noktanın dünyadaki yeri. */
Vec3 domino_noktasi(const DominoTasi *tas, Vec3 yerel);

/* Taşları dizer, dalganın geçtiklerini devirir ve sayılarını döndürür. *cephe, henüz
 * dokunulmamış ilk taşın sırası. taslar en az DOMINO_EN_COK uzunlukta olmalı. */
int domino_diz(DominoTasi *taslar, int *cephe);

#endif
`,"duzlem.c":`#include "duzlem.h"

bool duzlem_kesis(const Duzlem *duzlem, Isin isin, double t_min, double t_max, double *t)
{
    /* Düzleme paralel ışın. Yalnızca tam sıfır eleniyor: neredeyse paralel ışın
     * ufka yakın, çok uzak ama geçerli bir noktaya çarpar; burada bir eşik
     * kullanmak zemini ufuktan önce keserdi. */
    const double yaklasma = vec3_nokta(isin.yon, duzlem->normal);
    if (yaklasma == 0.0) {
        return false;
    }

    const double aday =
        vec3_nokta(vec3_cikar(duzlem->nokta, isin.kaynak), duzlem->normal) / yaklasma;
    if (!(aday > t_min && aday < t_max)) {
        return false;
    }
    *t = aday;
    return true;
}
`,"duzlem.h":`#ifndef DUZLEM_H
#define DUZLEM_H

#include "isin.h"
#include "vec3.h"

#include <stdbool.h>

/* Sonsuz düzlem: üzerindeki herhangi bir nokta ve birim normal. */
typedef struct {
    Vec3 nokta;
    Vec3 normal;
} Duzlem;

/* Sözleşme kure_kesis ile aynı: uçlar hariç t_min < t < t_max, bulunamazsa false
 * döner ve *t değişmez. Düzlemin iki yüzü de görünür. */
bool duzlem_kesis(const Duzlem *duzlem, Isin isin, double t_min, double t_max, double *t);

#endif
`,"gurultu.c":`#include "gurultu.h"

#include "rng.h"

#include <math.h>

static double kose_degeri(int64_t i, int64_t j)
{
    /* İki koordinat tek tohuma iki büyük tek sayıyla katılıyor. Düz i + j olsaydı aynı
     * köşegendeki bütün noktalar aynı değeri alırdı. */
    Rng rng = rng_kur((uint64_t)i * 0x9E3779B185EBCA87u ^ (uint64_t)j * 0xC2B2AE3D27D4EB4Fu);
    return rng_birim(&rng);
}

/* Eğimi iki uçta da 0: doğrusal geçişte karelerin kenarları kırık çizgi olarak görünürdü. */
static double yumusat(double t)
{
    return t * t * (3.0 - 2.0 * t);
}

static double karistir(double a, double b, double t)
{
    return a * (1.0 - t) + b * t;
}

double gurultu(double x, double z)
{
    const double taban_x = floor(x);
    const double taban_z = floor(z);
    const int64_t i = (int64_t)taban_x;
    const int64_t j = (int64_t)taban_z;
    const double u = yumusat(x - taban_x);
    const double v = yumusat(z - taban_z);
    return karistir(karistir(kose_degeri(i, j), kose_degeri(i + 1, j), u),
                    karistir(kose_degeri(i, j + 1), kose_degeri(i + 1, j + 1), u), v);
}

double kat_gurultu(double x, double z)
{
    double toplam = 0.0;
    double pay = 0.5;
    for (int i = 0; i < 5; ++i) {
        toplam += pay * gurultu(x, z);
        /* Tam 2 yerine 2.03 ve kaydırma: katların tamsayı noktaları üst üste gelirse
         * yumuşatmanın düz kaldığı yerler birikir ve kare kare iz bırakır. */
        x = 2.03 * x + 5.0;
        z = 2.03 * z + 9.0;
        pay *= 0.5;
    }
    return toplam;
}
`,"gurultu.h":`#ifndef GURULTU_H
#define GURULTU_H

/* Yumuşak rastgele yüzey (value noise): tamsayı noktalara rastgele değerler konur, arası
 * yumuşakça doldurulur. Aynı nokta her zaman aynı değeri verir; arazi bu yüzden dosyada
 * saklanmaz, her çalışmada yeniden hesaplanır. Sonuç 0-1 aralığında. */
double gurultu(double x, double z);

/* Her katı bir öncekinden iki kat sık ve yarı yükseklikte beş gürültünün toplamı: büyük
 * tepelerin üstünde küçük tümsekler. Sonuç yine 0-1 aralığında. */
double kat_gurultu(double x, double z);

#endif
`,"isin.h":`#ifndef ISIN_H
#define ISIN_H

#include "vec3.h"

/* yon birim uzunlukta tutulur: böylece t doğrudan mesafedir ve ileride
 * "en yakın çarpma" ile epsilon karşılaştırmaları sahne ölçeğiyle aynı birimde olur. */
typedef struct {
    Vec3 kaynak;
    Vec3 yon;
} Isin;

static inline Vec3 isin_nokta(Isin isin, double t)
{
    return vec3_topla(isin.kaynak, vec3_olcekle(isin.yon, t));
}

#endif
`,"kamera.c":`#include "kamera.h"

#include <float.h>
#include <math.h>

/* NaN her karşılaştırmada yanlış verdiği için burada elenir. isfinite yerine
 * DBL_MAX: MinGW'nin isfinite makrosu double'ı float'a çevirdiği bir dal içeriyor
 * ve -Wconversion ile uyarı üretiyor. */
static bool pozitif_ve_sonlu(double x)
{
    return x > 0.0 && x <= DBL_MAX;
}

/* vec3_normalize sıfır vektörde assert ile durur. Kamera ayarı ise düzeltilebilir
 * bir girdi hatasıdır; programı durdurmak yerine çağırana bildirilmeli. */
static bool birim_yap(Vec3 a, Vec3 *birim)
{
    if (!pozitif_ve_sonlu(vec3_uzunluk_kare(a))) {
        return false;
    }
    *birim = vec3_normalize(a);
    return true;
}

bool kamera_kur(Kamera *kamera, Vec3 konum, Vec3 hedef, Vec3 yukari_ipucu,
                double dikey_fov_derece, double en_boy)
{
    if (!pozitif_ve_sonlu(dikey_fov_derece) || dikey_fov_derece >= 180.0) {
        return false;
    }
    if (!pozitif_ve_sonlu(en_boy)) {
        return false;
    }

    Vec3 ileri;
    Vec3 ipucu;
    if (!birim_yap(vec3_cikar(hedef, konum), &ileri) || !birim_yap(yukari_ipucu, &ipucu)) {
        return false;
    }

    /* İki birim vektörün çapraz çarpımının uzunluğu aradaki açının sinüsüdür.
     * Tam sıfırla karşılaştırmak yetmez: neredeyse paralelken kalan yalnızca
     * yuvarlama hatasıdır ve kamera rastgele bir yöne yatardı. */
    const double en_kucuk_sinus = 1e-6;
    const Vec3 yana = vec3_capraz(ileri, ipucu);
    if (vec3_uzunluk_kare(yana) < en_kucuk_sinus * en_kucuk_sinus) {
        return false;
    }
    const Vec3 sag = vec3_normalize(yana);
    /* İpucu bakışa dik olmayabilir; gerçek yukarı yön yeniden hesaplanmazsa
     * görüntü yamulurdu. */
    const Vec3 yukari = vec3_capraz(sag, ileri);

    /* Dikey açı sabit, yatay açı en-boy oranından: görüntü genişleyince sahne
     * yakınlaşmaz, yanlardan daha fazlası görünür. */
    const double yari_yukseklik = tan(dikey_fov_derece * PI / 180.0 / 2.0);
    const double yari_genislik = yari_yukseklik * en_boy;

    kamera->konum = konum;
    kamera->ileri = ileri;
    kamera->sag = vec3_olcekle(sag, yari_genislik);
    kamera->yukari = vec3_olcekle(yukari, yari_yukseklik);
    return true;
}

Isin kamera_isin(const Kamera *kamera, double u, double v)
{
    /* Görüntü düzlemi kameradan 1 birim ileride. Açıyı eşit bölmek yerine düzlemi
     * eşit bölmek, düz çizgilerin görüntüde de düz kalmasını sağlar. */
    const Vec3 yatay = vec3_olcekle(kamera->sag, 2.0 * u - 1.0);
    const Vec3 dikey = vec3_olcekle(kamera->yukari, 1.0 - 2.0 * v);
    const Vec3 yon = vec3_topla(kamera->ileri, vec3_topla(yatay, dikey));

    return (Isin){.kaynak = kamera->konum, .yon = vec3_normalize(yon)};
}
`,"kamera.h":`#ifndef KAMERA_H
#define KAMERA_H

#include "isin.h"
#include "vec3.h"

#include <stdbool.h>

/* sag ve yukari birim vektör değil: görüş alanının yarısı kadar ölçeklenmiş
 * durumdalar. Trigonometri böylece piksel başına değil, bir kez hesaplanır. */
typedef struct {
    Vec3 konum;
    Vec3 ileri;
    Vec3 sag;
    Vec3 yukari;
} Kamera;

/* yukari_ipucu yalnızca kameranın hangi yanının üst olduğunu söyler; bakışa dik
 * ya da birim uzunlukta olması gerekmez.
 * en_boy = genişlik / yükseklik.
 *
 * Kurulamayan durumda false döner ve *kamera değişmez: hedef konumla aynıysa,
 * yukari_ipucu bakışa paralelse ya da dikey_fov_derece (0, 180) dışındaysa. */
bool kamera_kur(Kamera *kamera, Vec3 konum, Vec3 hedef, Vec3 yukari_ipucu,
                double dikey_fov_derece, double en_boy);

/* u soldan sağa, v yukarıdan aşağıya 0-1. v'nin aşağı artması görüntü
 * satırlarının sırasıyla aynı; ters çevirme tek yerde, burada yapılır. */
Isin kamera_isin(const Kamera *kamera, double u, double v);

#endif
`,"kapadokya.c":`#include "kapadokya.h"

#include "gurultu.h"

#include <math.h>
#include <stddef.h>

static const Vec3 KAMERA_KONUMU = {0.0, 1.5, 3.5};

/* --- Arazi --- */

double kapadokya_arazi(double x, double z)
{
    const double kiyi = -10.6 - 1.2 * sin(0.22 * x) - 0.05 * x;
    const double icerisi = kiyi - z;
    if (icerisi < 0.0) {
        return -0.3 + 0.3 * fmax(icerisi, -1.0);
    }
    /* Kıyıda düz bir kumsal, içeride tepeler: ikisi de kıyıdan uzaklaştıkça yavaş yavaş
     * devreye giriyor ki su kenarında duvar oluşmasın. Üs, gürültünün orta değerlerini
     * bastırıp vadileri genişletiyor. */
    const double kumsal = 1.1 * (1.0 - exp(-0.7 * icerisi));
    const double tepe = 13.0 * pow(kat_gurultu(0.09 * x + 3.0, 0.09 * z), 1.6);
    /* Orta değerin mutlak farkı keskin dipli oluklar verir: yağmurun tüfte açtığı yarıklar.
     * Düz gürültü yalnızca yuvarlak kum tepesi üretiyordu. */
    const double oluk = fabs(2.0 * kat_gurultu(0.30 * x + 11.0, 0.22 * z) - 0.97);
    /* En ince katının dalga boyu 0.13: kıyıdaki üçgenlerin üç katı. Daha incesi üçgenlerin
     * arasına düşer ve tümsek yerine rastgele parlayan yüzler verirdi. */
    const double puruz = 0.6 * kat_gurultu(0.45 * x, 0.45 * z);
    return -0.3 + kumsal + (1.0 - exp(-0.10 * icerisi)) * (tepe + 3.2 * oluk + puruz);
}

/* Izgara kare değil, kameradan açılan bir yelpaze: kareler uzaklıkla orantılı büyüdüğü
 * için ekranda hep aynı boyda görünür. Eşit kareler önde köşeli durur, arkada bir
 * piksele yüzlerce üçgen harcardı. */
static Vec3 arazi_noktasi(const void *sekil, double u, double v)
{
    (void)sekil;
    const double yakin = 11.5;
    const double uzak = 73.5;
    const double yari_en = 1.05;
    const double uzaklik = yakin * pow(uzak / yakin, u);
    const double x = KAMERA_KONUMU.x + yari_en * uzaklik * (2.0 * v - 1.0);
    const double z = KAMERA_KONUMU.z - uzaklik;
    return vec3(x, kapadokya_arazi(x, z), z);
}

/* v'yi tam tura çevirir. sin(2 pi) tam sıfır çıkmadığı için v = 1, v = 0'a eşitleniyor;
 * yoksa turun kapandığı yerde saç teli kadar bir yarık kalırdı. */
static double tur_acisi(double v)
{
    return v >= 1.0 ? 0.0 : 2.0 * PI * v;
}

/* --- Peri bacaları --- */

typedef struct {
    double x, z;
    double olcek;
    /* Ölçeklenmeden önceki gövde yüksekliği. */
    double boy;
} Baca;

static const Baca BACALAR[] = {
    {-6.6, -13.0, 1.00, 3.4}, {-5.3, -13.9, 0.80, 2.6},  {-8.3, -14.6, 1.25, 3.8},
    {-4.3, -13.0, 0.50, 2.2}, {5.3, -13.2, 0.75, 2.7},   {7.0, -14.2, 1.20, 3.7},
    {8.5, -13.4, 0.75, 2.9},  {4.3, -14.6, 0.50, 2.4},   {-11.5, -16.0, 1.35, 3.1},
    {11.6, -16.5, 1.40, 3.6}, {0.9, -19.5, 0.80, 2.8},   {-1.1, -21.0, 1.00, 3.3},
    {2.3, -21.0, 0.60, 2.6},  {-15.0, -19.0, 1.50, 3.4},
};

/* Yamaçta duran bacanın dibi aşağı tarafta açıkta kalmasın diye toprağa giren pay. */
static const double GOMULU = 2.2;

static double govde_yaricapi(double y, double boy)
{
    /* Toprağın altında genişlemeye devam etmesin: komşu bacanın dibinden çıkardı. */
    return 0.34 + 0.46 * pow(1.0 - fmax(y, 0.0) / boy, 1.35);
}

/* yaricap ve y bacanın kendi ölçüsünde. Gövde ile şapka aynı pürüzü ve aynı eğikliği
 * paylaşıyor; ayrı olsalardı şapka gövdenin üstünden kayardı. */
static Vec3 baca_yuzeyi(const Baca *baca, double yaricap, double y, double v)
{
    const double aci = tur_acisi(v);
    const double tohum = 7.0 * (double)(baca - BACALAR);
    /* Gürültü açının kendisiyle değil çember üzerindeki noktayla okunuyor: 0 ile 360
     * derece aynı nokta olduğu için dikiş izi kalmıyor. */
    const double puruz = kat_gurultu(3.0 * cos(aci) + 23.0 + tohum,
                                     3.0 * sin(aci) + 23.0 + tohum + 2.6 * y) - 0.5;
    const double r = yaricap * (1.0 + 0.55 * puruz);
    const double egim_x = 0.10 * (gurultu(tohum, 1.0) - 0.5);
    const double egim_z = 0.10 * (gurultu(tohum, 2.0) - 0.5);
    return vec3(baca->x + baca->olcek * (r * cos(aci) + egim_x * y),
                kapadokya_arazi(baca->x, baca->z) + baca->olcek * y,
                baca->z + baca->olcek * (r * sin(aci) + egim_z * y));
}

static Vec3 govde_noktasi(const void *sekil, double u, double v)
{
    const Baca *baca = sekil;
    const double y = -GOMULU + u * (baca->boy + GOMULU);
    return baca_yuzeyi(baca, govde_yaricapi(y, baca->boy), y, v);
}

/* Peri bacasının şapkası: alttaki yumuşak tüfü yağmurdan koruyan sert kaya. */
static Vec3 sapka_noktasi(const void *sekil, double u, double v)
{
    const Baca *baca = sekil;
    /* İlk halka gövdenin içinde başlıyor; aradaki açıklık böylece görünmüyor. */
    if (u <= 0.0) {
        return baca_yuzeyi(baca, 0.20, baca->boy - 0.05, v);
    }
    const double yaricap = u >= 1.0 ? 0.0 : 0.62 * sqrt(1.0 - u * u);
    return baca_yuzeyi(baca, yaricap, baca->boy + 0.62 * u, v);
}

/* --- Balonlar --- */

typedef struct {
    /* Kumaşın alt ağzının yeri. */
    Vec3 yer;
    double olcek;
    Vec3 renk;
} Balon;

static const Balon BALONLAR[KAPADOKYA_BALON] = {
    {{-1.9, 3.3, -10.5}, 0.95, {0.75, 0.05, 0.04}}, {{2.6, 5.2, -14.0}, 1.00, {0.05, 0.20, 0.55}},
    {{5.6, 3.6, -12.0}, 0.75, {0.85, 0.45, 0.03}},  {{-5.6, 6.0, -16.0}, 1.00, {0.03, 0.40, 0.35}},
    {{0.4, 7.6, -22.0}, 1.00, {0.55, 0.05, 0.30}},  {{9.5, 7.4, -22.0}, 1.05, {0.80, 0.20, 0.03}},
    {{-10.5, 8.2, -24.0}, 1.00, {0.10, 0.10, 0.45}},
    {{-2.0, 8.7, -30.0}, 0.90, {0.70, 0.55, 0.05}},
};

/* 16 dilim, bir renkli bir beyaz. */
enum { DILIM = 16, DILIM_KARESI = 8, BALON_KATI = 48 };

static const double AGIZ_YARICAPI = 0.16;

/* u = 0 ağız, u = 1 tepe. */
static Vec3 balon_noktasi(const void *sekil, double u, double v)
{
    const Balon *balon = sekil;
    const double enlem = PI * u;
    double r = sin(enlem);
    if (u < 0.5) {
        /* Alt yarı küreden dar: sıcak hava yukarıda toplanır, kumaş ağza doğru incelir. */
        r = fmax(r * (0.55 + 0.45 * r), AGIZ_YARICAPI);
    }
    /* Dikişler ipe bağlıdır, aradaki kumaş basınçla dışarı şişer. */
    const double dilimde = fmod(v * DILIM, 1.0);
    r *= 1.0 + 0.045 * sin(PI * dilimde) * sin(enlem);
    if (u >= 1.0) {
        r = 0.0;
    }
    const double aci = tur_acisi(v);
    const Vec3 yerel = vec3(r * cos(aci), 1.25 * (1.0 - cos(enlem)), r * sin(aci));
    return vec3_topla(balon->yer, vec3_olcekle(yerel, balon->olcek));
}

static void balon_ekle(Dekor *dekor, int sira)
{
    const Balon *balon = &BALONLAR[sira];
    for (int dilim = 0; dilim < DILIM; ++dilim) {
        const int parca = dilim % 2 == 0 ? KAPADOKYA_KUMAS + sira : KAPADOKYA_BEYAZ;
        yuzey_ekle(&dekor->parcalar[parca], balon_noktasi, balon,
                   (YuzeyBolgesi){.nu = BALON_KATI,
                                  .nv = DILIM * DILIM_KARESI,
                                  .u_son = BALON_KATI,
                                  .v_ilk = dilim * DILIM_KARESI,
                                  .v_son = (dilim + 1) * DILIM_KARESI});
    }

    const double s = balon->olcek;
    const double yari = 0.13 * s;
    const double ust = balon->yer.y - 0.32 * s;
    UcgenDizisi *sepet = &dekor->parcalar[KAPADOKYA_SEPET];
    kutu_ekle(sepet, vec3(balon->yer.x, ust - 0.10 * s, balon->yer.z),
              vec3(yari, 0.10 * s, yari));
    for (int i = 0; i < 4; ++i) {
        const double x = i % 2 == 0 ? -1.0 : 1.0;
        const double z = i / 2 == 0 ? -1.0 : 1.0;
        /* İpler sepetin köşesinden ağzın çemberine çıkıyor. */
        const double agizda = AGIZ_YARICAPI * s * sqrt(0.5);
        cubuk_ekle(sepet, vec3(balon->yer.x + x * yari, ust, balon->yer.z + z * yari),
                   vec3(balon->yer.x + x * agizda, balon->yer.y, balon->yer.z + z * agizda),
                   0.008 * s);
    }
}

/* --- Sahne --- */

static void geometriyi_kur(Dekor *dekor)
{
    enum { ARAZI_DERIN = 380, ARAZI_EN = 760, BACA_CEVRE = 96, GOVDE_KATI = 80, SAPKA_KATI = 16 };
    yuzey_ekle(&dekor->parcalar[KAPADOKYA_ARAZI], arazi_noktasi, NULL,
               (YuzeyBolgesi){.nu = ARAZI_DERIN, .nv = ARAZI_EN, .u_son = ARAZI_DERIN,
                              .v_son = ARAZI_EN});
    for (size_t i = 0; i < sizeof BACALAR / sizeof BACALAR[0]; ++i) {
        yuzey_ekle(&dekor->parcalar[KAPADOKYA_KAYA], govde_noktasi, &BACALAR[i],
                   (YuzeyBolgesi){.nu = GOVDE_KATI, .nv = BACA_CEVRE, .u_son = GOVDE_KATI,
                                  .v_son = BACA_CEVRE});
        yuzey_ekle(&dekor->parcalar[KAPADOKYA_SAPKA], sapka_noktasi, &BACALAR[i],
                   (YuzeyBolgesi){.nu = SAPKA_KATI, .nv = BACA_CEVRE, .u_son = SAPKA_KATI,
                                  .v_son = BACA_CEVRE});
    }
    for (int i = 0; i < KAPADOKYA_BALON; ++i) {
        balon_ekle(dekor, i);
    }
}

static Vec3 parca_rengi(int parca)
{
    switch (parca) {
    case KAPADOKYA_ARAZI:
        return vec3(0.62, 0.42, 0.28);
    case KAPADOKYA_KAYA:
        return vec3(0.70, 0.50, 0.35);
    case KAPADOKYA_SAPKA:
        return vec3(0.30, 0.20, 0.15);
    case KAPADOKYA_SEPET:
        return vec3(0.25, 0.13, 0.06);
    case KAPADOKYA_BEYAZ:
        return vec3(0.85, 0.78, 0.66);
    default:
        return BALONLAR[parca - KAPADOKYA_KUMAS].renk;
    }
}

bool kapadokya_kur(Dekor *dekor)
{
    *dekor = (Dekor){0};
    geometriyi_kur(dekor);
    for (int i = 0; i < KAPADOKYA_PARCA; ++i) {
        dekor->malzemeler[i] = malzeme_mat(parca_rengi(i));
    }
    dekor->parca_sayisi = KAPADOKYA_PARCA;

    const Malzeme su = malzeme_parlak(vec3(0.03, 0.07, 0.09), 0.62);
    dekor->zemin = (SahneDuzlemi){.duzlem = {vec3(0.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0)},
                                  .malzeme_a = su,
                                  .malzeme_b = su,
                                  .kare_boyu = 1.0,
                                  .dalga = 0.028};
    dekor->hava = (Hava){.ufuk = vec3(1.30, 0.74, 0.40),
                         .tepe = vec3(0.10, 0.28, 0.72),
                         .gunes = vec3(1.0, 0.72, 0.45)};
    dekor->gunes_yonu = vec3(-0.75, 0.42, 0.55);
    dekor->gunes_gucu = 1.9;
    dekor->ortam = 0.35;
    dekor->kamera_konumu = KAMERA_KONUMU;
    dekor->kamera_hedefi = vec3(0.0, 1.75, -12.0);
    dekor->kamera_fov = 47.0;
    dekor->poz = -0.55;
    return dekor_tamamla(dekor);
}
`,"kapadokya.h":`#ifndef KAPADOKYA_H
#define KAPADOKYA_H

#include "dekor.h"

#include <stdbool.h>

/* Gün doğumunda Kapadokya. Su y = 0'da, kamera +z tarafında kıyıya bakar. */

enum { KAPADOKYA_BALON = 8 };

/* Parçaların sırası. */
enum {
    KAPADOKYA_ARAZI = 0,
    KAPADOKYA_KAYA,
    KAPADOKYA_SAPKA,
    KAPADOKYA_SEPET,
    KAPADOKYA_BEYAZ,
    KAPADOKYA_KUMAS,
    KAPADOKYA_PARCA = KAPADOKYA_KUMAS + KAPADOKYA_BALON
};

bool kapadokya_kur(Dekor *dekor);

/* Arazinin yüksekliği; eksi değer suyun altı. */
double kapadokya_arazi(double x, double z);

#endif
`,"kure.c":`#include "kure.h"

#include <math.h>

bool kure_kesis(const Kure *kure, Isin isin, double t_min, double t_max, double *t)
{
    /* |kaynak + t*yon - merkez|² = r² denklemi, yon birim olduğu için
     * t² - 2*orta*t + (|m|² - r²) = 0 biçimine iner (m: kaynaktan merkeze vektör).
     * orta, ışının merkeze en çok yaklaştığı yerdeki t'dir. */
    const Vec3 merkeze = vec3_cikar(kure->merkez, isin.kaynak);
    const double orta = vec3_nokta(merkeze, isin.yon);

    /* Diskriminant orta² - |m|² + r². Bu haliyle uzak kürede iki dev sayının farkı
     * r²'yi yutar. Aynı değer r² - (ışının merkeze uzaklığı)² olarak hesaplanınca
     * büyük sayılar vektör çıkarmada, kareleri alınmadan sadeleşir. */
    const Vec3 sapma = vec3_cikar(merkeze, vec3_olcekle(isin.yon, orta));
    const double diskriminant = kure->yaricap * kure->yaricap - vec3_uzunluk_kare(sapma);

    /* Sıfır, teğet demektir ve çarpma sayılır: iki kök çakışır. */
    if (diskriminant < 0.0) {
        return false;
    }
    const double yarim = sqrt(diskriminant);

    /* Yakın kök geçersizse uzak köke bakılır; içeriden çıkan ışın böyle bulunur.
     * Küre tümüyle arkadaysa iki kök de negatiftir ve ikisi de elenir. */
    const double kokler[2] = {orta - yarim, orta + yarim};
    for (int i = 0; i < 2; ++i) {
        if (kokler[i] > t_min && kokler[i] < t_max) {
            *t = kokler[i];
            return true;
        }
    }
    return false;
}

Vec3 kure_normali(const Kure *kure, Vec3 yuzey_noktasi)
{
    /* Merkezden yüzeye giden vektörün uzunluğu zaten yarıçap; karekök gerekmiyor. */
    return vec3_olcekle(vec3_cikar(yuzey_noktasi, kure->merkez), 1.0 / kure->yaricap);
}
`,"kure.h":`#ifndef KURE_H
#define KURE_H

#include "isin.h"
#include "vec3.h"

#include <stdbool.h>

typedef struct {
    Vec3 merkez;
    double yaricap;
} Kure;

/* t_min < t < t_max aralığındaki en yakın kesişimi bulur; yoksa false döner ve
 * *t değişmez. Işın kürenin içinden başlıyorsa bulunan nokta çıkış noktasıdır.
 *
 * Aralık çağırandan gelir: t_max'a o ana kadarki en yakın çarpma verilirse uzak
 * küreler kendiliğinden elenir; t_min ise ışının çıktığı yüzeyi atlamaya yarar.
 * Uçlar dahil değildir. */
bool kure_kesis(const Kure *kure, Isin isin, double t_min, double t_max, double *t);

/* Yüzeydeki noktada dışa bakan birim normal. */
Vec3 kure_normali(const Kure *kure, Vec3 yuzey_noktasi);

#endif
`,"malzeme.h":`#ifndef MALZEME_H
#define MALZEME_H

#include "vec3.h"

/* yansitma 0-1: görünen rengin ne kadarının yansımadan geldiği. Kalanı yüzeyin
 * kendi renginden gelir; ikisi toplandığı için yüzey aldığından çok ışık vermez.
 *
 * kirilma_indisi 0 ise yüzey opaktır. Değilse camdır: renk ve yansitma kullanılmaz,
 * yansıma oranı açıya göre hesaplanır. Dışarısı hep hava (indis 1) sayılır. */
typedef struct {
    Vec3 renk;
    double yansitma;
    double kirilma_indisi;
} Malzeme;

static inline Malzeme malzeme_mat(Vec3 renk)
{
    return (Malzeme){.renk = renk, .yansitma = 0.0};
}

static inline Malzeme malzeme_parlak(Vec3 renk, double yansitma)
{
    return (Malzeme){.renk = renk, .yansitma = yansitma};
}

static inline Malzeme malzeme_cam(double kirilma_indisi)
{
    return (Malzeme){.kirilma_indisi = kirilma_indisi};
}

/* Schlick yaklaşımı: ışığın yansıyan payı. kosinus, iki ortamdan seyrek olanın
 * (indisi küçük olanın) içindeki açıya ait olmalı. Camdan çıkarken cam içindeki açı
 * kullanılırsa yansıma sınır açıda 1'e ulaşmaz ve tam iç yansımanın başladığı yerde
 * görüntüde sıçrama olur. */
static inline double schlick(double kosinus, double kirilma_indisi)
{
    const double kok = (1.0 - kirilma_indisi) / (1.0 + kirilma_indisi);
    const double dik_yansima = kok * kok;
    const double x = 1.0 - kosinus;
    /* pow yerine çarpım: üs küçük bir tamsayı ve bu işlev her cam çarpmasında çalışır. */
    return dik_yansima + (1.0 - dik_yansima) * x * x * x * x * x;
}

#endif
`,"renk.c":`#include "renk.h"

#include <math.h>

double srgb_kodla(double dogrusal)
{
    /* Koşul "dogrusal <= 0" değil "!(dogrusal > 0)": NaN da buraya düşer. NaN'ı
     * tamsayıya çevirmek tanımsız davranıştır. */
    if (!(dogrusal > 0.0)) {
        return 0.0;
    }
    if (dogrusal >= 1.0) {
        return 1.0;
    }
    /* Standardın kendi eğrisi (IEC 61966-2-1). Yaygın 1/2.2 kısayolu orta tonlarda
     * çok yakındır ama sıfırda eğimi sonsuzdur ve koyu tonları bozar; bu yüzden
     * standart, sıfıra yakın kısmı düz bir doğruyla değiştirir. */
    if (dogrusal <= 0.0031308) {
        return 12.92 * dogrusal;
    }
    return 1.055 * pow(dogrusal, 1.0 / 2.4) - 0.055;
}

uint8_t renk_bayta(double dogrusal)
{
    return (uint8_t)(srgb_kodla(dogrusal) * 255.0 + 0.5);
}
`,"renk.h":`#ifndef RENK_H
#define RENK_H

#include <stdint.h>

/* Tüm ışık hesabı doğrusal değerlerle yapılır: iki kat ışık, iki kat sayı. Ekran
 * ise sRGB bekler. Dönüşüm yalnızca burada ve en sonda yapılır; aradaki
 * toplama ve ortalamalar kodlanmış değerlerle yapılsaydı yanlış çıkardı. */

/* Doğrusal ışığı sRGB'ye kodlar; sonuç 0-1 aralığına kırpılır, NaN 0 olur. */
double srgb_kodla(double dogrusal);

/* Aynı dönüşümün 8 bitlik hali. */
uint8_t renk_bayta(double dogrusal);

#endif
`,"rng.h":`#ifndef RNG_H
#define RNG_H

#include <stdint.h>

/* SplitMix64 (Steele, Lea ve Flood, 2014). rand() yerine kendi üretecimiz:
 * rand() gizli bir global durum tutar, dizisi derleyiciden derleyiciye değişir ve
 * birden çok iş parçacığında güvenli değildir. Burada durum çağıranın elinde. */
typedef struct {
    uint64_t durum;
} Rng;

/* Ardışık tohumlar (0, 1, 2...) ilgisiz diziler verir; piksel numarası olduğu gibi
 * tohum olarak kullanılabilir. */
static inline Rng rng_kur(uint64_t tohum)
{
    return (Rng){tohum};
}

static inline uint64_t rng_u64(Rng *rng)
{
    /* İşaretsiz taşma C'de tanımlıdır (mod 2^64) ve algoritma buna dayanır. */
    rng->durum += 0x9E3779B97F4A7C15u;
    uint64_t x = rng->durum;
    x = (x ^ (x >> 30)) * 0xBF58476D1CE4E5B9u;
    x = (x ^ (x >> 27)) * 0x94D049BB133111EBu;
    return x ^ (x >> 31);
}

/* [0, 1): 1 hiç çıkmaz. double 53 bit tuttuğu için üst 53 bit alınıyor; 64 bitin
 * hepsi çevrilseydi en büyük değerler 1'e yuvarlanırdı. */
static inline double rng_birim(Rng *rng)
{
    return (double)(rng_u64(rng) >> 11) * 0x1.0p-53;
}

#endif
`,"sahne.c":`#include "sahne.h"

#include "dalga.h"

#include <math.h>

static Malzeme damali_malzeme(const SahneDuzlemi *zemin, Vec3 nokta)
{
    /* floor yerine (int) kullanılsaydı sıfıra doğru kırpılır, eksenlerin iki
     * yanındaki kareler birleşip çift boy olurdu.
     *
     * y bilerek hesaba katılmıyor: zemin y = -1'deyken bulunan noktalar -1'in kıl
     * payı üstüne ve altına düşer, floor(y) rastgele değişir ve desen benek benek
     * bozulurdu. */
    const double toplam = floor(nokta.x / zemin->kare_boyu) + floor(nokta.z / zemin->kare_boyu);

    /* Düzlem sonsuz olduğu için toplam int'e sığmayabilir; sığmayan double'ı int'e
     * çevirmek tanımsız davranıştır. fmod negatif tekte -1 verir, o yüzden "== 1"
     * değil "!= 0". */
    return fmod(toplam, 2.0) != 0.0 ? zemin->malzeme_b : zemin->malzeme_a;
}

static const Ucgen *model_kesis(const SahneModeli *model, Isin isin, double t_min, double t_max,
                                double *t)
{
    if (model->bvh != NULL) {
        return bvh_kesis(model->bvh, isin, t_min, t_max, t);
    }
    const Ucgen *bulunan = NULL;
    double en_yakin = t_max;
    for (size_t i = 0; i < model->ucgen_sayisi; ++i) {
        if (ucgen_kesis(&model->ucgenler[i], isin, t_min, en_yakin, &en_yakin)) {
            bulunan = &model->ucgenler[i];
            *t = en_yakin;
        }
    }
    return bulunan;
}

static bool model_engel_var(const SahneModeli *model, Isin isin, double t_min, double t_max)
{
    if (model->bvh != NULL) {
        return bvh_engel_var(model->bvh, isin, t_min, t_max);
    }
    double t;
    for (size_t i = 0; i < model->ucgen_sayisi; ++i) {
        if (ucgen_kesis(&model->ucgenler[i], isin, t_min, t_max, &t)) {
            return true;
        }
    }
    return false;
}

bool sahne_kesis(const Sahne *sahne, Isin isin, double t_min, double t_max, Carpma *carpma)
{
    /* Üst sınır her çarpmada daraltılıyor: sonraki nesne ancak daha yakınsa kabul
     * edilir, böylece sonuç nesnelerin sırasına bağlı olmaz. */
    double en_yakin = t_max;
    const SahneKuresi *kure = NULL;
    const SahneDuzlemi *duzlem = NULL;
    const SahneModeli *model = NULL;
    const Ucgen *ucgen = NULL;

    for (size_t i = 0; i < sahne->kure_sayisi; ++i) {
        const SahneKuresi *aday = &sahne->kureler[i];
        if (kure_kesis(&aday->kure, isin, t_min, en_yakin, &en_yakin)) {
            kure = aday;
        }
    }
    for (size_t i = 0; i < sahne->duzlem_sayisi; ++i) {
        const SahneDuzlemi *aday = &sahne->duzlemler[i];
        if (duzlem_kesis(&aday->duzlem, isin, t_min, en_yakin, &en_yakin)) {
            duzlem = aday;
        }
    }
    for (size_t i = 0; i < sahne->model_sayisi; ++i) {
        const SahneModeli *aday = &sahne->modeller[i];
        const Ucgen *bulunan = model_kesis(aday, isin, t_min, en_yakin, &en_yakin);
        if (bulunan != NULL) {
            model = aday;
            ucgen = bulunan;
        }
    }
    if (kure == NULL && duzlem == NULL && model == NULL) {
        return false;
    }

    /* Nokta, normal ve malzeme yalnızca kazanan için hesaplanıyor; her adayda
     * hesaplansa çoğu bir sonraki yakın çarpmada çöpe giderdi. */
    const Vec3 nokta = isin_nokta(isin, en_yakin);
    Vec3 normal;
    Malzeme malzeme;
    /* Sınama sırasının tersi: sonraki türden bir nesne kabul edildiyse öncekilerin
     * hepsinden yakındır. */
    if (model != NULL) {
        normal = ucgen->normal;
        malzeme = model->malzeme;
    } else if (duzlem != NULL) {
        normal = duzlem->duzlem.normal;
        malzeme = damali_malzeme(duzlem, nokta);
    } else {
        normal = kure_normali(&kure->kure, nokta);
        malzeme = kure->malzeme;
    }

    /* Cismin içinden ya da zeminin altından bakılınca normal öbür tarafı gösterir;
     * çevrilmezse görünen yüz arkadaki ışığa göre aydınlanırdı. */
    const bool disaridan = vec3_nokta(normal, isin.yon) <= 0.0;
    if (!disaridan) {
        normal = vec3_olcekle(normal, -1.0);
    }
    Vec3 yansima_normali = normal;
    if (model == NULL && duzlem != NULL && duzlem->dalga > 0.0) {
        yansima_normali = dalga_normali(normal, nokta, isin.yon, duzlem->dalga);
    }
    *carpma = (Carpma){.t = en_yakin,
                       .nokta = nokta,
                       .normal = normal,
                       .yansima_normali = yansima_normali,
                       .disaridan = disaridan,
                       .malzeme = malzeme};
    return true;
}

bool sahne_engel_var(const Sahne *sahne, Isin isin, double t_min, double t_max)
{
    double t;
    for (size_t i = 0; i < sahne->kure_sayisi; ++i) {
        if (kure_kesis(&sahne->kureler[i].kure, isin, t_min, t_max, &t)) {
            return true;
        }
    }
    for (size_t i = 0; i < sahne->duzlem_sayisi; ++i) {
        if (duzlem_kesis(&sahne->duzlemler[i].duzlem, isin, t_min, t_max, &t)) {
            return true;
        }
    }
    for (size_t i = 0; i < sahne->model_sayisi; ++i) {
        if (model_engel_var(&sahne->modeller[i], isin, t_min, t_max)) {
            return true;
        }
    }
    return false;
}

Vec3 gokyuzu_rengi(const Hava *hava, Vec3 birim_yon)
{
    if (hava != NULL) {
        /* Ufka bakınca hava tabakası çok kalındır, biraz yukarıda hızla incelir. Karekök
         * bunu taklit ediyor: renk ufka yakın hızlı, tepeye doğru yavaş değişir. */
        return vec3_karistir(hava->ufuk, hava->tepe, sqrt(fmax(birim_yon.y, 0.0)));
    }
    const Vec3 asagi = vec3(1.0, 1.0, 1.0);
    const Vec3 yukari = vec3(0.5, 0.7, 1.0);

    /* Geçiş piksel satırına değil ışının yönüne bağlı: kamera başını kaldırınca
     * gökyüzü onunla dönmez, yansıyan ışınlar da aynı gökyüzünü görür. */
    const double t = 0.5 * (birim_yon.y + 1.0);
    return vec3_karistir(asagi, yukari, t);
}

Vec3 gunes_isigi(const Sahne *sahne, const Carpma *carpma)
{
    /* Eğik gelen ışık aynı enerjiyi daha geniş alana yayar; birim alana düşen pay
     * açının kosinüsüdür. Güneşe sırtını dönmüş yüzey zaten karanlık olduğu için
     * gölge ışını boşuna atılmaz. */
    const double kosinus = vec3_nokta(carpma->normal, sahne->gunes_yonu);
    if (kosinus <= 0.0) {
        return vec3(0.0, 0.0, 0.0);
    }
    /* Güneş sonsuz uzakta: ışının üst sınırı da sonsuz. */
    const Isin golge_isini = {.kaynak = carpma->nokta, .yon = sahne->gunes_yonu};
    if (sahne_engel_var(sahne, golge_isini, YUZEY_EPSILON, (double)INFINITY)) {
        return vec3(0.0, 0.0, 0.0);
    }
    const Vec3 renk = sahne->hava != NULL ? sahne->hava->gunes : vec3(1.0, 1.0, 1.0);
    return vec3_olcekle(renk, sahne->gunes_gucu * kosinus);
}

double cam_yansimasi(Vec3 gelen, const Carpma *carpma, Vec3 *kirilan)
{
    const double indis = carpma->malzeme.kirilma_indisi;
    const double oran = carpma->disaridan ? 1.0 / indis : indis;
    if (!vec3_kir(gelen, carpma->normal, oran, kirilan)) {
        return 1.0;
    }
    /* oran > 1 ise seyrek ortama geçiliyor; Schlick'in istediği açı o taraftaki. */
    const Vec3 seyrekteki = oran > 1.0 ? *kirilan : gelen;
    return schlick(-vec3_nokta(seyrekteki, carpma->normal), indis);
}

static Vec3 cam_rengi(const Sahne *sahne, Isin isin, const Carpma *carpma, int kalan_sekme)
{
    /* Camın kendi rengi yok; hak bittiyse gösterecek bir şey de yok. */
    if (kalan_sekme <= 0) {
        return vec3(0.0, 0.0, 0.0);
    }

    const Isin yansiyan = {.kaynak = carpma->nokta,
                           .yon = vec3_yansit(isin.yon, carpma->normal)};
    const Vec3 yansiyan_renk = isin_rengi(sahne, yansiyan, kalan_sekme - 1);

    Isin kirilan = {.kaynak = carpma->nokta};
    const double yansiyan_pay = cam_yansimasi(isin.yon, carpma, &kirilan.yon);
    if (yansiyan_pay >= 1.0) {
        return yansiyan_renk;
    }
    const Vec3 kirilan_renk = isin_rengi(sahne, kirilan, kalan_sekme - 1);
    return vec3_karistir(kirilan_renk, yansiyan_renk, yansiyan_pay);
}

Vec3 isin_rengi(const Sahne *sahne, Isin isin, int kalan_sekme)
{
    /* Epsilon yalnızca yansıyan ve kırılan ışına gerekli; kameradan çıkan ışına zararı yok ve
     * ikisini ayırmak fazladan bir parametre isterdi. */
    Carpma carpma;
    if (!sahne_kesis(sahne, isin, YUZEY_EPSILON, (double)INFINITY, &carpma)) {
        return gokyuzu_rengi(sahne->hava, isin.yon);
    }

    if (carpma.malzeme.kirilma_indisi > 0.0) {
        return cam_rengi(sahne, isin, &carpma, kalan_sekme);
    }

    const Vec3 ortam = vec3(sahne->ortam, sahne->ortam, sahne->ortam);
    const Vec3 isik = vec3_topla(ortam, gunes_isigi(sahne, &carpma));
    const Vec3 yerel = vec3_carp(carpma.malzeme.renk, isik);
    const double yansitma = carpma.malzeme.yansitma;
    if (yansitma <= 0.0) {
        return yerel;
    }

    /* Sınıra gelince yansıma siyah sayılıyor: eksik ışık, uydurulmuş ışıktan iyidir.
     * n sekmeden sonra kaybolan pay en çok yansıtma oranlarının çarpımı kadardır. */
    Vec3 yansiyan = vec3(0.0, 0.0, 0.0);
    if (kalan_sekme > 0) {
        const Isin sonraki = {.kaynak = carpma.nokta,
                              .yon = vec3_yansit(isin.yon, carpma.yansima_normali)};
        yansiyan = isin_rengi(sahne, sonraki, kalan_sekme - 1);
    }
    return vec3_karistir(yerel, yansiyan, yansitma);
}
`,"sahne.h":`#ifndef SAHNE_H
#define SAHNE_H

#include "bvh.h"
#include "duzlem.h"
#include "isin.h"
#include "kure.h"
#include "malzeme.h"
#include "ucgen.h"
#include "vec3.h"

#include <stdbool.h>
#include <stddef.h>

/* Hesaplanan çarpma noktası yuvarlama yüzünden yüzeyin kıl payı altına düşebilir;
 * oradan güneşe giden ya da yansıyan ışın önce kendi yüzeyine çarpar ve görüntü benek
 * benek bozulur. Bu kadar yakındaki çarpmalar bu yüzden sayılmaz.
 *
 * Değer iki sınırın arasında: yuvarlama hatasından çok büyük, sahnedeki en küçük
 * aralıktan çok küçük. Fazla büyük olsaydı ışık ince aralıklardan sızardı.
 * Mutlak bir sayı olduğu için birkaç birimlik sahnelere göre seçildi. */
static const double YUZEY_EPSILON = 1e-6;

/* Malzeme Kure'nin içinde değil: kesişim hesabı yalnızca geometriye bağlı kalsın. */
typedef struct {
    Kure kure;
    Malzeme malzeme;
} SahneKuresi;

/* Desen dünya x-z eksenlerine göre döşenir, yani yatay zemin için düşünüldü.
 * Tek renkli düzlem isteniyorsa iki malzeme aynı verilir. kare_boyu > 0 olmalı. */
typedef struct {
    Duzlem duzlem;
    Malzeme malzeme_a;
    Malzeme malzeme_b;
    double kare_boyu;
    /* Su için dalganın en büyük eğimi; 0 ise yüzey durgun. Yalnızca yansımayı kırar ve
     * yatay düzlemde anlamlıdır. */
    double dalga;
} SahneDuzlemi;

/* Üçgenlerden oluşan bir cisim. Malzeme üçgen başına değil cisim başına: binlerce
 * üçgende aynı değerleri tekrar tekrar saklamak yalnızca belleği büyütürdü. */
typedef struct {
    const Ucgen *ucgenler;
    size_t ucgen_sayisi;
    /* Aynı üçgenlerden kurulmuş ağaç. NULL ise üçgenler tek tek denenir: sonuç aynıdır,
     * ağacı doğrulamak ve kazancını ölçmek için duruyor. */
    const Bvh *bvh;
    Malzeme malzeme;
} SahneModeli;

/* Günün saati. Üçü bir arada, çünkü birlikte değişirler: güneş alçaldıkça ışığı havada
 * daha uzun yol alır, mavisi göğe dağılır, güneşin kendisi ve ufuk kızarır. */
typedef struct {
    Vec3 ufuk;
    Vec3 tepe;
    /* Güneş ışığının rengi; gücü Sahne'deki gunes_gucu. */
    Vec3 gunes;
} Hava;

/* Dizilerin sahibi çağırandır; Sahne yalnızca onlara bakar, bellek ayırmaz. */
typedef struct {
    const SahneKuresi *kureler;
    size_t kure_sayisi;
    const SahneDuzlemi *duzlemler;
    size_t duzlem_sayisi;
    const SahneModeli *modeller;
    size_t model_sayisi;
    /* Yüzeyden güneşe doğru, birim uzunlukta. Güneş nokta değil yön: çok uzakta
     * olduğu için her noktaya aynı açıyla ve aynı güçte gelir. */
    Vec3 gunes_yonu;
    /* Güneşe dik duran beyaz yüzeyin güneşten aldığı parlaklık. */
    double gunes_gucu;
    /* NULL ise beyaz güneşli açık bir gündüz. */
    const Hava *hava;
    /* Her yüzeye eklenen sabit ışık: dolaylı ışığı hesaplamayan isin_rengi, gölgeler
     * simsiyah olmasın diye bunu kullanır. yol_rengi kullanmaz. */
    double ortam;
} Sahne;

typedef struct {
    double t;
    Vec3 nokta;
    /* Birim uzunlukta ve her zaman ışının geldiği tarafa bakar. */
    Vec3 normal;
    /* Ayna yansımasında kullanılan normal. Dalgalı su dışında normal ile aynı. Ayrı
     * tutuluyor: mat saçılma da eğik normali kullansaydı bazı ışınlar suyun altına kaçardı. */
    Vec3 yansima_normali;
    /* Işın cismin dışından mı geldi? normal hep ışına çevrildiği için bu bilgi
     * kaybolurdu; camda giriş ile çıkışı ayırmak için gerekli. */
    bool disaridan;
    Malzeme malzeme;
} Carpma;

/* t_min < t < t_max aralığındaki en yakın çarpma; yoksa false döner ve
 * *carpma değişmez. */
bool sahne_kesis(const Sahne *sahne, Isin isin, double t_min, double t_max, Carpma *carpma);

/* Aralıkta herhangi bir nesne var mı? Gölge için hangisinin en yakın olduğu
 * önemsiz: ilk bulunanda durur, nokta ve normal hesaplamaz. */
bool sahne_engel_var(const Sahne *sahne, Isin isin, double t_min, double t_max);

/* Çarpma noktasının güneşten doğrudan aldığı ışık; gölgedeyse ya da yüzey güneşe
 * sırtını dönmüşse 0. */
Vec3 gunes_isigi(const Sahne *sahne, const Carpma *carpma);

/* Cam yüzeyde ışığın yansıyan payı. Kalanı *kirilan yönünde geçer; tam iç yansımada
 * 1 döner ve *kirilan değişmez. */
double cam_yansimasi(Vec3 gelen, const Carpma *carpma, Vec3 *kirilan);

/* Hiçbir nesneye çarpmayan ışının rengi. Konuma değil yalnızca yöne bağlı:
 * gökyüzü sonsuz uzakta sayılır. birim_yon birim uzunlukta olmalı. hava NULL olabilir. */
Vec3 gokyuzu_rengi(const Hava *hava, Vec3 birim_yon);

/* Işının gördüğü renk: en yakın yüzeyin aydınlanmış rengi, varsa yansıması ve
 * kırılması; çarpma yoksa gökyüzü. kalan_sekme, ışının en çok kaç kez daha yansıyıp
 * kırılabileceğidir;
 * karşılıklı iki ayna arasında özyineleme ancak böyle biter. */
Vec3 isin_rengi(const Sahne *sahne, Isin isin, int kalan_sekme);

#endif
`,"sarnic.c":`#include "sarnic.h"

#include <math.h>
#include <stddef.h>

enum { SIRA = 4, DERINLIK = 14 };

/* Sütunların yan yana ve arkaya doğru aralığı. */
static const double YAN_ARA = 3.2;
static const double ARKA_ARA = 3.0;

/* Kemerlerin başladığı yükseklik, başlıkların üstü. */
static const double KEMER_TABANI = 4.2;

static Vec3 sutun_yeri(int i, int j)
{
    return vec3(YAN_ARA * (i - (SIRA - 1) / 2.0), 0.0, -3.0 - ARKA_ARA * j);
}

/* --- Sütun --- */

/* Döndürülerek cisme çevrilen kesitin bir noktası. */
typedef struct {
    double yaricap, y;
} Kesit;

typedef struct {
    Vec3 yer;
    const Kesit *kesit;
    int parca;
    /* 0 ise düz; değilse yivlerin yarıçapa oranla derinliği. */
    double yiv;
} Torna;

/* Sütunun gövdesi ortada hafifçe şişkin (entasis): düz çizilen sütun göze ortası
 * çökükmüş gibi görünür, antik ustalar da böyle düzeltirdi. */
static const Kesit GOVDE[] = {
    {0.300, 0.55}, {0.312, 0.95}, {0.318, 1.45}, {0.316, 1.95},
    {0.308, 2.45}, {0.296, 2.95}, {0.280, 3.45},
};

static const Kesit KAIDE[] = {
    {0.560, -0.60}, {0.560, 0.10}, {0.545, 0.12}, {0.470, 0.12}, {0.500, 0.14}, {0.518, 0.17},
    {0.522, 0.20},  {0.515, 0.23}, {0.495, 0.26}, {0.460, 0.28}, {0.415, 0.30}, {0.395, 0.33},
    {0.395, 0.36},  {0.410, 0.39}, {0.425, 0.41}, {0.428, 0.44}, {0.418, 0.47}, {0.395, 0.49},
    {0.340, 0.50},  {0.330, 0.53}, {0.320, 0.57}, {0.250, 0.57},
};

static const Kesit BASLIK[] = {
    {0.240, 3.43}, {0.300, 3.43}, {0.322, 3.45}, {0.328, 3.48}, {0.322, 3.51}, {0.300, 3.53},
    {0.288, 3.56}, {0.290, 3.62}, {0.305, 3.70}, {0.332, 3.78}, {0.372, 3.86}, {0.425, 3.93},
    {0.480, 3.99}, {0.500, 4.02}, {0.500, 4.05}, {0.530, 4.05}, {0.530, 4.20}, {0.000, 4.20},
};

static Vec3 torna_noktasi(const void *sekil, double u, double v)
{
    enum { YIV_SAYISI = 20 };
    const Torna *t = sekil;
    /* Kesit tam noktalarında okunuyor: kare sayısı parça sayısına eşit veriliyor. */
    const Kesit k = t->kesit[(int)(u * t->parca + 0.5)];
    /* v = 1, v = 0 ile aynı köşe olmalı; sin(2 pi) tam sıfır değil. */
    const double aci = v >= 1.0 ? 0.0 : 2.0 * PI * v;
    double r = k.yaricap;
    if (t->yiv > 0.0) {
        r *= 1.0 - t->yiv * sin(PI * fmod(v * YIV_SAYISI, 1.0));
    }
    return vec3_topla(t->yer, vec3(r * cos(aci), k.y, r * sin(aci)));
}

static void torna_ekle(UcgenDizisi *dizi, Vec3 yer, const Kesit *kesit, size_t nokta, double yiv,
                       int cevre)
{
    const int parca = (int)nokta - 1;
    const Torna torna = {yer, kesit, parca, yiv};
    /* u aşağıdan yukarı, v çevrede arttığı için normaller dışarı bakar. */
    yuzey_ekle(dizi, torna_noktasi, &torna,
               (YuzeyBolgesi){.nu = parca, .nv = cevre, .u_son = parca, .v_son = cevre});
}

/* --- Kemer --- */

enum { KEMER_TASI = 17, TAS_KARESI = 3, KEMER_KARESI = KEMER_TASI * TAS_KARESI };

typedef struct {
    Vec3 bas;
    /* Bir ayaktan ötekine doğru birim yön ve ona dik yatay yön. */
    Vec3 boyuna, enine;
    double aciklik;
    double yaricap;
    /* Taş halkanın dış yarıçapı ya da üstteki duvarın kemer tabanından yüksekliği. */
    double dis;
    double yari_en;
} Kemer;

static Vec3 kemer_yerlestir(const Kemer *k, double boy, double yukari, double en)
{
    return vec3_topla(vec3_topla(k->bas, vec3(0.0, yukari, 0.0)),
                      vec3_topla(vec3_olcekle(k->boyuna, boy), vec3_olcekle(k->enine, en)));
}

/* Kesitin dört köşesi v ile sırayla dolaşılıyor: alt arka, alt ön, üst ön, üst arka. */
static bool kesitte_ustte(double v)
{
    return v > 0.4 && v < 0.9;
}

static double kesit_yani(double v)
{
    return v > 0.1 && v < 0.6 ? 1.0 : -1.0;
}

/* İki renkli taş halka. */
static Vec3 halka_noktasi(const void *sekil, double u, double v)
{
    const Kemer *k = sekil;
    const double aci = PI * u;
    const double r = kesitte_ustte(v) ? k->dis : k->yaricap;
    return kemer_yerlestir(k, k->aciklik / 2.0 - r * cos(aci), r * sin(aci),
                           kesit_yani(v) * k->yari_en);
}

/* Halkanın üstünü düz bir sıraya tamamlayan duvar. İlk ve son kare, kemerin ayağı ile
 * sütunun ekseni arasındaki düz parça; onlar olmasa başlığın üstünde boşluk kalırdı. */
static Vec3 duvar_noktasi(const void *sekil, double u, double v)
{
    const Kemer *k = sekil;
    const int i = (int)(u * (KEMER_KARESI + 2) + 0.5);
    double boy = i == 0 ? 0.0 : k->aciklik;
    double alt = 0.0;
    if (i > 0 && i < KEMER_KARESI + 2) {
        const double aci = PI * (i - 1) / KEMER_KARESI;
        boy = k->aciklik / 2.0 - k->yaricap * cos(aci);
        alt = k->yaricap * sin(aci);
    }
    return kemer_yerlestir(k, boy, kesitte_ustte(v) ? k->dis : alt, kesit_yani(v) * k->yari_en);
}

static void kemer_ekle(Dekor *dekor, Vec3 bas, Vec3 son)
{
    const Vec3 fark = vec3_cikar(son, bas);
    const Vec3 boyuna = vec3_normalize(fark);
    Kemer k = {.bas = vec3_topla(bas, vec3(0.0, KEMER_TABANI, 0.0)),
               .boyuna = boyuna,
               .enine = vec3(-boyuna.z, 0.0, boyuna.x),
               .aciklik = vec3_uzunluk(fark),
               .yari_en = 0.22};
    k.yaricap = k.aciklik / 2.0 - 0.30;
    k.dis = k.yaricap + 0.42;
    yuzey_ekle(&dekor->parcalar[SARNIC_TAS], duvar_noktasi, &k,
               (YuzeyBolgesi){.nu = KEMER_KARESI + 2, .nv = 4, .u_son = KEMER_KARESI + 2,
                              .v_son = 4});

    /* Halka duvardan biraz geniş ve biraz aşağıda: yüzeyleri çakışsaydı ışın hangisine
     * çarpacağını yuvarlama hatasına göre seçer, taşlar benek benek görünürdü. */
    k.yaricap -= 0.02;
    k.dis = k.yaricap + 0.27;
    k.yari_en = 0.255;
    for (int tas = 0; tas < KEMER_TASI; ++tas) {
        yuzey_ekle(&dekor->parcalar[tas % 2 == 0 ? SARNIC_KOYU_KEMER : SARNIC_ACIK_KEMER],
                   halka_noktasi, &k,
                   (YuzeyBolgesi){.nu = KEMER_KARESI,
                                  .nv = 4,
                                  .u_ilk = tas * TAS_KARESI,
                                  .u_son = (tas + 1) * TAS_KARESI,
                                  .v_son = 4});
    }
}

/* --- Sahne --- */

#define ELEMAN(dizi) (sizeof(dizi) / sizeof(dizi)[0])

bool sarnic_kur(Dekor *dekor)
{
    *dekor = (Dekor){0};
    for (int j = 0; j < DERINLIK; ++j) {
        /* Uzaktaki sütun birkaç piksel; öndekinin üçgen sayısı orada boşa giderdi. */
        const int cevre = j < 4 ? 160 : 80;
        for (int i = 0; i < SIRA; ++i) {
            const Vec3 yer = sutun_yeri(i, j);
            torna_ekle(&dekor->parcalar[SARNIC_TAS], yer, GOVDE, ELEMAN(GOVDE), 0.07, cevre);
            torna_ekle(&dekor->parcalar[SARNIC_OYMA], yer, KAIDE, ELEMAN(KAIDE), 0.0, cevre);
            torna_ekle(&dekor->parcalar[SARNIC_OYMA], yer, BASLIK, ELEMAN(BASLIK), 0.0, cevre);
            if (j + 1 < DERINLIK) {
                kemer_ekle(dekor, yer, sutun_yeri(i, j + 1));
            }
            if (i + 1 < SIRA) {
                kemer_ekle(dekor, yer, sutun_yeri(i + 1, j));
            }
        }
    }
    dekor->malzemeler[SARNIC_TAS] = malzeme_mat(vec3(0.66, 0.52, 0.38));
    dekor->malzemeler[SARNIC_OYMA] = malzeme_mat(vec3(0.74, 0.64, 0.50));
    dekor->malzemeler[SARNIC_ACIK_KEMER] = malzeme_mat(vec3(0.78, 0.68, 0.53));
    dekor->malzemeler[SARNIC_KOYU_KEMER] = malzeme_mat(vec3(0.50, 0.17, 0.10));
    dekor->parca_sayisi = SARNIC_PARCA;

    dekor->kure = (SahneKuresi){{vec3(0.0, 1.50, -4.5), 0.95}, malzeme_cam(1.5)};
    dekor->kure_var = true;
    const Malzeme su = malzeme_parlak(vec3(0.02, 0.07, 0.07), 0.60);
    dekor->zemin = (SahneDuzlemi){.duzlem = {vec3(0.0, 0.0, 0.0), vec3(0.0, 1.0, 0.0)},
                                  .malzeme_a = su,
                                  .malzeme_b = su,
                                  .kare_boyu = 1.0,
                                  .dalga = 0.012};
    dekor->hava = (Hava){.ufuk = vec3(1.20, 0.78, 0.48),
                         .tepe = vec3(0.12, 0.30, 0.68),
                         .gunes = vec3(1.0, 0.78, 0.52)};
    dekor->gunes_yonu = vec3(0.80, 0.55, 0.28);
    dekor->gunes_gucu = 2.2;
    dekor->ortam = 0.35;
    dekor->kamera_konumu = vec3(0.0, 1.55, 3.4);
    dekor->kamera_hedefi = vec3(0.0, 2.75, -10.0);
    dekor->kamera_fov = 48.0;
    dekor->poz = -0.75;
    return dekor_tamamla(dekor);
}
`,"sarnic.h":`#ifndef SARNIC_H
#define SARNIC_H

#include "dekor.h"

#include <stdbool.h>

/* Suyun içinde yükselen kemerli sütunlar ve aralarında asılı duran cam küre. Su y = 0'da,
 * kamera orta koridordan -z yönüne bakar. */

enum { SARNIC_TAS = 0, SARNIC_OYMA, SARNIC_ACIK_KEMER, SARNIC_KOYU_KEMER, SARNIC_PARCA };

bool sarnic_kur(Dekor *dekor);

#endif
`,"ucgen.c":`#include "ucgen.h"

#include <float.h>
#include <math.h>

bool ucgen_kur(Ucgen *ucgen, Vec3 a, Vec3 b, Vec3 c)
{
    const Vec3 dik = vec3_capraz(vec3_cikar(b, a), vec3_cikar(c, a));
    const double kare = vec3_uzunluk_kare(dik);
    /* Üst sınır sonsuzu, ikisi birlikte NaN'ı eler. */
    if (!(kare > 0.0 && kare <= DBL_MAX)) {
        return false;
    }
    *ucgen = (Ucgen){a, b, c, vec3_olcekle(dik, 1.0 / sqrt(kare))};
    return true;
}

/* Işın pq kenarının hangi yanından geçiyor? p ve q ışının kaynağına göre; sonucun
 * işareti yanı, büyüklüğü kaynak, p ve q'nun ışına dik izdüşümünün alanını (4 katı) verir.
 *
 * Aynı değer 2 * capraz(q, p) ile de bulunurdu ama o, uzaktaki küçük üçgende iki dev sayının
 * farkıdır: yuvarlama hatası üçgenin kendisinden büyük çıkar ve ışın çok uzağından geçtiği
 * üçgene çarpmış sayılırdı. Kenarın kendisi (p - q) çarpılınca hata kenarla birlikte küçülür. */
static double kenar_yani(Vec3 p, Vec3 q, Vec3 yon)
{
    return vec3_nokta(yon, vec3_capraz(vec3_cikar(p, q), vec3_topla(p, q)));
}

bool ucgen_kesis(const Ucgen *ucgen, Isin isin, double t_min, double t_max, double *t)
{
    const Vec3 a = vec3_cikar(ucgen->a, isin.kaynak);
    const Vec3 b = vec3_cikar(ucgen->b, isin.kaynak);
    const Vec3 c = vec3_cikar(ucgen->c, isin.kaynak);

    /* Her payın işareti, ışının karşı kenarın hangi yanından geçtiğini söyler. Üçü
     * aynı işaretliyse ışın içeriden geçiyor; işaret, hangi yüzden bakıldığıdır.
     *
     * Yaygın olan Möller-Trumbore yerine bu yöntem seçildi: ortak kenarı komşu üçgen
     * ters sırayla dolaşır ve kenar_yani(c, b), yuvarlama dahil tam olarak
     * -kenar_yani(b, c)'dir. İki komşu kenarın yeri konusunda çelişemez, ışın aralarından
     * sızamaz. Güvence kenar içindir; tam köşeye giden ışın çok seyrek de olsa kaçabilir. */
    const double pay_a = kenar_yani(b, c, isin.yon);
    const double pay_b = kenar_yani(c, a, isin.yon);
    const double pay_c = kenar_yani(a, b, isin.yon);
    const bool icinde = (pay_a >= 0.0 && pay_b >= 0.0 && pay_c >= 0.0) ||
                        (pay_a <= 0.0 && pay_b <= 0.0 && pay_c <= 0.0);

    /* Sıfır toplam: ışın üçgenin düzleminde ilerliyor, yandan bakınca kalınlık yok. */
    const double toplam = pay_a + pay_b + pay_c;
    if (!icinde || toplam == 0.0) {
        return false;
    }

    /* Paylar aynı zamanda çarpma noktasının köşelere göre ağırlıkları (barisentrik
     * koordinatlar). Köşelerin ışın boyunca uzaklıkları bunlarla ortalanınca t çıkar. */
    const double aday = (pay_a * vec3_nokta(a, isin.yon) + pay_b * vec3_nokta(b, isin.yon) +
                         pay_c * vec3_nokta(c, isin.yon)) /
                        toplam;
    if (!(aday > t_min && aday < t_max)) {
        return false;
    }
    *t = aday;
    return true;
}
`,"ucgen.h":`#ifndef UCGEN_H
#define UCGEN_H

#include "isin.h"
#include "vec3.h"

#include <stdbool.h>

/* Köşelere dışarıdan bakınca a, b, c saat yönünün tersine sıralanır; normal o tarafa
 * bakar. Doğrudan doldurulmaz, ucgen_kur ile kurulur: böylece elde bir Ucgen varsa
 * normali kesinlikle geçerlidir ve çarpma anında bunu denetlemek gerekmez. */
typedef struct {
    Vec3 a, b, c;
    Vec3 normal;
} Ucgen;

/* Üçgenin alanı yoksa (çakışan ya da aynı doğru üzerindeki köşeler) normali de yoktur:
 * false döner ve *ucgen değişmez. */
bool ucgen_kur(Ucgen *ucgen, Vec3 a, Vec3 b, Vec3 c);

/* Sözleşme kure_kesis ile aynı: uçlar hariç t_min < t < t_max, bulunamazsa false
 * döner ve *t değişmez. İki yüz de görünür, kenarlar üçgene dahildir. */
bool ucgen_kesis(const Ucgen *ucgen, Isin isin, double t_min, double t_max, double *t);

#endif
`,"vec3.h":`#ifndef VEC3_H
#define VEC3_H

#include <assert.h>
#include <math.h>
#include <stdbool.h>

/* M_PI standart C'de yok; -std=c17 ile MinGW başlıkları da onu tanımlamıyor. */
static const double PI = 3.14159265358979323846;

/* Nokta, yön ve renk aynı tipi paylaşıyor: üç ayrı tip daha güvenli olurdu ama
 * C'de işlem aşırı yükleme olmadığı için her işlevi üç kez yazmak gerekirdi.
 *
 * double: gölge ve yansıma ışınlarının kendi çıktığı yüzeye çarpma hatası
 * float'ta belirgin biçimde artar.
 *
 * İşlevler static inline ve başlıkta: ayrı bir vec3.c'de olsalardı derleyici
 * (LTO olmadan) piksel başına çok kez yapılan bu çağrıları satır içine alamazdı. */
typedef struct {
    double x, y, z;
} Vec3;

static inline Vec3 vec3(double x, double y, double z)
{
    return (Vec3){x, y, z};
}

static inline Vec3 vec3_topla(Vec3 a, Vec3 b)
{
    return vec3(a.x + b.x, a.y + b.y, a.z + b.z);
}

static inline Vec3 vec3_cikar(Vec3 a, Vec3 b)
{
    return vec3(a.x - b.x, a.y - b.y, a.z - b.z);
}

/* Türkçede "skaler çarpım" hem sayıyla çarpmayı hem iç çarpımı anlatabiliyor;
 * adlar bu yüzden olcekle (sonuç vektör) ve nokta (sonuç sayı). */
static inline Vec3 vec3_olcekle(Vec3 a, double s)
{
    return vec3(a.x * s, a.y * s, a.z * s);
}

/* Bileşen bileşen çarpım; yalnızca renkler için anlamlı (ışık * yüzeyin rengi). */
static inline Vec3 vec3_carp(Vec3 a, Vec3 b)
{
    return vec3(a.x * b.x, a.y * b.y, a.z * b.z);
}

/* a + (b - a) * t yerine bu biçim: t = 1'de yuvarlama hatası olmadan tam b verir. */
static inline Vec3 vec3_karistir(Vec3 a, Vec3 b, double t)
{
    return vec3_topla(vec3_olcekle(a, 1.0 - t), vec3_olcekle(b, t));
}

static inline double vec3_nokta(Vec3 a, Vec3 b)
{
    return a.x * b.x + a.y * b.y + a.z * b.z;
}

/* Sağ el kuralı: x × y = z. Kameranın ve üçgen normallerinin yönü buna bağlı. */
static inline Vec3 vec3_capraz(Vec3 a, Vec3 b)
{
    return vec3(a.y * b.z - a.z * b.y,
                a.z * b.x - a.x * b.z,
                a.x * b.y - a.y * b.x);
}

/* Yalnızca karşılaştırma gereken yerde karekökten kaçınmak için ayrı. */
static inline double vec3_uzunluk_kare(Vec3 a)
{
    return vec3_nokta(a, a);
}

static inline double vec3_uzunluk(Vec3 a)
{
    return sqrt(vec3_uzunluk_kare(a));
}

/* Sıfır vektörün yönü yoktur. Sessizce sıfır döndürmek hatayı siyah piksele
 * çevirip saklardı; NaN ise tüm görüntüye yayılırdı. Yozlaşmış üçgen gibi dış
 * veriden gelebilecek durumlar, buraya ulaşmadan çağıran tarafından elenmeli. */
static inline Vec3 vec3_normalize(Vec3 a)
{
    const double uzunluk = vec3_uzunluk(a);
    assert(uzunluk > 0.0);
    return vec3_olcekle(a, 1.0 / uzunluk);
}

/* gelen yüzeye doğru, sonuç yüzeyden dışarı bakar; normalin hangi yüze baktığı
 * sonucu değiştirmez. Uzunluk korunduğu için birim yön yeniden normalize edilmez. */
static inline Vec3 vec3_yansit(Vec3 gelen, Vec3 birim_normal)
{
    return vec3_cikar(gelen, vec3_olcekle(birim_normal, 2.0 * vec3_nokta(gelen, birim_normal)));
}

/* Snell yasası. birim_normal ışının geldiği tarafa bakmalı; oran, gelinen ortamın
 * kırılma indisinin gidilen ortamınkine bölümüdür (havadan cama 1/1.5).
 * Tam iç yansımada kırılan ışın yoktur: false döner ve *giden değişmez. */
static inline bool vec3_kir(Vec3 gelen, Vec3 birim_normal, double oran, Vec3 *giden)
{
    const double kosinus = -vec3_nokta(gelen, birim_normal);
    const double sinus_kare = oran * oran * (1.0 - kosinus * kosinus);
    if (sinus_kare > 1.0) {
        return false;
    }
    /* Yüzeye paralel bileşen oran kadar ölçeklenir, dik bileşen uzunluğu 1'e
     * tamamlar. Açıların kendisi hiç gerekmediği için ters trigonometri yok. */
    const double dik = oran * kosinus - sqrt(1.0 - sinus_kare);
    *giden = vec3_topla(vec3_olcekle(gelen, oran), vec3_olcekle(birim_normal, dik));
    return true;
}

#endif
`,"yol.c":`#include "yol.h"

#include <math.h>
#include <stdbool.h>

Vec3 yarikure_yonu(Vec3 birim_normal, Rng *rng)
{
    /* Normalin ucuna oturtulmuş birim kürenin yüzeyinden düzgün seçilen nokta tam
     * olarak kosinüs dağılımı verir. Normale göre eksen takımı kurmak gerekmiyor. */
    const double z = 1.0 - 2.0 * rng_birim(rng);
    const double yaricap = sqrt(1.0 - z * z);
    const double aci = 2.0 * PI * rng_birim(rng);
    const Vec3 kurede = vec3(yaricap * cos(aci), yaricap * sin(aci), z);

    /* Nokta normalin tam tersine düşerse toplam sıfırdır ve yönü yoktur. */
    const Vec3 toplam = vec3_topla(birim_normal, kurede);
    if (vec3_uzunluk_kare(toplam) < 1e-12) {
        return birim_normal;
    }
    return vec3_normalize(toplam);
}

/* Yansıyan ve kırılan ışının ikisini birden izlemek yerine biri, payıyla orantılı
 * olasılıkla seçilir. Ortalama aynı kalır ama yol dallanmaz; yoksa ışın sayısı her
 * cam çarpmasında ikiye katlanırdı. */
static Vec3 cam_yonu(Vec3 gelen, const Carpma *carpma, Rng *rng)
{
    Vec3 kirilan;
    const double yansiyan_pay = cam_yansimasi(gelen, carpma, &kirilan);
    if (rng_birim(rng) < yansiyan_pay) {
        return vec3_yansit(gelen, carpma->normal);
    }
    return kirilan;
}

/* Parlak yüzeyde yol ya yansır ya boyadan saçılır; true, yansıma demek.
 *
 * Yansıma, yansitma olasılığıyla seçilseydi koyu ve az yansıtan bir zeminde yolların
 * çoğu neredeyse siyah boyaya harcanır, arada bir yansıyan parlak yol da görüntüde
 * kum gibi dururdu. Bunun yerine olasılık, iki yolun taşıyabileceği en çok ışıkla
 * orantılı. Seçilen yolun payı olasılığına bölündüğü için ortalama değişmez. */
static bool yansima_secildi(const Malzeme *malzeme, Vec3 *tasinan, Rng *rng)
{
    if (malzeme->yansitma <= 0.0) {
        return false;
    }
    const Vec3 renk = malzeme->renk;
    const double kalan = 1.0 - malzeme->yansitma;
    const double boya = kalan * fmax(renk.x, fmax(renk.y, renk.z));
    const double toplam = malzeme->yansitma + boya;
    if (rng_birim(rng) * toplam < malzeme->yansitma) {
        *tasinan = vec3_olcekle(*tasinan, toplam);
        return true;
    }
    /* rng_birim 1'den küçük: boya 0 ise hep yansıma seçilir ve buraya gelinmez. */
    *tasinan = vec3_olcekle(*tasinan, kalan * toplam / boya);
    return false;
}

Vec3 yol_rengi(const Sahne *sahne, Isin isin, int sekme, Rng *rng)
{
    Vec3 toplam = vec3(0.0, 0.0, 0.0);
    /* Bu noktada bulunacak ışığın ne kadarının kameraya ulaşacağı. */
    Vec3 tasinan = vec3(1.0, 1.0, 1.0);

    /* Yol dallanmadığı için özyineleme yerine döngü yetiyor. */
    for (int kalan = sekme;; --kalan) {
        Carpma carpma;
        if (!sahne_kesis(sahne, isin, YUZEY_EPSILON, (double)INFINITY, &carpma)) {
            return vec3_topla(toplam, vec3_carp(tasinan, gokyuzu_rengi(sahne->hava, isin.yon)));
        }

        const Malzeme malzeme = carpma.malzeme;
        Vec3 yon;
        if (malzeme.kirilma_indisi > 0.0) {
            yon = cam_yonu(isin.yon, &carpma, rng);
        } else if (yansima_secildi(&malzeme, &tasinan, rng)) {
            yon = vec3_yansit(isin.yon, carpma.yansima_normali);
        } else {
            /* Mat yüzey ışığı kosinüsle orantılı saçar. Yön de aynı dağılımla
             * seçildiği için kosinüs ve pi sadeleşir, geriye yalnızca renk kalır. */
            tasinan = vec3_carp(tasinan, malzeme.renk);

            /* Güneş tek bir yön olduğundan rastgele seçilen yön ona hiç denk gelmez;
             * payı her mat yüzeyde ayrıca, gölge ışınıyla eklenir. Gökyüzü ise
             * yalnızca kaçan ışınlarla geldiği için iki kez sayılmaz. */
            const Vec3 gunes = gunes_isigi(sahne, &carpma);
            toplam = vec3_topla(toplam, vec3_carp(tasinan, gunes));
            yon = yarikure_yonu(carpma.normal, rng);
        }

        if (kalan <= 0) {
            return toplam;
        }
        isin = (Isin){.kaynak = carpma.nokta, .yon = yon};
    }
}
`,"yol.h":`#ifndef YOL_H
#define YOL_H

#include "isin.h"
#include "rng.h"
#include "sahne.h"
#include "vec3.h"

/* Işının gördüğü rengin tek örneklik tahmini (path tracing). Tek çağrının sonucu
 * gürültülüdür; doğru değer çok sayıda çağrının ortalamasıdır. sekme, yolun en çok
 * kaç kez yön değiştireceğidir. Sahnenin ortam değeri kullanılmaz: dolaylı ışık
 * sabit bir sayı değil, gerçekten seken ışınlardır. */
Vec3 yol_rengi(const Sahne *sahne, Isin isin, int sekme, Rng *rng);

/* Normalin baktığı yarıkürede, olasılığı normalle yapılan açının kosinüsüyle orantılı
 * rastgele birim yön. */
Vec3 yarikure_yonu(Vec3 birim_normal, Rng *rng);

#endif
`,"yuzey.c":`#include "yuzey.h"

#include "dizi.h"

#include <math.h>

void ucgen_dizisi_birak(UcgenDizisi *dizi)
{
    free(dizi->ucgenler);
    *dizi = (UcgenDizisi){0};
}

static void ucgen_ekle(UcgenDizisi *dizi, Vec3 a, Vec3 b, Vec3 c)
{
    Ucgen ucgen;
    if (dizi->bellek_yok || !ucgen_kur(&ucgen, a, b, c)) {
        return;
    }
    if (dizi->sayi == dizi->kapasite) {
        Ucgen *yeni = dizi_buyut(dizi->ucgenler, &dizi->kapasite, sizeof *yeni);
        if (yeni == NULL) {
            dizi->bellek_yok = true;
            return;
        }
        dizi->ucgenler = yeni;
    }
    dizi->ucgenler[dizi->sayi++] = ucgen;
}

static void dortgen_ekle(UcgenDizisi *dizi, Vec3 a, Vec3 b, Vec3 c, Vec3 d)
{
    ucgen_ekle(dizi, a, b, c);
    ucgen_ekle(dizi, a, c, d);
}

void yuzey_ekle(UcgenDizisi *dizi, YuzeyIslevi nokta, const void *sekil, YuzeyBolgesi bolge)
{
    for (int i = bolge.u_ilk; i < bolge.u_son; ++i) {
        const double u0 = (double)i / bolge.nu;
        const double u1 = (double)(i + 1) / bolge.nu;
        for (int j = bolge.v_ilk; j < bolge.v_son; ++j) {
            const double v0 = (double)j / bolge.nv;
            const double v1 = (double)(j + 1) / bolge.nv;
            dortgen_ekle(dizi, nokta(sekil, u0, v0), nokta(sekil, u1, v0), nokta(sekil, u1, v1),
                         nokta(sekil, u0, v1));
        }
    }
}

/* x, y, z sağ el sırasında verilirse normaller dışarı bakar. */
static void yan_yuzler_ekle(UcgenDizisi *dizi, Vec3 merkez, Vec3 x, Vec3 y, Vec3 z)
{
    const Vec3 koseler[] = {
        vec3_cikar(vec3_cikar(merkez, x), y),
        vec3_cikar(vec3_topla(merkez, x), y),
        vec3_topla(vec3_topla(merkez, x), y),
        vec3_topla(vec3_cikar(merkez, x), y),
    };
    for (int i = 0; i < 4; ++i) {
        const Vec3 a = koseler[i];
        const Vec3 b = koseler[(i + 1) % 4];
        dortgen_ekle(dizi, vec3_cikar(a, z), vec3_cikar(b, z), vec3_topla(b, z),
                     vec3_topla(a, z));
    }
}

void egik_kutu_ekle(UcgenDizisi *dizi, Vec3 merkez, Vec3 x, Vec3 y, Vec3 z)
{
    yan_yuzler_ekle(dizi, merkez, x, y, z);

    const Vec3 on = vec3_topla(merkez, z);
    const Vec3 arka = vec3_cikar(merkez, z);
    dortgen_ekle(dizi, vec3_cikar(vec3_cikar(on, x), y), vec3_cikar(vec3_topla(on, x), y),
                 vec3_topla(vec3_topla(on, x), y), vec3_topla(vec3_cikar(on, x), y));
    dortgen_ekle(dizi, vec3_cikar(vec3_cikar(arka, x), y), vec3_topla(vec3_cikar(arka, x), y),
                 vec3_topla(vec3_topla(arka, x), y), vec3_cikar(vec3_topla(arka, x), y));
}

void kutu_ekle(UcgenDizisi *dizi, Vec3 merkez, Vec3 yari_boy)
{
    egik_kutu_ekle(dizi, merkez, vec3(yari_boy.x, 0.0, 0.0), vec3(0.0, yari_boy.y, 0.0),
                   vec3(0.0, 0.0, yari_boy.z));
}

void cubuk_ekle(UcgenDizisi *dizi, Vec3 a, Vec3 b, double yari_kalinlik)
{
    const Vec3 yari = vec3_olcekle(vec3_cikar(b, a), 0.5);
    const Vec3 yon = vec3_normalize(yari);
    /* Yardımcı eksen çubuğa paralel olursa çarpım sıfır olur; bu yüzden çubuğun en az
     * uzandığı iki eksenden biri seçiliyor. */
    const Vec3 yardimci = fabs(yon.x) < 0.6 ? vec3(1.0, 0.0, 0.0) : vec3(0.0, 1.0, 0.0);
    const Vec3 x = vec3_normalize(vec3_capraz(yardimci, yon));
    const Vec3 y = vec3_capraz(yon, x);
    yan_yuzler_ekle(dizi, vec3_topla(a, yari), vec3_olcekle(x, yari_kalinlik),
                    vec3_olcekle(y, yari_kalinlik), yari);
}
`,"yuzey.h":`#ifndef YUZEY_H
#define YUZEY_H

#include "ucgen.h"
#include "vec3.h"

#include <stdbool.h>
#include <stddef.h>

/* Formülle tanımlanan yüzeyleri üçgenlere böler. */

/* {0} ile başlatılır, ucgen_dizisi_birak ile bırakılır. Bellek yetmezse bellek_yok true
 * olur ve sonraki eklemeler bir şey yapmaz: binlerce eklemenin her birini değil, işin
 * sonunda bir kez denetlemek yeter. */
typedef struct {
    Ucgen *ucgenler;
    size_t sayi;
    size_t kapasite;
    bool bellek_yok;
} UcgenDizisi;

void ucgen_dizisi_birak(UcgenDizisi *dizi);

/* u ve v 0-1 aralığında. Aynı u, v hep aynı noktayı vermeli. */
typedef Vec3 (*YuzeyIslevi)(const void *sekil, double u, double v);

/* Yüzey nu x nv kareye bölünür ve u yönünde [u_ilk, u_son), v yönünde [v_ilk, v_son)
 * arasındaki kareler eklenir. Sınırlar kesir değil tamsayı: komşu iki parça ortak kenarı
 * bit bit aynı köşelerle kurar, arada ışık sızacak aralık kalmaz. */
typedef struct {
    int nu, nv;
    int u_ilk, u_son;
    int v_ilk, v_son;
} YuzeyBolgesi;

/* Normaller, u'nun arttığı yönle v'nin arttığı yönün vektörel çarpımına bakar. Yüzeyin
 * bir noktada toplandığı yerde alansız kalan üçgenler atılır. */
void yuzey_ekle(UcgenDizisi *dizi, YuzeyIslevi nokta, const void *sekil, YuzeyBolgesi bolge);

/* x, y, z kutunun merkezinden yüzlerine giden, birbirine dik üç vektör; sağ el sırasında
 * verilirse normaller dışarı bakar. */
void egik_kutu_ekle(UcgenDizisi *dizi, Vec3 merkez, Vec3 x, Vec3 y, Vec3 z);

/* Kenarları eksenlere paralel kutu. */
void kutu_ekle(UcgenDizisi *dizi, Vec3 merkez, Vec3 yari_boy);

/* a'dan b'ye kare kesitli ince çubuk; uçları açık. a ile b farklı olmalı. */
void cubuk_ekle(UcgenDizisi *dizi, Vec3 a, Vec3 b, double yari_kalinlik);

#endif
`},o={sarnic:[`sarnic.c`],domino:[`domino.c`],kapadokya:[`kapadokya.c`,`gurultu.c`]},s=e=>[`yol.c`,...o[e],`sahne.c`,`kure.c`,`ucgen.c`,`cizim.c`,`renk.c`,`dekor.c`,`yuzey.c`,`bvh.c`,`dalga.c`,`kamera.c`,`duzlem.c`,`vec3.h`,`malzeme.h`,`rng.h`],e=e=>e.trim().split(`
`).map(e=>e.split(` | `).map(e=>e.trim())),i={};e(`
yol.c:45 | Yalnızca kum değişti. | Bu satır, hiç yansıtmayan yüzeyler için bir kestirmeydi. Onsuz da aynı sonuca varılıyor, yalnızca rastgele sayıların sırası kayıyor.
yol.c:53 | Su boyaya döndü. | Yansıma seçilse bile işlev “hayır” diyor. Işık sudan sekmek yerine hep altındaki boyanın rengini alıyor.
yol.c:77 | Su yansıtmıyor, cam ayna oldu. | Silinen satır bir dalın başıydı. Yansıtma komutu camın dalında kaldı, suya yalnızca koyu boyası düştü.
yol.c:82 | Renkler gitti. | Işık, çarptığı yüzeyin rengini artık almıyor. Her yer beyaz sıva gibi. | *
yol.c:88 | Güneş söndü. | Güneşin payı hesaplanıyor ama toplama eklenmiyor. Geriye yalnızca gökyüzünün ışığı kaldı. | *
yol.c:93 | Program bitmiyor. | Işığın yolunu sekiz sekmeden sonra kesen satır buydu. Şimdi her ışın gökyüzüne kaçana kadar sekiyor, kimi cam kürenin içinde sıkışıp hiç çıkamıyor.
yol.c:95 | Işık yerinde sayıyor. | Yolun yeni başlangıcını yazan satır gitti, her ışın aynı noktaya sekiz kez çarpıyor. Yansıma ve cam karardı, güneş alan yerler yandı. | *
sahne.c:67 | Küre bir delik oldu. | Işının küreye uzaklığı bulunuyor ama çarptığı şeyin küre olduğu not edilmiyor. Program orayı boşluk sanıp gökyüzü çiziyor.
sahne.c:73 | Su gökyüzüne karıştı. | Suya çarpan ışınlar boşluğa gitmiş sayılıyor. Ufkun altına da gökyüzünün en alttaki rengi düşüyor.
sahne.c:80 | Sütunlar yok. | Işın taşa çarpıyor, ama hangi modele çarptığı saklanmıyor. Geriye suyun üstünde tek başına bir küre kaldı.
sahne.c:110 | Cam karardı. | Işın camın içinden çıkarken yüzeyin yönü ters çevrilmiyor. Kırılma yanlış tarafa hesaplanıyor ve ışık içeride kalıyor.
sahne.c:114 | Su duruldu. | Suyun yüzeyi zaten dümdüzdü; dalga yalnızca yansıyan ışının yönündeydi. Şimdi kusursuz bir ayna.
sahne.c:117 | Işık yanlış yerden sekiyor. | C, yazılmayan alanı sıfır yapar. Bütün sekmeler sahnenin sıfır noktasından başlıyor; gölgeler kayboldu, sudaki yansıma başka bir yere ait. | *
sahne.c:118 | Yüzeylerin yönü yok. | Yön sıfır kalınca güneşin hangi açıyla geldiği hesaplanamıyor. Taşlar karanlıkta, küre de arkasını dümdüz gösteriyor.
sahne.c:119 | Su saydamlaştı. | Yansıma yönü sıfır kalınca ışın sekmiyor, dümdüz suyun altına iniyor. Orada hiçbir şey olmadığı için ufkun rengi görünüyor.
sahne.c:120 | Kürenin içi dışına döndü. | Program, ışının camın hep içinden geldiğini sanıyor. Kenara yakın ışınlar dışarı çıkamayıp siyah bir halka bırakıyor.
sahne.c:140 | Gölgeler kalktı. | Güneşin önüne bir taş girdiğinde program bunu artık söylemiyor. Yalnızca cam kürenin gölgesi kaldı.
sahne.c:151 | Gün ağardı. | Sahnenin kendi akşam göğü atlanıyor ve program yedekteki mavi göğe düşüyor. Taşların gölgede kalan yanı da maviye döndü.
sahne.c:174 | Hiç gölge yok. | Güneşin önü kapalı mı diye bakılıyor ama sonucu kullanan satır yok. | *
kure.c:31 | Küre bir delik oldu. | Çarpma hesabı doğru bitiyor, işlev sonunda yine de “çarpmadı” diyor. Program orayı boşluk sanıyor.
ucgen.c:51 | Üçgenlerin kenarları taşıyor. | Işının üçgenin içinden geçip geçmediğine bakılmıyor. Her üçgen kendi düzlemi boyunca kutusunun izin verdiği yere kadar uzuyor. | *
ucgen.c:60 | Taşlar kendi üstüne gölge düşürüyor. | Uzaklık sınırı kalkınca arkada kalan üçgenler de sayılıyor. Gölge ışını, çıktığı yüzeye yeniden çarpıyor. | *
ucgen.c:62 | Derinlik kayboldu. | Üçgenin uzaklığı geri yazılmıyor. Program hangisinin önde olduğunu bilemiyor ve en son denediğini çiziyor. | *
cizim.c:29 | Kapkara. | Her ışının rengi hesaplanıyor ama toplanmıyor. Program aynı süre çalışıp sıfırların ortalamasını yazıyor. | *
cizim.c:60 | Resim üçte bir daraldı. | Piksel başına üç bayt yerine iki bayt yazılıyor. Kırmızı eksik, sıradaki pikselin baytı onun yerine kayıyor. | *
cizim.c:61 | Resim üçte bir daraldı. | Piksel başına üç bayt yerine iki bayt yazılıyor. Yeşil eksik, sıradaki pikselin baytı onun yerine kayıyor. | *
cizim.c:62 | Resim üçte bir daraldı. | Piksel başına üç bayt yerine iki bayt yazılıyor. Mavi eksik, sıradaki pikselin baytı onun yerine kayıyor. | *
renk.c:13 | Parlak yerler turkuaza döndü. | 255’i aşan değer bir bayta sığmıyor ve sıfırdan yeniden başlıyor. En parlak taşlarda kırmızı böyle taştı. | *
renk.c:19 | Yalnızca en koyu tonlar. | Renk eğrisinin sıfıra yakın kısmı düz bir doğruydu. Onsuz çok koyu pikseller birkaç ton oynuyor, gözle seçmek zor. | *
rng.h:23 | Rastgelelik bitti. | Üretecin durumu ilerlemiyor, her piksel hep aynı sayıyı çekiyor. Işınlar da hep aynı yöne sekiyor. | *
rng.h:25 | Yalnızca kum değişti. | Karıştırma adımlarından biri eksik, sayılar başka ama yine rastgele görünüyor. Resim aynı, kumlanması farklı. | *
sarnic.c:38 | Sütunların altı boşaldı. | Gövdenin yandan görünüşü yedi noktayla tarif ediliyor. İlk dördü bu satırdaydı.
sarnic.c:39 | Sütunların üstü boşaldı. | Gövdenin yandan görünüşü yedi noktayla tarif ediliyor. Son üçü bu satırdaydı.
sarnic.c:65 | Yivler silindi. | Sütunun yarıçapı çevre boyunca yirmi kez içeri giriyordu. Şimdi düz bir silindir.
sarnic.c:132 | Kemerlerin içi duvar oldu. | Duvarın alt kenarı kemerin eğrisini izliyordu. Yatay konum hesaplanmayınca duvar açıklığın üstünü düz örtüyor.
sarnic.c:143 | Kemerler çöktü. | Kemerin uzandığı yön sıfır. Bütün noktaları sütunun tepesinde üst üste bindi.
sarnic.c:145 | Kemerler yok. | Açıklık sıfır olunca yarıçap eksiye düşüyor. Kemerler suyun altında bir yerde, ters duruyor.
sarnic.c:181 | Sütunların gövdesi yok. | Bu satır her sütuna gövdesini ekliyordu. Kemerler havada, kaideler suyun üstünde.
sarnic.c:182 | Kaideler yok. | Bu satır 56 sütunun ayağını ekliyordu. Gövdeler suya değmeden bitiyor.
sarnic.c:183 | Başlıklar yok. | Kemerle gövde arasındaki taş eklenmiyor, kemerler boşlukta duruyor.
sarnic.c:188 | Yan yana kemerler yok. | Yalnızca derinliğe giden kemerler kaldı.
sarnic.c:192 | Taşın rengi siyah. | Yazılmayan renk sıfırdır, sıfır da siyah. Işık bu taşlardan geri dönmüyor.
sarnic.c:194 | Açık taşlar siyah oldu. | Kemerlerin iki renginden açık olanı yazılmadı. Yazılmayan renk sıfırdır, sıfır da siyah.
sarnic.c:196 | Bütün bina gitti. | Üçgenlerin hepsi üretildi, ama program kaç parça olduğunu sıfır biliyor ve hiçbirine bakmıyor.
sarnic.c:202 | Su satranç tahtası oldu. | Zemin aslında iki malzemeli bir damaydı, ikisine de su verilmişti. Biri silinince kareler ortaya çıktı.
sarnic.c:207 | Gökyüzünün mavisi gitti. | Tepedeki renk sıfır kaldı. Gök ufuktan yukarı doğru kararıyor.
sarnic.c:210 | Güneş söndü. | Güneşin gücü sıfır. Geriye yalnızca gökyüzünün ışığı kaldı.
sarnic.c:212 | Kamera suya indi. | Konum yazılmayınca kamera sıfır noktasında, tam su yüzeyinde duruyor.
sarnic.c:213 | Kamera öne eğildi. | Bakılacak nokta yazılmayınca kamera sıfır noktasına, hemen önündeki suya bakıyor.
sarnic.c:215 | Fazla ışık. | Pozlama ayarı sıfır kaldı, resim dörtte üç durak daha aydınlık.
domino.c:77 | Taşlar tek sıra dizildi. | Sarmalın açısı ilerlemiyor, yalnızca yarıçapı küçülüyor. Taşlar merkeze doğru düz bir çizgide, birbirine yapışık.
domino.c:78 | Sarmal bir çembere döndü. | Yarıçap küçülmeyince taşlar aynı çemberde dönüp duruyor ve ikinci turda birincilerin üstüne biniyor.
domino.c:84 | Hiçbir taş devrilmedi. | Her taşın eğimi, sonrakine değdiği açıdan hesaplanıyordu. Hesap silinince hepsi ayakta.
domino.c:120 | Taşların boyası yok. | Yazılmayan renk sıfırdır, sıfır da siyah. Işık taşlardan geri dönmüyor.
domino.c:126 | Küre yok. | Küre ortada duruyor ama var olduğu işaretlenmediği için sahneye katılmıyor.
domino.c:138 | Kamera taşların arasında. | Konum yazılmayınca kamera sıfır noktasında, masanın tam yüzeyinde duruyor.
domino.c:139 | Kamera yanlış yere bakıyor. | Bakılacak nokta yazılmayınca kamera sıfır noktasına, dizinin önündeki boş masaya bakıyor.
kapadokya.c:208 | Program kendini durdurdu. | Balonlar eklenmeyince onlara ayrılan parçalar boş kaldı. Üçgen ağacını kuran kod boş parça kabul etmiyor.
kapadokya.c:218 | Kayalar şapkasının rengini aldı. | C’de bir durum return ile bitmezse sıradakine düşer. Sıradaki, koyu renkli şapkaların rengiydi.
kapadokya.c:246 | Gökyüzünün mavisi gitti. | Tepedeki renk sıfır kaldı. Gök ufuktan yukarı doğru kararıyor.
kapadokya.c:252 | Kamera göle eğildi. | Bakılacak nokta yazılmayınca kamera sıfır noktasına, suya bakıyor. Görünen balonlar yansıma.
kapadokya.c:253 | Kamera açılmadı. | Görüş açısı sıfır kaldı. Program bunu geçersiz sayıyor ve hiç çizmiyor.
gurultu.c:43 | Kapadokya düzleşti. | Tepeleri, yarıkları ve kayaların pürüzünü bu toplam veriyordu. Toplam sıfır kalınca geriye düz kum ve torna işi gibi bacalar kaldı.
gurultu.c:48 | Arazi dikenleşti. | Gürültünün her katı bir öncekinin yarısı kadar etkiliydi. Şimdi en ince kat da en kalını kadar güçlü.
dekor.c:20 | Küre yok. | Küre sahnede duruyor, ama programa kaç küre olduğu söylenmiyor.
dekor.c:22 | Su yok. | Düzlem sayısı sıfır kaldı. Sütunların su altında kalan kısmı ortaya çıktı.
dekor.c:24 | Bütün bina gitti. | Üçgenler üretildi ve ağaçları kuruldu, ama program kaç model olduğunu sıfır biliyor.
dekor.c:26 | Güneş söndü. | Güneşin gücü sahneye aktarılmıyor. Geriye yalnızca gökyüzünün ışığı kaldı. | *
dekor.c:27 | Gün ağardı. | Sahnenin kendi göğü bağlanmıyor. Program yedekteki mavi göğe ve beyaz güneşe düşüyor.
yuzey.c:32 | Üçgenlerin yarısı yok. | Her dörtgen iki üçgenden yapılıyordu. Kalan yarısının arasından arkası görünüyor. | *
yuzey.c:33 | Üçgenlerin yarısı yok. | Her dörtgen iki üçgenden yapılıyordu. Kalan yarısının arasından arkası görünüyor. | *
bvh.c:165 | Bina kırpıntıya döndü. | Üçgenler kutulara dağıtılırken yer değiştiriyor. Takasın ikinci yarısı silinince bir üçgen ötekinin üstüne yazılıyor ve kayboluyor. | *
bvh.c:216 | Sahnenin çoğu kayıp. | Kök düğüm sayılmayınca ilk çocuklar onun üstüne yazılıyor. Ağacın yalnızca bir köşesine ulaşılabiliyor. | *
bvh.c:292 | Yakındaki kutular atlanıyor. | İki kutu yer değiştirirken biri kayboluyor. Işın uzaktakine bakıyor, öndekini hiç görmüyor. | *
bvh.c:298 | Kutuların yarısına bakılmıyor. | Sonraya bırakılan kutu sayılmadığı için ona bir daha dönülmüyor. | *
bvh.c:310 | Bütün bina gitti. | Işın üçgene çarpıyor, ama hangisi olduğu saklanmıyor. Sonuçta hiçbir şey bulunmamış sayılıyor.
bvh.c:323 | Derinlik kayboldu. | Bulunan üçgenin uzaklığı geri yazılmıyor. Program parçalardan hangisinin önde olduğunu bilemiyor. | *
`).forEach(([e,t,n,r])=>{i[e]={tr:[t,n],sahne:r===`*`?null:Object.keys(o).find(t=>o[t].includes(e.split(`:`)[0]))??`sarnic`}}),e(`
yol.c:45 | Only the grain changed. | This line was a shortcut for surfaces that do not reflect. The result is the same without it; only the order of the random numbers shifts.
yol.c:53 | The water turned to paint. | Even when a reflection is chosen, the function says no. Light always takes the colour of the paint underneath instead of bouncing off.
yol.c:77 | Matte water, mirror glass. | The deleted line opened a branch. The reflection step now sits in the branch for glass, and the water is left with its dark paint.
yol.c:82 | The colours are gone. | Light no longer picks up the colour of what it hits. Everything looks like white plaster. | *
yol.c:88 | The sun went out. | The sun’s share is still computed but never added. Only the light of the sky is left. | *
yol.c:93 | It never ends. | This line cut a light path after eight bounces. Now every ray keeps going until it escapes to the sky, and some are trapped inside the glass sphere for good.
yol.c:95 | Light is stuck. | The line that moves the path forward is gone, so every ray hits the same point eight times. Reflections and glass are black, sunlit parts are burnt out. | *
sahne.c:67 | The sphere is a hole. | The distance to the sphere is found, but nobody notes that it was the sphere. The program takes it for empty space and paints sky.
sahne.c:73 | The water joined the sky. | Rays that hit the water count as having missed everything. Below the horizon you get the lowest colour of the sky.
sahne.c:80 | No columns. | The ray does hit the stone, but which model it hit is not kept. What remains is a sphere alone above the water.
sahne.c:110 | The glass went dark. | When a ray leaves the glass, the direction of the surface is not flipped. The refraction points the wrong way and the light stays inside.
sahne.c:114 | The water is still. | The surface was flat all along; the waves were only in the direction of the reflected ray. Now it is a perfect mirror.
sahne.c:117 | Light bounces from the wrong place. | C sets a field you did not write to zero. Every bounce starts from the scene’s origin: the shadows are gone and the reflection belongs somewhere else. | *
sahne.c:118 | Surfaces have no direction. | With a zero direction, the angle of the sun cannot be computed. The stone is in the dark and the sphere shows what is straight behind it.
sahne.c:119 | The water is see-through. | With no direction to reflect to, the ray goes straight on, under the water. There is nothing there, so you see the colour of the horizon.
sahne.c:120 | The sphere is inside out. | The program thinks every ray comes from inside the glass. Rays near the edge cannot get out and leave a black ring.
sahne.c:140 | The shadows lifted. | When a stone stands in front of the sun, the program no longer says so. Only the shadow of the sphere is left.
sahne.c:151 | It is daytime. | The scene’s own evening sky is skipped and the program falls back to its spare blue one. The shaded side of the stone turned blue too.
sahne.c:174 | No shadows at all. | The program still checks whether the sun is blocked, but nothing uses the answer. | *
kure.c:31 | The sphere is a hole. | The hit is computed correctly, and then the function says it missed anyway. The program takes it for empty space.
ucgen.c:51 | Triangles spill over. | Nobody checks whether the ray passes inside the triangle. Each one stretches along its own plane as far as its box allows. | *
ucgen.c:60 | Stones shade themselves. | Without the distance limit, triangles behind the ray count too. A shadow ray hits the very surface it started from. | *
ucgen.c:62 | Depth is gone. | The distance of the triangle is not written back. The program cannot tell which one is in front and draws the last one it tried. | *
cizim.c:29 | Pitch black. | The colour of every ray is computed but never summed. The program works just as long and writes the average of nothing. | *
cizim.c:60 | A third of the width is gone. | Two bytes are written per pixel instead of three. Red is missing, and the next pixel’s byte slides into its place. | *
cizim.c:61 | A third of the width is gone. | Two bytes are written per pixel instead of three. Green is missing, and the next pixel’s byte slides into its place. | *
cizim.c:62 | A third of the width is gone. | Two bytes are written per pixel instead of three. Blue is missing, and the next pixel’s byte slides into its place. | *
renk.c:13 | Bright spots turned turquoise. | A value above 255 does not fit in a byte and starts again from zero. That is what happened to red on the brightest stones. | *
renk.c:19 | Only the darkest tones. | The colour curve was a straight line near zero. Without it very dark pixels move by a few shades, which is hard to see. | *
rng.h:23 | No more randomness. | The generator never moves on, so each pixel keeps drawing the same number, and its rays keep bouncing the same way. | *
rng.h:25 | Only the grain changed. | One of the mixing steps is missing. The numbers differ but still look random: same picture, different grain. | *
sarnic.c:38 | The lower shafts are missing. | Seven points describe the outline of a shaft. The first four were on this line.
sarnic.c:39 | The upper shafts are missing. | Seven points describe the outline of a shaft. The last three were on this line.
sarnic.c:65 | The flutes are gone. | The radius of a column dipped inwards twenty times around its edge. Now it is a plain cylinder.
sarnic.c:132 | Walls inside the arches. | The lower edge of the wall followed the curve of the arch. Without its horizontal position the wall covers the opening in a straight line.
sarnic.c:143 | The arches collapsed. | The direction an arch runs in is zero. All of its points landed on top of the column.
sarnic.c:145 | No arches. | With a span of zero the radius turns negative. The arches are upside down, somewhere below the water.
sarnic.c:181 | The columns have no shafts. | This line gave each column its shaft. The arches hang in the air and the bases float on the water.
sarnic.c:182 | No bases. | This line added the foot of all 56 columns. The shafts end before they reach the water.
sarnic.c:183 | No capitals. | The stone between arch and shaft is not added, so the arches rest on nothing.
sarnic.c:188 | No arches side to side. | Only the ones running into the distance are left.
sarnic.c:192 | The stone is black. | A colour you did not write is zero, and zero is black. No light comes back from these stones.
sarnic.c:194 | The pale stones are black. | The arches have two colours and the pale one was not written. A colour you did not write is zero, and zero is black.
sarnic.c:196 | The whole building is gone. | Every triangle was built, but the program believes there are zero parts and looks at none of them.
sarnic.c:202 | The water is a chessboard. | The floor was a two-material checkerboard all along, with water given to both. Delete one and the squares appear.
sarnic.c:207 | The blue left the sky. | The colour overhead stayed zero. The sky darkens from the horizon up.
sarnic.c:210 | The sun went out. | The strength of the sun is zero. Only the light of the sky is left.
sarnic.c:212 | The camera sank. | With no position written, the camera sits at the origin, right on the surface of the water.
sarnic.c:213 | The camera looks down. | With no target written, the camera looks at the origin, at the water just in front of it.
sarnic.c:215 | Too much light. | The exposure stayed at zero, so the picture is three quarters of a stop brighter.
domino.c:77 | The dominoes stand in one row. | The angle of the spiral never moves on; only its radius shrinks. The pieces stick together in a straight line towards the centre.
domino.c:78 | The spiral became a circle. | With a radius that never shrinks, the pieces go round the same circle and the second lap lands on top of the first.
domino.c:84 | Nothing fell over. | The tilt of each piece was solved from where it touches the next. Without that they all stand.
domino.c:120 | The dominoes have no paint. | A colour you did not write is zero, and zero is black. No light comes back from them.
domino.c:126 | No sphere. | The sphere is in the middle, but it is never flagged as present, so it does not join the scene.
domino.c:138 | The camera is among the pieces. | With no position written, the camera sits at the origin, right on the surface of the table.
domino.c:139 | The camera looks the wrong way. | With no target written, the camera looks at the origin, at the empty table in front of the row.
kapadokya.c:208 | The program stopped itself. | Without the balloons, the parts set aside for them stayed empty. The code that builds the triangle tree refuses an empty part.
kapadokya.c:218 | The rocks took the colour of their caps. | In C, a case that does not return falls into the next one. The next one was the dark colour of the caps.
kapadokya.c:246 | The blue left the sky. | The colour overhead stayed zero. The sky darkens from the horizon up.
kapadokya.c:252 | The camera looks into the lake. | With no target written, the camera looks at the origin, at the water. The balloons you see are reflections.
kapadokya.c:253 | The camera never opened. | The field of view stayed zero. The program calls that invalid and draws nothing.
gurultu.c:43 | Cappadocia went flat. | This sum gave the hills, the gullies and the rough rock. With the sum at zero, smooth sand and lathe-turned chimneys remain.
gurultu.c:48 | The land grew spikes. | Each layer of noise had half the strength of the one before. Now the finest layer is as strong as the broadest.
dekor.c:20 | No sphere. | The sphere is in the scene, but the program is never told how many there are.
dekor.c:22 | No water. | The number of planes stayed zero. The part of the columns below the water came into view.
dekor.c:24 | The whole building is gone. | The triangles and their trees were built, but the program believes there are zero models.
dekor.c:26 | The sun went out. | The strength of the sun never reaches the scene. Only the light of the sky is left. | *
dekor.c:27 | It is daytime. | The scene’s own sky is not connected. The program falls back to its spare blue sky and white sun.
yuzey.c:32 | Half the triangles are missing. | Every quad was made of two triangles. You can see through the gaps left by the other half. | *
yuzey.c:33 | Half the triangles are missing. | Every quad was made of two triangles. You can see through the gaps left by the other half. | *
bvh.c:165 | The building is in scraps. | Triangles swap places while they are sorted into boxes. With half of the swap gone, one triangle overwrites another and is lost. | *
bvh.c:216 | Most of the scene is lost. | The root node is not counted, so its first children are written over it. Only one corner of the tree can be reached. | *
bvh.c:292 | Near boxes are skipped. | One of two boxes is lost while they swap. The ray looks into the far one and never sees the one in front. | *
bvh.c:298 | Half the boxes are never opened. | A box set aside for later is not counted, so nobody comes back to it. | *
bvh.c:310 | The whole building is gone. | The ray hits a triangle, but which one is not kept. In the end nothing was found.
bvh.c:323 | Depth is gone. | The distance of the triangle is not written back. The program cannot tell which part is in front. | *
`).forEach(([e,t,n])=>{i[e].en=[t,n]});var a=(e,t=`sarnic`)=>new Set(Object.keys(i).filter(n=>n.startsWith(e+`:`)&&(i[n].sahne??t)===t).map(e=>Number(e.split(`:`)[1]))),t=[`size_t`];[...t],[...t],[...t],[...t],[...t];var n=(e,t,n)=>({k:e,boy:t,hiza:t||1,ad:n}),r={void:n(`void`,0,`void`),bool:n(`bool`,1,`_Bool`),u8:n(`u8`,1,`unsigned char`),i32:n(`i32`,4,`int`),u32:n(`u32`,4,`unsigned int`),i64:n(`i64`,8,`long long int`),u64:n(`u64`,8,`long long unsigned int`),f64:n(`f64`,8,`double`)},l=e=>e.ptr??={k:`ptr`,h:e,boy:4,hiza:4,get ad(){return`${e.ad} *`}};r.bool,r.u32,r.i64,r.u64,r.i32,r.u32,r.u8,r.f64,l(r.void),r.u32,l(r.void),l(r.void),r.u32,r.void,l(r.void);var u={f64:{"+":160,"-":161,"*":162,"/":163,"==":97,"!=":98,"<":99,">":100,"<=":101,">=":102},i32:{"+":106,"-":107,"*":108,"/":109,"%":111,"&":113,"|":114,"^":115,"<<":116,">>":117,"==":70,"!=":71,"<":72,">":74,"<=":76,">=":78},i64:{"+":124,"-":125,"*":126,"/":127,"%":129,"&":131,"|":132,"^":133,"<<":134,">>":135,"==":81,"!=":82,"<":83,">":85,"<=":87,">=":89}};u.u32=u.ptr={...u.i32,"/":110,"%":112,">>":118,"<":73,">":75,"<=":77,">=":79},u.u64={...u.i64,"/":128,"%":130,">>":136,"<":84,">":86,"<=":88,">=":90},u.bool=u.u8=u.i32;function d({paylasimli:e,enCokSayfa:t}){return new WebAssembly.Memory({initial:e?320:64,maximum:t,shared:e})}var f=matchMedia(`(max-width: 859px)`),p=e=>e.replaceAll(`&`,`&amp;`).replaceAll(`<`,`&lt;`).replaceAll(`>`,`&gt;`),m=/\b(return|if|else|for|while|do|break|continue|switch|case|default|sizeof|static|const|inline|typedef|extern|struct|enum|void|int|double|bool|size_t|uint64_t|int64_t|uint8_t)\b/g;function h(e,{isaretli:t=new Set,silinen:n=new Set,gizliSon:r=0,dil:i=`tr`}){let a=function(e){let t=!1;return e.split(`
`).map(e=>{let n=[],r=e;for(;r;)if(t){let e=r.indexOf(`*/`);if(e<0){n.push([!0,r]);break}n.push([!0,r.slice(0,e+2)]),r=r.slice(e+2),t=!1}else{let e=r.indexOf(`/*`);if(e<0){n.push([!1,r]);break}e&&n.push([!1,r.slice(0,e)]),r=r.slice(e),t=!0,n.push([!0,`/*`]),r=r.slice(2)}return n})}(e.replace(/\n$/,``)).map((e,i)=>{let a=i+1;if(!e.length)return`<li class="b"${a<=r?` hidden`:``}></li>`;let o=e[0][1].length-e[0][1].trimStart().length;e[0][1]=e[0][1].slice(o);let s=e.map(([e,t])=>e?`<em>${p(t)}</em>`:p(t).replace(m,`<b>$1</b>`)).join(``).replaceAll(`</em><em>`,``),c=[t.has(a)&&`i`,n.has(a)&&`x`].filter(Boolean).join(` `);return`<li${c?` class="${c}"`:``}${a<=r?` hidden`:``}><button type="button" tabindex="-1" data-n="${a}" aria-pressed="${n.has(a)}"><i>${a}</i><code${o?` style="--g:${o}"`:``}>${s}</code></button></li>`});return(r?`<li class="ac"><button type="button" data-ac><i>↑</i><span>${i===`en`?`Lines 1 to ${r}`:`1–${r}. satırlar`}</span></button></li>`:``)+a.join(``)}var g=e=>e.trim().split(`
`).map(e=>{let[t,n,r,i]=e.split(` | `).map(e=>e.trim());return{yer:t,dugme:n,baslik:r,govde:i}}),_=`yol.c:88 | Güneşi söndür | Güneş söndü. | Geriye yalnızca gökyüzünün ışığı kaldı.`,v=`yol.c:88 | Switch off the sun | The sun went out. | Only the light of the sky is left.`,y=`yol.c:82 | Renkleri sil | Renkler gitti. | Işık artık çarptığı şeyin rengini almıyor, her yer beyaz sıva gibi.`,b=`yol.c:82 | Wipe the colours | The colours are gone. | Light no longer picks up colour. Everything looks like white plaster.`,x={tr:{sarnic:g(`
sarnic.c:181 | Sütunları sil | Sütunlar gitti. | Kemerler havada asılı kaldı, suda yalnızca ayakları duruyor.
${_}
${y}
dekor.c:22 | Suyu boşalt | Su gitti. | Sütunların suyun altında kalan kısmı ortaya çıktı.
sarnic.c:202 | Suyu satranç tahtası yap | Su satranç tahtası oldu. | Su baştan beri karelerden kuruluydu, yarısının rengi silindi.
sahne.c:80 | Binayı yok et | Bina gitti. | Geriye suyun üstünde tek başına bir cam küre kaldı.`),domino:g(`
domino.c:84 | Devrilen taşları kaldır | Hiçbir taş devrilmedi. | 280 taşın hepsi ayakta.
domino.c:77 | Taşları tek sıraya diz | Taşlar tek sıra oldu. | Sarmal dönmeyi bıraktı. Hepsi düz bir çizgide, birbirine yapışık.
domino.c:120 | Taşların boyasını sil | Taşlar simsiyah. | Rengi yazılmayan her şey programda siyah olur.
domino.c:126 | Küreyi kaldır | Küre gitti. | Sarmalın ortası boş kaldı.
${_}
domino.c:138 | Kamerayı masaya koy | Kamera masanın üstünde. | Kameranın yeri silindi. Şimdi taşların dibinden bakıyor.`),kapadokya:g(`
gurultu.c:43 | Dağları düzle | Dağlar düzleşti. | Kayaların pürüzü de gitti. Geriye düz kum ve pürüzsüz bacalar kaldı.
gurultu.c:48 | Dağları büyüt | Dağlar dev dikenlere döndü. | Balonların çoğu artık görünmüyor.
${y}
${_}
kapadokya.c:246 | Göğün mavisini sil | Göğün mavisi gitti. | Gökyüzü yukarı doğru kararıyor, göl de onu yansıtıyor.
kapadokya.c:252 | Kamerayı göle çevir | Kamera göle bakıyor. | Baş aşağı duran kayalar ve balonlar sudaki yansımalar.`)},en:{sarnic:g(`
sarnic.c:181 | Remove the columns | The columns are gone. | The arches hang in the air. Only the feet are left in the water.
${v}
${b}
dekor.c:22 | Drain the water | The water is gone. | You can see the part of the columns that was under it.
sarnic.c:202 | Make the water a chessboard | The water is a chessboard. | It was made of squares all along. Half of them lost their colour.
sahne.c:80 | Erase the building | The building is gone. | What remains is a glass sphere, alone above the water.`),domino:g(`
domino.c:84 | Stand the fallen ones up | Nothing fell over. | All 280 dominoes are standing.
domino.c:77 | Line them up in one row | They stand in one row. | The spiral stopped turning. The dominoes are stuck together in a straight line.
domino.c:120 | Strip the paint | The dominoes are black. | In this program, anything without a colour is black.
domino.c:126 | Take the sphere away | The sphere is gone. | The middle of the spiral is empty.
${v}
domino.c:138 | Put the camera on the table | The camera is on the table. | Its position was deleted. Now it looks up from the foot of the dominoes.`),kapadokya:g(`
gurultu.c:43 | Flatten the hills | The hills are flat. | The rock lost its roughness too. Smooth sand and smooth chimneys are left.
gurultu.c:48 | Grow the hills | The hills became giant spikes. | Most of the balloons are out of sight.
${b}
${v}
kapadokya.c:246 | Take the blue out of the sky | The blue left the sky. | The sky darkens towards the top, and the lake reflects it.
kapadokya.c:252 | Point the camera at the lake | The camera looks into the lake. | The upside-down rocks and balloons are reflections.`)}},ee={tr:{sarnic:`Sarnıç`,domino:`Domino`,kapadokya:`Kapadokya`},en:{sarnic:`Cistern`,domino:`Dominoes`,kapadokya:`Cappadocia`}},te=(e,t)=>x[e][t].map(e=>`<li><button type="button" data-yer="${e.yer}" aria-pressed="false">${e.dugme}</button></li>`).join(``),S=(e,t)=>Object.entries(ee[e]).map(([e,n])=>`<button type="button" data-sahne="${e}" aria-pressed="${e===t}">${n}</button>`).join(``),ne={"yol.c":66,"sahne.c":53,"kure.c":4,"cizim.c":10,"renk.c":4,"ucgen.c":28,"kamera.c":24,"bvh.c":258,"sarnic.c":34,"domino.c":66,"kapadokya.c":189,"gurultu.c":36,"dekor.c":4,"duzlem.c":2,"dalga.c":5,"yuzey.c":28,"vec3.h":80,"malzeme.h":5,"rng.h":5};function re({veri:e,resim:t,dosyalar:n,t:r,sayi:i,sec:a,sonucMetni:o}){let c=document.querySelector(`.hucreler`),l=document.createElement(`div`);l.className=`ipucu`,l.hidden=!0,document.body.append(l);let{sutun:u,sira:d,ozet:f}=e;document.querySelector(`[data-harita-baslik]`).textContent=r(`${i(f.toplam)} satır, tek tek silindi.`,`${i(f.toplam)} lines, deleted one at a time.`),document.querySelector(`[data-harita-metin]`).textContent=r(`Her resim, programdan tek bir satır eksilince çıkan sonuç; böyle ${i(f.bozuk)} satır var. Siyah çizgilerde (${i(f.derlenmedi)} satır) program hiç çalışmadı, ince dilimlerde (${i(f.ayni)} satır) hiçbir şey değişmedi. Birine bas, büyüğü yukarıda çizilsin.`,`Each picture shows what comes out when a single line is missing; there are ${i(f.bozuk)} of those. At the black bars (${i(f.derlenmedi)} lines) the program did not run at all, at the thin slices (${i(f.ayni)} lines) nothing changed. Press one to see it drawn large above.`);let m=e=>`${e%u/(u-1)*100}% ${Math.floor(e/u)/(d-1)*100}%`,h=``,g=s(`sarnic`),_=Object.keys(e.satirlar).sort((e,t)=>(g.indexOf(e)+1||99)-(g.indexOf(t)+1||99));for(let t of _){let n=e.satirlar[t];h+=`<h3>${t}</h3>`;for(let[e,r,,,,i]of n){let n=i==null?``:` style="background-position:${m(i)}" class="${r===`ayni`?`r d`:`r`}"`;h+=`<a href="#${t}:${e}" data-d="${t}" data-s="${e}" aria-label="${t}:${e}" tabindex="-1"${r===`derlenmedi`?` class="y"`:n}></a>`}}c.innerHTML=h;for(let e of[c,l])e.style.setProperty(`--sutun`,u),e.style.setProperty(`--sira`,d);let v=c.querySelector(`a`);v.tabIndex=0;let y=()=>{c.style.setProperty(`--resim`,`url(${t})`),l.style.setProperty(`--resim`,`url(${t})`)};new IntersectionObserver((e,t)=>{e.some(e=>e.isIntersecting)&&(y(),t.disconnect())},{rootMargin:`1200px`}).observe(c);let b=t=>{let{d:r,s:i}=t.dataset,a=e.satirlar[r].find(e=>e[0]===Number(i)),s=n[r].split(`
`)[i-1].trim(),c=a[5];l.innerHTML=`${c==null?``:`<div style="background-position:${m(c)}"></div>`}<p><span class="s yer">${r}:${i}</span></p><p><span class="s kd">${p(s)}</span></p><p><span class="s ht">${p(o(a))}</span></p>`,l.hidden=!1;let u=t.getBoundingClientRect(),{offsetWidth:d,offsetHeight:f}=l,h=Math.max(0,Math.min(innerWidth-d,u.left)),g=u.top-f>=0?u.top-f:Math.min(innerHeight-f,u.bottom);l.style.transform=`translate(${Math.round(h)}px,${Math.round(g)}px)`},x=()=>{l.hidden=!0};matchMedia(`(hover:hover)`).matches&&(c.addEventListener(`pointerover`,e=>{let t=e.target.closest(`a`);t?b(t):x()}),c.addEventListener(`pointerleave`,x)),c.addEventListener(`focusin`,e=>{e.target.matches(`a:focus-visible`)&&b(e.target)}),c.addEventListener(`focusout`,x),addEventListener(`scroll`,x,{passive:!0}),c.addEventListener(`click`,e=>{let t=e.target.closest(`a`);!t||e.ctrlKey||e.metaKey||e.shiftKey||(e.preventDefault(),x(),a(t.dataset.d,Number(t.dataset.s)))}),c.addEventListener(`keydown`,e=>{let t=[...c.querySelectorAll(`a`)],n=t.indexOf(document.activeElement);if(n<0)return;let r={ArrowRight:n+1,ArrowLeft:n-1}[e.key],i={ArrowDown:1,ArrowUp:-1}[e.key];if(r===void 0&&!i)return;e.preventDefault();let a=t[Math.max(0,Math.min(t.length-1,r??n))];if(i){let e=e=>e.offsetLeft+e.offsetWidth/2,r=n;for(;t[r]&&t[r].offsetTop===t[n].offsetTop;)r+=i;if(!t[r])return;a=t[r];for(let o=r;t[o]&&t[o].offsetTop===t[r].offsetTop;o+=i)Math.abs(e(t[o])-e(t[n]))<Math.abs(e(a)-e(t[n]))&&(a=t[o])}t[n].tabIndex=-1,a.tabIndex=0,a.focus({preventScroll:!0}),a.scrollIntoView({block:`nearest`}),b(a)})}var ie=`modulepreload`,ae={},C={},oe=function(e,t,n){if(t in e)return e[t];let r=n();if(!r){e[t]=void 0;return}let i=r.then(()=>{e[t]=void 0},n=>{throw delete e[t],n});return e[t]=i,i},se=function(e,t,n){let r=Promise.resolve();if(t&&t.length>0){let e,i=document.querySelector(`meta[property=csp-nonce]`),a=i?.nonce||i?.getAttribute(`nonce`);r=function(e){return Promise.all(e.map(e=>Promise.resolve(e).then(e=>({status:`fulfilled`,value:e}),e=>({status:`rejected`,reason:e}))))}(t.map(t=>{var r;t=function(e,t){return new URL(e,t).href}(t,n);let i=(r=t,import.meta.resolve?new URL(import.meta.resolve(r)):new URL(r,import.meta.url)),o=i.pathname.endsWith(`.css`);return oe(ae,i.href,()=>{if(e===void 0){e={all:new Set,styles:new Set};let t=document.getElementsByTagName(`link`);for(let n=t.length-1;n>=0;n--){let r=t[n];e.all.add(r.href),r.rel===`stylesheet`&&e.styles.add(r.href)}}let t=o?e.styles:e.all,n=o?C[i.href]:void 0;if(!n&&t.has(i.href))return;let r=document.createElement(`link`);if(r.rel=o?`stylesheet`:ie,o||(r.as=`script`),r.crossOrigin=``,r.href=i.href,a&&r.setAttribute(`nonce`,a),n&&delete C[i.href],n?.isConnected?n.replaceWith(r):document.head.appendChild(r),o)return new Promise((e,t)=>{let n=a=>{r.removeEventListener(`load`,n),r.removeEventListener(`error`,n),a.type===`error`?(C[i.href]=r,t(Error(`Unable to preload CSS for ${i}`))):e(a)};r.addEventListener(`load`,n),r.addEventListener(`error`,n)})})}).filter(e=>e!==void 0))}function i(e){let t=new Event(`vite:preloadError`,{cancelable:!0});if(t.payload=e,window.dispatchEvent(t),!t.defaultPrevented)throw e}return r.then(t=>{for(let e of t||[])e.status===`rejected`&&i(e.reason);return e().catch(i)})},w=document.documentElement.lang===`en`?`en`:`tr`,T=(e,t)=>w===`en`?t:e,E=(e,t=0)=>e.toLocaleString(w===`en`?`en-GB`:`tr-TR`,{maximumFractionDigits:t,minimumFractionDigits:t}),D=e=>{let t=e>0&&e<.01?E(e*100,1):E(Math.round(e*100));return T(`%${t}`,`${t}%`)},O=e=>new URL(`${w===`en`?`../`:`./`}resim/${e}`,document.baseURI).href,k=e=>document.querySelector(e),A=document.documentElement,j=k(`.satirlar`),M=k(`.sonuc`),ce=k(`.sahne img`),N=matchMedia(`(max-width: 859px)`),P={dosya:`yol.c`,silinen:{},sira:[],sahne:`sarnic`,son:null,kod:!1},F=()=>P.sira.length,le=null,ue=((e,t,n)=>se(e,t,n).then(e=>e?.()))(()=>import(`./satirlar-CCv0yOxz.js`).then(e=>()=>le=e.default),[],import.meta.url),de=(e,t)=>le?.satirlar[e]?.find(e=>e[0]===t);function I(e,{tum:t=!1,kaydir:n=!1}={}){P.dosya=e;let r=t?0:ne[e]??0,i=new Set(P.silinen[e]??[]),o=[...i].some(e=>e<=r)?0:r;j.innerHTML=h(c[e],{isaretli:a(e,P.sahne),silinen:i,gizliSon:o,dil:w});let l=s(P.sahne);k(`.dosyalar`).innerHTML=`<button type="button" class="kapat" data-kapat>${T(`Kodu kapat`,`Close the code`)}</button>`+[...l,...l.includes(e)?[]:[e]].map(t=>`<button type="button" data-dosya="${t}"${t===e?` aria-current="true"`:``}>${t}</button>`).join(``);let u=j.querySelector(`.i:not([hidden]) button`)??j.querySelector(`li:not([hidden]) button[data-n]`);u&&(u.tabIndex=0);let d=l.indexOf(e),f=k(`.sonraki`);f.hidden=d<0||d===l.length-1,f.textContent=T(`Sıradaki dosya: ${l[d+1]}`,`Next file: ${l[d+1]}`),f.dataset.dosya=l[d+1]??``,n&&function(){let e=k(`.kaynak p`).getBoundingClientRect().bottom+scrollY-(N.matches?k(`.sahne`).offsetHeight:0);scrollY>e&&scrollTo({top:e+2,behavior:`instant`})}()}var L=e=>j.querySelector(`button[data-n="${e}"]`);function R(e,t,n=!1){let r=P.silinen[e]??=[],i=r.includes(t);i?(r.splice(r.indexOf(t),1),r.length||delete P.silinen[e]):r.push(t),P.sira=P.sira.filter(n=>n[0]!==e||n[1]!==t),i||P.sira.push([e,t]),et(e,t,!i),n||K()}function et(e,t,n){if(e!==P.dosya)return;let r=L(t);r&&(r.parentElement.classList.toggle(`x`,n),r.setAttribute(`aria-pressed`,n))}function z(e=!1){for(let[e,t]of P.sira)et(e,t,!1);P.sira=[],P.silinen={},e||K()}function B(e,t=!0){for(let e of j.querySelectorAll(`[tabindex="0"]`))e.tabIndex=-1;e.tabIndex=0,t&&(e.focus({preventScroll:!0}),e.scrollIntoView({block:`nearest`}))}j.addEventListener(`click`,e=>{let t=e.target.closest(`button`);t&&(`ac`in t.dataset?function(){let e=document.body.scrollHeight;for(let e of j.querySelectorAll(`[hidden]`))e.hidden=!1;j.querySelector(`.ac`)?.remove(),scrollBy({top:document.body.scrollHeight-e,behavior:`instant`})}():(B(t,!1),R(P.dosya,Number(t.dataset.n))))}),j.addEventListener(`keydown`,e=>{let t=e.target.closest(`button[data-n]`);if(!t)return;let n=[...j.querySelectorAll(`li:not([hidden]) button[data-n]`)],r=n.indexOf(t),i={ArrowDown:r+1,ArrowUp:r-1,Home:0,End:n.length-1,PageDown:r+12,PageUp:r-12}[e.key];i!==void 0&&(e.preventDefault(),B(n[Math.max(0,Math.min(n.length-1,i))])),(e.key===`Delete`||e.key===`Backspace`)&&(e.preventDefault(),t.click())}),k(`.dosyalar`).addEventListener(`click`,e=>{let t=e.target.closest(`button`);t&&`kapat`in t.dataset?W(!1):t&&I(t.dataset.dosya,{kaydir:!0})}),k(`.sonraki`).addEventListener(`click`,e=>{I(e.currentTarget.dataset.dosya,{kaydir:!0}),j.querySelector(`[tabindex="0"]`)?.focus({preventScroll:!0})});var V=k(`.secim`),H=k(`.kod .sahneler`),tt=()=>F()===1?x[w][P.sahne].find(e=>e.yer===P.sira[0].join(`:`)):void 0;function nt(e=!1){e&&(V.innerHTML=te(w,P.sahne),H.innerHTML=S(w,P.sahne));let t=tt()?.yer;for(let e of V.querySelectorAll(`button`))e.setAttribute(`aria-pressed`,e.dataset.yer===t)}V.addEventListener(`click`,e=>{let t=e.target.closest(`button`);if(!t)return;let n=t.getAttribute(`aria-pressed`)===`true`;if(z(!0),!n){let[e,n]=t.dataset.yer.split(`:`);R(e,Number(n),!0),P.dosya!==e&&I(e)}K()}),H.addEventListener(`click`,e=>{let t=e.target.closest(`button`);t&&t.dataset.sahne!==P.sahne&&(z(!0),Z(t.dataset.sahne),I(o[P.sahne][0]),K(),G.hazirlan(P.sahne),H.querySelector(`[aria-pressed="true"]`).focus({preventScroll:!0}))});var U=k(`.kod-ac`);function W(e){P.kod=e,A.classList.toggle(`kod-acik`,e),U.setAttribute(`aria-expanded`,e);let t=P.sira.at(-1);e&&t&&(P.dosya!==t[0]||L(t[1])?.parentElement.hidden)&&I(t[0]),X();let n=matchMedia(`(prefers-reduced-motion:reduce)`).matches?`instant`:`smooth`;if(!e){scrollTo({top:0,behavior:n}),U.focus({preventScroll:!0});return}let r=t&&L(t[1]);r||k(`.kapat`).focus({preventScroll:!0}),r?(B(r,!1),r.focus({preventScroll:!0}),r.scrollIntoView({block:`center`,behavior:n})):k(`.kaynak`).scrollIntoView({block:`start`,behavior:n})}U.addEventListener(`click`,()=>W(!P.kod));var G=function({tuval:e,dosyalar:t,durum:n}){let r=globalThis.crossOriginIsolated===!0,i=navigator.hardwareConcurrency||4,a=e=>{let t=f.matches||i<6?2:3;return!r&&e===`kapadokya`?1:t},o=e.getContext(`2d`),s=r?d({paylasimli:r,enCokSayfa:12288}):null,c=null,l=[],u=0,p=null;function m(e){let i=new Worker(new URL(new URL(`isci-CVqUtdiB.js`,import.meta.url).href,``+import.meta.url),{type:`module`}),a={w:i,no:e,bekleyen:0,sonra:null};return i.onmessage=e=>S(a,e.data),i.onerror=e=>{console.error(e.message),p=null,n({t:`ariza`})},i.postMessage({t:`kur`,no:e,paylasimli:r,enCokSayfa:12288,bellek:s,dosyalar:t}),a}let h=e=>{for(;l.length<e;)l.push(m(l.length))},g=(e,t)=>{e.bekleyen++,e.w.postMessage(t)};function _(e,t){let n=(n,r)=>({G:Math.max(8,Math.round(e/n)),Y:Math.max(8,Math.round(t/n)),izgara:r});return[n(6,1),n(3,1),n(2,2),n(1,3)]}async function v({silinen:e,sahne:t,orta:r,hazirlik:i=!1}){let o=++u;p=null,h(a(t)),n({t:`derleniyor`,nesil:o}),await(e=>new Promise(t=>{let n=performance.now(),r=()=>{if(e!==u)return t(!1);if(l.every(e=>!e.bekleyen))return t(!0);if(performance.now()-n>350)return l=l.map(e=>e.bekleyen?(e.w.onmessage=null,e.w.terminate(),m(e.no)):e),t(!0);setTimeout(r,8)};r()}))(o)&&(p={n:o,sahne:t,orta:r,hazirlik:i,bas:performance.now()},g(l[0],{t:`derle`,nesil:o,silinen:e,sahne:t}))}function y(){let t=e.getBoundingClientRect(),n=Math.min(devicePixelRatio||1,Math.sqrt(135e4/(t.width*t.height)));return[Math.round(t.width*n),Math.round(t.height*n)]}function b(e){p.no=e;let t=p.gecisler[e];p.satir=0,p.biten=0,p.hiz=p.hiz?p.hiz*(t.G*t.izgara**2/(p.gecisler[e-1].G*p.gecisler[e-1].izgara**2)):4,p.bitti=new Uint8Array(t.Y);let n=new OffscreenCanvas(t.G,t.Y);p.ara=n,p.araCtx=n.getContext(`2d`);for(let n of p.isciler)n.w.postMessage({t:`gecis`,nesil:p.n,gecis:e,G:t.G,Y:t.Y,izgara:t.izgara,enBoy:t.G/t.Y,orta:p.orta}),x(n),x(n)}function x(e){if(!p||document.hidden)return;let t=p.gecisler[p.no];if(p.satir>=t.Y)return;let n=t.Y-p.satir,r=Math.max(1,Math.min(n,Math.floor(524288/(t.G*3)),Math.ceil(28/Math.max(p.hiz,.01)),Math.ceil(n/(p.isciler.length*2))));g(e,{t:`satirlar`,nesil:p.n,gecis:p.no,ilk:p.satir,son:p.satir+r}),p.satir+=r}document.addEventListener(`visibilitychange`,()=>{if(!document.hidden&&p?.gecisler)for(let e of p.isciler)for(;e.bekleyen<2&&p.satir<p.gecisler[p.no].Y;)x(e)});function ee(t){let n=p.gecisler[t.gecis],r=t.son-t.ilk,i=new ImageData(n.G,r);for(let e=0,n=0;e<t.veri.length;e+=3,n+=4)i.data[n]=t.veri[e],i.data[n+1]=t.veri[e+1],i.data[n+2]=t.veri[e+2],i.data[n+3]=255;p.araCtx.putImageData(i,0,t.ilk);let a=e.height/n.Y,s=Math.round(t.ilk*a),c=Math.round(t.son*a);o.imageSmoothingEnabled=!1,o.drawImage(p.ara,0,t.ilk,n.G,r,0,s,e.width,c-s)}function te(){let t=p.gecisler[p.no],n=e.height/t.Y;o.fillStyle=`#000`;for(let r=0;r<t.Y;r++)p.bitti[r]||o.fillRect(0,Math.round(r*n),e.width,Math.ceil(n)+1)}let S=(t,i)=>{if((i.t!==`coktu`||i.asama===`sahne`)&&t.bekleyen--,p&&i.nesil===p.n)switch(i.t){case`derlenmedi`:n({...i,hazirlik:p.hazirlik}),p=null;return;case`derlendi`:{p.derleme=i.derleme,p.modul=i.modul,p.derlemeMs=i.ms,p.hazir=0;let e=r?[l[0]]:l.slice(0,a(p.sahne));p.isciler=l.slice(0,a(p.sahne)),n({t:`derlendi`,ms:i.ms,sahneKurulacak:r&&c?.ozet!==i.derleme.ozet,hazirlik:p.hazirlik});for(let t of e)g(t,{t:`yukle`,nesil:p.n,modul:i.modul,derleme:i.derleme,kurar:!0,kurulu:r?c:void 0});return}case`hazir`:{if(i.kurulu&&r&&(c=i.kurulu),r&&t.no===0)for(let e of p.isciler.slice(1))g(e,{t:`yukle`,nesil:p.n,modul:p.modul,derleme:p.derleme,kurar:!1});if(++p.hazir<p.isciler.length)return;if(p.hazirlik){n({t:`hazirlandi`}),p=null;return}let[a,s]=y();if(e.width!==a||e.height!==s){let t=e.width>1?ne(e):null;e.width=a,e.height=s,t&&o.drawImage(t,0,0,a,s)}p.gecisler=_(a,s),p.yol=0,p.cizimBas=performance.now(),n({t:`ciziliyor`,derlemeMs:p.derlemeMs}),b(0);return}case`satirlar`:{let e=p.gecisler[i.gecis],r=i.son-i.ilk;if(ee(i),i.hata)return;p.bitti.fill(1,i.ilk,i.son),p.hiz=p.hiz*.6+i.ms/r*.4,p.biten+=r,p.yol+=r*e.G*e.izgara**2;let a=p.gecisler.reduce((e,t)=>e+t.G*t.Y*t.izgara**2,0),o=performance.now()-p.cizimBas;if(p.biten<e.Y){n({t:`ilerliyor`,oran:p.yol/a,yol:p.yol,ms:o,gecis:p.no}),x(t);return}let s=p.gecisler[p.no+1],c=s&&o/p.yol*s.G*s.Y*s.izgara**2;if(!s||c>45e3){n({t:`bitti`,yol:p.yol,ms:o,erken:!!s}),p=null;return}b(p.no+1);return}case`coktu`:p.gecisler?te():(o.fillStyle=`#000`,o.fillRect(0,0,e.width,e.height)),n({...i,hazirlik:p.hazirlik}),p=null}},ne=e=>{let t=new OffscreenCanvas(e.width,e.height);return t.getContext(`2d`).drawImage(e,0,0),t};return{ciz:v,hazirlan:e=>v({silinen:{},sahne:e,orta:.5,hazirlik:!0}),dur(){u++,p=null},temizle(){o.clearRect(0,0,e.width,e.height)},get paylasimli(){return r}}}({tuval:k(`.sahne canvas`),dosyalar:c,durum:function(e){if(e.hazirlik||!F())return;let t=P.son??{};if(e.t===`derlendi`)P.son={asama:e.sahneKurulacak?`sahne`:`basliyor`,derlemeMs:e.ms},A.classList.remove(`derlenmedi`);else if(e.t===`derlenmedi`)P.son={asama:`derlenmedi`,...e},A.classList.add(`derlenmedi`);else if(e.t===`ciziliyor`)P.son={...t,asama:`ciziliyor`,oran:0};else if(e.t===`ilerliyor`){P.son={...t,asama:`ciziliyor`,oran:e.oran,yol:e.yol,ms:e.ms,gecis:e.gecis},function(){let e=M.querySelector(`.olcu`);e&&(e.textContent=Y())}();return}else if(e.t===`bitti`)P.son={...t,asama:`bitti`,yol:e.yol,ms:e.ms,erken:e.erken};else if(e.t===`coktu`)P.son={...t,...e,asama:`coktu`};else if(e.t===`ariza`)P.son={asama:`ariza`};else return;X()}}),rt=()=>parseFloat(getComputedStyle(A).getPropertyValue(`--orta`));function K(){(function(){let e=Object.entries(P.silinen).map(([e,t])=>`${e}:${t.join(`,`)}`).join(`;`);history.replaceState(null,``,e?`#${e}${P.sahne===`sarnic`?``:`@${P.sahne}`}`:location.pathname+location.search)})(),nt(),F()?(A.classList.add(`bozuk`),P.son={asama:`derleniyor`},G.ciz({silinen:P.silinen,sahne:P.sahne,orta:rt()})):(G.dur(),G.temizle(),A.classList.remove(`bozuk`,`derlenmedi`,`saglam-bak`),P.son=null),X()}var q=e=>`<span class="s">${e}</span>`,J=(e,t)=>`${e}:${t}`;function Y(){let e=P.son;if(!e)return``;if(!P.kod)return e.asama===`ciziliyor`?T(`Yeniden çiziliyor %${E(Math.floor((e.oran??0)*100))}`,`Drawing again, ${E(Math.floor((e.oran??0)*100))}%`):e.asama===`bitti`?T(`Az önce senin tarayıcında çizildi, ${E(e.ms/1e3,1)} saniyede`,`Drawn just now in your browser, in ${E(e.ms/1e3,1)} seconds`):[`derlenmedi`,`coktu`,`ariza`].includes(e.asama)?``:T(`Hazırlanıyor`,`Getting ready`);let t=e.derlemeMs===void 0?``:T(`${E(e.derlemeMs)} ms’de derlendi`,`compiled in ${E(e.derlemeMs)} ms`);return e.asama===`derleniyor`?T(`Derleniyor`,`Compiling`):e.asama===`sahne`?`${t}, ${T(`sahne yeniden kuruluyor`,`rebuilding the scene`)}`:e.asama===`ciziliyor`?`${t}, ${T(`çiziliyor %${E(Math.floor((e.oran??0)*100))}`,`drawing ${E(Math.floor((e.oran??0)*100))}%`)}`:e.asama===`bitti`?`${t}, ${T(`${E(e.yol/1e6,1)} milyon ışın yolu, ${E(e.ms/1e3,1)} sn`,`${E(e.yol/1e6,1)} million light paths, ${E(e.ms/1e3,1)} s`)}`:t}function it([,e,t,n]){return e===`derlenmedi`?P.kod?n:T(`Bu satır olmadan program çalışmıyor`,`The program does not run without this line`):e===`ayni`?T(`Aynı resim, hiçbir piksel değişmedi`,`Same picture, no pixel changed`):e===`cizdi`?T(`Piksellerin ${D(t)} kadarı değişti`,`${D(t)} of the pixels changed`):e===`yavas`?T(`Yüzlerce kat yavaşladı`,`Hundreds of times slower`):e===`dongu`?T(`Bitmeyen döngü`,`Endless loop`):T(`Program çöktü`,`The program crashed`)}function at(){let e=P.son,[t,n]=P.sira.at(-1),r=F()===1,a=i[J(t,n)],o=a&&(a.sahne??P.sahne)===P.sahne?a[w]:null,s=r&&P.sahne===`sarnic`?de(t,n):null;if(e?.asama===`derlenmedi`){let t=s?.[1]===`derlenmedi`&&s[3]?s[3]:`${e.dosya}:${e.satir}: error: ${e.mesaj}`;return[T(`Derlenmedi.`,`It does not compile.`),r?T(`Program bu satır olmadan kurulamıyor. Derleyicinin söylediği:`,`The program cannot be built without this line. The compiler says:`):T(`Bu satırlar olmadan program kurulamıyor. Derleyicinin söylediği:`,`The program cannot be built without these lines. The compiler says:`),t]}if(e?.asama===`ariza`)return[T(`Tarayıcı çalıştıramadı.`,`The browser could not run it.`),T(`Bu tarayıcı WebAssembly’nin gereken sürümünü desteklemiyor ya da bellek yetmedi. Sayfayı yenilemek çoğu zaman düzeltir.`,`This browser lacks the version of WebAssembly it needs, or memory ran out. Reloading the page often helps.`)];if(e?.asama===`coktu`){let t=e.dosya?J(e.dosya,e.satir):``,[n,r]={dongu:[T(`Bitmiyor.`,`It never ends.`),T(`Program ${t} satırındaki döngüden çıkamıyor. Bir buçuk milyar adımdan sonra durduruldu.`,`The program cannot leave the loop at ${t}. It was stopped after one and a half billion steps.`)],bellek:[T(`Çöktü.`,`It crashed.`),e.dosya?T(`Program ${t} satırında boş bir işaretçiyi izledi. Resmin çizilebilen kısmı bu kadar.`,`The program followed an empty pointer at ${t}. This is as much of the picture as it managed to draw.`):T(`Program kendine ait olmayan bir belleğe dokundu. Resmin çizilebilen kısmı bu kadar.`,`The program touched memory that is not its own. This is as much of the picture as it managed to draw.`)],dogrulama:[T(`Program kendini durdurdu.`,`The program stopped itself.`),T(`Kaynaktaki bir kontrol, olmaması gereken bir değer yakaladı:`,`A check in the source caught a value that should not exist:`)],yigin:[T(`Yığın taştı.`,`Stack overflow.`),T(`Bir işlev durmadan kendini çağırdı.`,`A function kept calling itself.`)],kurulamadi:[T(`Sahne kurulamadı.`,`The scene was not built.`),T(`Program sahneyi kurarken vazgeçti ve hiç çizmedi.`,`The program gave up while building the scene and drew nothing.`)],kamera:[T(`Kamera kurulamadı.`,`No camera.`),T(`Program kamera ayarlarını geçersiz buldu ve hiç çizmedi.`,`The program found the camera settings invalid and drew nothing.`)]}[e.tur];return[o?.[0]??n,o?.[1]??r,e.tur===`dogrulama`?`Assertion failed: ${e.ek}, file ${e.dosya}, line ${e.satir}`:null]}return o?[o[0],o[1]]:r?s?.[1]===`ayni`?[T(`Hiçbir şey olmadı.`,`Nothing happened.`),T(`Bu satır olmadan da resmin bütün pikselleri aynı çıkıyor. Ya bu sahnede ona iş düşmüyor ya da yalnızca hız kazandırıyor.`,`Without this line every pixel comes out the same. Either this scene never needs it or it is only there for speed.`)]:s?.[1]===`yavas`?[T(`Aşırı yavaşladı.`,`Far too slow.`),T(`Program çalışıyor ama kutu ağacı artık işe yaramıyor; her ışın yüz binlerce üçgeni tek tek deniyor.`,`The program works, but the box tree no longer helps: every ray tries hundreds of thousands of triangles one by one.`)]:s?.[1]===`cizdi`?[T(`Piksellerin ${D(s[2])} kadarı değişti.`,`${D(s[2])} of the pixels changed.`),s[4]?T(`C bu durumda ne olacağını tanımlamıyor: bir değer hiç yazılmadan okunuyor. Başka bir derleyicide başka resim çıkabilir.`,`C does not define what happens here: a value is read that was never written. Another compiler may draw something else.`):``]:[T(`Satır silindi.`,`Line deleted.`),``]:[T(`Birlikte böyle.`,`All of them together.`),T(`${F()} satır eksik.`,`${F()} lines are missing.`)]}function X(){(function(){let e=`<div class="sahneler" role="group" aria-label="${T(`Resim`,`Picture`)}">${S(w,P.sahne)}</div>`;if(!F()){M.innerHTML=P.kod?e:``;return}if(!P.kod){let[e,t,n]=function(){let e=P.son,t=tt();if(t&&![`derlenmedi`,`ariza`].includes(e?.asama))return[t.baslik,t.govde];let[n,r]=P.sira.at(-1),i=F()===1&&P.sahne===`sarnic`?de(n,r)?.[1]:null;return e?.asama===`derlenmedi`?[T(`Program çalışmıyor.`,`The program does not run.`),T(`Bu satır olmadan program hiç kurulamıyor, bu yüzden resim de yok.`,`It cannot even be built without this line, so there is no picture.`)]:e?.asama===`coktu`?e.tur===`dongu`?[T(`Program takıldı.`,`The program is stuck.`),T(`Aynı işi durmadan tekrarlıyordu, burada durduruldu.`,`It kept repeating the same step, so it was stopped here.`)]:e.tur===`bellek`||e.tur===`yigin`?[T(`Program çöktü.`,`The program crashed.`),T(`Çizebildiği kadarı bu.`,`This is as far as it got.`)]:[T(`Program kendini durdurdu.`,`The program stopped itself.`),T(`Bir yanlışlık olduğunu fark etti ve çizmeyi bıraktı.`,`It noticed that something was wrong and gave up drawing.`)]:i===`ayni`?[T(`Hiçbir şey değişmedi.`,`Nothing changed.`),T(`Bu satır olmadan da aynı resim çıkıyor.`,`The picture comes out the same without this line.`)]:i===`yavas`?[T(`Program çok yavaşladı.`,`The program got very slow.`),T(`Aynı resmi çiziyor, ama yüzlerce kat daha yavaş.`,`It draws the same picture, but hundreds of times slower.`)]:at()}(),[r,i]=P.sira.at(-1),a=Y(),o=F()===1?c[r].split(`
`)[i-1].trim():T(`${F()} satır`,`${F()} lines`);M.innerHTML=`<h2>${q(e)}</h2>${t?`<p>${q(t)}</p>`:``}${n?`<p class="hata">${q(p(n))}</p>`:``}<button type="button" class="silinen" data-kodda title="${T(`Kodda göster`,`Show it in the code`)}"><span>${T(`Silinen satır:`,`Deleted line:`)}</span><code lang="tr">${p(o)}</code></button>${a?`<div class="olcu" aria-live="off">${a}</div>`:``}<div class="dugme"><button type="button" data-hepsi>${T(`Düzelt`,`Fix it`)}</button><button type="button" data-bak>${T(`Basılı tut: sağlam hâli`,`Hold to see the original`)}</button></div>`;return}let[t,n,r]=at(),i=P.sira.map(([e,t])=>F()===1?`<span>${T(`${J(e,t)} silindi`,`${J(e,t)} deleted`)}</span>`:`<button type="button" data-geri="${e}:${t}" title="${T(`Geri koy`,`Put it back`)}">${J(e,t)}</button>`).join(``),a=Y();M.innerHTML=`<div class="hangi${F()>1?` cok`:``}">${i}</div><h2>${q(t)}</h2>${n?`<p>${q(n)}</p>`:``}${r?`<p class="hata">${q(p(r))}</p>`:``}${a?`<div class="olcu" aria-live="off">${a}</div>`:``}<div class="dugme"><button type="button" data-hepsi>${F()>1?T(`Hepsini geri koy`,`Put them all back`):T(`Geri koy`,`Put it back`)}</button><button type="button" data-bak>${T(`Basılı tut: sağlam hâli`,`Hold to see the original`)}</button></div>${N.matches?``:e}`})();let e=N.matches&&F()?M.offsetHeight:0;if(A.style.getPropertyValue(`--panel-boy`)===`${e}px`)return;A.style.setProperty(`--panel-boy`,`${e}px`);let t=e&&P.sira.at(-1),n=t&&(P.kod?t[0]===P.dosya&&L(t[1]):V.querySelector(`[aria-pressed="true"]`));if(!n)return;let r=k(`.sahne`).offsetHeight+e+(P.kod?k(`.dosyalar`).offsetHeight+8:0)-n.getBoundingClientRect().top;r>0&&scrollBy({top:-r,behavior:`instant`})}M.addEventListener(`click`,e=>{let t=e.target.closest(`button`);if(t){if(t.dataset.geri){let[e,n]=t.dataset.geri.split(`:`);R(e,Number(n))}`hepsi`in t.dataset&&z(),`kodda`in t.dataset&&W(!0),t.dataset.sahne&&t.dataset.sahne!==P.sahne&&(Z(t.dataset.sahne),I(F()?P.dosya:o[P.sahne][0],{kaydir:!F()}),K(),F()||G.hazirlan(P.sahne),M.querySelector(`[data-sahne="${P.sahne}"]`)?.focus({preventScroll:!0}))}});function Z(e){e!==P.sahne&&(P.sahne=e,document.querySelector(`.sahne source`).srcset=Q[e][1],ce.src=Q[e][0],G.temizle(),nt(!0))}var Q={sarnic:[O(`sarnic.webp`),O(`sarnic-k.webp`)],domino:[O(`domino.webp`),O(`domino-k.webp`)],kapadokya:[O(`kapadokya.webp`),O(`kapadokya-k.webp`)]},$=e=>A.classList.toggle(`saglam-bak`,e);function ot(){let[e,t=`sarnic`]=decodeURIComponent(location.hash.slice(1)).split(`@`);if(!/^\w+\.[ch]:\d/.test(e))return!1;let n=null;z(!0),Q[t]&&Z(t);for(let t of e.split(`;`)){let[e,r=``]=t.split(`:`);if(!c[e])continue;let i=c[e].split(`
`).length;for(let t of r.split(`,`).map(Number))Number.isInteger(t)&&t>0&&t<=i&&(R(e,t,!0),n??=[e,t])}return n?(I(n[0]),K(),P.kod&&L(n[1])?.scrollIntoView({block:`center`}),!0):!1}M.addEventListener(`pointerdown`,e=>{e.target.closest(`[data-bak]`)&&$(!0)}),addEventListener(`pointerup`,()=>$(!1)),addEventListener(`pointercancel`,()=>$(!1)),M.addEventListener(`keydown`,e=>{e.target.closest(`[data-bak]`)&&(e.key===` `||e.key===`Enter`)&&(e.preventDefault(),$(!0))}),M.addEventListener(`keyup`,()=>$(!1)),M.addEventListener(`contextmenu`,e=>{e.target.closest(`[data-bak]`)&&e.preventDefault()}),addEventListener(`hashchange`,ot);var st;if(addEventListener(`resize`,()=>{clearTimeout(st),st=setTimeout(()=>{F()&&P.son?.asama!==`derlenmedi`&&K()},350)}),N.addEventListener(`change`,X),I(`yol.c`),X(),ue.then(e=>{re({veri:e,resim:O(`harita.webp`),dosyalar:c,t:T,sayi:E,sonucMetni:it,sec:(e,t)=>{(function(e,t){z(!0);let n=P.sahne!==`sarnic`;Z(`sarnic`),R(e,t,!0),P.dosya!==e||n?I(e):L(t)?.parentElement.hidden&&I(e,{tum:!0}),K()})(e,t),k(`#kod`).scrollIntoView(),P.kod&&requestAnimationFrame(()=>L(t)?.scrollIntoView({block:`center`}))}});let{gcc:t}=e,n=t.ayni+t.yuvarlama+t.tanimsiz;k(`[data-gcc]`).textContent=T(`Derleyici, programın kendi gcc’siyle sınandı: haritadaki ${E(t.satir)} satır orada da tek tek silindi. Hangi satırsız derlenmeyeceği konusunda ikisi hep aynı kararı verdi. İkisinin de resim çizdiği ${E(n)} satırın ${E(t.ayni)} tanesinde resimler piksel piksel aynı, ${E(t.yuvarlama)} tanesinde piksellerin en çok yüzde biri farklı. Kalan ${E(t.tanimsiz)} satırda C dili sonucu tanımlamıyor; orada her derleyici başka resim çizebilir.`,`The compiler was tested against gcc, which builds the real program: all ${E(t.satir)} lines on the map were deleted there too, one by one. The two always agreed on which lines the program cannot be compiled without. Both drew a picture for ${E(n)} lines: ${E(t.ayni)} match pixel for pixel, ${E(t.yuvarlama)} differ in about 1% of the pixels at most. For the other ${E(t.tanimsiz)}, the C language does not define the result, so every compiler may draw something else.`),F()&&X()}),!ot()){let e=globalThis.requestIdleCallback??(e=>setTimeout(e,600));addEventListener(`load`,()=>e(()=>{F()||G.hazirlan(P.sahne)},{timeout:2500}))}