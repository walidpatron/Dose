import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  BellRing,
  CheckCheck,
  MapPin,
  ShoppingBag,
  Tag,
  X,
} from 'lucide-react';
import {
  subscribeCustomerPersonalAlerts,
  subscribeStoreNotifications,
} from '../../lib/doseService';
import type { NotificationAudience, NotificationDoc } from '../../types/dose';

interface NotificationsBellProps {
  storeId?: string;
  userUid: string;
  audience: NotificationAudience;
  onSelectNotification?: (notification: NotificationDoc) => void;
}

function getStorageKey(userUid: string, storeId: string, audience: NotificationAudience) {
  return `dose_notif_seen_${audience}_${userUid}_${storeId}`;
}

async function triggerDeviceNotification(title: string, body: string) {
  if (typeof window === 'undefined' || !('Notification' in window)) return;
  if (Notification.permission !== 'granted') return;
  try {
    if ('serviceWorker' in navigator) {
      const reg = await navigator.serviceWorker.getRegistration();
      if (reg && 'showNotification' in reg) {
        await reg.showNotification(title, {
          body,
          icon: '/pwa-192x192.png',
          badge: '/pwa-192x192.png',
          dir: 'rtl',
          lang: 'ar',
        });
        return;
      }
    }
    new Notification(title, {
      body,
      icon: '/pwa-192x192.png',
      dir: 'rtl',
      lang: 'ar',
    });
  } catch {
    // Browser blocked popup or SW unavailable — in-app toast already shown
  }
}

