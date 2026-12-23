import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  PackageCheck,
  Phone,
  ShoppingBag,
  XCircle,
} from 'lucide-react';
import { updateOfferOrderStatus } from '../../lib/doseService';
import type { OfferOrderDoc, OfferOrderStatus, UserProfile } from '../../types/dose';

interface OfferOrdersPanelProps {
  storeId: string;
  orders: OfferOrderDoc[];
  staffProfile: UserProfile;
  onFeedback?: (msg: string) => void;
}

export const ORDER_STATUS_META: Record<
  OfferOrderStatus,
  { label: string; badgeClass: string }
> = {
  PENDING: {
    label: 'قيد الانتظار',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  },
  CONFIRMED: {
    label: 'تم التأكيد',
    badgeClass: 'bg-sky-500/15 text-sky-600 dark:text-sky-400',
  },
  READY: {
    label: 'جاهز للاستلام',
    badgeClass: 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400',
  },
  COMPLETED: {
    label: 'تم التسليم',
    badgeClass: 'bg-[#D4AF37]/20 text-[#B8921F] dark:text-[#D4AF37]',
  },
  CANCELLED: {
    label: 'ملغي',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-400',
  },
};

export function OfferOrdersPanel({
  storeId,
  orders,
  staffProfile,
  onFeedback,
}: OfferOrdersPanelProps) {
  const [filter, setFilter] = useState<'ALL' | OfferOrderStatus>('ALL');
  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === 'ALL') return orders;
    return orders.filter((o) => o.status === filter);
  }, [orders, filter]);

  const counts = useMemo(() => {
    return {
      ALL: orders.length,
      PENDING: orders.filter((o) => o.status === 'PENDING').length,
      CONFIRMED: orders.filter((o) => o.status === 'CONFIRMED').length,
      READY: orders.filter((o) => o.status === 'READY').length,
      COMPLETED: orders.filter((o) => o.status === 'COMPLETED').length,
      CANCELLED: orders.filter((o) => o.status === 'CANCELLED').length,
    };
  }, [orders]);

  const handleTransition = async (order: OfferOrderDoc, nextStatus: OfferOrderStatus) => {
    setBusyOrderId(order.orderId);
    try {
      await updateOfferOrderStatus({
        storeId,
        order,
        nextStatus,
        staffProfile,
      });
      onFeedback?.(
        `تم تحديث حالة طلب "${order.offerTitle}" إلى: ${ORDER_STATUS_META[nextStatus].label}.`,
      );
    } catch (err) {
      onFeedback?.(err instanceof Error ? err.message : 'تعذّر تحديث حالة الطلب.');
    } finally {
      setBusyOrderId(null);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShoppingBag className="w-5 h-5 text-[#D4AF37]" />
          <h2 className="text-base font-bold">طلبات الزبائن على العروض</h2>
        </div>
        {counts.PENDING > 0 && (
          <span className="text-[11px] font-bold px-2.5 py-1 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 tabular-nums">
            {counts.PENDING} طلب جديد بانتظار المراجعة
          </span>
        )}
      </div>

      {/* Filter Chips */}
      <div className="flex flex-wrap gap-1.5">
        {(
          [
            { id: 'ALL', label: 'الكل' },
            { id: 'PENDING', label: 'قيد الانتظار' },
            { id: 'CONFIRMED', label: 'مؤكد' },
            { id: 'READY', label: 'جاهز' },
            { id: 'COMPLETED', label: 'مكتمل' },
            { id: 'CANCELLED', label: 'ملغي' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setFilter(item.id)}
            className={`min-h-[34px] px-3 rounded-xl text-[11px] font-bold cursor-pointer border transition-colors tabular-nums ${
              filter === item.id
                ? 'bg-[#D4AF37] border-[#D4AF37] text-[#12141D]'
                : 'bg-white dark:bg-[#191C28] border-slate-200 dark:border-white/10 text-slate-600 dark:text-[#A0A5B8]'
            }`}
          >
            {item.label} ({counts[item.id]})
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8] space-y-2">
          <ShoppingBag className="w-8 h-8 mx-auto opacity-30" />
          <p>لا توجد طلبات في هذا التصنيف حالياً.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filtered.map((order) => {
            const meta = ORDER_STATUS_META[order.status];
            const isBusy = busyOrderId === order.orderId;
            const dateStr = order.createdAt?.toDate
              ? order.createdAt.toDate().toLocaleString('ar-DZ', {
                  day: '2-digit',
                  month: '2-digit',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })
              : '';
            return (
              <div
                key={order.orderId}
                className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{order.offerTitle}</p>
                    <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] mt-0.5">
                      الزبون: <strong className="text-slate-800 dark:text-[#F8F9FA]">{order.customerName}</strong>
                      {order.shortCardId ? ` · ${order.shortCardId}` : ''}
                    </p>
                  </div>
                  <span className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold ${meta.badgeClass}`}>
                    {meta.label}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 dark:bg-[#12141D] rounded-xl p-2.5">
                  <div>
                    <p className="text-[10px] text-slate-500">الكمية</p>
                    <p className="font-bold tabular-nums">{order.quantity}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-slate-500">قيمة الطلب</p>
                    <p className="font-bold text-[#D4AF37] tabular-nums">
                      {order.totalPriceDzd.toLocaleString('en-US')} د.ج
                    </p>
                  </div>
                </div>

                {(order.deliveryAddress || order.customerPhone || order.note) && (
                  <div className="space-y-1.5 text-[11px] text-slate-600 dark:text-[#A0A5B8]">
                    {order.customerPhone && (
                      <a
                        href={`tel:${order.customerPhone}`}
                        dir="ltr"
                        className="inline-flex items-center gap-1.5 text-[#D4AF37] font-mono font-bold hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" />
                        <span>{order.customerPhone}</span>
                      </a>
                    )}
                    {order.deliveryAddress && (
                      <p className="flex items-start gap-1.5 bg-slate-50 dark:bg-[#12141D] rounded-lg px-2.5 py-1.5 leading-relaxed">
                        <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                        <span>
                          <strong className="text-slate-800 dark:text-[#F8F9FA]">عنوان التوصيل:</strong>{' '}
                          {order.deliveryAddress}
                        </span>
                      </p>
                    )}
                    {order.note && (
                      <p className="bg-slate-50 dark:bg-[#12141D] rounded-lg px-2.5 py-1.5 leading-relaxed">
                        ملاحظة: {order.note}
                      </p>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  {dateStr && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3 h-3" />
                      {dateStr}
                    </span>
                  )}
                  {order.handledByName && <span>بواسطة: {order.handledByName}</span>}
                </div>

                {/* Status Action Buttons */}
                {order.status !== 'COMPLETED' && order.status !== 'CANCELLED' && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100 dark:border-white/5">
                    {order.status === 'PENDING' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleTransition(order, 'CONFIRMED')}
                        className="flex-1 min-h-[36px] px-3 rounded-xl bg-sky-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>تأكيد الطلب</span>
                      </button>
                    )}
                    {order.status === 'CONFIRMED' && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleTransition(order, 'READY')}
                        className="flex-1 min-h-[36px] px-3 rounded-xl bg-emerald-600 text-white text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <PackageCheck className="w-3.5 h-3.5" />}
                        <span>جاهز للاستلام</span>
                      </button>
                    )}
                    {(order.status === 'CONFIRMED' || order.status === 'READY') && (
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleTransition(order, 'COMPLETED')}
                        className="flex-1 min-h-[36px] px-3 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                      >
                        {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>تم التسليم</span>
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleTransition(order, 'CANCELLED')}
                      className="min-h-[36px] px-3 rounded-xl bg-rose-500/10 text-rose-500 text-xs font-bold inline-flex items-center justify-center gap-1 cursor-pointer disabled:opacity-60"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>إلغاء</span>
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
