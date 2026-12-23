import { useCallback, useEffect, useState } from 'react';
import {
  CheckCircle2,
  Droplets,
  History,
  QrCode,
  Settings,
  ShieldAlert,
  ShoppingBag,
} from 'lucide-react';
import { I18N } from '../../lib/i18n';
import {
  getStoreById,
  listStoreBottleSizes,
  listStoreProducts,
  listStoreTransactions,
  subscribeStoreOfferOrders,
  verifyScannedQrToken,
} from '../../lib/doseService';
import type {
  AppLang,
  AppTheme,
  BottleSizeDoc,
  LoyaltyTxDoc,
  OfferOrderDoc,
  ProductDoc,
  StoreDoc,
  UserProfile,
  VerifiedQrPayload,
} from '../../types/dose';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { NotificationsBell } from './NotificationsBell';
import { OfferOrdersPanel } from './OfferOrdersPanel';
import { PosSalePanel } from './PosSalePanel';
import { QrConfirmModal } from './QrConfirmModal';
import { SettingsView } from './SettingsView';

interface EmployeeAppProps {
  profile: UserProfile;
  lang: AppLang;
  theme: AppTheme;
  onChangeLang: (lang: AppLang) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onProfileUpdated: (next: Partial<UserProfile>) => void;
  onSignOut: () => void;
}

type EmployeeTab = 'SCAN' | 'ORDERS' | 'STOCK' | 'LOG' | 'SETTINGS';

