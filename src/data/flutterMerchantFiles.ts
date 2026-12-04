import {type FlutterCodeFile} from './flutterPart1Files';

export const FLUTTER_MERCHANT_FILES: FlutterCodeFile[] = [
  {
    id: 'merchant_service',
    path: 'lib/services/merchant_service.dart',
    titleAr: 'خدمة التاجر والموظف والمخزون والماسح الثنائي',
    layer: 'خدمات Firebase',
    language: 'dart',
    summaryAr: 'إدارة مداخيل اليوم لصاحب المحل، صلاحيات الموظف، خصم المخزون بالباركود، أختام الولاء 5+1، ورفع صور العروض.',
    content: `import 'dart:io';
import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_storage/firebase_storage.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/bottle_size_model.dart';
import '../models/offer_model.dart';
import '../models/product_model.dart';
import '../models/purchase_model.dart';
import '../models/sale_model.dart';
import '../models/user_model.dart';

enum LoyaltyScanOutcome {
  stamped,
  eligibleForFreeGift,
}

enum ReportPeriod {
  daily,
  monthly,
  annual,
}

class LoyaltyScanResult {
  final LoyaltyScanOutcome outcome;
  final UserModel customer;
  final int updatedCount;
  final int calculatedFreeBottleMl;

  const LoyaltyScanResult({
    required this.outcome,
    required this.customer,
    required this.updatedCount,
    required this.calculatedFreeBottleMl,
  });
}

class MerchantFirestoreService {
  final FirebaseFirestore _firestore;
  final FirebaseStorage _storage;

  MerchantFirestoreService({
    FirebaseFirestore? firestore,
    FirebaseStorage? storage,
  })  : _firestore = firestore ?? FirebaseFirestore.instance,
        _storage = storage ?? FirebaseStorage.instance;

  Stream<List<ProductModel>> watchAllProducts() {
    return _firestore
        .collection('products')
        .orderBy('updatedAt', descending: true)
        .snapshots()
        .map((snap) => snap.docs.map(ProductModel.fromFirestore).toList())
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Stream<List<BottleSizeModel>> watchBottleSizes() {
    return _firestore
        .collection('bottle_sizes')
        .orderBy('volumeMl')
        .snapshots()
        .map((snap) => snap.docs.map(BottleSizeModel.fromFirestore).toList())
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  DateTime _periodStart(ReportPeriod period) {
    final now = DateTime.now();
    switch (period) {
      case ReportPeriod.daily:
        return DateTime(now.year, now.month, now.day);
      case ReportPeriod.monthly:
        return DateTime(now.year, now.month, 1);
      case ReportPeriod.annual:
        return DateTime(now.year, 1, 1);
    }
  }

  Stream<List<SaleModel>> watchTodaySales() {
    return watchSalesForPeriod(ReportPeriod.daily);
  }

  Stream<List<SaleModel>> watchSalesForPeriod(ReportPeriod period) {
    final start = _periodStart(period);
    return _firestore
        .collection('sales')
        .where(
          'createdAt',
          isGreaterThanOrEqualTo: Timestamp.fromDate(start),
        )
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((snap) => snap.docs.map(SaleModel.fromFirestore).toList())
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Stream<List<PurchaseModel>> watchPurchasesForPeriod(ReportPeriod period) {
    final start = _periodStart(period);
    return _firestore
        .collection('purchases')
        .where(
          'createdAt',
          isGreaterThanOrEqualTo: Timestamp.fromDate(start),
        )
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((snap) => snap.docs.map(PurchaseModel.fromFirestore).toList())
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Stream<List<OfferModel>> watchAllOffers() {
    return _firestore
        .collection('daily_offers')
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((snap) => snap.docs.map(OfferModel.fromFirestore).toList())
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Future<ProductModel?> findProductByBarcode(String barcode) async {
    try {
      final query = await _firestore
          .collection('products')
          .where('barcode', isEqualTo: barcode.trim())
          .limit(1)
          .get();
      if (query.docs.isEmpty) return null;
      return ProductModel.fromFirestore(query.docs.first);
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<BottleSizeModel?> findBottleSizeByBarcode(String barcode) async {
    try {
      final query = await _firestore
          .collection('bottle_sizes')
          .where('barcode', isEqualTo: barcode.trim())
          .limit(1)
          .get();
      if (query.docs.isEmpty) return null;
      return BottleSizeModel.fromFirestore(query.docs.first);
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> saveBottleSize({
    String? existingId,
    required int volumeMl,
    required String labelAr,
    required String barcode,
  }) async {
    if (volumeMl < BottleSizeModel.minVolumeMl ||
        volumeMl > BottleSizeModel.maxVolumeMl) {
      throw const AppFirebaseException(
        code: 'invalid-volume',
        message: 'حجم القارورة المسموح للبيع يبدأ من 5 ملل حتى 200 ملل فقط.',
      );
    }
    try {
      final ref = existingId != null
          ? _firestore.collection('bottle_sizes').doc(existingId)
          : _firestore.collection('bottle_sizes').doc();

      final model = BottleSizeModel(
        id: ref.id,
        volumeMl: volumeMl,
        labelAr: labelAr,
        barcode: barcode,
        updatedAt: DateTime.now(),
      );
      await ref.set(model.toFirestore(), SetOptions(merge: true));
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> deleteBottleSize(String sizeId) async {
    try {
      await _firestore.collection('bottle_sizes').doc(sizeId).delete();
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<ProductModel> recordProductScanSale({
    required ProductModel product,
    required BottleSizeModel bottleSize,
    String? customerUid,
  }) async {
    if (!bottleSize.isValidVolume) {
      throw const AppFirebaseException(
        code: 'invalid-volume',
        message: 'البيع متاح فقط لأحجام القارورات من 5 ملل إلى 200 ملل.',
      );
    }

    try {
      final productRef = _firestore.collection('products').doc(product.id);
      final saleRef = _firestore.collection('sales').doc();

      late ProductModel updatedProduct;

      await _firestore.runTransaction((transaction) async {
        final snap = await transaction.get(productRef);
        if (!snap.exists) {
          throw const AppFirebaseException(
            code: 'not-found',
            message: 'هذا العطر لم يعد موجوداً في المخزون.',
          );
        }

        final fresh = ProductModel.fromFirestore(snap);
        if (fresh.stockMl < bottleSize.volumeMl) {
          throw AppFirebaseException(
            code: 'out-of-stock',
            message:
                'الكمية المتبقية من "\${fresh.name}" هي \${fresh.stockMl} ملل ولا تكفي لتعبئة \${bottleSize.volumeMl} ملل.',
          );
        }

        final nextStockMl = fresh.stockMl - bottleSize.volumeMl;
        transaction.update(productRef, {
          'stockMl': nextStockMl,
          'updatedAt': FieldValue.serverTimestamp(),
        });

        final sale = SaleModel(
          id: saleRef.id,
          productId: fresh.id,
          productName: fresh.name,
          barcode: fresh.barcode,
          volumeMl: bottleSize.volumeMl,
          bottleSizeBarcode: bottleSize.barcode,
          customerUid:
              (customerUid != null && customerUid.trim().isNotEmpty)
                  ? customerUid.trim()
                  : null,
          amountDzd: fresh.sellingPriceForVolume(bottleSize.volumeMl),
          isFreeGift: false,
          createdAt: DateTime.now(),
        );
        transaction.set(saleRef, sale.toFirestore());

        updatedProduct = ProductModel(
          id: fresh.id,
          name: fresh.name,
          scentNotes: fresh.scentNotes,
          barcode: fresh.barcode,
          sellingPricePerMlDzd: fresh.sellingPricePerMlDzd,
          costPricePerMlDzd: fresh.costPricePerMlDzd,
          stockMl: nextStockMl,
          minStockAlertMl: fresh.minStockAlertMl,
          updatedAt: DateTime.now(),
        );
      });

      return updatedProduct;
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<LoyaltyScanResult> processCustomerLoyaltyScan(
    String customerUid, {
    int? purchasedVolumeMl,
  }) async {
    try {
      final userRef = _firestore.collection('users').doc(customerUid.trim());

      return await _firestore.runTransaction((transaction) async {
        final snap = await transaction.get(userRef);
        if (!snap.exists) {
          throw const AppFirebaseException(
            code: 'not-found',
            message: 'لم يتم العثور على حساب زبون مطابق لهذا الرمز.',
          );
        }

        final customer = UserModel.fromFirestore(snap);
        if (customer.loyaltyCount >= 5) {
          return LoyaltyScanResult(
            outcome: LoyaltyScanOutcome.eligibleForFreeGift,
            customer: customer,
            updatedCount: 5,
            calculatedFreeBottleMl: customer.calculatedFreeBottleMl,
          );
        }

        final nextCount = customer.loyaltyCount + 1;
        final safeVol = (purchasedVolumeMl ?? 30).clamp(5, 200);
        final updatedVolumes = <int>[
          ...customer.loyaltyBottleVolumesMl,
          safeVol,
        ].take(5).toList(growable: false);

        transaction.update(userRef, {
          'loyaltyCount': nextCount,
          'loyaltyBottleVolumesMl': updatedVolumes,
        });

        final updatedCustomer = customer.copyWith(
          loyaltyCount: nextCount,
          loyaltyBottleVolumesMl: updatedVolumes,
        );

        return LoyaltyScanResult(
          outcome: LoyaltyScanOutcome.stamped,
          customer: updatedCustomer,
          updatedCount: nextCount,
          calculatedFreeBottleMl: updatedCustomer.calculatedFreeBottleMl,
        );
      });
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> confirmFreeGiftRedemption({
    required UserModel customer,
    String? giftProductName,
    int? volumeMl,
  }) async {
    try {
      final userRef = _firestore.collection('users').doc(customer.uid);
      final saleRef = _firestore.collection('sales').doc();
      final freeVolumeMl =
          (volumeMl ?? customer.calculatedFreeBottleMl).clamp(5, 200);
      final resolvedTitle = giftProductName ??
          'قارورة عطر مجانية \$freeVolumeMl ملل (متوسط 5 قارورات)';

      await _firestore.runTransaction((transaction) async {
        transaction.update(userRef, {
          'loyaltyCount': 0,
          'loyaltyBottleVolumesMl': const <int>[],
        });
        transaction.set(saleRef, {
          'productId': 'loyalty_gift_5_plus_1',
          'productName': resolvedTitle,
          'barcode': 'GIFT-5PLUS1',
          'volumeMl': freeVolumeMl,
          'bottleSizeBarcode': 'GIFT-5PLUS1',
          'customerUid': customer.uid,
          'amountDzd': 0.0,
          'isFreeGift': true,
          'createdAt': FieldValue.serverTimestamp(),
        });
      });
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> saveProduct({
    String? existingId,
    required String name,
    required String scentNotes,
    required String barcode,
    required double sellingPricePerMlDzd,
    required double costPricePerMlDzd,
    required int stockMl,
    required int minStockAlertMl,
    String supplierName = 'توريد مخزون',
  }) async {
    if (stockMl < 0 || minStockAlertMl < 0) {
      throw const AppFirebaseException(
        code: 'invalid-stock',
        message: 'حجم المخزون بالملل يجب أن يكون 0 ملل أو أكثر.',
      );
    }
    try {
      final ref = existingId != null
          ? _firestore.collection('products').doc(existingId)
          : _firestore.collection('products').doc();

      int previousStockMl = 0;
      if (existingId != null) {
        final existingSnap = await ref.get();
        if (existingSnap.exists) {
          previousStockMl =
              ((existingSnap.data()?['stockMl'] ?? 0) as num).toInt();
        }
      }

      final product = ProductModel(
        id: ref.id,
        name: name,
        scentNotes: scentNotes,
        barcode: barcode,
        sellingPricePerMlDzd: sellingPricePerMlDzd,
        costPricePerMlDzd: costPricePerMlDzd,
        stockMl: stockMl,
        minStockAlertMl: minStockAlertMl,
        updatedAt: DateTime.now(),
      );

      final addedMl =
          existingId == null ? stockMl : (stockMl - previousStockMl);

      final batch = _firestore.batch();
      batch.set(ref, product.toFirestore(), SetOptions(merge: true));

      if (addedMl > 0) {
        final purchaseRef = _firestore.collection('purchases').doc();
        final purchase = PurchaseModel(
          id: purchaseRef.id,
          productId: ref.id,
          productName: name.trim(),
          volumeMl: addedMl,
          costPerMlDzd: costPricePerMlDzd,
          totalCostDzd: addedMl * costPricePerMlDzd,
          supplierName: supplierName,
          createdAt: DateTime.now(),
        );
        batch.set(purchaseRef, purchase.toFirestore());
      }

      await batch.commit();
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> recordPurchase({
    required ProductModel product,
    required int addedVolumeMl,
    required double costPerMlDzd,
    String supplierName = 'توريد مخزون',
  }) async {
    if (addedVolumeMl <= 0) {
      throw const AppFirebaseException(
        code: 'invalid-volume',
        message: 'كمية الشراء بالملل يجب أن تكون أكبر من 0.',
      );
    }
    try {
      final productRef = _firestore.collection('products').doc(product.id);
      final purchaseRef = _firestore.collection('purchases').doc();

      await _firestore.runTransaction((transaction) async {
        final snap = await transaction.get(productRef);
        final currentStockMl =
            snap.exists ? ((snap.data()?['stockMl'] ?? 0) as num).toInt() : 0;

        transaction.update(productRef, {
          'stockMl': currentStockMl + addedVolumeMl,
          'costPricePerMlDzd': costPerMlDzd,
          'updatedAt': FieldValue.serverTimestamp(),
        });

        final purchase = PurchaseModel(
          id: purchaseRef.id,
          productId: product.id,
          productName: product.name,
          volumeMl: addedVolumeMl,
          costPerMlDzd: costPerMlDzd,
          totalCostDzd: addedVolumeMl * costPerMlDzd,
          supplierName: supplierName,
          createdAt: DateTime.now(),
        );
        transaction.set(purchaseRef, purchase.toFirestore());
      });
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> deleteProduct(String productId) async {
    try {
      await _firestore.collection('products').doc(productId).delete();
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<String> uploadOfferImage(File imageFile) async {
    try {
      final fileName = 'offer_\${DateTime.now().millisecondsSinceEpoch}.jpg';
      final ref = _storage.ref().child('daily_offers').child(fileName);
      final task = await ref.putFile(imageFile);
      return await task.ref.getDownloadURL();
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> publishDailyOffer({
    required String title,
    required String description,
    required double priceDzd,
    required String imageUrl,
    required bool isActive,
  }) async {
    try {
      final ref = _firestore.collection('daily_offers').doc();
      final offer = OfferModel(
        id: ref.id,
        title: title,
        description: description,
        priceDzd: priceDzd,
        imageUrl: imageUrl,
        isActive: isActive,
        createdAt: DateTime.now(),
      );
      await ref.set(offer.toFirestore());
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> toggleOfferActive({
    required String offerId,
    required bool isActive,
  }) async {
    try {
      await _firestore.collection('daily_offers').doc(offerId).update({
        'isActive': isActive,
      });
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Future<void> deleteOffer(String offerId) async {
    try {
      await _firestore.collection('daily_offers').doc(offerId).delete();
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }

  Stream<List<UserModel>> watchManagedAccounts() {
    return _firestore
        .collection('users')
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map((snap) => snap.docs
            .map(UserModel.fromFirestore)
            .where((u) => !u.isMerchant)
            .toList())
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Future<void> updateUserRole({
    required String targetUid,
    required UserRole newRole,
  }) async {
    try {
      if (newRole == UserRole.merchant) {
        throw const AppFirebaseException(
          code: 'invalid-role',
          message: 'لا يمكن ترقية الحساب إلى دور صاحب المحل من هنا.',
        );
      }
      await _firestore.collection('users').doc(targetUid).update({
        'role': newRole.name,
      });
    } catch (e) {
      throw FirebaseErrorMapper.map(e);
    }
  }
}
`,
  },
  {
    id: 'merchant_home_screen',
    path: 'lib/screens/merchant/merchant_home_screen.dart',
    titleAr: 'لوحة صاحب المحل والموظف (صلاحيات مالية مفصولة)',
    layer: 'واجهة التاجر (Merchant)',
    language: 'dart',
    summaryAr: 'عرض المداخيل وإدارة الموظفين والعروض لصاحب المحل، وحجب المداخيل والتكاليف عن حساب الموظف مع إبقاء الماسح والمخزون.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';
import 'package:provider/provider.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/product_model.dart';
import '../../models/sale_model.dart';
import '../../models/user_model.dart';
import '../../services/auth_service.dart';
import '../../services/merchant_service.dart';
import '../../services/settings_controller.dart';
import '../shared/settings_screen.dart';
import 'dual_scanner_screen.dart';
import 'inventory_screen.dart';
import 'offers_publisher_screen.dart';
import 'reports_screen.dart';

class MerchantHomeScreen extends StatefulWidget {
  final UserModel staffUser;

  const MerchantHomeScreen({
    super.key,
    required this.staffUser,
  });

  @override
  State<MerchantHomeScreen> createState() => _MerchantHomeScreenState();
}

class _MerchantHomeScreenState extends State<MerchantHomeScreen> {
  int _selectedTab = 0;
  late final MerchantFirestoreService _merchantService;

  bool get _canViewRevenue => widget.staffUser.canViewRevenue;

  @override
  void initState() {
    super.initState();
    _merchantService = MerchantFirestoreService();
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettingsController>();

    final pages = <Widget>[
      _MerchantDashboardTab(
        staffUser: widget.staffUser,
        merchantService: _merchantService,
        onOpenScanner: () => setState(() => _selectedTab = 1),
        onOpenInventory: () => setState(() => _selectedTab = 2),
        onOpenReports: () => setState(() => _selectedTab = 4),
      ),
      DualScannerScreen(
        merchantService: _merchantService,
        canViewRevenue: _canViewRevenue,
      ),
      InventoryScreen(
        merchantService: _merchantService,
        canViewRevenue: _canViewRevenue,
      ),
      if (_canViewRevenue)
        OffersPublisherScreen(merchantService: _merchantService),
      if (_canViewRevenue)
        ReportsScreen(merchantService: _merchantService),
      if (!_canViewRevenue)
        SettingsScreen(currentUser: widget.staffUser),
    ];

    final destinations = <NavigationDestination>[
      NavigationDestination(
        icon: const Icon(Icons.dashboard_outlined),
        selectedIcon: const Icon(Icons.dashboard_rounded, color: AppTheme.warmGold),
        label: settings.tr('tabDashboard'),
      ),
      NavigationDestination(
        icon: const Icon(Icons.qr_code_scanner_outlined),
        selectedIcon: const Icon(Icons.qr_code_scanner_rounded, color: AppTheme.warmGold),
        label: settings.tr('tabScanner'),
      ),
      NavigationDestination(
        icon: const Icon(Icons.inventory_2_outlined),
        selectedIcon: const Icon(Icons.inventory_2_rounded, color: AppTheme.warmGold),
        label: settings.tr('tabInventory'),
      ),
      if (_canViewRevenue)
        NavigationDestination(
          icon: const Icon(Icons.campaign_outlined),
          selectedIcon: const Icon(Icons.campaign_rounded, color: AppTheme.warmGold),
          label: settings.tr('tabMerchantOffers'),
        ),
      if (_canViewRevenue)
        NavigationDestination(
          icon: const Icon(Icons.assessment_outlined),
          selectedIcon: const Icon(Icons.assessment_rounded, color: AppTheme.warmGold),
          label: settings.tr('tabReports'),
        ),
      if (!_canViewRevenue)
        NavigationDestination(
          icon: const Icon(Icons.settings_outlined),
          selectedIcon: const Icon(Icons.settings_rounded, color: AppTheme.warmGold),
          label: settings.tr('tabSettings'),
        ),
    ];

    final safeIndex = _selectedTab.clamp(0, pages.length - 1);

    return Scaffold(
      body: IndexedStack(
        index: safeIndex,
        children: pages,
      ),
      bottomNavigationBar: NavigationBar(
        backgroundColor: AppTheme.cardSurface(context),
        indicatorColor: AppTheme.warmGold.withValues(alpha: 0.18),
        selectedIndex: safeIndex,
        onDestinationSelected: (index) => setState(() => _selectedTab = index),
        destinations: destinations,
      ),
    );
  }
}

class _MerchantDashboardTab extends StatefulWidget {
  final UserModel staffUser;
  final MerchantFirestoreService merchantService;
  final VoidCallback onOpenScanner;
  final VoidCallback onOpenInventory;
  final VoidCallback onOpenReports;

  const _MerchantDashboardTab({
    required this.staffUser,
    required this.merchantService,
    required this.onOpenScanner,
    required this.onOpenInventory,
    required this.onOpenReports,
  });

  @override
  State<_MerchantDashboardTab> createState() => _MerchantDashboardTabState();
}

class _MerchantDashboardTabState extends State<_MerchantDashboardTab> {
  int _refreshSeed = 0;

  bool get _canViewRevenue => widget.staffUser.canViewRevenue;

  Future<void> _confirmSignOut() async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (dialogContext) => AlertDialog(
        backgroundColor: AppTheme.surfaceCharcoal,
        title: const Text('تسجيل الخروج'),
        content: Text(
          _canViewRevenue
              ? 'هل تريد الخروج من لوحة صاحب المحل؟'
              : 'هل تريد الخروج من حساب الموظف؟',
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(false),
            child: const Text('إلغاء'),
          ),
          TextButton(
            onPressed: () => Navigator.of(dialogContext).pop(true),
            child: const Text(
              'خروج',
              style: TextStyle(color: AppTheme.warmGold),
            ),
          ),
        ],
      ),
    );
    if (confirm == true && mounted) {
      await context.read<GoogleAuthService>().signOut();
    }
  }

  void _openStaffManagement() {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surfaceCharcoal,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => _StaffManagementSheet(
        merchantService: widget.merchantService,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: StreamBuilder<List<ProductModel>>(
        key: ValueKey('products_\$_refreshSeed'),
        stream: widget.merchantService.watchAllProducts(),
        builder: (context, productsSnap) {
          if (productsSnap.connectionState == ConnectionState.waiting) {
            return const Center(
              child: CircularProgressIndicator(color: AppTheme.warmGold),
            );
          }

          if (productsSnap.hasError) {
            return _DashboardErrorState(
              error: productsSnap.error!,
              onRetry: () => setState(() => _refreshSeed++),
            );
          }

          final products = productsSnap.data ?? const <ProductModel>[];
          final lowStockProducts =
              products.where((p) => p.isLowStock).toList(growable: false);

          // الموظف لا يقرأ مجموعة sales إطلاقاً التزاماً بقواعد الأمان ومنع الاطلاع على المداخيل
          if (!_canViewRevenue) {
            final totalMlInStock = products.fold<int>(
              0,
              (sum, p) => sum + p.stockMl,
            );
            return _buildDashboardScroll(
              context: context,
              products: products,
              lowStockProducts: lowStockProducts,
              todaySales: const <SaleModel>[],
              totalMlInStock: totalMlInStock,
            );
          }

          return StreamBuilder<List<SaleModel>>(
            key: ValueKey('sales_\$_refreshSeed'),
            stream: widget.merchantService.watchTodaySales(),
            builder: (context, salesSnap) {
              if (salesSnap.connectionState == ConnectionState.waiting &&
                  !salesSnap.hasData) {
                return const Center(
                  child: CircularProgressIndicator(color: AppTheme.warmGold),
                );
              }

              if (salesSnap.hasError) {
                return _DashboardErrorState(
                  error: salesSnap.error!,
                  onRetry: () => setState(() => _refreshSeed++),
                );
              }

              final todaySales = salesSnap.data ?? const <SaleModel>[];
              return _buildDashboardScroll(
                context: context,
                products: products,
                lowStockProducts: lowStockProducts,
                todaySales: todaySales,
                totalMlInStock: 0,
              );
            },
          );
        },
      ),
    );
  }

  Widget _buildDashboardScroll({
    required BuildContext context,
    required List<ProductModel> products,
    required List<ProductModel> lowStockProducts,
    required List<SaleModel> todaySales,
    required int totalMlInStock,
  }) {
    final todayRevenue = todaySales.fold<double>(
      0.0,
      (sum, sale) => sum + sale.amountDzd,
    );
    final totalBottlesSold = todaySales.length;

    return SingleChildScrollView(
      padding: const EdgeInsetsDirectional.fromSTEB(20, 16, 20, 28),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      'أهلاً، \${widget.staffUser.fullName}',
                      style: Theme.of(context)
                          .textTheme
                          .titleLarge
                          ?.copyWith(color: AppTheme.warmGold),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      _canViewRevenue
                          ? 'لوحة إدارة محل تعبئة العطور'
                          : 'حساب الموظف · مسح الباركود والولاء والمخزون',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
              if (lowStockProducts.isNotEmpty)
                InkWell(
                  onTap: widget.onOpenInventory,
                  borderRadius: BorderRadius.circular(12),
                  child: Container(
                    padding: const EdgeInsetsDirectional.symmetric(
                      horizontal: 10,
                      vertical: 6,
                    ),
                    decoration: BoxDecoration(
                      color: AppTheme.errorCrimson.withValues(alpha: 0.16),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(
                        color: AppTheme.errorCrimson.withValues(alpha: 0.5),
                      ),
                    ),
                    child: Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        const Icon(
                          Icons.warning_amber_rounded,
                          color: AppTheme.errorCrimson,
                          size: 16,
                        ),
                        const SizedBox(width: 4),
                        Text(
                          'نقص (\${lowStockProducts.length})',
                          style: const TextStyle(
                            color: AppTheme.errorCrimson,
                            fontSize: 12,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              if (_canViewRevenue)
                IconButton(
                  tooltip: 'إدارة حسابات الموظفين',
                  onPressed: _openStaffManagement,
                  icon: const Icon(
                    Icons.manage_accounts_outlined,
                    color: AppTheme.warmGold,
                  ),
                ),
              IconButton(
                tooltip: context.watch<AppSettingsController>().tr('settingsTitle'),
                onPressed: () {
                  Navigator.of(context).push(
                    MaterialPageRoute<void>(
                      builder: (_) => SettingsScreen(currentUser: widget.staffUser),
                    ),
                  );
                },
                icon: const Icon(
                  Icons.settings_outlined,
                  color: AppTheme.warmGold,
                ),
              ),
              IconButton(
                onPressed: _confirmSignOut,
                icon: Icon(
                  Icons.logout_rounded,
                  color: AppTheme.mutedText(context),
                ),
              ),
            ],
          ),
          const SizedBox(height: 20),

          if (_canViewRevenue)
            Row(
              children: [
                Expanded(
                  child: _DashboardMetricCard(
                    title: 'مداخيل اليوم',
                    value: '\${todayRevenue.toStringAsFixed(0)} د.ج',
                    icon: Icons.payments_outlined,
                    highlight: true,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _DashboardMetricCard(
                    title: 'القارورات المباعة',
                    value: '\$totalBottlesSold قارورة',
                    icon: Icons.local_drink_outlined,
                  ),
                ),
              ],
            )
          else ...[
            Row(
              children: [
                Expanded(
                  child: _DashboardMetricCard(
                    title: 'الأصناف المتوفرة',
                    value: '\${products.length} عطر',
                    icon: Icons.spa_outlined,
                    highlight: true,
                  ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: _DashboardMetricCard(
                    title: 'إجمالي المخزون',
                    value: '\$totalMlInStock ملل',
                    icon: Icons.inventory_2_outlined,
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Container(
              padding: const EdgeInsetsDirectional.all(14),
              decoration: BoxDecoration(
                color: AppTheme.surfaceCharcoal,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: AppTheme.warmGold.withValues(alpha: 0.3),
                ),
              ),
              child: const Row(
                children: [
                  Icon(
                    Icons.lock_outline_rounded,
                    color: AppTheme.warmGold,
                    size: 20,
                  ),
                  SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'المداخيل والتقارير المالية وأسعار الشراء والبيع محجوبة عن حساب الموظف وتظهر لصاحب المحل فقط.',
                      style: TextStyle(fontSize: 12.5, color: AppTheme.softGray),
                    ),
                  ),
                ],
              ),
            ),
          ],
          const SizedBox(height: 16),

          ElevatedButton.icon(
            onPressed: widget.onOpenScanner,
            icon: const Icon(Icons.qr_code_scanner_rounded),
            label: const Text('فتح الماسح الضوئي السريع'),
          ),
          if (_canViewRevenue) ...[
            const SizedBox(height: 10),
            OutlinedButton.icon(
              onPressed: widget.onOpenReports,
              icon: const Icon(Icons.assessment_outlined, color: AppTheme.warmGold),
              label: const Text('تقارير المبيعات والمشتريات (يومي · شهري · سنوي)'),
            ),
          ],

          if (lowStockProducts.isNotEmpty) ...[
            const SizedBox(height: 24),
            Text(
              'تنبيهات نقص المخزون (ملل)',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 10),
            ...lowStockProducts.map(
              (product) => Padding(
                padding: const EdgeInsetsDirectional.only(bottom: 8),
                child: Container(
                  padding: const EdgeInsetsDirectional.all(14),
                  decoration: BoxDecoration(
                    color: AppTheme.surfaceCharcoal,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: AppTheme.errorCrimson.withValues(alpha: 0.4),
                    ),
                  ),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Expanded(
                        child: Text(
                          product.name,
                          style: const TextStyle(fontWeight: FontWeight.w600),
                        ),
                      ),
                      Text(
                        'متبقي \${product.stockMl} ملل',
                        style: const TextStyle(
                          color: AppTheme.errorCrimson,
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],

          if (_canViewRevenue) ...[
            const SizedBox(height: 24),
            Text(
              'سجل مبيعات اليوم',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 10),
            if (todaySales.isEmpty)
              Container(
                padding: const EdgeInsetsDirectional.all(24),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceCharcoal,
                  borderRadius: BorderRadius.circular(16),
                  border: Border.all(color: const Color(0x1AF8F9FA)),
                ),
                child: Text(
                  'لم تُسجل مبيعات اليوم بعد. استخدم الماسح لبدء البيع.',
                  textAlign: TextAlign.center,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              )
            else
              ...todaySales.take(10).map((sale) {
                final timeStr = DateFormat('HH:mm', 'ar').format(sale.createdAt);
                return Padding(
                  padding: const EdgeInsetsDirectional.only(bottom: 10),
                  child: Container(
                    padding: const EdgeInsetsDirectional.all(14),
                    decoration: BoxDecoration(
                      color: AppTheme.surfaceCharcoal,
                      borderRadius: BorderRadius.circular(14),
                      border: Border.all(color: const Color(0x1AF8F9FA)),
                    ),
                    child: Row(
                      children: [
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                sale.volumeMl > 0
                                    ? '\${sale.productName} (\${sale.volumeMl} ملل)'
                                    : sale.productName,
                                style: const TextStyle(fontWeight: FontWeight.w600),
                              ),
                              const SizedBox(height: 2),
                              Text(
                                'الساعة \$timeStr',
                                style: Theme.of(context)
                                    .textTheme
                                    .bodyMedium
                                    ?.copyWith(fontSize: 12),
                              ),
                            ],
                          ),
                        ),
                        Text(
                          sale.isFreeGift
                              ? 'هدية 5+1 مجانية'
                              : '\${sale.amountDzd.toStringAsFixed(0)} د.ج',
                          style: TextStyle(
                            color: sale.isFreeGift
                                ? AppTheme.successEmerald
                                : AppTheme.warmGold,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
          ],
        ],
      ),
    );
  }
}

class _DashboardErrorState extends StatelessWidget {
  final Object error;
  final VoidCallback onRetry;

  const _DashboardErrorState({
    required this.error,
    required this.onRetry,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsetsDirectional.all(24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            const Icon(
              Icons.error_outline_rounded,
              color: AppTheme.errorCrimson,
              size: 42,
            ),
            const SizedBox(height: 12),
            Text(
              FirebaseErrorMapper.map(error).message,
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 16),
            ElevatedButton(
              onPressed: onRetry,
              child: const Text('إعادة المحاولة'),
            ),
          ],
        ),
      ),
    );
  }
}

class _StaffManagementSheet extends StatelessWidget {
  final MerchantFirestoreService merchantService;

  const _StaffManagementSheet({required this.merchantService});

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsetsDirectional.fromSTEB(20, 20, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'إدارة حسابات الموظفين',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(color: AppTheme.warmGold),
            ),
            const SizedBox(height: 6),
            Text(
              'فعّل دور الموظف لأي حساب مسجل عبر Google ليتمكن من مسح الباركود وأختام 5+1 دون الاطلاع على المداخيل.',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 16),
            Flexible(
              child: StreamBuilder<List<UserModel>>(
                stream: merchantService.watchManagedAccounts(),
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const Padding(
                      padding: EdgeInsets.all(24),
                      child: Center(
                        child: CircularProgressIndicator(color: AppTheme.warmGold),
                      ),
                    );
                  }
                  if (snapshot.hasError) {
                    return Text(FirebaseErrorMapper.map(snapshot.error!).message);
                  }
                  final users = snapshot.data ?? const <UserModel>[];
                  if (users.isEmpty) {
                    return const Padding(
                      padding: EdgeInsets.all(20),
                      child: Text(
                        'لا توجد حسابات مسجلة بعد لتعيينها كموظفين.',
                        textAlign: TextAlign.center,
                      ),
                    );
                  }
                  return ListView.separated(
                    shrinkWrap: true,
                    itemCount: users.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (context, index) {
                      final account = users[index];
                      final isEmp = account.isEmployee;
                      return Container(
                        padding: const EdgeInsetsDirectional.all(12),
                        decoration: BoxDecoration(
                          color: AppTheme.deepCharcoal,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(
                            color: isEmp
                                ? AppTheme.warmGold.withValues(alpha: 0.45)
                                : const Color(0x1AF8F9FA),
                          ),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    account.fullName,
                                    style: const TextStyle(fontWeight: FontWeight.w600),
                                  ),
                                  Text(
                                    account.email,
                                    textDirection: TextDirection.ltr,
                                    style: const TextStyle(
                                      color: AppTheme.softGray,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Switch(
                              activeThumbColor: AppTheme.warmGold,
                              value: isEmp,
                              onChanged: (val) async {
                                try {
                                  await merchantService.updateUserRole(
                                    targetUid: account.uid,
                                    newRole: val
                                        ? UserRole.employee
                                        : UserRole.customer,
                                  );
                                } catch (e) {
                                  if (context.mounted) {
                                    ScaffoldMessenger.of(context).showSnackBar(
                                      SnackBar(
                                        content: Text(
                                          FirebaseErrorMapper.map(e).message,
                                        ),
                                      ),
                                    );
                                  }
                                }
                              },
                            ),
                          ],
                        ),
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DashboardMetricCard extends StatelessWidget {
  final String title;
  final String value;
  final IconData icon;
  final bool highlight;

  const _DashboardMetricCard({
    required this.title,
    required this.value,
    required this.icon,
    this.highlight = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.all(16),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCharcoal,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: highlight
              ? AppTheme.warmGold.withValues(alpha: 0.55)
              : const Color(0x1AF8F9FA),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, color: AppTheme.warmGold, size: 22),
          const SizedBox(height: 12),
          Text(
            title,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(fontSize: 12),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              color: highlight ? AppTheme.warmGold : AppTheme.offWhite,
              fontSize: 18,
              fontWeight: FontWeight.w700,
            ),
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    id: 'dual_scanner_screen',
    path: 'lib/screens/merchant/dual_scanner_screen.dart',
    titleAr: 'الماسح الثنائي (العطر + باركود الحجم 5–200 ملل + الولاء)',
    layer: 'واجهة التاجر (Merchant)',
    language: 'dart',
    summaryAr: 'مسح باركود العطر ثم مسح باركود حجم القارورة (5 إلى 200 ملل) لخصم الملل بدقة، ومسح QR الولاء 5+1.',
    content: `import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/bottle_size_model.dart';
import '../../models/product_model.dart';
import '../../models/user_model.dart';
import '../../services/merchant_service.dart';
import 'inventory_screen.dart';

enum ScannerMode {
  productBarcode,
  loyaltyQr,
}

class DualScannerScreen extends StatefulWidget {
  final MerchantFirestoreService merchantService;
  final bool canViewRevenue;

  const DualScannerScreen({
    super.key,
    required this.merchantService,
    this.canViewRevenue = true,
  });

  @override
  State<DualScannerScreen> createState() => _DualScannerScreenState();
}

class _DualScannerScreenState extends State<DualScannerScreen> {
  final MobileScannerController _scannerController = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
  );
  final TextEditingController _linkedCustomerController = TextEditingController();

  ScannerMode _mode = ScannerMode.productBarcode;
  ProductModel? _selectedPerfume;
  int _selectedLoyaltyVolumeMl = 30;
  bool _isProcessing = false;
  bool _torchEnabled = false;

  @override
  void dispose() {
    _scannerController.dispose();
    _linkedCustomerController.dispose();
    super.dispose();
  }

  Future<void> _onDetect(BarcodeCapture capture) async {
    if (_isProcessing) return;
    final rawValue = capture.barcodes.firstOrNull?.rawValue?.trim();
    if (rawValue == null || rawValue.isEmpty) return;

    setState(() => _isProcessing = true);
    await _scannerController.stop();

    try {
      if (_mode == ScannerMode.productBarcode) {
        await _handleProductOrBottleSizeBarcode(rawValue);
      } else {
        await _handleCustomerLoyaltyQr(rawValue);
      }
    } on AppFirebaseException catch (e) {
      if (mounted) _showErrorSnack(e.message);
    } catch (e) {
      if (mounted) _showErrorSnack(FirebaseErrorMapper.map(e).message);
    } finally {
      if (mounted) {
        setState(() => _isProcessing = false);
        await _scannerController.start();
      }
    }
  }

  Future<void> _handleProductOrBottleSizeBarcode(String barcode) async {
    // 1. فحص هل الباركود يعود لعطر في المخزون
    final matchedPerfume =
        await widget.merchantService.findProductByBarcode(barcode);
    if (!mounted) return;

    if (matchedPerfume != null) {
      setState(() => _selectedPerfume = matchedPerfume);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(
            'تم اختيار "\${matchedPerfume.name}" (المتبقي: \${matchedPerfume.stockMl} ملل). امسح الآن باركود حجم القارورة (5 إلى 200 ملل).',
          ),
        ),
      );
      return;
    }

    // 2. فحص هل الباركود مخصص لحجم قارورة (5 إلى 200 ملل)
    final matchedSize =
        await widget.merchantService.findBottleSizeByBarcode(barcode);
    if (!mounted) return;

    if (matchedSize != null) {
      final activePerfume = _selectedPerfume;
      if (activePerfume == null) {
        _showErrorSnack(
          'تم مسح باركود حجم (\${matchedSize.volumeMl} ملل). يرجى مسح باركود العطر أو اختياره أولاً.',
        );
        return;
      }

      final updated = await widget.merchantService.recordProductScanSale(
        product: activePerfume,
        bottleSize: matchedSize,
        customerUid: _linkedCustomerController.text.trim(),
      );
      if (!mounted) return;

      setState(() {
        _selectedPerfume = updated;
        _selectedLoyaltyVolumeMl = matchedSize.volumeMl;
      });
      final totalDzd = updated.sellingPriceForVolume(matchedSize.volumeMl);

      await showModalBottomSheet<void>(
        context: context,
        backgroundColor: AppTheme.surfaceCharcoal,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (sheetCtx) => Padding(
          padding: const EdgeInsetsDirectional.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.check_circle_rounded,
                color: AppTheme.successEmerald,
                size: 46,
              ),
              const SizedBox(height: 12),
              Text(
                'تم تسجيل بيع \${matchedSize.volumeMl} ملل من "\${updated.name}"',
                textAlign: TextAlign.center,
                style: Theme.of(sheetCtx).textTheme.titleMedium,
              ),
              const SizedBox(height: 6),
              Text(
                widget.canViewRevenue
                    ? 'سعر البيع: \${totalDzd.toStringAsFixed(0)} د.ج · المتبقي بالمخزون: \${updated.stockMl} ملل'
                    : 'تم خصم \${matchedSize.volumeMl} ملل · المتبقي بالمخزون: \${updated.stockMl} ملل',
                textAlign: TextAlign.center,
                style: Theme.of(sheetCtx).textTheme.bodyMedium,
              ),
              const SizedBox(height: 18),
              ElevatedButton(
                onPressed: () => Navigator.of(sheetCtx).pop(),
                child: const Text('متابعة المسح'),
              ),
            ],
          ),
        ),
      );
      return;
    }

    // 3. باركود غير مسجل لا كعطر ولا كحجم قارورة
    if (!widget.canViewRevenue) {
      _showErrorSnack(
        'هذا الباركود غير مسجل كعطر أو كحجم قارورة، يرجى إبلاغ صاحب المحل لتعريفه.',
      );
      return;
    }

    await _showUnknownBarcodeOptions(barcode);
  }

  Future<void> _showUnknownBarcodeOptions(String barcode) async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppTheme.surfaceCharcoal,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetCtx) => Padding(
        padding: const EdgeInsetsDirectional.all(20),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'باركود غير مسجل: \$barcode',
              style: Theme.of(sheetCtx).textTheme.titleMedium?.copyWith(
                    color: AppTheme.warmGold,
                  ),
            ),
            const SizedBox(height: 14),
            ElevatedButton.icon(
              onPressed: () => Navigator.of(sheetCtx).pop('perfume'),
              icon: const Icon(Icons.spa_outlined),
              label: const Text('تسجيله كعطر جديد في المخزون'),
            ),
            const SizedBox(height: 10),
            OutlinedButton.icon(
              style: OutlinedButton.styleFrom(
                foregroundColor: AppTheme.warmGold,
                side: const BorderSide(color: AppTheme.warmGold),
              ),
              onPressed: () => Navigator.of(sheetCtx).pop('size'),
              icon: const Icon(Icons.straighten_rounded),
              label: const Text('ربطه بحجم قارورة (5 إلى 200 ملل)'),
            ),
          ],
        ),
      ),
    );

    if (!mounted || choice == null) return;
    if (choice == 'perfume') {
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        backgroundColor: AppTheme.surfaceCharcoal,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (_) => ProductFormSheet(
          merchantService: widget.merchantService,
          initialBarcode: barcode,
        ),
      );
    } else if (choice == 'size') {
      await showModalBottomSheet<void>(
        context: context,
        isScrollControlled: true,
        backgroundColor: AppTheme.surfaceCharcoal,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (_) => BottleSizeFormSheet(
          merchantService: widget.merchantService,
          initialBarcode: barcode,
        ),
      );
    }
  }

  Future<void> _handleCustomerLoyaltyQr(String customerUid) async {
    final result = await widget.merchantService.processCustomerLoyaltyScan(
      customerUid,
      purchasedVolumeMl: _selectedLoyaltyVolumeMl,
    );
    if (!mounted) return;

    if (result.outcome == LoyaltyScanOutcome.eligibleForFreeGift) {
      await _showCelebrationDialog(result.customer);
    } else {
      final volumesSummary = result.customer.loyaltyBottleVolumesMl
          .map((v) => '\$v ملل')
          .join(' + ');
      await showModalBottomSheet<void>(
        context: context,
        backgroundColor: AppTheme.surfaceCharcoal,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
        ),
        builder: (sheetCtx) => Padding(
          padding: const EdgeInsetsDirectional.all(24),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              const Icon(
                Icons.workspace_premium_rounded,
                color: AppTheme.warmGold,
                size: 46,
              ),
              const SizedBox(height: 12),
              Text(
                'تم ختم بطاقة الزبون \${result.customer.fullName}',
                style: Theme.of(sheetCtx).textTheme.titleMedium,
              ),
              const SizedBox(height: 6),
              Text(
                'الرصيد الحالي: \${result.updatedCount} من 5 تعبئات',
                style: const TextStyle(
                  color: AppTheme.warmGold,
                  fontWeight: FontWeight.w700,
                ),
              ),
              const SizedBox(height: 12),
              Container(
                width: double.infinity,
                padding: const EdgeInsetsDirectional.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.deepCharcoal,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: AppTheme.warmGold.withValues(alpha: 0.35),
                  ),
                ),
                child: Column(
                  children: [
                    const Text(
                      'معلومات خاصة بصاحب المحل والموظف فقط',
                      style: TextStyle(
                        fontSize: 11,
                        color: AppTheme.softGray,
                      ),
                    ),
                    const SizedBox(height: 4),
                    if (volumesSummary.isNotEmpty)
                      Text(
                        'القارورات المسجلة: \$volumesSummary',
                        textAlign: TextAlign.center,
                        style: const TextStyle(fontSize: 12),
                      ),
                    const SizedBox(height: 4),
                    Text(
                      'متوسط القارورة المجانية المتوقع: \${result.calculatedFreeBottleMl} ملل',
                      textAlign: TextAlign.center,
                      style: const TextStyle(
                        color: AppTheme.warmGold,
                        fontWeight: FontWeight.w800,
                        fontSize: 13.5,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 18),
              ElevatedButton(
                onPressed: () => Navigator.of(sheetCtx).pop(),
                child: const Text('تم'),
              ),
            ],
          ),
        ),
      );
    }
  }

  Future<void> _showCelebrationDialog(UserModel customer) async {
    final freeVolumeMl = customer.calculatedFreeBottleMl;
    final volumesSummary =
        customer.loyaltyBottleVolumesMl.map((v) => '\$v ملل').join(' + ');

    final confirmed = await showDialog<bool>(
      context: context,
      barrierDismissible: false,
      builder: (dialogCtx) => AlertDialog(
        backgroundColor: AppTheme.surfaceCharcoal,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(22),
          side: const BorderSide(color: AppTheme.warmGold, width: 1.3),
        ),
        title: const Column(
          children: [
            Icon(Icons.card_giftcard_rounded, color: AppTheme.warmGold, size: 48),
            SizedBox(height: 10),
            Text(
              'الزبون يستحق قارورة مجانية 5+1',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppTheme.warmGold, fontSize: 18),
            ),
          ],
        ),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              'أتم الزبون \${customer.fullName} 5 تعبئات مكتملة.',
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: 12),
            Container(
              width: double.infinity,
              padding: const EdgeInsetsDirectional.all(12),
              decoration: BoxDecoration(
                color: AppTheme.deepCharcoal,
                borderRadius: BorderRadius.circular(14),
                border: Border.all(
                  color: AppTheme.warmGold.withValues(alpha: 0.45),
                ),
              ),
              child: Column(
                children: [
                  const Text(
                    'حساب حجم الهدية (لصاحب المحل والموظف فقط)',
                    style: TextStyle(fontSize: 11, color: AppTheme.softGray),
                  ),
                  if (volumesSummary.isNotEmpty) ...[
                    const SizedBox(height: 4),
                    Text(
                      'أحجام القارورات الـ 5: \$volumesSummary',
                      textAlign: TextAlign.center,
                      style: const TextStyle(fontSize: 12),
                    ),
                  ],
                  const SizedBox(height: 6),
                  Text(
                    'حجم القارورة المجانية (المتوسط): \$freeVolumeMl ملل',
                    textAlign: TextAlign.center,
                    style: const TextStyle(
                      color: AppTheme.warmGold,
                      fontWeight: FontWeight.w800,
                      fontSize: 15,
                    ),
                  ),
                ],
              ),
            ),
            const SizedBox(height: 10),
            const Text(
              'بتأكيد التسليم سيتم تصفير عداد الزبون إلى 0 وتسجيل الهدية.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, color: AppTheme.softGray),
            ),
          ],
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.of(dialogCtx).pop(false),
            child: const Text('إلغاء'),
          ),
          ElevatedButton(
            onPressed: () => Navigator.of(dialogCtx).pop(true),
            child: Text('تسليم \$freeVolumeMl ملل مجاناً'),
          ),
        ],
      ),
    );

    if (confirmed == true) {
      await widget.merchantService.confirmFreeGiftRedemption(
        customer: customer,
        volumeMl: freeVolumeMl,
      );
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(
              'تم تسليم القارورة المجانية (\$freeVolumeMl ملل) وتصفير عداد الزبون بنجاح.',
            ),
          ),
        );
      }
    }
  }

  void _showErrorSnack(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        backgroundColor: AppTheme.errorCrimson,
        content: Text(message),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('الماسح الضوئي (العطر + الحجم + الولاء)'),
        actions: [
          IconButton(
            onPressed: () async {
              await _scannerController.toggleTorch();
              setState(() => _torchEnabled = !_torchEnabled);
            },
            icon: Icon(
              _torchEnabled ? Icons.flash_on_rounded : Icons.flash_off_rounded,
              color: _torchEnabled ? AppTheme.warmGold : AppTheme.offWhite,
            ),
          ),
        ],
      ),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(20, 8, 20, 10),
            child: SegmentedButton<ScannerMode>(
              selected: {_mode},
              onSelectionChanged: (selection) {
                setState(() => _mode = selection.first);
              },
              style: ButtonStyle(
                backgroundColor: WidgetStateProperty.resolveWith((states) {
                  if (states.contains(WidgetState.selected)) {
                    return AppTheme.warmGold;
                  }
                  return AppTheme.surfaceCharcoal;
                }),
                foregroundColor: WidgetStateProperty.resolveWith((states) {
                  if (states.contains(WidgetState.selected)) {
                    return AppTheme.deepCharcoal;
                  }
                  return AppTheme.offWhite;
                }),
              ),
              segments: const [
                ButtonSegment(
                  value: ScannerMode.productBarcode,
                  icon: Icon(Icons.barcode_reader),
                  label: Text('العطر وحجم القارورة'),
                ),
                ButtonSegment(
                  value: ScannerMode.loyaltyQr,
                  icon: Icon(Icons.qr_code_2_rounded),
                  label: Text('بطاقة الولاء 5+1'),
                ),
              ],
            ),
          ),
          if (_mode == ScannerMode.productBarcode) ...[
            Padding(
              padding: const EdgeInsetsDirectional.fromSTEB(20, 0, 20, 8),
              child: Container(
                padding: const EdgeInsetsDirectional.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceCharcoal,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(
                    color: _selectedPerfume != null
                        ? AppTheme.warmGold.withValues(alpha: 0.6)
                        : const Color(0x1AF8F9FA),
                  ),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Icon(
                          _selectedPerfume != null
                              ? Icons.check_circle_outline_rounded
                              : Icons.spa_outlined,
                          color: AppTheme.warmGold,
                          size: 18,
                        ),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            _selectedPerfume == null
                                ? 'الخطوة 1: امسح باركود العطر أو اختره من القائمة'
                                : 'العطر المحدد: \${_selectedPerfume!.name} (\${_selectedPerfume!.stockMl} ملل)',
                            style: const TextStyle(
                              fontSize: 12.5,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                        if (_selectedPerfume != null)
                          TextButton(
                            onPressed: () => setState(() => _selectedPerfume = null),
                            child: const Text('تغيير', style: TextStyle(fontSize: 12)),
                          ),
                      ],
                    ),
                    const SizedBox(height: 6),
                    StreamBuilder<List<ProductModel>>(
                      stream: widget.merchantService.watchAllProducts(),
                      builder: (context, snap) {
                        final products = snap.data ?? const <ProductModel>[];
                        if (products.isEmpty) return const SizedBox.shrink();
                        return SizedBox(
                          height: 32,
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            itemCount: products.length,
                            separatorBuilder: (_, __) => const SizedBox(width: 6),
                            itemBuilder: (context, i) {
                              final p = products[i];
                              final selected = _selectedPerfume?.id == p.id;
                              return InkWell(
                                onTap: () => setState(() => _selectedPerfume = p),
                                borderRadius: BorderRadius.circular(10),
                                child: Container(
                                  padding: const EdgeInsetsDirectional.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: selected
                                        ? AppTheme.warmGold
                                        : AppTheme.deepCharcoal,
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(
                                      color: selected
                                          ? AppTheme.warmGold
                                          : const Color(0x22F8F9FA),
                                    ),
                                  ),
                                  child: Center(
                                    child: Text(
                                      '\${p.name} · \${p.stockMl} ملل',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w600,
                                        color: selected
                                            ? AppTheme.deepCharcoal
                                            : AppTheme.offWhite,
                                      ),
                                    ),
                                  ),
                                ),
                              );
                            },
                          ),
                        );
                      },
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'الخطوة 2: امسح باركود حجم القارورة (من 5 ملل حتى 200 ملل)',
                      style: Theme.of(context)
                          .textTheme
                          .bodyMedium
                          ?.copyWith(fontSize: 11.5, color: AppTheme.warmGold),
                    ),
                  ],
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsetsDirectional.fromSTEB(20, 0, 20, 10),
              child: TextField(
                controller: _linkedCustomerController,
                decoration: const InputDecoration(
                  labelText: 'معرّف الزبون للربط بسجل مشترياته (اختياري)',
                  prefixIcon: Icon(Icons.person_search_outlined),
                ),
              ),
            ),
          ] else ...[
            Padding(
              padding: const EdgeInsetsDirectional.fromSTEB(20, 0, 20, 10),
              child: Container(
                padding: const EdgeInsetsDirectional.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceCharcoal,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0x1AF8F9FA)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'حجم القارورة المشتراة للختم الحالي: \$_selectedLoyaltyVolumeMl ملل',
                      style: const TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w600,
                        color: AppTheme.warmGold,
                      ),
                    ),
                    const SizedBox(height: 8),
                    StreamBuilder<List<BottleSizeModel>>(
                      stream: widget.merchantService.watchBottleSizes(),
                      builder: (context, snap) {
                        final sizes = snap.data ?? const <BottleSizeModel>[];
                        final volumes = sizes.isNotEmpty
                            ? sizes.map((s) => s.volumeMl).toList()
                            : const [10, 20, 30, 50, 100, 150, 200];
                        return SizedBox(
                          height: 32,
                          child: ListView.separated(
                            scrollDirection: Axis.horizontal,
                            itemCount: volumes.length,
                            separatorBuilder: (_, __) => const SizedBox(width: 6),
                            itemBuilder: (context, idx) {
                              final vol = volumes[idx];
                              final active = _selectedLoyaltyVolumeMl == vol;
                              return InkWell(
                                onTap: () => setState(() => _selectedLoyaltyVolumeMl = vol),
                                borderRadius: BorderRadius.circular(10),
                                child: Container(
                                  padding: const EdgeInsetsDirectional.symmetric(
                                    horizontal: 10,
                                    vertical: 4,
                                  ),
                                  decoration: BoxDecoration(
                                    color: active
                                        ? AppTheme.warmGold
                                        : AppTheme.deepCharcoal,
                                    borderRadius: BorderRadius.circular(10),
                                    border: Border.all(
                                      color: active
                                          ? AppTheme.warmGold
                                          : const Color(0x22F8F9FA),
                                    ),
                                  ),
                                  child: Center(
                                    child: Text(
                                      '\$vol ملل',
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w700,
                                        color: active
                                            ? AppTheme.deepCharcoal
                                            : AppTheme.offWhite,
                                      ),
                                    ),
                                  ),
                                ),
                              );
                            },
                          ),
                        );
                      },
                    ),
                  ],
                ),
              ),
            ),
          ],
          Expanded(
            child: Padding(
              padding: const EdgeInsetsDirectional.fromSTEB(20, 0, 20, 20),
              child: ClipRRect(
                borderRadius: BorderRadius.circular(24),
                child: Stack(
                  fit: StackFit.expand,
                  children: [
                    MobileScanner(
                      controller: _scannerController,
                      onDetect: _onDetect,
                    ),
                    Center(
                      child: Container(
                        width: 240,
                        height: _mode == ScannerMode.productBarcode ? 150 : 230,
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(20),
                          border: Border.all(
                            color: AppTheme.warmGold,
                            width: 2,
                          ),
                        ),
                      ),
                    ),
                    if (_isProcessing)
                      Container(
                        color: Colors.black54,
                        child: const Center(
                          child: CircularProgressIndicator(
                            color: AppTheme.warmGold,
                          ),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
`,
  },
  {
    id: 'inventory_screen',
    path: 'lib/screens/merchant/inventory_screen.dart',
    titleAr: 'إدارة مخزون العطور بالملل وأسعار الشراء والبيع',
    layer: 'واجهة التاجر (Merchant)',
    language: 'dart',
    summaryAr: 'إدخال يدوي غير محدود لحجم المخزون بالملل، عرض سعر الشراء والبيع لكل عطر، وإدارة باركود الأحجام (5 إلى 200 ملل).',
    content: `import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/bottle_size_model.dart';
import '../../models/product_model.dart';
import '../../services/merchant_service.dart';

class InventoryScreen extends StatefulWidget {
  final MerchantFirestoreService merchantService;
  final bool canViewRevenue;

  const InventoryScreen({
    super.key,
    required this.merchantService,
    this.canViewRevenue = true,
  });

  @override
  State<InventoryScreen> createState() => _InventoryScreenState();
}

class _InventoryScreenState extends State<InventoryScreen> {
  final TextEditingController _searchController = TextEditingController();
  String _query = '';
  int _retrySeed = 0;

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  void _openProductSheet({ProductModel? product}) {
    if (!widget.canViewRevenue) return;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surfaceCharcoal,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => ProductFormSheet(
        merchantService: widget.merchantService,
        existingProduct: product,
      ),
    );
  }

  void _openPricesBreakdownSheet(ProductModel product) {
    if (!widget.canViewRevenue) return;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surfaceCharcoal,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => _ProductPricesSheet(
        product: product,
        onEdit: () {
          Navigator.of(context).pop();
          _openProductSheet(product: product);
        },
      ),
    );
  }

  void _openBottleSizesSheet() {
    if (!widget.canViewRevenue) return;
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surfaceCharcoal,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => _BottleSizesSheet(
        merchantService: widget.merchantService,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: Text(
          widget.canViewRevenue
              ? 'مخزون العطور (ملل) والأسعار'
              : 'مخزون العطور المتوفر (ملل)',
        ),
        actions: [
          if (widget.canViewRevenue)
            IconButton(
              tooltip: 'باركود الأحجام (5 إلى 200 ملل)',
              onPressed: _openBottleSizesSheet,
              icon: const Icon(
                Icons.straighten_rounded,
                color: AppTheme.warmGold,
              ),
            ),
        ],
      ),
      floatingActionButton: widget.canViewRevenue
          ? FloatingActionButton.extended(
              backgroundColor: AppTheme.warmGold,
              foregroundColor: AppTheme.deepCharcoal,
              onPressed: () => _openProductSheet(),
              icon: const Icon(Icons.add_rounded),
              label: const Text(
                'عطر جديد',
                style: TextStyle(fontWeight: FontWeight.w700),
              ),
            )
          : null,
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsetsDirectional.fromSTEB(20, 8, 20, 12),
            child: TextField(
              controller: _searchController,
              onChanged: (v) => setState(() => _query = v.trim()),
              decoration: const InputDecoration(
                hintText: 'ابحث بالاسم أو الباركود أو النوتات...',
                prefixIcon: Icon(Icons.search_rounded, color: AppTheme.warmGold),
              ),
            ),
          ),
          Expanded(
            child: StreamBuilder<List<ProductModel>>(
              key: ValueKey(_retrySeed),
              stream: widget.merchantService.watchAllProducts(),
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Center(
                    child: CircularProgressIndicator(color: AppTheme.warmGold),
                  );
                }

                if (snapshot.hasError) {
                  return Center(
                    child: Padding(
                      padding: const EdgeInsetsDirectional.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            FirebaseErrorMapper.map(snapshot.error!).message,
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 16),
                          ElevatedButton(
                            onPressed: () => setState(() => _retrySeed++),
                            child: const Text('إعادة المحاولة'),
                          ),
                        ],
                      ),
                    ),
                  );
                }

                final all = snapshot.data ?? const <ProductModel>[];
                final filtered = _query.isEmpty
                    ? all
                    : all.where((p) {
                        return p.name.contains(_query) ||
                            p.barcode.contains(_query) ||
                            p.scentNotes.contains(_query);
                      }).toList();

                if (filtered.isEmpty) {
                  return Center(
                    child: Text(
                      'لا توجد منتجات مطابقة في المخزون.',
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  );
                }

                return ListView.separated(
                  padding: const EdgeInsetsDirectional.fromSTEB(20, 4, 20, 90),
                  itemCount: filtered.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    final product = filtered[index];
                    return InkWell(
                      onTap: widget.canViewRevenue
                          ? () => _openPricesBreakdownSheet(product)
                          : null,
                      borderRadius: BorderRadius.circular(18),
                      child: Container(
                        padding: const EdgeInsetsDirectional.all(16),
                        decoration: BoxDecoration(
                          color: AppTheme.surfaceCharcoal,
                          borderRadius: BorderRadius.circular(18),
                          border: Border.all(
                            color: product.isLowStock
                                ? AppTheme.errorCrimson.withValues(alpha: 0.45)
                                : const Color(0x1AF8F9FA),
                          ),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    product.name,
                                    style: Theme.of(context).textTheme.titleMedium,
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    product.scentNotes,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: Theme.of(context).textTheme.bodyMedium,
                                  ),
                                  if (widget.canViewRevenue) ...[
                                    const SizedBox(height: 6),
                                    Text(
                                      'شراء: \${product.costPricePerMlDzd.toStringAsFixed(0)} د.ج/ملل · بيع: \${product.sellingPricePerMlDzd.toStringAsFixed(0)} د.ج/ملل',
                                      style: const TextStyle(
                                        color: AppTheme.warmGold,
                                        fontSize: 12.5,
                                        fontWeight: FontWeight.w600,
                                      ),
                                    ),
                                    const SizedBox(height: 2),
                                    const Text(
                                      'اضغط لعرض أسعار الشراء والبيع (5 إلى 200 ملل)',
                                      style: TextStyle(
                                        color: AppTheme.softGray,
                                        fontSize: 11,
                                      ),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                            const SizedBox(width: 12),
                            Column(
                              crossAxisAlignment: CrossAxisAlignment.end,
                              children: [
                                Text(
                                  '\${product.stockMl} ملل',
                                  style: TextStyle(
                                    color: product.isLowStock
                                        ? AppTheme.errorCrimson
                                        : AppTheme.offWhite,
                                    fontWeight: FontWeight.w700,
                                    fontSize: 15,
                                  ),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  product.barcode,
                                  textDirection: TextDirection.ltr,
                                  style: const TextStyle(
                                    color: AppTheme.softGray,
                                    fontSize: 11,
                                  ),
                                ),
                              ],
                            ),
                          ],
                        ),
                      ),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}

class _ProductPricesSheet extends StatelessWidget {
  final ProductModel product;
  final VoidCallback onEdit;

  const _ProductPricesSheet({
    required this.product,
    required this.onEdit,
  });

  static const _standardVolumes = <int>[5, 10, 15, 20, 30, 50, 100, 150, 200];

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsetsDirectional.fromSTEB(20, 20, 20, 24),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                children: [
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          product.name,
                          style: Theme.of(context)
                              .textTheme
                              .titleLarge
                              ?.copyWith(color: AppTheme.warmGold),
                        ),
                        Text(
                          'المخزون الحالي: \${product.stockMl} ملل',
                          style: Theme.of(context).textTheme.bodyMedium,
                        ),
                      ],
                    ),
                  ),
                  TextButton.icon(
                    onPressed: onEdit,
                    icon: const Icon(Icons.edit_outlined, size: 18),
                    label: const Text('تعديل'),
                  ),
                ],
              ),
              const SizedBox(height: 14),
              Row(
                children: [
                  Expanded(
                    child: _PriceMetricBox(
                      label: 'سعر الشراء / 1 ملل',
                      value: '\${product.costPricePerMlDzd.toStringAsFixed(0)} د.ج',
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _PriceMetricBox(
                      label: 'سعر البيع / 1 ملل',
                      value: '\${product.sellingPricePerMlDzd.toStringAsFixed(0)} د.ج',
                      highlight: true,
                    ),
                  ),
                  const SizedBox(width: 8),
                  Expanded(
                    child: _PriceMetricBox(
                      label: 'الربح / 1 ملل',
                      value: '\${product.profitPerMlDzd.toStringAsFixed(0)} د.ج',
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Container(
                padding: const EdgeInsetsDirectional.all(12),
                decoration: BoxDecoration(
                  color: AppTheme.deepCharcoal,
                  borderRadius: BorderRadius.circular(14),
                  border: Border.all(color: const Color(0x1AF8F9FA)),
                ),
                child: Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    Text(
                      'تكلفة المخزون: \${product.totalInventoryCostDzd.toStringAsFixed(0)} د.ج',
                      style: const TextStyle(fontSize: 12, color: AppTheme.softGray),
                    ),
                    Text(
                      'قيمة البيع: \${product.totalInventoryValueDzd.toStringAsFixed(0)} د.ج',
                      style: const TextStyle(
                        fontSize: 12,
                        color: AppTheme.warmGold,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),
              const SizedBox(height: 16),
              Text(
                'جدول أسعار الشراء والبيع للأحجام (5 إلى 200 ملل)',
                style: Theme.of(context).textTheme.titleMedium,
              ),
              const SizedBox(height: 10),
              ..._standardVolumes.map((vol) {
                final buyPrice = product.costPriceForVolume(vol);
                final sellPrice = product.sellingPriceForVolume(vol);
                final profit = product.profitForVolume(vol);
                return Padding(
                  padding: const EdgeInsetsDirectional.only(bottom: 6),
                  child: Container(
                    padding: const EdgeInsetsDirectional.symmetric(
                      horizontal: 12,
                      vertical: 10,
                    ),
                    decoration: BoxDecoration(
                      color: AppTheme.deepCharcoal,
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0x1AF8F9FA)),
                    ),
                    child: Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Text(
                          '\$vol ملل',
                          style: const TextStyle(fontWeight: FontWeight.w700),
                        ),
                        Text(
                          'شراء: \${buyPrice.toStringAsFixed(0)} د.ج',
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppTheme.softGray,
                          ),
                        ),
                        Text(
                          'بيع: \${sellPrice.toStringAsFixed(0)} د.ج',
                          style: const TextStyle(
                            fontSize: 12.5,
                            color: AppTheme.warmGold,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        Text(
                          '+\${profit.toStringAsFixed(0)}',
                          style: const TextStyle(
                            fontSize: 12,
                            color: AppTheme.successEmerald,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ],
                    ),
                  ),
                );
              }),
            ],
          ),
        ),
      ),
    );
  }
}

class _PriceMetricBox extends StatelessWidget {
  final String label;
  final String value;
  final bool highlight;

  const _PriceMetricBox({
    required this.label,
    required this.value,
    this.highlight = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.all(10),
      decoration: BoxDecoration(
        color: AppTheme.deepCharcoal,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(
          color: highlight
              ? AppTheme.warmGold.withValues(alpha: 0.55)
              : const Color(0x1AF8F9FA),
        ),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            label,
            style: const TextStyle(fontSize: 10.5, color: AppTheme.softGray),
          ),
          const SizedBox(height: 4),
          Text(
            value,
            style: TextStyle(
              fontSize: 13.5,
              fontWeight: FontWeight.w700,
              color: highlight ? AppTheme.warmGold : AppTheme.offWhite,
            ),
          ),
        ],
      ),
    );
  }
}

class _BottleSizesSheet extends StatelessWidget {
  final MerchantFirestoreService merchantService;

  const _BottleSizesSheet({required this.merchantService});

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsetsDirectional.fromSTEB(20, 20, 20, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'باركود أحجام القارورات (5–200 ملل)',
                  style: Theme.of(context)
                      .textTheme
                      .titleMedium
                      ?.copyWith(color: AppTheme.warmGold),
                ),
                IconButton(
                  onPressed: () {
                    showModalBottomSheet<void>(
                      context: context,
                      isScrollControlled: true,
                      backgroundColor: AppTheme.surfaceCharcoal,
                      shape: const RoundedRectangleBorder(
                        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
                      ),
                      builder: (_) => BottleSizeFormSheet(
                        merchantService: merchantService,
                      ),
                    );
                  },
                  icon: const Icon(Icons.add_circle_outline, color: AppTheme.warmGold),
                ),
              ],
            ),
            const SizedBox(height: 10),
            Flexible(
              child: StreamBuilder<List<BottleSizeModel>>(
                stream: merchantService.watchBottleSizes(),
                builder: (context, snapshot) {
                  if (snapshot.connectionState == ConnectionState.waiting) {
                    return const Center(
                      child: CircularProgressIndicator(color: AppTheme.warmGold),
                    );
                  }
                  final sizes = snapshot.data ?? const <BottleSizeModel>[];
                  if (sizes.isEmpty) {
                    return const Padding(
                      padding: EdgeInsets.all(20),
                      child: Text(
                        'لا توجد باركودات أحجام بعد. أضف أحجاماً من 5 ملل إلى 200 ملل.',
                        textAlign: TextAlign.center,
                      ),
                    );
                  }
                  return ListView.separated(
                    shrinkWrap: true,
                    itemCount: sizes.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 8),
                    itemBuilder: (context, idx) {
                      final sz = sizes[idx];
                      return Container(
                        padding: const EdgeInsetsDirectional.all(12),
                        decoration: BoxDecoration(
                          color: AppTheme.deepCharcoal,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0x1AF8F9FA)),
                        ),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    sz.labelAr,
                                    style: const TextStyle(fontWeight: FontWeight.w700),
                                  ),
                                  Text(
                                    sz.barcode,
                                    textDirection: TextDirection.ltr,
                                    style: const TextStyle(
                                      color: AppTheme.warmGold,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Text(
                              '\${sz.volumeMl} ملل',
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                color: AppTheme.offWhite,
                              ),
                            ),
                          ],
                        ),
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class BottleSizeFormSheet extends StatefulWidget {
  final MerchantFirestoreService merchantService;
  final String? initialBarcode;

  const BottleSizeFormSheet({
    super.key,
    required this.merchantService,
    this.initialBarcode,
  });

  @override
  State<BottleSizeFormSheet> createState() => _BottleSizeFormSheetState();
}

class _BottleSizeFormSheetState extends State<BottleSizeFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _volumeCtrl;
  late final TextEditingController _labelCtrl;
  late final TextEditingController _barcodeCtrl;
  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    _volumeCtrl = TextEditingController(text: '50');
    _labelCtrl = TextEditingController(text: 'قارورة 50 ملل');
    _barcodeCtrl = TextEditingController(text: widget.initialBarcode ?? '');
  }

  @override
  void dispose() {
    _volumeCtrl.dispose();
    _labelCtrl.dispose();
    _barcodeCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() => _isSaving = true);
    try {
      await widget.merchantService.saveBottleSize(
        volumeMl: int.parse(_volumeCtrl.text),
        labelAr: _labelCtrl.text,
        barcode: _barcodeCtrl.text,
      );
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(FirebaseErrorMapper.map(e).message)),
      );
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsetsDirectional.fromSTEB(20, 20, 20, 20 + bottomInset),
      child: Form(
        key: _formKey,
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'تعريف باركود حجم قارورة (5–200 ملل)',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 14),
            TextFormField(
              controller: _volumeCtrl,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(
                labelText: 'الحجم بالملل (من 5 إلى 200)',
              ),
              validator: (v) {
                final val = int.tryParse(v ?? '');
                if (val == null || val < 5 || val > 200) {
                  return 'الحجم يجب أن يكون بين 5 و 200 ملل';
                }
                return null;
              },
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _labelCtrl,
              decoration: const InputDecoration(labelText: 'التسمية (مثال: قارورة 50 ملل)'),
            ),
            const SizedBox(height: 12),
            TextFormField(
              controller: _barcodeCtrl,
              textDirection: TextDirection.ltr,
              textAlign: TextAlign.right,
              decoration: const InputDecoration(labelText: 'باركود الحجم'),
              validator: (v) => (v == null || v.trim().isEmpty) ? 'مطلوب' : null,
            ),
            const SizedBox(height: 18),
            ElevatedButton(
              onPressed: _isSaving ? null : _save,
              child: const Text('حفظ باركود الحجم'),
            ),
          ],
        ),
      ),
    );
  }
}

class ProductFormSheet extends StatefulWidget {
  final MerchantFirestoreService merchantService;
  final ProductModel? existingProduct;
  final String? initialBarcode;

  const ProductFormSheet({
    super.key,
    required this.merchantService,
    this.existingProduct,
    this.initialBarcode,
  });

  @override
  State<ProductFormSheet> createState() => _ProductFormSheetState();
}

class _ProductFormSheetState extends State<ProductFormSheet> {
  final _formKey = GlobalKey<FormState>();
  late final TextEditingController _nameCtrl;
  late final TextEditingController _notesCtrl;
  late final TextEditingController _barcodeCtrl;
  late final TextEditingController _sellPriceCtrl;
  late final TextEditingController _costPriceCtrl;
  late final TextEditingController _stockMlCtrl;
  late final TextEditingController _minAlertMlCtrl;

  bool _isSaving = false;

  @override
  void initState() {
    super.initState();
    final p = widget.existingProduct;
    _nameCtrl = TextEditingController(text: p?.name ?? '');
    _notesCtrl = TextEditingController(text: p?.scentNotes ?? '');
    _barcodeCtrl = TextEditingController(
      text: p?.barcode ?? widget.initialBarcode ?? '',
    );
    _sellPriceCtrl = TextEditingController(
      text: p != null ? p.sellingPricePerMlDzd.toStringAsFixed(0) : '',
    );
    _costPriceCtrl = TextEditingController(
      text: p != null ? p.costPricePerMlDzd.toStringAsFixed(0) : '',
    );
    _stockMlCtrl = TextEditingController(
      text: p != null ? p.stockMl.toString() : '1000',
    );
    _minAlertMlCtrl = TextEditingController(
      text: p != null ? p.minStockAlertMl.toString() : '250',
    );
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _notesCtrl.dispose();
    _barcodeCtrl.dispose();
    _sellPriceCtrl.dispose();
    _costPriceCtrl.dispose();
    _stockMlCtrl.dispose();
    _minAlertMlCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;
    setState(() => _isSaving = true);
    try {
      await widget.merchantService.saveProduct(
        existingId: widget.existingProduct?.id,
        name: _nameCtrl.text,
        scentNotes: _notesCtrl.text,
        barcode: _barcodeCtrl.text,
        sellingPricePerMlDzd: double.parse(_sellPriceCtrl.text),
        costPricePerMlDzd: double.parse(_costPriceCtrl.text),
        stockMl: int.parse(_stockMlCtrl.text),
        minStockAlertMl: int.parse(_minAlertMlCtrl.text),
      );
      if (mounted) Navigator.of(context).pop();
    } catch (e) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(FirebaseErrorMapper.map(e).message)),
      );
    } finally {
      if (mounted) setState(() => _isSaving = false);
    }
  }

  Future<void> _scanBarcodeAutomatically() async {
    final scanned = await showModalBottomSheet<String>(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surfaceCharcoal,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => const _BarcodeAutoScannerSheet(),
    );
    if (scanned != null && scanned.trim().isNotEmpty && mounted) {
      setState(() {
        _barcodeCtrl.text = scanned.trim();
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.of(context).viewInsets.bottom;
    return Padding(
      padding: EdgeInsetsDirectional.fromSTEB(20, 20, 20, 20 + bottomInset),
      child: SingleChildScrollView(
        child: Form(
          key: _formKey,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                widget.existingProduct != null
                    ? 'تعديل بيانات العطر والمخزون (ملل)'
                    : 'إضافة عطر جديد للمخزون',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              const SizedBox(height: 16),
              TextFormField(
                controller: _nameCtrl,
                decoration: const InputDecoration(labelText: 'اسم العطر'),
                validator: (v) => (v == null || v.trim().isEmpty) ? 'مطلوب' : null,
              ),
              const SizedBox(height: 12),
              TextFormField(
                controller: _notesCtrl,
                decoration: const InputDecoration(labelText: 'النوتات العطرية'),
              ),
              const SizedBox(height: 12),
              Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _barcodeCtrl,
                      textDirection: TextDirection.ltr,
                      textAlign: TextAlign.right,
                      decoration: const InputDecoration(
                        labelText: 'الباركود (يدوي أو مسح آلي)',
                      ),
                      validator: (v) =>
                          (v == null || v.trim().isEmpty) ? 'مطلوب' : null,
                    ),
                  ),
                  const SizedBox(width: 8),
                  SizedBox(
                    height: 54,
                    child: ElevatedButton.icon(
                      onPressed: _scanBarcodeAutomatically,
                      icon: const Icon(Icons.qr_code_scanner_rounded, size: 20),
                      label: const Text('مسح آلي'),
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _costPriceCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'سعر الشراء / 1 ملل (د.ج)',
                      ),
                      validator: (v) =>
                          double.tryParse(v ?? '') == null ? 'رقم صحيح' : null,
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextFormField(
                      controller: _sellPriceCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'سعر البيع / 1 ملل (د.ج)',
                      ),
                      validator: (v) =>
                          double.tryParse(v ?? '') == null ? 'رقم صحيح' : null,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 12),
              Row(
                children: [
                  Expanded(
                    child: TextFormField(
                      controller: _stockMlCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'المخزون بالملل (غير محدود)',
                      ),
                      validator: (v) {
                        final val = int.tryParse(v ?? '');
                        return (val == null || val < 0)
                            ? 'أدخل كمية صحيحة (0 فأكثر)'
                            : null;
                      },
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: TextFormField(
                      controller: _minAlertMlCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(
                        labelText: 'حد التنبيه (ملل)',
                      ),
                      validator: (v) {
                        final val = int.tryParse(v ?? '');
                        return (val == null || val < 0) ? 'عدد صحيح' : null;
                      },
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 20),
              ElevatedButton(
                onPressed: _isSaving ? null : _save,
                child: _isSaving
                    ? const SizedBox(
                        width: 22,
                        height: 22,
                        child: CircularProgressIndicator(
                          strokeWidth: 2,
                          color: AppTheme.deepCharcoal,
                        ),
                      )
                    : const Text('حفظ العطر'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _BarcodeAutoScannerSheet extends StatefulWidget {
  const _BarcodeAutoScannerSheet();

  @override
  State<_BarcodeAutoScannerSheet> createState() =>
      _BarcodeAutoScannerSheetState();
}

class _BarcodeAutoScannerSheetState extends State<_BarcodeAutoScannerSheet> {
  final MobileScannerController _controller = MobileScannerController(
    detectionSpeed: DetectionSpeed.noDuplicates,
  );
  bool _captured = false;
  bool _torchOn = false;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _onDetect(BarcodeCapture capture) {
    if (_captured) return;
    final raw = capture.barcodes.firstOrNull?.rawValue?.trim();
    if (raw == null || raw.isEmpty) return;
    _captured = true;
    Navigator.of(context).pop(raw);
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: SizedBox(
        height: 430,
        child: Padding(
          padding: const EdgeInsetsDirectional.all(20),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'مسح باركود العطر آلياً',
                    style: Theme.of(context)
                        .textTheme
                        .titleMedium
                        ?.copyWith(color: AppTheme.warmGold),
                  ),
                  Row(
                    children: [
                      IconButton(
                        onPressed: () async {
                          await _controller.toggleTorch();
                          setState(() => _torchOn = !_torchOn);
                        },
                        icon: Icon(
                          _torchOn
                              ? Icons.flash_on_rounded
                              : Icons.flash_off_rounded,
                          color:
                              _torchOn ? AppTheme.warmGold : AppTheme.offWhite,
                        ),
                      ),
                      IconButton(
                        onPressed: () => Navigator.of(context).pop(),
                        icon: const Icon(Icons.close_rounded),
                      ),
                    ],
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Expanded(
                child: ClipRRect(
                  borderRadius: BorderRadius.circular(20),
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      MobileScanner(
                        controller: _controller,
                        onDetect: _onDetect,
                      ),
                      Center(
                        child: Container(
                          width: 230,
                          height: 130,
                          decoration: BoxDecoration(
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(
                              color: AppTheme.warmGold,
                              width: 2,
                            ),
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 10),
              const Text(
                'وجّه الكاميرا نحو باركود العطر ليتم التقاطه تلقائياً.',
                textAlign: TextAlign.center,
                style: TextStyle(color: AppTheme.softGray, fontSize: 12),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'offers_publisher_screen',
    path: 'lib/screens/merchant/offers_publisher_screen.dart',
    titleAr: 'ناشر العروض اليومية (Firebase Storage)',
    layer: 'واجهة التاجر (Merchant)',
    language: 'dart',
    summaryAr: 'اختيار صورة العطر عبر image_picker ورفعها إلى Firebase Storage ونشر أو إيقاف العروض اليومية.',
    content: `import 'dart:io';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/offer_model.dart';
import '../../services/merchant_service.dart';

class OffersPublisherScreen extends StatefulWidget {
  final MerchantFirestoreService merchantService;

  const OffersPublisherScreen({
    super.key,
    required this.merchantService,
  });

  @override
  State<OffersPublisherScreen> createState() => _OffersPublisherScreenState();
}

class _OffersPublisherScreenState extends State<OffersPublisherScreen> {
  final _formKey = GlobalKey<FormState>();
  final _titleCtrl = TextEditingController();
  final _descCtrl = TextEditingController();
  final _priceCtrl = TextEditingController();
  final _imageUrlCtrl = TextEditingController();
  final _picker = ImagePicker();

  File? _pickedImage;
  bool _isActive = true;
  bool _isPublishing = false;

  @override
  void dispose() {
    _titleCtrl.dispose();
    _descCtrl.dispose();
    _priceCtrl.dispose();
    _imageUrlCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickImageFromSource(ImageSource source) async {
    final file = await _picker.pickImage(
      source: source,
      imageQuality: 82,
    );
    if (file != null && mounted) {
      setState(() => _pickedImage = File(file.path));
    }
  }

  Future<void> _showImageSourceSheet() async {
    final choice = await showModalBottomSheet<String>(
      context: context,
      backgroundColor: AppTheme.surfaceCharcoal,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (sheetCtx) => SafeArea(
        child: Padding(
          padding: const EdgeInsetsDirectional.all(20),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'إضافة صورة المنتج للعرض',
                style: Theme.of(sheetCtx)
                    .textTheme
                    .titleMedium
                    ?.copyWith(color: AppTheme.warmGold),
              ),
              const SizedBox(height: 14),
              ElevatedButton.icon(
                onPressed: () => Navigator.of(sheetCtx).pop('gallery'),
                icon: const Icon(Icons.photo_library_outlined),
                label: const Text('اختيار صورة من المعرض'),
              ),
              const SizedBox(height: 10),
              OutlinedButton.icon(
                style: OutlinedButton.styleFrom(
                  foregroundColor: AppTheme.warmGold,
                  side: const BorderSide(color: AppTheme.warmGold),
                ),
                onPressed: () => Navigator.of(sheetCtx).pop('camera'),
                icon: const Icon(Icons.photo_camera_outlined),
                label: const Text('التقاط صورة بالكاميرا'),
              ),
              if (_pickedImage != null) ...[
                const SizedBox(height: 10),
                TextButton.icon(
                  onPressed: () => Navigator.of(sheetCtx).pop('clear'),
                  icon: const Icon(Icons.delete_outline, color: AppTheme.errorCrimson),
                  label: const Text(
                    'إزالة الصورة المحددة',
                    style: TextStyle(color: AppTheme.errorCrimson),
                  ),
                ),
              ],
            ],
          ),
        ),
      ),
    );

    if (choice == 'gallery') {
      await _pickImageFromSource(ImageSource.gallery);
    } else if (choice == 'camera') {
      await _pickImageFromSource(ImageSource.camera);
    } else if (choice == 'clear' && mounted) {
      setState(() => _pickedImage = null);
    }
  }

  Future<void> _publishOffer() async {
    if (!(_formKey.currentState?.validate() ?? false)) return;

    setState(() => _isPublishing = true);
    try {
      String imageUrl = _imageUrlCtrl.text.trim();
      if (_pickedImage != null) {
        imageUrl = await widget.merchantService.uploadOfferImage(_pickedImage!);
      }

      await widget.merchantService.publishDailyOffer(
        title: _titleCtrl.text,
        description: _descCtrl.text,
        priceDzd: double.parse(_priceCtrl.text),
        imageUrl: imageUrl,
        isActive: _isActive,
      );

      _titleCtrl.clear();
      _descCtrl.clear();
      _priceCtrl.clear();
      _imageUrlCtrl.clear();
      setState(() => _pickedImage = null);

      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('تم نشر العرض اليومي مع صورة المنتج بنجاح.')),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(FirebaseErrorMapper.map(e).message)),
        );
      }
    } finally {
      if (mounted) setState(() => _isPublishing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('العروض اليومية والزيوت الجديدة')),
      body: SingleChildScrollView(
        padding: const EdgeInsetsDirectional.fromSTEB(20, 12, 20, 28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Container(
              padding: const EdgeInsetsDirectional.all(18),
              decoration: BoxDecoration(
                color: AppTheme.surfaceCharcoal,
                borderRadius: BorderRadius.circular(20),
                border: Border.all(color: const Color(0x26D4AF37)),
              ),
              child: Form(
                key: _formKey,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Text(
                      'نشر عرض يومي جديد',
                      style: Theme.of(context)
                          .textTheme
                          .titleMedium
                          ?.copyWith(color: AppTheme.warmGold),
                    ),
                    const SizedBox(height: 14),
                    InkWell(
                      onTap: _showImageSourceSheet,
                      borderRadius: BorderRadius.circular(14),
                      child: Container(
                        height: 136,
                        decoration: BoxDecoration(
                          color: AppTheme.deepCharcoal,
                          borderRadius: BorderRadius.circular(14),
                          border: Border.all(color: const Color(0x33D4AF37)),
                        ),
                        child: _pickedImage != null
                            ? Stack(
                                fit: StackFit.expand,
                                children: [
                                  ClipRRect(
                                    borderRadius: BorderRadius.circular(14),
                                    child: Image.file(
                                      _pickedImage!,
                                      fit: BoxFit.cover,
                                    ),
                                  ),
                                  Positioned(
                                    left: 8,
                                    top: 8,
                                    child: Container(
                                      padding: const EdgeInsetsDirectional.symmetric(
                                        horizontal: 8,
                                        vertical: 4,
                                      ),
                                      decoration: BoxDecoration(
                                        color: Colors.black87,
                                        borderRadius: BorderRadius.circular(8),
                                      ),
                                      child: const Text(
                                        'تغيير الصورة',
                                        style: TextStyle(
                                          color: AppTheme.warmGold,
                                          fontSize: 11,
                                        ),
                                      ),
                                    ),
                                  ),
                                ],
                              )
                            : const Column(
                                mainAxisAlignment: MainAxisAlignment.center,
                                children: [
                                  Icon(
                                    Icons.add_photo_alternate_outlined,
                                    color: AppTheme.warmGold,
                                    size: 34,
                                  ),
                                  SizedBox(height: 6),
                                  Text(
                                    'اضغط لإضافة صورة المنتج (المعرض أو الكاميرا)',
                                    style: TextStyle(color: AppTheme.softGray, fontSize: 12),
                                  ),
                                ],
                              ),
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextFormField(
                      controller: _imageUrlCtrl,
                      textDirection: TextDirection.ltr,
                      textAlign: TextAlign.right,
                      decoration: const InputDecoration(
                        labelText: 'أو رابط صورة المنتج المباشر (اختياري)',
                        prefixIcon: Icon(Icons.link_rounded),
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _titleCtrl,
                      decoration: const InputDecoration(labelText: 'عنوان العرض أو الزيت'),
                      validator: (v) =>
                          (v == null || v.trim().isEmpty) ? 'مطلوب' : null,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _descCtrl,
                      maxLines: 2,
                      decoration: const InputDecoration(
                        labelText: 'الوصف والنوتات العطرية',
                      ),
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _priceCtrl,
                      keyboardType: TextInputType.number,
                      decoration: const InputDecoration(labelText: 'السعر (د.ج)'),
                      validator: (v) =>
                          double.tryParse(v ?? '') == null ? 'أدخل سعراً صحيحاً' : null,
                    ),
                    const SizedBox(height: 8),
                    SwitchListTile(
                      contentPadding: EdgeInsets.zero,
                      activeThumbColor: AppTheme.warmGold,
                      title: const Text('عرض نشط وظاهر للزبائن'),
                      value: _isActive,
                      onChanged: (val) => setState(() => _isActive = val),
                    ),
                    const SizedBox(height: 8),
                    ElevatedButton(
                      onPressed: _isPublishing ? null : _publishOffer,
                      child: _isPublishing
                          ? const SizedBox(
                              width: 22,
                              height: 22,
                              child: CircularProgressIndicator(
                                strokeWidth: 2,
                                color: AppTheme.deepCharcoal,
                              ),
                            )
                          : const Text('نشر العرض الآن'),
                    ),
                  ],
                ),
              ),
            ),
            const SizedBox(height: 24),
            Text(
              'العروض المنشورة',
              style: Theme.of(context).textTheme.titleMedium,
            ),
            const SizedBox(height: 10),
            StreamBuilder<List<OfferModel>>(
              stream: widget.merchantService.watchAllOffers(),
              builder: (context, snapshot) {
                if (snapshot.connectionState == ConnectionState.waiting) {
                  return const Center(
                    child: CircularProgressIndicator(color: AppTheme.warmGold),
                  );
                }
                if (snapshot.hasError) {
                  return Text(FirebaseErrorMapper.map(snapshot.error!).message);
                }
                final offers = snapshot.data ?? const <OfferModel>[];
                if (offers.isEmpty) {
                  return Text(
                    'لا توجد عروض منشورة بعد.',
                    style: Theme.of(context).textTheme.bodyMedium,
                  );
                }
                return Column(
                  children: offers.map((offer) {
                    return Padding(
                      padding: const EdgeInsetsDirectional.only(bottom: 10),
                      child: Container(
                        padding: const EdgeInsetsDirectional.all(14),
                        decoration: BoxDecoration(
                          color: AppTheme.surfaceCharcoal,
                          borderRadius: BorderRadius.circular(16),
                          border: Border.all(color: const Color(0x1AF8F9FA)),
                        ),
                        child: Row(
                          children: [
                            ClipRRect(
                              borderRadius: BorderRadius.circular(10),
                              child: offer.imageUrl.isNotEmpty
                                  ? Image.network(
                                      offer.imageUrl,
                                      width: 52,
                                      height: 52,
                                      fit: BoxFit.cover,
                                      errorBuilder: (_, __, ___) => Container(
                                        width: 52,
                                        height: 52,
                                        color: AppTheme.deepCharcoal,
                                        child: const Icon(
                                          Icons.spa_outlined,
                                          color: AppTheme.warmGold,
                                        ),
                                      ),
                                    )
                                  : Container(
                                      width: 52,
                                      height: 52,
                                      color: AppTheme.deepCharcoal,
                                      child: const Icon(
                                        Icons.spa_outlined,
                                        color: AppTheme.warmGold,
                                      ),
                                    ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    offer.title,
                                    style: const TextStyle(fontWeight: FontWeight.w700),
                                  ),
                                  const SizedBox(height: 4),
                                  Text(
                                    '\${offer.priceDzd.toStringAsFixed(0)} د.ج',
                                    style: const TextStyle(
                                      color: AppTheme.warmGold,
                                      fontWeight: FontWeight.w600,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                            Switch(
                              activeThumbColor: AppTheme.warmGold,
                              value: offer.isActive,
                              onChanged: (val) =>
                                  widget.merchantService.toggleOfferActive(
                                offerId: offer.id,
                                isActive: val,
                              ),
                            ),
                          ],
                        ),
                      ),
                    );
                  }).toList(),
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'reports_screen',
    path: 'lib/screens/merchant/reports_screen.dart',
    titleAr: 'التقارير اليومية والشهرية والسنوية للمبيعات والمشتريات',
    layer: 'واجهة التاجر (Merchant)',
    language: 'dart',
    summaryAr: 'شاشة تقارير مالية حصرية لصاحب المحل تعرض إجمالي المبيعات والمشتريات والملل وصافي الفرق يومياً وشهرياً وسنوياً.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/purchase_model.dart';
import '../../models/sale_model.dart';
import '../../services/merchant_service.dart';

class ReportsScreen extends StatefulWidget {
  final MerchantFirestoreService merchantService;

  const ReportsScreen({
    super.key,
    required this.merchantService,
  });

  @override
  State<ReportsScreen> createState() => _ReportsScreenState();
}

class _ReportsScreenState extends State<ReportsScreen> {
  ReportPeriod _selectedPeriod = ReportPeriod.daily;
  bool _showPurchasesList = false;

  String get _periodLabel {
    switch (_selectedPeriod) {
      case ReportPeriod.daily:
        return 'اليوم';
      case ReportPeriod.monthly:
        return 'هذا الشهر';
      case ReportPeriod.annual:
        return 'هذه السنة';
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: Padding(
        padding: const EdgeInsetsDirectional.fromSTEB(20, 16, 20, 16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              'التقارير المالية (المبيعات والمشتريات)',
              style: Theme.of(context)
                  .textTheme
                  .titleLarge
                  ?.copyWith(color: AppTheme.warmGold),
            ),
            const SizedBox(height: 4),
            Text(
              'إحصائيات حصرية لصاحب المحل — محجوبة عن الموظف.',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
            const SizedBox(height: 14),
            SegmentedButton<ReportPeriod>(
              segments: const [
                ButtonSegment<ReportPeriod>(
                  value: ReportPeriod.daily,
                  label: Text('يومي'),
                  icon: Icon(Icons.today_outlined, size: 18),
                ),
                ButtonSegment<ReportPeriod>(
                  value: ReportPeriod.monthly,
                  label: Text('شهري'),
                  icon: Icon(Icons.calendar_month_outlined, size: 18),
                ),
                ButtonSegment<ReportPeriod>(
                  value: ReportPeriod.annual,
                  label: Text('سنوي'),
                  icon: Icon(Icons.date_range_outlined, size: 18),
                ),
              ],
              selected: <ReportPeriod>{_selectedPeriod},
              onSelectionChanged: (selection) {
                setState(() => _selectedPeriod = selection.first);
              },
            ),
            const SizedBox(height: 14),
            Expanded(
              child: StreamBuilder<List<SaleModel>>(
                key: ValueKey('sales_\${_selectedPeriod.name}'),
                stream: widget.merchantService.watchSalesForPeriod(_selectedPeriod),
                builder: (context, salesSnap) {
                  if (salesSnap.connectionState == ConnectionState.waiting &&
                      !salesSnap.hasData) {
                    return const Center(
                      child: CircularProgressIndicator(color: AppTheme.warmGold),
                    );
                  }
                  if (salesSnap.hasError) {
                    return Center(
                      child: Text(
                        FirebaseErrorMapper.map(salesSnap.error!).message,
                        textAlign: TextAlign.center,
                      ),
                    );
                  }

                  return StreamBuilder<List<PurchaseModel>>(
                    key: ValueKey('purchases_\${_selectedPeriod.name}'),
                    stream: widget.merchantService
                        .watchPurchasesForPeriod(_selectedPeriod),
                    builder: (context, purchasesSnap) {
                      if (purchasesSnap.connectionState ==
                              ConnectionState.waiting &&
                          !purchasesSnap.hasData) {
                        return const Center(
                          child: CircularProgressIndicator(
                            color: AppTheme.warmGold,
                          ),
                        );
                      }
                      if (purchasesSnap.hasError) {
                        return Center(
                          child: Text(
                            FirebaseErrorMapper.map(purchasesSnap.error!)
                                .message,
                            textAlign: TextAlign.center,
                          ),
                        );
                      }

                      final sales = salesSnap.data ?? const <SaleModel>[];
                      final purchases =
                          purchasesSnap.data ?? const <PurchaseModel>[];

                      final totalSalesDzd = sales.fold<double>(
                        0.0,
                        (sum, s) => sum + s.amountDzd,
                      );
                      final totalSoldMl = sales.fold<int>(
                        0,
                        (sum, s) => sum + s.volumeMl,
                      );
                      final totalPurchasesDzd = purchases.fold<double>(
                        0.0,
                        (sum, p) => sum + p.totalCostDzd,
                      );
                      final totalPurchasedMl = purchases.fold<int>(
                        0,
                        (sum, p) => sum + p.volumeMl,
                      );
                      final netBalanceDzd = totalSalesDzd - totalPurchasesDzd;

                      return ListView(
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: _ReportKpiBox(
                                  title: 'مبيعات $_periodLabel',
                                  amountText:
                                      '\${totalSalesDzd.toStringAsFixed(0)} د.ج',
                                  subText:
                                      '\${sales.length} عملية · \$totalSoldMl ملل',
                                  accentColor: AppTheme.warmGold,
                                ),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: _ReportKpiBox(
                                  title: 'مشتريات $_periodLabel',
                                  amountText:
                                      '\${totalPurchasesDzd.toStringAsFixed(0)} د.ج',
                                  subText:
                                      '\${purchases.length} توريد · \$totalPurchasedMl ملل',
                                  accentColor: const Color(0xFF60A5FA),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 10),
                          Container(
                            padding: const EdgeInsetsDirectional.all(14),
                            decoration: BoxDecoration(
                              color: AppTheme.surfaceCharcoal,
                              borderRadius: BorderRadius.circular(16),
                              border: Border.all(
                                color: netBalanceDzd >= 0
                                    ? AppTheme.successEmerald
                                        .withValues(alpha: 0.45)
                                    : AppTheme.errorCrimson
                                        .withValues(alpha: 0.45),
                              ),
                            ),
                            child: Row(
                              mainAxisAlignment: MainAxisAlignment.spaceBetween,
                              children: [
                                const Text(
                                  'صافي الفرق (المبيعات - المشتريات)',
                                  style: TextStyle(
                                    fontSize: 13,
                                    fontWeight: FontWeight.w600,
                                  ),
                                ),
                                Text(
                                  '\${netBalanceDzd >= 0 ? '+' : ''}\${netBalanceDzd.toStringAsFixed(0)} د.ج',
                                  style: TextStyle(
                                    fontSize: 16,
                                    fontWeight: FontWeight.w800,
                                    color: netBalanceDzd >= 0
                                        ? AppTheme.successEmerald
                                        : AppTheme.errorCrimson,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          const SizedBox(height: 14),
                          Row(
                            children: [
                              Expanded(
                                child: ChoiceChip(
                                  label: Center(
                                    child: Text('سجل المبيعات (\${sales.length})'),
                                  ),
                                  selected: !_showPurchasesList,
                                  selectedColor: AppTheme.warmGold,
                                  labelStyle: TextStyle(
                                    color: !_showPurchasesList
                                        ? AppTheme.deepCharcoal
                                        : AppTheme.offWhite,
                                    fontWeight: FontWeight.w700,
                                  ),
                                  onSelected: (_) =>
                                      setState(() => _showPurchasesList = false),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: ChoiceChip(
                                  label: Center(
                                    child: Text(
                                      'سجل المشتريات (\${purchases.length})',
                                    ),
                                  ),
                                  selected: _showPurchasesList,
                                  selectedColor: AppTheme.warmGold,
                                  labelStyle: TextStyle(
                                    color: _showPurchasesList
                                        ? AppTheme.deepCharcoal
                                        : AppTheme.offWhite,
                                    fontWeight: FontWeight.w700,
                                  ),
                                  onSelected: (_) =>
                                      setState(() => _showPurchasesList = true),
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 12),
                          if (!_showPurchasesList) ...[
                            if (sales.isEmpty)
                              _EmptyReportCard(
                                message: 'لا توجد مبيعات مسجلة خلال $_periodLabel.',
                              )
                            else
                              ...sales.map((sale) {
                                final dateStr = DateFormat(
                                  'yyyy/MM/dd · HH:mm',
                                  'ar',
                                ).format(sale.createdAt);
                                return Padding(
                                  padding: const EdgeInsetsDirectional.only(
                                    bottom: 8,
                                  ),
                                  child: Container(
                                    padding:
                                        const EdgeInsetsDirectional.all(14),
                                    decoration: BoxDecoration(
                                      color: AppTheme.surfaceCharcoal,
                                      borderRadius: BorderRadius.circular(14),
                                      border: Border.all(
                                        color: const Color(0x1AF8F9FA),
                                      ),
                                    ),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                '\${sale.productName} (\${sale.volumeMl} ملل)',
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                              const SizedBox(height: 3),
                                              Text(
                                                dateStr,
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .bodyMedium
                                                    ?.copyWith(fontSize: 11.5),
                                              ),
                                            ],
                                          ),
                                        ),
                                        Text(
                                          sale.isFreeGift
                                              ? 'هدية 5+1'
                                              : '\${sale.amountDzd.toStringAsFixed(0)} د.ج',
                                          style: TextStyle(
                                            color: sale.isFreeGift
                                                ? AppTheme.successEmerald
                                                : AppTheme.warmGold,
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                );
                              }),
                          ] else ...[
                            if (purchases.isEmpty)
                              _EmptyReportCard(
                                message:
                                    'لا توجد مشتريات مسجلة خلال $_periodLabel.',
                              )
                            else
                              ...purchases.map((purchase) {
                                final dateStr = DateFormat(
                                  'yyyy/MM/dd · HH:mm',
                                  'ar',
                                ).format(purchase.createdAt);
                                return Padding(
                                  padding: const EdgeInsetsDirectional.only(
                                    bottom: 8,
                                  ),
                                  child: Container(
                                    padding:
                                        const EdgeInsetsDirectional.all(14),
                                    decoration: BoxDecoration(
                                      color: AppTheme.surfaceCharcoal,
                                      borderRadius: BorderRadius.circular(14),
                                      border: Border.all(
                                        color: const Color(0x1AF8F9FA),
                                      ),
                                    ),
                                    child: Row(
                                      children: [
                                        Expanded(
                                          child: Column(
                                            crossAxisAlignment:
                                                CrossAxisAlignment.start,
                                            children: [
                                              Text(
                                                '\${purchase.productName} (+\${purchase.volumeMl} ملل)',
                                                style: const TextStyle(
                                                  fontWeight: FontWeight.w700,
                                                ),
                                              ),
                                              const SizedBox(height: 3),
                                              Text(
                                                '\${purchase.supplierName} · $dateStr',
                                                style: Theme.of(context)
                                                    .textTheme
                                                    .bodyMedium
                                                    ?.copyWith(fontSize: 11.5),
                                              ),
                                            ],
                                          ),
                                        ),
                                        Text(
                                          '\${purchase.totalCostDzd.toStringAsFixed(0)} د.ج',
                                          style: const TextStyle(
                                            color: Color(0xFF60A5FA),
                                            fontWeight: FontWeight.w700,
                                          ),
                                        ),
                                      ],
                                    ),
                                  ),
                                );
                              }),
                          ],
                        ],
                      );
                    },
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _ReportKpiBox extends StatelessWidget {
  final String title;
  final String amountText;
  final String subText;
  final Color accentColor;

  const _ReportKpiBox({
    required this.title,
    required this.amountText,
    required this.subText,
    required this.accentColor,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.all(14),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCharcoal,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: accentColor.withValues(alpha: 0.4)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(title, style: Theme.of(context).textTheme.bodyMedium),
          const SizedBox(height: 6),
          Text(
            amountText,
            style: TextStyle(
              fontSize: 18,
              fontWeight: FontWeight.w800,
              color: accentColor,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            subText,
            style: const TextStyle(fontSize: 11, color: AppTheme.softGray),
          ),
        ],
      ),
    );
  }
}

class _EmptyReportCard extends StatelessWidget {
  final String message;

  const _EmptyReportCard({required this.message});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.all(24),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCharcoal,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: const Color(0x1AF8F9FA)),
      ),
      child: Text(
        message,
        textAlign: TextAlign.center,
        style: Theme.of(context).textTheme.bodyMedium,
      ),
    );
  }
}
`,
  },
];
