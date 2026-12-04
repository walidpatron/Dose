import {type FlutterCodeFile} from './flutterPart1Files';

export const FLUTTER_CUSTOMER_FILES: FlutterCodeFile[] = [
  {
    id: 'customer_service',
    path: 'lib/services/customer_service.dart',
    titleAr: 'خدمة بيانات الزبون Firestore',
    layer: 'خدمات Firebase',
    language: 'dart',
    summaryAr: 'بث مباشر لملف الزبون (بطاقة الولاء 5+1)، العروض اليومية النشطة، وسجل المشتريات.',
    content: `import 'package:cloud_firestore/cloud_firestore.dart';

import '../core/utils/firebase_error_mapper.dart';
import '../models/offer_model.dart';
import '../models/sale_model.dart';
import '../models/user_model.dart';

class CustomerFirestoreService {
  final FirebaseFirestore _firestore;

  CustomerFirestoreService({FirebaseFirestore? firestore})
      : _firestore = firestore ?? FirebaseFirestore.instance;

  Stream<UserModel?> watchCustomerProfile(String uid) {
    return _firestore
        .collection('users')
        .doc(uid)
        .snapshots()
        .map((doc) => doc.exists ? UserModel.fromFirestore(doc) : null)
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Stream<List<OfferModel>> watchActiveDailyOffers() {
    return _firestore
        .collection('daily_offers')
        .where('isActive', isEqualTo: true)
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map(
          (snapshot) => snapshot.docs.map(OfferModel.fromFirestore).toList(),
        )
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }

  Stream<List<SaleModel>> watchCustomerPurchaseHistory(String customerUid) {
    return _firestore
        .collection('sales')
        .where('customerUid', isEqualTo: customerUid)
        .orderBy('createdAt', descending: true)
        .snapshots()
        .map(
          (snapshot) => snapshot.docs.map(SaleModel.fromFirestore).toList(),
        )
        .handleError((Object error) {
      throw FirebaseErrorMapper.map(error);
    });
  }
}
`,
  },
  {
    id: 'customer_home_screen',
    path: 'lib/screens/customer/customer_home_screen.dart',
    titleAr: 'الشاشة الرئيسية للزبون وبطاقة الولاء 5+1',
    layer: 'واجهة الزبون (Customer)',
    language: 'dart',
    summaryAr: 'ترويسة ترحيبية بالاسم والهاتف، بطاقة QR ذهبية داكنة، متتبع 5 قارورات + هدية سادسة، والتنقل السفلي.',
    content: `import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'package:qr_flutter/qr_flutter.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/user_model.dart';
import '../../services/auth_service.dart';
import '../../services/customer_service.dart';
import '../../services/settings_controller.dart';
import '../shared/settings_screen.dart';
import 'daily_offers_feed.dart';
import 'purchase_history_screen.dart';

class CustomerHomeScreen extends StatefulWidget {
  final UserModel initialUser;

  const CustomerHomeScreen({
    super.key,
    required this.initialUser,
  });

  @override
  State<CustomerHomeScreen> createState() => _CustomerHomeScreenState();
}

class _CustomerHomeScreenState extends State<CustomerHomeScreen> {
  int _selectedTab = 0;
  late final CustomerFirestoreService _customerService;

  @override
  void initState() {
    super.initState();
    _customerService = CustomerFirestoreService();
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettingsController>();

    return StreamBuilder<UserModel?>(
      stream: _customerService.watchCustomerProfile(widget.initialUser.uid),
      initialData: widget.initialUser,
      builder: (context, snapshot) {
        if (snapshot.hasError) {
          final mapped = FirebaseErrorMapper.map(snapshot.error!);
          return Scaffold(
            body: Center(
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
                    Text(mapped.message, textAlign: TextAlign.center),
                    const SizedBox(height: 16),
                    ElevatedButton(
                      onPressed: () => setState(() {}),
                      child: const Text('إعادة المحاولة'),
                    ),
                  ],
                ),
              ),
            ),
          );
        }

        final user = snapshot.data ?? widget.initialUser;

        final screens = [
          _LoyaltyHomeTab(
            user: user,
            customerService: _customerService,
            onNavigateToOffers: () => setState(() => _selectedTab = 1),
          ),
          DailyOffersFeedScreen(customerService: _customerService),
          PurchaseHistoryScreen(
            customerUid: user.uid,
            customerService: _customerService,
          ),
          SettingsScreen(currentUser: user),
        ];

        return Scaffold(
          body: IndexedStack(
            index: _selectedTab,
            children: screens,
          ),
          bottomNavigationBar: NavigationBar(
            backgroundColor: AppTheme.cardSurface(context),
            indicatorColor: AppTheme.warmGold.withValues(alpha: 0.18),
            selectedIndex: _selectedTab,
            onDestinationSelected: (index) => setState(() => _selectedTab = index),
            destinations: [
              NavigationDestination(
                icon: const Icon(Icons.qr_code_2_outlined),
                selectedIcon: const Icon(Icons.qr_code_2_rounded, color: AppTheme.warmGold),
                label: settings.tr('tabLoyalty'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.local_offer_outlined),
                selectedIcon: const Icon(Icons.local_offer_rounded, color: AppTheme.warmGold),
                label: settings.tr('tabOffers'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.history_rounded),
                selectedIcon: const Icon(Icons.history_rounded, color: AppTheme.warmGold),
                label: settings.tr('tabHistory'),
              ),
              NavigationDestination(
                icon: const Icon(Icons.settings_outlined),
                selectedIcon: const Icon(Icons.settings_rounded, color: AppTheme.warmGold),
                label: settings.tr('tabSettings'),
              ),
            ],
          ),
        );
      },
    );
  }
}

class _LoyaltyHomeTab extends StatelessWidget {
  final UserModel user;
  final CustomerFirestoreService customerService;
  final VoidCallback onNavigateToOffers;

  const _LoyaltyHomeTab({
    required this.user,
    required this.customerService,
    required this.onNavigateToOffers,
  });

  String _loyaltyStatusMessage(int count) {
    final remaining = (5 - count).clamp(0, 5);
    if (remaining == 0) {
      return 'مبارك! قارورتك السادسة مجانية الآن — أظهر الرمز لصاحب المحل.';
    }
    if (remaining == 1) {
      return 'متبقي لك قارورة واحدة فقط للحصول على هديتك المجانية!';
    }
    if (remaining == 2) {
      return 'متبقي لك قارورتان للحصول على هديتك المجانية!';
    }
    return 'متبقي لك \$remaining قارورات للحصول على هديتك المجانية!';
  }

  Future<void> _confirmSignOut(BuildContext context) async {
    final shouldLogout = await showDialog<bool>(
      context: context,
      builder: (dialogContext) {
        return AlertDialog(
          backgroundColor: AppTheme.surfaceCharcoal,
          title: const Text('تسجيل الخروج'),
          content: const Text('هل تريد تسجيل الخروج من حسابك؟'),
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
        );
      },
    );

    if (shouldLogout == true && context.mounted) {
      await context.read<GoogleAuthService>().signOut();
    }
  }

  @override
  Widget build(BuildContext context) {
    return SafeArea(
      child: SingleChildScrollView(
        padding: const EdgeInsetsDirectional.fromSTEB(20, 16, 20, 28),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            // الترويسة: رسالة ترحيب باسم الزبون وبريده الإلكتروني
            Row(
              children: [
                Container(
                  width: 48,
                  height: 48,
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    color: AppTheme.surfaceCharcoal,
                    border: Border.all(color: AppTheme.warmGold.withValues(alpha: 0.6)),
                  ),
                  clipBehavior: Clip.antiAlias,
                  child: (user.photoUrl != null && user.photoUrl!.isNotEmpty)
                      ? Image.network(
                          user.photoUrl!,
                          fit: BoxFit.cover,
                          errorBuilder: (_, __, ___) => const Icon(
                            Icons.person_outline_rounded,
                            color: AppTheme.warmGold,
                          ),
                        )
                      : const Icon(
                          Icons.person_outline_rounded,
                          color: AppTheme.warmGold,
                        ),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        'أهلاً بك، \${user.fullName}',
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleLarge?.copyWith(
                              fontSize: 18,
                            ),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        (user.phoneNumber != null &&
                                user.phoneNumber!.trim().isNotEmpty)
                            ? user.phoneNumber!
                            : (user.email.isNotEmpty
                                ? user.email
                                : 'عضو بطاقة الولاء الذهبية'),
                        textDirection: TextDirection.ltr,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              color: AppTheme.warmGold,
                              fontSize: 13,
                            ),
                      ),
                    ],
                  ),
                ),
                IconButton(
                  tooltip: 'تسجيل الخروج',
                  onPressed: () => _confirmSignOut(context),
                  icon: const Icon(
                    Icons.logout_rounded,
                    color: AppTheme.softGray,
                  ),
                ),
              ],
            ),

            const SizedBox(height: 22),

            // البطاقة الرقمية التفاعلية (نظام 5+1)
            _DigitalLoyaltyCard(
              uid: user.uid,
              loyaltyCount: user.loyaltyCount,
              statusText: _loyaltyStatusMessage(user.loyaltyCount),
            ),

            const SizedBox(height: 24),

            // قسم معاينة سريع للعروض اليومية
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'مختارات اليوم في المحل',
                  style: Theme.of(context).textTheme.titleMedium,
                ),
                TextButton(
                  onPressed: onNavigateToOffers,
                  child: const Text(
                    'عرض الكل',
                    style: TextStyle(color: AppTheme.warmGold),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            SizedBox(
              height: 158,
              child: DailyOffersPreviewStrip(customerService: customerService),
            ),
          ],
        ),
      ),
    );
  }
}

class _DigitalLoyaltyCard extends StatelessWidget {
  final String uid;
  final int loyaltyCount;
  final String statusText;

  const _DigitalLoyaltyCard({
    required this.uid,
    required this.loyaltyCount,
    required this.statusText,
  });

  @override
  Widget build(BuildContext context) {
    final isGiftUnlocked = loyaltyCount >= 5;

    return Container(
      padding: const EdgeInsetsDirectional.all(20),
      decoration: BoxDecoration(
        borderRadius: BorderRadius.circular(24),
        gradient: const LinearGradient(
          begin: AlignmentDirectional.topStart,
          end: AlignmentDirectional.bottomEnd,
          colors: [
            Color(0xFF232738),
            AppTheme.surfaceCharcoal,
            AppTheme.deepCharcoal,
          ],
        ),
        border: Border.all(
          color: AppTheme.warmGold.withValues(alpha: 0.65),
          width: 1.3,
        ),
        boxShadow: [
          BoxShadow(
            color: AppTheme.warmGold.withValues(alpha: 0.12),
            blurRadius: 24,
            offset: const Offset(0, 10),
          ),
        ],
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text(
                      'بطاقة الولاء الفاخرة · 5 + 1',
                      style: TextStyle(
                        color: AppTheme.warmGold,
                        fontSize: 12,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'Dose للتعبئة',
                      style: Theme.of(context).textTheme.titleLarge,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'اعرض رمز QR لصاحب المحل عند كل تعبئة لإضافة ختم جديد.',
                      style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                            fontSize: 12.5,
                          ),
                    ),
                  ],
                ),
              ),
              const SizedBox(width: 14),
              Container(
                padding: const EdgeInsetsDirectional.all(8),
                decoration: BoxDecoration(
                  color: AppTheme.offWhite,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: QrImageView(
                  data: uid,
                  version: QrVersions.auto,
                  size: 96,
                  backgroundColor: AppTheme.offWhite,
                  eyeStyle: const QrEyeStyle(
                    eyeShape: QrEyeShape.square,
                    color: AppTheme.deepCharcoal,
                  ),
                  dataModuleStyle: const QrDataModuleStyle(
                    dataModuleShape: QrDataModuleShape.square,
                    color: AppTheme.deepCharcoal,
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 20),
          const Divider(color: Color(0x26D4AF37)),
          const SizedBox(height: 14),

          // متتبع التقدم البصري: 5 قارورات عطر + صندوق هدية سادس متوهج
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'سجل التعبئات المكتملة',
                style: Theme.of(context).textTheme.bodyMedium,
              ),
              Text(
                '\$loyaltyCount / 5',
                style: const TextStyle(
                  color: AppTheme.warmGold,
                  fontWeight: FontWeight.w700,
                  fontSize: 14,
                ),
              ),
            ],
          ),
          const SizedBox(height: 12),

          Row(
            children: [
              ...List.generate(5, (index) {
                final step = index + 1;
                final isFilled = step <= loyaltyCount;
                return Expanded(
                  child: Padding(
                    padding: const EdgeInsetsDirectional.only(end: 6),
                    child: AnimatedContainer(
                      duration: const Duration(milliseconds: 280),
                      height: 54,
                      decoration: BoxDecoration(
                        color: isFilled
                            ? AppTheme.warmGold
                            : AppTheme.deepCharcoal,
                        borderRadius: BorderRadius.circular(14),
                        border: Border.all(
                          color: isFilled
                              ? AppTheme.warmGold
                              : const Color(0x26F8F9FA),
                        ),
                      ),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          Icon(
                            Icons.local_drink_outlined,
                            size: 20,
                            color: isFilled
                                ? AppTheme.deepCharcoal
                                : AppTheme.softGray,
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '\$step',
                            style: TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: isFilled
                                  ? AppTheme.deepCharcoal
                                  : AppTheme.softGray,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }),
              Expanded(
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 350),
                  height: 54,
                  decoration: BoxDecoration(
                    color: isGiftUnlocked
                        ? AppTheme.warmGold.withValues(alpha: 0.22)
                        : AppTheme.deepCharcoal,
                    borderRadius: BorderRadius.circular(14),
                    border: Border.all(
                      color: AppTheme.warmGold,
                      width: isGiftUnlocked ? 1.8 : 1.0,
                    ),
                    boxShadow: isGiftUnlocked
                        ? [
                            BoxShadow(
                              color: AppTheme.warmGold.withValues(alpha: 0.45),
                              blurRadius: 14,
                              spreadRadius: 1,
                            ),
                          ]
                        : null,
                  ),
                  child: const Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(
                        Icons.card_giftcard_rounded,
                        size: 20,
                        color: AppTheme.warmGold,
                      ),
                      SizedBox(height: 2),
                      Text(
                        'مجاناً',
                        style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: AppTheme.warmGold,
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ],
          ),

          const SizedBox(height: 12),
          const Text(
            'قارورتك السادسة مجاناً 🎁',
            textAlign: TextAlign.center,
            style: TextStyle(
              color: AppTheme.warmGold,
              fontSize: 13,
              fontWeight: FontWeight.w700,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            statusText,
            textAlign: TextAlign.center,
            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                  color: AppTheme.offWhite,
                  fontSize: 13,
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
    id: 'daily_offers_feed',
    path: 'lib/screens/customer/daily_offers_feed.dart',
    titleAr: 'واجهة العروض اليومية والزيوت الجديدة',
    layer: 'واجهة الزبون (Customer)',
    language: 'dart',
    summaryAr: 'بث مباشر من daily_offers لعرض شريط عطر اليوم الأفقي وقائمة الزيوت الجديدة بالدينار الجزائري.',
    content: `import 'package:cached_network_image/cached_network_image.dart';
import 'package:flutter/material.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/offer_model.dart';
import '../../services/customer_service.dart';

class DailyOffersFeedScreen extends StatefulWidget {
  final CustomerFirestoreService customerService;

  const DailyOffersFeedScreen({
    super.key,
    required this.customerService,
  });

  @override
  State<DailyOffersFeedScreen> createState() => _DailyOffersFeedScreenState();
}

class _DailyOffersFeedScreenState extends State<DailyOffersFeedScreen> {
  int _streamRetrySeed = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('العروض اليومية والزيوت الجديدة')),
      body: StreamBuilder<List<OfferModel>>(
        key: ValueKey(_streamRetrySeed),
        stream: widget.customerService.watchActiveDailyOffers(),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(
              child: CircularProgressIndicator(color: AppTheme.warmGold),
            );
          }

          if (snapshot.hasError) {
            final mapped = FirebaseErrorMapper.map(snapshot.error!);
            return Center(
              child: Padding(
                padding: const EdgeInsetsDirectional.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.wifi_off_rounded,
                      color: AppTheme.errorCrimson,
                      size: 40,
                    ),
                    const SizedBox(height: 12),
                    Text(mapped.message, textAlign: TextAlign.center),
                    const SizedBox(height: 18),
                    ElevatedButton(
                      onPressed: () => setState(() => _streamRetrySeed++),
                      child: const Text('إعادة المحاولة'),
                    ),
                  ],
                ),
              ),
            );
          }

          final offers = snapshot.data ?? const <OfferModel>[];
          if (offers.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsetsDirectional.all(28),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.spa_outlined,
                      color: AppTheme.warmGold,
                      size: 46,
                    ),
                    const SizedBox(height: 14),
                    Text(
                      'لا توجد عروض منشورة حالياً',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 6),
                    Text(
                      'ترقب أحدث الزيوت العطرية والعروض اليومية التي يضيفها المحل قريباً.',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            );
          }

          final featuredOffers = offers.take(4).toList();

          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsetsDirectional.fromSTEB(20, 12, 20, 10),
                  child: Text(
                    'عطر اليوم / العروض المميزة',
                    style: Theme.of(context).textTheme.titleMedium?.copyWith(
                          color: AppTheme.warmGold,
                        ),
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: SizedBox(
                  height: 245,
                  child: ListView.separated(
                    scrollDirection: Axis.horizontal,
                    padding: const EdgeInsetsDirectional.symmetric(horizontal: 20),
                    itemCount: featuredOffers.length,
                    separatorBuilder: (_, __) => const SizedBox(width: 14),
                    itemBuilder: (context, index) {
                      return _FeaturedOfferCarouselCard(
                        offer: featuredOffers[index],
                      );
                    },
                  ),
                ),
              ),
              SliverToBoxAdapter(
                child: Padding(
                  padding: const EdgeInsetsDirectional.fromSTEB(20, 24, 20, 12),
                  child: Text(
                    'الزيوت العطرية الواصلة حديثاً',
                    style: Theme.of(context).textTheme.titleMedium,
                  ),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsetsDirectional.fromSTEB(20, 0, 20, 28),
                sliver: SliverList.separated(
                  itemCount: offers.length,
                  separatorBuilder: (_, __) => const SizedBox(height: 12),
                  itemBuilder: (context, index) {
                    return _OfferVerticalRowCard(offer: offers[index]);
                  },
                ),
              ),
            ],
          );
        },
      ),
    );
  }
}

