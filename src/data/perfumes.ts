export interface RefillProduct {
  id: string;
  name: string;
  scentNotes: string;
  barcode: string;
  sellingPricePerMlDzd: number;
  costPricePerMlDzd: number;
  stockMl: number;
  minStockAlertMl: number;
  imageUrl: string;
}

export interface BottleSizeBarcode {
  id: string;
  volumeMl: number;
  labelAr: string;
  barcode: string;
}

export interface DailyOffer {
  id: string;
  title: string;
  description: string;
  priceDzd: number;
  imageUrl: string;
  isActive: boolean;
  scentNotes: string;
}

export interface RefillSale {
  id: string;
  productId: string;
  productName: string;
  barcode: string;
  volumeMl: number;
  bottleSizeBarcode: string;
  customerUid: string;
  amountDzd: number;
  isFreeGift: boolean;
  timeLabel: string;
  createdAtMs: number;
}

export interface RefillPurchase {
  id: string;
  productId: string;
  productName: string;
  volumeMl: number;
  costPerMlDzd: number;
  totalCostDzd: number;
  supplierName: string;
  timeLabel: string;
  createdAtMs: number;
}

export interface MerchantContactInfo {
  shopName: string;
  ownerName: string;
  phone: string;
  whatsapp: string;
  email: string;
  address: string;
  workingHours: string;
}

export const INITIAL_MERCHANT_CONTACT: MerchantContactInfo = {
  shopName: 'Dose للتعبئة الفاخرة',
  ownerName: 'وليد — صاحب المحل',
  phone: '+213 555 12 34 56',
  whatsapp: '+213 555 12 34 56',
  email: 'contact@dose-parfum.dz',
  address: 'شارع ديدوش مراد، الجزائر العاصمة',
  workingHours: '09:00 - 21:00',
};

export const HERO_REFILL_IMAGE = '/src/assets/images/hero_oud_atelier_1796070276321.jpg';

export const STANDARD_VOLUMES_ML = [5, 10, 15, 20, 30, 50, 100, 150, 200] as const;

export const INITIAL_LOYALTY_VOLUMES_ML: number[] = [50, 30, 100, 20];

export const INITIAL_BOTTLE_SIZES: BottleSizeBarcode[] = [
  {id: 'sz_5', volumeMl: 5, labelAr: 'قارورة 5 ملل', barcode: 'SZ-005ML'},
  {id: 'sz_10', volumeMl: 10, labelAr: 'قارورة 10 ملل', barcode: 'SZ-010ML'},
  {id: 'sz_15', volumeMl: 15, labelAr: 'قارورة 15 ملل', barcode: 'SZ-015ML'},
  {id: 'sz_20', volumeMl: 20, labelAr: 'قارورة 20 ملل', barcode: 'SZ-020ML'},
  {id: 'sz_30', volumeMl: 30, labelAr: 'قارورة 30 ملل', barcode: 'SZ-030ML'},
  {id: 'sz_50', volumeMl: 50, labelAr: 'قارورة 50 ملل', barcode: 'SZ-050ML'},
  {id: 'sz_100', volumeMl: 100, labelAr: 'قارورة 100 ملل', barcode: 'SZ-100ML'},
  {id: 'sz_150', volumeMl: 150, labelAr: 'قارورة 150 ملل', barcode: 'SZ-150ML'},
  {id: 'sz_200', volumeMl: 200, labelAr: 'قارورة 200 ملل', barcode: 'SZ-200ML'},
];

export const INITIAL_REFILL_PRODUCTS: RefillProduct[] = [
  {
    id: 'prod_oud_royal',
    name: 'تعبئة عود ملكي معتّق',
    scentNotes: 'العود الكمبودي · الزعفران · العنبر الأسود',
    barcode: '613000104821',
    sellingPricePerMlDzd: 60,
    costPricePerMlDzd: 28,
    stockMl: 2500,
    minStockAlertMl: 300,
    imageUrl: '/src/assets/images/perfume_royal_oud_1796070276703.jpg',
  },
  {
    id: 'prod_ward_taif',
    name: 'خلاصة ورد الطائف الأسود',
    scentNotes: 'الورد الطائفي · خشب الصندل · المسك المخملي',
    barcode: '613000104838',
    sellingPricePerMlDzd: 45,
    costPricePerMlDzd: 20,
    stockMl: 180,
    minStockAlertMl: 250,
    imageUrl: '/src/assets/images/perfume_taif_rose_1796070277287.jpg',
  },
  {
    id: 'prod_white_musk',
    name: 'مسك الغزال الأبيض النقي',
    scentNotes: 'اللبان الحوجري · المسك الأبيض · خشب الكشمير',
    barcode: '613000104845',
    sellingPricePerMlDzd: 50,
    costPricePerMlDzd: 22,
    stockMl: 4200,
    minStockAlertMl: 300,
    imageUrl: '/src/assets/images/perfume_white_musk_1796070277392.jpg',
  },
  {
    id: 'prod_qahwa_amber',
    name: 'زيت عنبر وزعفران القهوة',
    scentNotes: 'القهوة المحمصة · الهيل · العنبر الذهبي',
    barcode: '613000104852',
    sellingPricePerMlDzd: 55,
    costPricePerMlDzd: 25,
    stockMl: 140,
    minStockAlertMl: 250,
    imageUrl: '/src/assets/images/perfume_amber_saffron_1796070278600.jpg',
  },
];

