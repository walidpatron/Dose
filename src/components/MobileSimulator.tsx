import {useState} from 'react';
import {
  AlertTriangle,
  Award,
  BarChart3,
  Camera,
  Check,
  Clock,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Gift,
  Globe,
  History,
  ImagePlus,
  LayoutDashboard,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Moon,
  Package,
  Phone,
  Plus,
  QrCode,
  Ruler,
  ScanBarcode,
  Settings,
  Sparkles,
  Store,
  Sun,
  Tag,
  User,
  X,
} from 'lucide-react';
import {
  INITIAL_MERCHANT_CONTACT,
  STANDARD_VOLUMES_ML,
  type BottleSizeBarcode,
  type DailyOffer,
  type MerchantContactInfo,
  type RefillProduct,
  type RefillPurchase,
  type RefillSale,
} from '../data/perfumes';

type AppPersona = 'auth' | 'customer' | 'employee' | 'merchant';
type CustomerTab = 'loyalty' | 'offers' | 'history' | 'settings';
type MerchantTab = 'dashboard' | 'scanner' | 'inventory' | 'offers' | 'reports' | 'settings';
type ScannerMode = 'product' | 'loyalty';
type ReportPeriod = 'daily' | 'monthly' | 'annual';
type AppLang = 'ar' | 'fr' | 'en';
type AppDisplayTheme = 'dark' | 'light';

const SIM_I18N: Record<
  AppLang,
  {
    authTitle: string;
    authSubtitle: string;
    rolePicker: string;
    roleCustomer: string;
    roleEmployee: string;
    roleMerchant: string;
    loginTab: string;
    registerTab: string;
    fullNamePlaceholder: string;
    phonePlaceholder: string;
    passwordPlaceholder: string;
    phoneSubmitLogin: string;
    phoneSubmitRegister: string;
    orLabel: string;
    googleBtn: string;
    welcomePrefix: string;
    switchAccount: string;
    loyaltyCard: string;
    brandName: string;
    loyaltyDesc: string;
    rewardProgress: string;
    refillsUnit: string;
    sixthFree: string;
    liveOffers: string;
    viewAll: string;
    latestOffers: string;
    availableInStore: string;
    myHistory: string;
    tabLoyalty: string;
    tabOffers: string;
    tabHistory: string;
    tabSettings: string;
    merchantTitle: string;
    merchantSubtitle: string;
    employeeTitle: string;
    employeeSubtitle: string;
    signOut: string;
    todayRevenue: string;
    bottlesSold: string;
    reportsCta: string;
    reportsPeriods: string;
    availablePerfumes: string;
    totalStock: string;
    employeeLockNote: string;
    tabDashboard: string;
    tabScanner: string;
    tabInventory: string;
    tabMerchantOffers: string;
    tabReports: string;
    settingsTitle: string;
    languageSection: string;
    themeSection: string;
    themeBlack: string;
    themeWhite: string;
    contactSection: string;
    editContact: string;
    saveContact: string;
    cancel: string;
    shopName: string;
    ownerName: string;
    phone: string;
    whatsapp: string;
    email: string;
    address: string;
    workingHours: string;
    copiedPrefix: string;
    contactSaved: string;
  }
> = {
  ar: {
    authTitle: 'Dose للتعبئة الفاخرة',
    authSubtitle: 'سجّل دخولك برقم الهاتف وكلمة السر أو عبر حساب Google',
    rolePicker: 'اختر نوع الحساب لتجربة التوجيه التلقائي',
    roleCustomer: 'زبون',
    roleEmployee: 'موظف',
    roleMerchant: 'صاحب المحل',
    loginTab: 'تسجيل الدخول',
    registerTab: 'حساب جديد',
    fullNamePlaceholder: 'الاسم الكامل',
    phonePlaceholder: '0555 12 34 56',
    passwordPlaceholder: 'كلمة السر (6 أحرف فأكثر)',
    phoneSubmitLogin: 'دخول برقم الهاتف وكلمة السر',
    phoneSubmitRegister: 'إنشاء حساب برقم الهاتف',
    orLabel: 'أو',
    googleBtn: 'المتابعة عبر حساب Google',
    welcomePrefix: 'أهلاً بك،',
    switchAccount: 'تبديل الحساب',
    loyaltyCard: 'بطاقة الولاء 5+1',
    brandName: 'Dose الفاخرة',
    loyaltyDesc: 'امسح الرمز عند كل تعبئة لتحصل على القارورة السادسة مجاناً.',
    rewardProgress: 'تقدم المكافأة',
    refillsUnit: 'تعبئات',
    sixthFree: 'قارورتك السادسة مجاناً 🎁',
    liveOffers: 'عروض اليوم الحية',
    viewAll: 'عرض الكل',
    latestOffers: 'أحدث الزيوت والعروض اليومية',
    availableInStore: 'متوفر في المحل',
    myHistory: 'سجل عطوري السابقة',
    tabLoyalty: 'بطاقة الولاء',
    tabOffers: 'العروض اليومية',
    tabHistory: 'مشترياتي',
    tabSettings: 'الإعدادات',
    merchantTitle: 'لوحة صاحب المحل',
    merchantSubtitle: 'إدارة المبيعات والمخزون والولاء',
    employeeTitle: 'حساب الموظف',
    employeeSubtitle: 'الماسح والمخزون فقط · المداخيل مخفية',
    signOut: 'خروج',
    todayRevenue: 'مداخيل اليوم',
    bottlesSold: 'القارورات المباعة اليوم',
    reportsCta: 'تقارير المبيعات والمشتريات',
    reportsPeriods: 'يومي · شهري · سنوي',
    availablePerfumes: 'الأصناف المتوفرة',
    totalStock: 'إجمالي المخزون',
    employeeLockNote:
      'المداخيل اليومية والتقارير المالية وأسعار الشراء والبيع محجوبة عن حساب الموظف وتظهر لصاحب المحل فقط.',
    tabDashboard: 'الرئيسية',
    tabScanner: 'الماسح',
    tabInventory: 'المخزون',
    tabMerchantOffers: 'العروض',
    tabReports: 'التقارير',
    settingsTitle: 'الإعدادات',
    languageSection: 'لغة التطبيق',
    themeSection: 'لون شاشة العرض',
    themeBlack: 'الأسود (داكن)',
    themeWhite: 'الأبيض (فاتح)',
    contactSection: 'معلومات التواصل الخاصة بصاحب المحل',
    editContact: 'تعديل المعلومات',
    saveContact: 'حفظ التعديلات',
    cancel: 'إلغاء',
    shopName: 'اسم المحل',
    ownerName: 'صاحب المحل',
    phone: 'رقم الهاتف',
    whatsapp: 'واتساب',
    email: 'البريد الإلكتروني',
    address: 'عنوان المحل',
    workingHours: 'أوقات العمل',
    copiedPrefix: 'تم نسخ:',
    contactSaved: 'تم تحديث معلومات التواصل الخاصة بصاحب المحل',
  },
  fr: {
    authTitle: 'Dose — Parfumerie',
    authSubtitle: 'Connectez-vous par téléphone et mot de passe ou via Google',
    rolePicker: 'Choisissez le type de compte pour tester la redirection',
    roleCustomer: 'Client',
    roleEmployee: 'Employé',
    roleMerchant: 'Gérant',
    loginTab: 'Connexion',
    registerTab: 'Nouveau compte',
    fullNamePlaceholder: 'Nom complet',
    phonePlaceholder: '0555 12 34 56',
    passwordPlaceholder: 'Mot de passe (6 car. min)',
    phoneSubmitLogin: 'Connexion par téléphone',
    phoneSubmitRegister: 'Créer un compte téléphone',
    orLabel: 'ou',
    googleBtn: 'Continuer avec Google',
    welcomePrefix: 'Bienvenue,',
    switchAccount: 'Changer',
    loyaltyCard: 'Carte Fidélité 5+1',
    brandName: 'Dose Luxe',
    loyaltyDesc: 'Scannez ce code à chaque recharge pour obtenir le 6e flacon offert.',
    rewardProgress: 'Progression',
    refillsUnit: 'recharges',
    sixthFree: 'Votre 6e flacon est offert 🎁',
    liveOffers: 'Offres du jour',
    viewAll: 'Tout voir',
    latestOffers: 'Huiles & offres du jour',
    availableInStore: 'Disponible en boutique',
    myHistory: 'Historique de mes achats',
    tabLoyalty: 'Fidélité',
    tabOffers: 'Offres',
    tabHistory: 'Achats',
    tabSettings: 'Paramètres',
    merchantTitle: 'Tableau du Gérant',
    merchantSubtitle: 'Ventes, stock, offres & fidélité',
    employeeTitle: 'Compte Employé',
    employeeSubtitle: 'Scanner & stock · Revenus masqués',
    signOut: 'Sortir',
    todayRevenue: 'Recette du jour',
    bottlesSold: 'Flacons vendus aujourd’hui',
    reportsCta: 'Rapports ventes & achats',
    reportsPeriods: 'Jour · Mois · Année',
    availablePerfumes: 'Parfums disponibles',
    totalStock: 'Stock total',
    employeeLockNote:
      'Les recettes, rapports financiers et prix d’achat/vente sont masqués pour le compte employé.',
    tabDashboard: 'Accueil',
    tabScanner: 'Scanner',
    tabInventory: 'Stock',
    tabMerchantOffers: 'Offres',
    tabReports: 'Rapports',
    settingsTitle: 'Paramètres',
    languageSection: 'Langue de l’application',
    themeSection: 'Couleur d’affichage',
    themeBlack: 'Noir (Sombre)',
    themeWhite: 'Blanc (Clair)',
    contactSection: 'Coordonnées du propriétaire',
    editContact: 'Modifier',
    saveContact: 'Enregistrer',
    cancel: 'Annuler',
    shopName: 'Nom du magasin',
    ownerName: 'Propriétaire',
    phone: 'Téléphone',
    whatsapp: 'WhatsApp',
    email: 'E-mail',
    address: 'Adresse',
    workingHours: 'Horaires',
    copiedPrefix: 'Copié :',
    contactSaved: 'Coordonnées du propriétaire mises à jour',
  },
  en: {
    authTitle: 'Dose Perfumery',
    authSubtitle: 'Sign in with phone & password or continue with Google',
    rolePicker: 'Choose an account role to preview routing',
    roleCustomer: 'Customer',
    roleEmployee: 'Employee',
    roleMerchant: 'Owner',
    loginTab: 'Sign In',
    registerTab: 'New Account',
    fullNamePlaceholder: 'Full name',
    phonePlaceholder: '0555 12 34 56',
    passwordPlaceholder: 'Password (min 6 chars)',
    phoneSubmitLogin: 'Sign In with Phone',
    phoneSubmitRegister: 'Create Phone Account',
    orLabel: 'or',
    googleBtn: 'Continue with Google',
    welcomePrefix: 'Welcome,',
    switchAccount: 'Switch',
    loyaltyCard: '5+1 Loyalty Card',
    brandName: 'Dose Luxury',
    loyaltyDesc: 'Scan at every refill to earn your 6th bottle completely free.',
    rewardProgress: 'Reward Progress',
    refillsUnit: 'refills',
    sixthFree: 'Your 6th bottle is free 🎁',
    liveOffers: 'Today’s Live Offers',
    viewAll: 'View all',
    latestOffers: 'Latest Oils & Daily Offers',
    availableInStore: 'In Stock Now',
    myHistory: 'My Perfume History',
    tabLoyalty: 'Loyalty',
    tabOffers: 'Offers',
    tabHistory: 'History',
    tabSettings: 'Settings',
    merchantTitle: 'Owner Dashboard',
    merchantSubtitle: 'Sales, inventory, offers & loyalty',
    employeeTitle: 'Employee Account',
    employeeSubtitle: 'Scanner & stock · Revenues hidden',
    signOut: 'Exit',
    todayRevenue: 'Today’s Revenue',
    bottlesSold: 'Bottles Sold Today',
    reportsCta: 'Sales & Purchase Reports',
    reportsPeriods: 'Daily · Monthly · Annual',
    availablePerfumes: 'Available Scents',
    totalStock: 'Total Stock',
    employeeLockNote:
      'Daily revenue, financial reports, and cost/selling prices are hidden from employee accounts.',
    tabDashboard: 'Home',
    tabScanner: 'Scanner',
    tabInventory: 'Stock',
    tabMerchantOffers: 'Offers',
    tabReports: 'Reports',
    settingsTitle: 'Settings',
    languageSection: 'App Language',
    themeSection: 'Display Screen Color',
    themeBlack: 'Black (Dark)',
    themeWhite: 'White (Light)',
    contactSection: 'Shop Owner Contact Info',
    editContact: 'Edit Info',
    saveContact: 'Save Changes',
    cancel: 'Cancel',
    shopName: 'Shop Name',
    ownerName: 'Owner',
    phone: 'Phone',
    whatsapp: 'WhatsApp',
    email: 'Email',
    address: 'Address',
    workingHours: 'Working Hours',
    copiedPrefix: 'Copied:',
    contactSaved: 'Shop owner contact info updated',
  },
};