class DailyOffersPreviewStrip extends StatelessWidget {
  final CustomerFirestoreService customerService;

  const DailyOffersPreviewStrip({
    super.key,
    required this.customerService,
  });

  @override
  Widget build(BuildContext context) {
    return StreamBuilder<List<OfferModel>>(
      stream: customerService.watchActiveDailyOffers(),
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return const Center(
            child: CircularProgressIndicator(color: AppTheme.warmGold),
          );
        }
        if (snapshot.hasError) {
          return Center(
            child: Text(
              FirebaseErrorMapper.map(snapshot.error!).message,
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          );
        }
        final items = snapshot.data ?? const <OfferModel>[];
        if (items.isEmpty) {
          return Container(
            alignment: AlignmentDirectional.center,
            decoration: BoxDecoration(
              color: AppTheme.surfaceCharcoal,
              borderRadius: BorderRadius.circular(16),
              border: Border.all(color: const Color(0x1AF8F9FA)),
            ),
            child: Text(
              'لا توجد عروض نشطة اليوم',
              style: Theme.of(context).textTheme.bodyMedium,
            ),
          );
        }

        return ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: items.take(5).length,
          separatorBuilder: (_, __) => const SizedBox(width: 12),
          itemBuilder: (context, index) {
            final offer = items[index];
            return Container(
              width: 235,
              padding: const EdgeInsetsDirectional.all(12),
              decoration: BoxDecoration(
                color: AppTheme.surfaceCharcoal,
                borderRadius: BorderRadius.circular(18),
                border: Border.all(color: const Color(0x1AF8F9FA)),
              ),
              child: Row(
                children: [
                  ClipRRect(
                    borderRadius: BorderRadius.circular(12),
                    child: _OfferNetworkImage(
                      imageUrl: offer.imageUrl,
                      width: 72,
                      height: 120,
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text(
                              'متوفر في المحل',
                              style: TextStyle(
                                color: AppTheme.successEmerald,
                                fontSize: 10.5,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              offer.title,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                    fontSize: 13,
                                  ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              offer.description,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                    fontSize: 11,
                                  ),
                            ),
                          ],
                        ),
                        Text(
                          '\${offer.priceDzd.toStringAsFixed(0)} د.ج',
                          style: const TextStyle(
                            color: AppTheme.warmGold,
                            fontWeight: FontWeight.w700,
                            fontSize: 13.5,
                          ),
                        ),
                      ],
                    ),
                  ),
                ],
              ),
            );
          },
        );
      },
    );
  }
}

