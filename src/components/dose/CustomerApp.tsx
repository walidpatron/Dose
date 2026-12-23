import { useCallback, useEffect, useState } from 'react';
import {
  Award,
  Calendar,
  CheckCircle2,
  Clock,
  CreditCard,
  Gift,
  History,
  Loader2,
  MapPin,
  Minus,
  Plus,
  Settings,
  ShoppingBag,
  Store,
  Tag,
  X,
  XCircle,
} from 'lucide-react';
import { I18N } from '../../lib/i18n';
import {
  calculateAverageBottleVolumeMl,
  cancelOfferOrderByCustomer,
  createOfferOrder,
  findStoreByJoinCode,
  getCustomerCard,
  getPrivateCardSecret,
  getStoreById,
  joinStoreAndCreateCard,
  listActiveStores,
  listStoreOffers,
  listStoreTransactions,
  subscribeStoreOfferOrders,
} from '../../lib/doseService';
import type {
  AppLang,
  AppTheme,
  CustomerCardDoc,
  LoyaltyTxDoc,
  OfferDoc,
  OfferOrderDoc,
  PrivateCardSecretDoc,
  StoreDoc,
  UserProfile,
} from '../../types/dose';
import { QrCodeDisplay } from '../qr/QrCodeDisplay';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { CustomerGeofenceCard } from './CustomerGeofenceCard';
import { NotificationsBell } from './NotificationsBell';
import { ORDER_STATUS_META } from './OfferOrdersPanel';
import { SettingsView } from './SettingsView';

interface CustomerAppProps {
  profile: UserProfile;
  lang: AppLang;
  theme: AppTheme;
  onChangeLang: (lang: AppLang) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onProfileUpdated: (next: Partial<UserProfile>) => void;
  onSignOut: () => void;
}

type CustomerTab = 'CARD' | 'OFFERS' | 'HISTORY' | 'SETTINGS';

