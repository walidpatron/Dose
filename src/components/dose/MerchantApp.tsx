import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Droplets,
  Plus,
  QrCode,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  Tag,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { I18N } from '../../lib/i18n';
import {
  addStoreBottleSize,
  createEmployeeInvite,
  createProductWithPricing,
  createStoreOffer,
  deleteStoreOffer,
  getStoreById,
  listStoreBottleSizes,
  listStoreCustomers,
  listStoreEmployees,
  listStoreInvites,
  listStoreOffers,
  listStoreProductPricing,
  listStoreProducts,
  listStorePurchases,
  listStoreTransactions,
  reverseTransactionAtomic,
  revokeEmployeeInvite,
  seedDefaultBottleSizes,
  toggleStoreOffer,
  updateCustomerCardStatus,
  updateEmployeeRecord,
  updateProductStockAndLogRestock,
  updateStoreDetails,
  verifyScannedQrToken,
} from '../../lib/doseService';
import type {
  AppLang,
  AppTheme,
  BottleSizeDoc,
  CustomerCardDoc,
  EmployeeDoc,
  EmployeeInviteDoc,
  LoyaltyTxDoc,
  OfferDoc,
  ProductDoc,
  ProductPricingDoc,
  PurchaseLogDoc,
  StoreDoc,
  UserProfile,
  VerifiedQrPayload,
} from '../../types/dose';
import { CameraQrScanner } from '../qr/CameraQrScanner';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { QrConfirmModal } from './QrConfirmModal';
import { SettingsView } from './SettingsView';

interface MerchantAppProps {
  profile: UserProfile;
  lang: AppLang;
  theme: AppTheme;
  onChangeLang: (lang: AppLang) => void;
  onChangeTheme: (theme: AppTheme) => void;
  onProfileUpdated: (next: Partial<UserProfile>) => void;
  onSignOut: () => void;
  onOpenDevTools: () => void;
}

type MerchantTab = 'DASH' | 'SCAN' | 'STOCK' | 'STAFF' | 'OFFERS' | 'SETTINGS';
type ReportPeriod = 'DAILY' | 'MONTHLY' | 'YEARLY';