export function NotificationsBell({
  storeId,
  userUid,
  audience,
  onSelectNotification,
}: NotificationsBellProps) {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationDoc[]>([]);
  const [lastSeenMs, setLastSeenMs] = useState<number>(0);
  const [toast, setToast] = useState<NotificationDoc | null>(null);
  const [permission, setPermission] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });

  const initializedRef = useRef(false);
  const knownIdsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!storeId) return;
    const saved = Number(localStorage.getItem(getStorageKey(userUid, storeId, audience)) || '0');
    setLastSeenMs(Number.isFinite(saved) ? saved : 0);
    initializedRef.current = false;
    knownIdsRef.current = new Set();

    let storeItems: NotificationDoc[] = [];
    let personalItems: NotificationDoc[] = [];

    const mergeAndEmit = () => {
      const merged = [...storeItems, ...personalItems].sort(
        (a, b) => (b.createdAt?.toMillis?.() ?? 0) - (a.createdAt?.toMillis?.() ?? 0),
      );
      setItems(merged);

      if (!initializedRef.current) {
        initializedRef.current = true;
        merged.forEach((item) => knownIdsRef.current.add(item.id));
        return;
      }

      const fresh = merged.filter((item) => !knownIdsRef.current.has(item.id));
      merged.forEach((item) => knownIdsRef.current.add(item.id));

      if (fresh.length > 0) {
        const newest = fresh[0];
        setToast(newest);
        void triggerDeviceNotification(newest.title, newest.body);
      }
    };

    const unsubStore = subscribeStoreNotifications(storeId, audience, (nextItems) => {
      storeItems = nextItems;
      mergeAndEmit();
    });

    const unsubPersonal =
      audience === 'CUSTOMER'
        ? subscribeCustomerPersonalAlerts(storeId, userUid, (nextItems) => {
            personalItems = nextItems;
            mergeAndEmit();
          })
        : () => undefined;

    return () => {
      unsubStore();
      unsubPersonal();
    };
  }, [storeId, userUid, audience]);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 5000);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const unreadCount = useMemo(() => {
    return items.filter((item) => {
      const ts = item.createdAt?.toMillis?.() ?? 0;
      return ts > lastSeenMs;
    }).length;
  }, [items, lastSeenMs]);

  const markAllRead = () => {
    if (!storeId) return;
    const now = Date.now();
    setLastSeenMs(now);
    localStorage.setItem(getStorageKey(userUid, storeId, audience), String(now));
  };

  const handleToggleOpen = () => {
    const nextOpen = !open;
    setOpen(nextOpen);
    if (nextOpen && unreadCount > 0) {
      markAllRead();
    }
  };

  const handleEnableDeviceNotifications = async () => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
    } catch {
      // Ignore permission request errors
    }
  };

  if (!storeId) return null;

  return (
    <>
      <button
        type="button"
        onClick={handleToggleOpen}
        aria-label="الإشعارات"
        className="relative min-w-[38px] min-h-[38px] rounded-xl bg-slate-100 dark:bg-[#191C28] border border-slate-200 dark:border-white/10 text-slate-700 dark:text-[#F8F9FA] flex items-center justify-center cursor-pointer hover:border-[#D4AF37]/50 hover:text-[#D4AF37] transition-colors shrink-0"
      >
        {unreadCount > 0 ? (
          <BellRing className="w-4 h-4 text-[#D4AF37]" />
        ) : (
          <Bell className="w-4 h-4" />
        )}
        {unreadCount > 0 && (
          <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {/* Live in-app arrival toast */}
      {toast && (
        <div className="fixed top-16 left-4 right-4 sm:left-auto sm:right-4 sm:w-96 z-50 rounded-2xl bg-[#191C28] text-[#F8F9FA] border border-[#D4AF37]/50 shadow-2xl p-3.5 flex items-start gap-3">
          <div
            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
              toast.type === 'LOW_STOCK'
                ? 'bg-rose-500/20 text-rose-400'
                : toast.type === 'GEOFENCE_MARKETING'
                  ? 'bg-emerald-500/20 text-emerald-400'
                  : toast.type === 'NEW_ORDER' || toast.type === 'ORDER_STATUS'
                    ? 'bg-sky-500/20 text-sky-400'
                    : 'bg-[#D4AF37]/20 text-[#D4AF37]'
            }`}
          >
            {toast.type === 'LOW_STOCK' ? (
              <AlertTriangle className="w-4 h-4" />
            ) : toast.type === 'GEOFENCE_MARKETING' ? (
              <MapPin className="w-4 h-4" />
            ) : toast.type === 'NEW_ORDER' || toast.type === 'ORDER_STATUS' ? (
              <ShoppingBag className="w-4 h-4" />
            ) : (
              <Tag className="w-4 h-4" />
            )}
          </div>
          <button
            type="button"
            onClick={() => {
              const target = toast;
              setToast(null);
              onSelectNotification?.(target);
            }}
            className="flex-1 min-w-0 text-start cursor-pointer"
          >
            <p className="text-xs font-bold text-[#D4AF37] truncate">{toast.title}</p>
            <p className="text-[11px] text-[#A0A5B8] line-clamp-2 mt-0.5">{toast.body}</p>
          </button>
          <button
            type="button"
            onClick={() => setToast(null)}
            aria-label="إغلاق التنبيه"
            className="text-[#A0A5B8] hover:text-white cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Notifications Drawer / Modal */}
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center bg-black/60 backdrop-blur-sm p-3 pt-16 sm:p-4"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 shadow-2xl overflow-hidden max-h-[82vh] flex flex-col text-slate-900 dark:text-[#F8F9FA]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-white/10 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#D4AF37]" />
                <h2 className="text-sm font-bold">
                  {audience === 'CUSTOMER' ? 'إشعارات العروض والطلبات' : 'تنبيهات الطلبات والمخزون'}
                </h2>
              </div>
              <div className="flex items-center gap-1.5">
                {items.length > 0 && (
                  <button
                    type="button"
                    onClick={markAllRead}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-[#12141D] text-[11px] font-bold text-slate-600 dark:text-[#A0A5B8] hover:text-[#D4AF37] cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    <span>مقروء</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="إغلاق"
                  className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {permission === 'default' && (
              <div className="px-5 py-3 bg-[#D4AF37]/10 border-b border-[#D4AF37]/20 flex items-center justify-between gap-2 text-xs">
                <span className="text-slate-700 dark:text-[#F8F9FA] font-semibold">
                  فعّل تنبيهات الجهاز لتصلك الإشعارات فوراً
                </span>
                <button
                  type="button"
                  onClick={() => void handleEnableDeviceNotifications()}
                  className="shrink-0 min-h-[32px] px-3 rounded-lg bg-[#D4AF37] text-[#12141D] text-[11px] font-bold cursor-pointer"
                >
                  تفعيل
                </button>
              </div>
            )}
            {permission === 'denied' && (
              <div className="px-5 py-2.5 bg-amber-500/10 border-b border-amber-500/20 text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
                تنبيهات المتصفح موقوفة. يمكنك تفعيلها من إعدادات المتصفح (ستظل تصلك الإشعارات داخل التطبيق).
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-white/5">
              {items.length === 0 ? (
                <div className="p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8] space-y-2">
                  <Bell className="w-8 h-8 mx-auto opacity-30" />
                  <p>
                    {audience === 'CUSTOMER'
                      ? 'لا توجد إشعارات عروض جديدة بعد.'
                      : 'لا توجد تنبيهات نقص مخزون حالياً — كل العطور بمخزون جيد.'}
                  </p>
                </div>
              ) : (
                items.map((n) => {
                  const dateLabel = n.createdAt?.toDate
                    ? n.createdAt.toDate().toLocaleString('ar-DZ', {
                        day: '2-digit',
                        month: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                      })
                    : '';
                  return (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setOpen(false);
                        onSelectNotification?.(n);
                      }}
                      className="w-full p-4 text-start flex items-start gap-3 hover:bg-slate-50 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    >
                      <div
                        className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${
                          n.type === 'LOW_STOCK'
                            ? 'bg-rose-500/15 text-rose-500'
                            : n.type === 'GEOFENCE_MARKETING'
                              ? 'bg-emerald-500/15 text-emerald-500'
                              : n.type === 'NEW_ORDER' || n.type === 'ORDER_STATUS'
                                ? 'bg-sky-500/15 text-sky-500'
                                : 'bg-[#D4AF37]/15 text-[#D4AF37]'
                        }`}
                      >
                        {n.type === 'LOW_STOCK' ? (
                          <AlertTriangle className="w-4 h-4" />
                        ) : n.type === 'GEOFENCE_MARKETING' ? (
                          <MapPin className="w-4 h-4" />
                        ) : n.type === 'NEW_ORDER' || n.type === 'ORDER_STATUS' ? (
                          <ShoppingBag className="w-4 h-4" />
                        ) : (
                          <Tag className="w-4 h-4" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0 space-y-1">
                        <p className="text-xs font-bold leading-snug">{n.title}</p>
                        <p className="text-[11px] text-slate-600 dark:text-[#A0A5B8] leading-relaxed">
                          {n.body}
                        </p>
                        <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                          {dateLabel && <span className="tabular-nums">{dateLabel}</span>}
                          {n.stockMl !== undefined && (
                            <span className="font-bold text-rose-500 tabular-nums">
                              المتبقي: {n.stockMl} ملل
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
