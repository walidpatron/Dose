import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  QrCode,
  ScanBarcode,
  Search,
  X,
} from 'lucide-react';
import type { BottleSizeDoc, ProductDoc } from '../../types/dose';
import { CameraQrScanner } from '../qr/CameraQrScanner';

const DEFAULT_SIZES_ML = [5, 10, 15, 20, 30, 50, 100, 150, 200];

interface PosSalePanelProps {
  storeTitle: string;
  products: ProductDoc[];
  bottleSizes: BottleSizeDoc[];
  verifying?: boolean;
  onScanCustomerQr: (
    rawQr: string,
    draftSale: { productId: string; volumeMl: number },
  ) => void;
}

export function PosSalePanel({
  storeTitle,
  products,
  bottleSizes,
  verifying = false,
  onScanCustomerQr,
}: PosSalePanelProps) {
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedVolumeMl, setSelectedVolumeMl] = useState<number>(30);
  const [customVolumeInput, setCustomVolumeInput] = useState<string>('30');
  const [barcodeInput, setBarcodeInput] = useState<string>('');
  const [barcodeFeedback, setBarcodeFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [activeScanner, setActiveScanner] = useState<'BARCODE' | 'QR' | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId) ?? null;
  const availableSizes =
    bottleSizes.length > 0
      ? bottleSizes.map((s) => s.volumeMl)
      : DEFAULT_SIZES_ML;

  const setVolumeClamped = (val: number) => {
    const safe = Math.max(5, Math.min(200, Math.round(val)));
    setSelectedVolumeMl(safe);
    setCustomVolumeInput(String(safe));
  };

  const queryText = barcodeInput.trim();
  const normalizedQuery = queryText.toLowerCase();

  const matchingProducts = useMemo(() => {
    if (!normalizedQuery) return [];
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(normalizedQuery) ||
        (p.scentNotes ?? '').toLowerCase().includes(normalizedQuery) ||
        p.barcode.toLowerCase().includes(normalizedQuery),
    );
  }, [products, normalizedQuery]);

  const matchingSizes = useMemo(() => {
    if (!normalizedQuery) return [];
    return bottleSizes.filter(
      (s) =>
        s.barcode.toLowerCase().includes(normalizedQuery) ||
        `${s.volumeMl}`.includes(normalizedQuery) ||
        s.labelAr.toLowerCase().includes(normalizedQuery),
    );
  }, [bottleSizes, normalizedQuery]);

  const selectProduct = (prod: ProductDoc) => {
    setSelectedProductId(prod.id);
    setBarcodeInput('');
    setBarcodeFeedback({
      type: 'ok',
      text: `تم اختيار العطر: ${prod.name} (متاح: ${prod.stockMl} ملل)`,
    });
  };

  const applySearchOrBarcode = (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;
    const lower = code.toLowerCase();
    const upper = code.toUpperCase();

    const exactProductBarcode = products.find(
      (p) => p.barcode.trim().toUpperCase() === upper,
    );
    if (exactProductBarcode) {
      selectProduct(exactProductBarcode);
      return;
    }

    const exactSizeBarcode = bottleSizes.find(
      (s) => s.barcode.trim().toUpperCase() === upper,
    );
    if (exactSizeBarcode) {
      setVolumeClamped(exactSizeBarcode.volumeMl);
      setBarcodeInput('');
      setBarcodeFeedback({
        type: 'ok',
        text: `تم اختيار حجم القارورة: ${exactSizeBarcode.volumeMl} ملل`,
      });
      return;
    }

    const exactProductName = products.find(
      (p) => p.name.trim().toLowerCase() === lower,
    );
    if (exactProductName) {
      selectProduct(exactProductName);
      return;
    }

    const partialProducts = products.filter(
      (p) =>
        p.name.toLowerCase().includes(lower) ||
        (p.scentNotes ?? '').toLowerCase().includes(lower) ||
        p.barcode.toLowerCase().includes(lower),
    );
    if (partialProducts.length === 1) {
      selectProduct(partialProducts[0]);
      return;
    }
    if (partialProducts.length > 1) {
      setBarcodeFeedback({
        type: 'ok',
        text: `تم العثور على ${partialProducts.length} عطور مطابقة — اختر العطر من القائمة أدناه.`,
      });
      return;
    }

    setBarcodeFeedback({
      type: 'err',
      text: `لم يتم العثور على عطر أو باركود مطابق: ${code}`,
    });
  };

  const handleBarcodeFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    applySearchOrBarcode(barcodeInput);
  };

  if (activeScanner === 'BARCODE') {
    return (
      <CameraQrScanner
        title="مسح باركود العطر أو حجم القارورة"
        placeholder="أدخل باركود العطر أو الحجم يدوياً..."
        submitLabel="تحديد"
        scanMode="barcode"
        autoStart={false}
        onScan={(code) => {
          setActiveScanner(null);
          applySearchOrBarcode(code);
        }}
        onClose={() => setActiveScanner(null)}
      />
    );
  }

  if (activeScanner === 'QR') {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 px-4 py-3 text-xs flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Droplets className="w-4 h-4 text-[#D4AF37] shrink-0" />
            <span className="truncate font-bold text-slate-900 dark:text-[#F8F9FA]">
              {selectedProduct ? selectedProduct.name : 'بدون تحديد عطر'}
            </span>
          </div>
          <span className="font-bold text-[#D4AF37] tabular-nums shrink-0">
            الحجم: {selectedVolumeMl} ملل
          </span>
        </div>
        <CameraQrScanner
          title="مسح QR بطاقة الزبون"
          placeholder="أدخل رمز بطاقة الزبون يدوياً..."
          submitLabel="تحقّق"
          scanMode="qr"
          autoStart={false}
          onScan={(rawQr) => {
            setActiveScanner(null);
            onScanCustomerQr(rawQr, {
              productId: selectedProductId,
              volumeMl: selectedVolumeMl,
            });
          }}
          onClose={() => setActiveScanner(null)}
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Step 1: Perfume selection via Barcode (scan or manual) or dropdown */}
      <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <ScanBarcode className="w-5 h-5 text-[#D4AF37]" />
            <div>
              <h2 className="text-sm font-bold text-slate-900 dark:text-[#F8F9FA]">
                1. اختيار العطر المباع بالاسم أو الباركود
              </h2>
              <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                {storeTitle} — ابحث باسم العطر أو امسح/أدخل الباركود
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              setBarcodeFeedback(null);
              setActiveScanner('BARCODE');
            }}
            className="shrink-0 min-h-[40px] px-3.5 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#D4AF37]/20"
          >
            <ScanBarcode className="w-4 h-4" />
            <span>مسح</span>
          </button>
        </div>

        <div className="space-y-2">
          <form onSubmit={handleBarcodeFormSubmit} className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type="text"
                dir="auto"
                value={barcodeInput}
                onChange={(e) => {
                  setBarcodeInput(e.target.value);
                  if (barcodeFeedback) setBarcodeFeedback(null);
                }}
                placeholder="ابحث باسم العطر أو الباركود..."
                className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 pl-9 text-xs text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
              />
              {barcodeInput && (
                <button
                  type="button"
                  onClick={() => setBarcodeInput('')}
                  aria-label="مسح البحث"
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-slate-900 dark:bg-[#202434] border border-white/10 text-white dark:text-[#D4AF37] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <Search className="w-3.5 h-3.5" />
              <span>بحث</span>
            </button>
          </form>

          {normalizedQuery && (
            <div className="rounded-2xl border border-[#D4AF37]/30 bg-slate-50 dark:bg-[#12141D] divide-y divide-slate-200/70 dark:divide-white/5 max-h-56 overflow-y-auto">
              {matchingProducts.length === 0 && matchingSizes.length === 0 ? (
                <p className="px-3.5 py-3 text-xs text-slate-500 dark:text-[#A0A5B8] text-center">
                  لا توجد نتائج مطابقة لـ "{queryText}"
                </p>
              ) : (
                <>
                  {matchingProducts.map((p) => {
                    const isSelected = p.id === selectedProductId;
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => selectProduct(p)}
                        className={`w-full px-3.5 py-2.5 text-start flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-[#D4AF37]/15'
                            : 'hover:bg-slate-200/60 dark:hover:bg-white/5'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 dark:text-[#F8F9FA] truncate">
                            {p.name}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] font-mono truncate">
                            {p.barcode}
                            {p.scentNotes ? ` · ${p.scentNotes}` : ''}
                          </p>
                        </div>
                        <span className="shrink-0 text-[11px] font-bold text-[#D4AF37] tabular-nums">
                          {p.stockMl} ملل
                        </span>
                      </button>
                    );
                  })}
                  {matchingSizes.map((sz) => (
                    <button
                      key={sz.id}
                      type="button"
                      onClick={() => {
                        setVolumeClamped(sz.volumeMl);
                        setBarcodeInput('');
                        setBarcodeFeedback({
                          type: 'ok',
                          text: `تم اختيار حجم القارورة: ${sz.volumeMl} ملل`,
                        });
                      }}
                      className="w-full px-3.5 py-2.5 text-start flex items-center justify-between gap-3 hover:bg-slate-200/60 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 dark:text-[#F8F9FA] truncate">
                          {sz.labelAr}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] font-mono">
                          {sz.barcode}
                        </p>
                      </div>
                      <span className="shrink-0 text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                        حجم قارورة
                      </span>
                    </button>
                  ))}
                </>
              )}
            </div>
          )}
        </div>

        {barcodeFeedback && (
          <div
            className={`rounded-xl px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 ${
              barcodeFeedback.type === 'ok'
                ? 'bg-emerald-500/10 border border-emerald-500/25 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/10 border border-rose-500/25 text-rose-600 dark:text-rose-300'
            }`}
          >
            <span className="inline-flex items-center gap-1.5">
              {barcodeFeedback.type === 'ok' && <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />}
              <span>{barcodeFeedback.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setBarcodeFeedback(null)}
              aria-label="إخفاء"
              className="opacity-70 hover:opacity-100 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {products.length > 0 && (
          <select
            value={selectedProductId}
            onChange={(e) => {
              setSelectedProductId(e.target.value);
              setBarcodeFeedback(null);
            }}
            className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs text-slate-900 dark:text-[#F8F9FA] focus:outline-none focus:border-[#D4AF37]"
          >
            <option value="">أو اختر العطر مباشرة من القائمة (اختياري)</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.barcode} (متاح: {p.stockMl} ملل)
              </option>
            ))}
          </select>
        )}

        {selectedProduct && (
          <div className="rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="font-bold text-slate-900 dark:text-[#F8F9FA] truncate">
                {selectedProduct.name}
              </p>
              <p className="text-[11px] font-mono text-slate-600 dark:text-[#A0A5B8]">
                {selectedProduct.barcode} · متاح: {selectedProduct.stockMl} ملل
              </p>
            </div>
            <button
              type="button"
              onClick={() => setSelectedProductId('')}
              className="text-slate-500 hover:text-rose-500 p-1 cursor-pointer shrink-0"
              aria-label="إزالة العطر المحدد"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* Step 2: Bottle Size Selection */}
      <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 dark:text-[#F8F9FA]">
            2. حجم القارورة المباعة (5 – 200 ملل)
          </h2>
          <span className="text-xs font-bold text-[#D4AF37] tabular-nums">
            {selectedVolumeMl} ملل
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {availableSizes.map((ml) => (
            <button
              key={ml}
              type="button"
              onClick={() => setVolumeClamped(ml)}
              className={`min-h-[40px] px-3.5 rounded-xl text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                selectedVolumeMl === ml
                  ? 'bg-[#D4AF37] text-[#12141D]'
                  : 'bg-slate-100 dark:bg-[#12141D] text-slate-700 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10 hover:border-[#D4AF37]/40'
              }`}
            >
              {ml} ملل
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 pt-1">
          <label className="text-xs text-slate-500 dark:text-[#A0A5B8] shrink-0">
            حجم مخصص (ملل):
          </label>
          <input
            type="number"
            min={5}
            max={200}
            value={customVolumeInput}
            onChange={(e) => {
              setCustomVolumeInput(e.target.value);
              const parsed = Number(e.target.value);
              if (!Number.isNaN(parsed) && parsed >= 5 && parsed <= 200) {
                setSelectedVolumeMl(Math.round(parsed));
              }
            }}
            onBlur={() => setVolumeClamped(Number(customVolumeInput) || 30)}
            className="w-24 min-h-[38px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs font-bold tabular-nums text-center focus:outline-none focus:border-[#D4AF37]"
          />
          {(() => {
            const matched = bottleSizes.find((s) => s.volumeMl === selectedVolumeMl);
            const conc = Math.max(1, Math.min(100, Number(matched?.concentrationPercent ?? 100)));
            const deduct = Math.max(1, Math.min(selectedVolumeMl, Math.round((selectedVolumeMl * conc) / 100)));
            return (
              <span className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                مركز {conc}% · خصم: <strong className="text-[#D4AF37] tabular-nums">{deduct} ملل</strong>
              </span>
            );
          })()}
        </div>
      </div>

      {/* Step 3: Scan Customer QR to Commit Sale */}
      <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-bold text-slate-900 dark:text-[#F8F9FA]">
            3. تسجيل البيع لدى الزبون
          </span>
          <span className="text-slate-500 dark:text-[#A0A5B8] truncate max-w-[60%]">
            {selectedProduct ? `${selectedProduct.name} · ${selectedVolumeMl} ملل` : `قارورة ${selectedVolumeMl} ملل`}
          </span>
        </div>
        <button
          type="button"
          disabled={verifying}
          onClick={() => setActiveScanner('QR')}
          className="w-full min-h-[58px] rounded-2xl bg-[#D4AF37] text-[#12141D] text-sm sm:text-base font-bold hover:bg-[#c5a02d] disabled:opacity-60 transition-colors flex items-center justify-center gap-2.5 cursor-pointer shadow-lg shadow-[#D4AF37]/20"
        >
          <QrCode className="w-6 h-6" />
          <span>
            {verifying ? 'جاري التحقق من البطاقة...' : 'مسح QR بطاقة الزبون لتسجيل البيع'}
          </span>
        </button>
      </div>
    </div>
  );
}