export function EmployeeApp({
  profile,
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onProfileUpdated,
  onSignOut,
}: EmployeeAppProps) {
  const t = I18N[lang];
  const [tab, setTab] = useState<EmployeeTab>('SCAN');
  const [store, setStore] = useState<StoreDoc | null>(null);
  const [products, setProducts] = useState<ProductDoc[]>([]);
  const [bottleSizes, setBottleSizes] = useState<BottleSizeDoc[]>([]);
  const [offerOrders, setOfferOrders] = useState<OfferOrderDoc[]>([]);
  const [myLogs, setMyLogs] = useState<LoyaltyTxDoc[]>([]);
  const [pendingSaleDraft, setPendingSaleDraft] = useState<{
    productId: string;
    volumeMl: number;
  }>({ productId: '', volumeMl: 30 });
  const [verifiedPayload, setVerifiedPayload] = useState<VerifiedQrPayload | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const loadStoreData = useCallback(async () => {
    if (!profile.storeId) return;
    try {
      const [st, prods, sizes, logs] = await Promise.all([
        getStoreById(profile.storeId),
        listStoreProducts(profile.storeId),
        listStoreBottleSizes(profile.storeId),
        listStoreTransactions(profile.storeId, { staffUid: profile.uid }),
      ]);
      setStore(st);
      setProducts(prods);
      setBottleSizes(sizes);
      setMyLogs(logs);
    } catch {
      setFeedback({ type: 'err', text: 'تعذّر تحميل بيانات المحل أو قد يكون حسابك موقوفاً.' });
    }
  }, [profile.storeId, profile.uid]);

  useEffect(() => {
    void loadStoreData();
  }, [loadStoreData]);

  useEffect(() => {
    if (!profile.storeId) return;
    return subscribeStoreOfferOrders(profile.storeId, setOfferOrders);
  }, [profile.storeId]);

  const pendingOrdersCount = offerOrders.filter((o) => o.status === 'PENDING').length;

  const handleQrScanned = async (
    raw: string,
    draftSale: { productId: string; volumeMl: number },
  ) => {
    if (!profile.storeId) return;
    setVerifying(true);
    setFeedback(null);
    setPendingSaleDraft(draftSale);
    try {
      const verified = await verifyScannedQrToken(raw, profile.storeId);
      setVerifiedPayload(verified);
    } catch (err) {
      const msg = err instanceof Error ? err.message : '';
      if (msg === 'WRONG_STORE') {
        setFeedback({ type: 'err', text: 'هذه البطاقة تابعة لمحل آخر ولا يمكن تنفيذ عملية عليها هنا.' });
      } else if (msg === 'QR_REVOKED') {
        setFeedback({ type: 'err', text: 'تم إيقاف رمز QR هذا.' });
      } else if (msg === 'CARD_SUSPENDED') {
        setFeedback({ type: 'err', text: 'بطاقة الزبون موقوفة.' });
      } else {
        setFeedback({ type: 'err', text: 'رمز QR غير صالح أو غير مسجل.' });
      }
    } finally {
      setVerifying(false);
    }
  };

  if (!profile.storeId || (store && store.status !== 'ACTIVE')) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] flex items-center justify-center p-5">
        <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-[#F8F9FA]">
            حساب الموظف غير مرتبط بمحل مفعّل
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#A0A5B8] leading-relaxed">
            يرجى مراجعة صاحب المحل للتأكد من تفعيل حسابك والمحل.
          </p>
          <button
            type="button"
            onClick={onSignOut}
            className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
          >
            {t.signOut}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] text-slate-900 dark:text-[#F8F9FA] pb-24">
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#12141D]/90 backdrop-blur-md border-b border-slate-200 dark:border-white/10 pt-safe">
        <div className="max-w-3xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/pwa-192x192.png" alt="DOSE" className="w-8 h-8 rounded-lg shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#D4AF37] truncate">
                {store?.name ?? 'DOSE'}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8] truncate">
                الموظف: {profile.fullName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <NotificationsBell
              storeId={profile.storeId}
              userUid={profile.uid}
              audience="STAFF"
              onSelectNotification={(n) =>
                setTab(n.type === 'NEW_ORDER' ? 'ORDERS' : 'STOCK')
              }
            />
            <PWAInstallButton compact label={t.installApp} />
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-5 space-y-5">
        {feedback && (
          <div
            className={`rounded-2xl p-4 flex items-start gap-2.5 text-xs font-semibold leading-relaxed ${
              feedback.type === 'ok'
                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                : 'bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300'
            }`}
          >
            {feedback.type === 'ok' ? (
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            ) : (
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {tab === 'SCAN' && (
          <div className="space-y-5">
            <PosSalePanel
              storeTitle={store?.name ?? 'نقطة البيع'}
              products={products}
              bottleSizes={bottleSizes}
              verifying={verifying}
              onScanCustomerQr={(rawQr, draftSale) =>
                void handleQrScanned(rawQr, draftSale)
              }
            />

            {/* Quick recent operations by THIS employee (no prices or revenue shown!) */}
            <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
              <h2 className="text-sm font-bold">آخر العمليات التي نفذتها</h2>
              {myLogs.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#A0A5B8] py-4 text-center">
                  لا توجد عمليات منفذة اليوم بعد.
                </p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/5">
                  {myLogs.slice(0, 6).map((tx) => (
                    <div key={tx.txId} className="py-3 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-bold truncate">{tx.customerName}</p>
                        <p className="text-slate-500 dark:text-[#A0A5B8]">
                          {tx.isFreeGift ? 'استبدال هدية 5+1' : tx.productName || 'عملية شراء مؤهلة'}
                          {tx.volumeMl ? ` · ${tx.volumeMl} ملل` : ''}
                        </p>
                      </div>
                      <span className="font-bold text-[#D4AF37] tabular-nums shrink-0">
                        {tx.eligibleAfter}/{store?.loyaltyRequiredPurchases ?? 5}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'ORDERS' && (
          <OfferOrdersPanel
            storeId={profile.storeId}
            orders={offerOrders}
            staffProfile={profile}
            onFeedback={(msg) => setFeedback({ type: 'ok', text: msg })}
          />
        )}

        {tab === 'STOCK' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">مراقبة المخزون بالملل (دون الأسعار المالية)</h2>
            {products.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8]">
                لم يضف صاحب المحل عطوراً بعد.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {products.map((p) => {
                  const low = p.stockMl <= p.minStockAlertMl;
                  return (
                    <div
                      key={p.id}
                      className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{p.name}</p>
                        <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] font-mono">
                          {p.barcode}
                        </p>
                      </div>
                      <div className="text-end shrink-0">
                        <p
                          className={`text-base font-bold tabular-nums ${
                            low ? 'text-amber-500' : 'text-[#D4AF37]'
                          }`}
                        >
                          {p.stockMl} ملل
                        </p>
                        {low && (
                          <p className="text-[10px] font-bold text-amber-500">مخزون منخفض</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'LOG' && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold">سجل عملياتي</h2>
            {myLogs.length === 0 ? (
              <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8]">
                لا توجد عمليات مسجلة بعد.
              </div>
            ) : (
              <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5">
                {myLogs.map((tx) => (
                  <div key={tx.txId} className="p-4 flex items-center justify-between gap-3 text-xs">
                    <div className="min-w-0">
                      <p className="font-bold truncate">
                        {tx.customerName} ({tx.shortCardId})
                      </p>
                      <p className="text-slate-500 dark:text-[#A0A5B8] mt-0.5">
                        {tx.isFreeGift ? 'استبدال مكافأة مجانية' : tx.productName || 'عملية شراء'}
                        {tx.volumeMl ? ` · ${tx.volumeMl} ملل` : ''}
                      </p>
                    </div>
                    <span className="font-bold text-[#D4AF37] tabular-nums">
                      {tx.eligibleAfter}/{store?.loyaltyRequiredPurchases ?? 5}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'SETTINGS' && (
          <SettingsView
            profile={profile}
            store={store}
            lang={lang}
            theme={theme}
            onChangeLang={onChangeLang}
            onChangeTheme={onChangeTheme}
            onProfileUpdated={onProfileUpdated}
            onSignOut={onSignOut}
          />
        )}
      </main>

      {verifiedPayload && (
        <QrConfirmModal
          payload={verifiedPayload}
          staffProfile={profile}
          products={products}
          bottleSizes={bottleSizes}
          initialProductId={pendingSaleDraft.productId}
          initialVolumeMl={pendingSaleDraft.volumeMl}
          onSuccess={(msg) => {
            setVerifiedPayload(null);
            setPendingSaleDraft({ productId: '', volumeMl: 30 });
            setFeedback({ type: 'ok', text: msg });
            void loadStoreData();
          }}
          onCancel={() => setVerifiedPayload(null)}
        />
      )}

      <nav
        aria-label="التنقل السفلي للموظف"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#191C28]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/10 pb-safe"
      >
        <div className="max-w-lg mx-auto grid grid-cols-5 h-16">
          {(
            [
              { id: 'SCAN', label: 'المسح', icon: QrCode },
              { id: 'ORDERS', label: 'الطلبات', icon: ShoppingBag, badge: pendingOrdersCount },
              { id: 'STOCK', label: t.inventory, icon: Droplets },
              { id: 'LOG', label: t.history, icon: History },
              { id: 'SETTINGS', label: t.settings, icon: Settings },
            ] as ReadonlyArray<{
              id: EmployeeTab;
              label: string;
              icon: typeof QrCode;
              badge?: number;
            }>
          ).map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer ${
                  active ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-[#A0A5B8]'
                }`}
              >
                <span className="relative">
                  <Icon className="w-5 h-5" />
                  {item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -left-2 min-w-[16px] h-[16px] px-1 rounded-full bg-rose-600 text-white text-[9px] font-bold flex items-center justify-center tabular-nums">
                      {item.badge > 9 ? '9+' : item.badge}
                    </span>
                  ) : null}
                </span>
                <span className="text-[10px] font-bold">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