interface MobileSimulatorProps {
  products: RefillProduct[];
  bottleSizes: BottleSizeBarcode[];
  offers: DailyOffer[];
  sales: RefillSale[];
  purchases: RefillPurchase[];
  loyaltyCount: number;
  loyaltyVolumesMl: number[];
  onScanExistingProduct: (product: RefillProduct, bottleSize: BottleSizeBarcode) => boolean;
  onAddNewProduct: (product: Omit<RefillProduct, 'id'>) => void;
  onUpdateProductStockMl: (productId: string, stockMl: number) => void;
  onAddBottleSize: (size: Omit<BottleSizeBarcode, 'id'>) => void;
  onIncrementLoyalty: (volumeMl: number) => void;
  onClaimFreeBottle: () => void;
  onToggleOffer: (offerId: string) => void;
  onPublishOffer: (offer: Omit<DailyOffer, 'id'>) => void;
}

/** Deterministic crisp SVG QR matrix representing the customer's Firebase UID */
function CustomerQrSvg({uid}: {uid: string}) {
  const size = 13;
  const cells: boolean[] = [];
  let seed = 0;
  for (let i = 0; i < uid.length; i++) {
    seed = (seed * 31 + uid.charCodeAt(i)) >>> 0;
  }
  for (let r = 0; r < size; r++) {
    for (let c = 0; c < size; c++) {
      const inTopLeft = r < 4 && c < 4;
      const inTopRight = r < 4 && c >= size - 4;
      const inBottomLeft = r >= size - 4 && c < 4;
      if (inTopLeft || inTopRight || inBottomLeft) {
        const lr = r >= size - 4 ? r - (size - 4) : r;
        const lc = c >= size - 4 ? c - (size - 4) : c;
        const isBorder = lr === 0 || lr === 3 || lc === 0 || lc === 3;
        const isCenter = lr >= 1 && lr <= 2 && lc >= 1 && lc <= 2;
        cells.push(isBorder || isCenter);
      } else {
        seed = (seed * 1664525 + 1013904223) >>> 0;
        cells.push((seed & 1) === 1);
      }
    }
  }

  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      className="w-24 h-24 rounded-lg bg-[#F8F9FA] p-1.5"
      aria-label="رمز QR لبطاقة الولاء"
    >
      {cells.map((filled, idx) =>
        filled ? (
          <rect
            key={idx}
            x={idx % size}
            y={Math.floor(idx / size)}
            width="1"
            height="1"
            fill="#12141D"
          />
        ) : null,
      )}
    </svg>
  );
}