export const INITIAL_DAILY_OFFERS: DailyOffer[] = [
  {
    id: 'offer_1',
    title: 'وصول زيت العود الملكي الخام — عبوة 50 ملل',
    description: 'تعبئة فورية بتركيز خلاصة 35% مع ثبات يدوم لأكثر من 24 ساعة.',
    priceDzd: 3000,
    imageUrl: '/src/assets/images/perfume_royal_oud_1796070276703.jpg',
    isActive: true,
    scentNotes: 'عود كمبودي · زعفران · جلد مدخن',
  },
  {
    id: 'offer_2',
    title: 'عرض المساء: تعبئة ورد الطائف الأسود (30 ملل)',
    description: 'نفحات زهرية شرقية ناعمة متوفرة اليوم بسعر خاص لزبائن بطاقة الولاء.',
    priceDzd: 1350,
    imageUrl: '/src/assets/images/perfume_taif_rose_1796070277287.jpg',
    isActive: true,
    scentNotes: 'ورد طائفي · صندل · باتشولي',
  },
  {
    id: 'offer_3',
    title: 'ثنائي المسك الأبيض واللبان (50 ملل)',
    description: 'مزيج هادئ ونقي للاستخدام اليومي والمناسبات الرسمية.',
    priceDzd: 2500,
    imageUrl: '/src/assets/images/perfume_white_musk_1796070277392.jpg',
    isActive: true,
    scentNotes: 'لبان · مسك أبيض · فانيليا',
  },
];

const NOW = Date.now();
const DAY_MS = 24 * 60 * 60 * 1000;
const startOfToday = new Date();
startOfToday.setHours(10, 0, 0, 0);
const TODAY_MS = startOfToday.getTime();
const EARLIER_THIS_MONTH_MS = new Date(
  startOfToday.getFullYear(),
  startOfToday.getMonth(),
  1,
  11,
  0,
  0,
).getTime();
const EARLIER_THIS_YEAR_MS = new Date(
  startOfToday.getFullYear(),
  0,
  15,
  14,
  0,
  0,
).getTime();

export const INITIAL_SALES: RefillSale[] = [
  {
    id: 'sale_1',
    productId: 'prod_oud_royal',
    productName: 'تعبئة عود ملكي معتّق',
    barcode: '613000104821',
    volumeMl: 50,
    bottleSizeBarcode: 'SZ-050ML',
    customerUid: 'cust_karim_dz',
    amountDzd: 3000,
    isFreeGift: false,
    timeLabel: 'اليوم 10:15 ص',
    createdAtMs: TODAY_MS,
  },
  {
    id: 'sale_2',
    productId: 'prod_ward_taif',
    productName: 'خلاصة ورد الطائف الأسود',
    barcode: '613000104838',
    volumeMl: 30,
    bottleSizeBarcode: 'SZ-030ML',
    customerUid: 'cust_karim_dz',
    amountDzd: 1350,
    isFreeGift: false,
    timeLabel: 'اليوم 11:30 ص',
    createdAtMs: Math.max(TODAY_MS, NOW - 1000 * 60 * 45),
  },
  {
    id: 'sale_3',
    productId: 'prod_white_musk',
    productName: 'مسك الغزال الأبيض النقي',
    barcode: '613000104845',
    volumeMl: 100,
    bottleSizeBarcode: 'SZ-100ML',
    customerUid: 'cust_karim_dz',
    amountDzd: 5000,
    isFreeGift: false,
    timeLabel: 'هذا الشهر',
    createdAtMs: Math.min(EARLIER_THIS_MONTH_MS, NOW - 2 * DAY_MS),
  },
  {
    id: 'sale_4',
    productId: 'prod_qahwa_amber',
    productName: 'زيت عنبر وزعفران القهوة',
    barcode: '613000104852',
    volumeMl: 200,
    bottleSizeBarcode: 'SZ-200ML',
    customerUid: 'cust_other_1',
    amountDzd: 11000,
    isFreeGift: false,
    timeLabel: 'هذا الشهر',
    createdAtMs: Math.min(EARLIER_THIS_MONTH_MS, NOW - 3 * DAY_MS),
  },
  {
    id: 'sale_5',
    productId: 'prod_oud_royal',
    productName: 'تعبئة عود ملكي معتّق',
    barcode: '613000104821',
    volumeMl: 150,
    bottleSizeBarcode: 'SZ-150ML',
    customerUid: 'cust_other_2',
    amountDzd: 9000,
    isFreeGift: false,
    timeLabel: 'بداية السنة',
    createdAtMs: EARLIER_THIS_YEAR_MS,
  },
];

export const INITIAL_PURCHASES: RefillPurchase[] = [
  {
    id: 'pur_1',
    productId: 'prod_ward_taif',
    productName: 'خلاصة ورد الطائف الأسود',
    volumeMl: 200,
    costPerMlDzd: 20,
    totalCostDzd: 4000,
    supplierName: 'مورد الزيوت الشرقية',
    timeLabel: 'اليوم 09:00 ص',
    createdAtMs: TODAY_MS,
  },
  {
    id: 'pur_2',
    productId: 'prod_oud_royal',
    productName: 'تعبئة عود ملكي معتّق',
    volumeMl: 1000,
    costPerMlDzd: 28,
    totalCostDzd: 28000,
    supplierName: 'مختبر العود الملكي',
    timeLabel: 'هذا الشهر',
    createdAtMs: Math.min(EARLIER_THIS_MONTH_MS, NOW - 2 * DAY_MS),
  },
  {
    id: 'pur_3',
    productId: 'prod_white_musk',
    productName: 'مسك الغزال الأبيض النقي',
    volumeMl: 2000,
    costPerMlDzd: 22,
    totalCostDzd: 44000,
    supplierName: 'دار النخبة للزيوت',
    timeLabel: 'بداية السنة',
    createdAtMs: EARLIER_THIS_YEAR_MS,
  },
];
