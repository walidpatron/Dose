import { useState } from 'react';
import { Award, CheckCircle2, Gift, Loader2, ShieldCheck, X } from 'lucide-react';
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

interface QrConfirmModalProps {
  payload: VerifiedQrPayload;
  staffProfile: UserProfile;
  products: ProductDoc[];
  bottleSizes: BottleSizeDoc[];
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
  canSell = true,
  canRedeem = true,
  onSuccess,
  onCancel,
}: QrConfirmModalProps) {
  // Generate ONE idempotency key per modal session so double-taps / retries cannot duplicate!
  const [purchaseKey] = useState(() => generateIdempotencyKey('pur'));
  const [redeemKey] = useState(() => generateIdempotencyKey('rdm'));
  const [selectedProductId, setSelectedProductId] = useState<string>('');
  const [selectedVolumeMl, setSelectedVolumeMl] = useState<number>(30);
  const [busy, setBusy] = useState<'PURCHASE' | 'REDEEM' | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const selectedProduct = products.find((p) => p.id === selectedProductId);
  const matchedSize = bottleSizes.find((s) => s.volumeMl === selectedVolumeMl);
  const target = payload.store.loyaltyRequiredPurchases || 5;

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
      });
      if (result.rewardUnlocked) {
        onSuccess(
          `تم تسجيل عملية الشراء بنجاح! أكمل ${payload.card.fullName} الدورة واستحق مكافأة مجانية (${payload.averageVolumeMl} ملل مقترح).`,
        );
      } else {
        onSuccess(
          `تم تسجيل عملية الشراء لـ ${payload.card.fullName} (${result.tx.eligibleAfter}/${target}).`,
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
      <div className="w-full max-w-md rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 sm:p-6 space-y-5 shadow-2xl max-h-[92vh] overflow-y-auto text-slate-900 dark:text-[#F8F9FA]">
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

        {/* Staff-ONLY average free bottle volume calculation */}
        <div className="rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 p-3.5 text-xs space-y-1">
          <p className="font-bold text-[#D4AF37]">حساب القارورة المجانية (خاص بالموظف والتاجر فقط)</p>
          <p className="text-slate-700 dark:text-[#F8F9FA]/90">
            متوسط حجم القارورات ({payload.card.loyaltyBottleVolumesMl.length || 0} مسجلة):{' '}
            <strong className="tabular-nums">{payload.averageVolumeMl} ملل</strong>
          </p>
        </div>

        {/* Optional Product & Volume Selector (5ml - 200ml) */}
        <div className="space-y-3">
          {products.length > 0 && (
            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-[#A0A5B8]">
                العطر المباع (اختياري لخصم المخزون بالملل)
              </label>
              <select
                value={selectedProductId}
                onChange={(e) => setSelectedProductId(e.target.value)}
                className="w-full min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs focus:outline-none focus:border-[#D4AF37]"
              >
                <option value="">بدون خصم مخزون محدد</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} — متاح: {p.stockMl} ملل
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
              {(bottleSizes.length > 0 ? bottleSizes.map((s) => s.volumeMl) : [5, 10, 15, 20, 30, 50, 100, 150, 200]).map(
                (ml) => (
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
                ),
              )}
            </div>
          </div>
        </div>

        <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] text-center">
          لا تتم إضافة أي نقطة بمجرد المسح. الضغط على تأكيد ينفذ معاملة ذرّية محمية من التكرار باسم:{' '}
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
              <span>تأكيد إضافة عملية شراء ({selectedVolumeMl} ملل)</span>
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
      </div>
    </div>
  );
}