export function MobileSimulator({
  products,
  bottleSizes,
  offers,
  sales,
  purchases,
  loyaltyCount,
  loyaltyVolumesMl,
  onScanExistingProduct,
  onAddNewProduct,
  onUpdateProductStockMl,
  onAddBottleSize,
  onIncrementLoyalty,
  onClaimFreeBottle,
  onToggleOffer,
  onPublishOffer,
}: MobileSimulatorProps) {
  const [persona, setPersona] = useState<AppPersona>('customer');
  const [customerTab, setCustomerTab] = useState<CustomerTab>('loyalty');
  const [merchantTab, setMerchantTab] = useState<MerchantTab>('dashboard');
  const [scannerMode, setScannerMode] = useState<ScannerMode>('product');
  const [selectedLoyaltyVolumeMl, setSelectedLoyaltyVolumeMl] = useState<number>(50);
  const [reportPeriod, setReportPeriod] = useState<ReportPeriod>('daily');
  const [reportListType, setReportListType] = useState<'sales' | 'purchases'>('sales');

  // Global App Settings (every account): Language, Black/White Screen, Shop Owner Contact Info
  const [appLang, setAppLang] = useState<AppLang>('ar');
  const [appDisplayTheme, setAppDisplayTheme] = useState<AppDisplayTheme>('dark');
  const [showAuthSettingsSheet, setShowAuthSettingsSheet] = useState(false);
  const [merchantContact, setMerchantContact] = useState<MerchantContactInfo>(
    INITIAL_MERCHANT_CONTACT,
  );
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [contactDraft, setContactDraft] = useState<MerchantContactInfo>(
    INITIAL_MERCHANT_CONTACT,
  );

  // Auth Simulation state (Phone + Password & Google)
  const [selectedLoginRole, setSelectedLoginRole] = useState<'customer' | 'employee' | 'merchant'>('customer');
  const [authSubMode, setAuthSubMode] = useState<'login' | 'register'>('login');
  const [authFullName, setAuthFullName] = useState('');
  const [authPhone, setAuthPhone] = useState('0555 12 34 56');
  const [authPassword, setAuthPassword] = useState('123456');
  const [showAuthPassword, setShowAuthPassword] = useState(false);
  const [signedInName, setSignedInName] = useState('كريم');
  const [signedInContact, setSignedInContact] = useState('karim.dz@gmail.com');
  const [isGoogleSigningIn, setIsGoogleSigningIn] = useState(false);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);

  // Scanner state (perfume + bottle size barcode 5-200ml)
  const [selectedPerfumeId, setSelectedPerfumeId] = useState<string>(products[0]?.id ?? '');
  const [manualBarcodeInput, setManualBarcodeInput] = useState('');

  // Merchant modals / feedback
  const [showAddProductModal, setShowAddProductModal] = useState(false);
  const [barcodeEntryMode, setBarcodeEntryMode] = useState<'manual' | 'auto'>('auto');
  const [isAutoScanningBarcode, setIsAutoScanningBarcode] = useState(false);
  const [newProdBarcodeInput, setNewProdBarcodeInput] = useState('');
  const [newProdName, setNewProdName] = useState('');
  const [newProdNotes, setNewProdNotes] = useState('');
  const [newProdPricePerMl, setNewProdPricePerMl] = useState('60');
  const [newProdCostPerMl, setNewProdCostPerMl] = useState('25');
  const [newProdStockMl, setNewProdStockMl] = useState('2500');

  // Merchant Price & Stock Breakdown modal + Bottle Sizes modal
  const [priceDetailsProductId, setPriceDetailsProductId] = useState<string | null>(null);
  const [manualStockEditMl, setManualStockEditMl] = useState<string>('');
  const [showBottleSizesModal, setShowBottleSizesModal] = useState(false);
  const [customSizeVolumeMl, setCustomSizeVolumeMl] = useState('75');
  const [customSizeBarcode, setCustomSizeBarcode] = useState('SZ-075ML');

  const [showGiftDialog, setShowGiftDialog] = useState(false);
  const [loyaltySheetMsg, setLoyaltySheetMsg] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Offer publisher inputs
  const [offerTitle, setOfferTitle] = useState('');
  const [offerNotes, setOfferNotes] = useState('');
  const [offerPrice, setOfferPrice] = useState('1900');
  const [offerImageUrl, setOfferImageUrl] = useState<string>('');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2600);
  };

  const openAddProductModal = (prefilledBarcode = '') => {
    setNewProdBarcodeInput(prefilledBarcode);
    setBarcodeEntryMode(prefilledBarcode ? 'manual' : 'auto');
    setIsAutoScanningBarcode(false);
    setShowAddProductModal(true);
  };

  const triggerAutoBarcodeCapture = () => {
    if (isAutoScanningBarcode) return;
    setIsAutoScanningBarcode(true);
    setTimeout(() => {
      const detected = `613000${Math.floor(100000 + Math.random() * 899999)}`;
      setNewProdBarcodeInput(detected);
      setIsAutoScanningBarcode(false);
      showToast(`تم التقاط الباركود آلياً: ${detected}`);
    }, 550);
  };

  const now = new Date();
  const startOfTodayMs = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfMonthMs = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const startOfYearMs = new Date(now.getFullYear(), 0, 1).getTime();

  const periodStartMs =
    reportPeriod === 'daily'
      ? startOfTodayMs
      : reportPeriod === 'monthly'
        ? startOfMonthMs
        : startOfYearMs;

  const periodLabelAr =
    reportPeriod === 'daily'
      ? 'اليوم'
      : reportPeriod === 'monthly'
        ? 'هذا الشهر'
        : 'هذه السنة';

  const todaySales = sales.filter((s) => s.createdAtMs >= startOfTodayMs);
  const todayRevenueDzd = todaySales.reduce((sum, s) => sum + s.amountDzd, 0);
  const todayBottlesSold = todaySales.length;

  const periodSales = sales.filter((s) => s.createdAtMs >= periodStartMs);
  const periodPurchases = purchases.filter((p) => p.createdAtMs >= periodStartMs);
  const periodSalesTotalDzd = periodSales.reduce((sum, s) => sum + s.amountDzd, 0);
  const periodSalesMl = periodSales.reduce((sum, s) => sum + s.volumeMl, 0);
  const periodPurchasesTotalDzd = periodPurchases.reduce((sum, p) => sum + p.totalCostDzd, 0);
  const periodPurchasesMl = periodPurchases.reduce((sum, p) => sum + p.volumeMl, 0);
  const periodNetDzd = periodSalesTotalDzd - periodPurchasesTotalDzd;
  const maxComparisonDzd = Math.max(1, periodSalesTotalDzd, periodPurchasesTotalDzd);

  const totalStockMl = products.reduce((sum, p) => sum + p.stockMl, 0);
  const lowStockCount = products.filter((p) => p.stockMl <= p.minStockAlertMl).length;
  const activeOffers = offers.filter((o) => o.isActive);
  const customerHistory = sales.filter((s) => s.customerUid === 'cust_karim_dz');
  const activeScannerPerfume =
    products.find((p) => p.id === selectedPerfumeId) ?? products[0];
  const inspectedProduct =
    products.find((p) => p.id === priceDetailsProductId) ?? null;

  const calculatedFreeBottleMl =
    loyaltyVolumesMl.length > 0
      ? Math.max(
          5,
          Math.min(
            200,
            Math.round(
              loyaltyVolumesMl.reduce((sum, v) => sum + v, 0) /
                loyaltyVolumesMl.length,
            ),
          ),
        )
      : 30;

  const executeBottleSizeSale = (perfume: RefillProduct, size: BottleSizeBarcode) => {
    if (size.volumeMl < 5 || size.volumeMl > 200) {
      showToast('البيع متاح فقط لأحجام القارورات من 5 ملل حتى 200 ملل');
      return;
    }
    const ok = onScanExistingProduct(perfume, size);
    if (!ok) {
      showToast(`المخزون المتبقي (${perfume.stockMl} ملل) لا يكفي لتعبئة ${size.volumeMl} ملل`);
      return;
    }
    setSelectedLoyaltyVolumeMl(size.volumeMl);
    const totalDzd = perfume.sellingPricePerMlDzd * size.volumeMl;
    showToast(
      persona === 'merchant'
        ? `تم بيع ${size.volumeMl} ملل من "${perfume.name}" (${totalDzd.toLocaleString('en-US')} د.ج)`
        : `تم خصم ${size.volumeMl} ملل من "${perfume.name}"`,
    );
  };

  const handleBarcodeSubmit = (rawCode: string) => {
    const code = rawCode.trim();
    if (!code) return;

    const matchedPerfume = products.find((p) => p.barcode === code);
    if (matchedPerfume) {
      setSelectedPerfumeId(matchedPerfume.id);
      setManualBarcodeInput('');
      showToast(`تم تحديد "${matchedPerfume.name}" (${matchedPerfume.stockMl} ملل) — امسح باركود الحجم`);
      return;
    }

    const matchedSize = bottleSizes.find((s) => s.barcode.toUpperCase() === code.toUpperCase());
    if (matchedSize) {
      if (!activeScannerPerfume) {
        showToast('يرجى تحديد العطر أولاً قبل مسح باركود الحجم');
        return;
      }
      setManualBarcodeInput('');
      executeBottleSizeSale(activeScannerPerfume, matchedSize);
      return;
    }

    if (persona === 'merchant') {
      openAddProductModal(code);
      setManualBarcodeInput('');
    } else {
      showToast('باركود غير مسجل — يرجى إبلاغ صاحب المحل لتسجيله');
    }
  };

  const handleLoyaltyQrScan = (stampVolumeMl = selectedLoyaltyVolumeMl) => {
    if (loyaltyCount >= 5) {
      setShowGiftDialog(true);
    } else {
      const nextVolumes = [...loyaltyVolumesMl, stampVolumeMl];
      const nextAvgMl = Math.round(
        nextVolumes.reduce((sum, v) => sum + v, 0) / nextVolumes.length,
      );
      onIncrementLoyalty(stampVolumeMl);
      setLoyaltySheetMsg(
        `تمت إضافة ختم (${stampVolumeMl} ملل) · الرصيد ${loyaltyCount + 1}/5 · متوسط المجانية المتوقع: ${nextAvgMl} ملل`,
      );
      setTimeout(() => setLoyaltySheetMsg(null), 3200);
    }
  };

  const handleCreateProductFromScan = () => {
    const cleanBarcode = newProdBarcodeInput.trim();
    if (!cleanBarcode || !newProdName.trim()) {
      showToast('يرجى إدخال اسم العطر والباركود (آلياً أو يدوياً)');
      return;
    }
    const stockVal = Math.max(0, Math.floor(Number(newProdStockMl) || 0));
    onAddNewProduct({
      name: newProdName.trim(),
      scentNotes: newProdNotes.trim() || 'عود · عنبر · مسك',
      barcode: cleanBarcode,
      sellingPricePerMlDzd: Math.max(0, Number(newProdPricePerMl) || 50),
      costPricePerMlDzd: Math.max(0, Number(newProdCostPerMl) || 22),
      stockMl: stockVal,
      minStockAlertMl: 250,
      imageUrl: products[0].imageUrl,
    });
    setShowAddProductModal(false);
    setNewProdBarcodeInput('');
    setNewProdName('');
    setNewProdNotes('');
    showToast(`تمت إضافة العطر بمخزون ${stockVal.toLocaleString('en-US')} ملل`);
  };

  const t = SIM_I18N[appLang];
  const isLight = appDisplayTheme === 'light';
  const simDir = appLang === 'ar' ? 'rtl' : 'ltr';
  const simScreenBg = isLight
    ? 'bg-[#F8F9FA] text-[#12141D]'
    : 'bg-[#12141D] text-[#F8F9FA]';
  const simCardBg = isLight
    ? 'bg-white border-[#E2E5EE] shadow-sm'
    : 'bg-[#191C28] border-white/10';
  const simInsetBg = isLight
    ? 'bg-[#F1F3F8] border-[#E2E5EE] text-[#12141D]'
    : 'bg-[#12141D] border-white/10 text-[#F8F9FA]';
  const simText = isLight ? 'text-[#12141D]' : 'text-[#F8F9FA]';
  const simMuted = isLight ? 'text-[#5A6075]' : 'text-[#A0A5B8]';
  const simGoldText = isLight ? 'text-[#9E7B14]' : 'text-[#D4AF37]';
  const simDivider = isLight ? 'border-[#E2E5EE]' : 'border-white/10';

  const renderSettingsPanel = (canEditContact: boolean) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h4 className={`text-sm font-bold ${simGoldText}`}>{t.settingsTitle}</h4>
        <span className={`text-[10.5px] ${simMuted}`}>
          {appLang.toUpperCase()} · {isLight ? t.themeWhite : t.themeBlack}
        </span>
      </div>

      {/* 1. Language Switcher: Arabic / French / English */}
      <div className={`rounded-2xl border p-3.5 space-y-2.5 ${simCardBg}`}>
        <div className="flex items-center gap-2">
          <Globe className={`w-4 h-4 ${simGoldText}`} />
          <p className={`text-xs font-bold ${simText}`}>{t.languageSection}</p>
        </div>
        <div className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl border ${simInsetBg}`}>
          {(
            [
              {id: 'ar', label: 'العربية'},
              {id: 'fr', label: 'Français'},
              {id: 'en', label: 'English'},
            ] as const
          ).map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => setAppLang(lang.id)}
              className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                appLang === lang.id
                  ? 'bg-[#D4AF37] text-[#12141D]'
                  : `${simMuted}`
              }`}
            >
              {lang.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Display Screen Color: Black (Dark) / White (Light) */}
      <div className={`rounded-2xl border p-3.5 space-y-2.5 ${simCardBg}`}>
        <div className="flex items-center gap-2">
          {isLight ? (
            <Sun className={`w-4 h-4 ${simGoldText}`} />
          ) : (
            <Moon className={`w-4 h-4 ${simGoldText}`} />
          )}
          <p className={`text-xs font-bold ${simText}`}>{t.themeSection}</p>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setAppDisplayTheme('dark')}
            className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
              appDisplayTheme === 'dark'
                ? `border-[#D4AF37] ${isLight ? 'bg-[#FFF9E6]' : 'bg-[#12141D]'}`
                : `${simCardBg}`
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-[#12141D] border border-[#D4AF37] shrink-0" />
            <span className={`text-[11px] font-bold ${appDisplayTheme === 'dark' ? simGoldText : simText}`}>
              {t.themeBlack}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setAppDisplayTheme('light')}
            className={`p-2.5 rounded-xl border flex items-center gap-2 cursor-pointer transition-colors ${
              appDisplayTheme === 'light'
                ? `border-[#D4AF37] ${isLight ? 'bg-[#FFF9E6]' : 'bg-[#212536]'}`
                : `${simCardBg}`
            }`}
          >
            <span className="w-5 h-5 rounded-full bg-[#FFFFFF] border border-[#D4AF37] shrink-0" />
            <span className={`text-[11px] font-bold ${appDisplayTheme === 'light' ? simGoldText : simText}`}>
              {t.themeWhite}
            </span>
          </button>
        </div>
      </div>

      {/* 3. Shop Owner Contact Info Box */}
      <div className={`rounded-2xl border border-[#D4AF37]/45 p-3.5 space-y-2.5 ${simCardBg}`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Store className={`w-4 h-4 shrink-0 ${simGoldText}`} />
            <p className={`text-xs font-bold truncate ${simGoldText}`}>
              {t.contactSection}
            </p>
          </div>
          {canEditContact && !isEditingContact && (
            <button
              type="button"
              onClick={() => {
                setContactDraft(merchantContact);
                setIsEditingContact(true);
              }}
              className={`inline-flex items-center gap-1 text-[10.5px] font-bold cursor-pointer shrink-0 ${simGoldText}`}
            >
              <Edit3 className="w-3 h-3" />
              <span>{t.editContact}</span>
            </button>
          )}
        </div>

        {canEditContact && isEditingContact ? (
          <div className="space-y-2 pt-1">
            {(
              [
                {key: 'shopName', label: t.shopName, dir: simDir},
                {key: 'ownerName', label: t.ownerName, dir: simDir},
                {key: 'phone', label: t.phone, dir: 'ltr'},
                {key: 'whatsapp', label: t.whatsapp, dir: 'ltr'},
                {key: 'email', label: t.email, dir: 'ltr'},
                {key: 'address', label: t.address, dir: simDir},
                {key: 'workingHours', label: t.workingHours, dir: 'ltr'},
              ] as const
            ).map((field) => (
              <div key={field.key}>
                <label className={`block text-[10px] mb-0.5 ${simMuted}`}>
                  {field.label}
                </label>
                <input
                  type="text"
                  dir={field.dir}
                  value={contactDraft[field.key]}
                  onChange={(e) =>
                    setContactDraft((prev) => ({
                      ...prev,
                      [field.key]: e.target.value,
                    }))
                  }
                  className={`w-full rounded-lg border px-2.5 py-1.5 text-[11px] ${simInsetBg}`}
                />
              </div>
            ))}
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => setIsEditingContact(false)}
                className={`flex-1 py-2 rounded-xl border text-[11px] font-semibold cursor-pointer ${simCardBg} ${simText}`}
              >
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  setMerchantContact(contactDraft);
                  setIsEditingContact(false);
                  showToast(t.contactSaved);
                }}
                className="flex-1 py-2 rounded-xl bg-[#D4AF37] text-[#12141D] text-[11px] font-bold cursor-pointer"
              >
                {t.saveContact}
              </button>
            </div>
          </div>
        ) : (
          <div className={`divide-y ${simDivider}`}>
            {(
              [
                {icon: Store, label: t.shopName, value: merchantContact.shopName, ltr: false, copyable: false},
                {icon: User, label: t.ownerName, value: merchantContact.ownerName, ltr: false, copyable: false},
                {icon: Phone, label: t.phone, value: merchantContact.phone, ltr: true, copyable: true},
                {icon: MessageCircle, label: t.whatsapp, value: merchantContact.whatsapp, ltr: true, copyable: true},
                {icon: Mail, label: t.email, value: merchantContact.email, ltr: true, copyable: true},
                {icon: MapPin, label: t.address, value: merchantContact.address, ltr: false, copyable: false},
                {icon: Clock, label: t.workingHours, value: merchantContact.workingHours, ltr: true, copyable: false},
              ] as const
            ).map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.label} className="py-2 flex items-center justify-between gap-2">
                  <div className="flex items-start gap-2 min-w-0">
                    <Icon className={`w-3.5 h-3.5 mt-0.5 shrink-0 ${simGoldText}`} />
                    <div className="min-w-0">
                      <p className={`text-[9.5px] ${simMuted}`}>{row.label}</p>
                      <p
                        dir={row.ltr ? 'ltr' : undefined}
                        className={`text-[11px] font-semibold truncate ${simText}`}
                      >
                        {row.value}
                      </p>
                    </div>
                  </div>
                  {row.copyable && (
                    <button
                      type="button"
                      onClick={() => {
                        if (typeof navigator !== 'undefined' && navigator.clipboard) {
                          navigator.clipboard.writeText(row.value).catch(() => {});
                        }
                        showToast(`${t.copiedPrefix} ${row.value}`);
                      }}
                      aria-label={row.label}
                      className={`p-1.5 rounded-lg cursor-pointer shrink-0 ${simMuted} hover:text-[#D4AF37]`}
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
      {/* Right side in RTL: Role & Scenario Controller */}
      <div className="lg:col-span-5 space-y-6">
        <div>
          <h3 className="text-2xl font-bold text-[#F8F9FA] leading-snug">
            محاكي تطبيق محل تعبئة العطور
          </h3>
          <p className="mt-2 text-sm text-[#A0A5B8] leading-relaxed">
            تنقل بين شاشة الدخول، وواجهة الزبون، وحساب الموظف، ولوحة صاحب المحل، وجرّب الإعدادات في كل حساب (العربية / الفرنسية / الإنجليزية، الشاشة السوداء أو البيضاء، ومعلومات التواصل مع صاحب المحل).
          </p>
        </div>

        <div className="rounded-2xl bg-[#191C28] border border-white/10 p-5 space-y-5">
          <div>
            <p className="text-xs font-semibold text-[#D4AF37] mb-3">
              اختر الواجهة النشطة للمعاينة
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {(
                [
                  {id: 'auth', label: 'دخول Google'},
                  {id: 'customer', label: 'الزبون'},
                  {id: 'employee', label: 'الموظف'},
                  {id: 'merchant', label: 'صاحب المحل'},
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setPersona(item.id);
                    if (
                      item.id === 'employee' &&
                      (merchantTab === 'offers' || merchantTab === 'reports')
                    ) {
                      setMerchantTab('dashboard');
                    }
                  }}
                  className={`min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    persona === item.id
                      ? 'bg-[#D4AF37] text-[#12141D]'
                      : 'bg-[#12141D] text-[#F8F9FA]/85 border border-white/10 hover:border-[#D4AF37]/40'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 space-y-3">
            <p className="text-xs font-semibold text-[#D4AF37]">
              تجربة التعبئة بالملل (5–200 ملل) والولاء 5+1
            </p>
            <div className="flex items-center justify-between text-xs text-[#A0A5B8]">
              <span>أختام الزبون الحالية:</span>
              <span className="font-bold text-[#F8F9FA] tabular-nums">{loyaltyCount} / 5</span>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setPersona(persona === 'employee' ? 'employee' : 'merchant');
                  setMerchantTab('scanner');
                  setScannerMode('loyalty');
                  handleLoyaltyQrScan(selectedLoyaltyVolumeMl);
                }}
                className="px-3 py-2.5 rounded-xl bg-[#12141D] border border-white/10 hover:border-[#D4AF37]/50 text-xs font-semibold text-[#F8F9FA] cursor-pointer"
              >
                مسح QR الزبون (+{selectedLoyaltyVolumeMl} ملل)
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetRole = persona === 'employee' ? 'employee' : 'merchant';
                  const size50 = bottleSizes.find((b) => b.volumeMl === 50) ?? bottleSizes[0];
                  setPersona(targetRole);
                  setMerchantTab('scanner');
                  setScannerMode('product');
                  if (products[0] && size50) {
                    executeBottleSizeSale(products[0], size50);
                  }
                }}
                className="px-3 py-2.5 rounded-xl bg-[#12141D] border border-white/10 hover:border-[#D4AF37]/50 text-xs font-semibold text-[#F8F9FA] cursor-pointer"
              >
                مسح قارورة 50 ملل (-50ml)
              </button>
            </div>
          </div>

          <div className="border-t border-white/10 pt-4 space-y-1.5 text-xs text-[#A0A5B8]">
            <p className="font-semibold text-[#F8F9FA]">المخزون بالملل وصلاحيات الموظف:</p>
            <p>
              يُعرض مخزون كل عطر بالملل (إدخال يدوي غير محدود)، وتُباع القارورات من 5 إلى 200 ملل بمسح باركود الحجم. يطّلع صاحب المحل على أسعار الشراء والبيع والمداخيل بينما تُحجب عن الموظف.
            </p>
          </div>
        </div>
      </div>

      {/* Left side in RTL: Android Phone Frame */}
      <div className="lg:col-span-7 flex justify-center">
        <div className="w-full max-w-[390px] rounded-[42px] bg-[#0B0D14] p-3 border border-[#D4AF37]/30 shadow-2xl shadow-black/60">
          <div
            dir={simDir}
            className={`relative h-[710px] rounded-[32px] overflow-hidden flex flex-col border transition-colors ${simScreenBg} ${
              isLight ? 'border-[#D5DAE5]' : 'border-white/10'
            }`}
          >
            {/* Status Bar */}
            <div
              className={`flex items-center justify-between px-6 pt-3 pb-2 text-[11px] shrink-0 transition-colors ${
                isLight
                  ? 'bg-white text-[#12141D] border-b border-[#E2E5EE]'
                  : 'bg-[#12141D] text-[#F8F9FA]/80'
              }`}
            >
              <span className="tabular-nums font-semibold">12:30</span>
              <div className="w-20 h-4 rounded-full bg-black/85 border border-white/10" />
              <span className="tabular-nums">
                DZD · {appLang.toUpperCase()}
              </span>
            </div>

            {toast && (
              <div
                className={`absolute bottom-20 left-4 right-4 z-40 rounded-xl border border-[#D4AF37]/50 px-3.5 py-2.5 text-xs shadow-lg flex items-center justify-between gap-2 ${
                  isLight ? 'bg-white text-[#12141D]' : 'bg-[#202434] text-[#F8F9FA]'
                }`}
              >
                <span>{toast}</span>
                <Check className="w-4 h-4 text-[#D4AF37] shrink-0" />
              </div>
            )}

            {/* Loyalty Success Bottom Sheet (Staff only) */}
            {(persona === 'merchant' || persona === 'employee') && loyaltySheetMsg && (
              <div className="absolute inset-x-0 bottom-16 z-40 mx-3 rounded-2xl bg-[#191C28] border border-[#D4AF37] p-4 shadow-2xl flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-[#D4AF37]/20 flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5 text-[#D4AF37]" />
                </div>
                <p className="text-xs font-semibold text-[#F8F9FA] leading-relaxed">
                  {loyaltySheetMsg}
                </p>
              </div>
            )}

            {/* 5+1 Celebration Dialog (Staff-only Average Free Volume) */}
            {(persona === 'merchant' || persona === 'employee') && showGiftDialog && (
              <div className="absolute inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-5">
                <div className="w-full rounded-2xl bg-[#191C28] border border-[#D4AF37] p-5 text-center space-y-3.5">
                  <div className="w-14 h-14 mx-auto rounded-full bg-[#D4AF37]/20 border border-[#D4AF37] flex items-center justify-center">
                    <Gift className="w-7 h-7 text-[#D4AF37]" />
                  </div>
                  <h4 className="text-base font-bold text-[#D4AF37]">
                    الزبون يستحق قارورة مجانية 5+1
                  </h4>
                  <div className="rounded-xl bg-[#12141D] border border-[#D4AF37]/40 p-3 space-y-1.5">
                    <p className="text-[10px] text-[#A0A5B8]">
                      خاص بصاحب المحل والموظف فقط (مخفي عن الزبون)
                    </p>
                    <p className="text-[11px] text-[#F8F9FA] tabular-nums">
                      الأحجام الـ 5: {loyaltyVolumesMl.map((v) => `${v} ملل`).join(' + ')}
                    </p>
                    <p className="text-sm font-extrabold text-[#D4AF37] tabular-nums">
                      حجم القارورة المجانية (المتوسط): {calculatedFreeBottleMl} ملل
                    </p>
                  </div>
                  <p className="text-[11px] text-[#A0A5B8] leading-relaxed">
                    بتأكيد التسليم سيتم تصفير العداد إلى 0 وتسجيل الهدية ({calculatedFreeBottleMl} ملل).
                  </p>
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() => setShowGiftDialog(false)}
                      className="flex-1 py-2.5 rounded-xl border border-white/15 text-xs text-[#F8F9FA] cursor-pointer"
                    >
                      إلغاء
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClaimFreeBottle();
                        setShowGiftDialog(false);
                        showToast(`تم تسليم القارورة المجانية (${calculatedFreeBottleMl} ملل) وتصفير العداد`);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
                    >
                      تسليم {calculatedFreeBottleMl} ملل مجاناً
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Add New Product Modal (Auto/Manual Barcode + Unlimited ml) */}
            {showAddProductModal && (
              <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
                <div className="w-full max-h-[640px] overflow-y-auto luxury-scroll rounded-2xl bg-[#191C28] border border-[#D4AF37]/40 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-bold text-[#D4AF37]">إضافة عطر جديد بالمخزون (ملل)</p>
                    <button
                      type="button"
                      onClick={() => setShowAddProductModal(false)}
                      className="text-[#A0A5B8] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Auto vs Manual Barcode Selector */}
                  <div className="rounded-xl bg-[#12141D] border border-white/10 p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#191C28]">
                      <button
                        type="button"
                        onClick={() => setBarcodeEntryMode('auto')}
                        className={`py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          barcodeEntryMode === 'auto'
                            ? 'bg-[#D4AF37] text-[#12141D]'
                            : 'text-[#A0A5B8]'
                        }`}
                      >
                        <Camera className="w-3.5 h-3.5" />
                        <span>مسح باركود آلي</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBarcodeEntryMode('manual')}
                        className={`py-1.5 rounded-md text-[10.5px] font-bold flex items-center justify-center gap-1 cursor-pointer ${
                          barcodeEntryMode === 'manual'
                            ? 'bg-[#D4AF37] text-[#12141D]'
                            : 'text-[#A0A5B8]'
                        }`}
                      >
                        <ScanBarcode className="w-3.5 h-3.5" />
                        <span>إدخال يدوي</span>
                      </button>
                    </div>

                    {barcodeEntryMode === 'auto' ? (
                      <div className="space-y-2">
                        <button
                          type="button"
                          onClick={triggerAutoBarcodeCapture}
                          disabled={isAutoScanningBarcode}
                          className="w-full py-2.5 px-3 rounded-xl bg-[#191C28] border border-dashed border-[#D4AF37]/60 text-[11px] font-bold text-[#D4AF37] flex items-center justify-center gap-2 cursor-pointer"
                        >
                          <ScanBarcode className="w-4 h-4" />
                          <span>
                            {isAutoScanningBarcode
                              ? 'جاري قراءة الباركود بالكاميرا...'
                              : 'اضغط لمسح الباركود آلياً'}
                          </span>
                        </button>
                        {newProdBarcodeInput && (
                          <div className="flex items-center justify-between text-[11px] px-1">
                            <span className="text-[#A0A5B8]">الباركود الملتقط:</span>
                            <span dir="ltr" className="font-mono font-bold text-[#2EB872]">
                              {newProdBarcodeInput}
                            </span>
                          </div>
                        )}
                      </div>
                    ) : (
                      <input
                        type="text"
                        dir="ltr"
                        value={newProdBarcodeInput}
                        onChange={(e) => setNewProdBarcodeInput(e.target.value)}
                        placeholder="أدخل رمز الباركود يدوياً (مثلاً 613000105500)"
                        className="w-full rounded-lg bg-[#191C28] border border-white/15 px-3 py-2 text-xs font-mono text-[#F8F9FA]"
                      />
                    )}
                  </div>

                  <input
                    type="text"
                    value={newProdName}
                    onChange={(e) => setNewProdName(e.target.value)}
                    placeholder="اسم العطر (مثلاً: مسك الليل)"
                    className="w-full rounded-xl bg-[#12141D] border border-white/10 px-3 py-2 text-xs text-[#F8F9FA]"
                  />
                  <input
                    type="text"
                    value={newProdNotes}
                    onChange={(e) => setNewProdNotes(e.target.value)}
                    placeholder="النوتات العطرية"
                    className="w-full rounded-xl bg-[#12141D] border border-white/10 px-3 py-2 text-xs text-[#F8F9FA]"
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="block text-[9px] text-[#A0A5B8] mb-1">سعر الشراء / ملل</label>
                      <input
                        type="number"
                        min={0}
                        value={newProdCostPerMl}
                        onChange={(e) => setNewProdCostPerMl(e.target.value)}
                        className="w-full rounded-xl bg-[#12141D] border border-white/10 px-2 py-2 text-xs text-[#F8F9FA] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-[#A0A5B8] mb-1">سعر البيع / ملل</label>
                      <input
                        type="number"
                        min={0}
                        value={newProdPricePerMl}
                        onChange={(e) => setNewProdPricePerMl(e.target.value)}
                        className="w-full rounded-xl bg-[#12141D] border border-white/10 px-2 py-2 text-xs text-[#F8F9FA] tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="block text-[9px] text-[#A0A5B8] mb-1">المخزون (ملل)</label>
                      <input
                        type="number"
                        min={0}
                        value={newProdStockMl}
                        onChange={(e) => setNewProdStockMl(e.target.value)}
                        placeholder="غير محدود"
                        className="w-full rounded-xl bg-[#12141D] border border-white/10 px-2 py-2 text-xs text-[#F8F9FA] tabular-nums"
                      />
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCreateProductFromScan}
                    className="w-full py-2.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
                  >
                    حفظ العطر في Firestore
                  </button>
                </div>
              </div>
            )}

            {/* Merchant Purchase/Selling Price Breakdown & Unlimited Stock Modal */}
            {persona === 'merchant' && inspectedProduct && (
              <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-3">
                <div className="w-full max-h-[640px] overflow-y-auto luxury-scroll rounded-2xl bg-[#191C28] border border-[#D4AF37]/50 p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-[#D4AF37]">{inspectedProduct.name}</p>
                      <p className="text-[11px] text-[#A0A5B8] tabular-nums">
                        المخزون الحالي: {inspectedProduct.stockMl.toLocaleString('en-US')} ملل
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setPriceDetailsProductId(null)}
                      className="text-[#A0A5B8] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Per-ml summary */}
                  <div className="grid grid-cols-3 gap-2">
                    <div className="rounded-xl bg-[#12141D] border border-white/10 p-2.5">
                      <p className="text-[9px] text-[#A0A5B8]">سعر الشراء / ملل</p>
                      <p className="text-xs font-bold text-[#F8F9FA] mt-0.5 tabular-nums">
                        {inspectedProduct.costPricePerMlDzd} د.ج
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#12141D] border border-[#D4AF37]/45 p-2.5">
                      <p className="text-[9px] text-[#A0A5B8]">سعر البيع / ملل</p>
                      <p className="text-xs font-bold text-[#D4AF37] mt-0.5 tabular-nums">
                        {inspectedProduct.sellingPricePerMlDzd} د.ج
                      </p>
                    </div>
                    <div className="rounded-xl bg-[#12141D] border border-white/10 p-2.5">
                      <p className="text-[9px] text-[#A0A5B8]">الربح / ملل</p>
                      <p className="text-xs font-bold text-[#2EB872] mt-0.5 tabular-nums">
                        +{inspectedProduct.sellingPricePerMlDzd - inspectedProduct.costPricePerMlDzd} د.ج
                      </p>
                    </div>
                  </div>

                  {/* Manual Unlimited Stock Entry */}
                  <div className="rounded-xl bg-[#12141D] border border-white/10 p-2.5 space-y-2">
                    <p className="text-[10px] font-semibold text-[#F8F9FA]">
                      تعديل حجم المخزون يدوياً بالملل (غير محدود)
                    </p>
                    <div className="flex gap-2">
                      <input
                        type="number"
                        min={0}
                        value={manualStockEditMl}
                        onChange={(e) => setManualStockEditMl(e.target.value)}
                        placeholder="أدخل الحجم بالملل"
                        className="flex-1 rounded-lg bg-[#191C28] border border-white/15 px-2.5 py-1.5 text-xs text-[#F8F9FA] tabular-nums"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const parsed = Number(manualStockEditMl);
                          if (Number.isNaN(parsed) || parsed < 0) return;
                          onUpdateProductStockMl(inspectedProduct.id, parsed);
                          showToast(`تم تحديث مخزون "${inspectedProduct.name}" إلى ${Math.floor(parsed).toLocaleString('en-US')} ملل`);
                        }}
                        className="px-3 py-1.5 rounded-lg bg-[#D4AF37] text-[#12141D] text-[11px] font-bold cursor-pointer"
                      >
                        تحديث
                      </button>
                    </div>
                  </div>

                  {/* Volume Purchase & Selling Price Table (5 to 200ml) */}
                  <div className="space-y-1.5">
                    <p className="text-[11px] font-bold text-[#F8F9FA]">
                      أسعار الشراء والبيع للأحجام (5 إلى 200 ملل)
                    </p>
                    <div className="rounded-xl bg-[#12141D] border border-white/10 divide-y divide-white/5">
                      {STANDARD_VOLUMES_ML.map((vol) => {
                        const buy = inspectedProduct.costPricePerMlDzd * vol;
                        const sell = inspectedProduct.sellingPricePerMlDzd * vol;
                        const profit = sell - buy;
                        return (
                          <div
                            key={vol}
                            className="px-2.5 py-1.5 flex items-center justify-between text-[11px] tabular-nums"
                          >
                            <span className="font-bold text-[#F8F9FA] w-14">{vol} ملل</span>
                            <span className="text-[#A0A5B8]">شراء: {buy.toLocaleString('en-US')}</span>
                            <span className="font-bold text-[#D4AF37]">بيع: {sell.toLocaleString('en-US')} د.ج</span>
                            <span className="text-[#2EB872]">+{profit.toLocaleString('en-US')}</span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Bottle Sizes Barcode Manager Modal (5 to 200ml) */}
            {persona === 'merchant' && showBottleSizesModal && (
              <div className="absolute inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3">
                <div className="w-full max-h-[620px] overflow-y-auto luxury-scroll rounded-2xl bg-[#191C28] border border-[#D4AF37]/50 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold text-[#D4AF37]">
                      باركود أحجام القارورات (5 إلى 200 ملل)
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowBottleSizesModal(false)}
                      className="text-[#A0A5B8] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="rounded-xl bg-[#12141D] border border-white/10 p-2.5 space-y-2">
                    <p className="text-[10px] text-[#A0A5B8]">إضافة باركود لحجم جديد (5–200 ملل)</p>
                    <div className="grid grid-cols-3 gap-1.5">
                      <input
                        type="number"
                        min={5}
                        max={200}
                        value={customSizeVolumeMl}
                        onChange={(e) => setCustomSizeVolumeMl(e.target.value)}
                        placeholder="ملل"
                        className="rounded-lg bg-[#191C28] border border-white/10 px-2 py-1.5 text-xs text-[#F8F9FA] tabular-nums"
                      />
                      <input
                        type="text"
                        value={customSizeBarcode}
                        onChange={(e) => setCustomSizeBarcode(e.target.value)}
                        placeholder="SZ-075ML"
                        dir="ltr"
                        className="col-span-2 rounded-lg bg-[#191C28] border border-white/10 px-2 py-1.5 text-xs text-[#F8F9FA] font-mono"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const vol = Math.floor(Number(customSizeVolumeMl));
                        if (Number.isNaN(vol) || vol < 5 || vol > 200 || !customSizeBarcode.trim()) {
                          showToast('الحجم يجب أن يكون بين 5 و 200 ملل');
                          return;
                        }
                        onAddBottleSize({
                          volumeMl: vol,
                          labelAr: `قارورة ${vol} ملل`,
                          barcode: customSizeBarcode.trim().toUpperCase(),
                        });
                        showToast(`تم تسجيل باركود حجم ${vol} ملل`);
                      }}
                      className="w-full py-1.5 rounded-lg bg-[#D4AF37] text-[#12141D] text-[11px] font-bold cursor-pointer"
                    >
                      حفظ باركود الحجم
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    {bottleSizes.map((sz) => (
                      <div
                        key={sz.id}
                        className="rounded-xl bg-[#12141D] border border-white/10 px-3 py-2 flex items-center justify-between text-xs"
                      >
                        <span className="font-bold text-[#F8F9FA] tabular-nums">{sz.volumeMl} ملل</span>
                        <span dir="ltr" className="font-mono text-[11px] text-[#D4AF37]">
                          {sz.barcode}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* PHONE BODY BY PERSONA */}
            {persona === 'auth' ? (
              <div className="flex-1 p-4 flex flex-col justify-between overflow-y-auto luxury-scroll space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1">
                    {(['ar', 'fr', 'en'] as const).map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => setAppLang(code)}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold uppercase cursor-pointer border ${
                          appLang === code
                            ? 'bg-[#D4AF37] text-[#12141D] border-[#D4AF37]'
                            : `${simCardBg} ${simMuted}`
                        }`}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setAppDisplayTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))
                      }
                      aria-label={t.themeSection}
                      className={`p-1.5 rounded-lg border cursor-pointer ${simCardBg} ${simGoldText}`}
                    >
                      {isLight ? <Moon className="w-3.5 h-3.5" /> : <Sun className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAuthSettingsSheet((prev) => !prev)}
                      aria-label={t.settingsTitle}
                      className={`p-1.5 rounded-lg border cursor-pointer ${simCardBg} ${simGoldText}`}
                    >
                      <Settings className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {showAuthSettingsSheet ? (
                  <div className="flex-1 overflow-y-auto luxury-scroll space-y-3">
                    <button
                      type="button"
                      onClick={() => setShowAuthSettingsSheet(false)}
                      className={`text-[11px] font-bold cursor-pointer ${simGoldText}`}
                    >
                      ← {t.loginTab}
                    </button>
                    {renderSettingsPanel(false)}
                  </div>
                ) : (
                  <>
                    <div className="pt-1 text-center space-y-1.5">
                      <div className={`w-13 h-13 mx-auto rounded-full border border-[#D4AF37] flex items-center justify-center shadow-lg shadow-[#D4AF37]/10 ${simCardBg}`}>
                        <Sparkles className="w-6 h-6 text-[#D4AF37]" />
                      </div>
                      <h4 className={`text-base font-bold ${simGoldText}`}>{t.authTitle}</h4>
                      <p className={`text-[11px] leading-relaxed ${simMuted}`}>
                        {t.authSubtitle}
                      </p>
                    </div>

                    {/* Role routing selector for simulator preview */}
                    <div>
                      <p className={`text-[10.5px] mb-1.5 text-center ${simMuted}`}>
                        {t.rolePicker}
                      </p>
                      <div className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl border ${simCardBg}`}>
                        {(
                          [
                            {id: 'customer', label: t.roleCustomer},
                            {id: 'employee', label: t.roleEmployee},
                            {id: 'merchant', label: t.roleMerchant},
                          ] as const
                        ).map((r) => (
                          <button
                            key={r.id}
                            type="button"
                            onClick={() => {
                              setSelectedLoginRole(r.id);
                              setGoogleAuthError(null);
                            }}
                            className={`py-1.5 rounded-lg text-[11px] font-semibold cursor-pointer ${
                              selectedLoginRole === r.id
                                ? 'bg-[#D4AF37] text-[#12141D]'
                                : simMuted
                            }`}
                          >
                            {r.label}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Phone Number + Password Card */}
                    <div className={`rounded-2xl border border-[#D4AF37]/30 p-3.5 space-y-2.5 ${simCardBg}`}>
                      <div className={`grid grid-cols-2 gap-1 p-1 rounded-xl border ${simInsetBg}`}>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthSubMode('login');
                            setGoogleAuthError(null);
                          }}
                          className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            authSubMode === 'login'
                              ? 'bg-[#D4AF37] text-[#12141D]'
                              : simMuted
                          }`}
                        >
                          {t.loginTab}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAuthSubMode('register');
                            setGoogleAuthError(null);
                          }}
                          className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer ${
                            authSubMode === 'register'
                              ? 'bg-[#D4AF37] text-[#12141D]'
                              : simMuted
                          }`}
                        >
                          {t.registerTab}
                        </button>
                      </div>

                      {authSubMode === 'register' && (
                        <input
                          type="text"
                          value={authFullName}
                          onChange={(e) => setAuthFullName(e.target.value)}
                          placeholder={t.fullNamePlaceholder}
                          className={`w-full rounded-xl border px-3 py-2 text-xs ${simInsetBg}`}
                        />
                      )}

                      <div className="relative">
                        <Phone className="w-3.5 h-3.5 text-[#D4AF37] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type="tel"
                          dir="ltr"
                          value={authPhone}
                          onChange={(e) => setAuthPhone(e.target.value)}
                          placeholder={t.phonePlaceholder}
                          className={`w-full rounded-xl border pr-8 pl-3 py-2 text-xs tabular-nums ${simInsetBg}`}
                        />
                      </div>

                      <div className="relative">
                        <Lock className="w-3.5 h-3.5 text-[#D4AF37] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                        <input
                          type={showAuthPassword ? 'text' : 'password'}
                          dir="ltr"
                          value={authPassword}
                          onChange={(e) => setAuthPassword(e.target.value)}
                          placeholder={t.passwordPlaceholder}
                          className={`w-full rounded-xl border pr-8 pl-8 py-2 text-xs ${simInsetBg}`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowAuthPassword((prev) => !prev)}
                          aria-label="إظهار أو إخفاء كلمة السر"
                          className={`absolute left-2.5 top-1/2 -translate-y-1/2 hover:text-[#D4AF37] cursor-pointer ${simMuted}`}
                        >
                          {showAuthPassword ? (
                            <EyeOff className="w-3.5 h-3.5" />
                          ) : (
                            <Eye className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={isGoogleSigningIn}
                        onClick={() => {
                          const digits = authPhone.replace(/\D/g, '');
                          if (authSubMode === 'register' && authFullName.trim().length < 2) {
                            setGoogleAuthError('يرجى إدخال الاسم الكامل (حرفان على الأقل).');
                            return;
                          }
                          if (digits.length < 9) {
                            setGoogleAuthError('يرجى إدخال رقم هاتف صحيح (9 أرقام على الأقل).');
                            return;
                          }
                          if (authPassword.trim().length < 6) {
                            setGoogleAuthError('كلمة السر يجب أن تتكون من 6 أحرف على الأقل.');
                            return;
                          }
                          setGoogleAuthError(null);
                          setIsGoogleSigningIn(true);
                          setTimeout(() => {
                            setIsGoogleSigningIn(false);
                            setSignedInName(
                              authSubMode === 'register' && authFullName.trim()
                                ? authFullName.trim()
                                : 'كريم',
                            );
                            setSignedInContact(authPhone.trim());
                            setPersona(selectedLoginRole);
                            if (selectedLoginRole === 'employee') {
                              setMerchantTab('dashboard');
                            }
                            showToast(
                              selectedLoginRole === 'merchant'
                                ? 'تم الدخول برقم الهاتف والتوجيه لصاحب المحل'
                                : selectedLoginRole === 'employee'
                                  ? 'تم الدخول برقم الهاتف لحساب الموظف'
                                  : authSubMode === 'register'
                                    ? 'تم إنشاء الحساب برقم الهاتف بنجاح'
                                    : 'تم تسجيل الدخول برقم الهاتف وكلمة السر',
                            );
                          }, 450);
                        }}
                        className="w-full py-2.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer disabled:opacity-70"
                      >
                        {authSubMode === 'register'
                          ? t.phoneSubmitRegister
                          : t.phoneSubmitLogin}
                      </button>
                    </div>

                    {googleAuthError && (
                      <div className={`rounded-xl bg-[#E05260]/15 border border-[#E05260]/45 px-3 py-2 text-[11px] text-center ${simText}`}>
                        {googleAuthError}
                      </div>
                    )}

                    <div className="flex items-center gap-2.5">
                      <div className={`flex-1 h-px ${isLight ? 'bg-[#E2E5EE]' : 'bg-white/10'}`} />
                      <span className={`text-[10.5px] ${simMuted}`}>{t.orLabel}</span>
                      <div className={`flex-1 h-px ${isLight ? 'bg-[#E2E5EE]' : 'bg-white/10'}`} />
                    </div>

                    <div className="space-y-1.5 pb-1">
                      <button
                        type="button"
                        disabled={isGoogleSigningIn}
                        onClick={() => {
                          setGoogleAuthError(null);
                          setIsGoogleSigningIn(true);
                          setTimeout(() => {
                            setIsGoogleSigningIn(false);
                            setSignedInName('كريم');
                            setSignedInContact('karim.dz@gmail.com');
                            setPersona(selectedLoginRole);
                            if (selectedLoginRole === 'employee') {
                              setMerchantTab('dashboard');
                            }
                            showToast(
                              selectedLoginRole === 'merchant'
                                ? 'تم الدخول بحساب Google والتوجيه لصاحب المحل'
                                : selectedLoginRole === 'employee'
                                  ? 'تم الدخول بحساب الموظف (المداخيل محجوبة)'
                                  : 'تم الدخول عبر Google — بطاقة الولاء 5+1 جاهزة',
                            );
                          }, 550);
                        }}
                        className="w-full py-2.5 px-4 rounded-2xl bg-[#F8F9FA] text-[#12141D] border border-[#D4AF37] text-xs font-bold flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-70"
                      >
                        {isGoogleSigningIn ? (
                          <span>جاري التحقق من الحساب...</span>
                        ) : (
                          <>
                            <span className="w-6 h-6 rounded-full bg-[#12141D] text-[#D4AF37] flex items-center justify-center font-extrabold text-xs">
                              G
                            </span>
                            <span>{t.googleBtn}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>
            ) : persona === 'customer' ? (
              <>
                <div className="flex-1 overflow-y-auto luxury-scroll p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className={`text-sm font-bold ${simGoldText}`}>
                        {t.welcomePrefix} {signedInName}
                      </p>
                      <p className={`text-[11px] ${simMuted}`} dir="ltr">
                        {signedInContact}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setCustomerTab('settings')}
                        aria-label={t.settingsTitle}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          customerTab === 'settings'
                            ? 'bg-[#D4AF37] text-[#12141D] border-[#D4AF37]'
                            : `${simCardBg} ${simGoldText}`
                        }`}
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPersona('auth')}
                        className={`text-[11px] hover:text-[#D4AF37] cursor-pointer ${simMuted}`}
                      >
                        {t.switchAccount}
                      </button>
                    </div>
                  </div>

                  {customerTab === 'loyalty' && (
                    <div className="space-y-4">
                      {/* Luxury Gold & Charcoal Loyalty Card */}
                      <div className="rounded-3xl bg-gradient-to-br from-[#232638] via-[#191C28] to-[#12141D] border border-[#D4AF37]/50 p-5 space-y-4 shadow-xl">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1">
                            <p className="text-xs font-bold text-[#D4AF37]">
                              {t.loyaltyCard}
                            </p>
                            <p className="text-base font-bold text-[#F8F9FA]">
                              {t.brandName}
                            </p>
                            <p className="text-[11px] text-[#A0A5B8] leading-relaxed">
                              {t.loyaltyDesc}
                            </p>
                          </div>
                          <CustomerQrSvg uid="cust_karim_dz" />
                        </div>

                        {/* 6-step Stamp Tracker */}
                        <div className="pt-2 border-t border-white/10">
                          <div className="flex items-center justify-between text-[11px] mb-2.5">
                            <span className="text-[#A0A5B8]">{t.rewardProgress}</span>
                            <span className="font-bold text-[#D4AF37] tabular-nums">
                              {loyaltyCount} / 5 {t.refillsUnit}
                            </span>
                          </div>
                          <div className="grid grid-cols-6 gap-2">
                            {[1, 2, 3, 4, 5].map((step) => {
                              const filled = step <= loyaltyCount;
                              return (
                                <div
                                  key={step}
                                  className={`h-12 rounded-xl border flex flex-col items-center justify-center transition-colors ${
                                    filled
                                      ? 'bg-[#D4AF37] border-[#D4AF37] text-[#12141D]'
                                      : 'bg-[#12141D] border-white/15 text-[#A0A5B8]'
                                  }`}
                                >
                                  <Sparkles className="w-4 h-4" />
                                  <span className="text-[9px] font-bold mt-0.5 tabular-nums">
                                    {step}
                                  </span>
                                </div>
                              );
                            })}
                            <div
                              className={`h-12 rounded-xl border flex flex-col items-center justify-center ${
                                loyaltyCount >= 5
                                  ? 'bg-[#D4AF37]/25 border-[#D4AF37] text-[#D4AF37] shadow-md shadow-[#D4AF37]/30'
                                  : 'bg-[#12141D] border-[#D4AF37]/40 text-[#D4AF37]/70'
                              }`}
                            >
                              <Gift className="w-4 h-4" />
                              <span className="text-[9px] font-bold mt-0.5">5+1</span>
                            </div>
                          </div>
                          <p className="text-[11px] font-bold text-[#D4AF37] text-center mt-2.5">
                            {t.sixthFree}
                          </p>
                          {appLang === 'ar' && (
                            <p className="text-[11px] text-[#F8F9FA]/90 text-center mt-1">
                              {loyaltyCount >= 5
                                ? 'مبارك! قارورتك السادسة مجانية الآن'
                                : loyaltyCount === 4
                                  ? 'متبقي لك قارورة واحدة فقط للحصول على هديتك المجانية!'
                                  : loyaltyCount === 3
                                    ? 'متبقي لك قارورتان للحصول على هديتك المجانية!'
                                    : `متبقي لك ${5 - loyaltyCount} قارورات للحصول على هديتك المجانية!`}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Preview of top active offer */}
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between">
                          <p className={`text-xs font-bold ${simText}`}>{t.liveOffers}</p>
                          <button
                            type="button"
                            onClick={() => setCustomerTab('offers')}
                            className={`text-[11px] cursor-pointer ${simGoldText}`}
                          >
                            {t.viewAll}
                          </button>
                        </div>
                        {activeOffers.slice(0, 2).map((offer) => (
                          <div
                            key={offer.id}
                            className={`rounded-2xl border p-3 flex items-center gap-3 ${simCardBg}`}
                          >
                            <img
                              src={offer.imageUrl}
                              alt={offer.title}
                              referrerPolicy="no-referrer"
                              className="w-14 h-14 rounded-xl object-cover shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className={`text-xs font-bold truncate ${simText}`}>
                                {offer.title}
                              </p>
                              <p className={`text-[10px] truncate mt-0.5 ${simMuted}`}>
                                {offer.scentNotes}
                              </p>
                              <p className={`text-xs font-bold mt-1 tabular-nums ${simGoldText}`}>
                                {offer.priceDzd} د.ج
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {customerTab === 'offers' && (
                    <div className="space-y-3">
                      <p className={`text-xs font-bold ${simText}`}>
                        {t.latestOffers} ({activeOffers.length})
                      </p>
                      {activeOffers.map((offer) => (
                        <div
                          key={offer.id}
                          className={`rounded-2xl border overflow-hidden ${simCardBg}`}
                        >
                          <img
                            src={offer.imageUrl}
                            alt={offer.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-32 object-cover"
                          />
                          <div className="p-3.5 space-y-1.5">
                            <p className="text-[10px] font-bold text-[#2EB872]">
                              {t.availableInStore}
                            </p>
                            <div className="flex items-start justify-between gap-2">
                              <p className={`text-xs font-bold ${simText}`}>{offer.title}</p>
                              <span className={`text-xs font-bold tabular-nums shrink-0 ${simGoldText}`}>
                                {offer.priceDzd} د.ج
                              </span>
                            </div>
                            <p className={`text-[11px] ${simGoldText}`}>{offer.scentNotes}</p>
                            <p className={`text-[11px] leading-relaxed ${simMuted}`}>
                              {offer.description}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {customerTab === 'history' && (
                    <div className="space-y-2.5">
                      <p className={`text-xs font-bold ${simText}`}>
                        {t.myHistory} ({customerHistory.length})
                      </p>
                      {customerHistory.map((sale) => (
                        <div
                          key={sale.id}
                          className={`rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${simCardBg}`}
                        >
                          <div className="min-w-0">
                            <p className={`text-xs font-bold truncate ${simText}`}>
                              {sale.volumeMl > 0
                                ? `${sale.productName} · ${sale.volumeMl} ملل`
                                : sale.productName}
                            </p>
                            <p className={`text-[11px] mt-0.5 tabular-nums ${simMuted}`}>
                              {sale.timeLabel} · {sale.barcode}
                            </p>
                          </div>
                          <span
                            className={`text-xs font-bold tabular-nums shrink-0 ${
                              sale.isFreeGift ? 'text-[#2EB872]' : simGoldText
                            }`}
                          >
                            {sale.isFreeGift ? '5+1' : `${sale.amountDzd.toLocaleString('en-US')} د.ج`}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  {customerTab === 'settings' && renderSettingsPanel(false)}
                </div>

                {/* Customer Bottom Nav */}
                <div className={`grid grid-cols-4 border-t py-2 shrink-0 ${simCardBg}`}>
                  {(
                    [
                      {id: 'loyalty', label: t.tabLoyalty, icon: QrCode},
                      {id: 'offers', label: t.tabOffers, icon: Tag},
                      {id: 'history', label: t.tabHistory, icon: History},
                      {id: 'settings', label: t.tabSettings, icon: Settings},
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = customerTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setCustomerTab(tab.id)}
                        className="flex flex-col items-center gap-1 py-1 cursor-pointer"
                      >
                        <Icon className={`w-4 h-4 ${active ? simGoldText : simMuted}`} />
                        <span
                          className={`text-[10px] font-semibold ${
                            active ? simGoldText : simMuted
                          }`}
                        >
                          {tab.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              /* MERCHANT & EMPLOYEE INTERFACE */
              <>
                <div className="flex-1 overflow-y-auto luxury-scroll p-4 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className={`text-sm font-bold ${simGoldText}`}>
                        {persona === 'merchant' ? t.merchantTitle : t.employeeTitle}
                      </p>
                      <p className={`text-[11px] ${simMuted}`}>
                        {persona === 'merchant'
                          ? t.merchantSubtitle
                          : t.employeeSubtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {lowStockCount > 0 && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#E05260] tabular-nums">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          ({lowStockCount})
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => setMerchantTab('settings')}
                        aria-label={t.settingsTitle}
                        className={`p-1.5 rounded-lg border cursor-pointer ${
                          merchantTab === 'settings'
                            ? 'bg-[#D4AF37] text-[#12141D] border-[#D4AF37]'
                            : `${simCardBg} ${simGoldText}`
                        }`}
                      >
                        <Settings className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setPersona('auth')}
                        className={`text-[11px] hover:text-[#D4AF37] cursor-pointer ${simMuted}`}
                      >
                        {t.signOut}
                      </button>
                    </div>
                  </div>

                  {merchantTab === 'dashboard' && (
                    <div className="space-y-3.5">
                      {persona === 'merchant' ? (
                        <>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className={`rounded-2xl border border-[#D4AF37]/30 p-3.5 ${simCardBg}`}>
                              <p className={`text-[11px] ${simMuted}`}>{t.todayRevenue}</p>
                              <p className={`text-lg font-bold mt-1 tabular-nums ${simGoldText}`}>
                                {todayRevenueDzd.toLocaleString('en-US')} د.ج
                              </p>
                            </div>
                            <div className={`rounded-2xl border p-3.5 ${simCardBg}`}>
                              <p className={`text-[11px] ${simMuted}`}>{t.bottlesSold}</p>
                              <p className={`text-lg font-bold mt-1 tabular-nums ${simText}`}>
                                {todayBottlesSold}
                              </p>
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => setMerchantTab('reports')}
                            className={`w-full rounded-2xl border border-[#D4AF37]/40 hover:border-[#D4AF37] px-3.5 py-2.5 flex items-center justify-between text-xs cursor-pointer transition-colors ${simCardBg}`}
                          >
                            <span className={`flex items-center gap-2 font-bold ${simGoldText}`}>
                              <BarChart3 className="w-4 h-4" />
                              <span>{t.reportsCta}</span>
                            </span>
                            <span className={`text-[10.5px] ${simMuted}`}>
                              {t.reportsPeriods}
                            </span>
                          </button>
                        </>
                      ) : (
                        <>
                          <div className="grid grid-cols-2 gap-2.5">
                            <div className={`rounded-2xl border border-[#D4AF37]/30 p-3.5 ${simCardBg}`}>
                              <p className={`text-[11px] ${simMuted}`}>{t.availablePerfumes}</p>
                              <p className={`text-lg font-bold mt-1 tabular-nums ${simGoldText}`}>
                                {products.length}
                              </p>
                            </div>
                            <div className={`rounded-2xl border p-3.5 ${simCardBg}`}>
                              <p className={`text-[11px] ${simMuted}`}>{t.totalStock}</p>
                              <p className={`text-lg font-bold mt-1 tabular-nums ${simText}`}>
                                {totalStockMl.toLocaleString('en-US')} ml
                              </p>
                            </div>
                          </div>

                          <div className={`rounded-2xl border border-[#D4AF37]/30 p-3 flex items-start gap-2.5 ${simCardBg}`}>
                            <Lock className={`w-4 h-4 shrink-0 mt-0.5 ${simGoldText}`} />
                            <p className={`text-[11px] leading-relaxed ${simMuted}`}>
                              {t.employeeLockNote}
                            </p>
                          </div>
                        </>
                      )}

                      {/* Staff-only (Merchant + Employee) Loyalty Free Bottle Average Calculator */}
                      <div className={`rounded-2xl border border-[#D4AF37]/35 p-3.5 space-y-2 ${simCardBg}`}>
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-xs font-bold ${simGoldText}`}>
                            حاسبة الولاء 5+1 (للمحل والموظف فقط)
                          </span>
                          <span className={`text-[11px] font-bold tabular-nums ${simText}`}>
                            {loyaltyCount} / 5
                          </span>
                        </div>
                        <p className={`text-[11px] tabular-nums ${simMuted}`}>
                          {loyaltyVolumesMl.length > 0
                            ? `أحجام المشتريات: ${loyaltyVolumesMl.map((v) => `${v} ملل`).join(' + ')}`
                            : 'بانتظار تسجيل أول قارورة في الدورة الجديدة'}
                        </p>
                        <div className={`flex items-center justify-between rounded-xl border px-3 py-2 text-xs ${simInsetBg}`}>
                          <span className={simMuted}>حجم القارورة المجانية (المتوسط):</span>
                          <span className={`font-extrabold tabular-nums ${simGoldText}`}>
                            {loyaltyVolumesMl.length > 0 ? `${calculatedFreeBottleMl} ملل` : '—'}
                          </span>
                        </div>
                      </div>

                      <div className={`rounded-2xl border p-3.5 space-y-2 ${simCardBg}`}>
                        <p className={`text-xs font-bold ${simText}`}>تنبيهات المخزون المنخفض (ملل)</p>
                        {products
                          .filter((p) => p.stockMl <= p.minStockAlertMl)
                          .map((p) => (
                            <div
                              key={p.id}
                              className={`flex items-center justify-between text-xs py-1 border-b last:border-0 ${simDivider}`}
                            >
                              <span className={simText}>{p.name}</span>
                              <span className="text-[#E05260] font-bold tabular-nums">
                                متبقي {p.stockMl.toLocaleString('en-US')} ملل
                              </span>
                            </div>
                          ))}
                      </div>

                      {persona === 'merchant' && (
                        <div className="space-y-2">
                          <p className={`text-xs font-bold ${simText}`}>أحدث المبيعات اليوم</p>
                          {todaySales.slice(0, 4).map((s) => (
                            <div
                              key={s.id}
                              className={`rounded-xl border px-3 py-2.5 flex items-center justify-between text-xs ${simCardBg}`}
                            >
                              <div className="min-w-0">
                                <p className={`font-semibold truncate ${simText}`}>
                                  {s.volumeMl > 0
                                    ? `${s.productName} (${s.volumeMl} ملل)`
                                    : s.productName}
                                </p>
                                <p className={`text-[10px] ${simMuted}`}>{s.timeLabel}</p>
                              </div>
                              <span className={`font-bold tabular-nums shrink-0 ${simGoldText}`}>
                                {s.isFreeGift ? 'هدية 5+1' : `${s.amountDzd.toLocaleString('en-US')} د.ج`}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}

                  {merchantTab === 'scanner' && (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-[#191C28] border border-white/10">
                        <button
                          type="button"
                          onClick={() => setScannerMode('product')}
                          className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                            scannerMode === 'product'
                              ? 'bg-[#D4AF37] text-[#12141D]'
                              : 'text-[#A0A5B8]'
                          }`}
                        >
                          وضع 1: العطر والحجم
                        </button>
                        <button
                          type="button"
                          onClick={() => setScannerMode('loyalty')}
                          className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer ${
                            scannerMode === 'loyalty'
                              ? 'bg-[#D4AF37] text-[#12141D]'
                              : 'text-[#A0A5B8]'
                          }`}
                        >
                          وضع 2: بطاقة الولاء
                        </button>
                      </div>

                      {/* Simulated Camera Viewport */}
                      <div className="rounded-2xl bg-[#0D0F16] border border-[#D4AF37]/40 p-3.5 text-center space-y-2">
                        <div className="w-28 h-20 mx-auto rounded-2xl border-2 border-dashed border-[#D4AF37]/70 flex items-center justify-center">
                          {scannerMode === 'product' ? (
                            <ScanBarcode className="w-8 h-8 text-[#D4AF37]" />
                          ) : (
                            <QrCode className="w-8 h-8 text-[#D4AF37]" />
                          )}
                        </div>
                        <p className="text-[11px] text-[#A0A5B8]">
                          {scannerMode === 'product'
                            ? '1) اختر أو امسح باركود العطر · 2) امسح باركود الحجم (5 إلى 200 ملل)'
                            : 'امسح رمز QR الخاص بالزبون لختم بطاقة الولاء 5+1'}
                        </p>
                      </div>

                      {scannerMode === 'product' ? (
                        <div className="space-y-2.5">
                          {/* Step 1: Select or Scan Perfume */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold text-[#F8F9FA]">
                              1. العطر المحدد ({activeScannerPerfume?.stockMl.toLocaleString('en-US') ?? 0} ملل متبقية):
                            </p>
                            <div className="flex gap-1.5 overflow-x-auto pb-1">
                              {products.map((p) => {
                                const selected = activeScannerPerfume?.id === p.id;
                                return (
                                  <button
                                    key={p.id}
                                    type="button"
                                    onClick={() => setSelectedPerfumeId(p.id)}
                                    className={`px-2.5 py-1.5 rounded-xl text-[10px] font-semibold whitespace-nowrap shrink-0 border cursor-pointer ${
                                      selected
                                        ? 'bg-[#D4AF37] text-[#12141D] border-[#D4AF37]'
                                        : 'bg-[#191C28] text-[#F8F9FA] border-white/10'
                                    }`}
                                  >
                                    {p.name} · {p.stockMl} ملل
                                  </button>
                                );
                              })}
                            </div>
                          </div>

                          {/* Barcode scanner input simulation */}
                          <div className="flex gap-1.5">
                            <input
                              type="text"
                              dir="ltr"
                              value={manualBarcodeInput}
                              onChange={(e) => setManualBarcodeInput(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleBarcodeSubmit(manualBarcodeInput);
                              }}
                              placeholder="امسح باركود العطر أو الحجم (مثلاً SZ-050ML)"
                              className="flex-1 rounded-xl bg-[#191C28] border border-white/10 px-2.5 py-2 text-[11px] font-mono text-[#F8F9FA]"
                            />
                            <button
                              type="button"
                              onClick={() => handleBarcodeSubmit(manualBarcodeInput)}
                              className="px-3 py-2 rounded-xl bg-[#D4AF37] text-[#12141D] text-[11px] font-bold cursor-pointer shrink-0"
                            >
                              مسح
                            </button>
                          </div>

                          {/* Step 2: Dedicated Bottle Size Barcodes (5 to 200ml) */}
                          <div className="space-y-1.5">
                            <p className="text-[11px] font-bold text-[#D4AF37]">
                              2. امسح باركود حجم القارورة (5 إلى 200 ملل):
                            </p>
                            <div className="grid grid-cols-3 gap-1.5">
                              {bottleSizes.map((sz) => (
                                <button
                                  key={sz.id}
                                  type="button"
                                  onClick={() => {
                                    if (activeScannerPerfume) {
                                      executeBottleSizeSale(activeScannerPerfume, sz);
                                    }
                                  }}
                                  className="py-2 px-1.5 rounded-xl bg-[#191C28] border border-white/10 hover:border-[#D4AF37] text-center cursor-pointer"
                                >
                                  <p className="text-[11px] font-bold text-[#F8F9FA] tabular-nums">
                                    {sz.volumeMl} ملل
                                  </p>
                                  <p dir="ltr" className="text-[9px] font-mono text-[#D4AF37]">
                                    {sz.barcode}
                                  </p>
                                </button>
                              ))}
                            </div>
                          </div>

                          {persona === 'merchant' ? (
                            <button
                              type="button"
                              onClick={() => openAddProductModal('613000998877')}
                              className="w-full py-2 px-3 rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/50 text-[11px] font-bold text-[#D4AF37] cursor-pointer"
                            >
                              محاكاة باركود عطر جديد (613000998877)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() =>
                                showToast('الباركود غير مسجل — أبلغ صاحب المحل لإضافته وتسعيره')
                              }
                              className="w-full py-2 px-3 rounded-xl bg-[#191C28] border border-white/10 text-[11px] text-[#A0A5B8] cursor-pointer"
                            >
                              محاكاة باركود غير مسجل (يتطلب صاحب المحل)
                            </button>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="rounded-2xl bg-[#191C28] border border-[#D4AF37]/35 p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-bold text-[#D4AF37]">
                                حساب حجم المجانية (لصاحب المحل والموظف فقط)
                              </span>
                              <span className="text-[11px] font-bold text-[#F8F9FA] tabular-nums">
                                {loyaltyCount} / 5
                              </span>
                            </div>
                            <p className="text-[11px] text-[#A0A5B8] tabular-nums">
                              {loyaltyVolumesMl.length > 0
                                ? `القارورات المسجلة: ${loyaltyVolumesMl.map((v) => `${v} ملل`).join(' + ')}`
                                : 'لا توجد قارورات مسجلة في الدورة الحالية بعد'}
                            </p>
                            <div className="rounded-xl bg-[#12141D] px-3 py-2 flex items-center justify-between text-xs">
                              <span className="text-[#A0A5B8]">القارورة المجانية (المتوسط):</span>
                              <span className="font-extrabold text-[#D4AF37] tabular-nums">
                                {loyaltyVolumesMl.length > 0 ? `${calculatedFreeBottleMl} ملل` : '—'}
                              </span>
                            </div>
                          </div>

                          {loyaltyCount < 5 && (
                            <div className="space-y-1.5">
                              <p className="text-[11px] font-bold text-[#F8F9FA]">
                                اختر حجم القارورة المشتراة للختم الحالي:
                              </p>
                              <div className="flex gap-1.5 overflow-x-auto pb-1">
                                {bottleSizes.map((sz) => {
                                  const active = selectedLoyaltyVolumeMl === sz.volumeMl;
                                  return (
                                    <button
                                      key={sz.id}
                                      type="button"
                                      onClick={() => setSelectedLoyaltyVolumeMl(sz.volumeMl)}
                                      className={`px-2.5 py-1.5 rounded-xl text-[10.5px] font-bold whitespace-nowrap shrink-0 border cursor-pointer tabular-nums ${
                                        active
                                          ? 'bg-[#D4AF37] text-[#12141D] border-[#D4AF37]'
                                          : 'bg-[#191C28] text-[#F8F9FA] border-white/10'
                                      }`}
                                    >
                                      {sz.volumeMl} ملل
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => handleLoyaltyQrScan(selectedLoyaltyVolumeMl)}
                            className="w-full py-3 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
                          >
                            {loyaltyCount >= 5
                              ? `عرض استحقاق الهدية المجانية (${calculatedFreeBottleMl} ملل)`
                              : `مسح QR الزبون (+${selectedLoyaltyVolumeMl} ملل · ${loyaltyCount}/5)`}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {merchantTab === 'inventory' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className={`text-xs font-bold ${simText}`}>
                          المخزون بالملل ({products.length} عطور)
                        </p>
                        {persona === 'merchant' && (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowBottleSizesModal(true)}
                              className={`inline-flex items-center gap-1 text-[11px] font-semibold border px-2 py-1 rounded-lg hover:border-[#D4AF37] cursor-pointer ${simCardBg} ${simText}`}
                            >
                              <Ruler className="w-3 h-3 text-[#D4AF37]" />
                              <span>الأحجام</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openAddProductModal('')}
                              className={`inline-flex items-center gap-1 text-xs font-bold cursor-pointer ${simGoldText}`}
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>إضافة</span>
                            </button>
                          </div>
                        )}
                      </div>
                      {products.map((p) => (
                        <div
                          key={p.id}
                          className={`rounded-2xl border p-3 flex items-center justify-between gap-2 ${simCardBg}`}
                        >
                          <div className="min-w-0">
                            <p className={`text-xs font-bold truncate ${simText}`}>{p.name}</p>
                            <p className={`text-[10px] truncate ${simMuted}`}>{p.scentNotes}</p>
                            {persona === 'merchant' ? (
                              <div className="mt-1 space-y-1">
                                <p className={`text-[10.5px] tabular-nums ${simGoldText}`}>
                                  شراء: {p.costPricePerMlDzd} د.ج/ملل · بيع: {p.sellingPricePerMlDzd} د.ج/ملل
                                </p>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setPriceDetailsProductId(p.id);
                                    setManualStockEditMl(String(p.stockMl));
                                  }}
                                  className={`text-[10px] font-bold underline decoration-[#D4AF37]/60 underline-offset-4 hover:text-[#D4AF37] cursor-pointer ${simText}`}
                                >
                                  عرض سعر الشراء والبيع وتعديل الملل
                                </button>
                              </div>
                            ) : (
                              <p dir="ltr" className={`text-[10px] font-mono mt-1 text-right ${simMuted}`}>
                                {p.barcode}
                              </p>
                            )}
                          </div>
                          <div className="text-left shrink-0">
                            <span
                              className={`text-xs font-bold tabular-nums ${
                                p.stockMl <= p.minStockAlertMl
                                  ? 'text-[#E05260]'
                                  : simText
                              }`}
                            >
                              {p.stockMl.toLocaleString('en-US')} ملل
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {persona === 'merchant' && merchantTab === 'offers' && (
                    <div className="space-y-3">
                      <div className="rounded-2xl bg-[#191C28] border border-white/10 p-3.5 space-y-2.5">
                        <p className="text-xs font-bold text-[#D4AF37]">نشر عرض يومي جديد</p>

                        {/* Product Image Picker & Preview */}
                        <div className="space-y-2">
                          <label className="block rounded-xl bg-[#12141D] border border-dashed border-[#D4AF37]/45 overflow-hidden cursor-pointer">
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setOfferImageUrl(reader.result);
                                    showToast('تم تحميل صورة المنتج للعرض');
                                  }
                                };
                                reader.readAsDataURL(file);
                              }}
                            />
                            {offerImageUrl ? (
                              <div className="relative h-24 w-full">
                                <img
                                  src={offerImageUrl}
                                  alt="صورة المنتج للعرض"
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                                <span className="absolute bottom-1.5 right-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-semibold text-[#D4AF37]">
                                  تغيير صورة المنتج
                                </span>
                              </div>
                            ) : (
                              <div className="h-20 flex flex-col items-center justify-center gap-1 text-[#A0A5B8]">
                                <ImagePlus className="w-5 h-5 text-[#D4AF37]" />
                                <span className="text-[10.5px] font-semibold">
                                  اضغط لرفع صورة المنتج من جهازك
                                </span>
                              </div>
                            )}
                          </label>

                          {/* Quick select from store product images */}
                          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                            <span className="text-[10px] text-[#A0A5B8] shrink-0">أو اختر:</span>
                            {products.map((prod) => (
                              <button
                                key={prod.id}
                                type="button"
                                onClick={() => setOfferImageUrl(prod.imageUrl)}
                                title={prod.name}
                                className={`w-8 h-8 rounded-lg overflow-hidden border shrink-0 cursor-pointer ${
                                  offerImageUrl === prod.imageUrl
                                    ? 'border-[#D4AF37] ring-1 ring-[#D4AF37]'
                                    : 'border-white/15'
                                }`}
                              >
                                <img
                                  src={prod.imageUrl}
                                  alt={prod.name}
                                  referrerPolicy="no-referrer"
                                  className="w-full h-full object-cover"
                                />
                              </button>
                            ))}
                            {offerImageUrl && (
                              <button
                                type="button"
                                onClick={() => setOfferImageUrl('')}
                                className="text-[10px] text-[#E05260] px-1.5 shrink-0 cursor-pointer"
                              >
                                إزالة
                              </button>
                            )}
                          </div>

                          <input
                            type="url"
                            dir="ltr"
                            value={offerImageUrl.startsWith('data:') ? '' : offerImageUrl}
                            onChange={(e) => setOfferImageUrl(e.target.value)}
                            placeholder="أو الصق رابط صورة المنتج (URL)"
                            className="w-full rounded-xl bg-[#12141D] border border-white/10 px-3 py-1.5 text-[11px] text-[#F8F9FA]"
                          />
                        </div>

                        <input
                          type="text"
                          value={offerTitle}
                          onChange={(e) => setOfferTitle(e.target.value)}
                          placeholder="عنوان العرض أو الزيت الجديد"
                          className="w-full rounded-xl bg-[#12141D] border border-white/10 px-3 py-2 text-xs text-[#F8F9FA]"
                        />
                        <input
                          type="text"
                          value={offerNotes}
                          onChange={(e) => setOfferNotes(e.target.value)}
                          placeholder="النوتات العطرية"
                          className="w-full rounded-xl bg-[#12141D] border border-white/10 px-3 py-2 text-xs text-[#F8F9FA]"
                        />
                        <input
                          type="number"
                          value={offerPrice}
                          onChange={(e) => setOfferPrice(e.target.value)}
                          placeholder="السعر بالدينار الجزائري (DZD)"
                          className="w-full rounded-xl bg-[#12141D] border border-white/10 px-3 py-2 text-xs text-[#F8F9FA] tabular-nums"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (!offerTitle.trim()) return;
                            onPublishOffer({
                              title: offerTitle.trim(),
                              description: 'عرض حصري متوفر اليوم للتعبئة الفورية.',
                              scentNotes: offerNotes.trim() || 'عود · مسك · عنبر',
                              priceDzd: Number(offerPrice) || 1900,
                              imageUrl: offerImageUrl.trim() || products[0].imageUrl,
                              isActive: true,
                            });
                            setOfferTitle('');
                            setOfferNotes('');
                            setOfferImageUrl('');
                            showToast('تم نشر العرض اليومي بصورة المنتج في واجهة الزبائن');
                          }}
                          className="w-full py-2.5 rounded-xl bg-[#D4AF37] text-[#12141D] text-xs font-bold cursor-pointer"
                        >
                          نشر العرض الآن
                        </button>
                      </div>

                      {offers.map((offer) => (
                        <div
                          key={offer.id}
                          className="rounded-xl bg-[#191C28] border border-white/10 p-3 flex items-center justify-between gap-2.5"
                        >
                          <img
                            src={offer.imageUrl}
                            alt={offer.title}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-lg object-cover shrink-0 border border-white/10"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-bold text-[#F8F9FA] truncate">
                              {offer.title}
                            </p>
                            <p className="text-[11px] text-[#D4AF37] tabular-nums">
                              {offer.priceDzd.toLocaleString('en-US')} د.ج
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleOffer(offer.id)}
                            className={`px-2.5 py-1 rounded-lg text-[10px] font-bold cursor-pointer shrink-0 ${
                              offer.isActive
                                ? 'bg-[#D4AF37] text-[#12141D]'
                                : 'bg-[#12141D] text-[#A0A5B8] border border-white/10'
                            }`}
                          >
                            {offer.isActive ? 'نشط' : 'متوقف'}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  {persona === 'merchant' && merchantTab === 'reports' && (
                    <div className="space-y-3">
                      {/* Period Selector: Daily / Monthly / Annual */}
                      <div className={`grid grid-cols-3 gap-1.5 p-1 rounded-xl border ${simCardBg}`}>
                        {(
                          [
                            {id: 'daily', label: 'يومي'},
                            {id: 'monthly', label: 'شهري'},
                            {id: 'annual', label: 'سنوي'},
                          ] as const
                        ).map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => setReportPeriod(p.id)}
                            className={`py-2 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                              reportPeriod === p.id
                                ? 'bg-[#D4AF37] text-[#12141D]'
                                : simMuted
                            }`}
                          >
                            {p.label}
                          </button>
                        ))}
                      </div>

                      {/* Financial KPI Cards */}
                      <div className="grid grid-cols-2 gap-2">
                        <div className={`rounded-2xl border border-[#D4AF37]/35 p-3 ${simCardBg}`}>
                          <p className={`text-[10.5px] ${simMuted}`}>مبيعات {periodLabelAr}</p>
                          <p className={`text-base font-extrabold mt-1 tabular-nums ${simGoldText}`}>
                            {periodSalesTotalDzd.toLocaleString('en-US')} د.ج
                          </p>
                          <p className={`text-[10px] mt-1 tabular-nums ${simMuted}`}>
                            {periodSales.length} عملية · {periodSalesMl.toLocaleString('en-US')} ملل
                          </p>
                        </div>

                        <div className={`rounded-2xl border border-[#60A5FA]/35 p-3 ${simCardBg}`}>
                          <p className={`text-[10.5px] ${simMuted}`}>مشتريات {periodLabelAr}</p>
                          <p className="text-base font-extrabold text-[#3B82F6] mt-1 tabular-nums">
                            {periodPurchasesTotalDzd.toLocaleString('en-US')} د.ج
                          </p>
                          <p className={`text-[10px] mt-1 tabular-nums ${simMuted}`}>
                            {periodPurchases.length} توريد · {periodPurchasesMl.toLocaleString('en-US')} ملل
                          </p>
                        </div>
                      </div>

                      {/* Net Balance & Visual Comparison Bar */}
                      <div className={`rounded-2xl border p-3 space-y-2.5 ${simCardBg}`}>
                        <div className="flex items-center justify-between text-xs">
                          <span className={`font-semibold ${simMuted}`}>
                            صافي الفرق (المبيعات - المشتريات)
                          </span>
                          <span
                            dir="ltr"
                            className={`font-extrabold tabular-nums ${
                              periodNetDzd >= 0 ? 'text-[#2EB872]' : 'text-[#E05260]'
                            }`}
                          >
                            {periodNetDzd >= 0 ? '+' : ''}
                            {periodNetDzd.toLocaleString('en-US')} د.ج
                          </span>
                        </div>

                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2 text-[10px]">
                            <span className={`w-14 shrink-0 ${simMuted}`}>المبيعات</span>
                            <div className={`flex-1 h-2 rounded-full overflow-hidden border ${simInsetBg}`}>
                              <div
                                className="h-full rounded-full bg-[#D4AF37]"
                                style={{
                                  width: `${Math.round((periodSalesTotalDzd / maxComparisonDzd) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-2 text-[10px]">
                            <span className={`w-14 shrink-0 ${simMuted}`}>المشتريات</span>
                            <div className={`flex-1 h-2 rounded-full overflow-hidden border ${simInsetBg}`}>
                              <div
                                className="h-full rounded-full bg-[#60A5FA]"
                                style={{
                                  width: `${Math.round((periodPurchasesTotalDzd / maxComparisonDzd) * 100)}%`,
                                }}
                              />
                            </div>
                          </div>
                        </div>
                      </div>

                      {/* Switch between Sales & Purchases log */}
                      <div className="grid grid-cols-2 gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReportListType('sales')}
                          className={`py-2 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            reportListType === 'sales'
                              ? 'bg-[#D4AF37] text-[#12141D] border-[#D4AF37]'
                              : `${simCardBg} ${simText}`
                          }`}
                        >
                          سجل المبيعات ({periodSales.length})
                        </button>
                        <button
                          type="button"
                          onClick={() => setReportListType('purchases')}
                          className={`py-2 rounded-xl text-[11px] font-bold border cursor-pointer ${
                            reportListType === 'purchases'
                              ? 'bg-[#D4AF37] text-[#12141D] border-[#D4AF37]'
                              : `${simCardBg} ${simText}`
                          }`}
                        >
                          سجل المشتريات ({periodPurchases.length})
                        </button>
                      </div>

                      {reportListType === 'sales' ? (
                        <div className="space-y-2">
                          {periodSales.length === 0 ? (
                            <p className={`text-center text-[11px] py-4 ${simMuted}`}>
                              لا توجد مبيعات مسجلة خلال {periodLabelAr}.
                            </p>
                          ) : (
                            periodSales.map((s) => (
                              <div
                                key={s.id}
                                className={`rounded-xl border p-3 flex items-center justify-between gap-2 text-xs ${simCardBg}`}
                              >
                                <div className="min-w-0">
                                  <p className={`font-bold truncate ${simText}`}>
                                    {s.productName} ({s.volumeMl} ملل)
                                  </p>
                                  <p className={`text-[10px] mt-0.5 ${simMuted}`}>
                                    {s.timeLabel}
                                  </p>
                                </div>
                                <span
                                  className={`font-bold tabular-nums shrink-0 ${
                                    s.isFreeGift ? 'text-[#2EB872]' : simGoldText
                                  }`}
                                >
                                  {s.isFreeGift
                                    ? 'هدية 5+1'
                                    : `${s.amountDzd.toLocaleString('en-US')} د.ج`}
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {periodPurchases.length === 0 ? (
                            <p className={`text-center text-[11px] py-4 ${simMuted}`}>
                              لا توجد مشتريات مسجلة خلال {periodLabelAr}.
                            </p>
                          ) : (
                            periodPurchases.map((p) => (
                              <div
                                key={p.id}
                                className={`rounded-xl border p-3 flex items-center justify-between gap-2 text-xs ${simCardBg}`}
                              >
                                <div className="min-w-0">
                                  <p className={`font-bold truncate ${simText}`}>
                                    {p.productName} (+{p.volumeMl.toLocaleString('en-US')} ملل)
                                  </p>
                                  <p className={`text-[10px] mt-0.5 ${simMuted}`}>
                                    {p.supplierName} · {p.timeLabel}
                                  </p>
                                </div>
                                <span className="font-bold text-[#3B82F6] tabular-nums shrink-0">
                                  {p.totalCostDzd.toLocaleString('en-US')} د.ج
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      )}
                    </div>
                  )}
                  {merchantTab === 'settings' &&
                    renderSettingsPanel(persona === 'merchant')}
                </div>

                {/* Merchant / Employee Bottom Nav */}
                <div
                  className={`grid ${
                    persona === 'merchant' ? 'grid-cols-5' : 'grid-cols-4'
                  } border-t py-2 shrink-0 ${simCardBg}`}
                >
                  {(persona === 'merchant'
                    ? ([
                        {id: 'dashboard', label: t.tabDashboard, icon: LayoutDashboard},
                        {id: 'scanner', label: t.tabScanner, icon: ScanBarcode},
                        {id: 'inventory', label: t.tabInventory, icon: Package},
                        {id: 'offers', label: t.tabMerchantOffers, icon: Store},
                        {id: 'reports', label: t.tabReports, icon: BarChart3},
                      ] as const)
                    : ([
                        {id: 'dashboard', label: t.tabDashboard, icon: LayoutDashboard},
                        {id: 'scanner', label: t.tabScanner, icon: ScanBarcode},
                        {id: 'inventory', label: t.tabInventory, icon: Package},
                        {id: 'settings', label: t.tabSettings, icon: Settings},
                      ] as const)
                  ).map((tab) => {
                    const Icon = tab.icon;
                    const active = merchantTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => setMerchantTab(tab.id)}
                        className="flex flex-col items-center gap-1 py-1 cursor-pointer"
                      >
                        <Icon className={`w-4 h-4 ${active ? simGoldText : simMuted}`} />
                        <span
                          className={`text-[10px] font-semibold ${
                            active ? simGoldText : simMuted
                          }`}
                        >
                          {tab.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
