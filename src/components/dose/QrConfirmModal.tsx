import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  Gift,
  Loader2,
  ScanBarcode,
  Search,
  ShieldCheck,
  X,
} from 'lucide-react';
import { generateIdempotencyKey } from '../../lib/crypto';
import {
  commitLoyaltyPurchaseAtomic,
  commitRewardRedemptionAtomic,
} from '../../lib/doseService';
import type {
  BottleSizeDoc,
  ProductDoc,
  UserProfile,
  VerifiedQrPayload,
} from '../../types/dose';
import { CameraQrScanner } from '../qr/CameraQrScanner';

interface QrConfirmModalProps {
  payload: VerifiedQrPayload;
  staffProfile: UserProfile;
  products: ProductDoc[];
  bottleSizes: BottleSizeDoc[];
  initialProductId?: string;
  initialVolumeMl?: number;
  canSell?: boolean;
  canRedeem?: boolean;
  onSuccess: (message: string) => void;
  onCancel: () => void;
}

export function QrConfirmModal({
  payload,
  staffProfile,
  products,
  bottleSizes,
  initialProductId = '',
  initialVolumeMl = 30,
  canSell = true,
  canRedeem = true,
  onSuccess,
  onCancel,
}: QrConfirmModalProps) {
  // Generate ONE idempotency key per modal session so double-taps / retries cannot duplicate!
  const [purchaseKey] = useState(() => generateIdempotencyKey('pur'));
  const [redeemKey] = useState(() => generateIdempotencyKey('rdm'));
  const [selectedProductId, setSelectedProductId] = useState<string>(initialProductId);
  const [selectedVolumeMl, setSelectedVolumeMl] = useState<number>(
    Math.max(5, Math.min(200, Math.round(initialVolumeMl || 30))),
  );
  const [barcodeInput, setBarcodeInput] = useState('');
  const [barcodeMsg, setBarcodeMsg] = useState<string | null>(null);
  const [scanningBarcode, setScanningBarcode] = useState(false);
  const [busy, setBusy] = useState<'PURCHASE' | 'REDEEM' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const matchedSize = bottleSizes.find((s) => s.volumeMl === selectedVolumeMl);
  const concentrationPercent = Math.max(
    1,
    Math.min(100, Number(matchedSize?.concentrationPercent ?? 100)),
  );
  const deductedOilMl = Math.max(
    1,
    Math.min(
      selectedVolumeMl,
      Math.round((selectedVolumeMl * concentrationPercent) / 100),
    ),
  );
  const sizeSellingPriceDzd =
    matchedSize?.sellingPriceDzd !== undefined ? Number(matchedSize.sellingPriceDzd) : undefined;
  const target = payload.store.loyaltyRequiredPurchases || 5;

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
    setBarcodeMsg(`تم تحديد العطر: ${prod.name} (متاح: ${prod.stockMl} ملل)`);
  };

  const applyBarcode = (raw: string) => {
    const code = raw.trim();
    if (!code) return;
    const lower = code.toLowerCase();
    const upper = code.toUpperCase();

    const matchedProd = products.find((p) => p.barcode.trim().toUpperCase() === upper);
    if (matchedProd) {
      selectProduct(matchedProd);
      return;
    }
    const matchedSz = bottleSizes.find((s) => s.barcode.trim().toUpperCase() === upper);
    if (matchedSz) {
      setSelectedVolumeMl(matchedSz.volumeMl);
      setBarcodeInput('');
      setBarcodeMsg(`تم تحديد الحجم: ${matchedSz.volumeMl} ملل`);
      return;
    }
    const exactNameProd = products.find((p) => p.name.trim().toLowerCase() === lower);
    if (exactNameProd) {
      selectProduct(exactNameProd);
      return;
    }
    const partialProds = products.filter(
      (p) =>
        p.name.toLowerCase().includes(lower) ||
        (p.scentNotes ?? '').toLowerCase().includes(lower) ||
        p.barcode.toLowerCase().includes(lower),
    );
    if (partialProds.length === 1) {
      selectProduct(partialProds[0]);
      return;
    }
    if (partialProds.length > 1) {
      setBarcodeMsg(`تم العثور على ${partialProds.length} عطور مطابقة — اختر العطر من القائمة أدناه.`);
      return;
    }
    setBarcodeMsg(`لم يتم العثور على عطر أو باركود مطابق: ${code}`);
  };

  const translateErr = (err: unknown): string => {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg === 'DUPLICATE_TRANSACTION') return 'تم تنفيذ هذه العملية مسبقاً (حماية منع التكرار).';
    if (msg === 'INSUFFICIENT_STOCK') return 'المخزون المتاح بالملل غير كافٍ لهذا الحجم.';
    if (msg === 'NO_REWARD_AVAILABLE') return 'لا توجد مكافأة متاحة للاستبدال على هذه البطاقة.';
    if (msg === 'CARD_SUSPENDED') return 'بطاقة الزبون موقوفة حالياً.';
    if (msg === 'STORE_INACTIVE') return 'هذا المحل غير مفعّل.';
    return msg;
  };

  const handleConfirmPurchase = async () => {
    if (busy) return;
    setBusy('PURCHASE');
    setErrorMsg(null);
    try {
      const result = await commitLoyaltyPurchaseAtomic({
        storeId: payload.store.storeId,
        customerUid: payload.card.customerUid,
        staffProfile,
        idempotencyKey: purchaseKey,
        productId: selectedProduct?.id,
        productName: selectedProduct?.name,
        volumeMl: selectedVolumeMl,
        bottleSizeBarcode: matchedSize?.barcode,
        salePriceDzd: sizeSellingPriceDzd,
        concentrationPercent,
      });
      const detail = selectedProduct
        ? `${selectedProduct.name} (${selectedVolumeMl} ملل · خصم ${result.deductedOilMl ?? deductedOilMl} ملل مركز)`
        : `${selectedVolumeMl} ملل`;
      if (result.rewardUnlocked) {
        onSuccess(
          `تم تسجيل بيع ${detail} بنجاح! أكمل ${payload.card.fullName} الدورة واستحق مكافأة مجانية (${payload.averageVolumeMl} ملل مقترح).`,
        );
      } else {
        onSuccess(
          `تم تسجيل بيع ${detail} لـ ${payload.card.fullName} (${result.tx.eligibleAfter}/${target}).`,
        );
      }
    } catch (err) {
      setErrorMsg(translateErr(err));
      setBusy(null);
    }
  };

  const handleConfirmRedeem = async () => {
    if (busy) return;
    setBusy('REDEEM');
    setErrorMsg(null);
    try {
      await commitRewardRedemptionAtomic({
        storeId: payload.store.storeId,
        customerUid: payload.card.customerUid,
        staffProfile,
        idempotencyKey: redeemKey,
        volumeMl: payload.averageVolumeMl,
      });
      onSuccess(
        `تم تسليم المكافأة المجانية لـ ${payload.card.fullName} (${payload.averageVolumeMl} ملل) وبدء دورة جديدة.`,
      );
    } catch (err) {
      setErrorMsg(translateErr(err));
      setBusy(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4">
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto text-slate-900 dark:text-[#F8F9FA]">
        {scanningBarcode ? (
          <CameraQrScanner
            title="مسح باركود العطر أو الحجم"
            placeholder="أدخل الباركود يدوياً..."
            submitLabel="تحديد"
            scanMode="barcode"
            onScan={(code) => {
              setScanningBarcode(false);
              applyBarcode(code);
            }}
            onClose={() => setScanningBarcode(false)}
          />
        ) : (
          <>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {payload.card.photoUrl ? (
                  <img
                    src={payload.card.photoUrl}
                    alt={payload.card.fullName}
                    referrerPolicy="no-referrer"
                    className="w-12 h-12 rounded-2xl object-cover border border-[#D4AF37]/40 shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center shrink-0">
                    <Award className="w-6 h-6" />
                  </div>
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#D4AF37] flex items-center gap-1">
                    <ShieldCheck className="w-3.5 h-3.5" /> تم التحقق من البطاقة
                  </p>
                  <h3 className="text-base font-bold truncate">{payload.card.fullName}</h3>
                  <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] font-mono">
                    {payload.card.shortCardId} · {payload.store.name}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="إغلاق"
                className="min-w-[40px] min-h-[40px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Status Grid */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3">
                <p className="text-lg font-bold text-[#D4AF37] tabular-nums">
                  {payload.card.eligiblePurchases}/{target}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8]">المشتريات الحالية</p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3">
                <p className="text-lg font-bold tabular-nums">{payload.remainingForReward}</p>
                <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8]">المتبقي للهدية</p>
              </div>
              <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3">
                <p className="text-lg font-bold text-emerald-500 tabular-nums">
                  {payload.card.rewardsAvailable}
                </p>
                <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8]">مكافآت متاحة</p>
              </div>
            </div>

            {/* Average free bottle volume calculation (5+1) */}
            <div className="rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 p-3.5 text-xs space-y-1">
              <p className="font-bold text-[#D4AF37]">حساب القارورة الـ {target + 1} المجانية (معدل الأحجام)</p>
              <p className="text-slate-700 dark:text-[#F8F9FA]/90">
                متوسط حجم القارورات ({payload.card.loyaltyBottleVolumesMl.length || 0} مسجلة):{' '}
                <strong className="tabular-nums">{payload.averageVolumeMl} ملل</strong>
              </p>
            </div>

            {/* Quick Barcode Scan / Manual Entry inside Confirm Modal */}
            <div className="space-y-3 pt-1">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                    بحث باسم العطر أو مسح/إدخال الباركود
                  </label>
                  <button
                    type="button"
                    onClick={() => setScanningBarcode(true)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-[11px] font-bold cursor-pointer"
                  >
                    <ScanBarcode className="w-3.5 h-3.5" />
                    <span>مسح الباركود</span>
                  </button>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <input
                      type="text"
                      dir="auto"
                      value={barcodeInput}
                      onChange={(e) => {
                        setBarcodeInput(e.target.value);
                        if (barcodeMsg) setBarcodeMsg(null);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          applyBarcode(barcodeInput);
                        }
                      }}
                      placeholder="ابحث باسم العطر أو الباركود..."
                      className="w-full min-h-[40px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 pl-8 text-xs focus:outline-none focus:border-[#D4AF37]"
                    />
                    {barcodeInput && (
                      <button
                        type="button"
                        onClick={() => setBarcodeInput('')}
                        aria-label="مسح البحث"
                        className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-white cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => applyBarcode(barcodeInput)}
                    className="min-h-[40px] px-3 rounded-xl bg-slate-900 dark:bg-[#202434] border border-white/10 text-white dark:text-[#D4AF37] text-xs font-bold inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Search className="w-3.5 h-3.5" />
                    <span>بحث</span>
                  </button>
                </div>
                {normalizedQuery && (
                  <div className="rounded-xl border border-[#D4AF37]/30 bg-slate-50 dark:bg-[#12141D] divide-y divide-slate-200/70 dark:divide-white/5 max-h-48 overflow-y-auto">
                    {matchingProducts.length === 0 && matchingSizes.length === 0 ? (
                      <p className="px-3 py-2.5 text-xs text-slate-500 dark:text-[#A0A5B8] text-center">
                        لا توجد نتائج مطابقة لـ "{queryText}"
                      </p>
                    ) : (
                      <>
                        {matchingProducts.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => selectProduct(p)}
                            className={`w-full px-3 py-2 text-start flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              p.id === selectedProductId
                                ? 'bg-[#D4AF37]/15'
                                : 'hover:bg-slate-200/60 dark:hover:bg-white/5'
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{p.name}</p>
                              <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8] font-mono truncate">
                                {p.barcode}
                                {p.scentNotes ? ` · ${p.scentNotes}` : ''}
                              </p>
                            </div>
                            <span className="shrink-0 text-[11px] font-bold text-[#D4AF37] tabular-nums">
                              {p.stockMl} ملل
                            </span>
                          </button>
                        ))}
                        {matchingSizes.map((sz) => (
                          <button
                            key={sz.id}
                            type="button"
                            onClick={() => {
                              setSelectedVolumeMl(sz.volumeMl);
                              setBarcodeInput('');
                              setBarcodeMsg(`تم تحديد الحجم: ${sz.volumeMl} ملل`);
                            }}
                            className="w-full px-3 py-2 text-start flex items-center justify-between gap-2 hover:bg-slate-200/60 dark:hover:bg-white/5 transition-colors cursor-pointer"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold truncate">{sz.labelAr}</p>
                              <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8] font-mono">
                                {sz.barcode}
                              </p>
                            </div>
                            <span className="shrink-0 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                              حجم قارورة
                            </span>
                          </button>
                        ))}
                      </>
                    )}
                  </div>
                )}
                {barcodeMsg && (
                  <p className="text-[11px] font-semibold text-[#D4AF37]">{barcodeMsg}</p>
                )}
              </div>

              {products.length > 0 && (
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                    العطر المباع (سيُحفظ في سجل الزبون ويُخصم من المخزون)
                  </label>
                  <select
                    value={selectedProductId}
                    onChange={(e) => setSelectedProductId(e.target.value)}
                    className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs focus:outline-none focus:border-[#D4AF37]"
                  >
                    <option value="">بدون تحديد عطر معيّن</option>
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} — {p.barcode} (متاح: {p.stockMl} ملل)
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                  حجم القارورة المباعة (5 ملل – 200 ملل)
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {(bottleSizes.length > 0
                    ? bottleSizes.map((s) => s.volumeMl)
                    : [5, 10, 15, 20, 30, 50, 100, 150, 200]
                  ).map((ml) => (
                    <button
                      key={ml}
                      type="button"
                      onClick={() => setSelectedVolumeMl(ml)}
                      className={`min-h-[38px] px-3 rounded-xl text-xs font-bold tabular-nums cursor-pointer ${
                        selectedVolumeMl === ml
                          ? 'bg-[#D4AF37] text-[#12141D]'
                          : 'bg-slate-100 dark:bg-[#12141D] text-slate-700 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10'
                      }`}
                    >
                      {ml} ملل
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/25 px-3 py-2 text-xs text-emerald-700 dark:text-emerald-300 space-y-0.5 font-semibold">
              <p>
                {selectedProduct
                  ? `سيُسجّل للزبون: ${selectedProduct.name} · حجم القارورة: ${selectedVolumeMl} ملل`
                  : `حجم القارورة المختار: ${selectedVolumeMl} ملل`}
              </p>
              <p className="text-[11px] opacity-90">
                نسبة مركز العطر: {concentrationPercent}% · يُخصم من المخزون:{' '}
                <strong className="tabular-nums">{deductedOilMl} ملل</strong>
                {staffProfile.role === 'MERCHANT' && sizeSellingPriceDzd !== undefined
                  ? ` · سعر البيع: ${sizeSellingPriceDzd.toLocaleString('en-US')} د.ج`
                  : ''}
              </p>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] text-center">
              لا تتم إضافة أي نقطة بمجرد المسح. الضغط على تأكيد ينفذ معاملة ذرّية باسم:{' '}
              <strong className="text-slate-900 dark:text-[#F8F9FA]">{staffProfile.fullName}</strong>
            </p>

            {errorMsg && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/25 p-3 text-xs text-rose-600 dark:text-rose-300 font-semibold">
                {errorMsg}
              </div>
            )}

            <div className="space-y-2.5">
              {canSell && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleConfirmPurchase()}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-[#D4AF37] text-[#12141D] text-sm font-bold hover:bg-[#c5a02d] disabled:opacity-60 cursor-pointer"
                >
                  {busy === 'PURCHASE' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4" />
                  )}
                  <span>
                    تأكيد تسجيل البيع ({selectedProduct ? `${selectedProduct.name} · ` : ''}
                    {selectedVolumeMl} ملل)
                  </span>
                </button>
              )}

              {canRedeem && payload.card.rewardsAvailable > 0 && (
                <button
                  type="button"
                  disabled={busy !== null}
                  onClick={() => void handleConfirmRedeem()}
                  className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-600 text-white text-sm font-bold hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
                >
                  {busy === 'REDEEM' ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Gift className="w-4 h-4" />
                  )}
                  <span>استبدال مكافأة مجانية ({payload.averageVolumeMl} ملل)</span>
                </button>
              )}

              <button
                type="button"
                disabled={busy !== null}
                onClick={onCancel}
                className="w-full min-h-[44px] rounded-2xl border border-slate-200 dark:border-white/15 text-slate-700 dark:text-[#A0A5B8] text-sm font-semibold cursor-pointer"
              >
                إلغاء العملية
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