export function CustomerApp({
  profile,
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onProfileUpdated,
  onSignOut,
}: CustomerAppProps) {
  const t = I18N[lang];
  const [tab, setTab] = useState<CustomerTab>('CARD');
  const [store, setStore] = useState<StoreDoc | null>(null);
  const [card, setCard] = useState<CustomerCardDoc | null>(null);
  const [secret, setSecret] = useState<PrivateCardSecretDoc | null>(null);
  const [offers, setOffers] = useState<OfferDoc[]>([]);
  const [offersView, setOffersView] = useState<'BROWSE' | 'MY_ORDERS'>('BROWSE');
  const [myOrders, setMyOrders] = useState<OfferOrderDoc[]>([]);
  const [orderModalOffer, setOrderModalOffer] = useState<OfferDoc | null>(null);
  const [orderQty, setOrderQty] = useState(1);
  const [orderPhone, setOrderPhone] = useState(profile.phoneNumber ?? '');
  const [orderAddress, setOrderAddress] = useState('');
  const [orderNote, setOrderNote] = useState('');
  const [orderError, setOrderError] = useState<string | null>(null);
  const [submittingOrder, setSubmittingOrder] = useState(false);
  const [cancellingOrderId, setCancellingOrderId] = useState<string | null>(null);
  const [orderFeedback, setOrderFeedback] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<LoyaltyTxDoc[]>([]);
  const [availableStores, setAvailableStores] = useState<StoreDoc[]>([]);
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadData = useCallback(async (targetStoreId?: string) => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const storeId = targetStoreId ?? profile.storeId;
      if (storeId) {
        const [st, c, sec, offs, txs] = await Promise.all([
          getStoreById(storeId),
          getCustomerCard(storeId, profile.uid),
          getPrivateCardSecret(profile.uid, storeId),
          listStoreOffers(storeId, true),
          listStoreTransactions(storeId, { customerUid: profile.uid }),
        ]);
        if (st && st.status === 'ACTIVE') {
          setStore(st);
          if (c && sec) {
            setCard(c);
            setSecret(sec);
          } else {
            const joined = await joinStoreAndCreateCard(profile, storeId);
            setCard(joined.card);
            setSecret(joined.secret);
          }
          setOffers(offs);
          setTransactions(txs);
          setLoading(false);
          return;
        }
      }

      // No active store linked yet — show active stores directory + join code input
      const activeList = await listActiveStores();
      setAvailableStores(activeList);

      // Check URL ?store=JOINCODE param
      const params = new URLSearchParams(window.location.search);
      const urlCode = params.get('store');
      if (urlCode) {
        setJoinCodeInput(urlCode.toUpperCase());
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذّر تحميل بيانات البطاقة.');
    } finally {
      setLoading(false);
    }
  }, [profile]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    if (!store?.storeId) return;
    return subscribeStoreOfferOrders(store.storeId, setMyOrders, profile.uid);
  }, [store?.storeId, profile.uid]);

  const openOrderModal = (offer: OfferDoc) => {
    setOrderModalOffer(offer);
    setOrderQty(1);
    setOrderPhone(profile.phoneNumber ?? '');
    try {
      setOrderAddress(localStorage.getItem('dose_last_delivery_address') ?? '');
    } catch {
      setOrderAddress('');
    }
    setOrderNote('');
    setOrderError(null);
    setOrderFeedback(null);
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !orderModalOffer || submittingOrder) return;
    const trimmedAddress = orderAddress.trim();
    if (trimmedAddress.length < 4) {
      setOrderError('يرجى إدخال عنوان التوصيل كاملاً (4 أحرف على الأقل).');
      return;
    }
    setSubmittingOrder(true);
    setOrderError(null);
    setOrderFeedback(null);
    try {
      await createOfferOrder({
        storeId: store.storeId,
        offer: orderModalOffer,
        quantity: orderQty,
        customerProfile: profile,
        customerPhone: orderPhone,
        deliveryAddress: trimmedAddress,
        shortCardId: card?.shortCardId,
        note: orderNote,
      });
      try {
        localStorage.setItem('dose_last_delivery_address', trimmedAddress);
      } catch {
        // Ignore storage errors
      }
      setOrderModalOffer(null);
      setOffersView('MY_ORDERS');
      setOrderFeedback(
        `تم إرسال طلبك على "${orderModalOffer.title}" بنجاح! سيصلك إشعار فور تأكيد المحل.`,
      );
    } catch (err) {
      setOrderError(err instanceof Error ? err.message : 'تعذّر إرسال الطلب حالياً.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const handleCancelOrder = async (orderId: string) => {
    if (!store) return;
    setCancellingOrderId(orderId);
    try {
      await cancelOfferOrderByCustomer(store.storeId, orderId);
      setOrderFeedback('تم إلغاء الطلب.');
    } catch {
      setOrderFeedback('تعذّر إلغاء الطلب.');
    } finally {
      setCancellingOrderId(null);
    }
  };

  const handleJoinStore = async (storeId: string) => {
    setJoining(true);
    setErrorMsg(null);
    try {
      const joined = await joinStoreAndCreateCard(profile, storeId);
      onProfileUpdated({ storeId });
      setCard(joined.card);
      setSecret(joined.secret);
      await loadData(storeId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذّر الانضمام إلى المحل.');
    } finally {
      setJoining(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCodeInput.trim()) return;
    setJoining(true);
    setErrorMsg(null);
    try {
      const found = await findStoreByJoinCode(joinCodeInput);
      if (!found) {
        setErrorMsg('لم يتم العثور على محل مفعّل بهذا الرمز.');
        setJoining(false);
        return;
      }
      await handleJoinStore(found.storeId);
    } catch {
      setErrorMsg('حدث خطأ أثناء البحث عن المحل.');
      setJoining(false);
    }
  };

  const requiredPurchases = store?.loyaltyRequiredPurchases ?? 5;
  const eligible = card?.eligiblePurchases ?? 0;
  const remaining = Math.max(0, requiredPurchases - eligible);
  const recordedVolumes = card?.loyaltyBottleVolumesMl ?? [];
  const averageFreeVolumeMl =
    recordedVolumes.length > 0 ? calculateAverageBottleVolumeMl(recordedVolumes) : 0;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] text-slate-900 dark:text-[#F8F9FA] pb-24">
      {/* Mobile Top Bar */}
      <header className="sticky top-0 z-30 bg-white/90 dark:bg-[#12141D]/90 backdrop-blur-md border-b border-slate-200 dark:border-white/10 pt-safe">
        <div className="max-w-4xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/pwa-192x192.png" alt="DOSE" className="w-8 h-8 rounded-lg shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#D4AF37] truncate">
                {store ? store.name : 'DOSE'}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8] truncate">
                {profile.fullName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {store && (
              <NotificationsBell
                storeId={store.storeId}
                userUid={profile.uid}
                audience="CUSTOMER"
                onSelectNotification={(n) => {
                  setTab('OFFERS');
                  if (n.type === 'ORDER_STATUS') setOffersView('MY_ORDERS');
                  else setOffersView('BROWSE');
                }}
              />
            )}
            <PWAInstallButton compact label={t.installApp} />
          </div>
        </div>
      </header>

      <main className="max-w-4xl mx-auto px-4 py-5 space-y-5">
        {loading ? (
          <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-sm text-slate-500 dark:text-[#A0A5B8]">
            جاري تحميل بطاقة الولاء...
          </div>
        ) : !store || !card || !secret ? (
          /* Join Store Onboarding */
          <div className="max-w-xl mx-auto space-y-5">
            <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-6 space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#D4AF37]/15 text-[#D4AF37] flex items-center justify-center">
                  <Store className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-lg font-bold">انضم إلى محل العطور</h1>
                  <p className="text-xs text-slate-500 dark:text-[#A0A5B8]">
                    أدخل رمز المحل أو اختر محلاً مفعلاً لإنشاء بطاقة الولاء 5+1 تلقائياً
                  </p>
                </div>
              </div>

              <form onSubmit={handleJoinByCode} className="flex items-center gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={joinCodeInput}
                  onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
                  placeholder="DOSE-XXXX"
                  className="flex-1 min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3.5 text-sm font-mono uppercase focus:outline-none focus:border-[#D4AF37]"
                />
                <button
                  type="submit"
                  disabled={joining}
                  className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer disabled:opacity-60"
                >
                  انضمام
                </button>
              </form>

              {errorMsg && <p className="text-xs text-rose-500 font-semibold">{errorMsg}</p>}
            </div>

            <div className="space-y-3">
              <h2 className="text-sm font-bold text-slate-700 dark:text-[#A0A5B8] px-1">
                المحلات المفعّلة ({availableStores.length})
              </h2>
              {availableStores.length === 0 ? (
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-8 text-center text-xs text-slate-500 dark:text-[#A0A5B8] leading-relaxed">
                  لا توجد محلات مفعّلة بعد. بمجرد موافقة المشرف العام على محل التاجر سيظهر هنا تلقائياً.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {availableStores.map((st) => (
                    <div
                      key={st.storeId}
                      className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-bold truncate">{st.name}</p>
                        <p className="text-xs text-slate-500 dark:text-[#A0A5B8] truncate">
                          {st.address || st.ownerName}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={joining}
                        onClick={() => void handleJoinStore(st.storeId)}
                        className="min-h-[40px] px-4 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold shrink-0 cursor-pointer"
                      >
                        اختر
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-2">
              <SettingsView
                profile={profile}
                lang={lang}
                theme={theme}
                onChangeLang={onChangeLang}
                onChangeTheme={onChangeTheme}
                onProfileUpdated={onProfileUpdated}
                onSignOut={onSignOut}
              />
            </div>
          </div>
        ) : (
          <>
            {tab === 'CARD' && (
              <div className="grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Golden Digital Loyalty Card + Static QR */}
                <div className="md:col-span-7 rounded-3xl bg-[#12141D] text-[#F8F9FA] border border-[#D4AF37]/40 p-6 space-y-5 shadow-xl">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-[11px] font-bold text-[#D4AF37]">{store.name}</p>
                      <h1 className="font-serif text-2xl font-bold mt-0.5">{t.loyaltyCard}</h1>
                      <p className="text-xs text-[#A0A5B8] mt-1">
                        {profile.fullName} · <span className="font-mono text-[#D4AF37]">{card.shortCardId}</span>
                      </p>
                    </div>
                    <Award className="w-8 h-8 text-[#D4AF37] shrink-0" />
                  </div>

                  {/* Static Unique QR Code (Zero PII inside) */}
                  <div className="flex flex-col items-center justify-center py-2 space-y-2">
                    <QrCodeDisplay
                      value={secret.qrToken}
                      size={190}
                      label={`بطاقة الولاء ${card.shortCardId}`}
                    />
                    <p className="text-[11px] text-[#A0A5B8] text-center max-w-xs">
                      أبرز هذا الرمز للموظف داخل المحل. الرمز ثابت وخاص ببطاقتك ولا يحتوي على رقم هاتفك أو بريدك.
                    </p>
                  </div>

                  {/* 5+1 Stamps Progress & Average Free Bottle Size */}
                  <div className="space-y-3 pt-3 border-t border-white/10">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="text-[#A0A5B8]">
                        اشترِ {requiredPurchases} قارورات واحصل على الـ {requiredPurchases + 1} مجاناً
                      </span>
                      <span className="font-bold text-[#D4AF37] tabular-nums shrink-0">
                        {eligible} / {requiredPurchases}
                      </span>
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {Array.from({ length: requiredPurchases }).map((_, idx) => {
                        const filled = idx < eligible;
                        return (
                          <div
                            key={idx}
                            className={`h-11 rounded-xl flex items-center justify-center border text-xs font-bold tabular-nums ${
                              filled
                                ? 'bg-[#D4AF37] border-[#D4AF37] text-[#12141D]'
                                : 'bg-white/5 border-white/15 text-[#A0A5B8]'
                            }`}
                          >
                            {filled ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                          </div>
                        );
                      })}
                      <div
                        className={`h-11 rounded-xl flex flex-col items-center justify-center border text-[10px] font-bold leading-tight ${
                          card.rewardsAvailable > 0
                            ? 'bg-emerald-500 border-emerald-400 text-[#12141D]'
                            : 'bg-[#D4AF37]/10 border-[#D4AF37]/40 text-[#D4AF37]'
                        }`}
                      >
                        <Gift className="w-3.5 h-3.5" />
                        <span>{requiredPurchases + 1} مجاناً</span>
                      </div>
                    </div>

                    {/* Average Bottle Size Calculation */}
                    <div className="rounded-2xl bg-[#D4AF37]/10 border border-[#D4AF37]/30 p-3.5 space-y-1.5 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-bold text-[#D4AF37]">
                          حجم قارورتك الـ {requiredPurchases + 1} المجانية (معدل الأحجام)
                        </span>
                        <span className="font-bold text-[#F8F9FA] text-sm tabular-nums shrink-0">
                          {recordedVolumes.length > 0 ? `${averageFreeVolumeMl} ملل` : '—'}
                        </span>
                      </div>
                      {recordedVolumes.length > 0 ? (
                        <p className="text-[11px] text-[#A0A5B8] leading-relaxed">
                          الأحجام المسجلة ({recordedVolumes.length}):{' '}
                          <span className="text-[#F8F9FA] font-semibold">
                            {recordedVolumes.map((v) => `${v} ملل`).join(' · ')}
                          </span>
                        </p>
                      ) : (
                        <p className="text-[11px] text-[#A0A5B8] leading-relaxed">
                          عند شراء {requiredPurchases} قارورات يُحتسب معدل أحجامها تلقائياً لتحديد حجم القارورة الـ {requiredPurchases + 1} المجانية.
                        </p>
                      )}
                    </div>

                    <p className="text-xs text-[#A0A5B8]">
                      {card.rewardsAvailable > 0
                        ? `مبروك! لديك ${card.rewardsAvailable} قارورة مجانية جاهزة للاستبدال داخل المحل${
                            recordedVolumes.length > 0 ? ` بحجم ${averageFreeVolumeMl} ملل.` : '.'
                          }`
                        : `يتبقى لك ${remaining} قارورات للحصول على القارورة الـ ${requiredPurchases + 1} مجاناً.`}
                    </p>
                  </div>
                </div>

                {/* Rewards & Summary Column */}
                <div className="md:col-span-5 space-y-4">
                  <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
                    <div className="flex items-center gap-2.5">
                      <Gift className="w-5 h-5 text-[#D4AF37]" />
                      <h2 className="text-sm font-bold">{t.rewards}</h2>
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3.5 text-center">
                        <p className="text-2xl font-bold text-[#D4AF37] tabular-nums">
                          {card.rewardsAvailable}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] mt-0.5">
                          قارورات مجانية متاحة
                        </p>
                      </div>
                      <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3.5 text-center">
                        <p className="text-2xl font-bold tabular-nums">
                          {recordedVolumes.length > 0 ? `${averageFreeVolumeMl}` : card.lifetimePurchases}
                        </p>
                        <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] mt-0.5">
                          {recordedVolumes.length > 0 ? 'معدل حجم المجانية (ملل)' : 'إجمالي المشتريات'}
                        </p>
                      </div>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-[#A0A5B8] leading-relaxed">
                      العرض: <strong className="text-slate-900 dark:text-[#F8F9FA]">اشترِ {requiredPurchases} واحصل على {requiredPurchases + 1} مجاناً</strong> ({store.loyaltyRewardTitle})
                    </p>
                    <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] leading-relaxed">
                      إجمالي القارورات المشتراة: <strong className="tabular-nums">{card.lifetimePurchases}</strong>
                    </p>
                    {store.loyaltyTerms && (
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] leading-relaxed">
                        {store.loyaltyTerms}
                      </p>
                    )}
                  </div>

                  <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-2 text-xs">
                    <p className="font-bold text-slate-900 dark:text-[#F8F9FA]">المحل التابع له برنامج الولاء</p>
                    <p className="text-[#D4AF37] font-bold">{store.name}</p>
                    {store.address && <p className="text-slate-500 dark:text-[#A0A5B8]">{store.address}</p>}
                    {store.phone && (
                      <p dir="ltr" className="text-slate-500 dark:text-[#A0A5B8] text-start">
                        {store.phone}
                      </p>
                    )}
                  </div>

                  <CustomerGeofenceCard
                    storeId={store.storeId}
                    storeName={store.name}
                    profile={profile}
                    card={card}
                    compact
                    onCardUpdated={(partial) =>
                      setCard((prev) => (prev ? { ...prev, ...partial } : prev))
                    }
                  />
                </div>
              </div>
            )}

            {tab === 'OFFERS' && (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-lg font-bold">{t.offers} — {store.name}</h2>
                </div>

                {/* Browse Offers / My Orders Switcher */}
                <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-[#191C28] border border-slate-200 dark:border-white/10 max-w-md">
                  <button
                    type="button"
                    onClick={() => setOffersView('BROWSE')}
                    className={`min-h-[38px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      offersView === 'BROWSE'
                        ? 'bg-[#D4AF37] text-[#12141D]'
                        : 'text-slate-600 dark:text-[#A0A5B8]'
                    }`}
                  >
                    <Tag className="w-4 h-4" />
                    <span>العروض ({offers.length})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOffersView('MY_ORDERS')}
                    className={`min-h-[38px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      offersView === 'MY_ORDERS'
                        ? 'bg-[#D4AF37] text-[#12141D]'
                        : 'text-slate-600 dark:text-[#A0A5B8]'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>طلباتي ({myOrders.length})</span>
                  </button>
                </div>

                {orderFeedback && (
                  <div className="rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 px-4 py-3 text-xs font-bold flex items-center justify-between gap-2">
                    <span>{orderFeedback}</span>
                    <button
                      type="button"
                      onClick={() => setOrderFeedback(null)}
                      className="text-slate-500 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {offersView === 'MY_ORDERS' ? (
                  myOrders.length === 0 ? (
                    <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8] space-y-2">
                      <ShoppingBag className="w-8 h-8 mx-auto opacity-30" />
                      <p>لم تقدّم أي طلب على العروض بعد.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {myOrders.map((ord) => {
                        const meta = ORDER_STATUS_META[ord.status];
                        const dateStr = ord.createdAt?.toDate
                          ? ord.createdAt.toDate().toLocaleString('ar-DZ', {
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })
                          : '';
                        return (
                          <div
                            key={ord.orderId}
                            className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 space-y-2.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <p className="text-sm font-bold leading-snug">{ord.offerTitle}</p>
                              <span className={`shrink-0 px-2.5 py-1 rounded-lg text-[10px] font-bold ${meta.badgeClass}`}>
                                {meta.label}
                              </span>
                            </div>
                            <div className="flex items-center justify-between text-xs text-slate-600 dark:text-[#A0A5B8]">
                              <span className="tabular-nums">الكمية: <strong>{ord.quantity}</strong></span>
                              <span className="font-bold text-[#D4AF37] tabular-nums">
                                {ord.totalPriceDzd.toLocaleString('en-US')} د.ج
                              </span>
                            </div>
                            {ord.deliveryAddress && (
                              <p className="flex items-start gap-1.5 text-[11px] text-slate-600 dark:text-[#A0A5B8] bg-slate-50 dark:bg-[#12141D] rounded-lg px-2.5 py-1.5 leading-relaxed">
                                <MapPin className="w-3.5 h-3.5 text-[#D4AF37] shrink-0 mt-0.5" />
                                <span>{ord.deliveryAddress}</span>
                              </p>
                            )}
                            {ord.note && (
                              <p className="text-[11px] bg-slate-50 dark:bg-[#12141D] rounded-lg px-2.5 py-1.5 text-slate-600 dark:text-[#A0A5B8]">
                                ملاحظة: {ord.note}
                              </p>
                            )}
                            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-white/5 text-[10px] text-slate-400">
                              {dateStr && (
                                <span className="inline-flex items-center gap-1 tabular-nums">
                                  <Clock className="w-3 h-3" />
                                  {dateStr}
                                </span>
                              )}
                              {ord.status === 'PENDING' && (
                                <button
                                  type="button"
                                  disabled={cancellingOrderId === ord.orderId}
                                  onClick={() => void handleCancelOrder(ord.orderId)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/10 text-rose-500 font-bold text-[11px] cursor-pointer disabled:opacity-60"
                                >
                                  <XCircle className="w-3.5 h-3.5" />
                                  <span>إلغاء الطلب</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )
                ) : offers.length === 0 ? (
                  <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8]">
                    لا توجد عروض نشطة حالياً من هذا المحل.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {offers.map((offer) => {
                      const publishDate = offer.createdAt?.toDate
                        ? offer.createdAt.toDate().toLocaleDateString('ar-DZ', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })
                        : '';
                      return (
                        <article
                          key={offer.id}
                          className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 overflow-hidden flex flex-col"
                        >
                          {offer.imageUrl && (
                            <img
                              src={offer.imageUrl}
                              alt={offer.title}
                              referrerPolicy="no-referrer"
                              className="aspect-[4/3] w-full object-cover bg-slate-200 dark:bg-[#202434]"
                            />
                          )}
                          <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                            <div className="space-y-1">
                              {offer.scentNotes && (
                                <p className="text-[11px] font-semibold text-[#D4AF37]">
                                  {offer.scentNotes}
                                </p>
                              )}
                              <h3 className="text-sm font-bold">{offer.title}</h3>
                              <p className="text-xs text-slate-500 dark:text-[#A0A5B8] leading-relaxed">
                                {offer.description}
                              </p>
                            </div>
                            <div className="space-y-2.5 pt-2 border-t border-slate-100 dark:border-white/5">
                              <div className="flex items-center justify-between gap-2">
                                <p className="text-sm font-bold text-[#D4AF37] tabular-nums">
                                  {offer.priceDzd.toLocaleString('en-US')} د.ج
                                </p>
                                {publishDate && (
                                  <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-[#A0A5B8] tabular-nums">
                                    <Calendar className="w-3.5 h-3.5 text-[#D4AF37]/80 shrink-0" />
                                    <span>{publishDate}</span>
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() => openOrderModal(offer)}
                                className="w-full min-h-[40px] rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer hover:brightness-105 transition-all"
                              >
                                <ShoppingBag className="w-4 h-4" />
                                <span>تقديم طلب على هذا العرض</span>
                              </button>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'HISTORY' && (
              <div className="space-y-4">
                <h2 className="text-lg font-bold">{t.history}</h2>
                {transactions.length === 0 ? (
                  <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500 dark:text-[#A0A5B8]">
                    لم تُسجّل أي عمليات على بطاقتك بعد.
                  </div>
                ) : (
                  <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/5 overflow-hidden">
                    {transactions.map((tx) => {
                      const createdDate = tx.createdAt?.toDate
                        ? tx.createdAt.toDate().toLocaleDateString('ar-DZ', {
                            day: '2-digit',
                            month: '2-digit',
                            year: 'numeric',
                          })
                        : '';
                      return (
                        <div key={tx.txId} className="p-4 flex items-center justify-between gap-3">
                          <div className="min-w-0 space-y-0.5">
                            <p className="text-sm font-bold truncate">
                              {tx.type === 'PURCHASE' && (tx.productName || 'عملية شراء مؤهلة')}
                              {tx.type === 'REWARD_REDEEM' && 'استبدال مكافأة مجانية 5+1'}
                              {tx.type === 'REVERSAL' && 'تصحيح عملية سابقة'}
                            </p>
                            <p className="text-[11px] font-semibold text-[#D4AF37]">
                              {tx.volumeMl ? `حجم القارورة: ${tx.volumeMl} ملل` : 'عملية ولاء'}
                              {createdDate ? ` · ${createdDate}` : ''}
                            </p>
                            <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                              بواسطة: {tx.staffName}
                            </p>
                          </div>
                          <div className="text-end shrink-0">
                            <p className="text-xs font-bold text-[#D4AF37] tabular-nums">
                              {tx.eligibleAfter}/{requiredPurchases}
                            </p>
                            <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8]">
                              {tx.isFreeGift ? 'هدية' : tx.type === 'REVERSAL' ? 'عكس' : '+1 مؤهلة'}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'SETTINGS' && (
              <div className="space-y-5">
                <CustomerGeofenceCard
                  storeId={store.storeId}
                  storeName={store.name}
                  profile={profile}
                  card={card}
                  onCardUpdated={(partial) =>
                    setCard((prev) => (prev ? { ...prev, ...partial } : prev))
                  }
                />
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
              </div>
            )}
          </>
        )}
      </main>

      {/* Offer Order Submission Modal */}
      {orderModalOffer && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/65 backdrop-blur-sm p-3 sm:p-4"
          onClick={() => setOrderModalOffer(null)}
        >
          <form
            onSubmit={(e) => void handleSubmitOrder(e)}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-3xl bg-white dark:bg-[#191C28] border border-[#D4AF37]/40 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                {orderModalOffer.imageUrl && (
                  <img
                    src={orderModalOffer.imageUrl}
                    alt={orderModalOffer.title}
                    className="w-14 h-14 rounded-2xl object-cover shrink-0 border border-slate-200 dark:border-white/10"
                  />
                )}
                <div className="min-w-0">
                  <p className="text-[11px] font-bold text-[#D4AF37]">تقديم طلب على العرض</p>
                  <h3 className="text-sm font-bold truncate">{orderModalOffer.title}</h3>
                  <p className="text-xs text-slate-500 dark:text-[#A0A5B8] tabular-nums">
                    {orderModalOffer.priceDzd.toLocaleString('en-US')} د.ج / قطعة
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="إغلاق"
                onClick={() => setOrderModalOffer(null)}
                className="min-w-[34px] min-h-[34px] rounded-xl flex items-center justify-center hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quantity stepper */}
            <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3 flex items-center justify-between gap-3">
              <span className="text-xs font-bold">الكمية المطلوبة</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setOrderQty((q) => Math.max(1, q - 1))}
                  className="w-9 h-9 rounded-xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/15 flex items-center justify-center cursor-pointer"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-bold tabular-nums">{orderQty}</span>
                <button
                  type="button"
                  onClick={() => setOrderQty((q) => Math.min(20, q + 1))}
                  className="w-9 h-9 rounded-xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/15 flex items-center justify-center cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-600 dark:text-[#A0A5B8] inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-[#D4AF37]" />
                  <span>عنوان التوصيل *</span>
                </span>
                <textarea
                  rows={2}
                  required
                  maxLength={250}
                  value={orderAddress}
                  onChange={(e) => {
                    setOrderAddress(e.target.value);
                    if (orderError) setOrderError(null);
                  }}
                  placeholder="الولاية، البلدية، الحي / الشارع (أو اكتب: استلام من المحل)"
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 p-3 text-xs focus:outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-600 dark:text-[#A0A5B8]">
                  رقم الهاتف للتواصل (اختياري)
                </span>
                <input
                  type="tel"
                  dir="ltr"
                  maxLength={30}
                  value={orderPhone}
                  onChange={(e) => setOrderPhone(e.target.value)}
                  placeholder="05 / 06 / 07 ..."
                  className="w-full min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm focus:outline-none focus:border-[#D4AF37]"
                />
              </label>

              <label className="block space-y-1 text-xs">
                <span className="font-semibold text-slate-600 dark:text-[#A0A5B8]">
                  ملاحظة للمحل أو الموصّل (اختياري)
                </span>
                <textarea
                  rows={2}
                  maxLength={300}
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="أكتب أي تفاصيل إضافية أو وقت التوصيل المناسب..."
                  className="w-full rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 p-3 text-xs focus:outline-none focus:border-[#D4AF37]"
                />
              </label>
            </div>

            {orderError && (
              <p className="text-xs text-rose-500 font-semibold">{orderError}</p>
            )}

            <div className="flex items-center justify-between text-sm pt-2 border-t border-slate-100 dark:border-white/10">
              <span className="text-slate-500 dark:text-[#A0A5B8] font-semibold">المجموع التقديري</span>
              <span className="font-bold text-[#D4AF37] text-base tabular-nums">
                {(orderModalOffer.priceDzd * orderQty).toLocaleString('en-US')} د.ج
              </span>
            </div>

            <button
              type="submit"
              disabled={submittingOrder}
              className="w-full min-h-[44px] rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
            >
              {submittingOrder ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShoppingBag className="w-4 h-4" />}
              <span>{submittingOrder ? 'جاري إرسال الطلب...' : 'تأكيد إرسال الطلب'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Native-like Mobile Bottom Tab Bar */}
      {store && card && secret && (
        <nav
          aria-label="التنقل السفلي للزبون"
          className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#191C28]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/10 pb-safe"
        >
          <div className="max-w-lg mx-auto grid grid-cols-4 h-16">
            {(
              [
                { id: 'CARD', label: t.loyaltyCard, icon: CreditCard },
                { id: 'OFFERS', label: t.offers, icon: Tag },
                { id: 'HISTORY', label: t.history, icon: History },
                { id: 'SETTINGS', label: t.settings, icon: Settings },
              ] as const
            ).map((item) => {
              const Icon = item.icon;
              const active = tab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer transition-colors ${
                    active ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-[#A0A5B8]'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[10px] font-bold truncate max-w-full px-1">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </div>
  );
}
