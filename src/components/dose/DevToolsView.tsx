import { useState } from 'react';
import { ArrowRight, Check, Download } from 'lucide-react';
import { ALL_FLUTTER_FILES } from '../../data/flutterFiles';
import {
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
} from '../../data/perfumes';
import { triggerZipDownload } from '../../utils/zipExport';
import { CodeExplorer } from '../CodeExplorer';
import { MobileSimulator } from '../MobileSimulator';

interface DevToolsViewProps {
  onBack: () => void;
}

export function DevToolsView({ onBack }: DevToolsViewProps) {
  const [products, setProducts] = useState<RefillProduct[]>(INITIAL_REFILL_PRODUCTS);
  const [bottleSizes, setBottleSizes] = useState<BottleSizeBarcode[]>(INITIAL_BOTTLE_SIZES);
  const [offers, setOffers] = useState<DailyOffer[]>(INITIAL_DAILY_OFFERS);
  const [sales, setSales] = useState<RefillSale[]>(INITIAL_SALES);
  const [purchases, setPurchases] = useState<RefillPurchase[]>(INITIAL_PURCHASES);
  const [loyaltyVolumesMl, setLoyaltyVolumesMl] = useState<number[]>(INITIAL_LOYALTY_VOLUMES_ML);
  const [downloadNotice, setDownloadNotice] = useState(false);

  const handleDownloadZip = () => {
    const zipEntries = ALL_FLUTTER_FILES.map((file) => ({
      path: `perfume_refill_shop/${file.path}`,
      content: file.content,
    }));
    triggerZipDownload(zipEntries, 'dose_flutter_project.zip');
    setDownloadNotice(true);
    setTimeout(() => setDownloadNotice(false), 2600);
  };

  return (
    <div dir="rtl" className="min-h-screen bg-[#12141D] text-[#F8F9FA]">
      <header className="sticky top-0 z-40 bg-[#12141D]/90 backdrop-blur-md border-b border-white/10">
        <div className="max-w-7xl mx-auto px-5 h-16 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-xl border border-white/15 text-xs font-bold hover:border-[#D4AF37] hover:text-[#D4AF37] cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة إلى تطبيق DOSE</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadZip}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
          >
            {downloadNotice ? <Check className="w-4 h-4" /> : <Download className="w-4 h-4" />}
            <span>{downloadNotice ? 'تم التحميل' : 'تحميل كود Flutter (.zip)'}</span>
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-5 py-10 space-y-16">
        <CodeExplorer onDownloadProject={handleDownloadZip} />

        <div className="border-t border-white/10 pt-12">
          <h2 className="text-xl font-bold mb-6">المحاكي التفاعلي المرجعي</h2>
          <MobileSimulator
            products={products}
            bottleSizes={bottleSizes}
            offers={offers}
            sales={sales}
            purchases={purchases}
            loyaltyCount={loyaltyVolumesMl.length}
            loyaltyVolumesMl={loyaltyVolumesMl}
            onScanExistingProduct={(product, size) => {
              if (size.volumeMl < 5 || size.volumeMl > 200 || product.stockMl < size.volumeMl) return false;
              setProducts((prev) => prev.map((p) => (p.id === product.id ? { ...p, stockMl: p.stockMl - size.volumeMl } : p)));
              const nowMs = Date.now();
              setSales((prev) => [
                {
                  id: `sale_${nowMs}`,
                  productId: product.id,
                  productName: product.name,
                  barcode: product.barcode,
                  volumeMl: size.volumeMl,
                  bottleSizeBarcode: size.barcode,
                  customerUid: 'cust_karim_dz',
                  amountDzd: product.sellingPricePerMlDzd * size.volumeMl,
                  isFreeGift: false,
                  timeLabel: 'الآن',
                  createdAtMs: nowMs,
                },
                ...prev,
              ]);
              return true;
            }}
            onAddNewProduct={(newProd) => {
              const nowMs = Date.now();
              const created: RefillProduct = { ...newProd, id: `prod_${nowMs}` };
              setProducts((prev) => [created, ...prev]);
              if (created.stockMl > 0) {
                setPurchases((prev) => [
                  {
                    id: `pur_${nowMs}`,
                    productId: created.id,
                    productName: created.name,
                    volumeMl: created.stockMl,
                    costPerMlDzd: created.costPricePerMlDzd,
                    totalCostDzd: created.stockMl * created.costPricePerMlDzd,
                    supplierName: 'توريد جديد',
                    timeLabel: 'الآن',
                    createdAtMs: nowMs,
                  },
                  ...prev,
                ]);
              }
            }}
            onUpdateProductStockMl={(id, stockMl) => {
              setProducts((prev) => prev.map((p) => (p.id === id ? { ...p, stockMl: Math.max(0, Math.floor(stockMl)) } : p)));
            }}
            onAddBottleSize={(s) => setBottleSizes((prev) => [...prev, { ...s, id: `sz_${Date.now()}` }])}
            onIncrementLoyalty={(v = 30) => setLoyaltyVolumesMl((prev) => (prev.length < 5 ? [...prev, v] : prev))}
            onClaimFreeBottle={() => setLoyaltyVolumesMl([])}
            onToggleOffer={(id) => setOffers((prev) => prev.map((o) => (o.id === id ? { ...o, isActive: !o.isActive } : o)))}
            onPublishOffer={(o) => setOffers((prev) => [{ ...o, id: `offer_${Date.now()}` }, ...prev])}
          />
        </div>
      </main>
    </div>
  );
}