export function MerchantApp({
  profile,
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onProfileUpdated,
  onSignOut,
  onOpenDevTools,
}: MerchantAppProps) {
  const t = I18N[lang];
  const [tab, setTab] = useState<MerchantTab>('DASH');
  const [store, setStore] = useState<StoreDoc | null>(null);
  const [customers, setCustomers] = useState<CustomerCardDoc[]>([]);
  const [employees, setEmployees] = useState<EmployeeDoc[]>([]);
  const [invites, setInvites] = useState<EmployeeInviteDoc[]>([]);
  const [products, setProducts] = useState<ProductDoc[]>([]);
  const [pricing, setPricing] = useState<ProductPricingDoc[]>([]);
  const [bottleSizes, setBottleSizes] = useState<BottleSizeDoc[]>([]);
  const [offers, setOffers] = useState<OfferDoc[]>([]);
  const [transactions, setTransactions] = useState<LoyaltyTxDoc[]>([]);
  const [purchases, setPurchases] = useState<PurchaseLogDoc[]>([]);

  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [copiedLink, setCopiedLink] = useState(false);

  // Scanner & Confirm Modal
  const [showScanner, setShowScanner] = useState(false);
  const [showProductBarcodeScan, setShowProductBarcodeScan] = useState(false);
  const [verifiedPayload, setVerifiedPayload] = useState<VerifiedQrPayload | null>(null);

  // Report period
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('DAILY');

  // New Product form
  const [prodName, setProdName] = useState('');
  const [prodNotes, setProdNotes] = useState('');
  const [prodBarcode, setProdBarcode] = useState('');
  const [prodStockMl, setProdStockMl] = useState('1000');
  const [prodCostPerMl, setProdCostPerMl] = useState('25');
  const [prodSellPerMl, setProdSellPerMl] = useState('55');
  const [prodAlertMl, setProdAlertMl] = useState('250');

  // New Bottle Size form
  const [newSizeMl, setNewSizeMl] = useState('');
  const [newSizeBarcode, setNewSizeBarcode] = useState('');

  // Invite Employee form
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invPhone, setInvPhone] = useState('');

  // New Offer form
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [offerNotes, setOfferNotes] = useState('');
  const [offerImage, setOfferImage] = useState('/src/assets/images/perfume_royal_oud_1796070276703.jpg');

  // Store & Loyalty settings form
  const [stName, setStName] = useState('');
  const [stOwner, setStOwner] = useState('');
  const [stPhone, setStPhone] = useState('');
  const [stWhatsapp, setStWhatsapp] = useState('');
  const [stAddress, setStAddress] = useState('');
  const [stHours, setStHours] = useState('');
  const [stTarget, setStTarget] = useState(5);
  const [stRewardTitle, setStRewardTitle] = useState('');
  const [stTerms, setStTerms] = useState('');

  const storeId = profile.storeId;

  const loadAll = useCallback(async () => {
    if (!storeId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [st, custs, emps, invs, prods, prices, sizes, offs, txs, purs] =
        await Promise.all([
          getStoreById(storeId),
          listStoreCustomers(storeId),
          listStoreEmployees(storeId),
          listStoreInvites(storeId),
          listStoreProducts(storeId),
          listStoreProductPricing(storeId),
          listStoreBottleSizes(storeId),
          listStoreOffers(storeId, false),
          listStoreTransactions(storeId),
          listStorePurchases(storeId),
        ]);
      setStore(st);
      setCustomers(custs);
      setEmployees(emps);
      setInvites(invs);
      setProducts(prods);
      setPricing(prices);
      setBottleSizes(sizes);
      setOffers(offs);
      setTransactions(txs);
      setPurchases(purs);

      if (st) {
        setStName(st.name);
        setStOwner(st.ownerName);
        setStPhone(st.phone ?? '');
        setStWhatsapp(st.whatsapp ?? '');
        setStAddress(st.address ?? '');
        setStHours(st.workingHours ?? '');
        setStTarget(st.loyaltyRequiredPurchases);
        setStRewardTitle(st.loyaltyRewardTitle);
        setStTerms(st.loyaltyTerms ?? '');
      }
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر تحميل بيانات المحل.');
    } finally {
      setLoading(false);
    }
  }, [storeId]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const pricingMap = useMemo(() => {
    const m = new Map<string, ProductPricingDoc>();
    pricing.forEach((p) => m.set(p.productId, p));
    return m;
  }, [pricing]);

  // Daily / Monthly / Yearly Reports
  const reportStats = useMemo(() => {
    const now = new Date();
    const isInPeriod = (ms: number): boolean => {
      const d = new Date(ms);
      if (reportPeriod === 'DAILY') {
        return (
          d.getFullYear() === now.getFullYear() &&
          d.getMonth() === now.getMonth() &&
          d.getDate() === now.getDate()
        );
      }
      if (reportPeriod === 'MONTHLY') {
        return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
      }
      return d.getFullYear() === now.getFullYear();
    };

    const filteredTxs = transactions.filter((tx) =>
      isInPeriod(tx.createdAt?.toMillis() ?? Date.now()),
    );
    const filteredPurchases = purchases.filter((p) =>
      isInPeriod(p.createdAt?.toMillis() ?? Date.now()),
    );

    let salesRevenueDzd = 0;
    let soldMl = 0;
    let salesCount = 0;
    for (const tx of filteredTxs) {
      if (tx.type === 'PURCHASE' && !tx.isFreeGift) {
        salesCount += 1;
        const ml = tx.volumeMl ?? 0;
        soldMl += ml;
        const pr = tx.productId ? pricingMap.get(tx.productId) : undefined;
        if (pr) salesRevenueDzd += ml * pr.sellingPricePerMlDzd;
      }
    }

    const purchaseCostDzd = filteredPurchases.reduce((s, p) => s + p.totalCostDzd, 0);
    const purchasedMl = filteredPurchases.reduce((s, p) => s + p.volumeMl, 0);

    return {
      salesCount,
      soldMl,
      salesRevenueDzd,
      purchaseCostDzd,
      purchasedMl,
      netDzd: salesRevenueDzd - purchaseCostDzd,
    };
  }, [transactions, purchases, pricingMap, reportPeriod]);

  const handleCopyJoinLink = async () => {
    if (!store) return;
    const link = `${window.location.origin}/?store=${store.joinCode}`;
    try {
      await navigator.clipboard.writeText(link);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setFeedback(`رابط الانضمام: ${link}`);
    }
  };

  const handleQrScanned = async (raw: string) => {
    if (!storeId) return;
    setShowScanner(false);
    try {
      const verified = await verifyScannedQrToken(raw, storeId);
      setVerifiedPayload(verified);
    } catch {
      setFeedback('رمز QR غير صالح أو تابع لمحل آخر.');
    }
  };

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || !prodName.trim() || !prodBarcode.trim()) return;
    try {
      await createProductWithPricing({
        storeId,
        name: prodName,
        scentNotes: prodNotes,
        barcode: prodBarcode,
        stockMl: Number(prodStockMl) || 0,
        minStockAlertMl: Number(prodAlertMl) || 200,
        costPricePerMlDzd: Number(prodCostPerMl) || 0,
        sellingPricePerMlDzd: Number(prodSellPerMl) || 0,
      });
      setProdName('');
      setProdNotes('');
      setProdBarcode('');
      setFeedback('تمت إضافة العطر وتسجيل المخزون بالملل.');
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّرت الإضافة.');
    }
  };

  const handleRestock = async (p: ProductDoc) => {
    if (!storeId) return;
    const cost = pricingMap.get(p.id)?.costPricePerMlDzd ?? 0;
    try {
      await updateProductStockAndLogRestock({
        storeId,
        product: p,
        newStockMl: p.stockMl + 500,
        costPricePerMlDzd: cost,
      });
      setFeedback(`تم تعزيز مخزون "${p.name}" بـ +500 ملل.`);
      await loadAll();
    } catch {
      setFeedback('تعذّر تحديث المخزون.');
    }
  };

  const handleAddBottleSize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId) return;
    const ml = Math.max(5, Math.min(200, Number(newSizeMl) || 0));
    if (!ml || !newSizeBarcode.trim()) return;
    await addStoreBottleSize(storeId, {
      volumeMl: ml,
      labelAr: `قارورة ${ml} ملل`,
      barcode: newSizeBarcode.trim(),
    });
    setNewSizeMl('');
    setNewSizeBarcode('');
    await loadAll();
  };

  const handleInviteEmployee = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!store || !invEmail.trim() || !invName.trim()) return;
    try {
      await createEmployeeInvite({
        store,
        merchantUid: profile.uid,
        email: invEmail,
        fullName: invName,
        phoneNumber: invPhone,
        canSell: true,
        canRedeem: true,
        canScanStock: true,
      });
      setInvEmail('');
      setInvName('');
      setInvPhone('');
      setFeedback('تم إرسال دعوة الموظف بنجاح. عند دخوله بحساب Google بنفس البريد سيُربط بالمحل تلقائياً.');
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر إنشاء الدعوة.');
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || !offerTitle.trim()) return;
    await createStoreOffer({
      storeId,
      title: offerTitle,
      description: offerDesc,
      scentNotes: offerNotes,
      priceDzd: Number(offerPrice) || 0,
      imageUrl: offerImage,
    });
    setOfferTitle('');
    setOfferDesc('');
    setOfferPrice('');
    setOfferNotes('');
    setFeedback('تم نشر العرض اليومي.');
    await loadAll();
  };

  const handleSaveStoreSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId) return;
    await updateStoreDetails(storeId, {
      name: stName,
      ownerName: stOwner,
      phone: stPhone,
      whatsapp: stWhatsapp,
      address: stAddress,
      workingHours: stHours,
      loyaltyRequiredPurchases: Math.max(1, Math.min(20, Number(stTarget) || 5)),
      loyaltyRewardTitle: stRewardTitle,
      loyaltyTerms: stTerms,
    });
    setFeedback('تم حفظ بيانات المحل وإعدادات الولاء 5+1.');
    await loadAll();
  };

  const handleReverseTx = async (tx: LoyaltyTxDoc) => {
    if (!storeId) return;
    try {
      await reverseTransactionAtomic({
        storeId,
        originalTx: tx,
        actorProfile: profile,
        reason: 'تصحيح عملية من قِبل التاجر',
      });
      setFeedback('تم تسجيل عملية عكسية (REVERSAL) وتصحيح رصيد الزبون.');
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر عكس العملية.');
    }
  };

  if (!loading && (!store || store.status !== 'ACTIVE')) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#12141D] flex items-center justify-center p-5">
        <div className="max-w-md w-full rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-6 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900 dark:text-[#F8F9FA]">
            {store?.status === 'PENDING_APPROVAL' ? t.pendingTitle : 'المحل غير مفعّل'}
          </h1>
          <p className="text-xs text-slate-500 dark:text-[#A0A5B8] leading-relaxed">
            {store?.status === 'PENDING_APPROVAL'
              ? t.pendingDesc
              : store?.rejectionReason || 'يرجى التواصل مع المشرف العام.'}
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
        <div className="max-w-6xl mx-auto px-4 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <img src="/pwa-192x192.png" alt="DOSE" className="w-8 h-8 rounded-lg shrink-0" />
            <div className="min-w-0">
              <p className="text-sm font-bold text-[#D4AF37] truncate">
                {store?.name ?? 'DOSE'}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-[#A0A5B8] truncate">
                {t.merchant} · {profile.fullName}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {store && (
              <button
                type="button"
                onClick={() => void handleCopyJoinLink()}
                className="hidden sm:inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold cursor-pointer"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'تم النسخ' : `رمز: ${store.joinCode}`}</span>
              </button>
            )}
            <PWAInstallButton compact label={t.installApp} />
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-5 space-y-5">
        {feedback && (
          <div className="rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 p-3.5 flex items-center justify-between gap-2 text-xs font-bold">
            <span>{feedback}</span>
            <button
              type="button"
              onClick={() => setFeedback(null)}
              className="text-slate-600 dark:text-[#A0A5B8] cursor-pointer"
            >
              إغلاق
            </button>
          </div>
        )}

        {loading ? (
          <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-10 text-center text-xs text-slate-500">
            جاري تحميل لوحة التاجر...
          </div>
        ) : (
          <>
            {tab === 'DASH' && store && (
              <div className="space-y-5">
                {/* KPI Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {[
                    { label: 'الزبائن', value: store.totalCustomersCount },
                    { label: 'الموظفون', value: employees.length },
                    { label: 'المبيعات', value: store.totalSalesCount },
                    { label: 'عمليات الولاء', value: store.totalLoyaltyOpsCount },
                    {
                      label: 'المكافآت (مستخدم/صادر)',
                      value: `${store.totalRewardsRedeemed}/${store.totalRewardsIssued}`,
                    },
                  ].map((k) => (
                    <div
                      key={k.label}
                      className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 text-center"
                    >
                      <p className="text-2xl font-bold text-[#D4AF37] tabular-nums">{k.value}</p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] mt-1">{k.label}</p>
                    </div>
                  ))}
                </div>

                {/* Daily / Monthly / Yearly Financial Reports */}
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="w-5 h-5 text-[#D4AF37]" />
                      <h2 className="text-base font-bold">تقارير المبيعات والمشتريات (خاص بالتاجر)</h2>
                    </div>
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#12141D]">
                      {(
                        [
                          { id: 'DAILY', label: 'يومي' },
                          { id: 'MONTHLY', label: 'شهري' },
                          { id: 'YEARLY', label: 'سنوي' },
                        ] as const
                      ).map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setReportPeriod(p.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                            reportPeriod === p.id
                              ? 'bg-[#D4AF37] text-[#12141D]'
                              : 'text-slate-600 dark:text-[#A0A5B8]'
                          }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                    <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3.5">
                      <p className="text-lg font-bold text-[#D4AF37] tabular-nums">
                        {reportStats.salesRevenueDzd.toLocaleString('en-US')} د.ج
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                        مداخيل المبيعات ({reportStats.soldMl} ملل)
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3.5">
                      <p className="text-lg font-bold text-rose-500 tabular-nums">
                        {reportStats.purchaseCostDzd.toLocaleString('en-US')} د.ج
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                        تكلفة المشتريات ({reportStats.purchasedMl} ملل)
                      </p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3.5">
                      <p className="text-lg font-bold text-emerald-500 tabular-nums">
                        {reportStats.netDzd.toLocaleString('en-US')} د.ج
                      </p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">صافي الربح</p>
                    </div>
                    <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-3.5">
                      <p className="text-lg font-bold tabular-nums">{reportStats.salesCount}</p>
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">عدد عمليات البيع</p>
                    </div>
                  </div>
                </div>

                {/* Store Join Code */}
                <div className="rounded-3xl bg-[#12141D] text-[#F8F9FA] border border-[#D4AF37]/30 p-5 flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs font-bold text-[#D4AF37]">رابط وكود انضمام الزبائن للمحل</p>
                    <p className="font-mono text-2xl font-bold tracking-wider mt-1">
                      {store.joinCode}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void handleCopyJoinLink()}
                    className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold inline-flex items-center gap-2 cursor-pointer"
                  >
                    {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    <span>{copiedLink ? 'تم نسخ الرابط' : 'نسخ رابط الانضمام'}</span>
                  </button>
                </div>

                {/* Immutable Transaction Audit Log */}
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
                  <h2 className="text-base font-bold">سجل العمليات (غير قابل للتعديل — يدعم العكس الإداري)</h2>
                  {transactions.length === 0 ? (
                    <p className="text-xs text-slate-500 py-4 text-center">لا توجد عمليات مسجلة بعد.</p>
                  ) : (
                    <div className="divide-y divide-slate-100 dark:divide-white/5">
                      {transactions.slice(0, 20).map((tx) => (
                        <div
                          key={tx.txId}
                          className="py-3 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-bold">
                              {tx.customerName} · {tx.type}
                              {tx.volumeMl ? ` · ${tx.volumeMl} ملل` : ''}
                            </p>
                            <p className="text-slate-500 dark:text-[#A0A5B8]">
                              بواسطة: {tx.staffName} ({tx.staffRole}) · الولاء: {tx.eligibleBefore} ← {tx.eligibleAfter}
                            </p>
                            {tx.reversalReason && (
                              <p className="text-amber-500">سبب العكس: {tx.reversalReason}</p>
                            )}
                          </div>
                          {tx.type !== 'REVERSAL' && (
                            <button
                              type="button"
                              onClick={() => void handleReverseTx(tx)}
                              className="inline-flex items-center gap-1 min-h-[34px] px-3 rounded-lg border border-amber-500/30 text-amber-600 dark:text-amber-400 text-[11px] font-bold cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" />
                              <span>عكس</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === 'SCAN' && (
              <div className="max-w-xl mx-auto space-y-4">
                {!showScanner ? (
                  <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-8 text-center space-y-4">
                    <QrCode className="w-12 h-12 text-[#D4AF37] mx-auto" />
                    <h2 className="text-lg font-bold">{t.scanCard}</h2>
                    <button
                      type="button"
                      onClick={() => setShowScanner(true)}
                      className="w-full min-h-[54px] rounded-2xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
                    >
                      تشغيل ماسح الكاميرا
                    </button>
                  </div>
                ) : (
                  <CameraQrScanner
                    title={t.scanCard}
                    onScan={(code) => void handleQrScanned(code)}
                    onClose={() => setShowScanner(false)}
                  />
                )}
              </div>
            )}

            {tab === 'STOCK' && (
              <div className="space-y-5">
                {/* Add Product Form */}
                <form
                  onSubmit={handleAddProduct}
                  className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold">إضافة عطر جديد للمخزون (ملل + أسعار)</h2>
                    <button
                      type="button"
                      onClick={() => setShowProductBarcodeScan((v) => !v)}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-xl border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold cursor-pointer"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>مسح باركود العطر</span>
                    </button>
                  </div>
                  {showProductBarcodeScan && (
                    <CameraQrScanner
                      title="مسح باركود العطر الجديد"
                      onScan={(code) => {
                        setProdBarcode(code);
                        setShowProductBarcodeScan(false);
                      }}
                      onClose={() => setShowProductBarcodeScan(false)}
                    />
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={prodName}
                      onChange={(e) => setProdName(e.target.value)}
                      placeholder="اسم العطر"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="text"
                      value={prodNotes}
                      onChange={(e) => setProdNotes(e.target.value)}
                      placeholder="النوتات العطرية"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={prodBarcode}
                      onChange={(e) => setProdBarcode(e.target.value)}
                      placeholder="الباركود (آلي أو يدوي)"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm font-mono"
                    />
                    <input
                      type="number"
                      min={0}
                      value={prodStockMl}
                      onChange={(e) => setProdStockMl(e.target.value)}
                      placeholder="حجم المخزون (ملل - غير محدود)"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="number"
                      min={0}
                      value={prodCostPerMl}
                      onChange={(e) => setProdCostPerMl(e.target.value)}
                      placeholder="سعر الشراء للملل (د.ج)"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="number"
                      min={0}
                      value={prodSellPerMl}
                      onChange={(e) => setProdSellPerMl(e.target.value)}
                      placeholder="سعر البيع للملل (د.ج)"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="number"
                      min={0}
                      value={prodAlertMl}
                      onChange={(e) => setProdAlertMl(e.target.value)}
                      placeholder="حد التنبيه (ملل)"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>إضافة العطر للمخزون</span>
                  </button>
                </form>

                {/* Inventory List with Merchant-Only Pricing */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {products.map((p) => {
                    const pr = pricingMap.get(p.id);
                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-sm font-bold">{p.name}</p>
                            <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] font-mono">
                              {p.barcode}
                            </p>
                          </div>
                          <p className="text-base font-bold text-[#D4AF37] tabular-nums">
                            {p.stockMl} ملل
                          </p>
                        </div>
                        {pr && (
                          <p className="text-xs text-slate-600 dark:text-[#A0A5B8]">
                            شراء: <strong>{pr.costPricePerMlDzd} د.ج/ملل</strong> · بيع:{' '}
                            <strong className="text-[#D4AF37]">{pr.sellingPricePerMlDzd} د.ج/ملل</strong>
                          </p>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleRestock(p)}
                          className="min-h-[36px] px-3 rounded-lg bg-slate-100 dark:bg-[#12141D] border border-slate-200 dark:border-white/10 text-xs font-bold cursor-pointer"
                        >
                          +500 ملل (توريد)
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Bottle Size Barcodes (5-200 ml) */}
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-sm font-bold">باركود أحجام القارورات (5 – 200 ملل)</h3>
                    {bottleSizes.length === 0 && storeId && (
                      <button
                        type="button"
                        onClick={() => void seedDefaultBottleSizes(storeId).then(loadAll)}
                        className="text-xs font-bold text-[#D4AF37] cursor-pointer"
                      >
                        إنشاء الأحجام القياسية
                      </button>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {bottleSizes.map((s) => (
                      <div
                        key={s.id}
                        className="px-3 py-1.5 rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/10 text-xs font-mono"
                      >
                        {s.volumeMl}ملل · {s.barcode}
                      </div>
                    ))}
                  </div>
                  <form onSubmit={handleAddBottleSize} className="flex flex-wrap gap-2 pt-2">
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={newSizeMl}
                      onChange={(e) => setNewSizeMl(e.target.value)}
                      placeholder="الحجم (5-200 ملل)"
                      className="min-h-[40px] w-36 rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={newSizeBarcode}
                      onChange={(e) => setNewSizeBarcode(e.target.value)}
                      placeholder="SZ-075ML"
                      className="min-h-[40px] flex-1 rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs font-mono"
                    />
                    <button
                      type="submit"
                      className="min-h-[40px] px-4 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
                    >
                      إضافة
                    </button>
                  </form>
                </div>
              </div>
            )}

            {tab === 'STAFF' && (
              <div className="space-y-5">
                {/* Invite Employee */}
                <form
                  onSubmit={handleInviteEmployee}
                  className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3"
                >
                  <div className="flex items-center gap-2">
                    <UserPlus className="w-5 h-5 text-[#D4AF37]" />
                    <h2 className="text-base font-bold">إضافة / دعوة موظف جديد</h2>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      required
                      value={invName}
                      onChange={(e) => setInvName(e.target.value)}
                      placeholder="اسم الموظف"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="email"
                      dir="ltr"
                      required
                      value={invEmail}
                      onChange={(e) => setInvEmail(e.target.value)}
                      placeholder="employee@gmail.com"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="tel"
                      dir="ltr"
                      value={invPhone}
                      onChange={(e) => setInvPhone(e.target.value)}
                      placeholder="رقم الهاتف (اختياري)"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
                  >
                    إرسال دعوة الموظف
                  </button>
                </form>

                {/* Active Employees */}
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
                  <h3 className="text-sm font-bold">الموظفون المرتبطون ({employees.length})</h3>
                  {employees.length === 0 ? (
                    <p className="text-xs text-slate-500">لا يوجد موظفون نشطون بعد.</p>
                  ) : (
                    employees.map((emp) => (
                      <div
                        key={emp.employeeUid}
                        className="rounded-2xl bg-slate-50 dark:bg-[#12141D] p-4 flex flex-wrap items-center justify-between gap-3 text-xs"
                      >
                        <div>
                          <p className="font-bold text-sm">{emp.fullName}</p>
                          <p className="text-slate-500" dir="ltr">{emp.email}</p>
                          <p className="text-[#D4AF37] font-bold mt-0.5">{emp.status}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void updateEmployeeRecord(storeId!, emp.employeeUid, {
                              status: emp.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                            }).then(loadAll)
                          }
                          className="min-h-[38px] px-3.5 rounded-xl border border-slate-200 dark:border-white/15 font-bold cursor-pointer"
                        >
                          {emp.status === 'ACTIVE' ? 'إيقاف الحساب' : 'تفعيل'}
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Pending Invites */}
                {invites.length > 0 && (
                  <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-2.5">
                    <h3 className="text-sm font-bold">الدعوات ({invites.length})</h3>
                    {invites.map((inv) => (
                      <div
                        key={inv.inviteId}
                        className="flex flex-wrap items-center justify-between gap-2 text-xs py-2 border-b border-slate-100 dark:border-white/5 last:border-0"
                      >
                        <div>
                          <p className="font-bold">{inv.fullName}</p>
                          <p className="text-slate-500" dir="ltr">{inv.email} · {inv.status}</p>
                        </div>
                        {inv.status === 'PENDING' && (
                          <button
                            type="button"
                            onClick={() => void revokeEmployeeInvite(inv.inviteId).then(loadAll)}
                            className="text-rose-500 font-bold cursor-pointer"
                          >
                            إلغاء الدعوة
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Customers List */}
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3">
                  <h3 className="text-sm font-bold">إدارة الزبائن ({customers.length})</h3>
                  {customers.length === 0 ? (
                    <p className="text-xs text-slate-500">لا يوجد زبائن مرتبطون بعد.</p>
                  ) : (
                    customers.map((c) => (
                      <div
                        key={c.customerUid}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 border-b border-slate-100 dark:border-white/5 last:border-0 text-xs"
                      >
                        <div>
                          <p className="font-bold text-sm">
                            {c.fullName} <span className="font-mono text-xs text-[#D4AF37]">({c.shortCardId})</span>
                          </p>
                          <p className="text-slate-500">
                            الولاء: {c.eligiblePurchases}/{store?.loyaltyRequiredPurchases ?? 5} · مكافآت متاحة: {c.rewardsAvailable} · مشتريات كلية: {c.lifetimePurchases}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            void updateCustomerCardStatus(
                              storeId!,
                              c.customerUid,
                              c.status === 'ACTIVE' ? 'SUSPENDED' : 'ACTIVE',
                            ).then(loadAll)
                          }
                          className="min-h-[36px] px-3 rounded-xl border border-slate-200 dark:border-white/15 font-bold cursor-pointer"
                        >
                          {c.status === 'ACTIVE' ? 'إيقاف البطاقة' : 'تفعيل'}
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}

            {tab === 'OFFERS' && (
              <div className="space-y-5">
                <form
                  onSubmit={handleCreateOffer}
                  className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-3"
                >
                  <h2 className="text-base font-bold">نشر عرض يومي جديد (مع صورة المنتج)</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={offerTitle}
                      onChange={(e) => setOfferTitle(e.target.value)}
                      placeholder="عنوان العرض"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(e.target.value)}
                      placeholder="السعر (د.ج)"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="text"
                      value={offerNotes}
                      onChange={(e) => setOfferNotes(e.target.value)}
                      placeholder="النوتات العطرية"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      value={offerImage}
                      onChange={(e) => setOfferImage(e.target.value)}
                      placeholder="رابط صورة المنتج"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                  </div>
                  <textarea
                    value={offerDesc}
                    onChange={(e) => setOfferDesc(e.target.value)}
                    placeholder="وصف العرض"
                    rows={2}
                    className="w-full rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 p-3 text-sm"
                  />
                  <button
                    type="submit"
                    className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
                  >
                    نشر العرض
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {offers.map((o) => (
                    <div
                      key={o.id}
                      className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 overflow-hidden"
                    >
                      {o.imageUrl && (
                        <img
                          src={o.imageUrl}
                          alt={o.title}
                          referrerPolicy="no-referrer"
                          className="aspect-[4/3] w-full object-cover"
                        />
                      )}
                      <div className="p-4 space-y-2">
                        <p className="font-bold text-sm">{o.title}</p>
                        <p className="text-xs text-[#D4AF37] font-bold">{o.priceDzd} د.ج</p>
                        <div className="flex items-center gap-2 pt-2">
                          <button
                            type="button"
                            onClick={() =>
                              void toggleStoreOffer(storeId!, o.id, !o.isActive).then(loadAll)
                            }
                            className="flex-1 min-h-[36px] rounded-lg border border-slate-200 dark:border-white/15 text-xs font-bold cursor-pointer"
                          >
                            {o.isActive ? 'إيقاف العرض' : 'تفعيل العرض'}
                          </button>
                          <button
                            type="button"
                            aria-label="حذف"
                            onClick={() => void deleteStoreOffer(storeId!, o.id).then(loadAll)}
                            className="min-h-[36px] min-w-[36px] rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {tab === 'SETTINGS' && (
              <div className="space-y-6">
                <form
                  onSubmit={handleSaveStoreSettings}
                  className="max-w-2xl mx-auto rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4"
                >
                  <h2 className="text-sm font-bold text-[#D4AF37]">
                    بيانات المحل، معلومات التواصل، وإعدادات نظام الولاء 5+1
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={stName}
                      onChange={(e) => setStName(e.target.value)}
                      placeholder="اسم المحل"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="text"
                      required
                      value={stOwner}
                      onChange={(e) => setStOwner(e.target.value)}
                      placeholder="اسم صاحب المحل"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="tel"
                      dir="ltr"
                      value={stPhone}
                      onChange={(e) => setStPhone(e.target.value)}
                      placeholder="الهاتف"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="tel"
                      dir="ltr"
                      value={stWhatsapp}
                      onChange={(e) => setStWhatsapp(e.target.value)}
                      placeholder="واتساب"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="text"
                      value={stAddress}
                      onChange={(e) => setStAddress(e.target.value)}
                      placeholder="العنوان"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                    <input
                      type="text"
                      value={stHours}
                      onChange={(e) => setStHours(e.target.value)}
                      placeholder="أوقات العمل"
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                    />
                  </div>
                  <div className="pt-3 border-t border-slate-200 dark:border-white/10 space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <input
                        type="number"
                        min={1}
                        max={20}
                        value={stTarget}
                        onChange={(e) => setStTarget(Number(e.target.value))}
                        placeholder="عدد المشتريات للهدية"
                        className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                      />
                      <input
                        type="text"
                        value={stRewardTitle}
                        onChange={(e) => setStRewardTitle(e.target.value)}
                        placeholder="وصف المكافأة المجانية"
                        className="sm:col-span-2 min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm"
                      />
                    </div>
                    <textarea
                      value={stTerms}
                      onChange={(e) => setStTerms(e.target.value)}
                      rows={2}
                      placeholder="شروط برنامج الولاء"
                      className="w-full rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 p-3 text-sm"
                    />
                  </div>
                  <button
                    type="submit"
                    className="min-h-[44px] px-6 inline-flex items-center gap-2 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold cursor-pointer"
                  >
                    <Save className="w-4 h-4" />
                    <span>حفظ بيانات المحل</span>
                  </button>
                </form>

                <SettingsView
                  profile={profile}
                  store={store}
                  lang={lang}
                  theme={theme}
                  onChangeLang={onChangeLang}
                  onChangeTheme={onChangeTheme}
                  onProfileUpdated={onProfileUpdated}
                  onSignOut={onSignOut}
                  onOpenDevTools={onOpenDevTools}
                />
              </div>
            )}
          </>
        )}
      </main>

      {verifiedPayload && (
        <QrConfirmModal
          payload={verifiedPayload}
          staffProfile={profile}
          products={products}
          bottleSizes={bottleSizes}
          onSuccess={(msg) => {
            setVerifiedPayload(null);
            setFeedback(msg);
            void loadAll();
          }}
          onCancel={() => setVerifiedPayload(null)}
        />
      )}

      <nav
        aria-label="التنقل السفلي للتاجر"
        className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#191C28]/95 backdrop-blur-md border-t border-slate-200 dark:border-white/10 pb-safe"
      >
        <div className="max-w-xl mx-auto grid grid-cols-6 h-16">
          {(
            [
              { id: 'DASH', label: 'التقارير', icon: BarChart3 },
              { id: 'SCAN', label: 'QR', icon: QrCode },
              { id: 'STOCK', label: t.inventory, icon: Droplets },
              { id: 'STAFF', label: 'الفريق', icon: Users },
              { id: 'OFFERS', label: t.offers, icon: Tag },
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
                className={`flex flex-col items-center justify-center gap-1 min-h-[44px] cursor-pointer ${
                  active ? 'text-[#D4AF37]' : 'text-slate-500 dark:text-[#A0A5B8]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-bold truncate max-w-full px-0.5">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
