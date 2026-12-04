import {useState} from 'react';
import {Check, Download, Sparkles} from 'lucide-react';
import {CodeExplorer} from './components/CodeExplorer';
import {MobileSimulator} from './components/MobileSimulator';
import {ALL_FLUTTER_FILES} from './data/flutterFiles';
import {
  HERO_REFILL_IMAGE,
  INITIAL_BOTTLE_SIZES,
  INITIAL_DAILY_OFFERS,
  INITIAL_LOYALTY_VOLUMES_ML,
  INITIAL_PURCHASES,
  INITIAL_REFILL_PRODUCTS,
  INITIAL_SALES,
  type BottleSizeBarcode,
  type DailyOffer,
  type RefillProduct,
  type RefillPurchase,
  type RefillSale,
} from './data/perfumes';
import {triggerZipDownload} from './utils/zipExport';

function LuxuryImage({
  src,
  alt,
  className = '',
}: {
  src: string;
  alt: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#191C28] to-[#12141D] text-[#D4AF37] p-6 text-center ${className}`}
      >
        <Sparkles className="w-8 h-8 mb-2 opacity-80" />
        <span className="text-xs text-[#F8F9FA]/80">{alt}</span>
      </div>
    );
  }

  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}

export default function App() {
  const [products, setProducts] = useState<RefillProduct[]>(INITIAL_REFILL_PRODUCTS);
  const [bottleSizes, setBottleSizes] = useState<BottleSizeBarcode[]>(INITIAL_BOTTLE_SIZES);
  const [offers, setOffers] = useState<DailyOffer[]>(INITIAL_DAILY_OFFERS);
  const [sales, setSales] = useState<RefillSale[]>(INITIAL_SALES);
  const [purchases, setPurchases] = useState<RefillPurchase[]>(INITIAL_PURCHASES);
  const [loyaltyVolumesMl, setLoyaltyVolumesMl] = useState<number[]>(INITIAL_LOYALTY_VOLUMES_ML);
  const loyaltyCount = loyaltyVolumesMl.length;
  const [downloadNotice, setDownloadNotice] = useState(false);

  const handleScanExistingProduct = (
    product: RefillProduct,
    bottleSize: BottleSizeBarcode,
  ): boolean => {
    if (bottleSize.volumeMl < 5 || bottleSize.volumeMl > 200) {
      return false;
    }
    if (product.stockMl < bottleSize.volumeMl) {
      return false;
    }
    setProducts((prev) =>
      prev.map((p) =>
        p.id === product.id
          ? {...p, stockMl: Math.max(0, p.stockMl - bottleSize.volumeMl)}
          : p,
      ),
    );
    const nowMs = Date.now();
    const newSale: RefillSale = {
      id: `sale_${nowMs}`,
      productId: product.id,
      productName: product.name,
      barcode: product.barcode,
      volumeMl: bottleSize.volumeMl,
      bottleSizeBarcode: bottleSize.barcode,
      customerUid: 'cust_karim_dz',
      amountDzd: product.sellingPricePerMlDzd * bottleSize.volumeMl,
      isFreeGift: false,
      timeLabel: 'الآن',
      createdAtMs: nowMs,
    };
    setSales((prev) => [newSale, ...prev]);
    return true;
  };

  const handleAddNewProduct = (newProd: Omit<RefillProduct, 'id'>) => {
    const nowMs = Date.now();
    const created: RefillProduct = {
      ...newProd,
      id: `prod_${nowMs}`,
    };
    setProducts((prev) => [created, ...prev]);
    if (created.stockMl > 0) {
      const initialPurchase: RefillPurchase = {
        id: `pur_${nowMs}`,
        productId: created.id,
        productName: created.name,
        volumeMl: created.stockMl,
        costPerMlDzd: created.costPricePerMlDzd,
        totalCostDzd: created.stockMl * created.costPricePerMlDzd,
        supplierName: 'توريد عطر جديد',
        timeLabel: 'الآن',
        createdAtMs: nowMs,
      };
      setPurchases((prev) => [initialPurchase, ...prev]);
    }
  };

  const handleUpdateProductStockMl = (productId: string, stockMl: number) => {
    const safeMl = Math.max(0, Math.floor(stockMl));
    const existing = products.find((p) => p.id === productId);
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? {...p, stockMl: safeMl} : p)),
    );
    if (existing && safeMl > existing.stockMl) {
      const deltaMl = safeMl - existing.stockMl;
      const nowMs = Date.now();
      const restockPurchase: RefillPurchase = {
        id: `pur_${nowMs}`,
        productId: existing.id,
        productName: existing.name,
        volumeMl: deltaMl,
        costPerMlDzd: existing.costPricePerMlDzd,
        totalCostDzd: deltaMl * existing.costPricePerMlDzd,
        supplierName: 'تعزيز المخزون',
        timeLabel: 'الآن',
        createdAtMs: nowMs,
      };
      setPurchases((prev) => [restockPurchase, ...prev]);
    }
  };

  const handleAddBottleSize = (size: Omit<BottleSizeBarcode, 'id'>) => {
    const created: BottleSizeBarcode = {
      ...size,
      id: `sz_${Date.now()}`,
    };
    setBottleSizes((prev) =>
      [...prev, created].sort((a, b) => a.volumeMl - b.volumeMl),
    );
  };

  const handleIncrementLoyalty = (volumeMl = 30) => {
    const safeVol = Math.max(5, Math.min(200, Math.round(volumeMl)));
    setLoyaltyVolumesMl((prev) => (prev.length < 5 ? [...prev, safeVol] : prev));
  };

  const handleClaimFreeBottle = () => {
    const avgMl =
      loyaltyVolumesMl.length > 0
        ? Math.max(
            5,
            Math.min(
              200,
              Math.round(
                loyaltyVolumesMl.reduce((sum, v) => sum + v, 0) /
                  loyaltyVolumesMl.length,
              ),
            ),
          )
        : 30;
    setLoyaltyVolumesMl([]);
    const nowMs = Date.now();
    const giftSale: RefillSale = {
      id: `gift_${nowMs}`,
      productId: products[0].id,
      productName: `${products[0].name} (مكافأة 5+1 · ${avgMl} ملل)`,
      barcode: products[0].barcode,
      volumeMl: avgMl,
      bottleSizeBarcode: 'GIFT-5PLUS1',
      customerUid: 'cust_karim_dz',
      amountDzd: 0,
      isFreeGift: true,
      timeLabel: 'الآن',
      createdAtMs: nowMs,
    };
    setSales((prev) => [giftSale, ...prev]);
  };

  const handleToggleOffer = (offerId: string) => {
    setOffers((prev) =>
      prev.map((o) => (o.id === offerId ? {...o, isActive: !o.isActive} : o)),
    );
  };

  const handlePublishOffer = (offer: Omit<DailyOffer, 'id'>) => {
    const created: DailyOffer = {
      ...offer,
      id: `offer_${Date.now()}`,
    };
    setOffers((prev) => [created, ...prev]);
  };

  const handleDownloadPart1Zip = () => {
    const zipEntries = ALL_FLUTTER_FILES.map((file) => ({
      path: `perfume_refill_shop/${file.path}`,
      content: file.content,
    }));
    triggerZipDownload(zipEntries, 'perfume_refill_shop_flutter.zip');
    setDownloadNotice(true);
    setTimeout(() => setDownloadNotice(false), 2600);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#12141D] text-[#F8F9FA] flex flex-col">
      {/* Three-Zone Top Bar Contract */}
      <header className="sticky top-0 z-40 bg-[#12141D]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-serif text-2xl font-bold text-[#D4AF37] whitespace-nowrap shrink-0"
          >
            Dose
          </a>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-[#F8F9FA]/80"
          >
            <a href="#offers" className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0">
              العروض اليومية
            </a>
            <a href="#simulator" className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0">
              معاينة التطبيق
            </a>
            <a href="#code" className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0">
              شاشات Flutter
            </a>
            <a href="#roadmap" className="hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0">
              خطة المراحل
            </a>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleDownloadPart1Zip}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold hover:bg-[#c5a02d] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {downloadNotice ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>تم التحميل</span>
                </>
              ) : (
                <>
                  <Download className="w-4 h-4" />
                  <span>تحميل الكود (.zip)</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        {/* Hero */}
        <section className="max-w-7xl mx-auto px-6 pt-12 pb-16 lg:pt-16 lg:pb-24">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <div className="flex items-center gap-2 text-xs text-[#D4AF37] font-semibold">
                <span>محل تعبئة العطور</span>
                <span aria-hidden="true">·</span>
                <span>نظام الولاء 5+1</span>
                <span aria-hidden="true">·</span>
                <span>Flutter &amp; Firebase</span>
              </div>

              <h1 className="font-serif text-4xl sm:text-5xl font-bold text-[#F8F9FA] leading-[1.2] [text-wrap:balance]">
                منصة تعبئة العطور بين التاجر والزبون
              </h1>

              <p className="text-base text-[#A0A5B8] leading-relaxed max-w-xl">
                تطبيق Android متكامل يربط صاحب المحل والموظفين والزبائن عبر تسجيل الدخول بحساب Google، مع ماسح باركود ومكافآت مزدوج، بطاقة ولاء ذهبية 5+1، وحساب موظف مستقل لا يطلع على المداخيل.
              </p>

              <div className="flex flex-wrap items-center gap-4 pt-2">
                <a
                  href="#simulator"
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold hover:bg-[#c5a02d] transition-colors whitespace-nowrap shrink-0"
                >
                  تجربة المحاكي التفاعلي
                </a>
                <a
                  href="#code"
                  className="inline-flex items-center justify-center px-6 py-3.5 rounded-xl border border-[#D4AF37]/50 text-[#F8F9FA] text-sm font-semibold hover:border-[#D4AF37] hover:text-[#D4AF37] transition-colors whitespace-nowrap shrink-0"
                >
                  استعراض ملفات Dart ({ALL_FLUTTER_FILES.length} ملفاً)
                </a>
              </div>

              <div className="grid grid-cols-3 gap-6 pt-6 border-t border-white/10 max-w-lg">
                <div>
                  <p className="text-xl font-bold text-[#D4AF37] tabular-nums">5 + 1</p>
                  <p className="text-xs text-[#A0A5B8] mt-1">قارورة مجانية عبر QR</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-[#F8F9FA] tabular-nums">3 أدوار</p>
                  <p className="text-xs text-[#A0A5B8] mt-1">تاجر · موظف · زبون</p>
                </div>
                <div>
                  <p className="text-xl font-bold text-[#F8F9FA] tabular-nums">DZD</p>
                  <p className="text-xs text-[#A0A5B8] mt-1">مبيعات ومخزون فوري</p>
                </div>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[340px] lg:min-h-[450px] rounded-3xl overflow-hidden border border-white/10 bg-[#191C28]">
                <LuxuryImage
                  src={HERO_REFILL_IMAGE}
                  alt="مختبر تعبئة الزيوت العطرية الفاخرة"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#12141D]/85 via-[#12141D]/20 to-transparent" />
                <div className="absolute bottom-6 right-6 left-6">
                  <p className="text-xs font-semibold text-[#D4AF37]">
                    المشروع مكتمل بنسبة 100%
                  </p>
                  <p className="font-serif text-2xl font-bold text-[#F8F9FA] mt-1">
                    صاحب المحل + الموظف + الزبون + firestore.rules
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Daily Offers & Refill Showcase */}
        <section id="offers" className="border-t border-white/10 bg-[#141722] py-16">
          <div className="max-w-7xl mx-auto px-6 space-y-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold text-[#F8F9FA]">
                العروض اليومية والزيوت المتوفرة (DZD)
              </h2>
              <p className="mt-2 text-sm text-[#A0A5B8]">
                تتحدث مباشرة عند إضافة عرض جديد أو تعديل حالة النشاط من واجهة صاحب المحل داخل المحاكي.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {offers
                .filter((o) => o.isActive)
                .map((offer) => (
                  <article
                    key={offer.id}
                    className="rounded-2xl bg-[#191C28] border border-white/10 overflow-hidden flex flex-col"
                  >
                    <div className="aspect-[4/3] bg-[#202434] overflow-hidden">
                      <LuxuryImage
                        src={offer.imageUrl}
                        alt={offer.title}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-1.5">
                        <p className="text-xs font-semibold text-[#D4AF37]">
                          {offer.scentNotes}
                        </p>
                        <h3 className="text-base font-bold text-[#F8F9FA]">{offer.title}</h3>
                        <p className="text-xs text-[#A0A5B8] leading-relaxed">
                          {offer.description}
                        </p>
                      </div>
                      <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                        <span className="text-base font-bold text-[#D4AF37] tabular-nums">
                          {offer.priceDzd.toLocaleString('en-US')} د.ج
                        </span>
                        <a
                          href="#simulator"
                          className="text-xs font-semibold text-[#F8F9FA] hover:text-[#D4AF37] transition-colors"
                        >
                          معاينة في الهاتف
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
            </div>
          </div>
        </section>

        {/* Interactive Simulator */}
        <section id="simulator" className="border-t border-white/10 py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6">
            <MobileSimulator
              products={products}
              bottleSizes={bottleSizes}
              offers={offers}
              sales={sales}
              purchases={purchases}
              loyaltyCount={loyaltyCount}
              loyaltyVolumesMl={loyaltyVolumesMl}
              onScanExistingProduct={handleScanExistingProduct}
              onAddNewProduct={handleAddNewProduct}
              onUpdateProductStockMl={handleUpdateProductStockMl}
              onAddBottleSize={handleAddBottleSize}
              onIncrementLoyalty={handleIncrementLoyalty}
              onClaimFreeBottle={handleClaimFreeBottle}
              onToggleOffer={handleToggleOffer}
              onPublishOffer={handlePublishOffer}
            />
          </div>
        </section>

        {/* Part 1 Source Code Explorer */}
        <section id="code" className="border-t border-white/10 bg-[#141722] py-16 lg:py-20">
          <div className="max-w-7xl mx-auto px-6 space-y-14">
            <CodeExplorer onDownloadProject={handleDownloadPart1Zip} />

            <div id="roadmap" className="border-t border-white/10 pt-12">
              <h3 className="text-xl font-bold text-[#F8F9FA] mb-6">
                اكتمال جميع وحدات المشروع المعمارية
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="rounded-2xl bg-[#191C28] border border-[#D4AF37]/50 p-6 space-y-2">
                  <p className="text-sm font-bold text-[#D4AF37]">
                    01. النواة والمصادقة عبر Google · مكتمل
                  </p>
                  <p className="text-xs text-[#A0A5B8] leading-relaxed">
                    ملف pubspec.yaml، الثيم الفاخر، نماذج Firestore الأربعة، خدمة GoogleAuthService وتوجيه الأدوار، وملف main.dart مع شاشة الدخول بحساب Google.
                  </p>
                </div>
                <div className="rounded-2xl bg-[#191C28] border border-[#D4AF37]/50 p-6 space-y-2">
                  <p className="text-sm font-bold text-[#D4AF37]">
                    02. واجهة صاحب المحل والموظف · مكتمل
                  </p>
                  <p className="text-xs text-[#A0A5B8] leading-relaxed">
                    لوحة المداخيل وإدارة الموظفين لصاحب المحل، وحساب موظف مستقل للماسح الثنائي ومراقبة المخزون دون الاطلاع على المداخيل أو الأسعار المالية.
                  </p>
                </div>
                <div className="rounded-2xl bg-[#191C28] border border-[#D4AF37]/50 p-6 space-y-2">
                  <p className="text-sm font-bold text-[#D4AF37]">
                    03. واجهة الزبون وقواعد الأمان · مكتمل
                  </p>
                  <p className="text-xs text-[#A0A5B8] leading-relaxed">
                    البطاقة الرقمية الذهبية qr_flutter ومتتبع القارورات 5+1، العروض اليومية الحية، سجل المشتريات، وقواعد أمان firestore.rules الإنتاجية.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/10 bg-[#12141D] py-8">
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#A0A5B8]">
          <div className="flex items-center gap-3">
            <span className="font-serif text-base font-bold text-[#D4AF37]">Dose</span>
            <span aria-hidden="true">·</span>
            <span>نظام محل تعبئة العطور بـ Flutter و Firebase</span>
          </div>
          <div className="flex items-center gap-5">
            <a href="#offers" className="hover:text-[#F8F9FA] transition-colors">
              العروض
            </a>
            <a href="#simulator" className="hover:text-[#F8F9FA] transition-colors">
              المحاكي
            </a>
            <a href="#code" className="hover:text-[#F8F9FA] transition-colors">
              الشفرة المصدرية
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
}
