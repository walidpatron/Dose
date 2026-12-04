import {type FlutterCodeFile} from './flutterPart1Files';

export const FLUTTER_SECURITY_FILES: FlutterCodeFile[] = [
  {
    id: 'firestore_rules',
    path: 'firestore.rules',
    titleAr: 'قواعد أمان Firestore الإنتاجية',
    layer: 'قواعد الأمان (Security)',
    language: 'rules',
    summaryAr: 'حماية صارمة لأدوار التاجر والزبون، ومنع تلاعب الزبائن برصيد الولاء 5+1 أو الأدوار.',
    content: `rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {

    // -------------------------------------------------------------------------
    // دوال التحقق الأساسية (Authentication & Role Helpers)
    // -------------------------------------------------------------------------
    function isSignedIn() {
      return request.auth != null;
    }

    function isOwner(userId) {
      return isSignedIn() && request.auth.uid == userId;
    }

    function currentUserDoc() {
      return get(/databases/$(database)/documents/users/$(request.auth.uid));
    }

    function isMerchant() {
      return isSignedIn()
        && exists(/databases/$(database)/documents/users/$(request.auth.uid))
        && currentUserDoc().data.role == 'merchant';
    }

    function isEmployee() {
      return isSignedIn()
        && exists(/databases/$(database)/documents/users/$(request.auth.uid))
        && currentUserDoc().data.role == 'employee';
    }

    function isStaff() {
      return isMerchant() || isEmployee();
    }

    function isValidString(value, minLen, maxLen) {
      return value is string && value.size() >= minLen && value.size() <= maxLen;
    }

    function isValidLoyaltyCount(value) {
      return value is int && value >= 0 && value <= 5;
    }

    // -------------------------------------------------------------------------
    // 1. مجموعة المستخدمين (users/{userId})
    // -------------------------------------------------------------------------
    match /users/{userId} {
      // الزبون يقرأ ملفه فقط، وصاحب المحل والموظف يقرؤون ملف الزبون عند مسح QR
      allow read: if isOwner(userId) || isStaff();

      // إنشاء الحساب الجديد عبر Google: إجبارياً بدور customer وعداد ولاء 0
      allow create: if isOwner(userId)
        && request.resource.data.uid == request.auth.uid
        && request.resource.data.role == 'customer'
        && request.resource.data.loyaltyCount == 0
        && (!('loyaltyBottleVolumesMl' in request.resource.data)
            || (request.resource.data.loyaltyBottleVolumesMl is list
                && request.resource.data.loyaltyBottleVolumesMl.size() == 0))
        && isValidString(request.resource.data.fullName, 2, 80)
        && request.resource.data.email is string
        && (!('phoneNumber' in request.resource.data)
            || request.resource.data.phoneNumber == null
            || isValidString(request.resource.data.phoneNumber, 8, 24))
        && (!('photoUrl' in request.resource.data)
            || request.resource.data.photoUrl == null
            || request.resource.data.photoUrl is string);

      // التحديث:
      // - صاحب المحل أو الموظف: تعديل loyaltyCount (0..5) وأحجام القارورات الـ 5 (loyaltyBottleVolumesMl)
      // - صاحب المحل فقط: تعيين أو إلغاء دور الموظف (employee / customer) لغير حسابه
      // - الزبون: تعديل اسمه فقط ويُمنع تماماً من تعديل role أو loyaltyCount أو أحجام القارورات
      allow update: if (
        isStaff()
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['loyaltyCount', 'loyaltyBottleVolumesMl'])
        && isValidLoyaltyCount(request.resource.data.loyaltyCount)
        && (!('loyaltyBottleVolumesMl' in request.resource.data)
            || (request.resource.data.loyaltyBottleVolumesMl is list
                && request.resource.data.loyaltyBottleVolumesMl.size() <= 5))
      ) || (
        isMerchant()
        && userId != request.auth.uid
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['role'])
        && request.resource.data.role in ['customer', 'employee']
      ) || (
        isOwner(userId)
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['fullName'])
        && isValidString(request.resource.data.fullName, 2, 80)
      );

      allow delete: if false;
    }

    // -------------------------------------------------------------------------
    // 2. مخزون العطور بالملل (products/{productId})
    // -------------------------------------------------------------------------
    match /products/{productId} {
      allow read: if isStaff();

      allow create, delete: if isMerchant();

      // صاحب المحل يملك صلاحية التعديل الكاملة (حجم مخزون غير محدود بالملل وأسعار الشراء والبيع)،
      // بينما الموظف يخصم من stockMl بين 5 و 200 ملل فقط عبر باركود القارورة
      allow update: if (
        isMerchant()
        && isValidString(request.resource.data.name, 1, 120)
        && request.resource.data.scentNotes is string
        && isValidString(request.resource.data.barcode, 1, 64)
        && request.resource.data.sellingPricePerMlDzd is number
        && request.resource.data.sellingPricePerMlDzd >= 0
        && request.resource.data.costPricePerMlDzd is number
        && request.resource.data.costPricePerMlDzd >= 0
        && request.resource.data.stockMl is int
        && request.resource.data.stockMl >= 0
        && request.resource.data.minStockAlertMl is int
        && request.resource.data.minStockAlertMl >= 0
      ) || (
        isEmployee()
        && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['stockMl', 'updatedAt'])
        && request.resource.data.stockMl is int
        && request.resource.data.stockMl >= 0
        && request.resource.data.stockMl <= resource.data.stockMl - 5
        && request.resource.data.stockMl >= resource.data.stockMl - 200
      );
    }

    // -------------------------------------------------------------------------
    // 3. باركود أحجام القارورات من 5 ملل إلى 200 ملل (bottle_sizes/{sizeId})
    // -------------------------------------------------------------------------
    match /bottle_sizes/{sizeId} {
      allow read: if isStaff();

      allow create, update, delete: if isMerchant()
        && (request.method == 'delete' || (
          request.resource.data.volumeMl is int
          && request.resource.data.volumeMl >= 5
          && request.resource.data.volumeMl <= 200
          && isValidString(request.resource.data.labelAr, 1, 80)
          && isValidString(request.resource.data.barcode, 1, 64)
        ));
    }

    // -------------------------------------------------------------------------
    // 4. سجل المبيعات والمداخيل (sales/{saleId}) — القراءة محجوبة عن الموظف
    // -------------------------------------------------------------------------
    match /sales/{saleId} {
      // صاحب المحل يقرأ جميع المبيعات والمداخيل، والزبون يقرأ مشترياته فقط، والموظف ممنوع تماماً من القراءة
      allow read: if isMerchant()
        || (isSignedIn() && resource.data.customerUid == request.auth.uid);

      // الموظف وصاحب المحل يمكنهما تسجيل بيع جديد (5 إلى 200 ملل) أو تسليم هدية 5+1
      allow create: if isStaff()
        && isValidString(request.resource.data.productId, 1, 120)
        && isValidString(request.resource.data.productName, 1, 150)
        && request.resource.data.barcode is string
        && request.resource.data.volumeMl is int
        && request.resource.data.volumeMl >= 5
        && request.resource.data.volumeMl <= 200
        && request.resource.data.bottleSizeBarcode is string
        && (request.resource.data.customerUid == null
            || request.resource.data.customerUid is string)
        && request.resource.data.isFreeGift is bool
        && request.resource.data.amountDzd is number
        && request.resource.data.amountDzd >= 0
        && (!request.resource.data.isFreeGift || request.resource.data.amountDzd == 0);

      allow update, delete: if isMerchant();
    }

    // -------------------------------------------------------------------------
    // 5. العروض اليومية (daily_offers/{offerId})
    // -------------------------------------------------------------------------
    match /daily_offers/{offerId} {
      allow read: if isStaff()
        || (isSignedIn() && resource.data.isActive == true);

      allow create, update, delete: if isMerchant()
        && (request.method == 'delete' || (
          isValidString(request.resource.data.title, 1, 120)
          && request.resource.data.description is string
          && request.resource.data.priceDzd is number
          && request.resource.data.priceDzd >= 0
          && request.resource.data.imageUrl is string
          && request.resource.data.isActive is bool
        ));
    }

    // -------------------------------------------------------------------------
    // 6. سجل المشتريات والتوريدات (purchases/{purchaseId}) — لصاحب المحل فقط
    // -------------------------------------------------------------------------
    match /purchases/{purchaseId} {
      allow read: if isMerchant();

      allow create, update, delete: if isMerchant()
        && (request.method == 'delete' || (
          isValidString(request.resource.data.productId, 1, 120)
          && isValidString(request.resource.data.productName, 1, 150)
          && request.resource.data.volumeMl is int
          && request.resource.data.volumeMl > 0
          && request.resource.data.costPerMlDzd is number
          && request.resource.data.costPerMlDzd >= 0
          && request.resource.data.totalCostDzd is number
          && request.resource.data.totalCostDzd >= 0
          && request.resource.data.supplierName is string
        ));
    }

    // -------------------------------------------------------------------------
    // 7. معلومات التواصل الخاصة بصاحب المحل وإعدادات المتجر (app_settings/store_contact)
    // -------------------------------------------------------------------------
    match /app_settings/{docId} {
      // يمكن لجميع الحسابات المسجلة (الزبون، الموظف، صاحب المحل) قراءة معلومات التواصل
      allow read: if isSignedIn();

      // صاحب المحل فقط يمكنه إنشاء أو تعديل معلومات التواصل الخاصة به
      allow create, update: if isMerchant()
        && docId == 'store_contact'
        && isValidString(request.resource.data.shopName, 2, 100)
        && isValidString(request.resource.data.ownerName, 2, 80)
        && isValidString(request.resource.data.phone, 6, 30)
        && request.resource.data.whatsapp is string
        && request.resource.data.email is string
        && request.resource.data.address is string
        && request.resource.data.workingHours is string;

      allow delete: if false;
    }

    // -------------------------------------------------------------------------
    // منع الوصول الافتراضي لأي مسار غير معرف
    // -------------------------------------------------------------------------
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
`,
  },
];