class _FeaturedOfferCarouselCard extends StatelessWidget {
  final OfferModel offer;

  const _FeaturedOfferCarouselCard({required this.offer});

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 260,
      decoration: BoxDecoration(
        color: AppTheme.surfaceCharcoal,
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: const Color(0x26D4AF37)),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          SizedBox(
            height: 126,
            child: _OfferNetworkImage(imageUrl: offer.imageUrl),
          ),
          Expanded(
            child: Padding(
              padding: const EdgeInsetsDirectional.all(12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        offer.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontSize: 14,
                            ),
                      ),
                      const SizedBox(height: 4),
                      Text(
                        offer.description,
                        maxLines: 2,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                              fontSize: 11.5,
                            ),
                      ),
                    ],
                  ),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        '\${offer.priceDzd.toStringAsFixed(0)} د.ج',
                        style: const TextStyle(
                          color: AppTheme.warmGold,
                          fontSize: 14.5,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                      Container(
                        padding: const EdgeInsetsDirectional.symmetric(
                          horizontal: 8,
                          vertical: 3,
                        ),
                        decoration: BoxDecoration(
                          color: AppTheme.successEmerald.withValues(alpha: 0.16),
                          borderRadius: BorderRadius.circular(8),
                        ),
                        child: const Text(
                          'متوفر في المحل',
                          style: TextStyle(
                            color: AppTheme.successEmerald,
                            fontSize: 10.5,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _OfferVerticalRowCard extends StatelessWidget {
  final OfferModel offer;

  const _OfferVerticalRowCard({required this.offer});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsetsDirectional.all(12),
      decoration: BoxDecoration(
        color: AppTheme.surfaceCharcoal,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: const Color(0x1AF8F9FA)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          ClipRRect(
            borderRadius: BorderRadius.circular(14),
            child: _OfferNetworkImage(
              imageUrl: offer.imageUrl,
              width: 88,
              height: 88,
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        offer.title,
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                        style: Theme.of(context).textTheme.titleMedium?.copyWith(
                              fontSize: 14.5,
                            ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Container(
                      padding: const EdgeInsetsDirectional.symmetric(
                        horizontal: 8,
                        vertical: 3,
                      ),
                      decoration: BoxDecoration(
                        color: AppTheme.successEmerald.withValues(alpha: 0.16),
                        borderRadius: BorderRadius.circular(8),
                      ),
                      child: const Text(
                        'متوفر في المحل',
                        style: TextStyle(
                          color: AppTheme.successEmerald,
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 6),
                Text(
                  offer.description,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        fontSize: 12.5,
                      ),
                ),
                const SizedBox(height: 8),
                Text(
                  '\${offer.priceDzd.toStringAsFixed(0)} د.ج',
                  style: const TextStyle(
                    color: AppTheme.warmGold,
                    fontSize: 14.5,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _OfferNetworkImage extends StatelessWidget {
  final String imageUrl;
  final double? width;
  final double? height;

  const _OfferNetworkImage({
    required this.imageUrl,
    this.width,
    this.height,
  });

  @override
  Widget build(BuildContext context) {
    if (imageUrl.isEmpty) {
      return Container(
        width: width,
        height: height,
        color: AppTheme.elevatedCharcoal,
        child: const Center(
          child: Icon(Icons.spa_outlined, color: AppTheme.warmGold, size: 30),
        ),
      );
    }

    return CachedNetworkImage(
      imageUrl: imageUrl,
      width: width,
      height: height,
      fit: BoxFit.cover,
      placeholder: (_, __) => Container(
        width: width,
        height: height,
        color: AppTheme.elevatedCharcoal,
        child: const Center(
          child: SizedBox(
            width: 20,
            height: 20,
            child: CircularProgressIndicator(
              strokeWidth: 2,
              color: AppTheme.warmGold,
            ),
          ),
        ),
      ),
      errorWidget: (_, __, ___) => Container(
        width: width,
        height: height,
        color: AppTheme.elevatedCharcoal,
        child: const Center(
          child: Icon(Icons.spa_outlined, color: AppTheme.warmGold, size: 30),
        ),
      ),
    );
  }
}
`,
  },
  {
    id: 'purchase_history_screen',
    path: 'lib/screens/customer/purchase_history_screen.dart',
    titleAr: 'سجل عطوري السابقة',
    layer: 'واجهة الزبون (Customer)',
    language: 'dart',
    summaryAr: 'بث مباشر من sales ليعرض للزبون أسماء وتواريخ العطور التي عبّأها سابقاً والهدايا المجانية.',
    content: `import 'package:flutter/material.dart';
import 'package:intl/intl.dart';

import '../../core/theme/app_theme.dart';
import '../../core/utils/firebase_error_mapper.dart';
import '../../models/sale_model.dart';
import '../../services/customer_service.dart';

class PurchaseHistoryScreen extends StatefulWidget {
  final String customerUid;
  final CustomerFirestoreService customerService;

  const PurchaseHistoryScreen({
    super.key,
    required this.customerUid,
    required this.customerService,
  });

  @override
  State<PurchaseHistoryScreen> createState() => _PurchaseHistoryScreenState();
}

class _PurchaseHistoryScreenState extends State<PurchaseHistoryScreen> {
  int _retrySeed = 0;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('سجل عطوري السابقة')),
      body: StreamBuilder<List<SaleModel>>(
        key: ValueKey('\${widget.customerUid}_\$_retrySeed'),
        stream: widget.customerService.watchCustomerPurchaseHistory(
          widget.customerUid,
        ),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(
              child: CircularProgressIndicator(color: AppTheme.warmGold),
            );
          }

          if (snapshot.hasError) {
            final mapped = FirebaseErrorMapper.map(snapshot.error!);
            return Center(
              child: Padding(
                padding: const EdgeInsetsDirectional.all(24),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const Icon(
                      Icons.error_outline_rounded,
                      color: AppTheme.errorCrimson,
                      size: 40,
                    ),
                    const SizedBox(height: 12),
                    Text(mapped.message, textAlign: TextAlign.center),
                    const SizedBox(height: 18),
                    ElevatedButton(
                      onPressed: () => setState(() => _retrySeed++),
                      child: const Text('إعادة المحاولة'),
                    ),
                  ],
                ),
              ),
            );
          }

          final sales = snapshot.data ?? const <SaleModel>[];
          if (sales.isEmpty) {
            return Center(
              child: Padding(
                padding: const EdgeInsetsDirectional.all(28),
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: 72,
                      height: 72,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: AppTheme.surfaceCharcoal,
                        border: Border.all(
                          color: AppTheme.warmGold.withValues(alpha: 0.4),
                        ),
                      ),
                      child: const Icon(
                        Icons.history_rounded,
                        color: AppTheme.warmGold,
                        size: 32,
                      ),
                    ),
                    const SizedBox(height: 16),
                    Text(
                      'لا توجد تعبئات مسجلة بعد',
                      style: Theme.of(context).textTheme.titleMedium,
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'عند شراء أول عطر وتمرير بطاقتك لدى المحل، سيظهر اسمه وتاريخه هنا لتتذكره دائماً.',
                      textAlign: TextAlign.center,
                      style: Theme.of(context).textTheme.bodyMedium,
                    ),
                  ],
                ),
              ),
            );
          }

          return ListView.separated(
            padding: const EdgeInsetsDirectional.fromSTEB(20, 14, 20, 28),
            itemCount: sales.length,
            separatorBuilder: (_, __) => const SizedBox(height: 12),
            itemBuilder: (context, index) {
              final sale = sales[index];
              final formattedDate =
                  DateFormat('dd MMMM yyyy · HH:mm', 'ar').format(sale.createdAt);

              return Container(
                padding: const EdgeInsetsDirectional.all(16),
                decoration: BoxDecoration(
                  color: AppTheme.surfaceCharcoal,
                  borderRadius: BorderRadius.circular(18),
                  border: Border.all(
                    color: sale.isFreeGift
                        ? AppTheme.warmGold.withValues(alpha: 0.55)
                        : const Color(0x1AF8F9FA),
                  ),
                ),
                child: Row(
                  children: [
                    Container(
                      width: 46,
                      height: 46,
                      decoration: BoxDecoration(
                        color: sale.isFreeGift
                            ? AppTheme.warmGold.withValues(alpha: 0.18)
                            : AppTheme.elevatedCharcoal,
                        borderRadius: BorderRadius.circular(14),
                      ),
                      child: Icon(
                        sale.isFreeGift
                            ? Icons.card_giftcard_rounded
                            : Icons.spa_outlined,
                        color: AppTheme.warmGold,
                        size: 22,
                      ),
                    ),
                    const SizedBox(width: 14),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            sale.volumeMl > 0
                                ? '\${sale.productName} · \${sale.volumeMl} ملل'
                                : sale.productName,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: Theme.of(context).textTheme.titleMedium?.copyWith(
                                  fontSize: 14.5,
                                ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            formattedDate,
                            style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                                  fontSize: 12,
                                ),
                          ),
                        ],
                      ),
                    ),
                    const SizedBox(width: 10),
                    Text(
                      sale.isFreeGift
                          ? 'هدية 5+1 مجانية'
                          : '\${sale.amountDzd.toStringAsFixed(0)} د.ج',
                      style: TextStyle(
                        color: sale.isFreeGift
                            ? AppTheme.successEmerald
                            : AppTheme.warmGold,
                        fontWeight: FontWeight.w700,
                        fontSize: 13.5,
                      ),
                    ),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }
}
`,
  },
];
