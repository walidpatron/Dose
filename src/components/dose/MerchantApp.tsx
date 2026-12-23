import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Calendar,
  Check,
  Copy,
  Droplets,
  ImagePlus,
  Loader2,
  Plus,
  QrCode,
  Radar,
  RotateCcw,
  Save,
  Settings,
  ShieldAlert,
  ShoppingBag,
  Tag,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { I18N } from '../../lib/i18n';
import {
  addStoreBottleSize,
  createEmployeeInvite,
  createProductWithPricing,
  createStoreOffer,
  deleteProductWithPricing,
  deleteStoreBottleSize,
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
  subscribeStoreOfferOrders,
  toggleStoreOffer,
  updateCustomerCardStatus,
  updateEmployeeRecord,
  updateProductStockAndLogRestock,
  updateStoreBottleSize,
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
  OfferOrderDoc,
  ProductDoc,
  ProductPricingDoc,
  PurchaseLogDoc,
  StoreDoc,
  UserProfile,
  VerifiedQrPayload,
} from '../../types/dose';
import { CameraQrScanner } from '../qr/CameraQrScanner';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { GeofencingSettingsView } from './GeofencingSettingsView';
import { NotificationsBell } from './NotificationsBell';
import { OfferOrdersPanel } from './OfferOrdersPanel';
import { PosSalePanel } from './PosSalePanel';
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
}: MerchantAppProps) {
  const t = I18N[lang];
  const [tab, setTab] = useState<MerchantTab>('DASH');
  const [settingsSection, setSettingsSection] = useState<'STORE' | 'GEOFENCE'>('STORE');
  const [offersSection, setOffersSection] = useState<'MANAGE' | 'ORDERS'>('MANAGE');
  const [offerOrders, setOfferOrders] = useState<OfferOrderDoc[]>([]);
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
  const [showProductBarcodeScan, setShowProductBarcodeScan] = useState(false);
  const [verifyingQr, setVerifyingQr] = useState(false);
  const [pendingSaleDraft, setPendingSaleDraft] = useState<{
    productId: string;
    volumeMl: number;
  }>({ productId: '', volumeMl: 30 });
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
  const [newSizePrice, setNewSizePrice] = useState('');
  const [newSizeConc, setNewSizeConc] = useState('30');
  const [sizeDrafts, setSizeDrafts] = useState<
    Record<string, { price: string; conc: string }>
  >({});

  // Restock, manual deduction & delete product state
  const [restockAmounts, setRestockAmounts] = useState<Record<string, string>>({});
  const [deductAmounts, setDeductAmounts] = useState<Record<string, string>>({});
  const [stockModes, setStockModes] = useState<Record<string, 'RESTOCK' | 'DEDUCT'>>({});
  const [confirmDeleteProdId, setConfirmDeleteProdId] = useState<string | null>(null);

  // Invite Employee form
  const [invName, setInvName] = useState('');
  const [invEmail, setInvEmail] = useState('');
  const [invPhone, setInvPhone] = useState('');

  // New Offer form
  const [offerTitle, setOfferTitle] = useState('');
  const [offerDesc, setOfferDesc] = useState('');
  const [offerPrice, setOfferPrice] = useState('');
  const [offerNotes, setOfferNotes] = useState('');
  const [offerImage, setOfferImage] = useState('');
  const [uploadingOfferImage, setUploadingOfferImage] = useState(false);
  const [publishingOffer, setPublishingOffer] = useState(false);
  const offerFileInputRef = useRef<HTMLInputElement | null>(null);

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
      setSizeDrafts(() => {
        const next: Record<string, { price: string; conc: string }> = {};
        for (const s of sizes) {
          next[s.id] = {
            price: s.sellingPriceDzd !== undefined ? String(s.sellingPriceDzd) : '',
            conc: String(s.concentrationPercent ?? 100),
          };
        }
        return next;
      });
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

  useEffect(() => {
    if (!storeId) return;
    return subscribeStoreOfferOrders(storeId, setOfferOrders);
  }, [storeId]);

  const pendingOrdersCount = useMemo(
    () => offerOrders.filter((o) => o.status === 'PENDING').length,
    [offerOrders],
  );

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
        if (tx.salePriceDzd !== undefined && tx.salePriceDzd >= 0) {
          salesRevenueDzd += tx.salePriceDzd;
        } else {
          const matchedSz = bottleSizes.find(
            (s) =>
              (tx.bottleSizeBarcode &&
                s.barcode.toUpperCase() === tx.bottleSizeBarcode.toUpperCase()) ||
              (ml > 0 && s.volumeMl === ml),
          );
          if (matchedSz?.sellingPriceDzd !== undefined && matchedSz.sellingPriceDzd >= 0) {
            salesRevenueDzd += matchedSz.sellingPriceDzd;
          } else {
            const pr = tx.productId ? pricingMap.get(tx.productId) : undefined;
            if (pr) salesRevenueDzd += ml * pr.sellingPricePerMlDzd;
          }
        }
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
  }, [transactions, purchases, pricingMap, bottleSizes, reportPeriod]);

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

  const handleQrScanned = async (
    raw: string,
    draftSale: { productId: string; volumeMl: number },
  ) => {
    if (!storeId) return;
    setVerifyingQr(true);
    setPendingSaleDraft(draftSale);
    try {
      const verified = await verifyScannedQrToken(raw, storeId);
      setVerifiedPayload(verified);
    } catch {
      setFeedback('رمز QR غير صالح أو تابع لمحل آخر.');
    } finally {
      setVerifyingQr(false);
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

  const handleRestock = async (p: ProductDoc, amountOverride?: number) => {
    if (!storeId) return;
    const rawAmount = amountOverride ?? Number(restockAmounts[p.id] ?? 100);
    if (Number.isNaN(rawAmount) || rawAmount < 100) {
      setFeedback('أقل كمية للتوريد هي 100 ملل.');
      return;
    }
    const deltaMl = Math.floor(rawAmount);
    const cost = pricingMap.get(p.id)?.costPricePerMlDzd ?? 0;
    try {
      await updateProductStockAndLogRestock({
        storeId,
        product: p,
        newStockMl: p.stockMl + deltaMl,
        costPricePerMlDzd: cost,
      });
      setRestockAmounts((prev) => ({ ...prev, [p.id]: '100' }));
      setFeedback(`تم تعزيز مخزون "${p.name}" بـ +${deltaMl} ملل.`);
      await loadAll();
    } catch {
      setFeedback('تعذّر تحديث المخزون.');
    }
  };

  const handleDeductStock = async (p: ProductDoc, amountOverride?: number) => {
    if (!storeId) return;
    if (p.stockMl <= 0) {
      setFeedback(`مخزون "${p.name}" فارغ بالفعل (0 ملل).`);
      return;
    }
    const rawAmount = amountOverride ?? Number(deductAmounts[p.id] ?? 10);
    if (Number.isNaN(rawAmount) || rawAmount < 1) {
      setFeedback('أدخل كمية صحيحة للخصم (1 ملل على الأقل).');
      return;
    }
    const deltaMl = Math.min(p.stockMl, Math.floor(rawAmount));
    const nextStockMl = Math.max(0, p.stockMl - deltaMl);
    try {
      await updateProductStockAndLogRestock({
        storeId,
        product: p,
        newStockMl: nextStockMl,
        costPricePerMlDzd: pricingMap.get(p.id)?.costPricePerMlDzd ?? 0,
      });
      setDeductAmounts((prev) => ({ ...prev, [p.id]: '10' }));
      setFeedback(`تم إنقاص مخزون "${p.name}" بـ -${deltaMl} ملل (المتبقي: ${nextStockMl} ملل).`);
      await loadAll();
    } catch {
      setFeedback('تعذّر إنقاص المخزون.');
    }
  };

  const handleDeleteProduct = async (p: ProductDoc) => {
    if (!storeId) return;
    try {
      await deleteProductWithPricing(storeId, p.id);
      setConfirmDeleteProdId(null);
      setFeedback(`تم حذف العطر "${p.name}" من المخزون.`);
      await loadAll();
    } catch {
      setFeedback('تعذّر حذف العطر من المخزون.');
    }
  };

  const handleAddBottleSize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId) return;
    const ml = Math.max(5, Math.min(200, Number(newSizeMl) || 0));
    if (!ml || !newSizeBarcode.trim()) return;
    const priceNum = newSizePrice.trim() !== '' ? Math.max(0, Number(newSizePrice) || 0) : undefined;
    const concNum = Math.max(1, Math.min(100, Number(newSizeConc) || 100));
    try {
      await addStoreBottleSize(storeId, {
        volumeMl: ml,
        labelAr: `قارورة ${ml} ملل`,
        barcode: newSizeBarcode.trim(),
        sellingPriceDzd: priceNum,
        concentrationPercent: concNum,
      });
      setNewSizeMl('');
      setNewSizeBarcode('');
      setNewSizePrice('');
      setNewSizeConc('30');
      setFeedback(`تمت إضافة قارورة ${ml} ملل بتركيز ${concNum}%.`);
      await loadAll();
    } catch {
      setFeedback('تعذّرت إضافة حجم القارورة.');
    }
  };

  const handleSaveBottleSize = async (s: BottleSizeDoc) => {
    if (!storeId) return;
    const draft = sizeDrafts[s.id];
    if (!draft) return;
    const priceNum = draft.price.trim() !== '' ? Math.max(0, Number(draft.price) || 0) : undefined;
    const concNum = Math.max(1, Math.min(100, Number(draft.conc) || 100));
    try {
      await updateStoreBottleSize(storeId, s, {
        sellingPriceDzd: priceNum,
        concentrationPercent: concNum,
      });
      setFeedback(`تم تحديث سعر وتركيز قارورة ${s.volumeMl} ملل.`);
      await loadAll();
    } catch {
      setFeedback('تعذّر تحديث حجم القارورة.');
    }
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

  const compressImageToDataUrl = (file: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('تعذّرت قراءة ملف الصورة.'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('الملف المختار ليس صورة صالحة.'));
        img.onload = () => {
          const attempts = [
            { maxDim: 720, quality: 0.78 },
            { maxDim: 560, quality: 0.66 },
            { maxDim: 420, quality: 0.54 },
            { maxDim: 320, quality: 0.45 },
          ];
          const canvas = document.createElement('canvas');
          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('تعذّرت معالجة الصورة في هذا المتصفح.'));
            return;
          }
          for (const attempt of attempts) {
            const scale = Math.min(1, attempt.maxDim / Math.max(img.width, img.height));
            const width = Math.max(1, Math.round(img.width * scale));
            const height = Math.max(1, Math.round(img.height * scale));
            canvas.width = width;
            canvas.height = height;
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
            ctx.drawImage(img, 0, 0, width, height);
            const dataUrl = canvas.toDataURL('image/jpeg', attempt.quality);
            if (dataUrl.length <= 240000) {
              resolve(dataUrl);
              return;
            }
          }
          reject(new Error('حجم الصورة كبير جداً حتى بعد الضغط. يرجى اختيار صورة أخرى.'));
        };
        img.src = String(reader.result ?? '');
      };
      reader.readAsDataURL(file);
    });

  const handleOfferImageSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFeedback('يرجى اختيار ملف صورة صالح (JPG, PNG, WebP).');
      return;
    }
    setUploadingOfferImage(true);
    try {
      const compressed = await compressImageToDataUrl(file);
      setOfferImage(compressed);
      setFeedback('تم تحميل صورة المنتج وتجهيزها للنشر.');
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر رفع صورة المنتج.');
    } finally {
      setUploadingOfferImage(false);
    }
  };

  const handleCreateOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!storeId || !offerTitle.trim() || publishingOffer) return;
    setPublishingOffer(true);
    try {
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
      setOfferImage('');
      setFeedback('تم نشر العرض اليومي.');
      await loadAll();
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : 'تعذّر نشر العرض.');
    } finally {
      setPublishingOffer(false);
    }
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
            {store && (
              <NotificationsBell
                storeId={store.storeId}
                userUid={profile.uid}
                audience="STAFF"
                onSelectNotification={(n) => {
                  if (n.type === 'NEW_ORDER') {
                    setTab('OFFERS');
                    setOffersSection('ORDERS');
                  } else {
                    setTab('STOCK');
                  }
                }}
              />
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
                              {tx.customerName} · {tx.isFreeGift ? 'مكافأة مجانية' : tx.type === 'REVERSAL' ? 'عكس عملية' : tx.productName || 'عملية شراء'}
                              {tx.volumeMl ? ` · ${tx.volumeMl} ملل` : ''}
                              {tx.salePriceDzd !== undefined ? ` · ${tx.salePriceDzd.toLocaleString('en-US')} د.ج` : ''}
                            </p>
                            <p className="text-slate-500 dark:text-[#A0A5B8]">
                              بواسطة: {tx.staffName} ({tx.staffRole}) · الولاء: {tx.eligibleBefore} ← {tx.eligibleAfter}
                              {tx.deductedOilMl !== undefined
                                ? ` · مخصوم من المخزون: ${tx.deductedOilMl} ملل (${tx.concentrationPercent ?? 100}%)`
                                : ''}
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
              <div className="max-w-xl mx-auto">
                <PosSalePanel
                  storeTitle={store?.name ?? 'نقطة البيع'}
                  products={products}
                  bottleSizes={bottleSizes}
                  verifying={verifyingQr}
                  onScanCustomerQr={(rawQr, draftSale) =>
                    void handleQrScanned(rawQr, draftSale)
                  }
                />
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
                      scanMode="barcode"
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

                {/* Inventory List with Merchant-Only Pricing, Restock >=100ml, and Delete */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {products.map((p) => {
                    const pr = pricingMap.get(p.id);
                    const restockDraft = restockAmounts[p.id] ?? '100';
                    const deductDraft = deductAmounts[p.id] ?? '10';
                    const stockMode = stockModes[p.id] ?? 'RESTOCK';
                    const confirmingDelete = confirmDeleteProdId === p.id;
                    return (
                      <div
                        key={p.id}
                        className="rounded-2xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-sm font-bold truncate">{p.name}</p>
                            <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8] font-mono">
                              {p.barcode}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <p className="text-base font-bold text-[#D4AF37] tabular-nums">
                              {p.stockMl} ملل
                            </p>
                            <button
                              type="button"
                              aria-label="حذف العطر"
                              onClick={() =>
                                setConfirmDeleteProdId(confirmingDelete ? null : p.id)
                              }
                              className="min-w-[34px] min-h-[34px] rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center cursor-pointer hover:bg-rose-500/20"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {pr && (
                          <p className="text-xs text-slate-600 dark:text-[#A0A5B8]">
                            شراء: <strong>{pr.costPricePerMlDzd} د.ج/ملل</strong> · بيع:{' '}
                            <strong className="text-[#D4AF37]">{pr.sellingPricePerMlDzd} د.ج/ملل</strong>
                          </p>
                        )}

                        {confirmingDelete && (
                          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-2.5 flex items-center justify-between gap-2 text-xs">
                            <span className="text-rose-600 dark:text-rose-300 font-semibold">
                              حذف "{p.name}" نهائياً من المخزون؟
                            </span>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() => void handleDeleteProduct(p)}
                                className="px-2.5 py-1 rounded-lg bg-rose-600 text-white font-bold cursor-pointer"
                              >
                                تأكيد الحذف
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteProdId(null)}
                                className="px-2.5 py-1 rounded-lg border border-slate-300 dark:border-white/20 text-slate-600 dark:text-[#A0A5B8] font-bold cursor-pointer"
                              >
                                إلغاء
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Restock (>= 100 ml) & Manual Stock Deduction (-) */}
                        <div className="pt-2 border-t border-slate-100 dark:border-white/5 space-y-2">
                          <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#12141D]">
                            <button
                              type="button"
                              onClick={() =>
                                setStockModes((prev) => ({ ...prev, [p.id]: 'RESTOCK' }))
                              }
                              className={`min-h-[30px] rounded-lg text-[11px] font-bold cursor-pointer ${
                                stockMode === 'RESTOCK'
                                  ? 'bg-[#D4AF37] text-[#12141D]'
                                  : 'text-slate-600 dark:text-[#A0A5B8]'
                              }`}
                            >
                              توريد (+)
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                setStockModes((prev) => ({ ...prev, [p.id]: 'DEDUCT' }))
                              }
                              className={`min-h-[30px] rounded-lg text-[11px] font-bold cursor-pointer ${
                                stockMode === 'DEDUCT'
                                  ? 'bg-rose-600 text-white'
                                  : 'text-slate-600 dark:text-[#A0A5B8]'
                              }`}
                            >
                              نقص المخزون (-)
                            </button>
                          </div>

                          {stockMode === 'RESTOCK' ? (
                            <>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {[100, 250, 500, 1000].map((amt) => (
                                  <button
                                    key={amt}
                                    type="button"
                                    onClick={() =>
                                      setRestockAmounts((prev) => ({
                                        ...prev,
                                        [p.id]: String(amt),
                                      }))
                                    }
                                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer ${
                                      Number(restockDraft) === amt
                                        ? 'bg-[#D4AF37] text-[#12141D]'
                                        : 'bg-slate-100 dark:bg-[#12141D] text-slate-600 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10'
                                    }`}
                                  >
                                    +{amt} ملل
                                  </button>
                                ))}
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={100}
                                  step={10}
                                  value={restockDraft}
                                  onChange={(e) =>
                                    setRestockAmounts((prev) => ({
                                      ...prev,
                                      [p.id]: e.target.value,
                                    }))
                                  }
                                  aria-label="كمية التوريد بالملل"
                                  className="w-28 min-h-[36px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs font-bold tabular-nums"
                                />
                                <button
                                  type="button"
                                  onClick={() => void handleRestock(p)}
                                  className="flex-1 min-h-[36px] px-3 rounded-xl bg-slate-900 dark:bg-[#202434] border border-white/10 text-white dark:text-[#D4AF37] text-xs font-bold cursor-pointer"
                                >
                                  توريد +{Math.max(100, Number(restockDraft) || 100)} ملل
                                </button>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex flex-wrap items-center gap-1.5">
                                {[5, 10, 30, 50, 100].map((amt) => (
                                  <button
                                    key={amt}
                                    type="button"
                                    disabled={p.stockMl <= 0}
                                    onClick={() =>
                                      setDeductAmounts((prev) => ({
                                        ...prev,
                                        [p.id]: String(amt),
                                      }))
                                    }
                                    className={`min-h-[30px] px-2.5 rounded-lg text-[11px] font-bold tabular-nums cursor-pointer disabled:opacity-40 ${
                                      Number(deductDraft) === amt
                                        ? 'bg-rose-600 text-white'
                                        : 'bg-slate-100 dark:bg-[#12141D] text-slate-600 dark:text-[#A0A5B8] border border-slate-200 dark:border-white/10'
                                    }`}
                                  >
                                    -{amt} ملل
                                  </button>
                                ))}
                              </div>
                              <div className="flex items-center gap-2">
                                <input
                                  type="number"
                                  min={1}
                                  max={Math.max(1, p.stockMl)}
                                  step={1}
                                  value={deductDraft}
                                  onChange={(e) =>
                                    setDeductAmounts((prev) => ({
                                      ...prev,
                                      [p.id]: e.target.value,
                                    }))
                                  }
                                  aria-label="كمية النقص من المخزون بالملل"
                                  className="w-28 min-h-[36px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-rose-500/30 px-3 text-xs font-bold tabular-nums"
                                />
                                <button
                                  type="button"
                                  disabled={p.stockMl <= 0}
                                  onClick={() => void handleDeductStock(p)}
                                  className="flex-1 min-h-[36px] px-3 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer disabled:opacity-40"
                                >
                                  خصم -{Math.min(p.stockMl, Math.max(1, Math.floor(Number(deductDraft) || 1)))} ملل
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Bottle Size Barcodes (5-200 ml) + Selling Price + Concentration % */}
                <div className="rounded-3xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/10 p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold">
                        أحجام القارورات (5 – 200 ملل): السعر ونسبة مركز العطر
                      </h3>
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                        يُحتسب سعر البيع في المداخيل، وتُخصم نسبة المركز فقط من مخزون العطر بالملل.
                      </p>
                    </div>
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

                  {bottleSizes.length > 0 && (
                    <div className="space-y-2.5">
                      {bottleSizes.map((s) => {
                        const draft = sizeDrafts[s.id] ?? {
                          price: s.sellingPriceDzd !== undefined ? String(s.sellingPriceDzd) : '',
                          conc: String(s.concentrationPercent ?? 100),
                        };
                        const previewConc = Math.max(1, Math.min(100, Number(draft.conc) || 100));
                        const previewDeduct = Math.max(
                          1,
                          Math.min(s.volumeMl, Math.round((s.volumeMl * previewConc) / 100)),
                        );
                        return (
                          <div
                            key={s.id}
                            className="rounded-2xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/10 p-3 flex flex-wrap items-center gap-2.5 text-xs"
                          >
                            <div className="min-w-[120px] flex-1">
                              <p className="font-bold text-slate-900 dark:text-[#F8F9FA]">
                                {s.volumeMl} ملل{' '}
                                <span className="font-mono text-[11px] text-[#D4AF37]">
                                  ({s.barcode})
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                                الخصم من المخزون:{' '}
                                <strong className="text-[#D4AF37] tabular-nums">
                                  {previewDeduct} ملل
                                </strong>{' '}
                                ({previewConc}%)
                              </p>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <label className="flex items-center gap-1 text-[11px] text-slate-500">
                                <span>السعر:</span>
                                <input
                                  type="number"
                                  min={0}
                                  value={draft.price}
                                  onChange={(e) =>
                                    setSizeDrafts((prev) => ({
                                      ...prev,
                                      [s.id]: { ...draft, price: e.target.value },
                                    }))
                                  }
                                  placeholder="د.ج"
                                  className="w-20 min-h-[34px] rounded-lg bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/15 px-2 text-xs tabular-nums"
                                />
                              </label>
                              <label className="flex items-center gap-1 text-[11px] text-slate-500">
                                <span>المركز %:</span>
                                <input
                                  type="number"
                                  min={1}
                                  max={100}
                                  value={draft.conc}
                                  onChange={(e) =>
                                    setSizeDrafts((prev) => ({
                                      ...prev,
                                      [s.id]: { ...draft, conc: e.target.value },
                                    }))
                                  }
                                  className="w-16 min-h-[34px] rounded-lg bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/15 px-2 text-xs tabular-nums"
                                />
                              </label>
                              <button
                                type="button"
                                onClick={() => void handleSaveBottleSize(s)}
                                className="min-h-[34px] px-3 rounded-lg bg-[#D4AF37] text-[#12141D] font-bold cursor-pointer"
                              >
                                حفظ
                              </button>
                              <button
                                type="button"
                                aria-label="حذف الحجم"
                                onClick={() =>
                                  void deleteStoreBottleSize(storeId!, s.id).then(loadAll)
                                }
                                className="min-h-[34px] min-w-[34px] rounded-lg bg-rose-500/10 text-rose-500 flex items-center justify-center cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}

                  <form
                    onSubmit={handleAddBottleSize}
                    className="grid grid-cols-2 sm:grid-cols-5 gap-2 pt-3 border-t border-slate-200 dark:border-white/10"
                  >
                    <input
                      type="number"
                      min={5}
                      max={200}
                      required
                      value={newSizeMl}
                      onChange={(e) => setNewSizeMl(e.target.value)}
                      placeholder="الحجم (5-200 ملل)"
                      className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs"
                    />
                    <input
                      type="text"
                      dir="ltr"
                      required
                      value={newSizeBarcode}
                      onChange={(e) => setNewSizeBarcode(e.target.value)}
                      placeholder="SZ-075ML"
                      className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs font-mono"
                    />
                    <input
                      type="number"
                      min={0}
                      required
                      value={newSizePrice}
                      onChange={(e) => setNewSizePrice(e.target.value)}
                      placeholder="سعر البيع (د.ج)"
                      className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs"
                    />
                    <input
                      type="number"
                      min={1}
                      max={100}
                      required
                      value={newSizeConc}
                      onChange={(e) => setNewSizeConc(e.target.value)}
                      placeholder="نسبة المركز %"
                      className="min-h-[42px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-xs"
                    />
                    <button
                      type="submit"
                      className="col-span-2 sm:col-span-1 min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
                    >
                      إضافة الحجم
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
                <div className="max-w-md grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-[#191C28] border border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setOffersSection('MANAGE')}
                    className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      offersSection === 'MANAGE'
                        ? 'bg-[#D4AF37] text-[#12141D]'
                        : 'text-slate-600 dark:text-[#A0A5B8]'
                    }`}
                  >
                    <Tag className="w-4 h-4" />
                    <span>إدارة العروض</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOffersSection('ORDERS')}
                    className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                      offersSection === 'ORDERS'
                        ? 'bg-[#D4AF37] text-[#12141D]'
                        : 'text-slate-600 dark:text-[#A0A5B8]'
                    }`}
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>طلبات الزبائن</span>
                    {pendingOrdersCount > 0 && (
                      <span className="px-1.5 py-0.5 rounded-full bg-rose-600 text-white text-[10px] font-bold tabular-nums">
                        {pendingOrdersCount}
                      </span>
                    )}
                  </button>
                </div>

                {offersSection === 'ORDERS' && storeId ? (
                  <OfferOrdersPanel
                    storeId={storeId}
                    orders={offerOrders}
                    staffProfile={profile}
                    onFeedback={(msg) => setFeedback(msg)}
                  />
                ) : (
                  <>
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
                      className="min-h-[44px] rounded-xl bg-slate-50 dark:bg-[#12141D] border border-slate-200 dark:border-white/15 px-3 text-sm sm:col-span-2"
                    />
                  </div>

                  {/* Product Image Upload */}
                  <div className="rounded-2xl bg-slate-50 dark:bg-[#12141D] border border-dashed border-[#D4AF37]/40 p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-[#F8F9FA]">
                        <ImagePlus className="w-4 h-4 text-[#D4AF37]" />
                        <span>صورة المنتج</span>
                      </div>
                      <input
                        ref={offerFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleOfferImageSelected(e)}
                        className="hidden"
                      />
                      <button
                        type="button"
                        disabled={uploadingOfferImage}
                        onClick={() => offerFileInputRef.current?.click()}
                        className="min-h-[38px] px-4 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#D4AF37] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                      >
                        {uploadingOfferImage ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {uploadingOfferImage
                            ? 'جاري تجهيز الصورة...'
                            : offerImage
                              ? 'تغيير الصورة'
                              : 'رفع صورة من الجهاز'}
                        </span>
                      </button>
                    </div>

                    {offerImage ? (
                      <div className="relative rounded-xl overflow-hidden border border-slate-200 dark:border-white/10 max-w-xs">
                        <img
                          src={offerImage}
                          alt="معاينة صورة العرض"
                          referrerPolicy="no-referrer"
                          className="aspect-[4/3] w-full object-cover"
                        />
                        <button
                          type="button"
                          aria-label="إزالة الصورة"
                          onClick={() => setOfferImage('')}
                          className="absolute top-2 left-2 min-w-[30px] min-h-[30px] rounded-full bg-black/70 text-white flex items-center justify-center cursor-pointer hover:bg-rose-600"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <p className="text-[11px] text-slate-500 dark:text-[#A0A5B8]">
                        يمكنك رفع صورة مباشرة من الهاتف أو الكاميرا (تُضغط تلقائياً)، أو إدخال رابط صورة بالأسفل.
                      </p>
                    )}

                    <input
                      type="text"
                      dir="ltr"
                      value={offerImage.startsWith('data:') ? '' : offerImage}
                      onChange={(e) => setOfferImage(e.target.value)}
                      placeholder="أو الصق رابط صورة خارجي (اختياري)"
                      className="w-full min-h-[40px] rounded-xl bg-white dark:bg-[#191C28] border border-slate-200 dark:border-white/15 px-3 text-xs"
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
                    disabled={uploadingOfferImage || publishingOffer}
                    className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#12141D] text-sm font-bold inline-flex items-center gap-2 cursor-pointer disabled:opacity-60"
                  >
                    {publishingOffer && <Loader2 className="w-4 h-4 animate-spin" />}
                    <span>{publishingOffer ? 'جاري النشر...' : 'نشر العرض'}</span>
                  </button>
                </form>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {offers.map((o) => {
                    const publishDate = o.createdAt?.toDate
                      ? o.createdAt.toDate().toLocaleDateString('ar-DZ', {
                          day: '2-digit',
                          month: '2-digit',
                          year: 'numeric',
                        })
                      : '';
                    return (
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
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs text-[#D4AF37] font-bold tabular-nums">
                              {o.priceDzd.toLocaleString('en-US')} د.ج
                            </p>
                            {publishDate && (
                              <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-[#A0A5B8] tabular-nums">
                                <Calendar className="w-3.5 h-3.5 text-[#D4AF37]/80 shrink-0" />
                                <span>{publishDate}</span>
                              </p>
                            )}
                          </div>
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
                    );
                  })}
                </div>
                  </>
                )}
              </div>
            )}

            {tab === 'SETTINGS' && (
              <div className="space-y-6">
                <div className="max-w-2xl mx-auto grid grid-cols-2 gap-1.5 p-1.5 rounded-2xl bg-slate-200/70 dark:bg-[#191C28] border border-slate-200 dark:border-white/10">
                  <button
                    type="button"
                    onClick={() => setSettingsSection('STORE')}
                    className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      settingsSection === 'STORE'
                        ? 'bg-[#D4AF37] text-[#12141D]'
                        : 'text-slate-600 dark:text-[#A0A5B8]'
                    }`}
                  >
                    <Settings className="w-4 h-4" />
                    <span>بيانات المحل والولاء</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSettingsSection('GEOFENCE')}
                    className={`min-h-[40px] rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                      settingsSection === 'GEOFENCE'
                        ? 'bg-[#D4AF37] text-[#12141D]'
                        : 'text-slate-600 dark:text-[#A0A5B8]'
                    }`}
                  >
                    <Radar className="w-4 h-4" />
                    <span>Geofencing Settings</span>
                  </button>
                </div>

                {settingsSection === 'GEOFENCE' && store ? (
                  <GeofencingSettingsView
                    storeId={store.storeId}
                    storeName={store.name}
                    merchantProfile={profile}
                    offers={offers}
                    products={products}
                    onFeedback={(msg) => setFeedback(msg)}
                  />
                ) : (
                  <>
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
                />
                  </>
                )}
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
          initialProductId={pendingSaleDraft.productId}
          initialVolumeMl={pendingSaleDraft.volumeMl}
          onSuccess={(msg) => {
            setVerifiedPayload(null);
            setPendingSaleDraft({ productId: '', volumeMl: 30 });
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
